import type { Order, OrderItem, ShipmentStatus } from "@prisma/client";
import { db } from "../../db";
import { env, has } from "../../env";
import { AppError } from "../../errors";
import { log } from "../../log";

export type Booking = { provider: string; courier: string; awb: string; trackingUrl?: string; providerRef?: string };
type OrderWithItems = Order & { items: OrderItem[] };
interface ShippingProvider {
  book(order: OrderWithItems): Promise<Booking>;
  track(awb: string): Promise<{ status: ShipmentStatus; text: string; url?: string }>;
}

const API = "https://apiv2.shiprocket.in/v1/external";
let token: { value: string; until: number } | null = null;

async function shiprocketCall<T>(path: string, body?: unknown, auth = true): Promise<T> {
  if (auth && (!token || token.until < Date.now())) {
    const r = await shiprocketCall<{ token: string }>("/auth/login", { email: env().SHIPROCKET_EMAIL, password: env().SHIPROCKET_PASSWORD }, false);
    token = { value: r.token, until: Date.now() + 8 * 86_400_000 };
  }
  const res = await fetch(API + path, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", ...(auth && { Authorization: `Bearer ${token!.value}` }) },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20_000), cache: "no-store",
  });
  if (res.status === 401) token = null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Shiprocket ${path.split("/")[1]} ${res.status}: ${data.message ?? "no message"}`);
  return data as T;
}

const shiprocket: ShippingProvider = {
  async book(o) {
    const created = await shiprocketCall<{ order_id: number; shipment_id: number }>("/orders/create/adhoc", {
      order_id: o.number, order_date: o.createdAt.toISOString().slice(0, 16).replace("T", " "), pickup_location: env().SHIPROCKET_PICKUP_LOCATION,
      billing_customer_name: o.customerName, billing_last_name: "", billing_address: o.shippingLine1, billing_address_2: o.shippingLine2 ?? "",
      billing_city: o.shippingCity, billing_pincode: o.shippingPin, billing_state: o.shippingState, billing_country: "India",
      billing_email: o.email, billing_phone: o.phone.slice(-10), shipping_is_billing: true,
      order_items: o.items.map((i) => ({ name: i.name, sku: i.sku, units: i.quantity, selling_price: i.unitPrice / 100 })),
      payment_method: o.paymentMethod === "COD" ? "COD" : "Prepaid", total_discount: o.discount / 100, sub_total: o.total / 100,
      // The Banarasi velvet box in its tamper-evident outer.
      length: 18, breadth: 18, height: 10, weight: 0.5,
    });
    const awb = await shiprocketCall<{ response?: { data?: { awb_code?: string; courier_name?: string } } }>("/courier/assign/awb", { shipment_id: created.shipment_id });
    const d = awb.response?.data;
    if (!d?.awb_code) throw new Error("Shiprocket did not assign an AWB");
    await shiprocketCall("/courier/generate/pickup", { shipment_id: [created.shipment_id] });
    return { provider: "shiprocket", courier: d.courier_name ?? "Shiprocket", awb: d.awb_code, trackingUrl: `https://shiprocket.co/tracking/${d.awb_code}`, providerRef: String(created.shipment_id) };
  },
  async track(awb) {
    const r = await shiprocketCall<{ tracking_data?: { track_url?: string; shipment_track?: { current_status?: string }[] } }>(`/courier/track/awb/${encodeURIComponent(awb)}`);
    const text = r.tracking_data?.shipment_track?.[0]?.current_status ?? "Booked";
    const status: ShipmentStatus = /^delivered$/i.test(text) ? "DELIVERED" : /rto|lost|cancel|undelivered/i.test(text) ? "FAILED" : /pickup|booked|new/i.test(text) ? "BOOKED" : "IN_TRANSIT";
    return { status, text, url: r.tracking_data?.track_url };
  },
};

export const canBookAutomatically = has.shiprocket;

export async function bookShipment(order: OrderWithItems): Promise<Booking> {
  if (!has.shiprocket()) throw new AppError("NO_COURIER_ACCOUNT", "No courier account is connected. Enter the courier and AWB number by hand.", 409);
  try {
    return await shiprocket.book(order);
  } catch (error) {
    log.error("shipping.book_failed", { order: order.number, error });
    throw new AppError("COURIER_FAILED", `The courier booking did not complete: ${(error as Error).message}. Check Shiprocket before trying again.`, 502);
  }
}

/** Fetches courier status for open shipments booked through a provider. */
export async function refreshShipments() {
  if (!has.shiprocket()) return 0;
  const open = await db.shipment.findMany({ where: { provider: "shiprocket", status: { in: ["BOOKED", "IN_TRANSIT"] }, awb: { not: null } }, take: 50 });
  let changed = 0;
  for (const s of open) {
    try {
      const t = await shiprocket.track(s.awb!);
      if (t.text === s.lastUpdate) continue;
      await db.shipment.update({ where: { id: s.id }, data: { status: t.status, lastUpdate: t.text, trackingUrl: t.url ?? s.trackingUrl } });
      await db.orderEvent.create({ data: { orderId: s.orderId, message: `Courier update: ${t.text}` } });
      changed++;
    } catch (error) {
      log.warn("shipping.track_failed", { shipment: s.id, error });
    }
  }
  return changed;
}

export async function deliveryEstimate(pin: string) {
  const prefixes = Array.from({ length: pin.length + 1 }, (_, i) => pin.slice(0, i));
  const zones = await db.shippingZone.findMany({ where: { pinPrefix: { in: prefixes }, isActive: true } });
  const zone = zones.sort((a, b) => b.pinPrefix.length - a.pinPrefix.length)[0];
  if (!zone) return { serviceable: false, fee: 0, message: "We do not deliver to this PIN code yet. Showroom pickup is available." };
  return { serviceable: true, fee: zone.fee, message: zone.message ?? `Insured delivery in ${zone.minDays}–${zone.maxDays} days` };
}

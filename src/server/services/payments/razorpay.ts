import { hmac, safeEqual } from "../../crypto";
import { env } from "../../env";
import { GatewayRejected, type PaymentProvider, type RemotePayment } from "./types";

const API = "https://api.razorpay.com/v1";

async function call<T>(path: string, body?: unknown, headers: Record<string, string> = {}): Promise<T> {
  const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = env();
  const res = await fetch(API + path, {
    method: body ? "POST" : "GET",
    headers: { Authorization: "Basic " + Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString("base64"), "Content-Type": "application/json", ...headers },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: { description?: string } };
  if (!res.ok) {
    const message = data.error?.description ?? `Razorpay responded ${res.status}`;
    throw res.status < 500 ? new GatewayRejected(message) : new Error(message);
  }
  return data;
}

type RzpPayment = { id: string; order_id: string; amount: number; status: RemotePayment["status"] };
const remote = (p: RzpPayment): RemotePayment => ({ id: p.id, orderId: p.order_id, amount: p.amount, status: p.status });

export const razorpay: PaymentProvider = {
  name: "razorpay",
  async createOrder({ amount, receipt }) {
    const o = await call<{ id: string }>("/orders", { amount, currency: "INR", receipt });
    return { provider: "razorpay", keyId: env().RAZORPAY_KEY_ID, providerOrderId: o.id, amount, currency: "INR" };
  },
  verifySignature: ({ providerOrderId, providerPaymentId, signature }) =>
    safeEqual(hmac(env().RAZORPAY_KEY_SECRET, `${providerOrderId}|${providerPaymentId}`), signature),
  async confirm({ providerPaymentId, amount }) {
    const id = encodeURIComponent(providerPaymentId);
    const p = await call<RzpPayment>(`/payments/${id}`);
    if (p.status !== "authorized") return remote(p);
    return remote(await call<RzpPayment>(`/payments/${id}/capture`, { amount, currency: "INR" }));
  },
  async refund({ providerPaymentId, amount, reference }) {
    const r = await call<{ id: string; status: string }>(
      `/payments/${encodeURIComponent(providerPaymentId)}/refund`, { amount, receipt: reference }, { "X-Refund-Idempotency": reference },
    );
    return { id: r.id, status: r.status === "processed" ? "PROCESSED" : "PROCESSING" };
  },
};

export const verifyWebhook = (rawBody: string, signature: string) => {
  const secret = env().RAZORPAY_WEBHOOK_SECRET;
  return Boolean(secret) && safeEqual(hmac(secret, rawBody), signature);
};

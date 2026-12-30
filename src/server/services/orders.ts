import { randomBytes } from "node:crypto";
import { Prisma, type Order, type OrderStatus, type Payment } from "@prisma/client";
import { db, type Tx } from "../db";
import { env } from "../env";
import { AppError, notFound } from "../errors";
import { log } from "../log";
import { safeEqual } from "../crypto";
import type { CartOwner, SessionUser } from "../auth";
import type { CheckoutInput } from "@/lib/schemas";
import { inr, STATUS_LABEL } from "@/lib/format";
import { gstIncluded } from "@/lib/pricing";
import { audit } from "./audit";
import { couponBlocked, findCart, quoteCart } from "./cart";
import { deliverSoon, queueEmail, queueStoreEmail } from "./notifications";
import { getPaymentProvider, GatewayRejected, paymentMode, type CheckoutSession } from "./payments";
import { getSetting } from "./settings";
import { bookShipment, deliveryEstimate } from "./shipping";

const HOLD_MINUTES = 30;
const link = (o: Pick<Order, "number" | "accessToken">) => `${env().APP_URL}/order/${o.number}?t=${o.accessToken}`;

// ───────────── Stock ─────────────

type Held = { variantId: string | null; quantity: number };

/** Takes stock only if enough is left. The condition runs in the database, so two buyers cannot share the last piece. */
async function reserve(tx: Tx, items: Held[], reference: string): Promise<boolean> {
  // A fixed order prevents two checkouts from waiting on each other.
  for (const i of [...items].sort((a, b) => (a.variantId ?? "").localeCompare(b.variantId ?? ""))) {
    if (!i.variantId) return false;
    const r = await tx.productVariant.updateMany({ where: { id: i.variantId, isActive: true, stock: { gte: i.quantity } }, data: { stock: { decrement: i.quantity } } });
    if (!r.count) return false;
    await tx.inventoryMovement.create({ data: { variantId: i.variantId, delta: -i.quantity, reason: "RESERVED", reference } });
  }
  return true;
}
async function release(tx: Tx, order: { id: string; number: string; stockHeld: boolean; items: Held[] }, reason: "RELEASED" | "RETURNED" = "RELEASED") {
  if (!order.stockHeld) return;
  for (const i of [...order.items].sort((a, b) => (a.variantId ?? "").localeCompare(b.variantId ?? ""))) {
    if (!i.variantId) continue;
    await tx.productVariant.update({ where: { id: i.variantId }, data: { stock: { increment: i.quantity } } });
    await tx.inventoryMovement.create({ data: { variantId: i.variantId, delta: i.quantity, reason, reference: order.number } });
  }
  await tx.order.update({ where: { id: order.id }, data: { stockHeld: false } });
}

const lockOrder = async (tx: Tx, id: string) => {
  await tx.$queryRaw`SELECT id FROM "Order" WHERE id = ${id} FOR UPDATE`;
  return tx.order.findUniqueOrThrow({ where: { id }, include: { items: true, payments: { include: { refunds: true } }, shipment: true } });
};

async function closeUnpaid(tx: Tx, id: string, status: "EXPIRED" | "CANCELLED", message: string) {
  const o = await lockOrder(tx, id);
  if (o.status !== "PENDING_PAYMENT") return false;
  await release(tx, o);
  await tx.couponRedemption.deleteMany({ where: { orderId: id } });
  await tx.order.update({ where: { id }, data: { status, events: { create: { status, message } } } });
  return true;
}

/** Returns stock held by checkouts that were never paid. */
export async function releaseExpiredOrders() {
  const due = await db.order.findMany({ where: { status: "PENDING_PAYMENT", expiresAt: { lt: new Date() } }, select: { id: true }, take: 100 });
  let n = 0;
  for (const { id } of due) if (await db.$transaction((tx) => closeUnpaid(tx, id, "EXPIRED", "Payment was not completed in time, so the pieces were released."))) n++;
  return n;
}

// ───────────── Checkout ─────────────

export type PlacedOrder = { number: string; accessToken: string; status: OrderStatus; session: CheckoutSession | null };

async function resume(o: Order & { payments: Payment[] }): Promise<PlacedOrder> {
  const p = o.payments.find((x) => x.status === "CREATED" && x.providerOrderId);
  const session: CheckoutSession | null = o.status === "PENDING_PAYMENT" && p
    ? { provider: p.provider as "razorpay" | "mock", keyId: p.provider === "razorpay" ? env().RAZORPAY_KEY_ID : undefined, providerOrderId: p.providerOrderId!, amount: p.amount, currency: "INR" }
    : null;
  return { number: o.number, accessToken: o.accessToken, status: o.status, session };
}

export async function placeOrder(owner: CartOwner, user: SessionUser | null, input: CheckoutInput): Promise<PlacedOrder> {
  const again = async () => {
    const o = await db.order.findUnique({ where: { idempotencyKey: input.idempotencyKey }, include: { payments: true } });
    if (!o) return null;
    if ((o.userId ?? null) !== (user?.id ?? null) || o.email !== input.email) throw new AppError("CONFLICT", "Please refresh the page and try again.", 409);
    // Closed attempts need a fresh key; the browser makes one after this error.
    if (o.status === "EXPIRED" || o.status === "CANCELLED") throw new AppError("ORDER_CLOSED", "That checkout expired. Please try again.", 409);
    return resume(o);
  };
  const repeat = await again();
  if (repeat) return repeat;

  await releaseExpiredOrders();

  const commerce = await getSetting("commerce");
  if (input.paymentMethod === "COD" && !commerce.codEnabled) throw new AppError("COD_UNAVAILABLE", "Cash on delivery is not available.");
  if (input.paymentMethod === "ONLINE") getPaymentProvider();
  let shippingFee = 0;
  if (input.fulfilment === "DELIVERY") {
    const e = await deliveryEstimate(input.address!.pincode);
    if (!e.serviceable) throw new AppError("NOT_SERVICEABLE", e.message);
    shippingFee = e.fee;
  }

  const found = await findCart(owner);
  if (!found?.items.length) throw new AppError("EMPTY_CART", "Your bag is empty.");
  const cartId = found.id;
  let order: Order;
  try {
    order = await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Cart" WHERE id = ${cartId} FOR UPDATE`;
      // Starting again replaces an earlier unpaid attempt, giving its stock back first.
      const earlier = await tx.order.findMany({ where: { cartId, status: "PENDING_PAYMENT" }, select: { id: true } });
      for (const o of earlier) await closeUnpaid(tx, o.id, "CANCELLED", "Replaced by a newer checkout.");

      const cart = await findCart(owner, tx);
      if (!cart?.items.length) throw new AppError("EMPTY_CART", "Your bag is empty.");
      if (cart.couponId) await tx.$queryRaw`SELECT id FROM "Coupon" WHERE id = ${cart.couponId} FOR UPDATE`;
      const q = await quoteCart(cart, { email: input.email });
      const blocked = cart.coupon && (await couponBlocked(cart.coupon, input.email, tx));
      if (blocked) throw new AppError("COUPON_INVALID", `${blocked} Remove it to continue.`, 409);
      const total = q.total + shippingFee;
      if (total !== input.expectedTotal) throw new AppError("TOTAL_CHANGED", `Your total is now ${inr(total)}. Please review your bag and confirm.`, 409);
      if (input.paymentMethod === "COD" && total > commerce.codMaxPaise) throw new AppError("COD_LIMIT", `Cash on delivery is available up to ${inr(commerce.codMaxPaise)}.`);

      const [{ nextval }] = await tx.$queryRaw<{ nextval: bigint }[]>`SELECT nextval(pg_get_serial_sequence('"Order"', 'seq'))`;
      const seq = Number(nextval), number = `SSJ-${seq}`;
      if (!(await reserve(tx, q.lines, number))) throw new AppError("OUT_OF_STOCK", "A piece in your bag has just sold. Please review your bag.", 409);

      const cod = input.paymentMethod === "COD";
      const a = input.fulfilment === "DELIVERY" ? input.address! : null;
      const created = await tx.order.create({
        data: {
          seq, number, accessToken: randomBytes(24).toString("base64url"), idempotencyKey: input.idempotencyKey, userId: user?.id, cartId,
          email: input.email, customerName: input.name, phone: input.phone, fulfilment: input.fulfilment, paymentMethod: input.paymentMethod,
          status: cod ? "CONFIRMED" : "PENDING_PAYMENT",
          shippingLine1: a?.line1, shippingLine2: a?.line2, shippingCity: a?.city, shippingState: a?.state, shippingPin: a?.pincode,
          subtotal: q.subtotal, discount: q.discount, shippingFee, taxIncluded: gstIncluded(total), total,
          couponCode: q.discount ? q.coupon?.code : null, rateId: q.rate.id, expiresAt: cod ? null : new Date(Date.now() + HOLD_MINUTES * 60_000),
          items: {
            create: q.lines.map((l) => ({
              productId: l.productId, variantId: l.variantId, name: l.name, sku: l.sku, variantLabel: l.variantLabel, purityLabel: l.purityLabel, weightMg: l.weightMg,
              imageUrl: l.image, metalValue: l.metalValue, makingCharge: l.making, unitPrice: l.price, quantity: l.quantity, lineTotal: l.lineTotal,
            })),
          },
          events: { create: cod ? { status: "CONFIRMED", message: "Order confirmed. Payment is due on delivery." } : { status: "PENDING_PAYMENT", message: "Order created. Waiting for payment." } },
          ...(q.discount && cart.couponId ? { redemption: { create: { couponId: cart.couponId, email: input.email, amount: q.discount } } } : {}),
          ...(cod ? { payments: { create: { provider: "cod", status: "COD_DUE" as const, amount: total } } } : {}),
        },
      });
      if (cod) await onConfirmed(tx, created);
      return created;
    }, { timeout: 15_000 });
  } catch (e) {
    // Two identical requests arriving together: the second returns the first one's order.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const first = await again();
      if (first) return first;
    }
    throw e;
  }
  if (input.paymentMethod === "COD") {
    void deliverSoon();
    return { number: order.number, accessToken: order.accessToken, status: order.status, session: null };
  }
  try {
    const session = await getPaymentProvider().createOrder({ amount: order.total, receipt: order.number });
    await db.payment.create({ data: { orderId: order.id, provider: session.provider, providerOrderId: session.providerOrderId, amount: order.total } });
    return { number: order.number, accessToken: order.accessToken, status: order.status, session };
  } catch (error) {
    log.error("payment.create_failed", { order: order.number, error });
    await db.$transaction((tx) => closeUnpaid(tx, order.id, "CANCELLED", "The payment could not be started."));
    throw new AppError("PAYMENT_START_FAILED", "We could not start the payment. Nothing was charged. Please try again.", 502);
  }
}

async function onConfirmed(tx: Tx, o: Order) {
  if (o.cartId) {
    const items = await tx.orderItem.findMany({ where: { orderId: o.id }, select: { variantId: true } });
    await tx.cartItem.deleteMany({ where: { cartId: o.cartId, variantId: { in: items.flatMap((i) => i.variantId ?? []) } } });
    await tx.cart.updateMany({ where: { id: o.cartId }, data: { couponId: null, lockedRateId: null, lockedUntil: null } });
  }
  const how = o.fulfilment === "PICKUP" ? "We will let you know when it is ready to collect at our Bhaironath showroom." : "We will email you when your insured parcel is dispatched.";
  await queueEmail(o.email, `Order ${o.number} confirmed`, `Dear ${o.customerName},\n\nThank you for your order. ${o.number} is confirmed for ${inr(o.total)}. ${how}\n\nView your order: ${link(o)}`, tx);
  await queueStoreEmail(`New order ${o.number}`, `${o.customerName} ordered for ${inr(o.total)} (${o.fulfilment.toLowerCase()}).\n\n${env().APP_URL}/admin/orders/${o.id}`, tx);
}

// ───────────── Payment results ─────────────

/** Records money the gateway says it captured. Safe to call repeatedly and from several sources at once. */
export async function settlePayment(input: { providerOrderId: string; providerPaymentId: string; amount: number }) {
  const p0 = await db.payment.findUnique({ where: { providerOrderId: input.providerOrderId } });
  if (!p0) throw notFound("That payment");
  const result = await db.$transaction(async (tx) => {
    const o = await lockOrder(tx, p0.orderId);
    const p = o.payments.find((x) => x.id === p0.id)!;
    if (p.status !== "CREATED" && p.status !== "FAILED") return o;
    await tx.payment.update({ where: { id: p.id }, data: { status: "CAPTURED", providerPaymentId: input.providerPaymentId, amount: input.amount, failureReason: null } });
    const paid = { paidAt: new Date(), expiresAt: null };
    const hold = async (why: string) => {
      await queueStoreEmail(`Order ${o.number} needs attention`, `${why}\n\n${env().APP_URL}/admin/orders/${o.id}`, tx);
      return tx.order.update({ where: { id: o.id }, data: { ...paid, status: "ON_HOLD", events: { create: [{ status: "ON_HOLD", message: "Payment received. Our team is checking this order and will contact you." }, { message: why, isPublic: false }] } } });
    };
    if (input.amount !== p.amount) return hold(`The amount captured (${inr(input.amount)}) differs from the order (${inr(p.amount)}).`);
    if (o.status !== "PENDING_PAYMENT") {
      // Paid after the hold ended. Take the stock again if it is still there.
      const ok = await tx.$executeRaw`SAVEPOINT late`.then(async () => {
        const got = await reserve(tx, o.items, o.number);
        if (!got) await tx.$executeRaw`ROLLBACK TO SAVEPOINT late`;
        return got;
      });
      if (!ok) return hold("Payment arrived after the pieces were released, and one has since sold. Refund it or restock it.");
      await tx.order.update({ where: { id: o.id }, data: { stockHeld: true } });
    }
    const updated = await tx.order.update({ where: { id: o.id }, data: { ...paid, status: "CONFIRMED", events: { create: { status: "CONFIRMED", message: "Payment received. Your order is confirmed." } } } });
    await onConfirmed(tx, updated);
    return updated;
  });
  void deliverSoon();
  return result;
}

export async function verifyCheckoutPayment(input: { providerOrderId: string; providerPaymentId: string; signature: string }) {
  const p = await db.payment.findUnique({ where: { providerOrderId: input.providerOrderId }, include: { order: true } });
  if (!p) throw notFound("That payment");
  const gateway = getPaymentProvider(p.provider);
  if (!gateway.verifySignature(input)) throw new AppError("BAD_SIGNATURE", "This payment could not be verified. If money was taken, please contact us.", 400);
  if (p.status === "CREATED" || p.status === "FAILED") {
    let r;
    try {
      r = await gateway.confirm({ ...input, amount: p.amount });
    } catch (error) {
      log.error("payment.confirm_failed", { order: p.order.number, error });
      // The webhook settles it once the gateway is reachable.
      return { number: p.order.number, accessToken: p.order.accessToken, status: p.order.status };
    }
    if (r.orderId !== input.providerOrderId) throw new AppError("BAD_PAYMENT", "This payment does not belong to this order.");
    if (r.status !== "captured") throw new AppError("NOT_CAPTURED", "The payment was not completed. Please try again.", 402);
    const o = await settlePayment({ providerOrderId: r.orderId, providerPaymentId: r.id, amount: r.amount });
    return { number: o.number, accessToken: o.accessToken, status: o.status };
  }
  return { number: p.order.number, accessToken: p.order.accessToken, status: p.order.status };
}

/** The gateway allows another try on the same order, so a failure only leaves a note. */
export async function recordPaymentFailure(providerOrderId: string, reason: string) {
  const r = await db.payment.updateMany({ where: { providerOrderId, status: "CREATED" }, data: { failureReason: reason.slice(0, 300) } });
  if (!r.count) return;
  const p = await db.payment.findUniqueOrThrow({ where: { providerOrderId } });
  await db.orderEvent.create({ data: { orderId: p.orderId, message: `A payment attempt failed: ${reason}`.slice(0, 400) } });
}

type RzpEvent = {
  event: string;
  payload: { payment?: { entity: { id: string; order_id: string; amount: number; error_description?: string } }; refund?: { entity: { id: string; payment_id: string; amount: number; receipt?: string } } };
};
/** Each event id is processed once. A failure is thrown so the gateway retries. */
export async function handleWebhook(eventId: string, event: RzpEvent) {
  const key = { provider_eventId: { provider: "razorpay", eventId } };
  const seen = await db.webhookEvent.upsert({ where: key, create: { provider: "razorpay", eventId, type: event.event }, update: {} });
  if (seen.processedAt) return "duplicate";
  try {
    const pay = event.payload.payment?.entity, refund = event.payload.refund?.entity;
    if (event.event === "payment.captured" && pay?.order_id) {
      const known = await db.payment.findUnique({ where: { providerOrderId: pay.order_id } });
      if (known) await settlePayment({ providerOrderId: pay.order_id, providerPaymentId: pay.id, amount: pay.amount });
      else log.warn("webhook.unknown_order", { eventId });
    } else if (event.event === "payment.failed" && pay?.order_id) {
      await recordPaymentFailure(pay.order_id, pay.error_description ?? "Declined");
    } else if ((event.event === "refund.processed" || event.event === "refund.failed") && refund) {
      const row = await db.refund.findFirst({ where: { OR: [{ providerRefundId: refund.id }, ...(refund.receipt ? [{ id: refund.receipt }] : [])] } });
      if (row) await finishRefund(row.id, event.event === "refund.processed" ? "PROCESSED" : "FAILED", refund.id);
      else log.warn("webhook.unknown_refund", { eventId });
    }
    await db.webhookEvent.update({ where: key, data: { processedAt: new Date(), error: null } });
    return "processed";
  } catch (e) {
    await db.webhookEvent.update({ where: key, data: { error: String((e as Error).message).slice(0, 300) } });
    throw e;
  }
}

// ───────────── Refunds and cancellation ─────────────

async function finishRefund(id: string, status: "PROCESSING" | "PROCESSED" | "FAILED", providerRefundId?: string, failureReason?: string) {
  await db.$transaction(async (tx) => {
    const r = await tx.refund.findUniqueOrThrow({ where: { id }, include: { payment: true } });
    await tx.$queryRaw`SELECT id FROM "Payment" WHERE id = ${r.paymentId} FOR UPDATE`;
    if (r.status === "PROCESSED") return;
    await tx.refund.update({ where: { id }, data: { status, providerRefundId, failureReason: failureReason ?? null } });
    if (status !== "PROCESSED") return;
    const done = await tx.refund.aggregate({ where: { paymentId: r.paymentId, status: "PROCESSED" }, _sum: { amount: true } });
    await tx.payment.update({ where: { id: r.paymentId }, data: { status: (done._sum.amount ?? 0) >= r.payment.amount ? "REFUNDED" : "PARTIALLY_REFUNDED" } });
    const o = await tx.order.findUniqueOrThrow({ where: { id: r.payment.orderId } });
    await tx.orderEvent.create({ data: { orderId: o.id, message: `Refund of ${inr(r.amount)} processed.` } });
    await queueEmail(o.email, `Refund for order ${o.number}`, `Dear ${o.customerName},\n\nWe have refunded ${inr(r.amount)} for order ${o.number} to your original payment method. Your bank may take a few working days to show it.\n\n${link(o)}`, tx);
  });
}

async function requestRefund(tx: Tx, payment: { id: string; amount: number; status: string; refunds: { amount: number; status: string }[] }, amount: number, reason: string) {
  const committed = payment.refunds.filter((r) => r.status !== "FAILED").reduce((n, r) => n + r.amount, 0);
  if (amount <= 0 || amount > payment.amount - committed) throw new AppError("REFUND_TOO_LARGE", `The most that can be refunded is ${inr(payment.amount - committed)}.`);
  return tx.refund.create({ data: { paymentId: payment.id, amount, reason } });
}

/** Sends a requested refund to the gateway. The refund id doubles as the idempotency key, so retrying is safe. */
export async function sendRefund(id: string) {
  const r = await db.refund.findUniqueOrThrow({ where: { id }, include: { payment: true } });
  if (r.status === "PROCESSED" || r.status === "PROCESSING") return r.status;
  try {
    const out = await getPaymentProvider(r.payment.provider).refund({ providerPaymentId: r.payment.providerPaymentId!, amount: r.amount, reference: r.id });
    await finishRefund(r.id, out.status, out.id);
    return out.status;
  } catch (error) {
    log.error("refund.failed", { refund: r.id, error });
    const definite = error instanceof GatewayRejected;
    if (definite) await finishRefund(r.id, "FAILED", undefined, (error as Error).message);
    else await db.refund.update({ where: { id }, data: { failureReason: "The gateway did not answer. Sending again is safe." } });
    return definite ? "FAILED" : "REQUESTED";
  } finally {
    void deliverSoon();
  }
}

const CANCELLABLE: OrderStatus[] = ["PENDING_PAYMENT", "CONFIRMED", "PACKED", "READY_FOR_PICKUP", "ON_HOLD"];
export const canCancel = (s: OrderStatus) => CANCELLABLE.includes(s);

export async function cancelOrder(id: string, by: "customer" | "staff", staffId?: string) {
  const refundId = await db.$transaction(async (tx) => {
    const o = await lockOrder(tx, id);
    if (!canCancel(o.status)) throw new AppError("NOT_CANCELLABLE", `This order is ${STATUS_LABEL[o.status].toLowerCase()}, so it cannot be cancelled here.`, 409);
    await release(tx, o);
    await tx.couponRedemption.deleteMany({ where: { orderId: id } });
    await tx.order.update({ where: { id }, data: { status: "CANCELLED", events: { create: { status: "CANCELLED", message: by === "customer" ? "Cancelled at your request." : "Cancelled by the store." } } } });
    await tx.payment.updateMany({ where: { orderId: id, status: "COD_DUE" }, data: { status: "FAILED", failureReason: "Order cancelled" } });
    if (staffId) await audit(staffId, "order.cancel", "Order", id, undefined, tx);
    const paid = o.payments.find((p) => p.status === "CAPTURED" || p.status === "PARTIALLY_REFUNDED");
    const due = paid ? paid.amount - paid.refunds.filter((r) => r.status !== "FAILED").reduce((n, r) => n + r.amount, 0) : 0;
    await queueEmail(o.email, `Order ${o.number} cancelled`, `Dear ${o.customerName},\n\nOrder ${o.number} has been cancelled.${due && paid!.provider !== "cod" ? ` Your refund of ${inr(due)} has been requested; we will email you once it is processed.` : ""}\n\n${link(o)}`, tx);
    return paid && due > 0 && paid.provider !== "cod" ? (await requestRefund(tx, paid, due, "Order cancelled")).id : null;
  });
  if (refundId) await sendRefund(refundId);
  void deliverSoon();
}

export async function refundOrder(id: string, amount: number, reason: string, restock: boolean, staffId: string) {
  const refundId = await db.$transaction(async (tx) => {
    const o = await lockOrder(tx, id);
    const p = o.payments.find((x) => x.status === "CAPTURED" || x.status === "PARTIALLY_REFUNDED");
    if (!p) throw new AppError("NOTHING_TO_REFUND", "There is no captured payment on this order.");
    if (p.provider === "cod") throw new AppError("COD_REFUND", "This order was paid in cash. Refund it in person or by bank transfer, then add a note.");
    const r = await requestRefund(tx, p, amount, reason);
    if (restock) await release(tx, o, "RETURNED");
    await audit(staffId, "order.refund", "Order", id, { amount, reason, restock }, tx);
    return r.id;
  });
  return sendRefund(refundId);
}

// ───────────── Staff updates ─────────────

const NEXT: Partial<Record<OrderStatus, OrderStatus[]>> = {
  CONFIRMED: ["PACKED", "READY_FOR_PICKUP"], PACKED: ["READY_FOR_PICKUP"], READY_FOR_PICKUP: ["DELIVERED"], SHIPPED: ["DELIVERED"], ON_HOLD: ["CONFIRMED"],
};
export function nextStatuses(o: Pick<Order, "status" | "fulfilment">) {
  return (NEXT[o.status] ?? []).filter((s) => s !== "READY_FOR_PICKUP" || o.fulfilment === "PICKUP");
}
const MESSAGE: Partial<Record<OrderStatus, string>> = {
  PACKED: "Your order is packed.", READY_FOR_PICKUP: "Ready to collect at K-45/9, Bhaironath. Please bring a photo ID.", DELIVERED: "Delivered. Thank you for choosing us.", CONFIRMED: "Your order is confirmed.",
};

export async function advanceOrder(id: string, to: OrderStatus, staffId: string) {
  await db.$transaction(async (tx) => {
    const o = await lockOrder(tx, id);
    if (!nextStatuses(o).includes(to)) throw new AppError("BAD_TRANSITION", `An order that is ${STATUS_LABEL[o.status].toLowerCase()} cannot move to ${STATUS_LABEL[to].toLowerCase()}.`, 409);
    if (o.status === "ON_HOLD" && !o.stockHeld) {
      if (!(await reserve(tx, o.items, o.number))) throw new AppError("OUT_OF_STOCK", "A piece in this order is still out of stock. Restock it, or cancel and refund.", 409);
      await tx.order.update({ where: { id }, data: { stockHeld: true } });
    }
    const message = to === "DELIVERED" && o.fulfilment === "PICKUP" ? "Collected from the showroom. Thank you for choosing us." : MESSAGE[to]!;
    await tx.order.update({ where: { id }, data: { status: to, events: { create: { status: to, message } } } });
    if (to === "DELIVERED") {
      await tx.shipment.updateMany({ where: { orderId: id }, data: { status: "DELIVERED" } });
      const cod = await tx.payment.updateMany({ where: { orderId: id, status: "COD_DUE" }, data: { status: "CAPTURED" } });
      if (cod.count) await tx.order.update({ where: { id }, data: { paidAt: new Date() } });
    }
    await queueEmail(o.email, `Order ${o.number}: ${STATUS_LABEL[to].toLowerCase()}`, `Dear ${o.customerName},\n\n${message}\n\n${link(o)}`, tx);
    await audit(staffId, "order.status", "Order", id, { from: o.status, to }, tx);
  });
  void deliverSoon();
}

export async function dispatchOrder(id: string, manual: { courier: string; awb: string; trackingUrl?: string } | null, staffId: string) {
  const check = (o: Order) => {
    if (o.fulfilment !== "DELIVERY") throw new AppError("PICKUP_ORDER", "This order is for showroom pickup.");
    if (o.status !== "CONFIRMED" && o.status !== "PACKED") throw new AppError("BAD_TRANSITION", `This order is ${STATUS_LABEL[o.status].toLowerCase()}, so it cannot be dispatched.`, 409);
  };
  const o = await db.order.findUnique({ where: { id }, include: { items: true } });
  if (!o) throw notFound("That order");
  check(o);
  const booking = manual ? { provider: "manual", ...manual } : await bookShipment(o);
  await db.$transaction(async (tx) => {
    check(await lockOrder(tx, id));
    await tx.shipment.create({ data: { orderId: id, ...booking, status: "BOOKED" } });
    await tx.order.update({ where: { id }, data: { status: "SHIPPED", events: { create: { status: "SHIPPED", message: `Dispatched with ${booking.courier}. AWB ${booking.awb}.` } } } });
    await queueEmail(o.email, `Order ${o.number} dispatched`, `Dear ${o.customerName},\n\nYour insured parcel is on its way with ${booking.courier}. Tracking number: ${booking.awb}.${booking.trackingUrl ? `\n${booking.trackingUrl}` : ""}\n\n${link(o)}`, tx);
    await audit(staffId, "order.dispatch", "Order", id, { courier: booking.courier, awb: booking.awb }, tx);
  });
  void deliverSoon();
}

// ───────────── Reading ─────────────

const detail = { items: true, events: { where: { isPublic: true }, orderBy: { createdAt: "asc" } }, shipment: true, payments: { include: { refunds: true } } } satisfies Prisma.OrderInclude;

/** Visible to the signed-in owner, or to anyone holding the private link from the confirmation email. */
export async function getOrderFor(number: string, user: SessionUser | null, token?: string) {
  const o = await db.order.findUnique({ where: { number }, include: detail });
  if (!o) return null;
  return (user && o.userId === user.id) || (token && safeEqual(token, o.accessToken)) ? o : null;
}
export async function findOrderByContact(number: string, contact: string) {
  const o = await db.order.findUnique({ where: { number: number.trim().toUpperCase().replace(/^#/, "") } });
  const c = contact.trim().toLowerCase(), digits = c.replace(/\D/g, "").slice(-10);
  if (!o || !(o.email === c || (digits.length === 10 && o.phone.endsWith(digits)))) throw new AppError("NOT_FOUND", "We could not find an order with those details.", 404);
  return { number: o.number, accessToken: o.accessToken };
}
export { paymentMode };

import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { hmac } from "@/server/crypto";
import { addItem, applyCoupon, lockRate, mergeGuestCart, setQuantity } from "@/server/services/cart";
import { advanceOrder, cancelOrder, dispatchOrder, getOrderFor, handleWebhook, placeOrder, refundOrder, releaseExpiredOrders, settlePayment, verifyCheckoutPayment } from "@/server/services/orders";
import { getPaymentProvider, paymentMode } from "@/server/services/payments";
import { mockPay } from "@/server/services/payments/mock";
import { razorpay, verifyWebhook } from "@/server/services/payments/razorpay";
import { setRates } from "@/server/services/rates";
import { bagOf, checkoutInput, db, guest, HAAR, JHUMKA, makeUser, PAYAL, quote, reset, stock, variant } from "./helpers";

beforeEach(reset);
const pay = async (providerOrderId: string) => verifyCheckoutPayment({ providerOrderId, ...mockPay(providerOrderId) });
const status = async (number: string) => (await db.order.findUniqueOrThrow({ where: { number } })).status;
async function paidOrder(...skus: string[]) {
  const owner = await bagOf(...skus);
  const o = await placeOrder(owner, null, await checkoutInput(owner));
  await pay(o.session!.providerOrderId);
  return db.order.findUniqueOrThrow({ where: { number: o.number }, include: { payments: true } });
}

describe("bag", () => {
  it("totals the design's example bag and applies KASHI15", async () => {
    const owner = await bagOf(JHUMKA, PAYAL);
    expect((await quote(owner)).total).toBe(45699_00);
    await applyCoupon(owner, "kashi15");
    expect((await quote(owner)).total).toBe(44199_00);
  });
  it("refuses KASHI15 without silver, and drops it when the silver leaves", async () => {
    await expect(applyCoupon(await bagOf(JHUMKA), "KASHI15")).rejects.toThrow(/silver/);
    const owner = await bagOf(JHUMKA, PAYAL);
    await applyCoupon(owner, "KASHI15");
    await setQuantity(owner, (await quote(owner)).lines[1].id, 0);
    expect(await quote(owner)).toMatchObject({ discount: 0, total: 42800_00 });
  });
  it("will not add more than is in stock, even with simultaneous taps", async () => {
    const owner = guest(), id = (await variant(PAYAL)).id;
    await addItem(owner, id);
    const r = await Promise.allSettled([addItem(owner, id), addItem(owner, id), addItem(owner, id)]);
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect((await quote(owner)).itemCount).toBe(2);
  });
  it("cannot change another visitor's bag", async () => {
    const id = (await quote(await bagOf(JHUMKA))).lines[0].id;
    await expect(setQuantity(guest(), id, 0)).rejects.toThrow(/not found/);
  });
  it("merges a visitor's bag at sign-in, within stock", async () => {
    const user = await makeUser("merge@test.local");
    await addItem({ userId: user.id }, (await variant(PAYAL)).id, 2);
    const g = await bagOf(PAYAL, JHUMKA);
    await mergeGuestCart(g.token, user.id);
    const q = await quote({ userId: user.id });
    expect(q.lines.map((l) => [l.sku, l.quantity])).toEqual([[PAYAL, 2], [JHUMKA, 1]]);
  });
  it("keeps the locked rate when the market moves", async () => {
    const owner = await bagOf(JHUMKA);
    await lockRate(owner);
    await setRates({ gold24k: 8300000, gold22k: 7600000, gold18k: 6200000, silver925: 100000 }, "test");
    expect((await quote(owner)).total).toBe(42800_00);
    expect((await quote(await bagOf(JHUMKA))).total).toBe((41040 + 3472) * 100);
  });
  it("rejects a mistyped rate, once real rates are in place", async () => {
    await db.bullionRate.updateMany({ data: { source: "test" } });
    await expect(setRates({ gold24k: 79450000, gold22k: 7283000, gold18k: 5959000, silver925: 96000 }, "typo")).rejects.toThrow(/25%/);
  });
});

describe("checkout", () => {
  it("holds stock, confirms only after payment, empties the bag and queues one email each", async () => {
    const owner = await bagOf(JHUMKA, PAYAL);
    const o = await placeOrder(owner, null, await checkoutInput(owner));
    expect(o.status).toBe("PENDING_PAYMENT");
    expect(await stock(JHUMKA)).toBe(3);
    expect((await quote(owner)).itemCount).toBe(2);
    await pay(o.session!.providerOrderId);
    expect(await status(o.number)).toBe("CONFIRMED");
    expect((await quote(owner)).itemCount).toBe(0);
    expect(await db.notification.count({ where: { subject: { contains: o.number } } })).toBe(2);
  });
  it("returns the same order when a request is repeated or doubled", async () => {
    const owner = await bagOf(JHUMKA), input = await checkoutInput(owner);
    const [a, b] = await Promise.all([placeOrder(owner, null, input), placeOrder(owner, null, input)]);
    const c = await placeOrder(owner, null, input);
    expect(new Set([a.number, b.number, c.number]).size).toBe(1);
    expect(c.session?.providerOrderId).toBeTruthy();
    expect(await db.order.count()).toBe(1);
    expect(await stock(JHUMKA)).toBe(3);
  });
  it("does not let the browser choose the price", async () => {
    const owner = await bagOf(JHUMKA);
    await expect(placeOrder(owner, null, await checkoutInput(owner, { expectedTotal: 100 }))).rejects.toMatchObject({ code: "TOTAL_CHANGED" });
    expect(await stock(JHUMKA)).toBe(4);
  });
  it("sells the last piece once", async () => {
    await db.productVariant.update({ where: { sku: HAAR }, data: { stock: 1 } });
    const bags = [await bagOf(HAAR), await bagOf(HAAR), await bagOf(HAAR)];
    const inputs = await Promise.all(bags.map((b) => checkoutInput(b)));
    const r = await Promise.allSettled(bags.map((b, n) => placeOrder(b, null, inputs[n])));
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    for (const x of r) if (x.status === "rejected") expect(x.reason).toMatchObject({ code: "OUT_OF_STOCK" });
    expect(await stock(HAAR)).toBe(0);
    expect(await db.order.count({ where: { status: "PENDING_PAYMENT" } })).toBe(1);
  });
  it("replaces an earlier unpaid attempt without losing stock", async () => {
    const owner = await bagOf(JHUMKA);
    const a = await placeOrder(owner, null, await checkoutInput(owner));
    await placeOrder(owner, null, await checkoutInput(owner));
    expect(await status(a.number)).toBe("CANCELLED");
    expect(await stock(JHUMKA)).toBe(3);
  });
  it("limits a coupon to once per customer", async () => {
    for (const attempt of [1, 2]) {
      const owner = await bagOf(JHUMKA, PAYAL);
      await applyCoupon(owner, "KASHI15");
      const go = placeOrder(owner, null, await checkoutInput(owner));
      if (attempt === 1) await pay((await go).session!.providerOrderId);
      else await expect(go).rejects.toMatchObject({ code: "COUPON_INVALID" });
    }
  });
  it("offers cash on delivery only when the store allows it", async () => {
    const owner = await bagOf(PAYAL), input = await checkoutInput(owner, { paymentMethod: "COD" });
    await expect(placeOrder(owner, null, input)).rejects.toMatchObject({ code: "COD_UNAVAILABLE" });
    await db.setting.create({ data: { key: "commerce", value: { codEnabled: true, codMaxPaise: 1_000_000 } } });
    expect(await placeOrder(owner, null, input)).toMatchObject({ status: "CONFIRMED", session: null });
  });
  it("refuses a PIN code outside the delivery area", async () => {
    const owner = await bagOf(PAYAL), i = await checkoutInput(owner);
    await expect(placeOrder(owner, null, { ...i, address: { ...i.address!, pincode: "910001" } })).rejects.toMatchObject({ code: "NOT_SERVICEABLE" });
  });
});

describe("payment verification", () => {
  it("rejects a forged signature", async () => {
    const owner = await bagOf(JHUMKA), o = await placeOrder(owner, null, await checkoutInput(owner)), id = o.session!.providerOrderId;
    await expect(verifyCheckoutPayment({ providerOrderId: id, providerPaymentId: "pay_x", signature: "0".repeat(64) })).rejects.toMatchObject({ code: "BAD_SIGNATURE" });
    const other = mockPay("order_mock_other");
    await expect(verifyCheckoutPayment({ providerOrderId: id, ...other })).rejects.toMatchObject({ code: "BAD_SIGNATURE" });
    expect(await status(o.number)).toBe("PENDING_PAYMENT");
  });
  it("settles once when the browser and webhook arrive together", async () => {
    const owner = await bagOf(JHUMKA), o = await placeOrder(owner, null, await checkoutInput(owner)), id = o.session!.providerOrderId, p = mockPay(id);
    await Promise.all([verifyCheckoutPayment({ providerOrderId: id, ...p }), settlePayment({ providerOrderId: id, providerPaymentId: p.providerPaymentId, amount: o.session!.amount }), settlePayment({ providerOrderId: id, providerPaymentId: p.providerPaymentId, amount: o.session!.amount })]);
    expect(await db.orderEvent.count({ where: { status: "CONFIRMED" } })).toBe(1);
    expect(await stock(JHUMKA)).toBe(3);
  });
  it("puts an order on hold when the amount is wrong", async () => {
    const owner = await bagOf(JHUMKA), o = await placeOrder(owner, null, await checkoutInput(owner));
    await settlePayment({ providerOrderId: o.session!.providerOrderId, providerPaymentId: "pay_short", amount: 100 });
    expect(await status(o.number)).toBe("ON_HOLD");
  });
  it("releases unpaid stock, then honours a late payment if the piece is still there", async () => {
    const owner = await bagOf(HAAR), o = await placeOrder(owner, null, await checkoutInput(owner));
    await db.order.updateMany({ data: { expiresAt: new Date(0) } });
    expect(await releaseExpiredOrders()).toBe(1);
    expect(await stock(HAAR)).toBe(2);
    await pay(o.session!.providerOrderId);
    expect(await status(o.number)).toBe("CONFIRMED");
    expect(await stock(HAAR)).toBe(1);
  });
  it("holds a late payment for staff when the piece has gone, keeping stock correct", async () => {
    const owner = await bagOf(JHUMKA, HAAR), o = await placeOrder(owner, null, await checkoutInput(owner));
    await db.order.updateMany({ data: { expiresAt: new Date(0) } });
    await releaseExpiredOrders();
    await db.productVariant.update({ where: { sku: HAAR }, data: { stock: 0 } });
    await pay(o.session!.providerOrderId);
    expect(await status(o.number)).toBe("ON_HOLD");
    expect([await stock(JHUMKA), await stock(HAAR)]).toEqual([4, 0]);
  });
  it("never uses mock payments in production", () => {
    vi.stubEnv("APP_ENV", "production");
    expect(paymentMode()).toBe("unavailable");
    expect(() => getPaymentProvider()).toThrow(/not available/);
    expect(() => getPaymentProvider("mock")).toThrow();
    vi.unstubAllEnvs();
  });
});

describe("Razorpay adapter", () => {
  const keys = () => { vi.stubEnv("RAZORPAY_KEY_ID", "rzp_test_1"); vi.stubEnv("RAZORPAY_KEY_SECRET", "s3cret"); };
  it("checks signatures the way Razorpay documents", () => {
    keys();
    const ids = { providerOrderId: "order_1", providerPaymentId: "pay_1" };
    expect(razorpay.verifySignature({ ...ids, signature: hmac("s3cret", "order_1|pay_1") })).toBe(true);
    expect(razorpay.verifySignature({ ...ids, signature: hmac("wrong", "order_1|pay_1") })).toBe(false);
    vi.unstubAllEnvs();
  });
  it("creates orders in paise, captures authorised payments and sends refunds with a stable key", async () => {
    keys();
    const calls: { url: string; init: RequestInit }[] = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      const body = url.endsWith("/orders") ? { id: "order_R" } : url.endsWith("/capture") ? { id: "pay_R", order_id: "order_R", amount: 500, status: "captured" } : url.endsWith("/refund") ? { id: "rfnd_R", status: "pending" } : { id: "pay_R", order_id: "order_R", amount: 500, status: "authorized" };
      return new Response(JSON.stringify(body));
    });
    expect(await razorpay.createOrder({ amount: 500, receipt: "SSJ-1" })).toMatchObject({ providerOrderId: "order_R", keyId: "rzp_test_1", amount: 500 });
    expect(await razorpay.confirm({ providerOrderId: "order_R", providerPaymentId: "pay_R", amount: 500 })).toMatchObject({ status: "captured", orderId: "order_R" });
    expect(await razorpay.refund({ providerPaymentId: "pay_R", amount: 500, reference: "ref1" })).toEqual({ id: "rfnd_R", status: "PROCESSING" });
    expect(JSON.parse(String(calls[0].init.body))).toEqual({ amount: 500, currency: "INR", receipt: "SSJ-1" });
    expect(calls.at(-1)!.init.headers).toMatchObject({ "X-Refund-Idempotency": "ref1" });
    expect(JSON.stringify(calls.map((c) => c.url))).not.toContain("s3cret");
    vi.unstubAllGlobals(); vi.unstubAllEnvs();
  });
});

describe("webhooks", () => {
  it("accepts only correctly signed bodies, and nothing when no secret is set", () => {
    const body = '{"event":"payment.captured"}';
    expect(verifyWebhook(body, hmac("whsec_test", body))).toBe(true);
    expect(verifyWebhook(body + " ", hmac("whsec_test", body))).toBe(false);
    vi.stubEnv("RAZORPAY_WEBHOOK_SECRET", "");
    expect(verifyWebhook(body, hmac("", body))).toBe(false);
    vi.unstubAllEnvs();
  });
  it("processes each event once", async () => {
    const owner = await bagOf(JHUMKA), o = await placeOrder(owner, null, await checkoutInput(owner));
    const event = { event: "payment.captured", payload: { payment: { entity: { id: "pay_wh", order_id: o.session!.providerOrderId, amount: o.session!.amount } } } };
    expect(await handleWebhook("evt_1", event)).toBe("processed");
    expect(await handleWebhook("evt_1", event)).toBe("duplicate");
    expect(await handleWebhook("evt_2", event)).toBe("processed");
    expect(await status(o.number)).toBe("CONFIRMED");
    expect(await db.orderEvent.count({ where: { status: "CONFIRMED" } })).toBe(1);
  });
  it("leaves the order open for another try after a failure", async () => {
    const owner = await bagOf(JHUMKA), o = await placeOrder(owner, null, await checkoutInput(owner));
    await handleWebhook("evt_f", { event: "payment.failed", payload: { payment: { entity: { id: "pay_f", order_id: o.session!.providerOrderId, amount: 1, error_description: "Bank declined" } } } });
    expect(await status(o.number)).toBe("PENDING_PAYMENT");
    await pay(o.session!.providerOrderId);
    expect(await status(o.number)).toBe("CONFIRMED");
  });
});

describe("after the sale", () => {
  it("cancels, restocks and refunds once", async () => {
    const o = await paidOrder(JHUMKA);
    const r = await Promise.allSettled([cancelOrder(o.id, "customer"), cancelOrder(o.id, "customer")]);
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect(await stock(JHUMKA)).toBe(4);
    expect(await db.refund.findMany()).toMatchObject([{ amount: 42800_00, status: "PROCESSED" }]);
    expect((await db.payment.findFirstOrThrow()).status).toBe("REFUNDED");
  });
  it("dispatches, delivers, then allows part refunds up to the amount paid", async () => {
    const staff = await makeUser("staff@test.local", "manager"), o = await paidOrder(JHUMKA);
    await dispatchOrder(o.id, { courier: "Sequel", awb: "SQ123" }, staff.id);
    await expect(cancelOrder(o.id, "customer")).rejects.toMatchObject({ code: "NOT_CANCELLABLE" });
    await expect(dispatchOrder(o.id, { courier: "Sequel", awb: "SQ124" }, staff.id)).rejects.toMatchObject({ code: "BAD_TRANSITION" });
    await advanceOrder(o.id, "DELIVERED", staff.id);
    expect(await refundOrder(o.id, 2800_00, "Goodwill", false, staff.id)).toBe("PROCESSED");
    await expect(refundOrder(o.id, 42800_00, "Too much", false, staff.id)).rejects.toMatchObject({ code: "REFUND_TOO_LARGE" });
    expect((await db.payment.findFirstOrThrow()).status).toBe("PARTIALLY_REFUNDED");
    expect(await db.auditLog.count({ where: { entityId: o.id } })).toBe(3);
  });
  it("does not claim a courier booking without a courier account", async () => {
    const o = await paidOrder(JHUMKA);
    await expect(dispatchOrder(o.id, null, "x")).rejects.toMatchObject({ code: "NO_COURIER_ACCOUNT" });
    expect(await status(o.number)).toBe("CONFIRMED");
  });
  it("shows an order only to its owner or the holder of its private link", async () => {
    const o = await paidOrder(JHUMKA), stranger = await makeUser("nosy@test.local");
    expect(await getOrderFor(o.number, stranger)).toBeNull();
    expect(await getOrderFor(o.number, null, randomUUID())).toBeNull();
    expect((await getOrderFor(o.number, null, o.accessToken))?.id).toBe(o.id);
  });
});

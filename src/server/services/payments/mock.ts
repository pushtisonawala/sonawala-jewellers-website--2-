import { randomBytes } from "node:crypto";
import { hmac, safeEqual } from "../../crypto";
import type { PaymentProvider } from "./types";

/**
 * Development stand-in for the gateway. `getPaymentProvider` never returns it in
 * production. It runs the same signature and settlement path as Razorpay.
 */
const SECRET = "development-only";
const id = (prefix: string) => `${prefix}_mock_${randomBytes(9).toString("hex")}`;

export const mock: PaymentProvider = {
  name: "mock",
  createOrder: async ({ amount }) => ({ provider: "mock", providerOrderId: id("order"), amount, currency: "INR" }),
  verifySignature: ({ providerOrderId, providerPaymentId, signature }) => safeEqual(hmac(SECRET, `${providerOrderId}|${providerPaymentId}`), signature),
  confirm: async ({ providerOrderId, providerPaymentId, amount }) => ({ id: providerPaymentId, orderId: providerOrderId, amount, status: "captured" }),
  refund: async () => ({ id: id("rfnd"), status: "PROCESSED" }),
};
export function mockPay(providerOrderId: string) {
  const providerPaymentId = id("pay");
  return { providerPaymentId, signature: hmac(SECRET, `${providerOrderId}|${providerPaymentId}`) };
}

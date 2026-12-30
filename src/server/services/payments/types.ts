export type CheckoutSession = { provider: "razorpay" | "mock"; keyId?: string; providerOrderId: string; amount: number; currency: "INR" };
export type RemotePayment = { id: string; orderId: string; amount: number; status: "created" | "authorized" | "captured" | "failed" | "refunded" };

export interface PaymentProvider {
  name: "razorpay" | "mock";
  createOrder(input: { amount: number; receipt: string }): Promise<CheckoutSession>;
  /** Checks the signature the browser hands back after payment. */
  verifySignature(input: { providerOrderId: string; providerPaymentId: string; signature: string }): boolean;
  /** Asks the gateway itself; captures the payment when it is only authorised. */
  confirm(input: { providerOrderId: string; providerPaymentId: string; amount: number }): Promise<RemotePayment>;
  refund(input: { providerPaymentId: string; amount: number; reference: string }): Promise<{ id: string; status: "PROCESSING" | "PROCESSED" }>;
}
/** The gateway gave a definite "no". Anything else (a timeout, say) leaves the outcome unknown. */
export class GatewayRejected extends Error {}

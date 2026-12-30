import { env, has } from "../../env";
import { AppError } from "../../errors";
import { mock } from "./mock";
import { razorpay } from "./razorpay";
import type { PaymentProvider } from "./types";

export function paymentMode(): "razorpay" | "mock" | "unavailable" {
  return has.razorpay() ? "razorpay" : env().isProduction ? "unavailable" : "mock";
}
export function getPaymentProvider(name: string = paymentMode()): PaymentProvider {
  if (name === "razorpay" && has.razorpay()) return razorpay;
  if (name === "mock" && !env().isProduction) return mock;
  throw new AppError("PAYMENTS_UNAVAILABLE", "Online payment is not available right now. Please call the showroom to order.", 503);
}
export * from "./types";

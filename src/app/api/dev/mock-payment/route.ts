import { z } from "zod";
import { AppError } from "@/server/errors";
import { route } from "@/server/http";
import { recordPaymentFailure } from "@/server/services/orders";
import { paymentMode } from "@/server/services/payments";
import { mockPay } from "@/server/services/payments/mock";

/** Stands in for the gateway's own page. Does not exist in production or once Razorpay keys are set. */
export const POST = route({ body: z.object({ providerOrderId: z.string().startsWith("order_mock_"), outcome: z.enum(["success", "failure"]) }) }, async ({ body }) => {
  if (paymentMode() !== "mock") throw new AppError("NOT_FOUND", "Not found.", 404);
  if (body.outcome === "failure") {
    await recordPaymentFailure(body.providerOrderId, "Simulated decline");
    throw new AppError("DECLINED", "The simulated payment was declined. You can try again.", 402);
  }
  return mockPay(body.providerOrderId);
});

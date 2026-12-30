import { AppError } from "@/server/errors";
import { route } from "@/server/http";
import { refundOrder } from "@/server/services/orders";
import { refundSchema } from "@/lib/schemas";

export const POST = route({ permission: "orders.manage", body: refundSchema }, async ({ params, body, user }) => {
  const status = await refundOrder(params.id, body.amount, body.reason, body.restock, user.id);
  if (status === "FAILED") throw new AppError("REFUND_FAILED", "The gateway declined the refund. The reason is shown on the order.", 502);
  return { status };
});

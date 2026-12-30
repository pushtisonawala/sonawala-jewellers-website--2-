import { route } from "@/server/http";
import { audit } from "@/server/services/audit";
import { sendRefund } from "@/server/services/orders";

/** Sends a refund again after the gateway did not answer. */
export const POST = route({ permission: "orders.manage" }, async ({ params, user }) => {
  await audit(user.id, "refund.retry", "Refund", params.id);
  return { status: await sendRefund(params.id) };
});

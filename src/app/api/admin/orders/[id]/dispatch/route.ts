import { route } from "@/server/http";
import { dispatchOrder } from "@/server/services/orders";
import { dispatchSchema } from "@/lib/schemas";

export const POST = route({ permission: "orders.manage", body: dispatchSchema }, ({ params, body, user }) =>
  dispatchOrder(params.id, body.mode === "manual" ? { courier: body.courier!, awb: body.awb!, trackingUrl: body.trackingUrl } : null, user.id),
);

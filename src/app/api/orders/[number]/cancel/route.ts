import { z } from "zod";
import { notFound } from "@/server/errors";
import { route } from "@/server/http";
import { cancelOrder, getOrderFor } from "@/server/services/orders";

export const POST = route({ body: z.object({ token: z.string().max(100).optional() }), limit: [20, 600] }, async ({ params, user, body }) => {
  const o = await getOrderFor(params.number, user, body.token);
  if (!o) throw notFound("That order");
  await cancelOrder(o.id, "customer");
});

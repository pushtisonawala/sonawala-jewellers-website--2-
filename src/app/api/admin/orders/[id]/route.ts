import { z } from "zod";
import { db } from "@/server/db";
import { route } from "@/server/http";
import { advanceOrder, cancelOrder } from "@/server/services/orders";

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("advance"), to: z.enum(["PACKED", "READY_FOR_PICKUP", "DELIVERED", "CONFIRMED"]) }),
  z.object({ action: z.literal("cancel") }),
  z.object({ action: z.literal("note"), message: z.string().trim().min(2, "Write a note.").max(500) }),
]);
export const PATCH = route({ permission: "orders.manage", body }, async ({ params, body, user }) => {
  if (body.action === "advance") return advanceOrder(params.id, body.to, user.id);
  if (body.action === "cancel") return cancelOrder(params.id, "staff", user.id);
  await db.orderEvent.create({ data: { orderId: params.id, message: `${user.name}: ${body.message}`, isPublic: false } });
});

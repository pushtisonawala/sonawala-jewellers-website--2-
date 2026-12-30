import { db } from "@/server/db";
import { route } from "@/server/http";

export const PATCH = route({ permission: "appointments.manage" }, async ({ params }) => {
  await db.contactMessage.update({ where: { id: params.id }, data: { isHandled: true } });
});

import { db } from "@/server/db";
import { route } from "@/server/http";
import { profileSchema } from "@/lib/schemas";

export const PATCH = route({ auth: true, body: profileSchema }, async ({ user, body }) => {
  await db.user.update({ where: { id: user.id }, data: { name: body.name, phone: body.phone ?? null } });
});

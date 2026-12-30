import { db } from "@/server/db";
import { notFound } from "@/server/errors";
import { route } from "@/server/http";

export const PATCH = route({ auth: true }, async ({ user, params }) => {
  await db.$transaction(async (tx) => {
    await tx.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
    const r = await tx.address.updateMany({ where: { id: params.id, userId: user.id }, data: { isDefault: true } });
    if (!r.count) throw notFound("That address");
  });
});
export const DELETE = route({ auth: true }, async ({ user, params }) => {
  const r = await db.address.deleteMany({ where: { id: params.id, userId: user.id } });
  if (!r.count) throw notFound("That address");
});

import { db } from "@/server/db";
import { AppError } from "@/server/errors";
import { route } from "@/server/http";
import { addressSchema } from "@/lib/schemas";

export const GET = route({ auth: true }, ({ user }) => db.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] }));

export const POST = route({ auth: true, body: addressSchema }, async ({ user, body }) => {
  const count = await db.address.count({ where: { userId: user.id } });
  if (count >= 10) throw new AppError("TOO_MANY", "You can save up to 10 addresses.");
  return db.$transaction(async (tx) => {
    const isDefault = body.isDefault || count === 0;
    if (isDefault) await tx.address.updateMany({ where: { userId: user.id }, data: { isDefault: false } });
    return tx.address.create({ data: { ...body, isDefault, userId: user.id } });
  });
});

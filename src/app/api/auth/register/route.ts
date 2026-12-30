import { db } from "@/server/db";
import { hashPassword } from "@/server/crypto";
import { AppError } from "@/server/errors";
import { startSession, takeGuestCartToken } from "@/server/auth";
import { route } from "@/server/http";
import { mergeGuestCart } from "@/server/services/cart";
import { registerSchema } from "@/lib/schemas";

export const POST = route({ body: registerSchema, limit: [10, 3600] }, async ({ body }) => {
  if (await db.user.findUnique({ where: { email: body.email } })) throw new AppError("EMAIL_TAKEN", "An account with this email already exists. Please sign in.", 409);
  const user = await db.user.create({ data: { email: body.email, name: body.name, phone: body.phone, passwordHash: await hashPassword(body.password), role: { connect: { key: "customer" } } } });
  await mergeGuestCart(await takeGuestCartToken(), user.id);
  await startSession(user.id);
  return { name: user.name };
});

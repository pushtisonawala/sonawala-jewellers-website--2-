import { db } from "@/server/db";
import { hashPassword, verifyPassword } from "@/server/crypto";
import { AppError } from "@/server/errors";
import { startSession, takeGuestCartToken } from "@/server/auth";
import { route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { mergeGuestCart } from "@/server/services/cart";
import { loginSchema } from "@/lib/schemas";

// Compared against when no account matches, so timing does not reveal which emails exist.
const decoy = hashPassword("no-such-account");

export const POST = route({ body: loginSchema, limit: [30, 900] }, async ({ body }) => {
  await rateLimit(`login:${body.email}`, 10, 900);
  const user = await db.user.findUnique({ where: { email: body.email }, include: { role: true } });
  const ok = await verifyPassword(body.password, user?.passwordHash ?? (await decoy));
  if (!user || !ok || !user.isActive) throw new AppError("BAD_LOGIN", "That email and password do not match.", 401);
  await mergeGuestCart(await takeGuestCartToken(), user.id);
  await startSession(user.id);
  return { name: user.name, isStaff: user.role.permissions.length > 0 };
});

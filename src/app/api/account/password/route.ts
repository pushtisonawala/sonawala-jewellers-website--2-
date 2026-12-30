import { db } from "@/server/db";
import { hashPassword, verifyPassword } from "@/server/crypto";
import { AppError } from "@/server/errors";
import { startSession } from "@/server/auth";
import { route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { changePasswordSchema } from "@/lib/schemas";

export const POST = route({ auth: true, body: changePasswordSchema }, async ({ user, body }) => {
  await rateLimit(`password:${user.id}`, 10, 900);
  const row = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  if (!(await verifyPassword(body.currentPassword, row.passwordHash))) throw new AppError("BAD_PASSWORD", "Your current password is not right.", 403);
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(body.password) } });
  // Signs out every other device.
  await db.session.deleteMany({ where: { userId: user.id } });
  await startSession(user.id);
});

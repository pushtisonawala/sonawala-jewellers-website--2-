import { db } from "@/server/db";
import { digest, hashPassword } from "@/server/crypto";
import { AppError } from "@/server/errors";
import { route } from "@/server/http";
import { resetSchema } from "@/lib/schemas";

export const POST = route({ body: resetSchema, limit: [10, 3600] }, async ({ body }) => {
  const passwordHash = await hashPassword(body.password);
  await db.$transaction(async (tx) => {
    const tokenHash = digest(body.token);
    const used = await tx.passwordResetToken.updateMany({ where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } }, data: { usedAt: new Date() } });
    if (!used.count) throw new AppError("BAD_TOKEN", "This link has expired or was already used. Please request a new one.");
    const { userId } = await tx.passwordResetToken.findUniqueOrThrow({ where: { tokenHash } });
    await tx.user.update({ where: { id: userId }, data: { passwordHash } });
    await tx.session.deleteMany({ where: { userId } });
  });
});

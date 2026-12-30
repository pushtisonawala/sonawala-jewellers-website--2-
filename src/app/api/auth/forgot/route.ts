import { db } from "@/server/db";
import { digest, newToken } from "@/server/crypto";
import { env } from "@/server/env";
import { route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { deliverSoon, queueEmail } from "@/server/services/notifications";
import { forgotSchema } from "@/lib/schemas";

export const POST = route({ body: forgotSchema, limit: [10, 3600] }, async ({ body }) => {
  await rateLimit(`forgot:${body.email}`, 3, 3600);
  const user = await db.user.findUnique({ where: { email: body.email } });
  if (user?.isActive) {
    const token = newToken();
    await db.passwordResetToken.create({ data: { userId: user.id, tokenHash: digest(token), expiresAt: new Date(Date.now() + 3_600_000) } });
    await queueEmail(user.email, "Reset your password", `Dear ${user.name},\n\nUse this link within one hour to choose a new password:\n${env().APP_URL}/reset-password?token=${token}\n\nIf you did not ask for this, you can ignore this email.`);
    void deliverSoon();
  }
  // The same answer either way, so this cannot be used to look up accounts.
  return { message: "If that email has an account, a reset link is on its way." };
});

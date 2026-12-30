import { z } from "zod";
import { db } from "@/server/db";
import { AppError } from "@/server/errors";
import { route } from "@/server/http";
import { audit } from "@/server/services/audit";

export const PATCH = route({ permission: "team.manage", body: z.object({ role: z.string().max(40).optional(), isActive: z.boolean().optional() }) }, async ({ params, body, user }) => {
  if (params.id === user.id) throw new AppError("SELF", "You cannot change your own access.");
  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: params.id }, data: { isActive: body.isActive, ...(body.role && { role: { connect: { key: body.role } } }) } });
    // Access changes apply at once.
    await tx.session.deleteMany({ where: { userId: params.id } });
    await audit(user.id, "user.access", "User", params.id, body, tx);
  });
});

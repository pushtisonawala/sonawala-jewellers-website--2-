import { z } from "zod";
import { db } from "@/server/db";
import { notFound } from "@/server/errors";
import { route } from "@/server/http";

const body = z.object({ productId: z.string().min(1).max(40) });

export const POST = route({ auth: true, body }, async ({ user, body }) => {
  if (!(await db.product.findFirst({ where: { id: body.productId, status: "PUBLISHED" } }))) throw notFound("That piece");
  await db.wishlistItem.upsert({ where: { userId_productId: { userId: user.id, productId: body.productId } }, create: { userId: user.id, productId: body.productId }, update: {} });
});
export const DELETE = route({ auth: true, body }, async ({ user, body }) => {
  await db.wishlistItem.deleteMany({ where: { userId: user.id, productId: body.productId } });
});

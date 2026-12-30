import type { ReviewStatus } from "@prisma/client";
import { db } from "../db";
import { AppError, notFound } from "../errors";
import { audit } from "./audit";

export async function submitReview(slug: string, userId: string, input: { rating: number; title?: string; body: string }) {
  const p = await db.product.findFirst({ where: { slug, status: "PUBLISHED" } });
  if (!p) throw notFound("That piece");
  const bought = await db.orderItem.findFirst({ where: { productId: p.id, order: { userId, status: "DELIVERED" } } });
  if (!bought) throw new AppError("NOT_PURCHASED", "Reviews are open to customers whose order of this piece has been delivered.", 403);
  const data = { ...input, isVerified: true, status: "PENDING" as const };
  await db.review.upsert({ where: { productId_userId: { productId: p.id, userId } }, create: { ...data, productId: p.id, userId }, update: data });
  await recalculate(p.id);
}

/** Real approved reviews always replace the sample ratings that came with the design. */
async function recalculate(productId: string) {
  const r = await db.review.aggregate({ where: { productId, status: "APPROVED" }, _avg: { rating: true }, _count: true });
  const p = await db.product.findUniqueOrThrow({ where: { id: productId }, select: { ratingIsDemo: true } });
  if (!r._count && p.ratingIsDemo) return;
  await db.product.update({ where: { id: productId }, data: { ratingAvg: r._avg.rating, ratingCount: r._count, ratingIsDemo: false } });
}
export async function moderateReview(id: string, status: ReviewStatus, staffId: string) {
  const r = await db.review.update({ where: { id }, data: { status } });
  await recalculate(r.productId);
  await audit(staffId, "review.moderate", "Review", id, { status });
}

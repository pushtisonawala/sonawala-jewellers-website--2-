import { z } from "zod";
import { db } from "@/server/db";
import { AppError, notFound } from "@/server/errors";
import { route } from "@/server/http";
import { audit } from "@/server/services/audit";
import { saveImage } from "@/server/services/storage";

export const POST = route({ permission: "catalogue.manage", limit: [60, 600] }, async ({ req, params, user }) => {
  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) throw new AppError("NO_FILE", "Choose an image to upload.");
  const p = await db.product.findUnique({ where: { id: params.id }, include: { _count: { select: { images: true } } } });
  if (!p) throw notFound("That piece");
  if (p._count.images >= 10) throw new AppError("TOO_MANY", "A piece can have up to 10 photos.");
  const url = await saveImage(file);
  const alt = String(form?.get("alt") || p.name).slice(0, 160);
  await audit(user.id, "product.image.add", "Product", p.id);
  return db.productImage.create({ data: { productId: p.id, url, alt, sortOrder: p._count.images } });
});

/** Saves the photo order. The first photo is the main one. */
export const PUT = route({ permission: "catalogue.manage", body: z.object({ ids: z.array(z.string()).max(10) }) }, async ({ params, body }) => {
  await db.$transaction(body.ids.map((id, sortOrder) => db.productImage.update({ where: { id, productId: params.id }, data: { sortOrder } })));
});
export const DELETE = route({ permission: "catalogue.manage", body: z.object({ id: z.string() }) }, async ({ params, body, user }) => {
  const p = await db.product.findUniqueOrThrow({ where: { id: params.id }, include: { _count: { select: { images: true } } } });
  if (p.status === "PUBLISHED" && p._count.images <= 1) throw new AppError("LAST_IMAGE", "A published piece needs at least one photo.");
  await db.productImage.delete({ where: { id: body.id, productId: params.id } });
  await audit(user.id, "product.image.remove", "Product", params.id);
});

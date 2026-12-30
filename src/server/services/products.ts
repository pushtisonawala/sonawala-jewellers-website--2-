import type { ProductStatus } from "@prisma/client";
import { db } from "../db";
import { AppError } from "../errors";
import type { ProductInput } from "@/lib/schemas";
import { audit } from "./audit";

export async function saveProduct(id: string | null, input: ProductInput, staffId: string) {
  const { collectionIds, gemstones, attributes, variants, ...fields } = input;
  return db.$transaction(async (tx) => {
    const links = collectionIds.map((c) => ({ id: c }));
    const stones = gemstones.map((g) => ({ type: g.type, details: g.details }));
    const attrs = attributes.map((a, sortOrder) => ({ ...a, sortOrder }));
    const p = id
      ? await tx.product.update({ where: { id }, data: { ...fields, collections: { set: links }, gemstones: { deleteMany: {}, create: stones }, attributes: { deleteMany: {}, create: attrs } } })
      : await tx.product.create({ data: { ...fields, collections: { connect: links }, gemstones: { create: stones }, attributes: { create: attrs } } });
    const keep = variants.flatMap((v) => v.id ?? []);
    await tx.productVariant.updateMany({ where: { productId: p.id, id: { notIn: keep } }, data: { isActive: false } });
    for (const [sortOrder, v] of variants.entries()) {
      const data = { sku: v.sku, label: v.label, weightMg: v.weightMg, lowStock: v.lowStock, sortOrder, isActive: true };
      if (!v.id) {
        const row = await tx.productVariant.create({ data: { ...data, productId: p.id, stock: v.stock } });
        if (v.stock) await tx.inventoryMovement.create({ data: { variantId: row.id, delta: v.stock, reason: "INITIAL" } });
        continue;
      }
      // Applied as a change from what the form showed, so a sale made meanwhile is not overwritten.
      const delta = v.stock - (v.stockWas ?? v.stock);
      if (delta < 0) {
        const r = await tx.productVariant.updateMany({ where: { id: v.id, productId: p.id, stock: { gte: -delta } }, data: { stock: { increment: delta } } });
        if (!r.count) throw new AppError("STOCK_CHANGED", `${v.label}: some of this stock has just sold. Reload and try again.`, 409);
      }
      await tx.productVariant.update({ where: { id: v.id, productId: p.id }, data: { ...data, ...(delta > 0 && { stock: { increment: delta } }) } });
      if (delta) await tx.inventoryMovement.create({ data: { variantId: v.id, delta, reason: "ADJUSTMENT", reference: staffId } });
    }
    await audit(staffId, id ? "product.update" : "product.create", "Product", p.id, { sku: p.sku }, tx);
    return p;
  });
}

export async function setProductStatus(id: string, status: ProductStatus, staffId: string) {
  if (status === "PUBLISHED") {
    const p = await db.product.findUniqueOrThrow({ where: { id }, include: { _count: { select: { images: true, variants: { where: { isActive: true } } } } } });
    if (!p._count.images) throw new AppError("NO_IMAGE", "Add at least one photo before publishing.");
    if (!p._count.variants) throw new AppError("NO_VARIANT", "Add at least one size before publishing.");
  }
  await db.product.update({ where: { id }, data: { status } });
  await audit(staffId, "product.status", "Product", id, { status });
}
export async function deleteProduct(id: string, staffId: string) {
  if (await db.orderItem.count({ where: { productId: id } })) throw new AppError("HAS_ORDERS", "This piece appears in past orders. Archive it instead, so order history stays complete.", 409);
  const p = await db.product.delete({ where: { id } });
  await audit(staffId, "product.delete", "Product", id, { sku: p.sku, name: p.name });
}

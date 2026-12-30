import type { MetadataRoute } from "next";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { CONTENT_BLOCKS } from "@/lib/content";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env().APP_URL;
  const products = await db.product.findMany({ where: { status: "PUBLISHED" }, select: { slug: true, updatedAt: true } });
  return [...["", "/collections", "/showroom", "/stylist", "/try-on"].map((p) => ({ url: base + p })), ...CONTENT_BLOCKS.flatMap((b) => (b.slug ? [{ url: `${base}/info/${b.slug}` }] : [])), ...products.map((p) => ({ url: `${base}/products/${p.slug}`, lastModified: p.updatedAt }))];
}

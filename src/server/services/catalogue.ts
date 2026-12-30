import { Prisma } from "@prisma/client";
import { db } from "../db";
import { currentRates } from "./rates";
import { priceOf, ratePerGram, type Rates } from "@/lib/pricing";
import { grams, METAL_SHORT } from "@/lib/format";
import type { ShoppingIntent } from "@/lib/query-parser";

export const cardInclude = {
  images: { orderBy: { sortOrder: "asc" }, take: 1 },
  variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" } },
  collections: { where: { isActive: true }, select: { slug: true, kind: true } },
  category: { select: { slug: true, name: true } },
  gemstones: { select: { type: true } },
} satisfies Prisma.ProductInclude;
export type CardRow = Prisma.ProductGetPayload<{ include: typeof cardInclude }>;

/** What the browser and the AI stylist see. Prices are always computed here, never stored. */
export function toCard(p: CardRow, rates: Rates) {
  const variants = p.variants.map((v) => ({ id: v.id, label: v.label, weightMg: v.weightMg, stock: v.stock, ...priceOf(p, v.weightMg, rates) }));
  const main = variants.find((v) => v.stock > 0) ?? variants[0];
  const stock = variants.reduce((n, v) => n + v.stock, 0);
  return {
    id: p.id, slug: p.slug, sku: p.sku, name: p.name, shortName: p.shortName, badge: p.badge,
    metal: p.metal, metalShort: METAL_SHORT[p.metal], purityLabel: p.purityLabel,
    category: p.category, crafts: p.collections.filter((c) => c.kind === "CRAFT").map((c) => c.slug), occasions: p.occasions,
    gemstones: [...new Set(p.gemstones.map((g) => g.type))],
    image: p.images[0]?.url ?? "/images/placeholder.svg", imageAlt: p.images[0]?.alt ?? p.name,
    weight: main ? grams(main.weightMg) : "", price: main?.price ?? 0, compareAt: main?.compareAt ?? null,
    ratingAvg: p.ratingAvg, ratingCount: p.ratingCount, stock, variants,
    tryOnAsset: p.tryOnAsset, tryOnAnchor: p.tryOnAnchor,
  };
}
export type ProductCard = ReturnType<typeof toCard>;

export type CatalogueFilter = {
  craft?: string; category?: string; occasion?: string; collection?: string; gemstone?: string;
  min?: number; max?: number; sort?: "featured" | "low" | "high" | "new"; intent?: ShoppingIntent; ids?: string[]; tryOn?: boolean;
};

export async function listProducts(f: CatalogueFilter = {}): Promise<ProductCard[]> {
  const AND: Prisma.ProductWhereInput[] = [{ status: "PUBLISHED" }, { variants: { some: { isActive: true } } }];
  if (f.craft) AND.push({ collections: { some: { slug: f.craft, isActive: true } } });
  if (f.collection) AND.push({ collections: { some: { slug: f.collection, isActive: true } } });
  if (f.category) AND.push({ category: { slug: f.category } });
  if (f.occasion) AND.push({ occasions: { has: f.occasion } });
  if (f.gemstone) AND.push({ gemstones: { some: { type: { equals: f.gemstone, mode: "insensitive" } } } });
  if (f.ids) AND.push({ id: { in: f.ids } });
  if (f.tryOn) AND.push({ tryOnAsset: { not: null } });
  const i = f.intent;
  if (i) {
    // "22K Kundan" means a Kundan piece in 22K, so each named craft must match.
    for (const slug of i.crafts) AND.push({ collections: { some: { slug } } });
    if (i.categories.length) AND.push({ category: { slug: { in: i.categories } } });
    if (i.occasions.length) AND.push({ occasions: { hasSome: i.occasions } });
    if (i.gemstone) AND.push({ gemstones: { some: { type: { contains: i.gemstone, mode: "insensitive" } } } });
    for (const t of i.terms) {
      const contains = { contains: t, mode: "insensitive" as const };
      AND.push({ OR: [{ name: contains }, { description: contains }, { sku: contains }, { category: { name: contains } }, { gemstones: { some: { type: contains } } }] });
    }
  }
  const [rows, rates] = await Promise.all([
    db.product.findMany({ where: { AND }, include: cardInclude, orderBy: [{ featuredRank: "asc" }, { createdAt: "desc" }] }),
    currentRates(),
  ]);
  // Live prices exist only after applying today's rate, so price filters and sorting run here.
  const min = f.min ?? i?.minPrice, max = f.max ?? i?.maxPrice;
  let cards = rows.map((r) => toCard(r, rates)).filter((c) => (min === undefined || c.price >= min) && (max === undefined || c.price <= max));
  if (f.sort === "low") cards = cards.sort((a, b) => a.price - b.price);
  if (f.sort === "high") cards = cards.sort((a, b) => b.price - a.price);
  if (f.sort === "new") {
    const at = new Map(rows.map((r) => [r.id, r.createdAt.getTime()]));
    cards = cards.sort((a, b) => at.get(b.id)! - at.get(a.id)!);
  }
  return cards;
}

export async function getProduct(slug: string) {
  const p = await db.product.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: {
      ...cardInclude,
      images: { orderBy: { sortOrder: "asc" } },
      gemstones: true,
      attributes: { orderBy: { sortOrder: "asc" } },
      reviews: { where: { status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 20, include: { user: { select: { name: true } } } },
    },
  });
  if (!p) return null;
  const rates = await currentRates();
  return { ...toCard(p, rates), row: p, rates, perGram: Math.round(ratePerGram(rates, p.metal)) };
}

type Seen = { ids?: string[]; wishlist?: string[] };
/** Scores by shared craft, occasion, metal, budget and what was bought together; favours a different kind of piece. */
export async function recommend(base: ProductCard, seen: Seen = {}, limit = 4) {
  const [all, together] = await Promise.all([
    listProducts(),
    db.$queryRaw<{ productId: string; n: bigint }[]>`
      SELECT b."productId", count(*) AS n FROM "OrderItem" a
      JOIN "OrderItem" b ON a."orderId" = b."orderId" AND a."productId" <> b."productId"
      JOIN "Order" o ON o.id = a."orderId" AND o."paidAt" IS NOT NULL
      WHERE a."productId" = ${base.id} AND b."productId" IS NOT NULL GROUP BY 1`,
  ]);
  const bought = new Map(together.map((t) => [t.productId, Number(t.n)]));
  const liked = all.filter((p) => p.id !== base.id).filter((p) => seen.ids?.includes(p.id) || seen.wishlist?.includes(p.id));
  const likedCrafts = new Set(liked.flatMap((p) => p.crafts));
  const score = (p: ProductCard) =>
    p.crafts.filter((c) => base.crafts.includes(c)).length * 3 +
    p.occasions.filter((o) => base.occasions.includes(o)).length +
    (p.metal === base.metal ? 2 : 0) +
    (p.category.slug !== base.category.slug ? 3 : 0) +
    Math.min(bought.get(p.id) ?? 0, 5) * 2 +
    (seen.wishlist?.includes(p.id) ? 2 : 0) +
    p.crafts.filter((c) => likedCrafts.has(c)).length -
    Math.min(Math.abs(Math.log((p.price || 1) / (base.price || 1))) * 3, 5) -
    (p.stock ? 0 : 5);
  return all.filter((p) => p.id !== base.id).map((p) => [score(p), p] as const).sort((a, b) => b[0] - a[0]).slice(0, limit).map(([, p]) => p);
}

export async function categoryFloor(tiles: readonly { craft?: string; category?: string }[]) {
  const all = await listProducts();
  return tiles.map((t) => {
    const prices = all.filter((p) => (!t.craft || p.crafts.includes(t.craft)) && (!t.category || p.category.slug === t.category)).map((p) => p.price);
    return prices.length ? Math.min(...prices) : null;
  });
}

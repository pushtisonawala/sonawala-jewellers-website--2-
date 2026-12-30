import type { Prisma } from "@prisma/client";
import { db, type Tx } from "../db";
import { digest } from "../crypto";
import { AppError, notFound } from "../errors";
import type { CartOwner } from "../auth";
import { currentRates, refreshIfStale } from "./rates";
import { couponDiscount, gstIncluded, priceOf } from "@/lib/pricing";
import { grams } from "@/lib/format";

export const MAX_PER_PIECE = 5;
const LOCK_MINUTES = 30;

const include = {
  coupon: true,
  lockedRate: true,
  items: {
    orderBy: { createdAt: "asc" },
    include: { variant: { include: { product: { include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } } } } } },
  },
} satisfies Prisma.CartInclude;
export type CartRow = Prisma.CartGetPayload<{ include: typeof include }>;

const whereOwner = (o: CartOwner) => (o.userId ? { userId: o.userId } : o.token ? { tokenHash: digest(o.token) } : null);

export async function findCart(owner: CartOwner, tx: Tx = db) {
  const where = whereOwner(owner);
  return where ? tx.cart.findUnique({ where, include }) : null;
}
async function ensureCart(owner: CartOwner) {
  const where = whereOwner(owner);
  if (!where) throw new AppError("NO_CART", "Your bag could not be opened. Please allow cookies and try again.");
  return db.cart.upsert({ where, create: where, update: {}, select: { id: true } });
}

/** Works out every figure for a bag on the server. The browser never sends a price. */
export async function quoteCart(cart: CartRow | null, opts: { email?: string } = {}) {
  const live = await currentRates();
  const lockValid = Boolean(cart?.lockedRate && cart.lockedUntil && cart.lockedUntil > new Date());
  const rates = lockValid ? cart!.lockedRate! : live;
  const lines = (cart?.items ?? []).map((item) => {
    const v = item.variant, p = v.product;
    const price = priceOf(p, v.weightMg, rates);
    const available = p.status === "PUBLISHED" && v.isActive ? v.stock : 0;
    return {
      id: item.id, variantId: v.id, productId: p.id, slug: p.slug, name: p.name, shortName: p.shortName, sku: v.sku, metal: p.metal,
      variantLabel: v.label, purityLabel: p.purityLabel, weightMg: v.weightMg, weight: grams(v.weightMg), image: p.images[0]?.url ?? "/images/placeholder.svg",
      quantity: item.quantity, available, ...price, lineTotal: price.price * item.quantity,
      problem: available === 0 ? "No longer available" : item.quantity > available ? `Only ${available} left` : null,
    };
  });
  const subtotal = lines.reduce((n, l) => n + l.lineTotal, 0);
  let discount = 0, couponProblem: string | null = null;
  if (cart?.coupon && lines.length) {
    const problem = await couponBlocked(cart.coupon, opts.email);
    const r = problem ? { discount: 0, problem } : couponDiscount(cart.coupon, subtotal, lines.map((l) => l.metal));
    discount = r.discount;
    couponProblem = r.problem ?? null;
  }
  const total = subtotal - discount;
  return {
    lines, itemCount: lines.reduce((n, l) => n + l.quantity, 0), subtotal, discount, total, taxIncluded: gstIncluded(total),
    coupon: cart?.coupon ? { code: cart.coupon.code, description: cart.coupon.description, problem: couponProblem } : null,
    rate: rates, lockedUntil: lockValid ? cart!.lockedUntil!.toISOString() : null,
    hasProblem: lines.some((l) => l.problem),
  };
}
export type Quote = Awaited<ReturnType<typeof quoteCart>>;

type CouponRow = NonNullable<CartRow["coupon"]>;
export async function couponBlocked(c: CouponRow, email?: string, tx: Tx = db): Promise<string | null> {
  const now = new Date();
  if (!c.isActive || (c.startsAt && c.startsAt > now)) return `${c.code} is not active.`;
  if (c.endsAt && c.endsAt < now) return `${c.code} has expired.`;
  if (c.usageLimit !== null && (await tx.couponRedemption.count({ where: { couponId: c.id } })) >= c.usageLimit) return `${c.code} has been fully redeemed.`;
  if (c.perCustomer !== null && email && (await tx.couponRedemption.count({ where: { couponId: c.id, email } })) >= c.perCustomer) return `${c.code} has already been used with this email.`;
  return null;
}

export async function cartCount(owner: CartOwner) {
  const where = whereOwner(owner);
  if (!where) return 0;
  const r = await db.cartItem.aggregate({ where: { cart: where }, _sum: { quantity: true } });
  return r._sum.quantity ?? 0;
}

export async function addItem(owner: CartOwner, variantId: string, quantity = 1) {
  const v = await db.productVariant.findFirst({ where: { id: variantId, isActive: true, product: { status: "PUBLISHED" } } });
  if (!v) throw notFound("That piece");
  const cart = await ensureCart(owner);
  await db.$transaction(async (tx) => {
    // Locks the bag so two quick taps cannot both pass the stock check.
    await tx.$queryRaw`SELECT id FROM "Cart" WHERE id = ${cart.id} FOR UPDATE`;
    const have = await tx.cartItem.findUnique({ where: { cartId_variantId: { cartId: cart.id, variantId } } });
    const next = (have?.quantity ?? 0) + quantity;
    if (next > v.stock) throw new AppError("OUT_OF_STOCK", v.stock === 0 ? "This piece is out of stock." : `Only ${v.stock} available, and your bag already has ${have?.quantity ?? 0}.`, 409);
    if (next > MAX_PER_PIECE) throw new AppError("LIMIT", `You can order up to ${MAX_PER_PIECE} of one piece online. Call the showroom for more.`, 409);
    await tx.cartItem.upsert({ where: { cartId_variantId: { cartId: cart.id, variantId } }, create: { cartId: cart.id, variantId, quantity }, update: { quantity: next } });
  });
  return cartCount(owner);
}

export async function setQuantity(owner: CartOwner, itemId: string, quantity: number) {
  const where = whereOwner(owner);
  const item = where && (await db.cartItem.findFirst({ where: { id: itemId, cart: where }, include: { variant: true } }));
  if (!item) throw notFound("That bag item");
  if (quantity <= 0) await db.cartItem.delete({ where: { id: item.id } });
  else {
    if (quantity > item.quantity && quantity > item.variant.stock) throw new AppError("OUT_OF_STOCK", `Only ${item.variant.stock} available.`, 409);
    if (quantity > MAX_PER_PIECE) throw new AppError("LIMIT", `You can order up to ${MAX_PER_PIECE} of one piece online.`, 409);
    await db.cartItem.update({ where: { id: item.id }, data: { quantity } });
  }
}

export async function applyCoupon(owner: CartOwner, code: string | null) {
  const cart = await findCart(owner);
  if (!cart?.items.length) throw new AppError("EMPTY_CART", "Your bag is empty.");
  if (!code) {
    await db.cart.update({ where: { id: cart.id }, data: { couponId: null } });
    return;
  }
  const coupon = await db.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
  if (!coupon) throw new AppError("COUPON_INVALID", "That code is not recognised.");
  const q = await quoteCart({ ...cart, coupon });
  if (q.coupon?.problem) throw new AppError("COUPON_INVALID", q.coupon.problem);
  await db.cart.update({ where: { id: cart.id }, data: { couponId: coupon.id } });
}

/** Holds today's rate for this bag while the customer checks out. */
export async function lockRate(owner: CartOwner) {
  const cart = await findCart(owner);
  if (!cart?.items.length || (cart.lockedUntil && cart.lockedUntil > new Date())) return;
  // The price being promised should be a current one, even if the site has just woken up.
  await refreshIfStale();
  const rate = await currentRates();
  await db.cart.update({ where: { id: cart.id }, data: { lockedRateId: rate.id, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) } });
}

/** Moves a visitor's bag into their account when they sign in. */
export async function mergeGuestCart(token: string | undefined, userId: string) {
  if (!token) return;
  const guest = await db.cart.findUnique({ where: { tokenHash: digest(token) }, include: { items: { include: { variant: true } } } });
  if (!guest) return;
  const mine = await db.cart.findUnique({ where: { userId } });
  if (!mine) {
    await db.cart.update({ where: { id: guest.id }, data: { userId, tokenHash: null } });
    return;
  }
  await db.$transaction(async (tx) => {
    for (const i of guest.items) {
      const cap = Math.max(1, Math.min(MAX_PER_PIECE, i.variant.stock));
      const have = await tx.cartItem.findUnique({ where: { cartId_variantId: { cartId: mine.id, variantId: i.variantId } } });
      await tx.cartItem.upsert({
        where: { cartId_variantId: { cartId: mine.id, variantId: i.variantId } },
        create: { cartId: mine.id, variantId: i.variantId, quantity: Math.min(i.quantity, cap) },
        update: { quantity: Math.min((have?.quantity ?? 0) + i.quantity, cap) },
      });
    }
    if (guest.couponId && !mine.couponId) await tx.cart.update({ where: { id: mine.id }, data: { couponId: guest.couponId } });
    await tx.cart.delete({ where: { id: guest.id } });
  });
}

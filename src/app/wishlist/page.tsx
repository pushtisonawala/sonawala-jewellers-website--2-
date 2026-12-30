import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/page-shell";
import { ProductCard } from "@/components/product-card";
import { btn, cx, Empty } from "@/components/ui";
import { getUser } from "@/server/auth";
import { db } from "@/server/db";
import { listProducts } from "@/server/services/catalogue";

export const metadata: Metadata = { title: "Wishlist", robots: { index: false } };
export default async function Wishlist() {
  const user = await getUser();
  const saved = user ? await db.wishlistItem.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }) : [];
  const products = saved.length ? await listProducts({ ids: saved.map((s) => s.productId) }) : [];
  return (
    <PageShell title="Saved pieces">
      {!user ? <Empty title="Sign in to keep a wishlist" text="Save pieces you love and find them on any device."><Link href="/login?next=/wishlist" className={cx(btn.primary, "px-6 py-3 text-label-lg")}>Sign In</Link></Empty>
      : products.length ? <div className="grid grid-cols-2 gap-x-3 gap-y-8 lg:grid-cols-4 lg:gap-6">{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      : <Empty title="Nothing saved yet" text="Tap the heart on any piece to keep it here."><Link href="/collections" className={cx(btn.primary, "px-6 py-3 text-label-lg")}>Shop Jewellery</Link></Empty>}
    </PageShell>
  );
}

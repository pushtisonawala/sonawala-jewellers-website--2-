import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CollectionFilters, MobileFilters, SortSelect } from "@/components/collection-filters";
import { Footer } from "@/components/footer";
import { SiteHeader } from "@/components/header";
import { ProductCard } from "@/components/product-card";
import { OfferBar } from "@/components/rate-bar";
import { btn, cx, Empty } from "@/components/ui";
import { db } from "@/server/db";
import { listProducts } from "@/server/services/catalogue";
import { CRAFTS, OCCASIONS, PRICE_BANDS } from "@/lib/brand";
import { CATEGORY_ART, METAL_TILES } from "@/lib/home";
import { inr } from "@/lib/format";
import { hasIntent, parseShoppingQuery, type ShoppingIntent } from "@/lib/query-parser";

type Search = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.slice(0, 200) || undefined;

export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const s = await searchParams;
  const slug = one(s.craft) ?? one(s.collection);
  const c = slug ? await db.collection.findUnique({ where: { slug } }) : null;
  return { title: c?.name ?? "All jewellery", robots: one(s.q) ? { index: false } : undefined };
}

function describe(i: ShoppingIntent) {
  return [
    ...i.crafts.map((c) => CRAFTS.find((x) => x.slug === c)?.nav), ...i.categories, ...i.occasions.map((o) => OCCASIONS.find((x) => x.value === o)?.label), i.gemstone,
    i.minPrice && i.maxPrice ? `${inr(i.minPrice)} to ${inr(i.maxPrice)}` : i.maxPrice ? `up to ${inr(i.maxPrice)}` : i.minPrice ? `from ${inr(i.minPrice)}` : null, ...i.terms.map((t) => `“${t}”`),
  ].filter(Boolean).join(", ");
}

export default async function Collections({ searchParams }: { searchParams: Search }) {
  const s = await searchParams;
  const q = one(s.q), craft = one(s.craft), collection = one(s.collection), category = one(s.category), occasion = one(s.occasion);
  const band = PRICE_BANDS.find((b) => b.value === one(s.price));
  const sort = (["low", "high", "new"] as const).find((x) => x === one(s.sort)) ?? "featured";
  const parsed = q ? parseShoppingQuery(q) : undefined;
  const intent = parsed && hasIntent(parsed) ? parsed : undefined;
  const [products, named, cat, categories] = await Promise.all([
    listProducts({ craft, collection, category, occasion, min: band?.min, max: band?.max, sort, intent }),
    craft || collection ? db.collection.findUnique({ where: { slug: craft ?? collection } }) : null, category ? db.category.findUnique({ where: { slug: category } }) : null,
    db.category.findMany({ where: { products: { some: { status: "PUBLISHED" } } }, orderBy: { sortOrder: "asc" } }),
  ]);
  const name = q ? `Results for “${q}”` : named && cat ? `${named.shortName} ${cat.name}` : (named?.name ?? cat?.name);
  const art = q ? undefined : [...METAL_TILES, ...CATEGORY_ART].find((t) => ("craft" in t ? t.craft === craft : "collection" in t ? t.collection === collection : t.category === category)) ?? (craft || category || collection ? undefined : METAL_TILES[1]);
  const filters = { categories: categories.map((c) => ({ slug: c.slug, name: c.name })) };
  return (
    <>
      <OfferBar />
      <SiteHeader tabs={false} />
      <main id="main">
        <div className="overflow-hidden bg-gulabi-soft">
          <div className="mx-auto flex h-36 max-w-7xl items-center justify-between px-4 lg:h-56 lg:px-6">
            <div className="min-w-0 max-w-[62%]"><h1 className="break-words font-display text-headline-lg lg:text-display-lg">{name ?? "All jewellery"}</h1>{intent && <p className="mt-1 text-body-md">Matching {describe(intent)}</p>}</div>
            {art && <Image src={art.image} alt="" width={520} height={420} priority className="h-[84%] w-[42%] max-w-[420px] object-contain [filter:drop-shadow(0_10px_10px_rgb(96_58_44/.3))]" />}
          </div>
        </div>
        <div className="mx-auto w-full max-w-7xl px-4 pb-14 pt-5 lg:min-h-[800px] lg:px-6 lg:pb-24 lg:pt-8">
        <div className="mb-4 flex items-center justify-between gap-3 lg:mb-8"><p className="text-body-md text-muted max-lg:hidden">{products.length} {products.length === 1 ? "piece" : "pieces"}</p><div className="hidden shrink-0 lg:block"><SortSelect /></div></div>
        <MobileFilters {...filters} count={products.length} />
        <div className="grid items-start gap-12 lg:grid-cols-[250px_1fr]">
          <aside className="hidden flex-col gap-5 lg:sticky lg:top-36 lg:flex"><CollectionFilters {...filters} /></aside>
          <div>
            {products.length ? (
              <div className="grid grid-cols-2 gap-x-3 gap-y-7 lg:grid-cols-3 lg:gap-x-6 lg:gap-y-10">{products.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 3} />)}</div>
            ) : (
              <Empty title="No pieces match" text="Try a wider price range or another craft. Our stylist can also suggest something close.">
                <div className="flex flex-wrap justify-center gap-2"><Link href="/collections" className={cx(btn.primary, "px-6 py-3 text-label-lg")}>See all jewellery</Link><Link href="/stylist" className={cx(btn.outline, "px-6 py-3 text-label-lg")}>Ask the stylist</Link></div>
              </Empty>
            )}
          </div>
        </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

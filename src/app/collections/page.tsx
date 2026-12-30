import type { Metadata } from "next";
import Link from "next/link";
import { CollectionFilters, MobileFilters, SortSelect } from "@/components/collection-filters";
import { Footer } from "@/components/footer";
import { SiteHeader } from "@/components/header";
import { ProductCard } from "@/components/product-card";
import { RateBar } from "@/components/rate-bar";
import { btn, cx, Empty } from "@/components/ui";
import { db } from "@/server/db";
import { listProducts } from "@/server/services/catalogue";
import { currentRates } from "@/server/services/rates";
import { CRAFTS, OCCASIONS, PRICE_BANDS } from "@/lib/brand";
import { inr } from "@/lib/format";
import { ratePerGram } from "@/lib/pricing";
import { hasIntent, parseShoppingQuery, type ShoppingIntent } from "@/lib/query-parser";

type Search = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.slice(0, 200) || undefined;

export async function generateMetadata({ searchParams }: { searchParams: Search }): Promise<Metadata> {
  const s = await searchParams;
  const slug = one(s.craft) ?? one(s.collection);
  const c = slug ? await db.collection.findUnique({ where: { slug } }) : null;
  return { title: c?.name ?? "Varanasi Fine Jewellery Collection", robots: one(s.q) ? { index: false } : undefined };
}

function describe(i: ShoppingIntent) {
  return [
    ...i.crafts.map((c) => CRAFTS.find((x) => x.slug === c)?.nav), ...i.categories, ...i.occasions.map((o) => OCCASIONS.find((x) => x.value === o)?.label), i.gemstone,
    i.minPrice && i.maxPrice ? `${inr(i.minPrice)} to ${inr(i.maxPrice)}` : i.maxPrice ? `up to ${inr(i.maxPrice)}` : i.minPrice ? `from ${inr(i.minPrice)}` : null, ...i.terms.map((t) => `“${t}”`),
  ].filter(Boolean).join(" · ");
}

/** What a 5 g Kundan pair costs today, using the making charge of the Kundan earrings we sell. */
async function budgetGuide() {
  const [rates, sample] = await Promise.all([currentRates(), db.product.findFirst({ where: { status: "PUBLISHED", category: { slug: "earrings" }, collections: { some: { slug: "kundan-polki" } }, pricingMode: "LIVE_RATE" }, include: { variants: { take: 1 } } })]);
  const g = ratePerGram(rates, "GOLD_22K");
  if (!sample?.variants[0]) return `Today's 22K rate is ${inr(Math.round(g))}/g.`;
  const total = g * 5 + (sample.makingCharge * 5000) / sample.variants[0].weightMg;
  return `Based on today's 22K rate (${inr(Math.round(g))}/g), a 5g Kundan pair fits around ${inr(Math.round(total / 50_000) * 50_000)}.`;
}

export default async function Collections({ searchParams }: { searchParams: Search }) {
  const s = await searchParams;
  const q = one(s.q), craft = one(s.craft), collection = one(s.collection), category = one(s.category), occasion = one(s.occasion);
  const band = PRICE_BANDS.find((b) => b.value === one(s.price));
  const sort = (["low", "high", "new"] as const).find((x) => x === one(s.sort)) ?? "featured";
  const parsed = q ? parseShoppingQuery(q) : undefined;
  const intent = parsed && hasIntent(parsed) ? parsed : undefined;
  const [products, all, named, cat, guide, categories] = await Promise.all([
    listProducts({ craft, collection, category, occasion, min: band?.min, max: band?.max, sort, intent }), listProducts(),
    craft || collection ? db.collection.findUnique({ where: { slug: craft ?? collection } }) : null, category ? db.category.findUnique({ where: { slug: category } }) : null,
    budgetGuide(), db.category.findMany({ where: { products: { some: { status: "PUBLISHED" } } }, orderBy: { sortOrder: "asc" } }),
  ]);
  const name = q ? `Results for “${q}”` : named && cat ? `${named.shortName} ${cat.name}` : (named?.name ?? cat?.name);
  const filters = { categories: categories.map((c) => ({ slug: c.slug, name: c.name })), guide };
  return (
    <>
      <RateBar />
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-7xl px-4 py-4 lg:min-h-[800px] lg:px-6 lg:py-8">
        <div className="mb-4 flex items-center justify-between gap-3 lg:mb-6 lg:border-b lg:border-line lg:pb-4">
          <div className="flex min-w-0 flex-col gap-1">
            <nav aria-label="Breadcrumb" className="text-label-sm text-muted"><Link href="/" className="hover:underline">Home</Link> / <span className="lg:hidden">Collection</span><span className="hidden lg:inline">{name ?? "All Jewellery"}</span></nav>
            <h1 className="break-words font-serif text-headline-md lg:text-headline-lg">{name ?? <><span className="lg:hidden">All Jewellery</span><span className="hidden lg:inline">Varanasi Fine Jewellery Collection</span></>}</h1>
            {intent && <p className="text-body-md text-muted">Matching: {describe(intent)}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="font-mono text-mono-sm tabular-nums text-muted lg:hidden">{products.length} {products.length === 1 ? "item" : "items"}</span>
            <span className="hidden font-mono text-mono-md tabular-nums text-muted lg:inline">Showing {products.length} of {all.length} pieces</span>
            <div className="hidden lg:block"><SortSelect /></div>
          </div>
        </div>
        <MobileFilters {...filters} />
        <div className="grid items-start gap-6 lg:grid-cols-12">
          <aside className="hidden flex-col gap-4 rounded-lg border border-line bg-bright p-4 lg:col-span-3 lg:flex"><CollectionFilters {...filters} /></aside>
          <div className="lg:col-span-9">
            {products.length ? (
              <div className="grid grid-cols-2 items-stretch gap-3 md:grid-cols-3 lg:gap-4">{products.map((p, i) => <ProductCard key={p.id} product={p} showWeight priority={i < 3} />)}</div>
            ) : (
              <Empty title="No pieces match" text="Try a wider price range or another craft. Our stylist can also suggest something close.">
                <div className="flex flex-wrap justify-center gap-2"><Link href="/collections" className={cx(btn.primary, "px-6 py-2 text-label-lg")}>See All Jewellery</Link><Link href="/stylist" className={cx(btn.outline, "px-6 py-2 text-label-lg")}>Ask AI Stylist</Link></div>
              </Empty>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

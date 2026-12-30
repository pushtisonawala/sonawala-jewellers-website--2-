import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Footer } from "@/components/footer";
import { ContextHeader, HomeLink } from "@/components/header";
import { Icon } from "@/components/icon";
import { ProductCard } from "@/components/product-card";
import { Buy, Gallery } from "@/components/product-detail";
import { RateBar } from "@/components/rate-bar";
import { ReviewForm } from "@/components/review-form";
import { BagButton } from "@/components/shop-buttons";
import { getUser } from "@/server/auth";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { getProduct, recommend } from "@/server/services/catalogue";
import { BRAND } from "@/lib/brand";
import { fmtDate, METAL_NAME } from "@/lib/format";

type Params = Promise<{ slug: string }>;
const load = cache(getProduct);

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await load((await params).slug);
  return p ? { title: p.name, description: p.row.description, openGraph: { images: [p.image] } } : {};
}

export default async function ProductPage({ params }: { params: Params }) {
  const p = await load((await params).slug);
  if (!p) notFound();
  const { row, rates: _r, perGram, ...product } = p;
  const user = await getUser();
  const seen = ((await cookies()).get("ssj_seen")?.value ?? "").split(".").filter(Boolean).slice(0, 8);
  const [saved, bought] = await Promise.all([
    user ? db.wishlistItem.findMany({ where: { userId: user.id }, select: { productId: true } }) : [],
    user ? db.orderItem.findFirst({ where: { productId: p.id, order: { userId: user.id, status: "DELIVERED" } }, select: { id: true } }) : null,
  ]);
  const picks = await recommend(product, { ids: seen, wishlist: saved.map((s) => s.productId) }, 5);
  // The pairing should be a different kind of piece that can be bought today.
  const pair = picks.find((x) => x.stock > 0 && x.category.slug !== product.category.slug) ?? null;
  const related = picks.filter((x) => x.id !== pair?.id).slice(0, 4);
  const facts: [string, string][] = [["Metal", METAL_NAME[row.metal]], ["Weight", product.weight], ...(row.certification ? [["Certification", row.certification] as [string, string]] : []), ...row.gemstones.map((g): [string, string] => [g.type, g.details ?? "Set in this piece"]), ...row.attributes.map((a): [string, string] => [a.name, a.value])];
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Product", name: p.name, sku: p.sku, description: row.description, image: row.images.map((i) => new URL(i.url, env().APP_URL).href), brand: { "@type": "Brand", name: BRAND.name },
    offers: { "@type": "Offer", priceCurrency: "INR", price: p.price / 100, availability: p.stock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", url: `${env().APP_URL}/products/${p.slug}` },
    // Sample ratings are never published to search engines.
    ...(!row.ratingIsDemo && p.ratingCount ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.ratingAvg, reviewCount: p.ratingCount } } : {}),
  };
  return (
    <>
      <script type="application/ld+json" nonce={(await headers()).get("x-nonce") ?? undefined} dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <RateBar />
      <ContextHeader back="Back to Collection" backShort="Collection" href="/collections" title={<HomeLink>{BRAND.name}</HomeLink>} titleShort={<HomeLink>{BRAND.short}</HomeLink>} right={<BagButton />} rightShort={<BagButton compact />} />
      <main id="main" className="mx-auto w-full max-w-7xl px-4 py-4 lg:px-6 lg:py-8">
        <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-6">
          <Gallery images={row.images.map(({ url, alt }) => ({ url, alt }))} product={product} />
          <Buy product={product} description={row.description} makingLabel={row.makingLabel} perGram={perGram} pair={pair} />
        </div>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-2">
          <section className="rounded-lg border border-line bg-bright p-4">
            <h2 className="mb-2 text-title-lg">Details</h2>
            <dl className="divide-y divide-line text-body-md">{facts.map(([k, v]) => <div key={k} className="flex justify-between gap-4 py-2"><dt className="text-muted">{k}</dt><dd className="text-right">{v}</dd></div>)}</dl>
          </section>
          <section className="flex flex-col gap-4 rounded-lg border border-line bg-bright p-4">
            {row.careNotes && <div><h2 className="mb-1 text-title-lg">Care</h2><p className="text-body-md text-muted">{row.careNotes}</p></div>}
            <div><h2 className="mb-1 text-title-lg">Authenticity</h2><p className="text-body-md text-muted">{row.certification ? `${row.certification}. ` : ""}The hallmark certificate travels with the piece in its velvet box. You can also have it checked in front of you at our Bhaironath showroom.</p></div>
          </section>
        </div>

        {related.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-4 font-serif text-headline-md lg:text-headline-lg">Recommended for You</h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:gap-4">{related.map((x) => <ProductCard key={x.id} product={x} showWeight />)}</div>
          </section>
        )}

        {(row.reviews.length > 0 || bought) && (
          <section className="mt-8">
            <h2 className="mb-4 font-serif text-headline-md lg:text-headline-lg">Customer Reviews</h2>
            <div className="grid gap-3 lg:grid-cols-2">
              {row.reviews.map((r) => (
                <article key={r.id} className="rounded-lg border border-line bg-bright p-4">
                  <div className="flex items-center gap-1 text-gold" aria-label={`${r.rating} out of 5`}>{Array.from({ length: r.rating }, (_, i) => <Icon key={i} name="star-fill" size={14} />)}</div>
                  {r.title && <h3 className="mt-1 text-title-md">{r.title}</h3>}
                  <p className="mt-1 text-body-md text-muted">{r.body}</p>
                  <p className="mt-2 text-label-sm text-muted">{r.user.name.split(" ")[0]} • {fmtDate(r.createdAt)}{r.isVerified && " • Verified purchase"}</p>
                </article>
              ))}
              {bought && <ReviewForm slug={p.slug} />}
            </div>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}

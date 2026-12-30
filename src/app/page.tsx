import Image from "next/image";
import Link from "next/link";
import { Footer } from "@/components/footer";
import { SiteHeader } from "@/components/header";
import { Icon } from "@/components/icon";
import { ProductCard } from "@/components/product-card";
import { RateBar } from "@/components/rate-bar";
import { StylistCard } from "@/components/stylist-card";
import { btn, cx } from "@/components/ui";
import { listProducts } from "@/server/services/catalogue";
import { getContent } from "@/server/services/content";
import { HOME_TILES, tileHref } from "@/lib/home";

const PROMISE_ICONS = ["verified_user", "autorenew", "card_giftcard", "storefront"] as const;
const wrap = "mx-auto w-full max-w-7xl px-4 lg:px-6";
const heading = "font-display text-headline-md lg:text-headline-lg";

export default async function Home() {
  const [hero, promises, products] = await Promise.all([getContent("home.hero"), getContent("home.promises"), listProducts()]);
  return (
    <>
      <RateBar />
      <SiteHeader />
      <main id="main">
        <section className="bg-gulabi-soft lg:grid lg:grid-cols-[5fr_7fr]">
          <div className="relative aspect-[5/4] lg:order-2 lg:aspect-auto lg:min-h-[600px]"><Image src={hero.image} alt={hero.imageAlt} fill priority sizes="(min-width:1024px) 60vw, 100vw" className="object-cover object-[62%_50%]" /></div>
          <div className="flex flex-col items-start justify-center gap-4 px-4 pb-10 pt-7 lg:gap-6 lg:px-6 lg:py-16 lg:pl-[max(24px,calc((100vw-1280px)/2+24px))] lg:pr-14">
            <h1 className="text-balance font-display text-display-sm lg:text-display-lg">{hero.heading}</h1>
            <p className="text-pretty text-body-md text-muted lg:hidden">{hero.bodyMobile}</p>
            <p className="hidden max-w-md text-pretty text-body-lg text-muted lg:block">{hero.body}</p>
            <Link href="/collections" className={cx(btn.primary, "mt-1 w-full px-8 py-4 text-label-lg lg:w-auto")}>Shop jewellery</Link>
          </div>
        </section>

        <section className={cx(wrap, "pt-10 lg:pt-20")}>
          <h2 className={cx(heading, "mb-5 lg:mb-8")}>Shop by category</h2>
          <div className="grid grid-cols-3 gap-x-3 gap-y-5 lg:grid-cols-6 lg:gap-6">
            {HOME_TILES.map((t) => (
              <Link key={t.title} href={tileHref(t)} className="group flex flex-col gap-2.5 text-center lg:gap-4">
                <span className="relative block aspect-square overflow-hidden rounded-full bg-gulabi-soft ring-primary ring-offset-4 group-hover:ring-1"><Image src={t.image} alt="" fill sizes="(min-width:1024px) 190px, 30vw" className="object-cover" /></span>
                <h3 className="text-label-md lg:text-title-md">{t.title}</h3>
              </Link>
            ))}
          </div>
        </section>

        <section id="bestsellers" className={cx(wrap, "pt-12 lg:pt-24")}>
          <div className="mb-5 flex items-baseline justify-between lg:mb-8"><h2 className={heading}>Bestsellers</h2><Link href="/collections" className="text-label-md text-primary underline underline-offset-4">View all</Link></div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 lg:grid-cols-4 lg:gap-6">{products.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </section>

        <section className="mt-14 bg-primary text-white lg:mt-24">
          <div className="lg:grid lg:grid-cols-2">
            <div className="relative aspect-[5/4] lg:order-2 lg:aspect-auto lg:min-h-[520px]"><Image src="/images/tryon_model.webp" alt="A woman in a silk saree wearing gold jhumkas" fill sizes="(min-width:1024px) 50vw, 100vw" className="object-cover object-[50%_18%]" /></div>
            <div className="flex flex-col items-start justify-center gap-4 px-4 py-10 lg:gap-6 lg:py-16 lg:pl-[max(24px,calc((100vw-1280px)/2+24px))] lg:pr-20">
              <h2 className="text-balance font-display text-display-sm lg:text-[48px] lg:leading-[50px]">See it on you first.</h2>
              <p className="max-w-md text-body-md text-mist lg:text-body-lg">Try earrings, necklaces and bangles on your own photo. It never leaves your device.</p>
              <Link href="/try-on" className={cx(btn.primary, "w-full bg-white px-8 py-4 text-label-lg !text-primary hover:bg-mist lg:w-auto")}>Try it on</Link>
            </div>
          </div>
        </section>

        <div className={cx(wrap, "py-14 lg:py-24")}><StylistCard /></div>

        <section aria-label="Our promises" className="border-t border-line">
          <div className={cx(wrap, "grid grid-cols-2 gap-x-4 gap-y-8 py-10 lg:grid-cols-4 lg:py-16")}>
            {PROMISE_ICONS.map((icon, i) => (
              <div key={icon} className="flex flex-col gap-2"><Icon name={icon} size={28} className="text-primary" /><h3 className="mt-1 text-title-md">{promises[`title${i + 1}`]}</h3><p className="text-pretty text-label-sm font-normal text-muted lg:text-body-md">{promises[`text${i + 1}`]}</p></div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

import Image from "next/image";
import Link from "next/link";
import { Bestsellers } from "@/components/bestsellers";
import { Footer } from "@/components/footer";
import { SiteHeader } from "@/components/header";
import { Icon } from "@/components/icon";
import { RateBar } from "@/components/rate-bar";
import { StylistCard } from "@/components/stylist-card";
import { btn, cx } from "@/components/ui";
import { aiIsLive } from "@/server/services/ai";
import { categoryFloor, listProducts } from "@/server/services/catalogue";
import { getContent } from "@/server/services/content";
import { HOME_TILES, tileHref } from "@/lib/home";
import { inr } from "@/lib/format";

const PROMISE_ICONS = ["verified_user", "autorenew", "card_giftcard", "location_on"] as const;

export default async function Home() {
  const [hero, promises, products, floors, live] = await Promise.all([getContent("home.hero"), getContent("home.promises"), listProducts(), categoryFloor(HOME_TILES), aiIsLive()]);
  const lead = products.find((p) => p.stock > 0);
  return (
    <>
      <RateBar refresh />
      <SiteHeader aiOnMobile />
      <main id="main" className="flex flex-col gap-6 pb-8 lg:gap-0 lg:pb-0">
        <section className="mx-auto w-full max-w-7xl px-4 pt-4 lg:px-6 lg:py-8">
          <div className="grid items-center gap-3 lg:grid-cols-2 lg:gap-6">
            <div className="order-2 flex flex-col gap-6 lg:order-1 lg:gap-4">
              <div className="flex flex-col gap-2 lg:gap-4">
                <span className="inline-flex items-center gap-1 self-start rounded-full bg-tint px-3 py-1 text-label-sm text-primary"><Icon name="verified" size={14} className="hidden lg:block" /><span className="lg:hidden">{hero.badgeMobile}</span><span className="hidden lg:inline">{hero.badge}</span></span>
                <h1 className="max-w-[520px] text-balance font-serif text-display-sm lg:text-display-lg">{hero.heading}</h1>
                <p className="text-pretty text-body-md text-muted lg:hidden">{hero.bodyMobile}</p>
                <p className="hidden max-w-prose text-pretty text-body-lg text-muted lg:block">{hero.body}</p>
                <div className="grid grid-cols-2 gap-2 pt-1 lg:flex lg:gap-3 lg:pt-0">
                  <Link href="#bestsellers" className={cx(btn.primary, "px-3 py-3 text-label-md lg:px-6 lg:text-label-lg")}>Shop Bestsellers</Link>
                  <Link href="/showroom" className={cx(btn.outline, "px-3 py-3 text-label-md lg:px-6 lg:text-label-lg")}><span className="lg:hidden">Visit Showroom</span><span className="hidden lg:inline">Book Showroom Visit</span></Link>
                </div>
              </div>
              <StylistCard live={live} opening={lead ? `Popular now: ${lead.name} (${lead.purityLabel}, ${inr(lead.price)}).` : ""} />
            </div>
            <div className="order-1 overflow-hidden rounded-b-lg rounded-t-full border border-line bg-bright p-2 lg:order-2 lg:p-3">
              <Image src={hero.image} alt={hero.imageAlt} width={1200} height={900} priority sizes="(min-width:1024px) 600px, 100vw" className="aspect-[4/3] w-full rounded-b-md rounded-t-full object-cover" />
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-7xl px-4 lg:px-6 lg:py-6">
          <div className="mb-3 flex items-center justify-between lg:mb-4">
            <h2 className="font-serif text-headline-md lg:text-headline-lg">Shop by Category</h2>
            <Link href="/collections" className="hidden text-label-lg text-primary hover:underline lg:inline">View All Collections</Link>
          </div>
          <div className="grid grid-cols-3 gap-2 lg:grid-cols-5 lg:gap-4">
            {HOME_TILES.map((t, i) => (
              <Link key={t.title} href={tileHref(t)} className={cx("group flex-col items-center gap-1 rounded-lg border border-line bg-bright p-2 text-center transition-colors hover:border-primary lg:gap-2 lg:p-3", t.mobile ? "flex" : "hidden lg:flex")}>
                <span className="relative block aspect-square w-full overflow-hidden rounded-b-sm rounded-t-full bg-low lg:rounded-b-md"><Image src={t.image} alt="" fill sizes="(min-width:1024px) 230px, 33vw" className="object-cover transition-transform duration-enter ease-enter group-hover:scale-[1.03]" /></span>
                <h3 className="text-label-sm lg:text-title-md"><span className="lg:hidden">{t.short}</span><span className="hidden lg:inline">{t.title}</span></h3>
                {floors[i] !== null && <span className="hidden text-label-md text-muted lg:inline">From {inr(floors[i]!)}</span>}
              </Link>
            ))}
          </div>
        </section>

        <Bestsellers products={products} />

        <section aria-label="Our promises" className="hidden border-y border-line bg-low md:block">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-8 lg:grid-cols-4 lg:px-6">
            {PROMISE_ICONS.map((icon, i) => (
              <div key={icon} className="flex items-center gap-3 rounded-lg border border-line bg-bright p-4">
                <Icon name={icon} size={26} className="text-primary" />
                <div><h3 className="text-title-md">{promises[`title${i + 1}`]}</h3><p className="text-balance text-body-md text-muted">{promises[`text${i + 1}`]}</p></div>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

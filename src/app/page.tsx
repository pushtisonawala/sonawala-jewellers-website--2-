import Image from "next/image";
import Link from "next/link";
import { Footer } from "@/components/footer";
import { SiteHeader } from "@/components/header";
import { Icon } from "@/components/icon";
import { ProductTabs, Rail, ViewAll } from "@/components/product-tabs";
import { OfferBar } from "@/components/rate-bar";
import { Slides } from "@/components/snap-row";
import { StylistCard } from "@/components/stylist-card";
import { btn, cx, Fold } from "@/components/ui";
import { listProducts } from "@/server/services/catalogue";
import { getContent } from "@/server/services/content";
import { BRAND, PRICE_BANDS } from "@/lib/brand";
import { HOME_TILES, METAL_TILES, tileHref } from "@/lib/home";
import { inr } from "@/lib/format";

const PROMISE_ICONS = ["verified_user", "autorenew", "card_giftcard", "storefront"] as const;
const wrap = "mx-auto w-full max-w-7xl px-4 lg:px-6";
const heading = "text-center font-display text-headline-md lg:text-headline-lg";

/** One banner. `cut` images are cut out and sit on the banner's colour; photos fill their half. */
function Banner({ tone, title, text, cta, href, image, alt, cut, first }: { tone: string; title: string; text: string; cta: string; href: string; image: string; alt: string; cut?: boolean; first?: boolean }) {
  const H = first ? "h1" : "h2";
  return (
    <div className={cx("flex h-[min(152vw,600px)] flex-col lg:grid lg:h-[540px] lg:grid-cols-2", tone)}>
      <div className="flex flex-col items-center justify-center gap-3 px-6 pb-6 pt-8 text-center lg:items-start lg:gap-5 lg:py-0 lg:pl-[max(88px,calc((100vw-1280px)/2+24px))] lg:pr-10 lg:text-left">
        <H className="max-w-[12em] text-balance font-display text-display-sm lg:text-display-lg">{title}</H>
        <p className="max-w-[26em] text-pretty text-body-md opacity-90 lg:text-body-lg">{text}</p>
        <Link href={href} className="mt-1 rounded-md bg-white px-7 py-3 text-label-lg text-primary hover:bg-mist">{cta}</Link>
      </div>
      <div className="relative min-h-0 flex-1">{cut ? <Image src={image} alt={alt} fill sizes="(min-width:1024px) 50vw, 100vw" className="object-contain p-6 pt-0 [filter:drop-shadow(0_18px_18px_rgb(0_0_0/.35))] lg:p-14" /> : <Image src={image} alt={alt} fill priority={first} sizes="(min-width:1024px) 50vw, 100vw" className="object-cover object-[62%_40%]" />}</div>
    </div>
  );
}

export default async function Home() {
  const [hero, promises, products, newest, heritage, delivery, exchange, care] = await Promise.all([getContent("home.hero"), getContent("home.promises"), listProducts(), listProducts({ sort: "new" }), getContent("page.heritage"), getContent("page.delivery"), getContent("page.exchange"), getContent("page.care")]);
  const forDay = (o: string) => products.filter((p) => p.occasions.includes(o));
  const tabs = [
    { label: "Bestsellers", href: "/collections", products }, { label: "New arrivals", href: "/collections?sort=new", products: newest },
    { label: "Daily wear", href: "/collections?occasion=daily", products: forDay("daily") }, { label: "Gifting", href: "/collections?occasion=gifting", products: forDay("gifting") },
  ].filter((t) => t.products.length).map((t) => ({ ...t, products: t.products.slice(0, 8) }));
  const silver = products.filter((p) => p.metal === "SILVER_925").map((p) => p.price);
  const wedding = forDay("wedding").reverse().slice(0, 8);
  const under = products.some((p) => p.price <= PRICE_BANDS[1].max!);
  const offers = [
    ...(under ? [{ title: "Gifts under ₹5,000", href: "/collections?price=under5k", image: "/images/cat_silver.webp" }] : []),
    { title: "The wedding edit", href: "/collections?occasion=wedding", image: "/images/hero_bridal_kundan.webp" },
  ];
  return (
    <>
      <OfferBar />
      <SiteHeader home />
      <main id="main">
        <Slides label="Featured">
          <Banner first tone="bg-primary text-white" title={hero.heading} text={hero.bodyMobile} cta="Shop jewellery" href="/collections" image={hero.image} alt={hero.imageAlt} />
          <Banner cut tone="bg-gulabi text-white" title="Gold bangles, stacked your way." text="Hallmarked 22K gold in Banarasi patterns." cta="Shop bangles" href="/collections?category=bangles" image="/images/cut_bangles.webp" alt="A stack of carved gold bangles" />
          <Banner tone="bg-[#EFE4D6] text-ink" title="Try it on from home." text="See earrings, necklaces and bangles on your own photo." cta="Try it on" href="/try-on" image="/images/tryon_model.webp" alt="A woman in a silk saree wearing gold jhumkas" />
          {silver.length > 0 && <Banner cut tone="bg-[#24505A] text-white" title={`Silver from ${inr(Math.min(...silver))}.`} text="925 sterling silver for every day, and for gifts." cta="Shop silver" href="/collections?craft=925-silver" image="/images/cut_payal.webp" alt="Two silver anklets" />}
        </Slides>

        <section className={cx(wrap, "pt-6 lg:pt-12")}>
          <h2 className={cx(heading, "mb-5 lg:mb-8")}>Shop by category</h2>
          <div className="grid grid-cols-3 gap-x-2 gap-y-4 lg:grid-cols-6 lg:gap-5">
            {HOME_TILES.map((t) => (
              <Link key={t.title} href={tileHref(t)} className="flex flex-col gap-2 text-center hover:text-primary lg:gap-3">
                <span className="relative block aspect-square overflow-hidden rounded-md bg-gulabi-soft"><Image src={t.image} alt="" fill sizes="(min-width:1024px) 200px, 33vw" className="scale-110 object-cover" /></span>
                <h3 className="text-label-md font-semibold lg:text-title-md">{t.title}</h3>
              </Link>
            ))}
          </div>
        </section>

        <section className={cx(wrap, "pt-12 lg:pt-20")}>
          <h2 className={cx(heading, "mb-5 lg:mb-8")}>Find the right gift</h2>
          <div className={cx("grid gap-3 lg:gap-6", offers.length > 1 && "grid-cols-2")}>
            {offers.map((o) => (
              <Link key={o.href} href={o.href} className="flex flex-col gap-2.5 text-center hover:text-primary lg:gap-4">
                <span className="relative block aspect-[4/5] overflow-hidden rounded-md lg:aspect-[2/1]"><Image src={o.image} alt="" fill sizes="50vw" className="object-cover object-[60%_70%]" /></span>
                <h3 className="text-title-md font-semibold lg:text-title-lg">{o.title}</h3>
              </Link>
            ))}
          </div>
        </section>

        <section aria-label="Popular pieces" className={cx(wrap, "pt-12 lg:pt-20")}><ProductTabs tabs={tabs} /></section>

        <section className="mt-12 bg-gulabi-soft py-10 lg:mt-20 lg:py-16">
          <div className={wrap}>
            <h2 className={heading}>Shop by metal</h2>
            <p className="mb-6 mt-1 text-center text-body-md text-muted lg:mb-10">Gold, Kundan, diamonds and silver</p>
            <div className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-5 lg:px-0">
              {METAL_TILES.map((t) => (
                <Link key={t.craft} href={tileHref(t)} className={cx("flex w-[72vw] max-w-[320px] shrink-0 snap-start flex-col items-center rounded-lg px-5 pb-6 pt-5 text-center lg:w-auto lg:max-w-none", t.tone)}>
                  <span className="relative block aspect-[5/4] w-full"><Image src={t.image} alt="" fill sizes="(min-width:1024px) 280px, 72vw" className="object-contain [filter:drop-shadow(0_10px_10px_rgb(0_0_0/.3))]" /></span>
                  <h3 className="mt-3 font-display text-headline-md">{t.title}</h3>
                  <span className="mt-3 rounded-md border border-current px-6 py-2 text-label-md">Explore</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {wedding.length > 1 && <section className={cx(wrap, "pt-12 lg:pt-20")}><h2 className={cx(heading, "mb-5 lg:mb-8")}>For the wedding</h2><Rail products={wedding} /><ViewAll href="/collections?occasion=wedding" /></section>}

        <div className={cx(wrap, "py-12 lg:py-20")}><StylistCard /></div>

        <section aria-label="Our promises" className="border-y border-line">
          <div className={cx(wrap, "grid grid-cols-2 gap-x-4 gap-y-8 py-10 text-center lg:grid-cols-4 lg:py-14")}>
            {PROMISE_ICONS.map((icon, i) => <div key={icon} className="flex flex-col items-center gap-1.5"><Icon name={icon} size={30} className="text-primary" /><h3 className="mt-1 text-title-md">{promises[`title${i + 1}`]}</h3><p className="text-balance text-label-sm font-normal text-muted lg:text-body-md">{promises[`text${i + 1}`]}</p></div>)}
          </div>
        </section>

        <section className="mx-auto w-full max-w-3xl px-4 py-10 lg:py-16">
          <h2 className={cx(heading, "mb-3")}>Good to know</h2>
          {[[`About ${BRAND.name}`, heritage], ["Delivery and pickup", delivery], ["Exchange and buyback", exchange], ["Looking after your jewellery", care]].map(([title, page]) => <Fold key={title as string} title={title as string}><div className="flex flex-col gap-3">{(page as Record<string, string>).body.split(/\n\s*\n/).map((x, i) => <p key={i}>{x}</p>)}</div></Fold>)}
        </section>
      </main>
      <Footer />
    </>
  );
}

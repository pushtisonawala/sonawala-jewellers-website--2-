import Link from "next/link";
import { Icon } from "./icon";
import { btn, cx, Fold } from "./ui";
import { BRAND, HOURS } from "@/lib/brand";
import { HOME_TILES, tileHref } from "@/lib/home";

const SHOP = HOME_TILES.map((t) => [t.title, tileHref(t)] as const);
const HELP = [["Track an order", "/track"], ["Delivery and pickup", "/info/delivery-and-pickup"], ["Exchange and buyback", "/info/exchange-and-buyback"], ["Jewellery care", "/info/jewellery-care"], ["Our heritage", "/info/heritage"]] as const;
const List = ({ links }: { links: readonly (readonly [string, string])[] }) => <ul className="flex flex-col gap-3">{links.map(([t, h]) => <li key={h}><Link href={h} className="hover:text-primary hover:underline">{t}</Link></li>)}</ul>;
const Visit = () => (
  <div className="flex flex-col gap-3">
    <p className="max-w-xs">{BRAND.addressMobile}</p>
    <dl className="grid max-w-[260px] grid-cols-[auto_1fr] gap-x-4 gap-y-1">{HOURS.map(([d, h]) => <div key={d} className="contents"><dt>{d}</dt><dd className="tabular-nums">{h}</dd></div>)}</dl>
  </div>
);

export function Footer({ kind = "full", className }: { kind?: "full" | "slim"; className?: string }) {
  const end = <p className="text-label-sm text-muted">© {new Date().getFullYear()} {BRAND.name}. Varanasi, since {BRAND.founded}.</p>;
  if (kind === "slim") return <footer className={cx("border-t border-line", className)}><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-6 lg:px-6">{end}<a href={BRAND.phoneHref} className="text-label-sm text-primary">{BRAND.phone}</a></div></footer>;
  const contact = (
    <div className="grid grid-cols-2 gap-3 lg:flex">
      <a href={BRAND.phoneHref} className={cx(btn.outline, "gap-2 px-5 py-3 text-label-md")}><Icon name="call" size={18} /> Call us</a>
      <a href={BRAND.mapUrl} target="_blank" rel="noreferrer" className={cx(btn.outline, "gap-2 px-5 py-3 text-label-md")}><Icon name="location_on" size={18} /> Directions</a>
    </div>
  );
  return (
    <footer className="bg-gulabi-soft">
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-10 lg:px-6 lg:pb-10 lg:pt-16">
        <div className="lg:hidden">
          {contact}
          <div className="mt-6 border-t border-line [&_details]:border-[#E6D8D5]"><Fold title="Shop"><List links={SHOP} /></Fold><Fold title="Help"><List links={HELP} /></Fold><Fold title="Visit us"><Visit /></Fold></div>
        </div>
        <div className="hidden grid-cols-12 gap-8 text-body-md text-muted lg:grid">
          <div className="col-span-5 flex flex-col items-start gap-5"><p className="font-display text-headline-lg text-primary">{BRAND.name}</p>{contact}</div>
          <div className="col-span-2"><h2 className="mb-4 text-title-md text-ink">Shop</h2><List links={SHOP} /></div>
          <div className="col-span-2"><h2 className="mb-4 text-title-md text-ink">Help</h2><List links={HELP} /></div>
          <div className="col-span-3"><h2 className="mb-4 text-title-md text-ink">Visit us</h2><Visit /></div>
        </div>
        <div className="mt-8 lg:mt-14">{end}</div>
      </div>
    </footer>
  );
}

import Link from "next/link";
import { BRAND } from "@/lib/brand";

const HELP = [["Track an Order", "/track"], ["Exchange & Buyback", "/info/exchange-and-buyback"], ["Delivery & Pickup", "/info/delivery-and-pickup"], ["Jewellery Care", "/info/jewellery-care"], ["Our Heritage", "/info/heritage"]];
const Help = () => <nav aria-label="Help" className="flex flex-wrap gap-x-4 gap-y-2">{HELP.map(([t, h]) => <Link key={h} href={h} className="text-body-md text-mist hover:underline">{t}</Link>)}</nav>;

export function Footer({ kind = "full" }: { kind?: "full" | "slim" }) {
  return (
    <footer className="bg-primary text-white">
      <div className="flex flex-col gap-2 px-4 py-6 lg:hidden">
        <h2 className="font-serif text-headline-md">{BRAND.name}</h2>
        <p className="text-body-md text-mist">{kind === "full" ? BRAND.addressMobile : BRAND.addressShort}</p>
        {kind === "full" && <><p className="font-mono text-mono-sm tabular-nums text-accent">{BRAND.hoursShort}</p><a href={BRAND.phoneHref} className="font-mono text-mono-md tabular-nums">{BRAND.phone}</a><Help /></>}
      </div>
      {kind === "slim" ? (
        <div className="mx-auto hidden max-w-7xl grid-cols-2 gap-6 px-6 py-8 lg:grid">
          <div className="flex flex-col gap-2"><h2 className="font-serif text-headline-md">{BRAND.name}</h2><p className="text-body-md text-mist">{BRAND.addressMedium}</p></div>
          <div className="flex flex-col items-end justify-center gap-1"><a href={BRAND.phoneHref} className="font-mono text-mono-md tabular-nums">{BRAND.phone}</a><p className="font-mono text-mono-sm tabular-nums text-accent">{BRAND.hoursShort}</p></div>
        </div>
      ) : (
        <div className="mx-auto hidden max-w-7xl grid-cols-12 gap-6 px-6 py-8 lg:grid">
          <div className="col-span-5 flex flex-col gap-2">
            <h2 className="font-serif text-headline-md">{BRAND.name}</h2>
            <p className="text-body-md text-mist">{BRAND.addressFull}</p>
            <p className="whitespace-nowrap font-mono text-mono-sm tabular-nums tracking-tight text-accent">{BRAND.hours}</p>
          </div>
          <div className="col-span-3 flex flex-col gap-2">
            <h3 className="text-title-md">Collections</h3>
            {[["22K Bridal Gold", "22k-gold"], ["Kundan & Polki", "kundan-polki"], ["925 Sterling Silver", "925-silver"], ["Certified Diamonds", "diamond-studio"]].map(([t, s]) => <Link key={s} href={`/collections?craft=${s}`} className="text-body-md text-mist hover:underline">{t}</Link>)}
          </div>
          <div className="col-span-4 flex flex-col gap-2">
            <h3 className="text-title-md">Showroom Concierge</h3>
            <a href={BRAND.phoneHref} className="font-mono text-mono-md tabular-nums">{BRAND.phone}</a>
            <p className="text-body-md text-mist">UPI, Cards, Net Banking &amp; In-Store Custom Orders welcome.</p>
            <Help />
          </div>
        </div>
      )}
    </footer>
  );
}

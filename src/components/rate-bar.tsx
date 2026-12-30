import { Icon } from "./icon";
import { RefreshRate } from "./refresh-rate";
import { currentRates } from "@/server/services/rates";
import { fmtDateTime, fmtDate, fmtTime, inr } from "@/lib/format";
import { BRAND } from "@/lib/brand";

const Dot = () => <span aria-hidden="true" className="text-mist">•</span>;
const wrap = "mx-auto max-w-7xl px-4 lg:px-6";

/** The strip above every page. Each designed screen has its own wording. */
export async function RateBar({ kind = "shop", refresh = false }: { kind?: "shop" | "checkout" | "stylist" | "try-on"; refresh?: boolean }) {
  const r = await currentRates();
  const per = (n: number) => `${inr(n)}/10g`;
  const updated = fmtDate(r.createdAt) === fmtDate(new Date()) ? `Updated ${fmtTime(r.createdAt)}` : `Updated ${fmtDateTime(r.createdAt)}`;
  const mono = "font-mono text-mono-sm tabular-nums";

  if (kind === "stylist")
    return (
      <div className="hidden bg-primary font-mono text-mono-sm tabular-nums text-white lg:block">
        <div className={`${wrap} flex items-center justify-between gap-3 py-1`}>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1 font-sans text-label-sm text-amber"><Icon name="auto_awesome" size={14} /> Varanasi Live Bullion</span>
            <span>24K (999): {per(r.gold24k)}</span><span>22K (916): {per(r.gold22k)}</span><span>18K: {per(r.gold18k)}</span><span>925 Silver: {per(r.silver925)}</span>
          </div>
          <span className="font-sans text-label-sm text-mist">BIS Hallmarked • Est. {BRAND.founded}</span>
        </div>
      </div>
    );
  if (kind === "try-on")
    return (
      <div className="hidden bg-primary text-white lg:block">
        <div className={`${wrap} flex items-center justify-between gap-3 py-2`}>
          <div className="flex items-center gap-2"><Icon name="auto_awesome" className="text-accent" /><span className="text-label-md text-mist">Sonawala AI Virtual Try-On Studio • Live 22K Rate:</span><span className={mono}>{inr(r.gold22k)} / 10g</span></div>
          <span className="font-mono text-mono-sm text-accent">Bhaironath Showroom</span>
        </div>
      </div>
    );
  const checkout = kind === "checkout";
  return (
    <div className="bg-primary text-white">
      <div className={`${wrap} flex items-center justify-between gap-2 py-1 lg:hidden`}>
        <div className="flex items-center gap-1"><Icon name={checkout ? "lock" : "currency_rupee"} size={14} className="text-accent" /><span className={mono}>{checkout ? `22K Rate Locked: ${per(r.gold22k)}` : `22K: ${per(r.gold22k)} • 24K: ${inr(r.gold24k)}`}</span></div>
        {checkout ? <span className="text-label-sm text-accent">BIS 916</span> : refresh ? <RefreshRate compact /> : <span className="text-label-sm text-accent">Live</span>}
      </div>
      <div className={`${wrap} hidden min-h-10 flex-wrap items-center justify-between gap-x-3 gap-y-1 py-1 lg:flex`}>
        <div className="flex flex-wrap items-center gap-2">
          <Icon name={checkout ? "lock" : "currency_rupee"} className="text-accent" />
          <span className="text-label-md text-mist">{checkout ? "Insured Checkout • Live Gold Rate Locked:" : "Varanasi Live Bullion Rate:"}</span>
          {!checkout && <><span className={mono}>24K (999): {per(r.gold24k)}</span><Dot /></>}
          <span className={mono}>22K (916): {per(r.gold22k)}</span><Dot />
          {!checkout && <><span className={mono}>18K: {per(r.gold18k)}</span><Dot /></>}
          <span className={mono}>925 Silver: {per(r.silver925)}</span>
        </div>
        {checkout ? <span className={`${mono} text-accent`}>BIS 916 Certified</span> : (
          <div className="flex items-center gap-3"><span className={`${mono} text-mist`}>{updated}</span>{refresh && <RefreshRate />}</div>
        )}
      </div>
    </div>
  );
}

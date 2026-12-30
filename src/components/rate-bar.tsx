import { currentRates } from "@/server/services/rates";
import { fmtDateTime, inr } from "@/lib/format";

/** Today's metal rates, above every page. */
export async function RateBar() {
  const r = await currentRates();
  const rate = (name: string, n: number) => <span className="whitespace-nowrap">{name} <strong className="font-semibold">{inr(n)}</strong></span>;
  return (
    <div className="bg-primary text-num-sm tabular-nums text-white" title={`Updated ${fmtDateTime(r.createdAt)}`}>
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-4 px-4 py-2 lg:gap-8">
        <span className="hidden text-mist lg:inline">Today&apos;s rate per 10 g</span>
        {rate("22K", r.gold22k)}{rate("24K", r.gold24k)}
        <span className="hidden lg:inline">{rate("18K", r.gold18k)}</span><span className="hidden lg:inline">{rate("925 silver", r.silver925)}</span>
        <span className="text-mist lg:hidden">per 10 g</span>
      </div>
    </div>
  );
}

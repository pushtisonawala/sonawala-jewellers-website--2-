import Link from "next/link";
import { getContent } from "@/server/services/content";
import { currentRates } from "@/server/services/rates";
import { fmtDateTime, inr } from "@/lib/format";

/** The strip above every page. Staff edit the words in Admin → Content. */
export async function OfferBar() {
  const { text, link } = await getContent("home.offer");
  if (!text) return null;
  return <Link href={link.startsWith("/") ? link : "/collections"} className="block bg-primary px-4 py-2.5 text-center text-label-sm text-white hover:underline">{text}</Link>;
}

export async function LiveRate() {
  const r = await currentRates();
  return <span title={`24K ${inr(r.gold24k)}, 18K ${inr(r.gold18k)}, 925 silver ${inr(r.silver925)}. Updated ${fmtDateTime(r.createdAt)}`} className="whitespace-nowrap text-num-sm tabular-nums text-muted">22K today <strong className="font-semibold text-ink">{inr(r.gold22k)}</strong>/10 g</span>;
}

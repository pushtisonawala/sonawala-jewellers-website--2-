import type { Metadata } from "next";
import Link from "next/link";
import { Footer } from "@/components/footer";
import { ContextHeader } from "@/components/header";
import { Icon } from "@/components/icon";
import { RateBar } from "@/components/rate-bar";
import { StylistChat } from "@/components/stylist-chat";
import { btn, cx } from "@/components/ui";
import { aiToken } from "@/server/auth";
import { aiIsLive, conversationHistory } from "@/server/services/ai";
import { listProducts } from "@/server/services/catalogue";
import { currentRates } from "@/server/services/rates";
import { inr } from "@/lib/format";

export const metadata: Metadata = { title: "AI Stylist", description: "Tell us the occasion, metal and budget. Our stylist suggests hallmarked pieces from the live catalogue." };

export default async function Stylist() {
  const [history, live, rates, bridal] = await Promise.all([aiToken().then(conversationHistory), aiIsLive(), currentRates(), listProducts({ occasion: "wedding" })]);
  const ready = bridal.filter((p) => p.stock > 0).sort((a, b) => Number(Boolean(b.tryOnAsset)) - Number(Boolean(a.tryOnAsset))).slice(0, 3);
  const chip = <span className="rounded-full bg-accent px-2 py-1 font-sans text-label-sm text-accent-ink">Bridal &amp; Gifting Concierge</span>;
  return (
    <div className="flex min-h-screen flex-col">
      <RateBar kind="stylist" />
      <ContextHeader back="Back to Storefront" backShort="Home" href="/" titleShort="AI Stylist" title={<span className="flex items-center gap-2">Shri Sonawala AI Stylist {chip}</span>} rightShort={<span className="rounded-full bg-accent px-2 py-1 text-label-sm text-accent-ink">Concierge</span>} right={<Link href="/try-on" className={cx(btn.outline, "gap-1 px-4 py-1 text-label-md")}><Icon name="face_retouching_natural" /> Open AI Try-On</Link>} />
      <StylistChat history={history} live={live} rate={`${inr(rates.gold22k)}/10g`} opening={ready} />
      <Footer kind="slim" />
    </div>
  );
}

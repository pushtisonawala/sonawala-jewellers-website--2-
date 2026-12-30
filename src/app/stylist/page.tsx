import type { Metadata } from "next";
import { Footer } from "@/components/footer";
import { ContextHeader } from "@/components/header";
import { OfferBar } from "@/components/rate-bar";
import { BagButton } from "@/components/shop-buttons";
import { StylistChat } from "@/components/stylist-chat";
import { aiToken } from "@/server/auth";
import { aiIsLive, conversationHistory } from "@/server/services/ai";
import { listProducts } from "@/server/services/catalogue";
import { currentRates } from "@/server/services/rates";
import { inr } from "@/lib/format";

export const metadata: Metadata = { title: "AI Stylist", description: "Tell us the occasion, metal and budget. Our stylist suggests hallmarked pieces from the live catalogue." };

export default async function Stylist() {
  const [history, live, rates, bridal] = await Promise.all([aiToken().then(conversationHistory), aiIsLive(), currentRates(), listProducts({ occasion: "wedding" })]);
  const ready = bridal.filter((p) => p.stock > 0).sort((a, b) => Number(Boolean(b.tryOnAsset)) - Number(Boolean(a.tryOnAsset))).slice(0, 3);
  return (
    <div className="flex min-h-screen flex-col">
      <OfferBar />
      <ContextHeader back="Home" href="/" title="AI stylist" right={<BagButton />} />
      <StylistChat history={history} live={live} rate={`${inr(rates.gold22k)}/10g`} opening={ready} />
      <Footer kind="slim" className="max-lg:hidden" />
    </div>
  );
}

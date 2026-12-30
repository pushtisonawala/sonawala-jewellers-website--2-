import type { Metadata } from "next";
import Link from "next/link";
import { BagCheckout } from "@/components/bag-checkout";
import { Footer } from "@/components/footer";
import { ContextHeader } from "@/components/header";
import { Icon } from "@/components/icon";
import { OfferBar } from "@/components/rate-bar";
import { btn, cx, Empty } from "@/components/ui";
import { cartOwner, getUser } from "@/server/auth";
import { db } from "@/server/db";
import { findCart, lockRate, quoteCart } from "@/server/services/cart";
import { paymentMode } from "@/server/services/payments";
import { getSetting } from "@/server/services/settings";

export const metadata: Metadata = { title: "Your Shopping Bag & Checkout", robots: { index: false } };

export default async function Bag() {
  const owner = await cartOwner();
  await lockRate(owner);
  const [quote, user, commerce] = await Promise.all([findCart(owner).then((c) => quoteCart(c)), getUser(), getSetting("commerce")]);
  const addresses = user ? await db.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] }) : [];
  const n = quote.itemCount;
  return (
    <div className="flex min-h-screen flex-col">
      <OfferBar />
      <ContextHeader back="Continue shopping" href="/collections" title={`Your bag${n ? ` (${n})` : ""}`} right={<span className="inline-flex items-center gap-1.5 px-2 text-label-sm text-muted"><Icon name="lock" size={16} /> Secure</span>} />
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-4 lg:px-6 lg:py-8">
        <h1 className="sr-only">Your bag and checkout</h1>
        {n ? (
          <BagCheckout quote={quote} user={user && { name: user.name, email: user.email, phone: user.phone }} addresses={addresses} payments={paymentMode()} cod={commerce.codEnabled && quote.total <= commerce.codMaxPaise} />
        ) : (
          <Empty title="Your bag is empty" text="Hallmarked gold, Kundan, diamonds and silver are waiting.">
            <div className="flex flex-wrap justify-center gap-2"><Link href="/collections" className={cx(btn.primary, "px-6 py-3 text-label-lg")}>Shop jewellery</Link><Link href="/stylist" className={cx(btn.outline, "px-6 py-3 text-label-lg")}>Ask the stylist</Link></div>
          </Empty>
        )}
      </main>
      <Footer kind="slim" />
    </div>
  );
}

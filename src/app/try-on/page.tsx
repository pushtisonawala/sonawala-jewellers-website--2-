import type { Metadata } from "next";
import Link from "next/link";
import { BookingForm } from "@/components/booking-form";
import { Footer } from "@/components/footer";
import { ContextHeader } from "@/components/header";
import { Icon } from "@/components/icon";
import { RateBar } from "@/components/rate-bar";
import { TryOnStudio } from "@/components/try-on-studio";
import { btn, cx } from "@/components/ui";
import { cartOwner, getUser } from "@/server/auth";
import { cartCount } from "@/server/services/cart";
import { listProducts } from "@/server/services/catalogue";
import { openDays } from "@/lib/showroom-days";

export const metadata: Metadata = { title: "AI Virtual Try-On Studio", description: "See Kundan, diamond and gold pieces on your own photo. Your photo never leaves your device." };

export default async function TryOn({ searchParams }: { searchParams: Promise<{ piece?: string }> }) {
  const [{ piece }, products, user, count] = await Promise.all([searchParams, listProducts({ tryOn: true }), getUser(), cartOwner().then(cartCount)]);
  const order = ["EARS", "NECK", "WRIST"];
  const pieces = products.sort((a, b) => order.indexOf(a.tryOnAnchor!) - order.indexOf(b.tryOnAnchor!));
  return (
    <div className="flex min-h-screen flex-col">
      <RateBar kind="try-on" />
      <ContextHeader back="Back to Storefront" backShort="Home" href="/" title="AI Virtual Try-On Studio" titleShort="AI Try-On" rightShort={<span className="rounded-full bg-accent px-2 py-1 text-label-sm text-accent-ink">Live</span>} right={<Link href="/bag" className={cx(btn.primary, "gap-1 px-4 py-2 text-label-md")}><Icon name="shopping_bag" /> Bag ({count})</Link>} />
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-4 lg:px-6 lg:py-8">
        <TryOnStudio pieces={pieces} initial={typeof piece === "string" ? piece : undefined}>
          <section className="hidden flex-col gap-3 rounded-lg border border-line bg-bright p-4 lg:flex">
            <h2 className="text-title-lg">Book Private Try-On at Bhaironath</h2>
            <p className="text-body-md text-muted">Reserve these pieces in our K-45/9 Varanasi showroom. Open Mon–Sat (Closed Sundays).</p>
            <BookingForm days={openDays()} name={user?.name} phone={user?.phone} />
          </section>
          <Link href="/showroom#book" className={cx(btn.accent, "w-full py-3 text-label-lg lg:hidden")}>Book Bhaironath Showroom Try-On</Link>
        </TryOnStudio>
      </main>
      <Footer kind="slim" />
    </div>
  );
}

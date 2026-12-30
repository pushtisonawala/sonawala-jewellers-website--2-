import type { Metadata } from "next";
import Link from "next/link";
import { BookingForm } from "@/components/booking-form";
import { Footer } from "@/components/footer";
import { ContextHeader } from "@/components/header";
import { OfferBar } from "@/components/rate-bar";
import { BagButton } from "@/components/shop-buttons";
import { TryOnStudio } from "@/components/try-on-studio";
import { btn, cx } from "@/components/ui";
import { getUser } from "@/server/auth";
import { listProducts } from "@/server/services/catalogue";
import { openDays } from "@/lib/showroom-days";

export const metadata: Metadata = { title: "AI Virtual Try-On Studio", description: "See Kundan, diamond and gold pieces on your own photo. Your photo never leaves your device." };

export default async function TryOn({ searchParams }: { searchParams: Promise<{ piece?: string }> }) {
  const [{ piece }, products, user] = await Promise.all([searchParams, listProducts({ tryOn: true }), getUser()]);
  const order = ["EARS", "NECK", "WRIST"];
  const pieces = products.sort((a, b) => order.indexOf(a.tryOnAnchor!) - order.indexOf(b.tryOnAnchor!));
  return (
    <div className="flex min-h-screen flex-col">
      <OfferBar />
      <ContextHeader back="Home" href="/" title="Virtual try-on" right={<BagButton />} />
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-4 lg:px-6 lg:py-8">
        <TryOnStudio pieces={pieces} initial={typeof piece === "string" ? piece : undefined}>
          <section className="hidden flex-col gap-3 rounded-lg border border-line bg-bright p-4 lg:flex">
            <h2 className="text-title-lg">See them in person</h2>
            <p className="text-body-md text-muted">Book a visit to our Bhaironath showroom. Closed on Sundays.</p>
            <BookingForm days={openDays()} name={user?.name} phone={user?.phone} />
          </section>
          <Link href="/showroom#book" className={cx(btn.outline, "w-full py-3 text-label-lg lg:hidden")}>Book a showroom visit</Link>
        </TryOnStudio>
      </main>
      <Footer kind="slim" />
    </div>
  );
}

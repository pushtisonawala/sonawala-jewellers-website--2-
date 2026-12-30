import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ContactForm } from "@/components/account-forms";
import { BookingForm } from "@/components/booking-form";
import { Icon } from "@/components/icon";
import { PageShell } from "@/components/page-shell";
import { btn, card, cx } from "@/components/ui";
import { getUser } from "@/server/auth";
import { db } from "@/server/db";
import { BRAND } from "@/lib/brand";
import { openDays } from "@/lib/showroom-days";

export const metadata: Metadata = { title: "Bhaironath Showroom", description: `Visit us at ${BRAND.addressFull}` };

export default async function Showroom({ searchParams }: { searchParams: Promise<{ piece?: string }> }) {
  const slug = (await searchParams).piece;
  const [user, piece] = await Promise.all([getUser(), typeof slug === "string" ? db.product.findFirst({ where: { slug, status: "PUBLISHED" }, include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } } }) : null]);
  const box = cx(card, "flex flex-col gap-3 p-4 lg:p-6");
  return (
    <PageShell site title="Visit Us at Bhaironath" eyebrow={`Home / Showroom`}>
      <div className="grid items-start gap-4 lg:grid-cols-12 lg:gap-6">
        <div className="flex flex-col gap-4 lg:col-span-7">
          <div className="rounded-b-lg rounded-t-full border border-line bg-bright p-2 lg:p-3"><Image src="/images/hero_bridal_kundan.webp" alt="Kundan bridal haar and jhumkas" width={1200} height={900} priority className="aspect-[16/10] w-full rounded-b-md rounded-t-full object-cover" /></div>
          <section className={box}>
            <h2 className="text-title-lg">Address and Hours</h2>
            <p className="text-body-lg">{BRAND.addressFull}</p>
            <p className="font-mono text-mono-md text-gold">{BRAND.hours}</p>
            <div className="flex flex-wrap gap-2"><a href={BRAND.mapUrl} target="_blank" rel="noreferrer" className={cx(btn.outline, "gap-1 px-4 py-2 text-label-md")}><Icon name="location_on" /> Open in Maps</a><a href={BRAND.phoneHref} className={cx(btn.outline, "gap-1 px-4 py-2 text-label-md")}><Icon name="call" /> {BRAND.phone}</a><Link href="/info/heritage" className={cx(btn.quiet, "px-4 py-2 text-label-md")}>Our Heritage</Link></div>
          </section>
        </div>
        <div className="flex flex-col gap-4 lg:col-span-5">
          <section id="book" className={cx(box, "scroll-mt-36")}>
            <h2 className="text-title-lg">Book a Private Try-On</h2>
            {piece && <div className="flex items-center gap-3 rounded-md bg-low p-2">{piece.images[0] && <Image src={piece.images[0].url} alt="" width={48} height={48} className="h-12 w-12 rounded-md object-cover" />}<span className="text-title-md">{piece.name}</span></div>}
            <p className="text-body-md text-muted">Tell us when you would like to come. The showroom is closed on Sundays.</p>
            <BookingForm days={openDays()} productId={piece?.id} name={user?.name} phone={user?.phone} label="Request Showroom Visit" />
          </section>
          <section className={box}><h2 className="text-title-lg">Ask a Question</h2><ContactForm /></section>
        </div>
      </div>
    </PageShell>
  );
}

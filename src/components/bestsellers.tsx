"use client";
import Link from "next/link";
import { useState } from "react";
import { ProductCard } from "./product-card";
import { cx } from "./ui";
import type { ProductCard as Card } from "@/server/services/catalogue";
import { CRAFTS } from "@/lib/brand";

const CHIPS = [{ slug: "", chip: "All Jewellery" }, ...CRAFTS];

export function Bestsellers({ products }: { products: Card[] }) {
  const [craft, setCraft] = useState("");
  const shown = products.filter((p) => !craft || p.crafts.includes(craft)).slice(0, 5);
  return (
    <section id="bestsellers" className="mx-auto w-full max-w-7xl scroll-mt-36 px-4 lg:px-6 lg:py-8">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 lg:mb-6">
        <div>
          <h2 className="font-serif text-headline-md lg:text-headline-lg"><span className="lg:hidden">Bestsellers</span><span className="hidden lg:inline">Varanasi Bestsellers</span></h2>
          <p className="hidden text-body-md text-muted lg:block">Hallmarked pieces ready for online checkout or Bhaironath showroom pickup</p>
        </div>
        <span className="text-label-sm text-primary lg:hidden">BIS 916</span>
        <div className="hidden flex-wrap items-center gap-2 lg:flex">
          {CHIPS.map((c) => (
            <button key={c.slug} type="button" aria-pressed={craft === c.slug} onClick={() => setCraft(c.slug)} className={cx("rounded-full border px-4 py-2 text-label-md transition-colors", craft === c.slug ? "border-primary bg-primary text-white" : "border-line bg-bright hover:border-primary")}>{c.chip}</button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-5 lg:gap-4">
        {shown.map((p, i) => <div key={p.id} className={cx(i === 4 && "hidden lg:block")}><ProductCard product={p} solidBadge /></div>)}
      </div>
      <Link href="/collections" className="mt-4 block text-center text-label-lg text-primary underline lg:hidden">View all jewellery</Link>
    </section>
  );
}

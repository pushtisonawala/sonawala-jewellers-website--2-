"use client";
import Link from "next/link";
import { useState } from "react";
import { ProductCard } from "./product-card";
import { btn, cx } from "./ui";
import type { ProductCard as Card } from "@/server/services/catalogue";

export const Rail = ({ products }: { products: Card[] }) => <div className="no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 lg:mx-0 lg:gap-5 lg:px-0">{products.map((p) => <div key={p.id} className="w-[44vw] max-w-[260px] shrink-0 snap-start lg:w-[calc((100%-60px)/4)] lg:max-w-none"><ProductCard product={p} /></div>)}</div>;
export const ViewAll = ({ href }: { href: string }) => <p className="mt-7 text-center"><Link href={href} className={cx(btn.outline, "px-7 py-2.5 text-label-md")}>View all</Link></p>;

export function ProductTabs({ tabs }: { tabs: { label: string; href: string; products: Card[] }[] }) {
  const [at, setAt] = useState(0);
  return (
    <>
      <div role="group" aria-label="Choose a selection" className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:mb-8 lg:justify-center lg:px-0">
        {tabs.map((t, i) => <button key={t.label} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className={cx("shrink-0 rounded-full border px-5 py-2.5 text-label-md transition-colors", i === at ? "border-primary bg-primary text-white" : "border-line hover:border-primary")}>{t.label}</button>)}
      </div>
      <Rail key={at} products={tabs[at].products} />
      <ViewAll href={tabs[at].href} />
    </>
  );
}

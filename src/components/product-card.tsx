import Image from "next/image";
import Link from "next/link";
import { Icon } from "./icon";
import { AddToBag } from "./shop-buttons";
import { cx } from "./ui";
import type { ProductCard as Card } from "@/server/services/catalogue";
import { inr } from "@/lib/format";

const badgeTone = (p: Card) => (p.crafts.includes("diamond-studio") ? "bg-accent text-accent-ink" : p.metal === "SILVER_925" ? "bg-amber text-accent-ink" : null);

export function Rating({ avg, count, text }: { avg: number | null; count: number; text?: string }) {
  if (!avg || !count) return null;
  return <span className="flex items-center gap-1 text-gold"><Icon name="star-fill" size={14} /><span className="text-label-sm tabular-nums text-ink">{avg.toFixed(1)} ({count}{text})</span></span>;
}

export function ProductCard({ product: p, showWeight = false, priority = false, solidBadge = false }: { product: Card; showWeight?: boolean; priority?: boolean; solidBadge?: boolean }) {
  const href = `/products/${p.slug}`;
  const tone = badgeTone(p);
  return (
    <article className="flex h-full flex-col justify-between rounded-lg border border-line bg-bright p-2 transition-colors hover:border-primary lg:p-3">
      <div className="flex flex-col gap-1 lg:gap-2">
        <Link href={href} className="group relative block aspect-square overflow-hidden rounded-md bg-low">
          <Image src={p.image} alt={p.imageAlt} fill priority={priority} sizes="(min-width:1024px) 300px, 50vw" className="object-cover transition-transform duration-enter ease-enter group-hover:scale-[1.03]" />
          <span className={cx("absolute left-1.5 top-1.5 rounded-full px-2 py-1 text-label-sm lg:left-2 lg:top-2", tone ?? cx("lg:border lg:border-line lg:bg-bright lg:text-primary", solidBadge ? "bg-primary text-white" : "border border-line bg-bright text-primary"))}><span className="lg:hidden">{p.metalShort}</span><span className="hidden lg:inline">{p.badge}</span></span>
        </Link>
        <div className="flex min-h-4 items-center justify-between">
          {p.ratingCount ? <Rating avg={p.ratingAvg} count={p.ratingCount} /> : <span className="text-label-sm text-muted">{p.category.name}</span>}
          {showWeight && <span className="hidden font-mono text-mono-sm tabular-nums text-muted lg:inline">{p.weight}</span>}
        </div>
        <Link href={href} className="text-pretty text-title-md hover:text-primary"><h3><span className="lg:hidden">{p.shortName}</span><span className="hidden lg:inline">{p.name}</span></h3></Link>
        <div className="flex items-baseline gap-2">
          <span className="text-title-md tabular-nums lg:text-title-lg">{inr(p.price)}</span>
          {p.compareAt && <span className="hidden text-label-md tabular-nums text-muted line-through lg:inline">{inr(p.compareAt)}</span>}
        </div>
      </div>
      <footer className="pt-2 lg:pt-3"><AddToBag product={p} className="w-full py-2 text-label-sm lg:text-label-lg" /></footer>
    </article>
  );
}

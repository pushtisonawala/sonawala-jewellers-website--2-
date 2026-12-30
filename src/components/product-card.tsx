import Image from "next/image";
import Link from "next/link";
import { Icon } from "./icon";
import { AddToBag, SaveButton } from "./shop-buttons";
import type { ProductCard as Card } from "@/server/services/catalogue";
import { inr, METAL_NAME } from "@/lib/format";

export function Rating({ avg, count }: { avg: number | null; count: number }) {
  if (!avg || !count) return null;
  return <span className="inline-flex shrink-0 items-center gap-1 text-label-sm tabular-nums" aria-label={`Rated ${avg.toFixed(1)} from ${count} reviews`}><Icon name="star-fill" size={14} className="text-accent" />{avg.toFixed(1)} <span className="text-muted">({count})</span></span>;
}
export const Off = ({ price, was }: { price: number; was: number }) => <span className="whitespace-nowrap text-label-sm text-gulabi">{Math.round((1 - price / was) * 100)}% off</span>;

export function ProductCard({ product: p, priority = false }: { product: Card; priority?: boolean }) {
  const href = `/products/${p.slug}`;
  return (
    <article className="flex flex-col gap-3">
      <div className="relative overflow-hidden rounded-md bg-gulabi-soft">
        <Link href={href} tabIndex={-1} aria-hidden="true" className="relative block aspect-square"><Image src={p.image} alt="" fill priority={priority} sizes="(min-width:1024px) 300px, 50vw" className="object-cover" /></Link>
        <SaveButton productId={p.id} className="absolute right-0 top-0 h-11 w-11" />
        <div className="pointer-events-none absolute inset-x-2 bottom-2 flex justify-end [&>*]:pointer-events-auto"><AddToBag product={p} round /></div>
      </div>
      <div className="flex flex-col gap-1">
        <Link href={href} className="hover:text-primary"><h3 className="line-clamp-2 text-body-md lg:text-title-md lg:font-normal">{p.shortName}</h3></Link>
        <div className="flex flex-wrap items-baseline gap-x-2"><span className="text-title-md font-semibold tabular-nums">{inr(p.price)}</span>{p.compareAt && <><s className="text-label-sm tabular-nums text-muted">{inr(p.compareAt)}</s><Off price={p.price} was={p.compareAt} /></>}</div>
        <p className="flex flex-wrap items-center justify-between gap-x-2 text-label-sm font-normal text-muted">{p.metal === "SILVER_925" ? "925 Silver" : METAL_NAME[p.metal]}, {p.weight}<Rating avg={p.ratingAvg} count={p.ratingCount} /></p>
      </div>
    </article>
  );
}

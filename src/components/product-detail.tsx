"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./icon";
import { Rating } from "./product-card";
import { AddToBag, SaveButton } from "./shop-buttons";
import { btn, cx } from "./ui";
import type { ProductCard } from "@/server/services/catalogue";
import { api, ApiError } from "@/lib/api";
import { grams, inr } from "@/lib/format";
import { track } from "@/lib/track";

export function Gallery({ images, product }: { images: { url: string; alt: string }[]; product: ProductCard }) {
  const [at, setAt] = useState(0);
  const zoom = useRef<HTMLDialogElement>(null);
  const img = images[at] ?? { url: product.image, alt: product.name };
  return (
    <div className="flex flex-col gap-2 lg:gap-3">
      <div className="relative rounded-lg border border-line bg-bright p-2 lg:p-3">
        <button type="button" aria-label="Zoom image" onClick={() => zoom.current?.showModal()} className="relative block aspect-square w-full cursor-zoom-in overflow-hidden rounded-md">
          <Image src={img.url} alt={img.alt} fill priority sizes="(min-width:1024px) 600px, 100vw" className="object-cover" />
        </button>
        <SaveButton productId={product.id} className="absolute right-4 top-4 lg:right-6 lg:top-6" />
        {product.tryOnAsset && <Link href={`/try-on?piece=${product.slug}`} className={cx(btn.quiet, "absolute bottom-4 right-4 gap-1 px-3 py-1 text-label-sm text-primary lg:bottom-6 lg:right-6")}><Icon name="face_retouching_natural" size={14} /> Try On</Link>}
      </div>
      {images.length > 1 && (
        <div className="grid grid-cols-4 gap-1 lg:gap-2">
          {images.map((x, i) => (
            <button key={x.url} type="button" aria-label={`Show ${x.alt}`} aria-pressed={i === at} onClick={() => setAt(i)} className={cx("relative aspect-square overflow-hidden rounded-md hover:border-primary", i === at ? "border-2 border-primary" : "border border-line")}><Image src={x.url} alt="" fill sizes="150px" className="object-cover" /></button>
          ))}
        </div>
      )}
      <dialog ref={zoom} aria-label={img.alt} onClick={() => zoom.current?.close()} className="max-h-[94vh] max-w-[94vw] rounded-lg bg-bright p-2">
        <button type="button" aria-label="Close" className={cx(btn.quiet, "absolute right-4 top-4 h-10 w-10")}><Icon name="close" size={18} /></button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img.url} alt={img.alt} className="max-h-[90vh] rounded-md object-contain" />
      </dialog>
    </div>
  );
}

export function Buy({ product: p, description, makingLabel, perGram, pair }: { product: ProductCard; description: string; makingLabel: string; perGram: number; pair: ProductCard | null }) {
  const [id, setId] = useState((p.variants.find((v) => v.stock > 0) ?? p.variants[0]).id);
  const v = p.variants.find((x) => x.id === id)!;
  const metal = p.metalShort === "925" ? "925 Silver" : `${p.metalShort} Gold`;

  useEffect(() => {
    track("view_item", [{ sku: p.sku, name: p.name, price: p.price }]);
    const before = document.cookie.match(/ssj_seen=([^;]*)/)?.[1].split(".") ?? [];
    document.cookie = `ssj_seen=${[p.id, ...before.filter((x) => x && x !== p.id)].slice(0, 8).join(".")};path=/;max-age=2592000;samesite=lax`;
  }, [p.id, p.sku, p.name, p.price]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-tint px-3 py-1 text-label-sm text-primary"><span className="lg:hidden">{p.purityLabel} • {grams(v.weightMg)}</span><span className="hidden lg:inline">{p.purityLabel}{p.purityLabel.includes("BIS") ? " Hallmarked" : ""} • SKU: {p.sku}</span></span>
          <Rating avg={p.ratingAvg} count={p.ratingCount} />
        </div>
        <h1 className="text-balance font-serif text-headline-md lg:text-headline-lg">{p.name}</h1>
        <p className="text-pretty text-body-md text-muted">{description}</p>
      </div>
      <div className="flex flex-wrap items-baseline gap-2 lg:gap-3">
        <span className="font-serif text-headline-md tabular-nums lg:text-headline-lg">{inr(v.price)}</span>
        {v.compareAt && <><span className="text-body-md tabular-nums text-muted line-through lg:text-body-lg">{inr(v.compareAt)}</span><span className="rounded-full bg-success px-3 py-1 text-label-sm text-white">Save {inr(v.compareAt - v.price)}</span></>}
      </div>
      {p.variants.length > 1 && (
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="mb-1 text-label-md">Size</legend>
          {p.variants.map((x) => <button key={x.id} type="button" disabled={x.stock < 1} aria-pressed={x.id === id} onClick={() => setId(x.id)} className={cx("min-w-12 rounded-full border px-4 py-2 text-label-md disabled:text-outline disabled:line-through", x.id === id ? "border-primary bg-primary text-white" : "border-line bg-bright hover:border-primary")}>{x.label}</button>)}
        </fieldset>
      )}
      {v.live && (
        <div className="flex flex-col gap-1 rounded-lg border border-line bg-bright p-3 lg:gap-2 lg:p-4">
          <div className="flex items-center justify-between"><h2 className="text-title-md"><span className="lg:hidden">Live {metal} Breakdown</span><span className="hidden lg:inline">Transparent Price Breakdown (Live {p.metalShort} Rate)</span></h2><span className="hidden font-mono text-mono-sm tabular-nums text-primary lg:inline">{inr(perGram)} / g</span></div>
          <dl className="flex flex-col gap-1 text-body-md lg:border-t lg:border-line lg:pt-2">
            <div className="flex justify-between gap-3"><dt className="text-muted"><span className="lg:hidden">{grams(v.weightMg)} × {inr(perGram)}/g</span><span className="hidden lg:inline">{metal} Weight ({grams(v.weightMg)} × {inr(perGram)})</span></dt><dd className="font-mono text-mono-md tabular-nums">{inr(v.metalValue)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted">{makingLabel}</dt><dd className="font-mono text-mono-md tabular-nums">{inr(v.making)}</dd></div>
            <div className="flex justify-between gap-3 border-t border-line pt-1 text-title-md"><dt>Total (Incl. 3% GST)</dt><dd className="tabular-nums">{inr(v.price)}</dd></div>
          </dl>
        </div>
      )}
      <Delivery />
      <p className={cx("text-body-md", v.stock ? "text-muted" : "text-danger")}>{v.stock === 0 ? "Out of stock. Call the showroom to have one made." : v.stock <= 2 ? `Only ${v.stock} left in stock` : "In stock"}</p>
      <div className="grid gap-2 lg:grid-cols-2 lg:gap-3">
        <AddToBag product={p} variantId={id} label={`Add to Bag — ${inr(v.price)}`} className="py-3 text-label-lg" />
        <Link href={`/showroom?piece=${p.slug}#book`} className={cx(btn.outline, "py-3 text-label-lg")}>Book Bhaironath Try-On</Link>
      </div>
      {pair && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-line bg-low p-3">
          <Link href={`/products/${pair.slug}`} className="flex min-w-0 items-center gap-3">
            <Image src={pair.image} alt="" width={64} height={64} className="h-12 w-12 shrink-0 rounded-md object-cover lg:h-16 lg:w-16" />
            <span className="min-w-0">
              <span className="flex items-center gap-1 text-label-sm text-primary"><Icon name="auto_awesome" size={14} className="hidden lg:block" /><span className="lg:hidden">AI Stylist Match</span><span className="hidden lg:inline">AI Stylist Pairing</span></span>
              <span className="block text-title-md"><span className="lg:hidden">{pair.shortName}</span><span className="hidden lg:inline">{pair.name}</span></span>
              <span className="font-mono text-mono-sm tabular-nums text-muted">{inr(pair.price)}<span className="hidden lg:inline"> • Matches {p.metalShort} {p.crafts.includes("kundan-polki") ? "Kundan" : p.metalShort === "925" ? "Silver" : "Gold"}</span></span>
            </span>
          </Link>
          <div className="shrink-0"><AddToBag product={pair} label="Add Pair" done="Added" tone="accent" upward className="px-3 py-1 text-label-sm lg:px-4 lg:py-2" /></div>
        </div>
      )}
    </div>
  );
}

function Delivery() {
  const [pin, setPin] = useState("221001");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function check(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api<{ serviceable: boolean; message: string }>(`/api/delivery/${encodeURIComponent(pin.trim() || "0")}`);
      setMsg({ ok: r.serviceable, text: r.message });
    } catch (err) {
      setMsg({ ok: false, text: (err as ApiError).message });
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={check} className="flex flex-wrap items-center gap-2">
      <input value={pin} onChange={(e) => setPin(e.target.value)} inputMode="numeric" maxLength={6} aria-label="Delivery PIN code" className="w-36 rounded-full border border-line bg-bright px-4 py-2 font-mono text-mono-md focus:border-primary focus:ring-0" />
      <button type="submit" disabled={busy} className={cx(btn.outline, "px-4 py-2 text-label-md")}>Check Delivery</button>
      <span role="status" className={cx("text-body-md", msg?.ok ? "text-success" : "text-danger")}>{msg?.text}</span>
    </form>
  );
}

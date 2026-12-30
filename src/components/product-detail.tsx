"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./icon";
import { Off, Rating } from "./product-card";
import { AddToBag, SaveButton } from "./shop-buttons";
import { btn, cx, Fold } from "./ui";
import type { ProductCard } from "@/server/services/catalogue";
import { api, ApiError } from "@/lib/api";
import { grams, inr } from "@/lib/format";
import { readPin, savePin } from "@/lib/pin";
import { track } from "@/lib/track";

export function Gallery({ images, product }: { images: { url: string; alt: string }[]; product: ProductCard }) {
  const all = images.length ? images : [{ url: product.image, alt: product.name }];
  const [at, setAt] = useState(0);
  const zoom = useRef<HTMLDialogElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const show = (i: number) => strip.current?.scrollTo({ left: strip.current.clientWidth * i, behavior: "smooth" });
  return (
    <div className="flex flex-col gap-3 max-lg:-mx-4">
      <div className="relative">
        <div ref={strip} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto bg-gulabi-soft lg:rounded-md">
          {all.map((x, i) => <button key={x.url} type="button" aria-label={`Zoom ${x.alt}`} onClick={() => zoom.current?.showModal()} className="relative block aspect-square w-full shrink-0 cursor-zoom-in snap-center"><Image src={x.url} alt={x.alt} fill priority={i === 0} sizes="(min-width:1024px) 640px, 100vw" className="object-cover" /></button>)}
        </div>
        <SaveButton productId={product.id} className="absolute right-3 top-3 bg-white" />
        {all.length > 1 && <div aria-hidden="true" className="absolute inset-x-0 bottom-4 flex justify-center gap-1.5 lg:hidden">{all.map((x, i) => <span key={x.url} className={cx("h-1.5 rounded-full transition-all", i === at ? "w-5 bg-primary" : "w-1.5 bg-primary/30")} />)}</div>}
      </div>
      {all.length > 1 && <div className="hidden gap-3 lg:flex">{all.map((x, i) => <button key={x.url} type="button" aria-label={`Show ${x.alt}`} aria-pressed={i === at} onClick={() => show(i)} className={cx("relative h-20 w-20 overflow-hidden rounded-md", i === at && "ring-1 ring-primary ring-offset-2")}><Image src={x.url} alt="" fill sizes="80px" className="object-cover" /></button>)}</div>}
      <dialog ref={zoom} aria-label={all[at]?.alt} onClick={() => zoom.current?.close()} className="max-h-[94vh] max-w-[94vw] rounded-md bg-white p-0">
        <button type="button" aria-label="Close" className="absolute right-3 top-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white"><Icon name="close" size={22} /></button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={all[at]?.url} alt={all[at]?.alt} className="max-h-[92vh] object-contain" />
      </dialog>
    </div>
  );
}

export function Buy({ product: p, description, makingLabel, perGram, pair, children }: { product: ProductCard; description: string; makingLabel: string; perGram: number; pair: ProductCard | null; children: ReactNode }) {
  const [id, setId] = useState((p.variants.find((v) => v.stock > 0) ?? p.variants[0]).id);
  const v = p.variants.find((x) => x.id === id)!;
  const metal = p.metalShort === "925" ? "925 Silver" : `${p.metalShort} Gold`;

  useEffect(() => {
    track("view_item", [{ sku: p.sku, name: p.name, price: p.price }]);
    const before = document.cookie.match(/ssj_seen=([^;]*)/)?.[1].split(".") ?? [];
    document.cookie = `ssj_seen=${[p.id, ...before.filter((x) => x && x !== p.id)].slice(0, 8).join(".")};path=/;max-age=2592000;samesite=lax`;
  }, [p.id, p.sku, p.name, p.price]);

  const price = <span className="text-headline-md font-semibold tabular-nums">{inr(v.price)}</span>;
  return (
    <section aria-label="Buy" className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3 text-label-md text-muted"><span>{p.purityLabel}, {grams(v.weightMg)}</span><Rating avg={p.ratingAvg} count={p.ratingCount} /></div>
        <h1 className="text-balance font-display text-headline-md lg:text-headline-lg">{p.name}</h1>
        <div className="flex flex-wrap items-baseline gap-x-3">{price}{v.compareAt && <><s className="text-body-md tabular-nums text-muted">{inr(v.compareAt)}</s><Off price={v.price} was={v.compareAt} /></>}</div>
        <p className="text-pretty text-body-md text-muted">{description}</p>
      </div>
      {p.variants.length > 1 && (
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="mb-2 text-label-md">Size</legend>
          {p.variants.map((x) => <button key={x.id} type="button" disabled={x.stock < 1} aria-pressed={x.id === id} onClick={() => setId(x.id)} className={cx("h-12 min-w-14 rounded-md border px-4 text-label-md disabled:text-outline disabled:line-through", x.id === id ? "border-primary bg-primary text-white" : "border-line hover:border-primary")}>{x.label}</button>)}
        </fieldset>
      )}
      {v.stock <= 2 && <p className="text-label-md text-gulabi">{v.stock === 0 ? "Out of stock. Call the showroom to have one made." : `Only ${v.stock} left`}</p>}
      <div className="grid grid-cols-2 gap-3">
        <AddToBag product={p} variantId={id} className="col-span-2 py-4 text-label-lg max-lg:hidden" />
        {p.tryOnAsset && <Link href={`/try-on?piece=${p.slug}`} className={cx(btn.outline, "gap-2 px-3 py-3.5 text-label-md")}><Icon name="face_retouching_natural" size={18} /> Try it on</Link>}
        <Link href={`/showroom?piece=${p.slug}#book`} className={cx(btn.outline, "gap-2 px-3 py-3.5 text-label-md", !p.tryOnAsset && "col-span-2")}><Icon name="storefront" size={18} /> See it in store</Link>
      </div>
      <Delivery />
      <div className="border-t border-line">
        {v.live && (
          <Fold title="Price breakdown">
            <dl className="flex flex-col gap-2 tabular-nums">
              <div className="flex justify-between gap-3"><dt>{metal}, {grams(v.weightMg)} × {inr(perGram)}</dt><dd>{inr(v.metalValue)}</dd></div>
              <div className="flex justify-between gap-3"><dt>{makingLabel}</dt><dd>{inr(v.making)}</dd></div>
              <div className="flex justify-between gap-3 border-t border-line pt-2 text-title-md text-ink"><dt>Total, including 3% GST</dt><dd>{inr(v.price)}</dd></div>
            </dl>
          </Fold>
        )}
        {children}
      </div>
      {pair && (
        <div>
          <h2 className="mb-3 text-title-md">Goes well with</h2>
          <div className="flex items-center justify-between gap-3">
            <Link href={`/products/${pair.slug}`} className="flex min-w-0 items-center gap-3"><Image src={pair.image} alt="" width={80} height={80} className="h-16 w-16 shrink-0 rounded-md object-cover" /><span className="min-w-0"><span className="block text-body-md">{pair.shortName}</span><span className="text-label-md tabular-nums">{inr(pair.price)}</span></span></Link>
            <div className="shrink-0"><AddToBag product={pair} label="Add" done="Added" tone="outline" upward className="px-5 py-2.5 text-label-md" /></div>
          </div>
        </div>
      )}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-4 border-t border-line bg-white px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 lg:hidden">
        <span className="shrink-0 text-title-lg tabular-nums">{inr(v.price)}</span>
        <AddToBag product={p} variantId={id} className="flex-1 py-3.5 text-label-lg" />
      </div>
    </section>
  );
}

function Delivery() {
  const [pin, setPin] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => setPin(readPin()), []);
  const [busy, setBusy] = useState(false);
  async function check(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api<{ serviceable: boolean; message: string }>(`/api/delivery/${encodeURIComponent(pin.trim() || "0")}`);
      setMsg({ ok: r.serviceable, text: r.message });
      if (r.serviceable) savePin(pin.trim());
    } catch (err) {
      setMsg({ ok: false, text: (err as ApiError).message });
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={check} className="flex flex-col gap-2">
      <div className="flex items-center rounded-md border border-line focus-within:border-primary">
        <Icon name="local_shipping" size={20} className="ml-4 text-muted" />
        <input value={pin} onChange={(e) => setPin(e.target.value)} inputMode="numeric" maxLength={6} aria-label="Delivery PIN code" placeholder="Enter PIN code for delivery" className="h-12 min-w-0 flex-1 border-0 bg-transparent px-3 text-body-md placeholder:text-muted focus:ring-0" />
        <button type="submit" disabled={busy} className="h-12 px-4 text-label-md text-primary">Check</button>
      </div>
      <span role="status" className={cx("text-body-md", msg?.ok ? "text-success" : "text-danger")}>{msg?.text}</span>
    </form>
  );
}

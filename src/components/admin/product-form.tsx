"use client";
import type { Category, Collection, Gemstone, Metal, Product, ProductAttribute, ProductImage, ProductVariant } from "@prisma/client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Icon } from "../icon";
import { area, btn, card, cx, field, Field, Notice } from "../ui";
import { api, ApiError } from "@/lib/api";
import { OCCASIONS } from "@/lib/brand";
import { inr, METAL_NAME } from "@/lib/format";
import { priceOf, type Rates } from "@/lib/pricing";

type Full = Product & { collections: { id: string }[]; gemstones: Gemstone[]; attributes: ProductAttribute[]; variants: ProductVariant[] };
type Size = { id?: string; sku: string; label: string; grams: string; stock: string; stockWas?: number; lowStock: string };
const rupees = (p: number | null | undefined) => (p == null ? "" : String(p / 100));
const paise = (s: string) => (s.trim() === "" ? null : Math.round(Number(s.replace(/[₹,\s]/g, "")) * 100));
const slugify = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const PURITY: Record<Metal, string> = { GOLD_24K: "24K 999", GOLD_22K: "22K BIS 916", GOLD_18K: "18K BIS 750", SILVER_925: "925 Sterling Silver" };

export function ProductForm({ product: p, categories, collections, rates }: { product: Full | null; categories: Category[]; collections: Collection[]; rates: Rates }) {
  const router = useRouter();
  const [f, setF] = useState(() => ({
    name: p?.name ?? "", shortName: p?.shortName ?? "", slug: p?.slug ?? "", sku: p?.sku ?? "", description: p?.description ?? "", categoryId: p?.categoryId ?? "", metal: p?.metal ?? ("GOLD_22K" as Metal), purityLabel: p?.purityLabel ?? PURITY.GOLD_22K, badge: p?.badge ?? "22K BIS 916",
    pricingMode: p?.pricingMode ?? "LIVE_RATE", makingCharge: rupees(p?.makingCharge ?? 0), makingLabel: p?.makingLabel ?? "Making Charges", fixedPrice: rupees(p?.fixedPrice), compareAt: rupees(p?.compareAt), careNotes: p?.careNotes ?? "", certification: p?.certification ?? "", featuredRank: String(p?.featuredRank ?? 1000),
    gems: p?.gemstones.map((g) => (g.details ? `${g.type}: ${g.details}` : g.type)).join("\n") ?? "", attrs: p?.attributes.map((a) => `${a.name}: ${a.value}`).join("\n") ?? "",
  }));
  const [cols, setCols] = useState(() => new Set(p?.collections.map((c) => c.id)));
  const [occ, setOcc] = useState(() => new Set(p?.occasions));
  const [sizes, setSizes] = useState<Size[]>(() => p?.variants.map((v) => ({ id: v.id, sku: v.sku, label: v.label, grams: String(v.weightMg / 1000), stock: String(v.stock), stockWas: v.stock, lowStock: String(v.lowStock) })) ?? [{ sku: "", label: "One size", grams: "", stock: "0", lowStock: "2" }]);
  const [s, set] = useState<{ busy?: boolean; error?: string; bad?: Record<string, string>; ok?: boolean }>({});
  const on = (k: keyof typeof f) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });
  const err = (k: string) => s.bad?.[k];
  const size = (i: number, k: keyof Size, v: string) => setSizes(sizes.map((x, n) => (n === i ? { ...x, [k]: v } : x)));
  const flip = <T,>(have: Set<T>, v: T) => { const n = new Set(have); if (n.has(v)) n.delete(v); else n.add(v); return n; };
  const pairs = (t: string) => t.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => { const i = l.indexOf(":"); return i < 0 ? [l, ""] : [l.slice(0, i).trim(), l.slice(i + 1).trim()]; });
  const preview = priceOf({ pricingMode: f.pricingMode, metal: f.metal, makingCharge: paise(f.makingCharge) || 0, fixedPrice: paise(f.fixedPrice), compareAt: paise(f.compareAt) }, Math.round(Number(sizes[0]?.grams || 0) * 1000), rates);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    set({ busy: true });
    const { gems, attrs, ...rest } = f;
    try {
      const r = await api<{ id: string }>(p ? `/api/admin/products/${p.id}` : "/api/admin/products", p ? "PUT" : "POST", {
        ...rest, slug: f.slug || slugify(f.name), makingCharge: paise(f.makingCharge) ?? 0, fixedPrice: paise(f.fixedPrice), compareAt: paise(f.compareAt), careNotes: f.careNotes || null, certification: f.certification || null, featuredRank: Number(f.featuredRank),
        collectionIds: [...cols], occasions: [...occ], gemstones: pairs(gems).map(([type, d]) => ({ type, details: d || null })), attributes: pairs(attrs).map(([name, value]) => ({ name, value: value || "Yes" })),
        variants: sizes.map((v, i) => ({ id: v.id, sku: v.sku || (sizes.length > 1 ? `${f.sku}-${i + 1}` : f.sku), label: v.label, weightMg: Math.round(Number(v.grams) * 1000), stock: Number(v.stock), stockWas: v.stockWas, lowStock: Number(v.lowStock) })),
      });
      set({ ok: true });
      // Replaces the blank form, so Back never returns to it and creates a second draft.
      if (p) router.refresh();
      else router.replace(`/admin/products/${r.id}`);
    } catch (x) {
      const a = x as ApiError;
      set({ error: a.message, bad: a.code === "INVALID_INPUT" ? a.details : undefined });
    }
  }
  const sub = cx(field, "bg-bright");
  return (
    <form onSubmit={save} className={cx(card, "flex flex-col gap-4 p-4")}>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Name" error={err("name")}><input required className={field} {...on("name")} /></Field>
        <Field label="Short name (cards on phones)" error={err("shortName")}><input required className={field} {...on("shortName")} /></Field>
        <Field label="SKU" error={err("sku")}><input required className={cx(field, "font-mono")} {...on("sku")} /></Field>
        <Field label="Web address" hint="Leave blank to build it from the name." error={err("slug")}><input className={cx(field, "font-mono")} placeholder={slugify(f.name)} {...on("slug")} /></Field>
        <Field label="Description" className="md:col-span-2" error={err("description")}><textarea required rows={3} className={area} {...on("description")} /></Field>
        <Field label="Category" error={err("categoryId")}><select required className={field} {...on("categoryId")}><option value="">Choose…</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        <Field label="Metal"><select className={field} value={f.metal} onChange={(e) => setF({ ...f, metal: e.target.value as Metal, purityLabel: PURITY[e.target.value as Metal], badge: PURITY[e.target.value as Metal].replace("Sterling ", "") })}>{Object.entries(METAL_NAME).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Purity label"><input required className={field} {...on("purityLabel")} /></Field>
        <Field label="Photo badge"><input required className={field} {...on("badge")} /></Field>
      </div>
      <fieldset className="flex flex-wrap items-center gap-3 text-body-md"><legend className="mb-1 text-label-sm text-muted">Collections (the craft filters use these)</legend>{collections.map((c) => <label key={c.id} className="flex items-center gap-1"><input type="checkbox" className="rounded-sm" checked={cols.has(c.id)} onChange={() => setCols(flip(cols, c.id))} /> {c.shortName}</label>)}</fieldset>
      <fieldset className="flex flex-wrap items-center gap-3 text-body-md"><legend className="mb-1 text-label-sm text-muted">Occasions</legend>{OCCASIONS.map((o) => <label key={o.value} className="flex items-center gap-1"><input type="checkbox" className="rounded-sm" checked={occ.has(o.value)} onChange={() => setOcc(flip(occ, o.value))} /> {o.label}</label>)}</fieldset>

      <div className="flex flex-col gap-3 rounded-md bg-low p-3">
        <h3 className="text-title-md">Price (GST included)</h3>
        <div className="grid gap-3 md:grid-cols-4">
          <Field label="Pricing"><select className={sub} {...on("pricingMode")}><option value="LIVE_RATE">Follows live rate</option><option value="FIXED">Fixed price</option></select></Field>
          {f.pricingMode === "LIVE_RATE" ? <><Field label="Making and stones (₹)" error={err("makingCharge")}><input required inputMode="decimal" className={cx(sub, "font-mono")} {...on("makingCharge")} /></Field><Field label="Label for that charge"><input required className={sub} {...on("makingLabel")} /></Field></> : <Field label="Fixed price (₹)" error={err("fixedPrice")}><input required inputMode="decimal" className={cx(sub, "font-mono")} {...on("fixedPrice")} /></Field>}
          <Field label="Earlier price (₹)" hint="Optional. Use only a price it really sold at."><input inputMode="decimal" className={cx(sub, "font-mono")} {...on("compareAt")} /></Field>
        </div>
        <p className="text-body-md text-primary">Sells today for <strong>{inr(preview.price)}</strong>{preview.live && ` (metal ${inr(preview.metalValue)} + ${inr(preview.making)})`}</p>
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="text-title-md">Sizes and Stock</h3>
        {sizes.map((v, i) => (
          <div key={v.id ?? i} className="grid grid-cols-2 items-end gap-2 rounded-md border border-line p-2 md:grid-cols-[1fr_1.4fr_1fr_1fr_1fr_auto]">
            <Field label="Size"><input required className={field} value={v.label} onChange={(e) => size(i, "label", e.target.value)} /></Field>
            <Field label="SKU"><input className={cx(field, "font-mono")} placeholder={f.sku} value={v.sku} onChange={(e) => size(i, "sku", e.target.value)} /></Field>
            <Field label="Weight (g)" error={err(`variants.${i}.weightMg`)}><input required inputMode="decimal" className={cx(field, "font-mono")} value={v.grams} onChange={(e) => size(i, "grams", e.target.value)} /></Field>
            <Field label="Stock"><input required type="number" min={0} className={cx(field, "font-mono")} value={v.stock} onChange={(e) => size(i, "stock", e.target.value)} /></Field>
            <Field label="Low at"><input required type="number" min={0} className={cx(field, "font-mono")} value={v.lowStock} onChange={(e) => size(i, "lowStock", e.target.value)} /></Field>
            <button type="button" disabled={sizes.length === 1} aria-label={`Remove size ${v.label}`} onClick={() => setSizes(sizes.filter((_, n) => n !== i))} className={cx(btn.quiet, "h-9 w-9")}><Icon name="delete" /></button>
          </div>
        ))}
        <button type="button" onClick={() => setSizes([...sizes, { sku: "", label: "", grams: sizes[0]?.grams ?? "", stock: "0", lowStock: "1" }])} className={cx(btn.outline, "self-start px-3 py-1 text-label-sm")}>Add a Size</button>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Stones, one per line" hint="Example: Pearl: Natural freshwater drops"><textarea rows={3} className={area} {...on("gems")} /></Field>
        <Field label="Other details, one per line" hint="Example: Craft: Meenakari"><textarea rows={3} className={area} {...on("attrs")} /></Field>
        <Field label="Certification"><input className={field} {...on("certification")} /></Field>
        <Field label="Position in bestsellers" hint="Lower numbers come first."><input type="number" min={0} required className={cx(field, "font-mono")} {...on("featuredRank")} /></Field>
        <Field label="Care notes" className="md:col-span-2"><textarea rows={2} className={area} {...on("careNotes")} /></Field>
      </div>
      {s.error && <Notice tone="error">{s.error}</Notice>}
      {s.ok && <Notice>Saved.</Notice>}
      <button disabled={s.busy} className={cx(btn.primary, "self-start px-6 py-3 text-label-lg")}>{s.busy ? "Saving…" : p ? "Save Changes" : "Save Draft"}</button>
    </form>
  );
}

export function PhotoManager({ productId, images }: { productId: string; images: ProductImage[] }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const url = `/api/admin/products/${productId}/images`;
  async function run(fn: () => Promise<unknown>) {
    setBusy(true); setError("");
    try { await fn(); router.refresh(); } catch (e) { setError((e as ApiError).message); } finally { setBusy(false); }
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-2">{images.map((x, i) => (
        <figure key={x.id} className="relative aspect-square overflow-hidden rounded-md border border-line"><Image src={x.url} alt={x.alt} fill sizes="130px" className="object-cover" />
          <figcaption className="absolute inset-x-1 bottom-1 flex justify-between">{i === 0 ? <span className="rounded-full bg-primary px-2 py-1 text-label-sm text-white">Main</span> : <button type="button" disabled={busy} onClick={() => run(() => api(url, "PUT", { ids: [x.id, ...images.filter((y) => y.id !== x.id).map((y) => y.id)] }))} className="rounded-full bg-bright px-2 py-1 text-label-sm text-primary">Set main</button>}<button type="button" disabled={busy} aria-label={`Remove photo: ${x.alt}`} onClick={() => window.confirm("Remove this photo?") && run(() => api(url, "DELETE", { id: x.id }))} className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-bright text-danger"><Icon name="delete" size={13} /></button></figcaption></figure>
      ))}</div>
      <input ref={input} type="file" hidden multiple accept="image/jpeg,image/png,image/webp" onChange={(e) => { const files = [...(e.target.files ?? [])]; e.target.value = ""; void run(async () => { for (const f of files) { const d = new FormData(); d.set("file", f); await api(url, "POST", d); } }); }} />
      <button type="button" disabled={busy} onClick={() => input.current?.click()} className={cx(btn.outline, "gap-1 px-4 py-2 text-label-md")}><Icon name="photo_camera" /> {busy ? "Working…" : "Upload Photos"}</button>
      {error && <Notice tone="error">{error}</Notice>}
    </div>
  );
}

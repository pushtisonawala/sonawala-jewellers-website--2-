"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Icon } from "./icon";
import { cx } from "./ui";
import { CRAFTS, OCCASIONS, PRICE_BANDS } from "@/lib/brand";

type Props = { categories: { slug: string; name: string }[]; guide: string };

/** Filters live in the address, so results can be shared, bookmarked and reached with Back. */
function useFilter() {
  const router = useRouter(), params = useSearchParams();
  return {
    get: (k: string) => params.get(k) ?? "",
    set(k: string, v: string) {
      const next = new URLSearchParams(params);
      if (v && v !== "all" && v !== "featured") next.set(k, v);
      else next.delete(k);
      router.push(`/collections?${next}`, { scroll: false });
    },
    reset: () => router.push("/collections", { scroll: false }),
  };
}
const Chip = ({ on, children, onClick, tone = "bg-low" }: { on: boolean; children: React.ReactNode; onClick: () => void; tone?: string }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className={cx("shrink-0 rounded-full border px-3 py-1 text-label-sm transition-colors", on ? "border-primary bg-primary text-white" : `border-line ${tone} hover:border-primary`)}>{children}</button>
);
const Group = ({ title, children }: { title: string; children: React.ReactNode }) => <div className="flex flex-col gap-2 border-t border-line pt-3"><h3 className="text-title-md">{title}</h3>{children}</div>;

function Crafts({ tone }: { tone?: string }) {
  const f = useFilter();
  return [{ slug: "", chip: "All" }, ...CRAFTS].map((c) => <Chip key={c.slug} tone={tone} on={f.get("craft") === c.slug} onClick={() => f.set("craft", c.slug)}>{c.chip}</Chip>);
}
function More({ categories }: Pick<Props, "categories">) {
  const f = useFilter();
  const toggle = (k: string, v: string) => f.set(k, f.get(k) === v ? "" : v);
  return (
    <>
      <Group title="Occasion"><div className="flex flex-wrap gap-1">{OCCASIONS.map((o) => <Chip key={o.value} on={f.get("occasion") === o.value} onClick={() => toggle("occasion", o.value)}>{o.label}</Chip>)}</div></Group>
      <Group title="Piece"><div className="flex flex-wrap gap-1">{categories.map((c) => <Chip key={c.slug} on={f.get("category") === c.slug} onClick={() => toggle("category", c.slug)}>{c.name}</Chip>)}</div></Group>
    </>
  );
}
function Prices({ name }: { name: string }) {
  const f = useFilter();
  return (
    <Group title="Price Range">
      {PRICE_BANDS.map((b) => <label key={b.value} className="flex items-center gap-2 text-body-md"><input type="radio" name={name} checked={(f.get("price") || "all") === b.value} onChange={() => f.set("price", b.value)} /> {b.label}</label>)}
    </Group>
  );
}
export function SortSelect() {
  const f = useFilter();
  return (
    <select aria-label="Sort jewellery" value={f.get("sort") || "featured"} onChange={(e) => f.set("sort", e.target.value)} className="rounded-full border border-line bg-bright py-2 pl-4 pr-9 text-label-md focus:border-primary focus:ring-0">
      <option value="featured">Sort: Bestsellers</option><option value="low">Price: Low to High</option><option value="high">Price: High to Low</option><option value="new">Newest First</option>
    </select>
  );
}
export function CollectionFilters({ categories, guide }: Props) {
  const f = useFilter();
  const [open, setOpen] = useState(Boolean(f.get("occasion") || f.get("category")));
  return (
    <>
      <div className="flex items-center justify-between"><h2 className="text-title-lg">Filters</h2><button type="button" onClick={f.reset} className="text-label-sm text-primary hover:underline">Reset All</button></div>
      <Group title="Metal & Craft"><div className="flex flex-wrap gap-1"><Crafts /></div></Group>
      <Prices name="price" />
      {open ? <More categories={categories} /> : <button type="button" onClick={() => setOpen(true)} className="self-start text-label-sm text-primary hover:underline">Occasion and piece filters</button>}
      <div className="flex flex-col gap-2 rounded-md bg-tint p-3"><div className="flex items-center gap-1 text-primary"><Icon name="auto_awesome" /><span className="text-title-md">AI Budget Guide</span></div><p className="text-pretty text-body-md text-muted">{guide}</p></div>
    </>
  );
}
export function MobileFilters({ categories }: Props) {
  const f = useFilter();
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-4 lg:hidden">
      <div className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-1">
        <button type="button" aria-expanded={open} aria-label="More filters and sorting" onClick={() => setOpen(!open)} className="inline-flex h-6 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-bright"><Icon name="tune" size={14} /></button>
        <Crafts tone="bg-bright" />
      </div>
      {open && (
        <div className="mt-2 flex flex-col gap-3 rounded-lg border border-line bg-bright p-4">
          <div className="flex items-center justify-between"><SortSelect /><button type="button" onClick={f.reset} className="text-label-sm text-primary underline">Reset All</button></div>
          <Prices name="price-mobile" /><More categories={categories} />
        </div>
      )}
    </div>
  );
}

"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef } from "react";
import { Icon } from "./icon";
import { btn, cx } from "./ui";
import { CRAFTS, OCCASIONS, PRICE_BANDS } from "@/lib/brand";

type Props = { categories: { slug: string; name: string }[] };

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
const Chip = ({ on, children, onClick }: { on: boolean; children: React.ReactNode; onClick: () => void}) => (
  <button type="button" aria-pressed={on} onClick={onClick} className={cx("shrink-0 rounded-full border px-4 py-2 text-label-md transition-colors", on ? "border-primary bg-primary text-white" : "border-line hover:border-primary")}>{children}</button>
);
const Group = ({ title, children }: { title: string; children: React.ReactNode }) => <div className="flex flex-col gap-3 border-t border-line pt-5"><h3 className="text-title-md">{title}</h3>{children}</div>;

function Crafts() {
  const f = useFilter();
  return [{ slug: "", chip: "All" }, ...CRAFTS].map((c) => <Chip key={c.slug} on={f.get("craft") === c.slug} onClick={() => f.set("craft", c.slug)}>{c.chip}</Chip>);
}
function More({ categories }: Pick<Props, "categories">) {
  const f = useFilter();
  const toggle = (k: string, v: string) => f.set(k, f.get(k) === v ? "" : v);
  return (
    <>
      <Group title="Occasion"><div className="flex flex-wrap gap-2">{OCCASIONS.map((o) => <Chip key={o.value} on={f.get("occasion") === o.value} onClick={() => toggle("occasion", o.value)}>{o.label}</Chip>)}</div></Group>
      <Group title="Piece"><div className="flex flex-wrap gap-2">{categories.map((c) => <Chip key={c.slug} on={f.get("category") === c.slug} onClick={() => toggle("category", c.slug)}>{c.name}</Chip>)}</div></Group>
    </>
  );
}
function Prices({ name }: { name: string }) {
  const f = useFilter();
  return (
    <Group title="Price">
      {PRICE_BANDS.map((b) => <label key={b.value} className="flex min-h-8 items-center gap-3 text-body-md"><input type="radio" name={name} checked={(f.get("price") || "all") === b.value} onChange={() => f.set("price", b.value)} /> {b.label}</label>)}
    </Group>
  );
}
export function SortSelect() {
  const f = useFilter();
  return (
    <select aria-label="Sort jewellery" value={f.get("sort") || "featured"} onChange={(e) => f.set("sort", e.target.value)} className="rounded-md border border-line bg-bright py-2.5 pl-3 pr-9 text-label-md focus:border-primary focus:ring-0">
      <option value="featured">Bestsellers first</option><option value="low">Price, low to high</option><option value="high">Price, high to low</option><option value="new">Newest first</option>
    </select>
  );
}
export function CollectionFilters({ categories }: Props) {
  const f = useFilter();
  return (
    <>
      <div className="flex items-center justify-between"><h2 className="text-title-lg">Filters</h2><button type="button" onClick={f.reset} className="text-label-md text-primary hover:underline">Clear</button></div>
      <Group title="Metal and craft"><div className="flex flex-wrap gap-2"><Crafts /></div></Group>
      <Prices name="price" /><More categories={categories} />
    </>
  );
}
/** Phones: one scrolling row, and a sheet that rises from the bottom for the rest. */
export function MobileFilters({ categories, count }: Props & { count: number }) {
  const f = useFilter();
  const box = useRef<HTMLDialogElement>(null);
  const close = () => box.current?.close();
  const on = ["price", "occasion", "category", "sort"].filter((k) => f.get(k)).length;
  return (
    <div className="-mx-4 mb-6 lg:hidden">
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto px-4">
        <button type="button" onClick={() => box.current?.showModal()} className="inline-flex shrink-0 items-center gap-2 rounded-full border border-ink px-4 py-2 text-label-md"><Icon name="tune" size={17} /> Filter{on > 0 && ` (${on})`}</button>
        <Crafts />
      </div>
      <dialog ref={box} aria-label="Filter and sort" onClick={(e) => { if (e.target === e.currentTarget) close(); }} className="mx-0 mb-0 mt-auto max-h-[86dvh] w-full max-w-none rounded-t-xl bg-white p-0">
        <div className="flex flex-col gap-5 px-4 pt-5">
          <div className="flex items-center justify-between"><h2 className="text-title-lg">Filter and sort</h2><button type="button" onClick={f.reset} className="text-label-md text-primary">Clear</button></div>
          <SortSelect /><Prices name="price-mobile" /><More categories={categories} />
          <div className="sticky bottom-0 -mx-4 border-t border-line bg-white px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3"><button type="button" onClick={close} className={cx(btn.primary, "w-full py-4 text-label-lg")}>Show {count} {count === 1 ? "piece" : "pieces"}</button></div>
        </div>
      </dialog>
    </div>
  );
}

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
const SORTS = [["featured", "Bestsellers first"], ["low", "Price, low to high"], ["high", "Price, high to low"], ["new", "Newest first"]] as const;
export function SortSelect() {
  const f = useFilter();
  return (
    <select aria-label="Sort jewellery" value={f.get("sort") || "featured"} onChange={(e) => f.set("sort", e.target.value)} className="rounded-md border border-line bg-bright py-2.5 pl-3 pr-9 text-label-md focus:border-primary focus:ring-0">
      {SORTS.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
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
/** Phones: crafts in a row at the top, Filter and Sort docked at the bottom. */
export function MobileFilters({ categories, count }: Props & { count: number }) {
  const f = useFilter();
  const filter = useRef<HTMLDialogElement>(null), sort = useRef<HTMLDialogElement>(null);
  const on = ["price", "occasion", "category"].filter((k) => f.get(k)).length;
  const sheet = "mx-0 mb-0 mt-auto max-h-[86dvh] w-full max-w-none rounded-t-xl bg-white p-0";
  const outside = (e: React.MouseEvent<HTMLDialogElement>) => { if (e.target === e.currentTarget) e.currentTarget.close(); };
  const dock = "flex h-14 items-center justify-center gap-2 text-label-lg";
  return (
    <div className="lg:hidden">
      <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4"><Crafts /></div>
      <div className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-2 divide-x divide-line border-t border-line bg-white pb-[env(safe-area-inset-bottom)]">
        <button type="button" onClick={() => filter.current?.showModal()} className={dock}><Icon name="tune" size={19} /> Filter{on > 0 && ` (${on})`}</button>
        <button type="button" onClick={() => sort.current?.showModal()} className={dock}><Icon name="swap_vert" size={20} /> Sort</button>
      </div>
      <dialog ref={filter} aria-label="Filter" onClick={outside} className={sheet}>
        <div className="flex flex-col gap-5 px-4 pt-5">
          <div className="flex items-center justify-between"><h2 className="text-title-lg">Filter</h2><button type="button" onClick={f.reset} className="text-label-md text-primary">Clear</button></div>
          <Prices name="price-mobile" /><More categories={categories} />
          <div className="sticky bottom-0 -mx-4 border-t border-line bg-white px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3"><button type="button" onClick={() => filter.current?.close()} className={cx(btn.primary, "w-full py-4 text-label-lg")}>Show {count} {count === 1 ? "piece" : "pieces"}</button></div>
        </div>
      </dialog>
      <dialog ref={sort} aria-label="Sort" onClick={outside} className={sheet}>
        <div className="flex flex-col px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-5">
          <h2 className="mb-2 text-title-lg">Sort by</h2>
          {SORTS.map(([v, label]) => { const here = (f.get("sort") || "featured") === v; return <button key={v} type="button" aria-pressed={here} onClick={() => { f.set("sort", v); sort.current?.close(); }} className={cx("flex h-12 items-center justify-between text-body-lg", here && "font-semibold text-primary")}>{label}{here && <Icon name="check" size={20} />}</button>; })}
        </div>
      </dialog>
    </div>
  );
}

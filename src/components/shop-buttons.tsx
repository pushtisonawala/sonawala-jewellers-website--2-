"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "./icon";
import { useShop } from "./shop-provider";
import { btn, cx } from "./ui";

type Variant = { id: string; label: string; stock: number; price: number };
type Props = { product: { sku: string; name: string; variants: Variant[] }; className?: string; label?: string; done?: string; tone?: "primary" | "outline"; variantId?: string; upward?: boolean; round?: boolean };

/** Adds straight away when there is one size. Otherwise asks for the size in place. */
export function AddToBag({ product, className, label = "Add to bag", done = "Added to bag", tone = "primary", variantId, upward, round }: Props) {
  const { addToBag } = useShop();
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [choosing, setChoosing] = useState(false);
  const open = product.variants.filter((v) => v.stock > 0);
  const chosen = variantId ? product.variants.find((v) => v.id === variantId) : product.variants.length === 1 ? product.variants[0] : null;
  const soldOut = chosen ? chosen.stock < 1 : !open.length;

  async function add(v: Variant) {
    setChoosing(false);
    setState("busy");
    const ok = await addToBag(v.id, { sku: product.sku, name: product.name, price: v.price });
    setState(ok ? "done" : "idle");
    if (ok) setTimeout(() => setState("idle"), 1400);
  }
  if (choosing)
    return (
      <div role="group" aria-label="Choose a size" className={cx("flex flex-wrap items-center gap-1", round ? "absolute inset-x-0 bottom-0 z-10 min-h-[92px] content-center bg-white" : "w-full justify-center", upward && "min-w-32")}>
        {product.variants.map((v) => (
          <button key={v.id} type="button" disabled={v.stock < 1} onClick={() => add(v)} className={cx(btn.quiet, "h-10 flex-1 px-2 text-label-md", v.stock < 1 && "line-through")}>{v.label}</button>
        ))}
        <button type="button" aria-label="Close sizes" onClick={() => setChoosing(false)} className={cx(btn.quiet, "h-10 w-10")}><Icon name="close" size={14} /></button>
      </div>
    );
  // On product cards: a round plus that turns into a tick.
  if (round && soldOut) return <span className="text-label-sm text-muted">Sold out</span>;
  if (round)
    return <button type="button" disabled={state === "busy"} aria-label={state === "done" ? done : label} onClick={() => (chosen ? add(chosen) : setChoosing(true))} className={cx("inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-white transition-colors", state === "done" ? "bg-success" : "bg-primary hover:bg-primary-soft", className)}><Icon name={state === "done" ? "check" : "add"} size={22} /></button>;
  return (
    <button type="button" disabled={soldOut || state === "busy"} onClick={() => (chosen ? add(chosen) : setChoosing(true))} className={cx(btn[tone], className)}>
      {soldOut ? "Out of stock" : state === "done" ? done : label}
    </button>
  );
}

export function BagButton() {
  const { count } = useShop();
  return (
    <Link href="/bag" aria-label={`Shopping bag, ${count} items`} className="relative inline-flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-low">
      <Icon name="shopping_bag" size={22} />
      {count > 0 && <span className="absolute right-0.5 top-0.5 min-w-[18px] rounded-full bg-gulabi px-1 text-center text-[11px] font-semibold leading-[18px] tabular-nums text-white">{count}</span>}
    </Link>
  );
}
export function SaveButton({ productId, className }: { productId: string; className?: string }) {
  const { isSaved, toggleSaved } = useShop();
  const saved = isSaved(productId);
  return (
    <button type="button" aria-pressed={saved} aria-label={saved ? "Remove from wishlist" : "Save to wishlist"} onClick={() => toggleSaved(productId)} className={cx("inline-flex h-10 w-10 items-center justify-center rounded-full text-ink transition-colors hover:text-gulabi", saved && "text-gulabi", className)}>
      <Icon name={saved ? "favorite-fill" : "favorite"} size={22} />
    </button>
  );
}

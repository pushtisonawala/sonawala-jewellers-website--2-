"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "./icon";
import { useShop } from "./shop-provider";
import { btn, cx } from "./ui";

type Variant = { id: string; label: string; stock: number; price: number };
type Props = { product: { sku: string; name: string; variants: Variant[] }; className: string; label?: string; done?: string; tone?: "primary" | "accent"; variantId?: string; upward?: boolean };

/** Adds straight away when there is one size. Otherwise asks for the size in place. */
export function AddToBag({ product, className, label = "Add to Bag", done = "Added to Bag", tone = "primary", variantId, upward }: Props) {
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
      <div role="group" aria-label="Choose a size" className={cx("flex w-full flex-wrap items-center justify-center gap-1", upward && "min-w-32")}>
        {product.variants.map((v) => (
          <button key={v.id} type="button" disabled={v.stock < 1} onClick={() => add(v)} className={cx(btn.quiet, "h-[34px] flex-1 px-2 text-label-sm", v.stock < 1 && "line-through")}>{v.label}</button>
        ))}
        <button type="button" aria-label="Close sizes" onClick={() => setChoosing(false)} className={cx(btn.quiet, "h-[34px] w-[34px]")}><Icon name="close" size={14} /></button>
      </div>
    );
  return (
    <button type="button" disabled={soldOut || state === "busy"} onClick={() => (chosen ? add(chosen) : setChoosing(true))} className={cx(btn[tone], className)}>
      {soldOut ? "Out of Stock" : state === "done" ? done : label}
    </button>
  );
}

export function BagButton({ compact = false }: { compact?: boolean }) {
  const { count } = useShop();
  if (compact)
    return (
      <Link href="/bag" aria-label={`Shopping bag, ${count} items`} className="relative inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary text-white">
        <Icon name="shopping_bag" />
        <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-accent px-1 text-center text-label-sm leading-none tabular-nums text-accent-ink [padding-block:2px]">{count}</span>
      </Link>
    );
  return (
    <Link href="/bag" aria-label={`Shopping bag, ${count} items`} className={cx(btn.primary, "gap-1 px-4 py-2 text-label-md")}>
      <Icon name="shopping_bag" /> <span>Bag</span>
      <span className="rounded-full bg-accent px-2 py-1 text-label-sm leading-none tabular-nums text-accent-ink">{count}</span>
    </Link>
  );
}
export function SaveButton({ productId, className }: { productId: string; className?: string }) {
  const { isSaved, toggleSaved } = useShop();
  const saved = isSaved(productId);
  return (
    <button type="button" aria-pressed={saved} aria-label={saved ? "Remove from wishlist" : "Save to wishlist"} onClick={() => toggleSaved(productId)} className={cx("inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-bright text-ink transition-colors hover:border-primary hover:text-primary", saved && "text-primary", className)}>
      <Icon name={saved ? "favorite-fill" : "favorite"} size={18} />
    </button>
  );
}

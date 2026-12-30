import type { BullionRate, Metal, PricingMode } from "@prisma/client";

export type Rates = Pick<BullionRate, "gold24k" | "gold22k" | "gold18k" | "silver925">;

const FIELD: Record<Metal, keyof Rates> = { GOLD_24K: "gold24k", GOLD_22K: "gold22k", GOLD_18K: "gold18k", SILVER_925: "silver925" };
export const ratePer10g = (rates: Rates, metal: Metal) => rates[FIELD[metal]];
export const ratePerGram = (rates: Rates, metal: Metal) => ratePer10g(rates, metal) / 10;

const wholeRupees = (paise: number) => Math.round(paise / 100) * 100;

export type PriceInput = { pricingMode: PricingMode; metal: Metal; makingCharge: number; fixedPrice: number | null; compareAt: number | null };
export type Price = { price: number; compareAt: number | null; metalValue: number; making: number; live: boolean };

/** The only place a selling price is worked out. All values are GST-inclusive paise. */
export function priceOf(p: PriceInput, weightMg: number, rates: Rates): Price {
  const metalValue = wholeRupees((ratePer10g(rates, p.metal) * weightMg) / 10_000);
  const live = p.pricingMode === "LIVE_RATE";
  const price = live ? metalValue + p.makingCharge : (p.fixedPrice ?? 0);
  return {
    price,
    compareAt: p.compareAt && p.compareAt > price ? p.compareAt : null,
    metalValue: live ? metalValue : 0,
    making: live ? p.makingCharge : 0,
    live,
  };
}

export const GST_PERCENT = 3;
export const gstIncluded = (total: number) => total - Math.round((total * 100) / (100 + GST_PERCENT));

export type CouponRule = { code: string; type: "FLAT" | "PERCENT"; value: number; minSubtotal: number; maxDiscount: number | null; requiresMetal: Metal | null };
export function couponDiscount(c: CouponRule, subtotal: number, metals: Metal[]): { discount: number; problem?: string } {
  if (subtotal < c.minSubtotal) return { discount: 0, problem: `${c.code} needs a bag of ₹${(c.minSubtotal / 100).toLocaleString("en-IN")} or more.` };
  if (c.requiresMetal && !metals.includes(c.requiresMetal))
    return { discount: 0, problem: `${c.code} applies when your bag includes ${c.requiresMetal === "SILVER_925" ? "a 925 silver" : "an eligible gold"} piece.` };
  const raw = c.type === "FLAT" ? c.value : wholeRupees((subtotal * c.value) / 100);
  // Leaves at least ₹1 payable, the smallest amount a gateway accepts.
  return { discount: Math.max(0, Math.min(raw, c.maxDiscount ?? raw, subtotal - 100)) };
}

import type { BullionRate } from "@prisma/client";
import { db } from "../db";
import { env } from "../env";
import { AppError } from "../errors";
import { log } from "../log";
import type { Rates } from "@/lib/pricing";
import { getSetting, saveSetting } from "./settings";

/** The rates seeded from the design. The first real rate may differ from them by any amount. */
export const SAMPLE_SOURCE = "design sample";
const FEED_SOURCE = "gold-api.com";
const FRESH_MINUTES = 60;
const GRAMS_PER_OUNCE = 31.1034768;

export async function currentRates() {
  const rate = await db.bullionRate.findFirst({ orderBy: { createdAt: "desc" } });
  if (!rate) throw new AppError("NO_RATES", "Bullion rates have not been set yet.", 503);
  return rate;
}

/** A typo or a bad feed must not reprice the whole catalogue. */
export function assertPlausible(next: Rates, prev: (Rates & { source?: string }) | null, maxMove = 0.25) {
  if (!(next.gold24k > next.gold22k && next.gold22k > next.gold18k && next.gold18k > next.silver925 && next.silver925 > 0))
    throw new AppError("RATES_IMPLAUSIBLE", "Rates must fall in order: 24K, 22K, 18K, then silver.");
  if (!prev || prev.source === SAMPLE_SOURCE) return;
  for (const k of ["gold24k", "gold22k", "gold18k", "silver925"] as const)
    if (Math.abs(next[k] - prev[k]) / prev[k] > maxMove)
      throw new AppError("RATES_JUMP", `A rate moved by more than ${Math.round(maxMove * 100)}% in one step. Check it, or change it in smaller steps.`);
}

export async function setRates(next: Rates, source: string, maxMove?: number) {
  const prev = await db.bullionRate.findFirst({ orderBy: { createdAt: "desc" } });
  assertPlausible(next, prev, maxMove);
  return db.bullionRate.create({ data: { ...next, source } });
}

async function rupeesPerOunce(symbol: "XAU" | "XAG") {
  const res = await fetch(`https://api.gold-api.com/price/${symbol}/INR`, { signal: AbortSignal.timeout(8_000), cache: "no-store" });
  if (!res.ok) throw new Error(`gold-api ${symbol} ${res.status}`);
  const { price, currency } = (await res.json()) as { price?: number; currency?: string };
  if (currency !== "INR" || !price || !Number.isFinite(price) || price <= 0) throw new Error(`gold-api ${symbol} returned no rupee price`);
  return price;
}
/** International price of pure metal, in rupees per 10 g. */
async function worldPrice() {
  const [au, ag] = await Promise.all([rupeesPerOunce("XAU"), rupeesPerOunce("XAG")]);
  return { gold: (au / GRAMS_PER_OUNCE) * 10, silver: (ag / GRAMS_PER_OUNCE) * 10 };
}
export const feedIsOn = async () => env().BULLION_FEED === "on" && (await getSetting("bullion")).auto;

/** Local retail rate = world price + the local margin (import duty and trade premium). */
export async function syncRates(): Promise<BullionRate> {
  if (env().BULLION_FEED !== "on") throw new AppError("NO_FEED", "The bullion feed is switched off on this server.", 409);
  const margin = await getSetting("bullion");
  let world;
  try {
    world = await worldPrice();
  } catch (error) {
    log.error("rates.sync_failed", { error });
    throw new AppError("FEED_FAILED", "The bullion feed did not respond. Your current rates are unchanged.", 502);
  }
  // Rounded to ₹10 for gold, as the trade quotes it. Held in paise.
  const gold = (purity: number) => Math.round((world.gold * (1 + margin.goldPercent / 100) * purity) / 10) * 1000;
  const next = { gold24k: gold(1), gold22k: gold(22 / 24), gold18k: gold(18 / 24), silver925: Math.round(world.silver * (1 + margin.silverPercent / 100) * 0.925) * 100 };
  return setRates(next, FEED_SOURCE, 0.15);
}

/** Saves rates typed by staff. With automatic updates on, it also learns the local margin from them, so later updates follow. */
export async function setRatesByHand(next: Rates, name: string) {
  const row = await setRates(next, `set by ${name}`);
  if (!(await feedIsOn())) return { row, learned: false };
  try {
    const world = await worldPrice(), now = await getSetting("bullion");
    const margin = (local: number, base: number) => Math.round((local / 100 / base - 1) * 10_000) / 100;
    const goldPercent = margin(next.gold24k, world.gold), silverPercent = margin(next.silver925 / 0.925, world.silver);
    if ([goldPercent, silverPercent].some((p) => p < -10 || p > 60)) throw new Error(`implausible margin ${goldPercent}/${silverPercent}`);
    await saveSetting("bullion", { ...now, goldPercent, silverPercent });
    return { row, learned: true };
  } catch (error) {
    log.warn("rates.margin_not_learned", { error });
    return { row, learned: false };
  }
}

let running: Promise<void> | null = null;
/** Updates rates older than an hour. Never throws: the last good rate keeps working. */
export function refreshIfStale() {
  running ??= (async () => {
    try {
      if (!(await feedIsOn())) return;
      const last = await db.bullionRate.findFirst({ orderBy: { createdAt: "desc" } });
      if (last && last.source !== SAMPLE_SOURCE && Date.now() - last.createdAt.getTime() < FRESH_MINUTES * 60_000) return;
      await syncRates();
    } catch (error) {
      log.warn("rates.refresh_skipped", { error });
    }
  })().finally(() => { running = null; });
  return running;
}

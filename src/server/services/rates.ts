import { db } from "../db";
import { env, has } from "../env";
import { AppError } from "../errors";
import { log } from "../log";
import type { Rates } from "@/lib/pricing";

export async function currentRates() {
  const rate = await db.bullionRate.findFirst({ orderBy: { createdAt: "desc" } });
  if (!rate) throw new AppError("NO_RATES", "Bullion rates have not been set yet.", 503);
  return rate;
}

const MAX_MOVE = 0.1;
/** A typo or a bad feed must not reprice the whole catalogue. */
export function assertPlausible(next: Rates, prev: Rates | null) {
  if (!(next.gold24k > next.gold22k && next.gold22k > next.gold18k && next.gold18k > next.silver925 && next.silver925 > 0))
    throw new AppError("RATES_IMPLAUSIBLE", "Rates must fall in order: 24K, 22K, 18K, then silver.");
  if (!prev) return;
  for (const k of ["gold24k", "gold22k", "gold18k", "silver925"] as const)
    if (Math.abs(next[k] - prev[k]) / prev[k] > MAX_MOVE)
      throw new AppError("RATES_JUMP", "A rate moved by more than 10% in one step. Check it, or change it in smaller steps.");
}

export async function setRates(next: Rates, source: string) {
  const prev = await db.bullionRate.findFirst({ orderBy: { createdAt: "desc" } });
  assertPlausible(next, prev);
  return db.bullionRate.create({ data: { ...next, source } });
}

async function gold(symbol: "XAU" | "XAG") {
  const res = await fetch(`https://www.goldapi.io/api/${symbol}/INR`, {
    headers: { "x-access-token": env().GOLDAPI_KEY }, signal: AbortSignal.timeout(10_000), cache: "no-store",
  });
  if (!res.ok) throw new Error(`goldapi ${symbol} ${res.status}`);
  return (await res.json()) as Record<string, number>;
}

/** Reads the external feed. Throws, rather than claiming success, when there is none. */
export async function syncRates() {
  if (!has.goldapi()) throw new AppError("NO_FEED", "No bullion feed is connected. Rates are the ones entered here. Add GOLDAPI_KEY to sync automatically.", 409);
  try {
    const [au, ag] = await Promise.all([gold("XAU"), gold("XAG")]);
    const up = 1 + env().BULLION_PREMIUM_PERCENT / 100;
    // Whole rupees per 10 g, held in paise.
    const per10g = (perGram: number) => {
      if (!Number.isFinite(perGram) || perGram <= 0) throw new Error("goldapi returned no price");
      return Math.round(perGram * 10 * up) * 100;
    };
    return await setRates(
      { gold24k: per10g(au.price_gram_24k), gold22k: per10g(au.price_gram_22k), gold18k: per10g(au.price_gram_18k), silver925: per10g(ag.price_gram_24k * 0.925) },
      "goldapi.io",
    );
  } catch (e) {
    if (e instanceof AppError) throw e;
    log.error("rates.sync_failed", { error: e });
    throw new AppError("FEED_FAILED", "The bullion feed did not respond. Your current rates are unchanged.", 502);
  }
}

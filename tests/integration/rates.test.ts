import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { currentRates, refreshIfStale, setRatesByHand, syncRates } from "@/server/services/rates";
import { getSetting, saveSetting } from "@/server/services/settings";
import { db, reset } from "./helpers";

const OUNCE = 31.1034768;
/** World prices in rupees per 10 g. */
function feed(gold: number, silver: number) {
  const calls: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    calls.push(url);
    return new Response(JSON.stringify({ currency: "INR", price: ((url.includes("XAU") ? gold : silver) / 10) * OUNCE }));
  });
  return calls;
}
beforeEach(async () => { await reset(); vi.stubEnv("BULLION_FEED", "on"); });
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("automatic rates", () => {
  it("replaces the design's sample rates, however far off they are", async () => {
    feed(106_875, 1_238);
    await refreshIfStale();
    // World price + 17.4%, which is the published Varanasi rate of 30 December 2026 to within ₹30.
    expect(await currentRates()).toMatchObject({ gold24k: 125_470_00, gold22k: 115_020_00, gold18k: 94_100_00, silver925: 1_344_00, source: "gold-api.com" });
  });
  it("asks the feed at most once an hour, even when many visitors arrive together", async () => {
    const calls = feed(106_875, 1_238);
    await Promise.all([refreshIfStale(), refreshIfStale(), refreshIfStale()]);
    await refreshIfStale();
    expect(calls).toHaveLength(2);
    await db.bullionRate.updateMany({ data: { createdAt: new Date(Date.now() - 61 * 60_000) } });
    await refreshIfStale();
    expect(calls).toHaveLength(4);
  });
  it("follows the shop's own rate after staff type it once", async () => {
    feed(100_000, 1_200);
    expect((await setRatesByHand({ gold24k: 120_000_00, gold22k: 110_000_00, gold18k: 90_000_00, silver925: 1_332_00 }, "Test")).learned).toBe(true);
    expect(await getSetting("bullion")).toMatchObject({ goldPercent: 20, silverPercent: 20 });
    feed(101_000, 1_200);
    expect((await syncRates()).gold24k).toBe(121_200_00);
  });
  it("keeps the last good rate when the feed fails, sends nonsense or jumps", async () => {
    feed(106_875, 1_238);
    const good = await syncRates();
    await db.bullionRate.updateMany({ data: { createdAt: new Date(Date.now() - 2 * 3_600_000) } });
    for (const bad of [async () => { throw new Error("offline"); }, async () => new Response("{}"), async () => new Response(JSON.stringify({ currency: "USD", price: 3550 }))]) {
      vi.stubGlobal("fetch", bad);
      await refreshIfStale();
    }
    feed(150_000, 1_238);
    await refreshIfStale();
    expect((await currentRates()).id).toBe(good.id);
  });
  it("does nothing once staff switch it off", async () => {
    const calls = feed(106_875, 1_238);
    await saveSetting("bullion", { ...(await getSetting("bullion")), auto: false });
    await refreshIfStale();
    expect(calls).toHaveLength(0);
  });
});

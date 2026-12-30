import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { askStylist, conversationHistory, deleteConversation, stylistTools } from "@/server/services/ai";
import { pricesAreGrounded, rupeeAmounts } from "@/server/services/ai/guard";
import type { StylistModel } from "@/server/services/ai/types";
import { db, reset } from "./helpers";

beforeAll(reset);
const ask = (text: string, model: StylistModel | null = null, token: string = randomUUID()) => askStylist({ token, text, model });
const names = (a: { products: { shortName: string }[] }) => a.products.map((p) => p.shortName);
const fake = (reply: StylistModel["reply"]): StylistModel => ({ provider: "fake", model: "fake-1", reply });

describe("without a language model", () => {
  it("matches occasion, metal and budget against the catalogue", async () => {
    expect(names(await ask("Bridal Kundan under ₹1.5L"))).toEqual(["Kashi Kundan Jhumka", "Dulhan Kundan Haar"]);
    expect(names(await ask("925 Silver Gift under ₹3,500"))).toEqual(["Silver Zircon Payal"]);
    expect((await ask("Daily 18K Diamond Pendant")).mode).toBe("catalogue");
  });
  it("says so when nothing fits the budget", async () => {
    const a = await ask("Kundan necklace under ₹50,000");
    expect(a.text).toMatch(/Nothing in stock fits/);
    expect(names(a)).toEqual(["Dulhan Kundan Haar"]);
  });
  it("answers care and policy questions from approved content", async () => {
    expect((await ask("How do I clean my Kundan jhumkas?")).text).toMatch(/completely dry/);
    expect((await ask("What is your exchange policy?")).text).toMatch(/15 days/);
  });
});

describe("with a language model", () => {
  it("shows only pieces the catalogue returned", async () => {
    const a = await ask("Kundan for a wedding", fake(async ({ callTool }) => {
      const r = (await callTool("search_catalogue", { craft: "kundan-polki" })) as { products: { id: string }[] };
      await callTool("show_products", { product_ids: [r.products[0].id, "invented-id"] });
      return { text: "This Kundan pair at ₹42,800 suits a wedding.", inputTokens: 10, outputTokens: 5 };
    }));
    expect(a.mode).toBe("ai");
    expect(names(a)).toEqual(["Kashi Kundan Jhumka"]);
  });
  it("replaces a reply that invents a price", async () => {
    const a = await ask("Kundan for a wedding", fake(async ({ callTool }) => { await callTool("search_catalogue", {}); return { text: "Yours for only ₹9,999!", inputTokens: 1, outputTokens: 1 }; }));
    expect(a.text).not.toContain("9,999");
    expect(a.mode).toBe("catalogue");
    expect(await db.aiMessage.count({ where: { error: { contains: "unverified price" } } })).toBe(1);
  });
  it("falls back to the catalogue when the provider fails, and records why", async () => {
    const a = await ask("Silver gift", fake(async () => { throw new Error("overloaded"); }));
    expect(names(a)).toEqual(["Silver Zircon Payal"]);
    expect(await db.aiMessage.count({ where: { error: "overloaded" } })).toBe(1);
  });
  it("stops calling the model past the daily budget", async () => {
    await db.setting.upsert({ where: { key: "ai" }, create: { key: "ai", value: { dailyTokenBudget: 1 } }, update: { value: { dailyTokenBudget: 1 } } });
    let called = false;
    await ask("Silver gift", fake(async () => { called = true; return { text: "Hi", inputTokens: 0, outputTokens: 0 }; }));
    expect(called).toBe(false);
    await db.setting.delete({ where: { key: "ai" } });
  });
  it("carries the conversation forward and keeps it private to its cookie", async () => {
    const token = randomUUID();
    await ask("I like Kundan", null, token);
    let turns = 0;
    await ask("Anything lighter?", fake(async ({ history }) => { turns = history.length; return { text: "Yes.", inputTokens: 0, outputTokens: 0 }; }), token);
    expect(turns).toBe(3);
    expect(await conversationHistory(token)).toHaveLength(4);
    expect(await conversationHistory(randomUUID())).toEqual([]);
    await deleteConversation(token);
    expect(await conversationHistory(token)).toEqual([]);
  });
  it("never offers drafts through its tools", async () => {
    const r = (await stylistTools().callTool("search_catalogue", { category: "mangalsutra" })) as { count: number };
    expect(r.count).toBe(0);
  });
});

it("reads rupee amounts and allows honest sums", () => {
  expect(rupeeAmounts("₹1,42,000, Rs 500, ₹1.5 lakh and ₹50k")).toEqual([14200000, 50000, 15000000, 5000000]);
  expect(pricesAreGrounded("Together ₹1,11,300", [], [4280000, 6850000])).toBe(true);
  expect(pricesAreGrounded("About ₹40,000", [4280000], [4280000])).toBe(false);
});

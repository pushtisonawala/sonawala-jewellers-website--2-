import { z } from "zod";
import { db } from "../../db";
import { digest } from "../../crypto";
import { has } from "../../env";
import { log } from "../../log";
import { getProduct, listProducts, type ProductCard } from "../catalogue";
import { brandKnowledge } from "../content";
import { currentRates } from "../rates";
import { getSetting } from "../settings";
import { BRAND, CRAFTS, OCCASIONS } from "@/lib/brand";
import { inr } from "@/lib/format";
import { anthropicModel } from "./anthropic";
import { pricesAreGrounded, rupeeAmounts } from "./guard";
import { COMPACT, STYLIST_PROMPT } from "./prompt";
import { ruleReply } from "./rules";
import type { StylistModel, ToolDef, Turn } from "./types";

export type StylistAnswer = { text: string; products: ProductCard[]; mode: "ai" | "catalogue" };
const HISTORY = 12;

function getModel(): StylistModel | null {
  return has.anthropic() ? anthropicModel() : null;
}
export async function tokensToday() {
  const since = new Date(Date.now() - 86_400_000);
  const r = await db.aiMessage.aggregate({ where: { createdAt: { gte: since } }, _sum: { inputTokens: true, outputTokens: true } });
  return (r._sum.inputTokens ?? 0) + (r._sum.outputTokens ?? 0);
}
export async function aiIsLive() {
  return has.anthropic() && (await getSetting("ai")).enabled;
}

const CATEGORIES = ["rings", "earrings", "pendants", "necklaces", "bangles", "anklets", "mangalsutra"];
const TOOLS: ToolDef[] = [
  {
    name: "search_catalogue", description: "Search pieces currently sold, with live prices and stock. Leave filters out to widen the search.",
    input_schema: {
      type: "object",
      properties: {
        craft: { type: "string", enum: CRAFTS.map((c) => c.slug) }, category: { type: "string", enum: CATEGORIES }, occasion: { type: "string", enum: OCCASIONS.map((o) => o.value) },
        min_price_rupees: { type: "number" }, max_price_rupees: { type: "number" },
      },
    },
  },
  { name: "get_product_details", description: "Full details of one piece: description, stones, certification, sizes, price breakdown and care.", input_schema: { type: "object", properties: { slug: { type: "string" } }, required: ["slug"] } },
  { name: "get_brand_information", description: "Approved text on heritage, care, exchange, delivery, promises, showroom address, hours and today's metal rates.", input_schema: { type: "object", properties: {} } },
  { name: "show_products", description: "Show pieces to the customer as cards under your reply. Pass ids from search_catalogue.", input_schema: { type: "object", properties: { product_ids: { type: "array", items: { type: "string" }, maxItems: 3 } }, required: ["product_ids"] } },
];
const searchInput = z.object({ craft: z.string().optional(), category: z.string().optional(), occasion: z.string().optional(), min_price_rupees: z.number().optional(), max_price_rupees: z.number().optional() });

/** One conversation's tools. Remembers what was returned, so the reply can be checked against it. */
export function stylistTools() {
  const seen = new Map<string, ProductCard>();
  const amounts = new Set<number>();
  let picks: ProductCard[] = [];
  const brief = (p: ProductCard) => {
    seen.set(p.id, p);
    amounts.add(p.price);
    if (p.compareAt) amounts.add(p.compareAt);
    return { id: p.id, slug: p.slug, name: p.name, purity: p.purityLabel, weight: p.weight, price: inr(p.price), category: p.category.slug, crafts: p.crafts, occasions: p.occasions, stones: p.gemstones, in_stock: p.stock, try_on: Boolean(p.tryOnAsset) };
  };
  async function callTool(name: string, raw: unknown): Promise<unknown> {
    if (name === "search_catalogue") {
      const i = searchInput.parse(raw);
      const found = await listProducts({ craft: i.craft, category: i.category, occasion: i.occasion, min: i.min_price_rupees && i.min_price_rupees * 100, max: i.max_price_rupees && i.max_price_rupees * 100 });
      return { count: found.length, products: found.slice(0, 12).map(brief) };
    }
    if (name === "get_product_details") {
      const p = await getProduct(z.object({ slug: z.string() }).parse(raw).slug);
      if (!p) throw new Error("No such piece.");
      const v = p.variants[0];
      for (const n of [v.metalValue, v.making, p.perGram]) amounts.add(n);
      return {
        ...brief(p), description: p.row.description, certification: p.row.certification, care: p.row.careNotes, stones: p.row.gemstones.map((g) => ({ type: g.type, details: g.details })),
        attributes: p.row.attributes.map((a) => ({ name: a.name, value: a.value })), sizes: p.variants.map((x) => ({ size: x.label, stock: x.stock, price: inr(x.price) })),
        price_breakdown: v.live ? { metal_value: inr(v.metalValue), making: inr(v.making), rate_per_gram: inr(p.perGram) } : null,
      };
    }
    if (name === "get_brand_information") {
      const [docs, r] = await Promise.all([brandKnowledge(), currentRates()]);
      for (const n of [r.gold24k, r.gold22k, r.gold18k, r.silver925]) { amounts.add(n); amounts.add(n / 10); }
      return { founded: BRAND.founded, address: BRAND.addressFull, hours: BRAND.hours, phone: BRAND.phone, rates_per_10g: { "24K": inr(r.gold24k), "22K": inr(r.gold22k), "18K": inr(r.gold18k), "925 silver": inr(r.silver925) }, documents: docs.map((d) => ({ title: d.title, text: d.text })) };
    }
    if (name === "show_products") {
      const { product_ids } = z.object({ product_ids: z.array(z.string()) }).parse(raw);
      picks = product_ids.flatMap((id) => seen.get(id) ?? []).slice(0, 3);
      const missing = product_ids.filter((id) => !seen.has(id));
      return missing.length ? { shown: picks.map((p) => p.name), error: "Some ids did not come from search_catalogue and were ignored." } : { shown: picks.map((p) => p.name) };
    }
    throw new Error("Unknown tool.");
  }
  return { callTool, amounts, picks: () => picks };
}

export async function askStylist(input: { token: string; userId?: string; text: string; compact?: boolean; model?: StylistModel | null }): Promise<StylistAnswer> {
  const tokenHash = digest(input.token);
  const conv = await db.aiConversation.upsert({
    where: { tokenHash }, create: { tokenHash, userId: input.userId }, update: { ...(input.userId && { userId: input.userId }) },
    include: { messages: { orderBy: { createdAt: "desc" }, take: HISTORY } },
  });
  await db.aiMessage.create({ data: { conversationId: conv.id, role: "user", content: input.text } });
  const past: Turn[] = conv.messages.reverse().map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content }));
  while (past[0]?.role === "assistant") past.shift();
  const history: Turn[] = [...past, { role: "user", content: input.text }];

  const settings = await getSetting("ai");
  const model = input.model === undefined ? getModel() : input.model;
  const started = Date.now();
  const save = (a: StylistAnswer, extra: { provider: string; model?: string; inputTokens?: number; outputTokens?: number; error?: string }) =>
    db.aiMessage.create({ data: { conversationId: conv.id, role: "assistant", content: a.text, productIds: a.products.map((p) => p.id), latencyMs: Date.now() - started, ...extra } });

  let error: string | undefined;
  if (model && settings.enabled && (await tokensToday()) < settings.dailyTokenBudget) {
    try {
      const tools = stylistTools();
      const system = STYLIST_PROMPT + (settings.extraGuidance ? `\n\nGuidance from the store team\n${settings.extraGuidance}` : "") + (input.compact ? COMPACT : "");
      const r = await model.reply({ system, history, tools: TOOLS, callTool: tools.callTool });
      const products = tools.picks();
      const fromCustomer = history.filter((t) => t.role === "user").flatMap((t) => rupeeAmounts(t.content.replace(/(^|\s)(\d[\d,.]*)/g, "$1₹$2")));
      const usage = { provider: model.provider, model: model.model, inputTokens: r.inputTokens, outputTokens: r.outputTokens };
      if (pricesAreGrounded(r.text, [...tools.amounts, ...fromCustomer], products.map((p) => p.price))) {
        const answer: StylistAnswer = { text: r.text, products, mode: "ai" };
        await save(answer, usage);
        return answer;
      }
      // A figure we cannot trace is never shown.
      log.warn("ai.ungrounded_price", { conversation: conv.id });
      const safe = await ruleReply(input.text, Boolean(input.compact));
      const answer: StylistAnswer = { ...safe, products: products.length ? products : safe.products, mode: "catalogue" };
      if (products.length) answer.text = "Here are the pieces I would suggest, with today's prices.";
      await save(answer, { ...usage, error: "Reply contained an unverified price and was replaced." });
      return answer;
    } catch (e) {
      error = (e as Error).message.slice(0, 300);
      log.error("ai.failed", { conversation: conv.id, error: e });
    }
  }
  const answer: StylistAnswer = { ...(await ruleReply(input.text, Boolean(input.compact))), mode: "catalogue" };
  await save(answer, { provider: "catalogue-rules", error });
  return answer;
}

export async function conversationHistory(token: string | undefined) {
  if (!token) return [];
  const conv = await db.aiConversation.findUnique({ where: { tokenHash: digest(token) }, include: { messages: { orderBy: { createdAt: "desc" }, take: 20 } } });
  if (!conv) return [];
  const messages = conv.messages.reverse();
  const ids = [...new Set(messages.flatMap((m) => m.productIds))];
  const cards = new Map((ids.length ? await listProducts({ ids }) : []).map((p) => [p.id, p]));
  return messages.map((m) => ({ role: m.role as "user" | "assistant", text: m.content, products: m.productIds.flatMap((id) => cards.get(id) ?? []), mode: m.provider && m.provider !== "catalogue-rules" ? ("ai" as const) : ("catalogue" as const) }));
}
export const deleteConversation = (token: string) => db.aiConversation.deleteMany({ where: { tokenHash: digest(token) } });
export const purgeOldConversations = (days = 30) => db.aiConversation.deleteMany({ where: { updatedAt: { lt: new Date(Date.now() - days * 86_400_000) } } });

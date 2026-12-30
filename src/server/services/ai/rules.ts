import { listProducts, type ProductCard } from "../catalogue";
import { brandKnowledge } from "../content";
import { BRAND } from "@/lib/brand";
import { inr } from "@/lib/format";
import { hasIntent, parseShoppingQuery, type ShoppingIntent } from "@/lib/query-parser";

const TOPICS: [RegExp, string][] = [
  [/\b(clean|care|polish|tarnish|store|maintain|wash)\w*/i, "page.care"],
  [/\b(exchange|return|buy\s?back|refund)\w*/i, "page.exchange"],
  [/\b(deliver|shipping|courier|pickup|collect from)\w*/i, "page.delivery"],
  [/\b(history|heritage|founded|established|how old|since when)\b/i, "page.heritage"],
];

const list = (p: ProductCard[]) => p.map((x) => `${x.shortName} (${inr(x.price)})`).join(p.length === 2 ? " and " : ", ");

/** Relaxes a search one step at a time and reports what had to give. */
export async function matchCatalogue(intent: ShoppingIntent): Promise<{ picks: ProductCard[]; relaxed: string | null }> {
  const inStock = async (i: ShoppingIntent) => (await listProducts({ intent: i })).filter((p) => p.stock > 0);
  const steps: [ShoppingIntent, string | null][] = [
    [intent, null],
    [{ ...intent, terms: [] }, null],
    [{ ...intent, terms: [], occasions: [] }, "occasion"],
    [{ ...intent, terms: [], occasions: [], minPrice: undefined, maxPrice: undefined }, "budget"],
    [{ ...intent, terms: [], occasions: [], crafts: [] }, "craft"],
  ];
  for (const [i, relaxed] of steps) {
    if (!hasIntent(i)) continue;
    const picks = await inStock(i);
    if (picks.length) return { picks: relaxed === "budget" ? picks.sort((a, b) => a.price - b.price) : picks, relaxed };
  }
  return { picks: [], relaxed: null };
}

/** Answers without a language model: used when no key is set, when AI is switched off, or if the provider fails. */
export async function ruleReply(text: string, compact: boolean): Promise<{ text: string; products: ProductCard[] }> {
  const intent = parseShoppingQuery(text);
  const topic = TOPICS.find(([re]) => re.test(text));
  if (topic && !intent.maxPrice) {
    const doc = (await brandKnowledge()).find((k) => k.key === topic[1]);
    if (doc) {
      const paragraphs = doc.text.split("\n").filter(Boolean);
      const metal = [[/kundan|polki/i, /^Kundan/], [/silver/i, /^925/], [/diamond/i, /^Diamonds/], [/gold/i, /^22K/]].find(([ask]) => (ask as RegExp).test(text))?.[1] as RegExp | undefined;
      return { text: (metal && paragraphs.find((p) => metal.test(p))) ?? paragraphs.slice(0, compact ? 1 : 2).join("\n\n"), products: [] };
    }
  }
  if (/\b(open|timing|hours|address|location|where are you|phone|contact)\b/i.test(text)) return { text: `We are at ${BRAND.addressMedium} ${BRAND.hours}. Call ${BRAND.phone}.`, products: [] };
  if (!hasIntent(intent)) return { text: "Tell me the occasion, the metal you prefer and a budget, and I will find matching pieces.", products: [] };
  const { picks, relaxed } = await matchCatalogue(intent);
  const vague = !hasIntent({ ...intent, terms: [] });
  if (!picks.length && vague) return { text: "I can help you find jewellery. Tell me the occasion, the metal you prefer and a budget.", products: [] };
  if (!picks.length) return { text: `I could not find a match in stock. Our showroom also takes custom orders: ${BRAND.phone}.`, products: [] };
  const products = picks.slice(0, relaxed === "budget" ? 1 : compact ? 2 : 3);
  const limit = intent.maxPrice ? `under ${inr(intent.maxPrice)}` : "in that price range";
  const lead =
    relaxed === "budget" ? `Nothing in stock fits ${limit}. The closest match is ${list(products)}.`
    : relaxed === "craft" ? `I do not have that exact combination in stock. The nearest is ${list(products)}.`
    : compact ? `${list(products)}${products.length > 1 ? ` — together ${inr(products.reduce((n, p) => n + p.price, 0))}` : ""}.`
    : `Here ${products.length === 1 ? "is a piece" : `are ${products.length} pieces`} that ${products.length === 1 ? "matches" : "match"} your request, in stock at our Bhaironath showroom.`;
  return { text: lead, products };
}

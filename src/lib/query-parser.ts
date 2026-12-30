import { CRAFTS } from "./brand";

export type ShoppingIntent = {
  crafts: string[]; categories: string[]; occasions: string[]; gemstone?: string;
  minPrice?: number; maxPrice?: number; terms: string[];
};

const CRAFT_WORDS: [RegExp, string][] = [
  [/\b(kundan|polki)\b/, CRAFTS[1].slug],
  [/\b(diamonds?|solitaires?|18\s?k|igi)\b/, CRAFTS[2].slug],
  [/\b(silver|925|sterling|chandi)\b/, CRAFTS[3].slug],
  [/\b(22\s?k|916|gold|sona)\b/, CRAFTS[0].slug],
];
const CATEGORY_WORDS: [RegExp, string][] = [
  [/\b(jhumkas?|jhumkis?|earrings?|ear\s?rings?|studs?)\b/, "earrings"],
  [/\b(rings?|angoothi)\b/, "rings"],
  [/\b(pendants?|lockets?)\b/, "pendants"],
  [/\b(haars?|necklaces?|chokers?|bridal sets?|necklace sets?)\b/, "necklaces"],
  [/\b(bangles?|kadas?|kangans?|bracelets?)\b/, "bangles"],
  [/\b(payals?|anklets?|pajeb)\b/, "anklets"],
  [/\b(mangalsutras?)\b/, "mangalsutra"],
];
const OCCASION_WORDS: [RegExp, string][] = [
  [/\b(weddings?|bridal|bride|dulhan|shaadi|engagement|reception)\b/, "wedding"],
  [/\b(festive|festivals?|puja|pooja|diwali|dhanteras|aarti|teej|navratri|karwa)\b/, "festive"],
  [/\b(daily|everyday|office|lightweight|light\s?weight|regular)\b/, "daily"],
  [/\b(gifts?|gifting|birthday|anniversary|rakhi)\b/, "gifting"],
];
const GEMS: [RegExp, string][] = [[/\bpearls?\b/, "Pearl"], [/\bemeralds?\b/, "Emerald"], [/\bzircons?\b/, "Zircon"]];
const STOP = new Set(
  "help hi hello hey thanks thank namaste a an the for of in on to my me i we you is are am and or with under below above over upto up less more than within around about between budget show find suggest recommend want need looking look some any please best good nice ideas idea pieces piece jewellery jewelry jewelery set sets sister mother mom wife friend her him his can could would rs inr rupees wear what which do have something attend attending varanasi banarasi kashi hallmarked bis price priced cost compare this that it".split(" "),
);

function amount(num: string, unit?: string) {
  const n = Number(num.replace(/,/g, ""));
  const u = (unit ?? "").toLowerCase();
  const mult = /^(l|lakhs?|lacs?)$/.test(u) ? 100_000 : /^(k|thousand)$/.test(u) ? 1000 : 1;
  return Math.round(n * mult * 100);
}

/** Turns "22K jhumkas under ₹50,000 for a wedding" into catalogue filters. Deterministic, so it can be tested. */
export function parseShoppingQuery(input: string): ShoppingIntent {
  let q = " " + input.toLowerCase().replace(/[“”"'?!]/g, " ") + " ";
  const out: ShoppingIntent = { crafts: [], categories: [], occasions: [], terms: [] };
  const NUM = String.raw`(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)\s*(lakhs?|lacs?|l|k|thousand)?\b`;
  const take = (re: RegExp, fn: (m: RegExpMatchArray) => void) => {
    const m = q.match(re);
    if (m) { fn(m); q = q.replace(m[0], " "); }
  };
  take(new RegExp(String.raw`\bbetween\s+${NUM}\s*(?:and|to|-|–)\s*${NUM}`), (m) => { out.minPrice = amount(m[1], m[2] ?? m[4]); out.maxPrice = amount(m[3], m[4]); });
  take(new RegExp(String.raw`\b(?:under|below|less than|upto|up to|within|max(?:imum)?|budget(?: of| is)?)\s+${NUM}`), (m) => { out.maxPrice = amount(m[1], m[2]); });
  take(new RegExp(String.raw`\b(?:above|over|more than|from|min(?:imum)?)\s+${NUM}`), (m) => { out.minPrice = amount(m[1], m[2]); });
  take(new RegExp(String.raw`\b(?:around|about|near)\s+${NUM}`), (m) => { const a = amount(m[1], m[2]); out.minPrice = Math.round(a * 0.7); out.maxPrice = Math.round(a * 1.3); });

  const collect = (table: [RegExp, string][], into: string[]) => {
    for (const [re, slug] of table) {
      const all = new RegExp(re.source, "g");
      if (all.test(q)) { if (!into.includes(slug)) into.push(slug); q = q.replace(all, " "); }
    }
  };
  collect(CRAFT_WORDS, out.crafts);
  // "22K Kundan" and "gold diamond pendant" describe the setting, not a second craft.
  if (out.crafts.some((c) => c === CRAFTS[1].slug || c === CRAFTS[2].slug)) out.crafts = out.crafts.filter((c) => c !== CRAFTS[0].slug);
  collect(CATEGORY_WORDS, out.categories);
  collect(OCCASION_WORDS, out.occasions);
  const gem: string[] = [];
  collect(GEMS, gem);
  out.gemstone = gem[0];
  out.terms = (q.match(/[a-z0-9-]{2,}/g) ?? []).filter((w) => !STOP.has(w) && !/^\d+$/.test(w));
  return out;
}
export const hasIntent = (i: ShoppingIntent) =>
  Boolean(i.crafts.length || i.categories.length || i.occasions.length || i.gemstone || i.minPrice || i.maxPrice || i.terms.length);

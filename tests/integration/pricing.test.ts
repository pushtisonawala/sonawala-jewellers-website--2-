import { describe, expect, it } from "vitest";
import { couponDiscount, gstIncluded, priceOf } from "@/lib/pricing";
import { grams, inr } from "@/lib/format";
import { hasIntent, parseShoppingQuery } from "@/lib/query-parser";
import { openDays } from "@/lib/showroom-days";
import { phone } from "@/lib/schemas";

const rates = { gold24k: 7945000, gold22k: 7283000, gold18k: 5959000, silver925: 96000 };
const live = (metal: "GOLD_22K" | "GOLD_18K" | "SILVER_925", making: number, compareAt: number | null = null) => ({ pricingMode: "LIVE_RATE" as const, metal, makingCharge: making * 100, fixedPrice: null, compareAt: compareAt && compareAt * 100 });

describe("pricing", () => {
  it.each([
    ["Jhumka", live("GOLD_22K", 3472), 5400, 42800], ["Ring", live("GOLD_22K", 1508), 2800, 21900], ["Pendant", live("GOLD_18K", 3985), 2100, 16499],
    ["Payal", live("SILVER_925", 1123), 18500, 2899], ["Kada", live("GOLD_22K", 4410), 8800, 68500], ["Haar", live("GOLD_22K", 9449), 18200, 142000],
  ])("%s matches the price in the design", (_n, p, mg, rupees) => expect(priceOf(p, mg, rates).price).toBe(rupees * 100));
  it("follows the live rate and drops a struck-through price that is no longer higher", () => {
    const p = priceOf(live("GOLD_22K", 3472, 46500), 5400, { ...rates, gold22k: 8100000 });
    expect(p.price).toBe((43740 + 3472) * 100);
    expect(p.compareAt).toBeNull();
  });
  it("splits out the 3% GST already inside a total", () => expect(gstIncluded(10300)).toBe(300));
  it("limits coupons and always leaves something to pay", () => {
    const c = { code: "X", type: "PERCENT" as const, value: 100, minSubtotal: 1000, maxDiscount: null, requiresMetal: null };
    expect(couponDiscount(c, 500, []).problem).toMatch(/needs a bag/);
    expect(couponDiscount(c, 5000, []).discount).toBe(4900);
    expect(couponDiscount({ ...c, requiresMetal: "SILVER_925" }, 5000, ["GOLD_22K"]).problem).toMatch(/silver/);
  });
  it("formats rupees and weights the Indian way", () => { expect(inr(14200000)).toBe("₹1,42,000"); expect(grams(5400)).toBe("5.40g"); expect(grams(18500)).toBe("18.5g"); });
});

describe("natural-language search", () => {
  it.each([
    ["Bridal Kundan under ₹1.5L", { crafts: ["kundan-polki"], occasions: ["wedding"], maxPrice: 15000000 }],
    ["925 Silver Gift under ₹3,500", { crafts: ["925-silver"], occasions: ["gifting"], maxPrice: 350000 }],
    ["Daily 18K Diamond Pendant", { crafts: ["diamond-studio"], categories: ["pendants"], occasions: ["daily"] }],
    ["22K gold jhumkas for sister wedding", { crafts: ["22k-gold"], categories: ["earrings"], occasions: ["wedding"], terms: [] }],
    ["22K Kundan earrings", { crafts: ["kundan-polki"], categories: ["earrings"] }],
    ["bangles between 50k and 1 lakh", { categories: ["bangles"], minPrice: 5000000, maxPrice: 10000000 }],
  ])("%s", (q, want) => expect(parseShoppingQuery(q)).toMatchObject(want));
  it("finds no intent in small talk", () => expect(hasIntent(parseShoppingQuery("can you help me please"))).toBe(false));
});

it("never offers a Sunday, and starts from tomorrow in Varanasi", () => {
  // 20:00 UTC on Friday is already Saturday in India, so the first open day is Monday.
  expect(openDays(new Date("2027-01-01T20:00:00Z")).map((d) => d.value)).toEqual(["2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07", "2027-01-08", "2027-01-09"]);
});
it("accepts common ways of writing an Indian mobile number", () => {
  for (const s of ["98765 43210", "+91 98765-43210", "09876543210", "919876543210"]) expect(phone.parse(s)).toBe("+919876543210");
  expect(phone.safeParse("12345").success).toBe(false);
});

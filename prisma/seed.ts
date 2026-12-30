/**
 * Seeds reference data and the catalogue shown in the Stitch designs. Safe to run again:
 * existing records are left as they are, so edits made in the admin survive.
 *
 * Star ratings in the designs are sample figures. They are seeded only outside production
 * and are replaced by the first real approved review.
 */
import { existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import type { Metal, Prisma, TryOnAnchor } from "@prisma/client";
import { CONTENT_BLOCKS } from "../src/lib/content";
import { ROLES } from "../src/lib/permissions";

if (existsSync(".env")) process.loadEnvFile(".env");

const rs = (n: number) => n * 100;
const img = (f: string) => `/images/${f}.webp`;

type Seed = {
  slug: string; sku: string; name: string; shortName: string; description: string; category: string; collections: string[]; metal: Metal; purityLabel: string; badge: string;
  making: number; makingLabel?: string; compareAt?: number; occasions: string[]; certification: string; careNotes: string; rank: number; rating?: [number, number];
  images: [string, string][]; gems?: [string, string?][]; attrs?: [string, string][]; weightMg: number; sizes?: [string, number][]; stock?: number; tryOn?: [string, TryOnAnchor]; draft?: boolean;
};

const KUNDAN_CARE = "Keep completely dry. Wipe with a soft dry cloth and store flat in the velvet box.";
const GOLD_CARE = "Wash in lukewarm water with mild soap, dry with a soft cloth and store separately.";

const PRODUCTS: Seed[] = [
  {
    slug: "kashi-heritage-kundan-jhumka", sku: "SSJ-KUN-048", name: "Kashi Heritage Kundan Jhumka", shortName: "Kashi Kundan Jhumka",
    description: "Handcrafted 22K gold jhumkas with uncut Kundan stones and natural freshwater pearl drops, crafted at our Bhaironath workshop.",
    category: "earrings", collections: ["kundan-polki", "wedding-gifting"], metal: "GOLD_22K", purityLabel: "22K BIS 916", badge: "22K BIS 916", making: 3472, makingLabel: "Kundan Setting & Making Charges", compareAt: 46500,
    occasions: ["wedding", "festive"], certification: "BIS 916 hallmarked", careNotes: KUNDAN_CARE, rank: 10, rating: [4.9, 128], weightMg: 5400, stock: 4,
    images: [["studio_jhumka", "Kashi Heritage Kundan Jhumka"], ["cat_kundan_earrings", "Kashi Heritage Kundan Jhumka on stone"]],
    gems: [["Kundan", "Uncut stones"], ["Pearl", "Natural freshwater drops"]], attrs: [["Craft", "Kundan"], ["Made at", "Bhaironath workshop"]], tryOn: ["/tryon/jhumka.webp", "EARS"],
  },
  {
    slug: "dashashwamedh-filigree-ring", sku: "SSJ-GLD-021", name: "Dashashwamedh Filigree Ring", shortName: "Dashashwamedh Ring",
    description: "A 22K gold ring in fine filigree, named for the Dashashwamedh Ghat.",
    category: "rings", collections: ["22k-gold"], metal: "GOLD_22K", purityLabel: "22K BIS 916", badge: "22K BIS 916", making: 1508, compareAt: 24200, occasions: ["festive", "gifting", "wedding"],
    certification: "BIS 916 hallmarked", careNotes: GOLD_CARE, rank: 20, rating: [4.8, 94], weightMg: 2800, sizes: [["12", 3], ["14", 4], ["16", 2]], images: [["studio_ring", "Dashashwamedh Filigree Gold Ring"], ["cat_gold_rings", "Dashashwamedh Filigree Gold Ring, styled"]], attrs: [["Craft", "Filigree"]],
  },
  {
    slug: "18k-solitaire-dew-pendant", sku: "SSJ-DIA-033", name: "18K Solitaire Dew Pendant", shortName: "Solitaire Dew Pendant",
    description: "A single certified diamond on a fine 18K gold chain, light enough for every day.",
    category: "pendants", collections: ["diamond-studio"], metal: "GOLD_18K", purityLabel: "18K IGI", badge: "18K IGI", making: 3985, makingLabel: "Diamond, Setting & Making Charges", compareAt: 19999, occasions: ["daily", "gifting"],
    certification: "IGI certified diamond", careNotes: "Soak briefly in warm water with mild soap, clean behind the stone with a very soft brush, then rinse and dry.", rank: 30, rating: [4.9, 212], weightMg: 2100, stock: 6,
    images: [["studio_pendant", "18K Solitaire Dew Pendant"], ["cat_diamond_pendant", "18K Solitaire Dew Pendant, styled"]], gems: [["Diamond", "Solitaire, IGI certified"]], tryOn: ["/tryon/pendant.webp", "NECK"],
  },
  {
    slug: "925-silver-zircon-payal", sku: "SSJ-SIL-112", name: "925 Silver Zircon Payal", shortName: "Silver Zircon Payal",
    description: "A pair of 925 sterling silver anklets set with zircon.",
    category: "anklets", collections: ["925-silver", "wedding-gifting"], metal: "SILVER_925", purityLabel: "925 Sterling Silver", badge: "925 Silver", making: 1123, compareAt: 4499, occasions: ["gifting", "daily", "festive"],
    certification: "925 sterling silver", careNotes: "Keep in the pouch and polish with a silver cloth. Avoid water and perfume.", rank: 40, rating: [4.8, 345], weightMg: 18500, stock: 2, images: [["studio_payal", "925 Silver Zircon Payal"], ["cat_silver", "925 Silver Zircon Payal, styled"]], gems: [["Zircon"]],
  },
  {
    slug: "banarasi-meenakari-gold-kada", sku: "SSJ-GLD-057", name: "Banarasi Meenakari Gold Kada", shortName: "Meenakari Gold Kada",
    description: "A 22K gold kada worked in Banarasi Meenakari.",
    category: "bangles", collections: ["22k-gold", "wedding-gifting"], metal: "GOLD_22K", purityLabel: "22K BIS 916", badge: "22K BIS 916", making: 4410, makingLabel: "Meenakari & Making Charges", compareAt: 72000, occasions: ["wedding", "festive"],
    certification: "BIS 916 hallmarked", careNotes: GOLD_CARE, rank: 50, rating: [5, 76], weightMg: 8800, sizes: [["2.4", 1], ["2.6", 1], ["2.8", 1]], images: [["studio_kada", "Banarasi Meenakari Gold Kada"], ["cat_bridal_bangles", "Banarasi Meenakari Gold Kada, styled"]], attrs: [["Craft", "Meenakari"]], tryOn: ["/tryon/kada.webp", "WRIST"],
  },
  {
    slug: "kashi-dulhan-kundan-haar-set", sku: "SSJ-KUN-101", name: "Kashi Dulhan Kundan Haar Set", shortName: "Dulhan Kundan Haar",
    description: "A bridal haar in 22K gold and Kundan with pearl drops, shown with matching jhumkas.",
    category: "necklaces", collections: ["kundan-polki", "wedding-gifting"], metal: "GOLD_22K", purityLabel: "22K BIS 916", badge: "22K Bridal", making: 9449, makingLabel: "Kundan Setting & Making Charges", compareAt: 155000, occasions: ["wedding"],
    certification: "BIS 916 hallmarked", careNotes: KUNDAN_CARE, rank: 60, rating: [5, 42], weightMg: 18200, stock: 2, images: [["studio_haar", "Kashi Dulhan Kundan Haar Set"], ["hero_bridal_kundan", "Kashi Dulhan Kundan Haar Set, styled"]], gems: [["Kundan"], ["Pearl"]], attrs: [["Craft", "Kundan and Polki"]], tryOn: ["/tryon/haar.webp", "NECK"],
  },
  {
    slug: "meenakari-gold-kangan", sku: "SSJ-GLD-064", name: "Banarasi Meenakari Gold Kangan", shortName: "Meenakari Gold Kangan",
    description: "Broad 22K gold kangan in Banarasi Meenakari for the bridal wrist.",
    category: "bangles", collections: ["22k-gold", "wedding-gifting"], metal: "GOLD_22K", purityLabel: "22K BIS 916", badge: "22K BIS 916", making: 4291, makingLabel: "Meenakari & Making Charges", occasions: ["wedding"],
    certification: "BIS 916 hallmarked", careNotes: GOLD_CARE, rank: 70, weightMg: 12400, sizes: [["2.4", 1], ["2.6", 1]], images: [["studio_bangles", "Banarasi Meenakari Gold Kangan"], ["cat_bridal_bangles", "Banarasi Meenakari Gold Kangan, styled"]], attrs: [["Craft", "Meenakari"]],
  },
  {
    // Named in the admin design, which has no photo of it. Stays a draft until one is added.
    slug: "ganga-aarti-gold-mangalsutra", sku: "SSJ-GLD-072", name: "Ganga Aarti Gold Mangalsutra", shortName: "Ganga Aarti Mangalsutra", description: "A 22K gold mangalsutra.",
    category: "mangalsutra", collections: ["22k-gold"], metal: "GOLD_22K", purityLabel: "22K BIS 916", badge: "22K BIS 916", making: 4045, occasions: ["wedding", "daily"], certification: "BIS 916 hallmarked", careNotes: GOLD_CARE, rank: 80, weightMg: 6200, stock: 3, images: [], draft: true,
  },
];

export async function seed(opts: { sampleRatings: boolean }) {
  const { db } = await import("../src/server/db");
  for (const r of ROLES) await db.role.upsert({ where: { key: r.key }, create: r, update: { name: r.name, permissions: r.permissions } });

  if (!(await db.bullionRate.count())) await db.bullionRate.create({ data: { gold24k: rs(79450), gold22k: rs(72830), gold18k: rs(59590), silver925: rs(960), source: "design sample" } });

  const cats = [["rings", "Rings"], ["earrings", "Earrings"], ["pendants", "Pendants"], ["necklaces", "Necklaces"], ["bangles", "Bangles & Kadas"], ["anklets", "Anklets"], ["mangalsutra", "Mangalsutra"]];
  for (const [i, [slug, name]] of cats.entries()) await db.category.upsert({ where: { slug }, create: { slug, name, sortOrder: i }, update: {} });
  const cols: Prisma.CollectionCreateInput[] = [
    { slug: "22k-gold", name: "22K Bridal Gold", shortName: "22K Gold", kind: "CRAFT" }, { slug: "kundan-polki", name: "Kundan & Polki", shortName: "Kundan", kind: "CRAFT" },
    { slug: "diamond-studio", name: "Certified Diamonds", shortName: "Diamond", kind: "CRAFT" }, { slug: "925-silver", name: "925 Sterling Silver", shortName: "925 Silver", kind: "CRAFT" },
    { slug: "wedding-gifting", name: "Wedding & Gifting", shortName: "Wedding & Gifting", kind: "CURATED" },
  ];
  for (const [sortOrder, c] of cols.entries()) await db.collection.upsert({ where: { slug: c.slug }, create: { ...c, sortOrder }, update: {} });

  for (const p of PRODUCTS) {
    if (await db.product.findUnique({ where: { slug: p.slug } })) continue;
    const sizes = p.sizes ?? [["One size", p.stock ?? 0] as [string, number]];
    await db.product.create({
      data: {
        slug: p.slug, sku: p.sku, name: p.name, shortName: p.shortName, description: p.description, status: p.draft ? "DRAFT" : "PUBLISHED", category: { connect: { slug: p.category } },
        collections: { connect: p.collections.map((slug) => ({ slug })) }, metal: p.metal, purityLabel: p.purityLabel, badge: p.badge, makingCharge: rs(p.making), makingLabel: p.makingLabel, compareAt: p.compareAt ? rs(p.compareAt) : null,
        occasions: p.occasions, certification: p.certification, careNotes: p.careNotes, featuredRank: p.rank, tryOnAsset: p.tryOn?.[0], tryOnAnchor: p.tryOn?.[1],
        ...(opts.sampleRatings && p.rating && { ratingAvg: p.rating[0], ratingCount: p.rating[1], ratingIsDemo: true }),
        images: { create: p.images.map(([f, alt], sortOrder) => ({ url: img(f), alt, sortOrder })) }, gemstones: { create: (p.gems ?? []).map(([type, details]) => ({ type, details })) },
        attributes: { create: (p.attrs ?? []).map(([name, value], sortOrder) => ({ name, value, sortOrder })) },
        variants: { create: sizes.map(([label, stock], sortOrder) => ({ sku: sizes.length > 1 ? `${p.sku}-${label.replace(".", "")}` : p.sku, label, weightMg: p.weightMg, stock, sortOrder, lowStock: sizes.length > 1 ? 1 : 2, movements: stock ? { create: { delta: stock, reason: "INITIAL" as const } } : undefined })) },
      },
    });
  }

  await db.coupon.upsert({
    where: { code: "KASHI15" }, update: {},
    create: { code: "KASHI15", description: "₹1,500 festive silver discount", type: "FLAT", value: rs(1500), minSubtotal: rs(10_000), requiresMetal: "SILVER_925", perCustomer: 1 },
  });
  const zones: Prisma.ShippingZoneCreateInput[] = [
    { pinPrefix: "221", name: "Varanasi", minDays: 1, maxDays: 2, message: "Same-day Varanasi pickup at Bhaironath" },
    ...["1", "2", "3", "4", "5", "6", "7", "8"].map((d) => ({ pinPrefix: d, name: `India ${d}`, minDays: 3, maxDays: 5, message: "Insured pan-India delivery in 3–5 days" })),
  ];
  for (const z of zones) await db.shippingZone.upsert({ where: { pinPrefix: z.pinPrefix }, create: z, update: {} });
  for (const b of CONTENT_BLOCKS) await db.contentBlock.upsert({ where: { key: b.key }, create: { key: b.key, fields: b.defaults, aiKnowledge: b.aiKnowledge }, update: {} });
}

export async function ensureAdmin(email: string, password: string) {
  const { db } = await import("../src/server/db");
  const { hashPassword } = await import("../src/server/crypto");
  if (await db.user.findUnique({ where: { email } })) return null;
  const generated = password ? "" : randomBytes(12).toString("base64url");
  if (password && password.length < 12) throw new Error("ADMIN_PASSWORD must be at least 12 characters.");
  await db.user.create({ data: { email, name: "Store Administrator", passwordHash: await hashPassword(password || generated), role: { connect: { key: "admin" } } } });
  return generated || "(the ADMIN_PASSWORD you set)";
}

async function main() {
  const { db } = await import("../src/server/db");
  const production = (process.env.APP_ENV ?? process.env.NODE_ENV) === "production";
  await seed({ sampleRatings: !production });
  const email = (process.env.ADMIN_EMAIL || "admin@example.com").toLowerCase();
  const secret = await ensureAdmin(email, process.env.ADMIN_PASSWORD ?? "");
  console.log("Catalogue and reference data are ready.");
  if (secret) console.log(`Administrator: ${email}\nPassword: ${secret}\nChange it after your first sign-in (My Account → Password).`);
  await db.$disconnect();
}
if (process.argv[1]?.endsWith("seed.ts")) main().catch((e) => { console.error(e); process.exit(1); });

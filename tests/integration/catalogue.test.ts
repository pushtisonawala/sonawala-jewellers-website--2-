import sharp from "sharp";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { hashPassword, verifyPassword } from "@/server/crypto";
import { rateLimit } from "@/server/rate-limit";
import { requestAppointment, setAppointmentStatus } from "@/server/services/appointments";
import { getProduct, listProducts, recommend } from "@/server/services/catalogue";
import { deleteProduct, saveProduct, setProductStatus } from "@/server/services/products";
import { moderateReview, submitReview } from "@/server/services/reviews";
import { deliveryEstimate } from "@/server/services/shipping";
import { readLocalImage, saveImage } from "@/server/services/storage";
import type { ProductInput } from "@/lib/schemas";
import { openDays } from "@/lib/showroom-days";
import { db, makeUser, reset, stock } from "./helpers";

beforeEach(reset);

describe("catalogue", () => {
  it("lists published pieces only, filters and sorts by live price", async () => {
    expect(await listProducts()).toHaveLength(7);
    expect((await listProducts({ craft: "kundan-polki", max: 5000000 })).map((p) => p.sku)).toEqual(["SSJ-KUN-048"]);
    const low = await listProducts({ sort: "low" });
    expect(low[0].sku).toBe("SSJ-SIL-112");
    expect(low.at(-1)!.sku).toBe("SSJ-KUN-101");
    expect(await getProduct("ganga-aarti-gold-mangalsutra")).toBeNull();
  });
  it("pairs the jhumka with a different kind of piece", async () => {
    const [jhumka] = await listProducts();
    expect((await recommend(jhumka))[0].slug).toBe("banarasi-meenakari-gold-kada");
  });
  it("gives the most specific delivery estimate", async () => {
    expect((await deliveryEstimate("221001")).message).toMatch(/Same-day/);
    expect((await deliveryEstimate("400001")).message).toMatch(/3–5 days/);
    expect((await deliveryEstimate("910001")).serviceable).toBe(false);
  });
});

describe("product management", () => {
  const input = async (): Promise<ProductInput> => ({
    name: "Test Nath", shortName: "Nath", slug: "test-nath", sku: "SSJ-T-1", description: "A gold nath for testing.", categoryId: (await db.category.findFirstOrThrow()).id, collectionIds: [], metal: "GOLD_22K", purityLabel: "22K BIS 916", badge: "22K BIS 916",
    pricingMode: "LIVE_RATE", makingCharge: 100000, makingLabel: "Making", fixedPrice: null, compareAt: null, occasions: ["wedding"], careNotes: null, certification: null, featuredRank: 5, gemstones: [], attributes: [], variants: [{ sku: "SSJ-T-1", label: "One size", weightMg: 2000, stock: 3, lowStock: 1 }],
  });
  it("creates a draft, needs a photo to publish, and keeps ordered pieces", async () => {
    const staff = await makeUser("m@test.local", "manager");
    const p = await saveProduct(null, await input(), staff.id);
    expect(p.status).toBe("DRAFT");
    await expect(setProductStatus(p.id, "PUBLISHED", staff.id)).rejects.toMatchObject({ code: "NO_IMAGE" });
    await db.productImage.create({ data: { productId: p.id, url: "/images/placeholder.svg", alt: "x" } });
    await setProductStatus(p.id, "PUBLISHED", staff.id);
    expect((await listProducts())[0].slug).toBe("test-nath");
    await deleteProduct(p.id, staff.id);
    expect(await listProducts()).toHaveLength(7);
  });
  it("applies stock edits as changes, so a sale made meanwhile is kept", async () => {
    const staff = await makeUser("m@test.local", "manager"), base = await input();
    const p = await saveProduct(null, base, staff.id), v = await db.productVariant.findUniqueOrThrow({ where: { sku: "SSJ-T-1" } });
    await db.productVariant.update({ where: { id: v.id }, data: { stock: 2 } });
    await saveProduct(p.id, { ...base, variants: [{ ...base.variants[0], id: v.id, stock: 5, stockWas: 3 }] }, staff.id);
    expect(await stock("SSJ-T-1")).toBe(4);
    await expect(saveProduct(p.id, { ...base, variants: [{ ...base.variants[0], id: v.id, stock: 0, stockWas: 5 }] }, staff.id)).rejects.toMatchObject({ code: "STOCK_CHANGED" });
  });
});

it("takes reviews only from customers who received the piece, and shows them once approved", async () => {
  const buyer = await makeUser("b@test.local"), p = await db.product.findUniqueOrThrow({ where: { sku: "SSJ-KUN-048" } }), rate = await db.bullionRate.findFirstOrThrow();
  await expect(submitReview(p.slug, buyer.id, { rating: 5, body: "Lovely work" })).rejects.toMatchObject({ code: "NOT_PURCHASED" });
  await db.order.create({ data: { number: "T1", accessToken: "t", idempotencyKey: "t", userId: buyer.id, email: buyer.email, customerName: "B", phone: "1", fulfilment: "PICKUP", paymentMethod: "ONLINE", status: "DELIVERED", subtotal: 1, taxIncluded: 0, total: 1, rateId: rate.id, items: { create: { productId: p.id, name: p.name, sku: p.sku, variantLabel: "x", purityLabel: "x", weightMg: 1, imageUrl: "", metalValue: 0, makingCharge: 0, unitPrice: 1, quantity: 1, lineTotal: 1 } } } });
  await db.product.update({ where: { id: p.id }, data: { ratingAvg: 4.9, ratingCount: 128, ratingIsDemo: true } });
  await submitReview(p.slug, buyer.id, { rating: 4, body: "Lovely work" });
  expect((await db.product.findUniqueOrThrow({ where: { id: p.id } })).ratingCount).toBe(128);
  await moderateReview((await db.review.findFirstOrThrow()).id, "APPROVED", (await makeUser("m@test.local", "manager")).id);
  expect(await db.product.findUniqueOrThrow({ where: { id: p.id } })).toMatchObject({ ratingAvg: 4, ratingCount: 1, ratingIsDemo: false });
});

it("books visits within capacity and only on open days", async () => {
  const date = openDays()[0].value, slot = "11:30 AM – 1:00 PM", go = (n: number) => requestAppointment({ name: "Priya", phone: `+91987654321${n}`, date, slot });
  const r = await Promise.allSettled([1, 2, 3, 4, 5].map(go));
  expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(3);
  await expect(requestAppointment({ name: "P", phone: "+919876543219", date: "2020-01-05", slot })).rejects.toMatchObject({ code: "DAY_CLOSED" });
  const a = await db.appointment.findFirstOrThrow();
  await setAppointmentStatus(a.id, "CANCELLED", (await makeUser("m@test.local", "manager")).id);
  await expect(go(6)).resolves.toBeTruthy();
});

describe("security helpers", () => {
  it("hashes passwords with a salt", async () => {
    const [a, b] = await Promise.all([hashPassword("correct horse"), hashPassword("correct horse")]);
    expect(a).not.toBe(b);
    expect(await verifyPassword("correct horse", a)).toBe(true);
    expect(await verifyPassword("wrong horse", a)).toBe(false);
  });
  it("counts simultaneous attempts exactly", async () => {
    const r = await Promise.allSettled(Array.from({ length: 12 }, () => rateLimit("t", 5, 60)));
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(5);
  });
  it("stores real images re-encoded and refuses anything else", async () => {
    const png = await sharp({ create: { width: 20, height: 20, channels: 3, background: "gold" } }).png().toBuffer();
    const url = await saveImage(new File([new Uint8Array(png)], "../../evil.html"));
    expect(url).toMatch(/^\/uploads\/[0-9a-f-]{36}\.webp$/);
    expect((await readLocalImage(url.split("/")[2]))!.subarray(8, 12).toString()).toBe("WEBP");
    await expect(saveImage(new File(["<svg onload=alert(1)>"], "x.png"))).rejects.toMatchObject({ code: "NOT_AN_IMAGE" });
    expect(await readLocalImage("../../.env")).toBeNull();
    vi.stubEnv("IMAGE_STORE", "database");
    const kept = (await saveImage(new File([new Uint8Array(png)], "a.png"))).split("/")[2];
    expect(Buffer.from((await readLocalImage(kept))!).subarray(8, 12).toString()).toBe("WEBP");
    vi.unstubAllEnvs();
    expect(await readLocalImage(kept)).toBeNull();
  });
});

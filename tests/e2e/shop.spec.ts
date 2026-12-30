import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { ensureAdmin } from "../../prisma/seed";

const db = new PrismaClient();
const ADMIN = { email: "e2e-admin@test.local", password: "e2e-admin-password" };
test.beforeAll(async () => {
  await ensureAdmin(ADMIN.email, ADMIN.password);
  await db.rateLimit.deleteMany();
  await db.product.deleteMany({ where: { sku: { startsWith: "SSJ-E2E-" } } });
  await db.productVariant.updateMany({ where: { sku: { in: ["SSJ-KUN-048", "SSJ-SIL-112"] } }, data: { stock: 4 } });
});
test.afterAll(async () => {
  await db.user.deleteMany({ where: { email: { endsWith: "@test.local" } } });
  await db.$disconnect();
});

const buy = (page: Page) => page.getByRole("region", { name: "Buy" });
const signIn = async (page: Page, who = ADMIN) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(who.email);
  await page.getByLabel("Password").fill(who.password);
  await page.getByRole("button", { name: "Sign In" }).click();
  await page.waitForURL(/account|admin/);
};
const details = async (page: Page, email: string) => {
  await page.getByLabel("Full name").fill("Ananya Tiwari");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mobile").fill("98765 43210");
};

test("browse, filter, add, apply a coupon, survive a declined payment, pay, then staff dispatch it", async ({ page, browser }) => {
  const email = `buyer-${randomUUID().slice(0, 8)}@test.local`;
  await page.goto("/");
  await page.getByRole("navigation", { name: "Primary categories" }).getByRole("link", { name: "Kundan & Polki" }).click();
  await expect(page.getByText("2 pieces", { exact: true })).toBeVisible();
  await page.getByRole("heading", { name: "Kashi Kundan Jhumka" }).click();
  await buy(page).getByRole("button", { name: "Add to bag" }).click();
  await expect(page.getByRole("link", { name: "Shopping bag, 1 items" }).first()).toBeVisible();

  await page.goto("/collections?q=silver+gift+under+5000");
  await page.getByRole("button", { name: "Add to bag" }).click();
  await expect(page.getByRole("button", { name: "Added to bag" })).toBeVisible();

  await page.goto("/bag");
  await page.getByLabel("Promo code").fill("kashi15");
  await page.getByRole("button", { name: "Apply" }).click();
  await expect(page.getByText("KASHI15 applied")).toBeVisible();
  await details(page, email);
  await page.getByLabel("Address", { exact: true }).fill("12 Sigra");
  await page.getByLabel("PIN code").fill("221010");
  await page.getByLabel("City").fill("Varanasi");
  await page.getByLabel("State").fill("Uttar Pradesh");
  const payButton = page.getByRole("button", { name: /^Pay ₹/ });
  await payButton.click();
  await page.getByRole("button", { name: "Simulate Declined Payment" }).click();
  await expect(page.getByText("The payment was not completed")).toBeVisible();
  await payButton.click();
  await page.getByRole("button", { name: "Simulate Successful Payment" }).click();
  await expect(page.getByRole("heading", { name: "Order Confirmed" })).toBeVisible();
  const orders = await db.order.findMany({ where: { email } });
  expect(orders).toHaveLength(1);
  const [order] = orders;
  expect(order).toMatchObject({ status: "CONFIRMED", discount: 150000 });

  // The number alone is not enough to open someone's order.
  const stranger = await browser.newPage();
  expect((await stranger.goto(`/order/${order.number}`))!.status()).toBe(404);
  await stranger.close();

  const staff = await browser.newPage();
  await signIn(staff);
  await staff.goto(`/admin/orders/${order.id}`);
  await staff.getByLabel("Courier").fill("Sequel");
  await staff.getByLabel("AWB number").fill("SQ-778");
  await staff.getByRole("button", { name: "Dispatch and Notify Customer" }).click();
  await expect(staff.getByRole("button", { name: "Mark Delivered" })).toBeVisible();
  await staff.close();
  await page.goto("/track");
  await page.getByLabel("Order number").fill(order.number);
  await page.getByLabel("Email or mobile used on the order").fill("9876543210");
  await page.getByRole("button", { name: "Find My Order" }).click();
  await expect(page.getByRole("heading", { name: "On Its Way" })).toBeVisible();
  await expect(page.getByText("SQ-778").first()).toBeVisible();
});

test("register with a full bag, save a piece, order for pickup and cancel", async ({ page }) => {
  const email = `new-${randomUUID().slice(0, 8)}@test.local`;
  await page.goto("/products/925-silver-zircon-payal");
  await buy(page).getByRole("button", { name: "Add to bag" }).click();
  await expect(page.getByRole("link", { name: "Shopping bag, 1 items" }).first()).toBeVisible();
  await page.getByRole("button", { name: "Save to wishlist" }).first().click();
  await page.waitForURL(/login/);
  await page.getByRole("link", { name: "Create an account" }).click();
  await page.getByLabel("Full name").fill("Priya Kapoor");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("a-long-password");
  await page.getByRole("button", { name: "Create Account" }).click();
  await page.waitForURL(/products/);
  await page.getByRole("button", { name: "Save to wishlist" }).first().click();
  await expect(page.getByRole("button", { name: "Remove from wishlist" })).toBeVisible();
  await page.goto("/wishlist");
  await expect(page.getByRole("heading", { name: "Silver Zircon Payal" })).toBeVisible();

  await page.goto("/bag");
  await page.getByRole("radio", { name: /pickup/i }).check();
  await page.getByLabel("Mobile").fill("9876543211");
  await page.getByRole("button", { name: /^Pay ₹/ }).click();
  await page.getByRole("button", { name: "Simulate Successful Payment" }).click();
  await expect(page.getByRole("heading", { name: "Order Confirmed" })).toBeVisible();
  page.on("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Cancel Order" }).click();
  await expect(page.getByRole("heading", { name: "Order Cancelled" })).toBeVisible();
  await expect(page.getByText(/Refund of ₹.* processed/).first()).toBeVisible();
  await page.goto("/account");
  await expect(page.getByText("Cancelled")).toBeVisible();
});

test("the stylist answers from the catalogue and its cards work", async ({ page }) => {
  await page.goto("/stylist");
  await page.getByLabel("Ask the stylist").fill("Bridal Kundan under ₹1.5L");
  await page.getByRole("button", { name: "Ask Stylist" }).click();
  const chat = page.getByRole("region", { name: "Conversation" });
  await expect(page.getByRole("button", { name: "Clear conversation" })).toBeVisible();
  await expect(chat.getByRole("heading", { name: "Dulhan Kundan Haar" }).last()).toBeVisible();
  await page.reload();
  await expect(chat.getByText("Bridal Kundan under ₹1.5L")).toBeVisible();
  await chat.getByRole("button", { name: "Add", exact: true }).last().click();
  await expect(chat.getByRole("button", { name: "Added", exact: true })).toBeVisible();
});

test("try-on finds the face and places the haar", async ({ page }) => {
  await page.goto("/try-on?piece=kashi-dulhan-kundan-haar-set");
  await expect(page.getByText("AI Face Mesh Active").first()).toBeVisible({ timeout: 40_000 });
  await expect(page.getByText(/Neckline Alignment: \d+%/).first()).toBeVisible();
});

test("a rate change reprices the shop, and implausible rates are refused", async ({ page }) => {
  await signIn(page);
  page.on("dialog", (d) => d.accept());
  await page.goto("/admin");
  const before = await db.bullionRate.findFirstOrThrow({ orderBy: { createdAt: "desc" } });
  await page.getByLabel("22K (916)").fill("73,830");
  await page.getByRole("button", { name: "Save Rates" }).click();
  await expect(page.getByText("Saved. Every live-priced piece")).toBeVisible();
  await page.goto("/products/kashi-heritage-kundan-jhumka");
  await expect(buy(page).getByText("₹43,340").first()).toBeVisible();
  await page.goto("/admin");
  await page.getByLabel("22K (916)").fill("7,383");
  await page.getByRole("button", { name: "Save Rates" }).click();
  await expect(page.getByText(/Rates must fall in order/)).toBeVisible();
  const { gold24k, gold22k, gold18k, silver925, source } = before;
  await db.bullionRate.create({ data: { gold24k, gold22k, gold18k, silver925, source } });
});

test("staff create, photograph, publish and delete a piece", async ({ page }) => {
  await signIn(page);
  page.on("dialog", (d) => d.accept());
  const sku = `SSJ-E2E-${Date.now() % 100000}`;
  await page.goto("/admin/products/new");
  await page.getByLabel("Name", { exact: true }).fill(`Test Nath ${sku}`);
  await page.getByLabel("Short name (cards on phones)").fill("Test Nath");
  await page.getByLabel("SKU").first().fill(sku);
  await page.getByLabel("Description").fill("Created by the browser test.");
  await page.getByLabel("Category").selectOption({ label: "Rings" });
  await page.getByLabel("Weight (g)").fill("2");
  await page.getByLabel("Stock", { exact: true }).fill("1");
  await page.getByRole("button", { name: "Save Draft" }).click();
  await page.waitForURL(/products\/c[a-z0-9]+$/);
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Add at least one photo")).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles("public/images/cat_gold_rings.webp");
  await expect(page.getByText("Main", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Publish" }).click();
  await page.getByRole("link", { name: "View", exact: true }).click();
  await page.waitForURL(/\/products\/test-nath/);
  await expect(page.getByRole("heading", { name: `Test Nath ${sku}` })).toBeVisible();
  await page.goBack();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.waitForURL(/admin\/products$/);
  expect(await db.product.count({ where: { sku } })).toBe(0);
});

test.describe("access control", () => {
  test("visitors and customers cannot use admin pages or APIs", async ({ page, request }) => {
    const calls: [string, string, object?][] = [["PUT", "/api/admin/rates", { gold24k: 1, gold22k: 1, gold18k: 1, silver925: 1 }], ["POST", "/api/admin/products", {}], ["PATCH", "/api/admin/orders/x", { action: "cancel" }], ["POST", "/api/admin/orders/x/refund", {}], ["PATCH", "/api/admin/users/x", { role: "admin" }], ["PUT", "/api/admin/settings/ai", {}], ["DELETE", "/api/admin/coupons/x"]];
    for (const [method, url, data] of calls) expect((await request.fetch(url, { method, data })).status(), url).toBe(401);
    const email = `plain-${randomUUID().slice(0, 8)}@test.local`;
    expect((await page.request.post("/api/auth/register", { data: { name: "Plain Customer", email, password: "a-long-password", role: "admin" } })).ok()).toBe(true);
    for (const [method, url, data] of calls) expect((await page.request.fetch(url, { method, data })).status(), url).toBe(403);
    await page.goto("/admin/orders");
    await expect(page).toHaveURL(/\/account$/);
  });
  test("showroom staff are limited to their permissions", async ({ page }) => {
    const email = `staff-${randomUUID().slice(0, 8)}@test.local`;
    await page.request.post("/api/auth/register", { data: { name: "Showroom Person", email, password: "a-long-password" } });
    await db.user.update({ where: { email }, data: { role: { connect: { key: "showroom" } } } });
    await page.goto("/admin");
    await expect(page.getByRole("link", { name: "Promotions" })).toHaveCount(0);
    expect((await page.request.put("/api/admin/rates", { data: { gold24k: 1, gold22k: 1, gold18k: 1, silver925: 1 } })).status()).toBe(403);
    await page.goto("/admin/customers");
    await expect(page.getByRole("combobox", { name: "Role" })).toHaveCount(0);
  });
  test("other sites cannot post, webhooks need a signature, scheduled jobs need the secret", async ({ request }) => {
    expect((await request.post("/api/cart/items", { data: { variantId: "x" }, headers: { origin: "https://evil.example" } })).status()).toBe(403);
    expect((await request.post("/api/webhooks/razorpay", { data: "{}", headers: { "x-razorpay-signature": "bad" } })).status()).toBe(401);
    expect((await request.get("/api/cron/daily")).status()).toBe(401);
  });
  test("sign-in is limited after repeated failures", async ({ request }) => {
    const email = `brute-${randomUUID().slice(0, 8)}@test.local`;
    const codes: number[] = [];
    for (let i = 0; i < 12; i++) codes.push((await request.post("/api/auth/login", { data: { email, password: "nope" } })).status());
    expect(codes.slice(0, 10).every((c) => c === 401)).toBe(true);
    expect(codes.at(-1)).toBe(429);
  });
});

test("no page scrolls sideways or logs an error at phone, tablet or desktop width", async ({ page }) => {
  test.setTimeout(180_000);
  const problems: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") problems.push(`${page.url()}: ${m.text()}`); });
  page.on("pageerror", (e) => problems.push(`${page.url()}: ${e.message}`));
  await signIn(page);
  for (const width of [360, 390, 768, 1024, 1280, 1600]) {
    await page.setViewportSize({ width, height: 900 });
    for (const url of ["/", "/collections", "/products/banarasi-meenakari-gold-kada", "/bag", "/stylist", "/try-on", "/showroom", "/account", "/info/heritage", "/admin", "/admin/products", "/admin/orders", "/admin/promotions"]) {
      await page.goto(url);
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (extra > 0) problems.push(`${url} at ${width}px is ${extra}px too wide`);
    }
  }
  expect(problems).toEqual([]);
});

test("on a phone nothing overflows, and the menu, filters and buy bar work", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  for (const path of ["/", "/collections", "/products/dashashwamedh-filigree-ring", "/bag", "/showroom", "/stylist", "/try-on", "/login", "/info/heritage"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), path).toBeLessThanOrEqual(0);
  }
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Rings", exact: true }).click();
  await page.waitForURL(/category=rings/);
  await expect(page.getByRole("heading", { level: 1, name: "Rings" })).toBeVisible();
  await page.getByRole("button", { name: /^Filter/ }).click();
  const sheet = page.getByRole("dialog", { name: "Filter" });
  await sheet.getByRole("button", { name: "Clear" }).click();
  await sheet.getByRole("button", { name: "Show 7 pieces" }).click();
  await expect(sheet).toBeHidden();
  await page.getByRole("button", { name: "Sort", exact: true }).click();
  await page.getByRole("dialog", { name: "Sort" }).getByRole("button", { name: "Price, low to high" }).click();
  await page.waitForURL(/sort=low/);
  await expect(page.getByRole("heading", { level: 3 }).first()).toHaveText("Silver Zircon Payal");
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByRole("dialog", { name: "Search" }).getByLabel("Search jewellery").fill("silver");
  await page.keyboard.press("Enter");
  await page.waitForURL(/q=silver/);
  await page.goto("/products/dashashwamedh-filigree-ring");
  await buy(page).getByRole("button", { name: "Add to bag" }).click();
  await expect(page.getByRole("link", { name: "Shopping bag, 1 items" })).toBeVisible();
  await page.goto("/");
  await page.getByRole("button", { name: "Enter PIN code" }).last().click();
  const pin = page.getByRole("dialog", { name: "Delivery PIN code" });
  await pin.getByLabel("PIN code").fill("221001");
  await pin.getByRole("button", { name: "Check delivery" }).click();
  await expect(pin.getByRole("status")).toBeVisible();
  await pin.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("button", { name: "Deliver to 221001" })).toBeVisible();
  await page.getByRole("button", { name: "Slide 2" }).click();
  await expect(page.getByRole("button", { name: "Slide 2" })).toHaveAttribute("aria-current", "true");
  await expect(page.getByRole("img", { name: "Carved gold bangles" })).toBeInViewport();
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await context.close();
});

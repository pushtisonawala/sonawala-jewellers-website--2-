import { randomUUID } from "node:crypto";
import { seed } from "../../prisma/seed";
import { db } from "@/server/db";
import type { SessionUser } from "@/server/auth";
import { addItem, findCart, quoteCart } from "@/server/services/cart";
import type { CheckoutInput } from "@/lib/schemas";

export { db };
export const JHUMKA = "SSJ-KUN-048", PAYAL = "SSJ-SIL-112", HAAR = "SSJ-KUN-101", PENDANT = "SSJ-DIA-033";

export async function reset() {
  const tables = await db.$queryRaw<{ tablename: string }[]>`SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  await db.$executeRawUnsafe(`TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(", ")} CASCADE`);
  await seed({ sampleRatings: false });
}
export const variant = (sku: string) => db.productVariant.findUniqueOrThrow({ where: { sku } });
export const stock = async (sku: string) => (await variant(sku)).stock;
export const guest = () => ({ token: randomUUID() });
export async function bagOf(...skus: string[]) {
  const owner = guest();
  for (const s of skus) await addItem(owner, (await variant(s)).id);
  return owner;
}
export const quote = async (o: { token?: string; userId?: string }) => quoteCart(await findCart(o));
export async function checkoutInput(owner: { token?: string; userId?: string }, over: Partial<CheckoutInput> = {}): Promise<CheckoutInput> {
  return {
    idempotencyKey: randomUUID(), name: "Ananya Tiwari", email: "ananya@test.local", phone: "+919876543210", fulfilment: "DELIVERY", paymentMethod: "ONLINE",
    address: { line1: "12 Sigra", city: "Varanasi", state: "Uttar Pradesh", pincode: "221010" }, saveAddress: false, expectedTotal: (await quote(owner)).total, ...over,
  };
}
export async function makeUser(email: string, role = "customer"): Promise<SessionUser> {
  const u = await db.user.create({ data: { email, name: "Test Person", passwordHash: "x", role: { connect: { key: role } } }, include: { role: true } });
  return { id: u.id, email, name: u.name, phone: null, role, roleName: u.role.name, permissions: u.role.permissions };
}

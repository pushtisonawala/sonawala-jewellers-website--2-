import { existsSync } from "node:fs";
if (existsSync(".env")) process.loadEnvFile(".env");

const [email = process.env.ADMIN_EMAIL, password = process.env.ADMIN_PASSWORD ?? ""] = process.argv.slice(2);
if (!email) throw new Error("Usage: npm run admin:create -- you@example.com [password]");
const { ensureAdmin } = await import("../prisma/seed");
const { db } = await import("../src/server/db");
const secret = await ensureAdmin(email.toLowerCase(), password);
console.log(secret ? `Created ${email}. Password: ${secret}` : `${email} already has an account. Change its role in Admin → Customers.`);
await db.$disconnect();
export {};

// Runs before the live site starts: applies migrations, and fills an empty database once.
// It never seeds again, so pieces you delete in the admin stay deleted.
import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

const run = (...args) => { if (spawnSync("npx", args, { stdio: "inherit" }).status !== 0) process.exit(1); };
const db = new PrismaClient();
// Checked directly first: the migration tool is slow to load, which matters when a small free server wakes.
const wanted = readdirSync("prisma/migrations").filter((d) => /^\d+_/.test(d));
const applied = await db.$queryRaw`SELECT migration_name FROM "_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL`.catch(() => []);
const have = new Set(applied.map((m) => m.migration_name));
if (wanted.some((m) => !have.has(m))) run("prisma", "migrate", "deploy");
const empty = (await db.role.count()) === 0;
await db.$disconnect();
if (empty) {
  if ((process.env.ADMIN_PASSWORD ?? "").length < 12) {
    console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD (12 characters or more) before the first start.");
    process.exit(1);
  }
  run("tsx", "prisma/seed.ts");
}

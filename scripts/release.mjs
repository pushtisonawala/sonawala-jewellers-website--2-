// Runs before the live site starts: applies migrations, and fills an empty database once.
// It never seeds again, so pieces you delete in the admin stay deleted.
import { spawnSync } from "node:child_process";
import { PrismaClient } from "@prisma/client";

const run = (...args) => { if (spawnSync("npx", args, { stdio: "inherit" }).status !== 0) process.exit(1); };
run("prisma", "migrate", "deploy");
const db = new PrismaClient();
const empty = (await db.role.count()) === 0;
await db.$disconnect();
if (empty) {
  if ((process.env.ADMIN_PASSWORD ?? "").length < 12) {
    console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD (12 characters or more) before the first start.");
    process.exit(1);
  }
  run("tsx", "prisma/seed.ts");
}

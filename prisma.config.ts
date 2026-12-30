import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// Prisma does not read .env by itself once this file exists.
if (existsSync(".env")) process.loadEnvFile(".env");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
});

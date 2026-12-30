import { existsSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "vitest/config";

if (existsSync(".env")) process.loadEnvFile(".env");
const base = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL?.replace(/\/([^/?]+)(\?|$)/, "/$1_test$2");

export default defineConfig({
  resolve: { alias: { "@": path.resolve("src") } },
  test: {
    include: ["tests/**/*.test.ts"],
    globalSetup: "tests/setup.ts",
    fileParallelism: false,
    testTimeout: 20_000,
    env: {
      DATABASE_URL: base ?? "", APP_ENV: "test", APP_URL: "http://localhost:3000", RAZORPAY_KEY_ID: "", RAZORPAY_KEY_SECRET: "", RAZORPAY_WEBHOOK_SECRET: "whsec_test",
      ANTHROPIC_API_KEY: "", BULLION_FEED: "off", SMTP_HOST: "", SHIPROCKET_EMAIL: "", STORE_EMAIL: "store@test.local",
    },
  },
});

import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

if (existsSync(".env")) process.loadEnvFile(".env");

/** Runs against a built app on its own port, using your development database. */
export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  timeout: 60_000,
  use: { baseURL: "http://localhost:3100", trace: "retain-on-failure", launchOptions: { executablePath: process.env.CHROME_PATH, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }],
  webServer: { command: "npx next start -p 3100", url: "http://localhost:3100/api/health", reuseExistingServer: true, env: { APP_ENV: "development", APP_URL: "http://localhost:3100", BULLION_FEED: "off", RAZORPAY_KEY_ID: "", RAZORPAY_KEY_SECRET: "" } },
});

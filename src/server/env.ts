import { z } from "zod";

const text = z.string().trim().default("");
const schema = z.object({
  DATABASE_URL: z.string().min(1),
  // Render sets RENDER_EXTERNAL_URL itself; APP_URL overrides it once you have your own domain.
  APP_URL: z.string().url().default(process.env.RENDER_EXTERNAL_URL || "http://localhost:3000"),
  APP_ENV: z.enum(["development", "test", "production"]).optional(),
  CRON_SECRET: text,
  CLIENT_IP_HEADER: text,
  IN_PROCESS_JOBS: text,
  TRUSTED_PROXY_HOPS: z.coerce.number().int().min(0).default(0),
  RAZORPAY_KEY_ID: text,
  RAZORPAY_KEY_SECRET: text,
  RAZORPAY_WEBHOOK_SECRET: text,
  ANTHROPIC_API_KEY: text,
  AI_MODEL: z.string().default("claude-sonnet-5-6"),
  GOLDAPI_KEY: text,
  BULLION_PREMIUM_PERCENT: z.coerce.number().min(-20).max(50).default(0),
  SMTP_HOST: text,
  SMTP_PORT: z.coerce.number().default(587),
  SMTP_USER: text,
  SMTP_PASSWORD: text,
  EMAIL_FROM: z.string().default("Shri Sonawala Jewellers <orders@example.com>"),
  STORE_EMAIL: text,
  ADMIN_EMAIL: z.string().default("admin@example.com"),
  SHIPROCKET_EMAIL: text,
  SHIPROCKET_PASSWORD: text,
  SHIPROCKET_PICKUP_LOCATION: z.string().default("Primary"),
  IMAGE_STORE: z.enum(["disk", "database"]).default("disk"),
  S3_BUCKET: text,
  S3_REGION: z.string().default("ap-south-1"),
  S3_ENDPOINT: text,
  S3_ACCESS_KEY_ID: text,
  S3_SECRET_ACCESS_KEY: text,
  S3_PUBLIC_URL: text,
  GA_MEASUREMENT_ID: text,
});

/** Read on every access so tests can change values; parsing is cheap. */
export function env() {
  const parsed = schema.parse(process.env);
  const appEnv = parsed.APP_ENV ?? (process.env.NODE_ENV === "production" ? "production" : "development");
  return { ...parsed, APP_ENV: appEnv, isProduction: appEnv === "production" };
}

export const has = {
  razorpay: () => Boolean(env().RAZORPAY_KEY_ID && env().RAZORPAY_KEY_SECRET),
  anthropic: () => Boolean(env().ANTHROPIC_API_KEY),
  goldapi: () => Boolean(env().GOLDAPI_KEY),
  smtp: () => Boolean(env().SMTP_HOST),
  shiprocket: () => Boolean(env().SHIPROCKET_EMAIL && env().SHIPROCKET_PASSWORD),
  s3: () => Boolean(env().S3_BUCKET && env().S3_ACCESS_KEY_ID && env().S3_PUBLIC_URL),
};

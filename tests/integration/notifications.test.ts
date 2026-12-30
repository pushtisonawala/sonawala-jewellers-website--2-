import { beforeEach, expect, it, vi } from "vitest";
import { deliverQueued, queueEmail } from "@/server/services/notifications";
import { db, reset } from "./helpers";

const sendMail = vi.hoisted(() => vi.fn());
vi.mock("nodemailer", () => ({ default: { createTransport: () => ({ sendMail }) } }));
beforeEach(async () => { await reset(); sendMail.mockReset(); });

it("keeps production emails waiting until a provider is connected, then sends each once", async () => {
  vi.stubEnv("APP_ENV", "production");
  await queueEmail("a@test.local", "Hello", "Body");
  for (let i = 0; i < 7; i++) await deliverQueued();
  expect(await db.notification.findFirstOrThrow()).toMatchObject({ status: "QUEUED", attempts: 0 });
  vi.stubEnv("SMTP_HOST", "smtp.test.local");
  await Promise.all([deliverQueued(), deliverQueued()]);
  expect(sendMail).toHaveBeenCalledTimes(1);
  expect((await db.notification.findFirstOrThrow()).status).toBe("SENT");
  vi.unstubAllEnvs();
});
it("retries a failing email five times, then records why", async () => {
  vi.stubEnv("SMTP_HOST", "smtp.test.local");
  sendMail.mockRejectedValue(new Error("domain is not verified"));
  await queueEmail("a@test.local", "Hello", "Body");
  for (let i = 0; i < 7; i++) await deliverQueued();
  expect(sendMail).toHaveBeenCalledTimes(5);
  expect(await db.notification.findFirstOrThrow()).toMatchObject({ status: "FAILED", error: "domain is not verified" });
  vi.unstubAllEnvs();
});

import nodemailer from "nodemailer";
import { db, type Tx } from "../db";
import { env, has } from "../env";
import { log } from "../log";

/** Queues an email with the change that caused it; `deliverQueued` sends it afterwards. */
export const queueEmail = (recipient: string, subject: string, body: string, tx: Tx = db) =>
  tx.notification.create({ data: { recipient, subject, body } });
export const queueStoreEmail = (subject: string, body: string, tx: Tx = db) => {
  const to = env().STORE_EMAIL || env().ADMIN_EMAIL;
  return queueEmail(to, subject, body, tx);
};

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const html = (body: string) =>
  `<div style="background:#F7FAFA;padding:24px;font-family:Lato,Arial,sans-serif;color:#181C1D"><div style="max-width:560px;margin:auto;background:#fff;border:1px solid #BFC8CA;border-radius:16px;padding:24px"><p style="font:600 24px 'Cormorant Garamond',Georgia,serif;margin:0 0 16px;color:#004149">Shri Sonawala Jewellers</p>${escape(body)
    .split("\n\n")
    .map((p) => `<p style="font-size:15px;line-height:22px">${p.replace(/\n/g, "<br>").replace(/(https?:\/\/\S+)/g, '<a href="$1" style="color:#004149">$1</a>')}</p>`)
    .join("")}</div></div>`;

const MAX_ATTEMPTS = 5;

export async function deliverQueued(limit = 20) {
  const e = env();
  // With no provider in production, messages wait untouched and go out once one is connected.
  if (!has.smtp() && e.isProduction) return 0;
  // Claims rows first so two workers never send the same email.
  const rows = await db.$queryRaw<{ id: string; recipient: string; subject: string; body: string; attempts: number }[]>`
    UPDATE "Notification" SET attempts = attempts + 1 WHERE id IN (
      SELECT id FROM "Notification" WHERE status = 'QUEUED' AND attempts < ${MAX_ATTEMPTS} ORDER BY "createdAt" LIMIT ${limit} FOR UPDATE SKIP LOCKED
    ) RETURNING id, recipient, subject, body, attempts`;
  if (!rows.length) return 0;
  if (!has.smtp()) {
    await db.notification.updateMany({ where: { id: { in: rows.map((r) => r.id) } }, data: { status: "LOGGED" } });
    for (const r of rows) log.info("notification.logged_not_sent", { id: r.id, subject: r.subject });
    return 0;
  }
  const smtp = nodemailer.createTransport({
    host: e.SMTP_HOST, port: e.SMTP_PORT, secure: e.SMTP_PORT === 465 || e.SMTP_PORT === 2465, requireTLS: true, auth: e.SMTP_USER ? { user: e.SMTP_USER, pass: e.SMTP_PASSWORD } : undefined,
    connectionTimeout: 10_000, socketTimeout: 15_000,
  });
  let sent = 0;
  for (const r of rows) {
    try {
      await smtp.sendMail({ from: e.EMAIL_FROM, to: r.recipient, subject: r.subject, text: r.body, html: html(r.body) });
      await db.notification.update({ where: { id: r.id }, data: { status: "SENT", sentAt: new Date(), error: null } });
      sent++;
    } catch (err) {
      log.warn("notification.failed", { id: r.id, error: err });
      await db.notification.update({ where: { id: r.id }, data: { error: String((err as Error).message).slice(0, 300), status: r.attempts >= MAX_ATTEMPTS ? "FAILED" : "QUEUED" } });
    }
  }
  return sent;
}
/** Sending must never undo or delay the action that caused it. */
export const deliverSoon = () => deliverQueued().catch((error) => log.error("notification.run_failed", { error }));

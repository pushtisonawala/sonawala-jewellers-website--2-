import { NextResponse } from "next/server";
import { log } from "@/server/log";
import { handleWebhook } from "@/server/services/orders";
import { verifyWebhook } from "@/server/services/payments/razorpay";

export async function POST(req: Request) {
  // The signature covers the exact bytes received, so the body is read as text first.
  const raw = await req.text();
  if (!verifyWebhook(raw, req.headers.get("x-razorpay-signature") ?? "")) return NextResponse.json({ ok: false }, { status: 401 });
  const eventId = req.headers.get("x-razorpay-event-id");
  if (!eventId) return NextResponse.json({ ok: false }, { status: 400 });
  try {
    return NextResponse.json({ ok: true, result: await handleWebhook(eventId, JSON.parse(raw)) });
  } catch (error) {
    log.error("webhook.failed", { eventId, error });
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

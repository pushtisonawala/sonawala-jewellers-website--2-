import { NextResponse } from "next/server";
import { safeEqual } from "@/server/crypto";
import { env } from "@/server/env";
import { errorResponse } from "@/server/http";
import { JOBS } from "@/server/services/jobs";

export async function GET(req: Request, { params }: { params: Promise<{ job: string }> }) {
  const secret = env().CRON_SECRET;
  if (!secret || !safeEqual(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) return NextResponse.json({ ok: false }, { status: 401 });
  const { job } = await params;
  if (!Object.hasOwn(JOBS, job)) return NextResponse.json({ ok: false }, { status: 404 });
  try {
    return NextResponse.json({ ok: true, data: await JOBS[job]() });
  } catch (e) {
    return errorResponse(e);
  }
}

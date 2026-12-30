import "server-only";
import { NextResponse } from "next/server";
import { ZodError, type ZodTypeAny, type infer as Infer } from "zod";
import { Prisma } from "@prisma/client";
import { getUser, requirePermission, requireUser, type SessionUser } from "./auth";
import { env } from "./env";
import { AppError, forbidden } from "./errors";
import { log } from "./log";
import { rateLimit } from "./rate-limit";
import type { Permission } from "@/lib/permissions";

export function clientIp(req: Request) {
  // A header the host sets itself and callers cannot forge, such as cf-connecting-ip on Render.
  const header = env().CLIENT_IP_HEADER;
  if (header) return req.headers.get(header) ?? "unknown";
  const hops = env().TRUSTED_PROXY_HOPS;
  if (!hops) return "direct";
  const chain = (req.headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  // Only entries added by our own proxies can be trusted, and those are at the end.
  return chain[chain.length - hops] ?? "unknown";
}

function checkOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) {
    if (req.headers.get("sec-fetch-site") === "cross-site") throw forbidden();
    return;
  }
  const host = URL.canParse(origin) ? new URL(origin).host : "";
  if (host !== req.headers.get("host") && host !== new URL(env().APP_URL).host) throw forbidden();
}

export function errorResponse(e: unknown) {
  if (e instanceof AppError)
    return NextResponse.json({ ok: false, error: { code: e.code, message: e.message, details: e.details } }, { status: e.status });
  if (e instanceof ZodError) {
    const fields = Object.fromEntries(e.issues.map((i) => [i.path.join("."), i.message]));
    return NextResponse.json({ ok: false, error: { code: "INVALID_INPUT", message: e.issues[0]?.message ?? "Please check the form.", details: fields } }, { status: 422 });
  }
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    if (e.code === "P2002") return NextResponse.json({ ok: false, error: { code: "CONFLICT", message: "That value is already in use." } }, { status: 409 });
    if (e.code === "P2025") return NextResponse.json({ ok: false, error: { code: "NOT_FOUND", message: "That record no longer exists." } }, { status: 404 });
    if (e.code === "P2003") return NextResponse.json({ ok: false, error: { code: "IN_USE", message: "This is still in use elsewhere, so it cannot be changed." } }, { status: 409 });
  }
  log.error("api.unhandled", { error: e });
  return NextResponse.json({ ok: false, error: { code: "INTERNAL", message: "Something went wrong on our side. Please try again." } }, { status: 500 });
}

type Options<B extends ZodTypeAny> = {
  body?: B;
  auth?: boolean;
  permission?: Permission;
  /** [requests, seconds] per client address and path. */
  limit?: [number, number];
};
type Ctx<B extends ZodTypeAny, U> = { req: Request; params: Record<string, string>; body: Infer<B>; user: U; query: URLSearchParams };

/** Wraps every JSON endpoint: origin check, limits, authorisation, validation and one response shape. */
export function route<B extends ZodTypeAny, O extends Options<B>>(
  options: O & { body?: B },
  handler: (ctx: Ctx<B, O extends { auth: true } | { permission: Permission } ? SessionUser : SessionUser | null>) => Promise<unknown>,
) {
  return async (req: Request, context: { params: Promise<Record<string, string>> }) => {
    try {
      const url = new URL(req.url);
      if (req.method !== "GET") checkOrigin(req);
      if (options.limit) await rateLimit(`${url.pathname}:${clientIp(req)}`, ...options.limit);
      const user = options.permission ? await requirePermission(options.permission) : options.auth ? await requireUser() : await getUser();
      let body: unknown = undefined;
      if (options.body) {
        const json = await req.json().catch(() => {
          throw new AppError("INVALID_JSON", "The request could not be read.");
        });
        body = options.body.parse(json);
      }
      const data = await handler({ req, params: await context.params, body: body as never, user: user as never, query: url.searchParams });
      return NextResponse.json({ ok: true, data: data ?? null }, { headers: { "Cache-Control": "no-store" } });
    } catch (e) {
      return errorResponse(e);
    }
  };
}

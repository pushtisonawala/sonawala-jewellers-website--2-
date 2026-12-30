import { NextResponse, type NextRequest } from "next/server";

/** Adds a per-request nonce Content-Security-Policy. */
export function proxy(req: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const dev = process.env.NODE_ENV !== "production";
  // The face-mesh runtime used by the try-on studio compiles code at load time.
  const evalAllowed = dev || req.nextUrl.pathname.startsWith("/try-on");
  const imageHost = process.env.S3_PUBLIC_URL ? new URL(process.env.S3_PUBLIC_URL).origin : "";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' 'wasm-unsafe-eval' ${evalAllowed ? "'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' blob: data: ${imageHost} https://*.razorpay.com https://www.google-analytics.com`,
    "font-src 'self' data:",
    `connect-src 'self' blob: data: https://*.razorpay.com https://*.google-analytics.com https://www.googletagmanager.com ${dev ? "ws:" : ""}`,
    "frame-src https://*.razorpay.com",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://*.razorpay.com",
    "frame-ancestors 'none'",
  ].join("; ");
  const headers = new Headers(req.headers);
  headers.set("x-nonce", nonce);
  headers.set("content-security-policy", csp);
  const res = NextResponse.next({ request: { headers } });
  res.headers.set("content-security-policy", csp);
  return res;
}

export const config = {
  matcher: [{ source: "/((?!api|_next/static|_next/image|images|tryon|uploads|vendor|icon.svg).*)" }],
};

import type { NextConfig } from "next";

const s3Host = process.env.S3_PUBLIC_URL ? new URL(process.env.S3_PUBLIC_URL) : null;

const config: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["sharp", "nodemailer"],
  images: {
    // Resizing is too slow on a very small server; the stored photos are already compressed WebP.
    unoptimized: process.env.IMAGES_UNOPTIMIZED === "true",
    localPatterns: [{ pathname: "/images/**" }, { pathname: "/uploads/**" }],
    remotePatterns: s3Host ? [{ protocol: "https", hostname: s3Host.hostname }] : [],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
    ];
  },
};
export default config;

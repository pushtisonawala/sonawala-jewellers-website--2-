import type { MetadataRoute } from "next";
import { env } from "@/server/env";

export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: ["/admin", "/api", "/bag", "/account", "/order", "/reset-password"] }, sitemap: `${env().APP_URL}/sitemap.xml` };
}

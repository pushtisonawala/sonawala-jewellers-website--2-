import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/lato/400.css";
import "@fontsource/lato/700.css";
import "@fontsource/spline-sans-mono/500.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import Script from "next/script";
import { ShopProvider } from "@/components/shop-provider";
import { cartOwner, getUser } from "@/server/auth";
import { db } from "@/server/db";
import { env } from "@/server/env";
import { cartCount } from "@/server/services/cart";
import { BRAND } from "@/lib/brand";

export const dynamic = "force-dynamic";
export const viewport: Viewport = { themeColor: "#004149" };
export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(env().APP_URL),
    title: { default: `${BRAND.name} — Bhaironath, Varanasi | Gold, Diamond, Silver & Kundan`, template: `%s | ${BRAND.name}` },
    description: `Hallmarked 22K gold, Kundan bridal sets, certified diamonds and 925 silver from Bhaironath, Varanasi. Established ${BRAND.founded}.`,
    openGraph: { siteName: BRAND.name, images: ["/images/hero_bridal_kundan.webp"], locale: "en_IN", type: "website" },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  const [count, saved] = await Promise.all([cartCount(await cartOwner()), user ? db.wishlistItem.findMany({ where: { userId: user.id }, select: { productId: true } }) : []]);
  const ga = env().GA_MEASUREMENT_ID;
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <html lang="en-IN">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-white">Skip to content</a>
        <ShopProvider count={count} saved={saved.map((s) => s.productId)} signedIn={Boolean(user)}>{children}</ShopProvider>
        {/^G-[A-Z0-9]+$/.test(ga) && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} nonce={nonce} strategy="afterInteractive" />
            <Script id="ga" nonce={nonce} strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());gtag('config','${ga}')`}</Script>
          </>
        )}
      </body>
    </html>
  );
}

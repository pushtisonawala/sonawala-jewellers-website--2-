import type { ReactNode } from "react";
import { Footer } from "./footer";
import { ContextHeader, HomeLink, SiteHeader } from "./header";
import { RateBar } from "./rate-bar";
import { BagButton } from "./shop-buttons";
import { BRAND } from "@/lib/brand";

/** Frame for pages without a design of their own; reuses the designed bars and headers. */
export function PageShell({ children, title, eyebrow, back, site = false }: { children: ReactNode; title?: string; eyebrow?: string; back?: { href: string; label: string }; site?: boolean }) {
  return (
    <div className="flex min-h-screen flex-col">
      <RateBar />
      {site ? <SiteHeader /> : <ContextHeader back={back?.label ?? "Back to Storefront"} backShort={back ? "Back" : "Home"} href={back?.href ?? "/"} title={<HomeLink>{BRAND.name}</HomeLink>} titleShort={<HomeLink>{BRAND.short}</HomeLink>} right={<BagButton />} rightShort={<BagButton compact />} />}
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 py-4 lg:px-6 lg:py-8">
        {title && <div className="mb-4 lg:mb-6">{eyebrow && <span className="text-label-sm text-muted">{eyebrow}</span>}<h1 className="font-serif text-headline-md lg:text-headline-lg">{title}</h1></div>}
        {children}
      </main>
      <Footer />
    </div>
  );
}

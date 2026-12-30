import Link from "next/link";
import type { ReactNode } from "react";
import { Footer } from "./footer";
import { SiteHeader } from "./header";
import { Icon } from "./icon";
import { OfferBar } from "./rate-bar";

/** Frame for the supporting pages. */
export function PageShell({ children, title, back }: { children: ReactNode; title?: string; back?: { href: string; label: string } }) {
  return (
    <div className="flex min-h-screen flex-col">
      <OfferBar />
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-7xl flex-1 px-4 pb-14 pt-6 lg:px-6 lg:pb-20 lg:pt-10">
        {back && <Link href={back.href} className="mb-4 inline-flex items-center gap-2 text-label-md text-primary hover:underline"><Icon name="arrow_back" size={18} /> {back.label}</Link>}
        {title && <h1 className="mb-6 font-display text-headline-lg lg:mb-8">{title}</h1>}
        {children}
      </main>
      <Footer />
    </div>
  );
}

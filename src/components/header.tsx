import Link from "next/link";
import type { ReactNode } from "react";
import { CategoryNav } from "./category-nav";
import { Icon } from "./icon";
import { SearchBar } from "./search-bar";
import { BagButton } from "./shop-buttons";
import { btn, cx } from "./ui";
import { BRAND } from "@/lib/brand";

const iconLink = "inline-flex items-center justify-center rounded-full border border-line bg-bright text-ink transition-colors hover:border-primary hover:text-primary";

/** Full header used on the home and collection screens. */
export function SiteHeader({ aiOnMobile = false }: { aiOnMobile?: boolean }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bright">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:px-6">
        <div className="flex items-center justify-between gap-2">
          <Link href="/" className="flex shrink-0 items-center gap-2">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary text-accent lg:h-10 lg:w-10"><Icon name="diamond" size={17} /></span>
            <span className="flex flex-col">
              <span className="font-serif text-headline-md leading-none">{BRAND.short}</span>
              <span className="text-label-sm text-muted"><span className="lg:hidden">Bhaironath • Est. {BRAND.founded}</span><span className="hidden lg:inline">Jewellers • Est. {BRAND.founded} Varanasi</span></span>
            </span>
          </Link>
          <div className="flex items-center gap-2 lg:hidden">
            {aiOnMobile && <Link href="/stylist" aria-label="AI Stylist" className={cx(btn.accent, "gap-1 px-3 py-1 text-label-sm")}><Icon name="auto_awesome" size={14} /><span className="max-[374px]:hidden">AI</span></Link>}
            <Link href="/account" aria-label="My account" className={cx(iconLink, "h-9 w-9")}><Icon name="person" size={17} /></Link>
            <BagButton compact />
          </div>
        </div>
        <SearchBar className="lg:max-w-md lg:flex-1" />
        <div className="hidden shrink-0 items-center gap-3 lg:flex">
          <Link href="/stylist" className={cx(btn.accent, "gap-1 px-4 py-2 text-label-md")}><Icon name="auto_awesome" /> AI Stylist</Link>
          <Link href="/showroom" className="inline-flex items-center gap-1 px-2 py-2 text-label-md hover:text-primary"><Icon name="storefront" /> Bhaironath</Link>
          <Link href="/account" aria-label="My account" className={cx(iconLink, "h-10 w-10")}><Icon name="person" size={18} /></Link>
          <Link href="/wishlist" aria-label="Wishlist" className={cx(iconLink, "h-10 w-10")}><Icon name="favorite" size={18} /></Link>
          <BagButton />
        </div>
      </div>
      <CategoryNav />
    </header>
  );
}

/** Back link, title and one action, used on product, bag, stylist, try-on and account screens. */
export function ContextHeader({ back, backShort, href, title, titleShort, right, rightShort }: { back: string; backShort: string; href: string; title: ReactNode; titleShort: ReactNode; right: ReactNode; rightShort?: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bright">
      <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-3 lg:gap-4 lg:px-6">
        <Link href={href} className="inline-flex items-center gap-1 justify-self-start text-label-md text-primary hover:underline"><Icon name="arrow_back" /><span className="lg:hidden">{backShort}</span><span className="hidden lg:inline">{back}</span></Link>
        <div className="text-center font-serif text-headline-md"><span className="lg:hidden">{titleShort}</span><span className="hidden lg:inline">{title}</span></div>
        <div className="justify-self-end">{rightShort ? <><span className="lg:hidden">{rightShort}</span><span className="hidden lg:inline">{right}</span></> : right}</div>
      </div>
    </header>
  );
}
export const HomeLink = ({ children }: { children: ReactNode }) => <Link href="/">{children}</Link>;

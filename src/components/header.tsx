import Link from "next/link";
import type { ReactNode } from "react";
import { CategoryNav } from "./category-nav";
import { MenuButton, SearchButton } from "./header-menu";
import { Icon } from "./icon";
import { PinButton } from "./pin-button";
import { LiveRate } from "./rate-bar";
import { SearchBar } from "./search-bar";
import { BagButton } from "./shop-buttons";
import { TabBar } from "./tab-bar";
import { cx } from "./ui";
import { BRAND } from "@/lib/brand";

const icon = "inline-flex h-11 w-10 items-center justify-center rounded-full text-ink transition-colors hover:text-primary lg:w-11";

export const Wordmark = () => <Link href="/" className="whitespace-nowrap font-display text-[22px] font-semibold leading-none tracking-[-0.4px] text-primary lg:text-[28px]">{BRAND.short}</Link>;

/** On phones the homepage shows search and delivery in full; other pages keep one slim row. */
export function SiteHeader({ home = false, tabs = true }: { home?: boolean; tabs?: boolean }) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center px-2 lg:h-[76px] lg:gap-8 lg:px-6">
          <div className="lg:hidden"><MenuButton /></div>
          <Wordmark />
          <SearchBar className="hidden max-w-sm flex-1 lg:flex" />
          <div className="ml-auto flex items-center lg:gap-1">
            <span className="mr-4 hidden items-center gap-6 lg:flex"><LiveRate /><PinButton /></span>
            {!home && <span className="lg:hidden"><SearchButton /></span>}
            <Link href="/showroom" aria-label="Showroom" className={cx(icon, !home && "max-lg:hidden")}><Icon name="storefront" size={23} /></Link>
            <Link href="/wishlist" aria-label="Wishlist" className={icon}><Icon name="favorite" size={22} /></Link>
            <Link href="/account" aria-label="My account" className={cx(icon, !home && "max-lg:hidden")}><Icon name="person" size={24} /></Link>
            <span className={cx(home && "max-lg:hidden")}><BagButton /></span>
          </div>
        </div>
        <CategoryNav />
      </header>
      {home && (
        <div className="flex flex-col gap-1 border-b border-line px-4 pb-1.5 pt-3 lg:hidden">
          <SearchBar />
          <div className="flex items-center justify-between gap-3"><PinButton /><LiveRate /></div>
        </div>
      )}
      {tabs && <TabBar />}
    </>
  );
}

/** Back arrow, title and one action, for screens with a single task. */
export function ContextHeader({ back, href, title, right }: { back: string; href: string; title: ReactNode; right: ReactNode }) {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white">
      <div className="mx-auto grid h-14 max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 lg:h-[72px] lg:px-6">
        <Link href={href} aria-label={back} className="inline-flex h-11 items-center gap-2 justify-self-start px-2.5 text-label-md hover:text-primary"><Icon name="arrow_back" size={22} /><span className="hidden lg:inline">{back}</span></Link>
        <div className="font-display text-title-lg lg:text-headline-md">{title}</div>
        <div className="flex items-center justify-self-end">{right}</div>
      </div>
    </header>
  );
}

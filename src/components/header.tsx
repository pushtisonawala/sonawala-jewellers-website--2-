import Link from "next/link";
import type { ReactNode } from "react";
import { CategoryNav } from "./category-nav";
import { MenuButton, SearchButton } from "./header-menu";
import { Icon } from "./icon";
import { SearchBar } from "./search-bar";
import { BagButton } from "./shop-buttons";
import { TabBar } from "./tab-bar";
import { BRAND } from "@/lib/brand";

const icon = "inline-flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-low";

export const Wordmark = () => <Link href="/" className="whitespace-nowrap font-display text-[23px] font-semibold leading-none tracking-[-0.4px] text-primary lg:text-[28px]">{BRAND.short}</Link>;

export function SiteHeader({ tabs = true }: { tabs?: boolean }) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="mx-auto grid h-14 max-w-7xl grid-cols-[1fr_auto_1fr] items-center px-2 lg:flex lg:h-[72px] lg:gap-8 lg:px-6">
          <div className="lg:hidden"><MenuButton /></div>
          <Wordmark />
          <SearchBar className="hidden max-w-md flex-1 lg:flex" />
          <div className="flex items-center justify-self-end lg:ml-auto lg:gap-1">
            <Link href="/stylist" className="mr-5 hidden text-label-md hover:text-primary lg:inline">AI stylist</Link>
            <Link href="/try-on" className="mr-5 hidden text-label-md hover:text-primary lg:inline">Try on</Link>
            <span className="lg:hidden"><SearchButton /></span>
            <Link href="/account" aria-label="My account" className={`${icon} max-lg:hidden`}><Icon name="person" size={23} /></Link>
            <Link href="/wishlist" aria-label="Wishlist" className={`${icon} max-lg:hidden`}><Icon name="favorite" size={22} /></Link>
            <BagButton />
          </div>
        </div>
        <CategoryNav />
      </header>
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

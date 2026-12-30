"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Icon } from "./icon";
import { useShop } from "./shop-provider";
import { cx } from "./ui";

const TABS = [
  { label: "Home", href: "/", craft: null, icon: "home" }, { label: "Gold", href: "/collections?craft=22k-gold", craft: "22k-gold", icon: "diamond" }, { label: "Kundan", href: "/collections?craft=kundan-polki", craft: "kundan-polki", icon: "auto_awesome" },
  { label: "Silver", href: "/collections?craft=925-silver", craft: "925-silver", icon: "category" }, { label: "Bag", href: "/bag", craft: null, icon: "shopping_bag" },
] as const;

function Tabs() {
  const path = usePathname(), craft = useSearchParams().get("craft");
  const { count } = useShop();
  return TABS.map((t) => {
    const here = t.craft ? path === "/collections" && craft === t.craft : path === t.href;
    return (
      <Link key={t.label} href={t.href} aria-current={here ? "page" : undefined} className={cx("flex flex-col items-center gap-1 pb-2 pt-2.5 text-[12px] leading-none", here ? "font-semibold text-primary" : "text-muted")}>
        <span className="relative"><Icon name={t.icon} size={22} />{t.label === "Bag" && count > 0 && <span className="absolute -right-2.5 -top-1.5 min-w-4 rounded-full bg-gulabi px-1 text-center text-[10px] font-semibold leading-4 text-white">{count}</span>}</span>{t.label}
      </Link>
    );
  });
}
/** Phone navigation within thumb reach. */
export const TabBar = () => (
  <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"><div className="grid grid-cols-5"><Suspense><Tabs /></Suspense></div></nav>
);

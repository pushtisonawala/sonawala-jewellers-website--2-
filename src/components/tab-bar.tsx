"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./icon";
import { cx } from "./ui";

const TABS = [
  { label: "Home", href: "/", icon: "home" }, { label: "Shop", href: "/collections", icon: "diamond" }, { label: "Try on", href: "/try-on", icon: "face_retouching_natural" },
  { label: "Saved", href: "/wishlist", icon: "favorite" }, { label: "Account", href: "/account", icon: "person" },
] as const;

/** Phone navigation within thumb reach. */
export function TabBar() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="grid grid-cols-5">
        {TABS.map((t) => <Link key={t.href} href={t.href} aria-current={path === t.href ? "page" : undefined} className={cx("flex flex-col items-center gap-1 pb-2 pt-2.5 text-[12px] leading-none", path === t.href ? "font-semibold text-primary" : "text-muted")}><Icon name={t.icon} size={22} />{t.label}</Link>)}
      </div>
    </nav>
  );
}

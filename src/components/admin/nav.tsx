"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "../icon";
import { cx } from "../ui";
import type { Permission } from "@/lib/permissions";

const LINKS: { href: string; label: string; short: string; icon: IconName; need?: Permission }[] = [
  { href: "/admin", label: "Overview & Rates", short: "Overview", icon: "dashboard", need: "dashboard.view" },
  { href: "/admin/products", label: "Jewellery Catalogue", short: "Catalogue", icon: "inventory_2", need: "catalogue.manage" },
  { href: "/admin/orders", label: "Orders", short: "Orders", icon: "receipt_long", need: "orders.view" },
  { href: "/admin/appointments", label: "Try-Ons & Enquiries", short: "Try-Ons", icon: "event", need: "appointments.manage" },
  { href: "/admin/collections", label: "Collections", short: "Collections", icon: "category", need: "catalogue.manage" },
  { href: "/admin/promotions", label: "Promotions", short: "Promotions", icon: "sell", need: "promotions.manage" },
  { href: "/admin/content", label: "Content & Reviews", short: "Content", icon: "edit_note", need: "content.manage" },
  { href: "/admin/customers", label: "Customers & Team", short: "Customers", icon: "group", need: "customers.view" },
  { href: "/admin/ai", label: "AI Stylist", short: "AI Stylist", icon: "auto_awesome", need: "ai.manage" },
  { href: "/admin/activity", label: "Activity Log", short: "Activity", icon: "history", need: "team.manage" },
  { href: "/", label: "View Live Storefront", short: "Storefront", icon: "open_in_new" },
];

export function AdminNav({ permissions, who }: { permissions: string[]; who: string }) {
  const path = usePathname();
  const links = LINKS.filter((l) => !l.need || permissions.includes(l.need));
  const on = (h: string) => (h === "/admin" ? path === h : h !== "/" && path.startsWith(h));
  const brand = (
    <div className="flex items-center gap-2"><span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary-soft text-accent lg:h-10 lg:w-10"><Icon name="diamond" size={18} /></span><div className="flex flex-col"><span className="font-serif text-headline-md leading-none">Shri Sonawala</span><span className="text-label-sm text-accent">Admin &amp; Showroom</span></div></div>
  );
  return (
    <>
      <header className="sticky top-0 z-30 flex flex-col gap-2 bg-primary px-4 py-3 text-white lg:hidden">
        {brand}
        <nav aria-label="Admin navigation" className="no-scrollbar flex items-center gap-1 overflow-x-auto pb-1">{links.map((l) => <Link key={l.href} href={l.href} aria-current={on(l.href) ? "page" : undefined} className={cx("shrink-0 rounded-full border border-primary-soft px-3 py-1 text-label-sm", on(l.href) ? "bg-primary-soft text-white" : "text-mist")}>{l.short}</Link>)}</nav>
      </header>
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between gap-6 overflow-y-auto bg-primary p-6 text-white lg:flex">
        <div className="flex flex-col gap-6">{brand}<nav aria-label="Admin navigation" className="flex flex-col gap-1">{links.map((l) => <Link key={l.href} href={l.href} aria-current={on(l.href) ? "page" : undefined} className={cx("flex items-center gap-2 rounded-full px-4 py-2 text-label-md transition-colors", on(l.href) ? "bg-primary-soft text-white" : "text-mist hover:bg-primary-soft")}><Icon name={l.icon} /> {l.label}</Link>)}</nav></div>
        <div className="flex flex-col gap-1 rounded-lg bg-primary-soft p-3"><span className="text-label-sm text-amber">Bhaironath Showroom</span><span className="text-label-md">K-45/9, Varanasi 221001</span><span className="font-mono text-mono-sm text-mist">Mon–Sat Open • Sun Closed</span><span className="mt-1 border-t border-primary pt-1 text-label-sm text-mist">{who}</span></div>
      </aside>
    </>
  );
}

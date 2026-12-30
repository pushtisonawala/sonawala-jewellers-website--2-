"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { CRAFTS } from "@/lib/brand";
import { cx } from "./ui";

const LINKS = [
  { label: "All Jewellery", href: "/collections", match: "" },
  ...CRAFTS.map((c) => ({ label: c.nav, href: `/collections?craft=${c.slug}`, match: c.slug })),
  { label: "Wedding & Gifting", href: "/collections?collection=wedding-gifting", match: "wedding-gifting" },
  { label: "Visit Showroom", href: "/showroom", match: "/showroom" },
];
function Links() {
  const path = usePathname(), q = useSearchParams();
  const here = path === "/showroom" ? path : path === "/collections" || path === "/" ? (q.get("craft") ?? q.get("collection") ?? "") : null;
  return LINKS.map((l) => (
    <Link key={l.label} href={l.href} aria-current={here === l.match ? "page" : undefined} className={cx("pb-1 text-label-md", here === l.match ? "border-b-2 border-primary text-primary" : "text-muted hover:text-primary")}>{l.label}</Link>
  ));
}
export const CategoryNav = () => (
  <nav aria-label="Primary categories" className="hidden border-t border-line bg-low lg:block">
    <div className="mx-auto flex min-h-[38px] max-w-7xl items-center justify-center gap-6 px-6 py-2"><Suspense><Links /></Suspense></div>
  </nav>
);

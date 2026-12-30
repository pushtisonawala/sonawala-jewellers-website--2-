"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { CRAFTS } from "@/lib/brand";
import { cx } from "./ui";

const LINKS = [
  { label: "All jewellery", href: "/collections", match: "" },
  ...CRAFTS.map((c) => ({ label: c.nav, href: `/collections?craft=${c.slug}`, match: c.slug })),
  { label: "Wedding & gifting", href: "/collections?collection=wedding-gifting", match: "wedding-gifting" },
  { label: "Visit showroom", href: "/showroom", match: "/showroom" },
];
function Links() {
  const path = usePathname(), q = useSearchParams();
  const here = path === "/showroom" ? path : path === "/collections" ? (q.get("craft") ?? q.get("collection") ?? "") : null;
  return LINKS.map((l) => (
    <Link key={l.label} href={l.href} aria-current={here === l.match ? "page" : undefined} className={cx("border-b-2 pb-3 text-label-md", here === l.match ? "border-primary text-primary" : "border-transparent hover:text-primary")}>{l.label}</Link>
  ));
}
export const CategoryNav = () => (
  <nav aria-label="Primary categories" className="hidden lg:block">
    <div className="mx-auto flex max-w-7xl items-center justify-center gap-9 px-6"><Suspense><Links /></Suspense></div>
  </nav>
);

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AddressForm, PasswordForm, ProfileForm } from "@/components/account-forms";
import { ActionButton } from "@/components/api-form";
import { PageShell } from "@/components/page-shell";
import { btn, card, cx } from "@/components/ui";
import { getUser } from "@/server/auth";
import { db } from "@/server/db";
import { fmtDate, fmtDay, inr, STATUS_LABEL } from "@/lib/format";

export const metadata: Metadata = { title: "My Account", robots: { index: false } };

export default async function Account() {
  const user = await getUser();
  if (!user) redirect("/login?next=/account");
  const [orders, addresses, visits] = await Promise.all([
    db.order.findMany({ where: { userId: user.id, status: { not: "EXPIRED" } }, orderBy: { createdAt: "desc" }, take: 50, include: { items: { select: { name: true } } } }),
    db.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] }),
    db.appointment.findMany({ where: { userId: user.id, status: { in: ["REQUESTED", "CONFIRMED"] } }, orderBy: { date: "asc" }, include: { product: { select: { shortName: true } } } }),
  ]);
  const box = cx(card, "p-4 lg:p-6");
  return (
    <PageShell site>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div><span className="text-label-sm text-muted">{user.email}</span><h1 className="font-serif text-headline-md lg:text-headline-lg">Namaste, {user.name.split(" ")[0]}</h1></div>
        <div className="flex flex-wrap gap-2">
          {user.permissions.length > 0 && <Link href="/admin" className={cx(btn.accent, "px-4 py-2 text-label-md")}>Open Admin</Link>}
          <Link href="/wishlist" className={cx(btn.outline, "px-4 py-2 text-label-md")}>Wishlist</Link>
          <ActionButton url="/api/auth/logout" redirect="/" className={cx(btn.quiet, "px-4 py-2 text-label-md")}>Sign Out</ActionButton>
        </div>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-12 lg:gap-6">
        <div className="flex flex-col gap-4 lg:col-span-7">
          <section className={box}>
            <h2 className="mb-3 text-title-lg">Orders</h2>
            {orders.length ? <ul className="divide-y divide-line">{orders.map((o) => (
              <li key={o.id}><Link href={`/order/${o.number}`} className="flex items-center justify-between gap-3 py-3 hover:text-primary"><span><span className="font-mono text-mono-sm text-primary">#{o.number} • {fmtDate(o.createdAt)}</span><span className="block text-title-md">{o.items[0]?.name}{o.items.length > 1 && ` and ${o.items.length - 1} more`}</span></span><span className="shrink-0 text-right"><span className="block text-title-md tabular-nums">{inr(o.total)}</span><span className="text-label-sm text-muted">{STATUS_LABEL[o.status]}</span></span></Link></li>
            ))}</ul> : <p className="text-body-md text-muted">You have no orders yet. <Link href="/collections" className="text-primary underline">Browse the collection</Link></p>}
          </section>
          {visits.length > 0 && <section className={box}><h2 className="mb-3 text-title-lg">Showroom Visits</h2><ul className="divide-y divide-line">{visits.map((v) => <li key={v.id} className="flex justify-between gap-3 py-2 text-body-md"><span>{fmtDay(v.date)}, {v.slot}{v.product && ` • ${v.product.shortName}`}</span><span className="text-label-sm text-primary">{v.status === "CONFIRMED" ? "Confirmed" : "Requested"}</span></li>)}</ul></section>}
          <section className={box}>
            <h2 className="mb-3 text-title-lg">Addresses</h2>
            <ul className="mb-4 flex flex-col gap-2">{addresses.map((a) => (
              <li key={a.id} className="flex items-start justify-between gap-3 rounded-md border border-line bg-low p-3 text-body-md"><span><strong>{a.fullName}</strong>{a.isDefault && <span className="ml-2 text-label-sm text-primary">Default</span>}<br />{[a.line1, a.line2, a.city, a.state, a.pincode].filter(Boolean).join(", ")}<br />{a.phone}</span><span className="flex shrink-0 flex-col items-end gap-1">{!a.isDefault && <ActionButton url={`/api/account/addresses/${a.id}`} method="PATCH" className="text-label-sm text-primary underline">Make default</ActionButton>}<ActionButton url={`/api/account/addresses/${a.id}`} method="DELETE" confirm="Remove this address?" className="text-label-sm text-danger underline">Remove</ActionButton></span></li>
            ))}</ul>
            <details open={!addresses.length}><summary className="cursor-pointer text-label-lg text-primary">Add an address</summary><div className="mt-3"><AddressForm /></div></details>
          </section>
        </div>
        <div className="flex flex-col gap-4 lg:col-span-5">
          <section className={box}><h2 className="mb-3 text-title-lg">Profile</h2><ProfileForm name={user.name} phone={user.phone} /></section>
          <section className={box}><h2 className="mb-3 text-title-lg">Password</h2><PasswordForm /></section>
        </div>
      </div>
    </PageShell>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import type { OrderStatus } from "@prisma/client";
import { AdminPage, mono, Panel, Pill, small, statusTone, Table } from "@/components/admin/parts";
import { btn, cx } from "@/components/ui";
import { can, getUser } from "@/server/auth";
import { db } from "@/server/db";
import { fmtDateTime, inr, STATUS_LABEL } from "@/lib/format";

const TABS: [string, string, OrderStatus[]][] = [
  ["open", "To fulfil", ["CONFIRMED", "PACKED", "READY_FOR_PICKUP", "ON_HOLD"]], ["shipped", "Dispatched", ["SHIPPED"]], ["done", "Delivered", ["DELIVERED"]], ["unpaid", "Unpaid", ["PENDING_PAYMENT", "EXPIRED"]], ["cancelled", "Cancelled", ["CANCELLED"]],
];
const PAGE = 30;

export default async function Orders({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string; page?: string }> }) {
  if (!can(await getUser(), "orders.view")) redirect("/admin");
  const s = await searchParams;
  const tab = TABS.find((t) => t[0] === s.tab) ?? TABS[0];
  const q = typeof s.q === "string" ? s.q.trim().slice(0, 80) : "";
  const page = Math.max(1, Math.min(1000, Number(s.page) || 1));
  const like = { contains: q.replace(/^#/, ""), mode: "insensitive" as const };
  const where = q ? { OR: [{ number: like }, { customerName: like }, { email: like }, { phone: like }] } : { status: { in: tab[2] } };
  const [rows, total] = await Promise.all([db.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE, take: PAGE, include: { payments: true, _count: { select: { items: true } } } }), db.order.count({ where })]);
  const turn = (n: number) => `/admin/orders?${new URLSearchParams({ ...(q ? { q } : { tab: tab[0] }), page: String(n) })}`;
  return (
    <AdminPage title="Orders" text="Pack, dispatch, collect and refund">
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex flex-wrap gap-1">{TABS.map(([v, l]) => <Link key={v} href={`/admin/orders?tab=${v}`} className={cx("rounded-full border", small, !q && tab[0] === v ? "border-primary bg-primary text-white" : "border-line bg-low")}>{l}</Link>)}</div><form className="flex gap-1"><input name="q" defaultValue={q} aria-label="Search orders" placeholder="Number, name, email, mobile" className="w-60 rounded-full border border-line bg-low px-4 py-1 text-body-md focus:border-primary focus:ring-0" /><button className={cx(btn.outline, small)}>Search</button></form></div>
        <Table head={["Order", "Customer", "Placed", "Items", "Total", "Payment", "Status"]} empty="No orders here.">{rows.map((o) => <tr key={o.id}><td><Link href={`/admin/orders/${o.id}`} className="font-mono text-mono-md text-primary hover:underline">#{o.number}</Link></td><td className="text-title-md">{o.customerName}<span className="block text-label-md text-muted">{o.fulfilment === "PICKUP" ? "Pickup" : `${o.shippingCity} ${o.shippingPin}`}</span></td><td className={mono}>{fmtDateTime(o.createdAt)}</td><td className={mono}>{o._count.items}</td><td className={mono}>{inr(o.total)}</td><td className="text-label-md">{(o.payments.at(-1)?.status ?? "—").replaceAll("_", " ").toLowerCase()}{o.payments.at(-1)?.provider === "mock" && " (simulated)"}</td><td><Pill tone={statusTone(o.status)}>{STATUS_LABEL[o.status]}</Pill></td></tr>)}</Table>
        {total > PAGE && <div className="flex items-center justify-between text-label-md">{page > 1 ? <Link href={turn(page - 1)} className="text-primary underline">Newer</Link> : <span />}<span>Page {page} of {Math.ceil(total / PAGE)}</span>{page * PAGE < total ? <Link href={turn(page + 1)} className="text-primary underline">Older</Link> : <span />}</div>}
      </Panel>
    </AdminPage>
  );
}

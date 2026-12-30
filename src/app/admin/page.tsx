import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionButton } from "@/components/api-form";
import { AdminPage, mono, Panel, Pill, small, Table } from "@/components/admin/parts";
import { RatesForm } from "@/components/admin/rates-form";
import { Icon } from "@/components/icon";
import { btn, cx, Notice } from "@/components/ui";
import { can, getUser } from "@/server/auth";
import { db } from "@/server/db";
import { env, has } from "@/server/env";
import { overview } from "@/server/services/dashboard";
import { paymentMode } from "@/server/services/payments";
import { currentRates, SAMPLE_SOURCE } from "@/server/services/rates";
import { getSetting } from "@/server/services/settings";
import { fmtDateTime, fmtDay, grams, inr, METAL_SHORT, STATUS_LABEL } from "@/lib/format";
import { priceOf } from "@/lib/pricing";

export default async function Overview() {
  const user = await getUser();
  if (!can(user, "dashboard.view")) redirect("/account");
  const [o, rates, products, orders, visits] = await Promise.all([
    overview(), currentRates(),
    db.product.findMany({ where: { status: { not: "ARCHIVED" } }, orderBy: { featuredRank: "asc" }, take: 6, include: { variants: { where: { isActive: true }, orderBy: { sortOrder: "asc" } } } }),
    db.order.findMany({ where: { status: { in: ["CONFIRMED", "PACKED", "ON_HOLD", "READY_FOR_PICKUP"] } }, orderBy: { createdAt: "desc" }, take: 4 }),
    db.appointment.findMany({ where: { status: "REQUESTED" }, orderBy: { date: "asc" }, take: 3, include: { product: { select: { shortName: true } } } }),
  ]);
  const top = Math.max(...o.days.map((d) => d.revenue), 1);
  const bullion = await getSetting("bullion");
  const auto = env().BULLION_FEED === "on" && bullion.auto;
  const stuck = auto && Date.now() - rates.createdAt.getTime() > 6 * 3_600_000;
  const canCatalogue = can(user, "catalogue.manage");
  const missing = [paymentMode() === "mock" && "payments are simulated", paymentMode() === "unavailable" && "online payment is off", !has.smtp() && "emails are recorded but not sent"].filter(Boolean);
  const rows = products.map((p) => {
    const stock = p.variants.reduce((n, v) => n + v.stock, 0), low = p.variants.some((v) => v.stock <= v.lowStock), v = p.variants[0];
    return {
      id: p.id, weight: `${METAL_SHORT[p.metal]} • ${v ? grams(v.weightMg) : "—"}`, price: v ? inr(priceOf(p, v.weightMg, rates).price) : "—",
      name: <>{canCatalogue ? <Link href={`/admin/products/${p.id}`} className="hover:text-primary">{p.name}</Link> : p.name}{p.status === "DRAFT" && <span className="ml-2 text-label-sm text-muted">Draft</span>}</>,
      stock: <Pill tone={stock === 0 ? "red" : low ? "amber" : "teal"}>{stock === 0 ? "Sold Out" : `${low ? "Low" : "In Stock"} (${stock})`}</Pill>,
    };
  });
  return (
    <AdminPage title="Storefront & Bullion Command" text="Manage live Varanasi gold rates, BIS 916 catalogue, online orders, and Bhaironath try-on slots"
      action={can(user, "rates.manage") && <ActionButton url="/api/admin/rates/sync" className={cx(btn.primary, "gap-1 px-6 py-2 text-label-md")}><Icon name="sync" /> Sync Bullion API</ActionButton>}>
      {rates.source === SAMPLE_SOURCE && <Notice tone="error">These are the sample rates from the design, so prices on the storefront are wrong. Press Sync Bullion API, or type today's rates.</Notice>}
      {stuck && rates.source !== SAMPLE_SOURCE && <Notice tone="error">Rates have not updated for over six hours. Press Sync Bullion API to see why, or type today's rates.</Notice>}
      {missing.length > 0 && <Notice>Setup is not finished: {missing.join(", ")}. See the README for the keys to add.</Notice>}
      <section className="grid grid-cols-2 gap-2 lg:grid-cols-12 lg:gap-4">
        <Panel className="lg:col-span-3 !gap-1"><span className="text-label-sm text-muted">Today&apos;s Online Revenue</span><span className="font-serif text-headline-md tabular-nums lg:text-headline-lg">{inr(o.today.revenue)}</span><span className={cx("text-label-sm", (o.change ?? 0) < 0 ? "text-danger" : "text-success")}>{o.change === null ? `${o.today.orders} paid today` : `${o.change >= 0 ? "+" : ""}${o.change}% vs last week`}</span></Panel>
        <Panel className="lg:col-span-3 !gap-1"><span className="text-label-sm text-muted">Pending Try-On Slots</span><span className="font-serif text-headline-md tabular-nums lg:text-headline-lg">{o.visits}</span><span className="text-label-sm text-primary">Bhaironath Showroom</span></Panel>
        <Panel className="col-span-2 lg:col-span-6" title="Live Bullion Rate Control (per 10g)" action={<span className="text-label-sm text-success">Live since {fmtDateTime(rates.createdAt)}</span>}><RatesForm rates={rates} editable={can(user, "rates.manage")} /><p className="text-label-md font-normal text-muted">{auto ? `Updates by itself about once an hour: world price plus ${bullion.goldPercent}% for gold and ${bullion.silverPercent}% for silver (duty and local premium). If your counter rate differs, type it above and save; later updates will follow it.` : "Automatic updates are off. Rates change only when you save them here."} Now: {rates.source}.</p>{can(user, "rates.manage") && env().BULLION_FEED === "on" && <ActionButton url="/api/admin/settings/bullion" method="PUT" body={{ ...bullion, auto: !bullion.auto }} className="text-label-sm text-primary underline">{bullion.auto ? "Turn off automatic updates" : "Turn on automatic updates"}</ActionButton>}</Panel>
      </section>
      <div className="grid items-start gap-4 lg:grid-cols-12 lg:gap-6">
        <Panel className="lg:col-span-7" title="Jewellery Catalogue Inventory" action={canCatalogue && <Link href="/admin/products/new" className={cx(btn.accent, small, "gap-1")}><Icon name="add" size={14} /> Add New Piece</Link>}>
          <div className="hidden lg:block"><Table head={["SKU / Piece", "Purity & Wt", "Live Price", "Stock"]} empty="No pieces yet.">{rows.map((r) => <tr key={r.id}><td className="text-title-md">{r.name}</td><td className={mono}>{r.weight}</td><td className={mono}>{r.price}</td><td>{r.stock}</td></tr>)}</Table></div>
          <ul className="flex flex-col divide-y divide-line lg:hidden">{rows.map((r) => <li key={r.id} className="flex items-center justify-between gap-2 py-2"><div><h3 className="text-title-md">{r.name}</h3><span className="font-mono text-mono-sm text-muted">{r.weight} • {r.price}</span></div>{r.stock}</li>)}</ul>
        </Panel>
        <Panel className="lg:col-span-5" title="Recent Orders & Try-On Queue">
          {!orders.length && !visits.length && <p className="text-body-md text-muted">Nothing is waiting. New orders and try-on requests appear here.</p>}
          {orders.map((x) => <div key={x.id} className="flex items-center justify-between gap-2 rounded-md border border-line bg-low p-3"><div className="min-w-0"><span className="font-mono text-mono-sm text-primary">#{x.number} • {x.fulfilment === "PICKUP" ? "Showroom Pickup" : "Insured Delivery"}</span><h3 className="text-title-md">{x.customerName} • {inr(x.total)}</h3><span className="text-label-md text-muted">{x.fulfilment === "PICKUP" ? STATUS_LABEL[x.status] : `${x.shippingCity} ${x.shippingPin}`}</span></div><Link href={`/admin/orders/${x.id}`} className={cx(btn.primary, small, "shrink-0")}>{x.status === "ON_HOLD" ? "Review" : x.fulfilment === "PICKUP" ? "Open" : "Dispatch"}</Link></div>)}
          {visits.map((v) => <div key={v.id} className="flex items-center justify-between gap-2 rounded-md border border-line bg-low p-3"><div><span className="font-mono text-mono-sm text-gold">Try-On • {fmtDay(v.date)} {v.slot.split(" – ")[0]}</span><h3 className="text-title-md">{v.name}{v.product && ` • ${v.product.shortName}`}</h3><span className="text-label-md text-muted">Bhaironath Showroom</span></div>{can(user, "appointments.manage") && <ActionButton url={`/api/admin/appointments/${v.id}`} method="PATCH" body={{ status: "CONFIRMED" }} className={cx(btn.outline, small)}>Confirm</ActionButton>}</div>)}
        </Panel>
        <Panel className="lg:col-span-12" title="Net Revenue, Last 14 Days" action={<span className="font-mono text-mono-sm tabular-nums">30 days: {inr(o.month.revenue)} from {o.month.orders} orders • {o.open} to fulfil{o.held ? ` • ${o.held} on hold` : ""}</span>}>
          <div role="img" aria-label={`Daily net revenue: ${o.days.map((d) => `${fmtDateTime(d.day).split(",")[0]} ${inr(d.revenue)}`).join("; ")}`} className="flex h-36 items-end gap-1 border-b border-line lg:gap-2">{o.days.map((d) => <div key={d.day.toISOString()} title={`${fmtDateTime(d.day).split(",")[0]}: ${inr(d.revenue)}, ${d.orders} orders`} className="flex h-full flex-1 items-end"><div className="w-full rounded-t-sm bg-primary transition-colors hover:bg-accent" style={{ height: `${Math.max(d.revenue > 0 ? 2 : 0, (d.revenue / top) * 100)}%` }} /></div>)}</div>
          <div className="flex justify-between font-mono text-mono-sm text-muted"><span>{fmtDateTime(o.days[0].day).split(",")[0]}</span><span>Today</span></div>
        </Panel>
      </div>
    </AdminPage>
  );
}

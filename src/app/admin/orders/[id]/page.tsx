import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { ActionButton } from "@/components/api-form";
import { DispatchForm, NoteForm, RefundForm } from "@/components/admin/order-forms";
import { AdminPage, mono, Panel, Pill, small, statusTone } from "@/components/admin/parts";
import { btn, cx, Notice } from "@/components/ui";
import { can, getUser } from "@/server/auth";
import { db } from "@/server/db";
import { canCancel, nextStatuses } from "@/server/services/orders";
import { canBookAutomatically } from "@/server/services/shipping";
import { fmtDateTime, grams, inr, STATUS_LABEL } from "@/lib/format";

const ACTION: Record<string, string> = { PACKED: "Mark Packed", READY_FOR_PICKUP: "Ready for Pickup", DELIVERED: "Mark Delivered", CONFIRMED: "Resolve and Confirm" };

export default async function OrderAdmin({ params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!can(user, "orders.view")) redirect("/admin");
  const o = await db.order.findUnique({ where: { id: (await params).id }, include: { items: true, events: { orderBy: { createdAt: "desc" } }, payments: { include: { refunds: { orderBy: { createdAt: "desc" } } } }, shipment: true, rate: true } });
  if (!o) notFound();
  const manage = can(user, "orders.manage"), url = `/api/admin/orders/${o.id}`, b = "px-4 py-2 text-label-md";
  const paid = o.payments.find((p) => ["CAPTURED", "PARTIALLY_REFUNDED"].includes(p.status));
  const left = paid ? paid.amount - paid.refunds.filter((r) => r.status !== "FAILED").reduce((n, r) => n + r.amount, 0) : 0;
  const canDispatch = manage && o.fulfilment === "DELIVERY" && ["CONFIRMED", "PACKED"].includes(o.status);
  const collected = o.fulfilment === "PICKUP";
  return (
    <AdminPage title={`#${o.number}`} text={`${o.customerName} • ${fmtDateTime(o.createdAt)}`} action={<div className="flex flex-wrap items-center gap-2"><Pill tone={statusTone(o.status)}>{STATUS_LABEL[o.status]}</Pill>
      {manage && nextStatuses(o).map((s) => <ActionButton key={s} url={url} method="PATCH" body={{ action: "advance", to: s }} className={cx(btn.primary, b)}>{s === "DELIVERED" && collected ? "Mark Collected" : ACTION[s]}</ActionButton>)}
      {manage && canCancel(o.status) && <ActionButton url={url} method="PATCH" body={{ action: "cancel" }} confirm={`Cancel #${o.number}?${paid && paid.provider !== "cod" ? ` This refunds ${inr(left)} to the customer.` : ""} Stock is returned to the catalogue.`} className={cx(btn.danger, b)}>Cancel{paid && paid.provider !== "cod" ? " and Refund" : ""}</ActionButton>}</div>}>
      {o.payments.some((p) => p.provider === "mock") && <Notice>This is a simulated payment from development. No money was received.</Notice>}
      <div className="grid items-start gap-4 lg:grid-cols-12 lg:gap-6">
        <div className="flex flex-col gap-4 lg:col-span-7">
          <Panel title="Pieces">{o.items.map((i) => <div key={i.id} className="flex items-center justify-between gap-3 border-b border-line pb-3 last:border-0 last:pb-0"><div className="flex items-center gap-3"><Image src={i.imageUrl} alt="" width={56} height={56} className="h-14 w-14 rounded-md object-cover" /><div><h3 className="text-title-md">{i.name}</h3><span className="font-mono text-mono-sm text-muted">{i.sku} • {grams(i.weightMg)} • {i.variantLabel} • Qty {i.quantity}</span>{i.metalValue > 0 && <span className="block text-label-md font-normal text-muted">Metal {inr(i.metalValue)} + making {inr(i.makingCharge)}</span>}</div></div><span className={mono}>{inr(i.lineTotal)}</span></div>)}
            <dl className="flex flex-col gap-1 border-t border-line pt-3 text-body-md">{[["Subtotal", inr(o.subtotal)], ...(o.discount ? [[`Discount (${o.couponCode})`, `−${inr(o.discount)}`]] : []), ["Shipping", o.shippingFee ? inr(o.shippingFee) : "Free"], ["GST included (3%)", inr(o.taxIncluded)], ["22K rate used", `${inr(o.rate.gold22k)}/10g`]].map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-muted">{k}</dt><dd className={mono}>{v}</dd></div>)}<div className="flex justify-between pt-1 text-title-lg"><dt>Total</dt><dd>{inr(o.total)}</dd></div></dl></Panel>
          {canDispatch && <Panel title="Dispatch" id="dispatch"><DispatchForm url={`${url}/dispatch`} auto={canBookAutomatically()} /></Panel>}
          <Panel title="History">{manage && <NoteForm url={url} />}<ol className="flex flex-col gap-2">{o.events.map((e) => <li key={e.id} className="text-body-md"><span className="mr-2 font-mono text-mono-sm text-muted">{fmtDateTime(e.createdAt)}</span>{e.message}{!e.isPublic && <span className="ml-2 text-label-sm text-gold">Staff only</span>}</li>)}</ol></Panel>
        </div>
        <div className="flex flex-col gap-4 lg:col-span-5">
          <Panel title={collected ? "Showroom Pickup" : "Insured Delivery"}><p className="text-body-md">{o.customerName}<br /><a href={`tel:${o.phone}`} className="text-primary">{o.phone}</a><br /><a href={`mailto:${o.email}`} className="text-primary">{o.email}</a></p>{!collected && <p className="text-body-md text-muted">{[o.shippingLine1, o.shippingLine2, o.shippingCity, o.shippingState, o.shippingPin].filter(Boolean).join(", ")}</p>}{o.shipment && <p className="text-body-md">{o.shipment.courier} • <span className="font-mono">{o.shipment.awb}</span><br /><span className="text-muted">{o.shipment.lastUpdate ?? o.shipment.status.replaceAll("_", " ").toLowerCase()}</span></p>}</Panel>
          <Panel title="Payment">{o.payments.map((p) => <div key={p.id} className="flex flex-col gap-1 text-body-md"><div className="flex justify-between"><span>{p.provider} • {p.status.replaceAll("_", " ").toLowerCase()}</span><span className={mono}>{inr(p.amount)}</span></div><span className="break-all font-mono text-mono-sm text-muted">{p.providerPaymentId ?? p.providerOrderId}</span>{p.failureReason && <span className="text-danger">{p.failureReason}</span>}
            {p.refunds.map((r) => <div key={r.id} className="flex items-center justify-between gap-2 rounded-md bg-low p-2"><span>Refund {inr(r.amount)} • {r.status.toLowerCase()}<span className="block text-label-md font-normal text-muted">{r.failureReason ?? r.reason}</span></span>{manage && r.status === "REQUESTED" && <ActionButton url={`/api/admin/refunds/${r.id}`} className={cx(btn.outline, small)}>Send Again</ActionButton>}</div>)}</div>)}
            {manage && paid && paid.provider !== "cod" && left > 0 && !canCancel(o.status) && <RefundForm url={`${url}/refund`} max={left} canRestock={o.stockHeld} />}</Panel>
        </div>
      </div>
    </AdminPage>
  );
}

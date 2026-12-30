import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/api-form";
import { Icon } from "@/components/icon";
import { PageShell } from "@/components/page-shell";
import { btn, card, cx, Notice } from "@/components/ui";
import { getUser } from "@/server/auth";
import { canCancel, getOrderFor } from "@/server/services/orders";
import { BRAND } from "@/lib/brand";
import { fmtDateTime, grams, inr, STATUS_LABEL } from "@/lib/format";

export const metadata: Metadata = { title: "Your Order", robots: { index: false }, referrer: "no-referrer" };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ t?: string }> }) {
  const [{ number }, { t }, user] = await Promise.all([params, searchParams, getUser()]);
  const token = typeof t === "string" ? t : undefined;
  const o = await getOrderFor(number, user, token);
  if (!o) notFound();
  const headline: Record<string, string> = {
    CONFIRMED: "Order Confirmed", PENDING_PAYMENT: "Awaiting Payment", ON_HOLD: "We Are Checking Your Order", EXPIRED: "Payment Was Not Completed", CANCELLED: "Order Cancelled",
    PACKED: "Packed and Ready", READY_FOR_PICKUP: "Ready to Collect", SHIPPED: "On Its Way", DELIVERED: o.fulfilment === "PICKUP" ? "Collected" : "Delivered",
  };
  const good = !["EXPIRED", "CANCELLED", "ON_HOLD", "PENDING_PAYMENT"].includes(o.status);
  const refund = o.payments.flatMap((p) => p.refunds).at(-1);
  return (
    <PageShell back={user ? { href: "/account", label: "Back to My Account" } : undefined}>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <span className={cx("inline-flex h-12 w-12 items-center justify-center rounded-full", good ? "bg-success text-white" : "bg-tint text-primary")}><Icon name={good ? "check" : "history"} size={24} /></span>
        <div><span className="font-mono text-mono-md text-primary">#{o.number}</span><h1 className="font-serif text-headline-md lg:text-headline-lg">{headline[o.status]}</h1></div>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-12 lg:gap-6">
        <div className="flex flex-col gap-4 lg:col-span-7">
          {o.status === "PENDING_PAYMENT" && <Notice>If you have just paid, this page updates once your bank confirms. Your bag still has these pieces if you want to try again.</Notice>}
          {o.items.map((i) => (
            <article key={i.id} className={cx(card, "flex items-center justify-between gap-3 p-4")}>
              <div className="flex items-center gap-3"><Image src={i.imageUrl} alt="" width={80} height={80} className="h-16 w-16 rounded-md object-cover lg:h-20 lg:w-20" /><div><span className="text-label-sm text-primary">{i.purityLabel} • {grams(i.weightMg)}{i.variantLabel !== "One size" && ` • Size ${i.variantLabel}`}</span><h2 className="text-title-md">{i.name}</h2><span className="font-mono text-mono-sm text-muted">SKU: {i.sku} • Qty {i.quantity}</span></div></div>
              <span className="text-title-md tabular-nums lg:text-title-lg">{inr(i.lineTotal)}</span>
            </article>
          ))}
          <section className={cx(card, "p-4")}>
            <h2 className="mb-3 text-title-lg">Progress</h2>
            <ol className="flex flex-col gap-3 border-l-2 border-line pl-4">{o.events.map((e) => <li key={e.id}><p className="text-body-md">{e.message}</p><time className="font-mono text-mono-sm text-muted">{fmtDateTime(e.createdAt)}</time></li>)}</ol>
          </section>
        </div>
        <aside className={cx(card, "flex flex-col gap-4 p-4 lg:col-span-5 lg:p-6")}>
          <dl className="flex flex-col gap-2 text-body-md">
            <div className="flex justify-between"><dt className="text-muted">Status</dt><dd className="text-label-md">{STATUS_LABEL[o.status]}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="font-mono text-mono-md">{inr(o.subtotal)}</dd></div>
            {o.discount > 0 && <div className="flex justify-between"><dt className="text-muted">Discount ({o.couponCode})</dt><dd className="font-mono text-mono-md text-success">−{inr(o.discount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-muted">Insured Shipping</dt><dd className="text-label-md text-success">{o.shippingFee ? inr(o.shippingFee) : "Free"}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">3% GST (included)</dt><dd className="font-mono text-mono-md">{inr(o.taxIncluded)}</dd></div>
            <div className="flex justify-between border-t border-line pt-3 text-title-lg"><dt>Total</dt><dd className="tabular-nums">{inr(o.total)}</dd></div>
          </dl>
          {refund && <Notice>{refund.status === "PROCESSED" ? `Refund of ${inr(refund.amount)} processed.` : `Refund of ${inr(refund.amount)} requested. We will email you when it is processed.`}</Notice>}
          <div className="border-t border-line pt-4 text-body-md">
            <h2 className="mb-1 text-title-md">{o.fulfilment === "PICKUP" ? "Showroom Pickup" : "Delivering To"}</h2>
            <p className="text-muted">{o.customerName}<br />{o.fulfilment === "PICKUP" ? BRAND.addressMedium : [o.shippingLine1, o.shippingLine2, o.shippingCity, o.shippingState, o.shippingPin].filter(Boolean).join(", ")}</p>
          </div>
          {o.shipment && <div className="border-t border-line pt-4 text-body-md"><h2 className="mb-1 text-title-md">Tracking</h2><p className="text-muted">{o.shipment.courier} • AWB <span className="font-mono">{o.shipment.awb}</span></p>{o.shipment.lastUpdate && <p>{o.shipment.lastUpdate}</p>}{o.shipment.trackingUrl && <a href={o.shipment.trackingUrl} rel="noreferrer" target="_blank" className="text-primary underline">Track with the courier</a>}</div>}
          <div className="flex flex-wrap gap-2">
            {(o.status === "PENDING_PAYMENT" || o.status === "EXPIRED") && <Link href="/bag" className={cx(btn.primary, "px-6 py-2 text-label-lg")}>Return to Bag</Link>}
            {canCancel(o.status) && o.status !== "ON_HOLD" && <ActionButton url={`/api/orders/${o.number}/cancel`} body={{ token }} confirm="Cancel this order? Any payment will be refunded to the original method." className={cx(btn.outline, "px-6 py-2 text-label-lg")}>Cancel Order</ActionButton>}
            <a href={BRAND.phoneHref} className={cx(btn.quiet, "px-6 py-2 text-label-lg")}>Call the Showroom</a>
          </div>
        </aside>
      </div>
    </PageShell>
  );
}

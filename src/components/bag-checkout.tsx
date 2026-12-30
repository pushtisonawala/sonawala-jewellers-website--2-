"use client";
import type { Address } from "@prisma/client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./icon";
import { useShop } from "./shop-provider";
import { btn, card, cx, Field, Input, Notice } from "./ui";
import type { Quote } from "@/server/services/cart";
import type { PlacedOrder } from "@/server/services/orders";
import { api, ApiError } from "@/lib/api";
import { inr } from "@/lib/format";
import { track } from "@/lib/track";

type Props = { quote: Quote; user: { name: string; email: string; phone: string | null } | null; addresses: Address[]; payments: "razorpay" | "mock" | "unavailable"; cod: boolean };
type Session = NonNullable<PlacedOrder["session"]>;
type Proof = { providerPaymentId: string; signature: string };
type RazorpayWindow = { Razorpay: new (o: Record<string, unknown>) => { open(): void } };

function loadRazorpay() {
  return new Promise<void>((ok, fail) => {
    if ("Razorpay" in window) return ok();
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => ok();
    s.onerror = () => fail(new Error("The payment window could not load. Check your connection and try again."));
    document.head.append(s);
  });
}

export function BagCheckout({ quote: q, user, addresses, payments, cod }: Props) {
  const router = useRouter();
  const { say } = useShop();
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"DELIVERY" | "PICKUP">("DELIVERY");
  const [method, setMethod] = useState<"ONLINE" | "COD">("ONLINE");
  const [fee, setFee] = useState<{ pin: string; amount: number; message: string; ok: boolean } | null>(null);
  const [error, setError] = useState("");
  const [bad, setBad] = useState<Record<string, string>>({});
  const [code, setCode] = useState("");
  const [address, setAddress] = useState(() => { const a = addresses[0]; return { line1: a?.line1 ?? "", line2: a?.line2 ?? "", city: a?.city ?? "", state: a?.state ?? "", pincode: a?.pincode ?? "" }; });
  const [mockSession, setMockSession] = useState<Session | null>(null);
  const mock = useRef<HTMLDialogElement>(null);
  const settle = useRef<((p: Proof | null) => void) | null>(null);
  // One key per attempt: a double click or a retry after a lost reply returns the same order.
  const key = useRef("");

  const shipping = mode === "DELIVERY" && fee?.ok ? fee.amount : 0;
  const total = q.total + shipping;

  useEffect(() => {
    const pin = address.pincode;
    if (!/^[1-9]\d{5}$/.test(pin)) return setFee(null);
    let live = true;
    api<{ serviceable: boolean; fee: number; message: string }>(`/api/delivery/${pin}`).then((r) => live && setFee({ pin, amount: r.fee, message: r.message, ok: r.serviceable }), () => live && setFee(null));
    return () => { live = false; };
  }, [address.pincode]);
  useEffect(() => { if (mockSession) mock.current?.showModal(); else mock.current?.close(); }, [mockSession]);

  async function change(run: () => Promise<unknown>) {
    setBusy(true);
    try { await run(); router.refresh(); } catch (e) { say((e as ApiError).message, "error"); } finally { setBusy(false); }
  }

  async function collect(session: Session, who: { name: string; email: string; phone: string }): Promise<Proof | null> {
    if (session.provider === "mock") return new Promise((ok) => { settle.current = ok; setMockSession(session); });
    await loadRazorpay();
    return new Promise((ok) => {
      new (window as unknown as RazorpayWindow).Razorpay({
        key: session.keyId, amount: session.amount, currency: session.currency, order_id: session.providerOrderId, name: "Shri Sonawala Jewellers", description: "Hallmarked jewellery",
        prefill: { name: who.name, email: who.email, contact: who.phone }, theme: { color: "#004149" },
        handler: (r: { razorpay_payment_id: string; razorpay_signature: string }) => ok({ providerPaymentId: r.razorpay_payment_id, signature: r.razorpay_signature }),
        modal: { ondismiss: () => ok(null) },
      }).open();
    });
  }

  async function pay(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const who = { name: String(f.get("name")), email: String(f.get("email")), phone: String(f.get("phone")) };
    setBusy(true); setError(""); setBad({});
    key.current ||= crypto.randomUUID();
    try {
      const items = q.lines.map((l) => ({ sku: l.sku, name: l.name, price: l.price, quantity: l.quantity }));
      track("begin_checkout", items);
      const order = await api<PlacedOrder>("/api/checkout", "POST", { idempotencyKey: key.current, ...who, fulfilment: mode, paymentMethod: cod && mode === "DELIVERY" ? method : "ONLINE", address: mode === "DELIVERY" ? address : undefined, saveAddress: f.get("save") === "on", expectedTotal: total });
      const done = `/order/${order.number}?t=${order.accessToken}`;
      if (order.session) {
        const proof = await collect(order.session, who);
        if (!proof) { setError("The payment was not completed. Your pieces are held for 30 minutes, so you can try again."); return; }
        await api("/api/checkout/verify", "POST", { providerOrderId: order.session.providerOrderId, ...proof });
      }
      track("purchase", items, { transaction_id: order.number });
      router.push(done);
      router.refresh();
    } catch (err) {
      const x = err as ApiError;
      setError(x.message);
      setBad(x.details && x.code === "INVALID_INPUT" ? x.details : {});
      // A changed bag, total or closed order is a new attempt; a lost connection is not.
      if (x.code !== "OFFLINE") key.current = "";
      if (["OUT_OF_STOCK", "TOTAL_CHANGED", "COUPON_INVALID", "EMPTY_CART"].includes(x.code)) router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function mockOutcome(outcome: "success" | "failure") {
    try {
      const proof = await api<Proof>("/api/dev/mock-payment", "POST", { providerOrderId: mockSession!.providerOrderId, outcome });
      settle.current?.(proof);
    } catch {
      settle.current?.(null);
    }
    setMockSession(null);
  }

  const set = (k: keyof typeof address) => ({ value: address[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setAddress({ ...address, [k]: e.target.value }) });
  const option = (on: boolean) => cx("flex cursor-pointer flex-col gap-1 rounded-md p-2 lg:p-3", on ? "border-2 border-primary bg-low [margin:-1px]" : "border border-line bg-bright hover:border-primary");
  const blocked = busy || q.hasProblem || payments === "unavailable" || (mode === "DELIVERY" && fee !== null && !fee.ok);

  return (
    <form onSubmit={pay} className="grid items-start gap-3 lg:grid-cols-12 lg:gap-6">
      <div className="flex flex-col gap-3 lg:col-span-7 lg:gap-4">
        {q.lines.map((l) => (
          <article key={l.id} className={cx(card, "flex items-center justify-between gap-3 p-3 lg:p-4")}>
            <div className="flex min-w-0 items-center gap-2 lg:gap-3">
              <Link href={`/products/${l.slug}`} className="shrink-0"><Image src={l.image} alt={l.name} width={80} height={80} className="h-16 w-16 rounded-md object-cover lg:h-20 lg:w-20" /></Link>
              <div className="flex min-w-0 flex-col lg:gap-1">
                <span className={cx("text-label-sm", l.metal === "SILVER_925" ? "text-gold" : "text-primary")}>{l.purityLabel} • {l.weight}{l.variantLabel !== "One size" && ` • Size ${l.variantLabel}`}</span>
                <h2 className="text-title-md"><Link href={`/products/${l.slug}`} className="hover:text-primary"><span className="lg:hidden">{l.shortName}</span><span className="hidden lg:inline">{l.name}</span></Link></h2>
                <span className="hidden font-mono text-mono-sm tabular-nums text-muted lg:inline">SKU: {l.sku}</span>
                <span className="text-title-md tabular-nums lg:hidden">{inr(l.lineTotal)}</span>
                {l.problem && <span role="alert" className="text-label-sm text-danger">{l.problem}</span>}
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              <span className="hidden text-title-lg tabular-nums lg:inline">{inr(l.lineTotal)}</span>
              {l.compareAt && <span className="hidden text-label-md tabular-nums text-muted line-through lg:inline">{inr(l.compareAt * l.quantity)}</span>}
              <div className="flex items-center rounded-full border border-line">
                <button type="button" disabled={busy} aria-label={l.quantity === 1 ? `Remove ${l.name}` : `One fewer ${l.name}`} onClick={() => change(() => api(`/api/cart/items/${l.id}`, "PATCH", { quantity: l.quantity - 1 }))} className="flex h-7 w-8 items-center justify-center rounded-l-full text-muted hover:text-primary"><Icon name={l.quantity === 1 ? "delete" : "remove"} size={14} /></button>
                <span aria-label="Quantity" className="min-w-5 text-center font-mono text-mono-sm">{l.quantity}</span>
                <button type="button" disabled={busy || l.quantity >= l.available} aria-label={`One more ${l.name}`} onClick={() => change(() => api(`/api/cart/items/${l.id}`, "PATCH", { quantity: l.quantity + 1 }))} className="flex h-7 w-8 items-center justify-center rounded-r-full text-muted hover:text-primary disabled:opacity-40"><Icon name="add" size={14} /></button>
              </div>
            </div>
          </article>
        ))}

        <section className={cx(card, "flex flex-col gap-2 p-3 lg:gap-3 lg:p-4")}>
          <h2 className="text-title-md lg:text-title-lg"><span className="lg:hidden">Delivery or Showroom Pickup</span><span className="hidden lg:inline">Choose Delivery or Bhaironath Pickup</span></h2>
          <div className="grid gap-2 lg:grid-cols-2 lg:gap-3">
            <label className={option(mode === "DELIVERY")}><span className="flex items-center justify-between"><span className="text-body-md lg:text-title-md">Insured Home Delivery</span><input type="radio" name="fulfilment" checked={mode === "DELIVERY"} onChange={() => setMode("DELIVERY")} /></span><span className="hidden text-body-md text-muted lg:block">Sequel / BlueDart insured courier • {shipping ? inr(shipping) : "Free"}</span></label>
            <label className={option(mode === "PICKUP")}><span className="flex items-center justify-between"><span className="text-body-md lg:text-title-md">Bhaironath <span className="hidden lg:inline">Showroom </span>Pickup</span><input type="radio" name="fulfilment" checked={mode === "PICKUP"} onChange={() => setMode("PICKUP")} /></span><span className="hidden text-body-md text-muted lg:block">Ready in 2 hrs at K-45/9, Varanasi</span></label>
          </div>
          <p className="text-body-md text-primary">{mode === "PICKUP" ? "Your parcel will be reserved at K-45/9 Bhaironath Showroom for 48 hours." : "Tamper-evident insured parcel with BIS hallmark certificate & Banarasi velvet box."}</p>
        </section>

        <section className={cx(card, "flex flex-col gap-3 p-3 lg:p-4")}>
          <div className="flex items-center justify-between"><h2 className="text-title-md lg:text-title-lg">Your Details</h2>{!user && <Link href="/login?next=/bag" className="text-label-sm text-primary hover:underline">Sign in for saved addresses</Link>}</div>
          <div className="grid gap-3 lg:grid-cols-3">
            <Field label="Full name" error={bad.name}><Input name="name" required autoComplete="name" defaultValue={user?.name} /></Field>
            <Field label="Email" error={bad.email}><Input name="email" type="email" required autoComplete="email" defaultValue={user?.email} /></Field>
            <Field label="Mobile" error={bad.phone}><Input name="phone" type="tel" required autoComplete="tel" placeholder="+91" defaultValue={user?.phone ?? ""} /></Field>
          </div>
          {mode === "DELIVERY" && (
            <>
              {addresses.length > 0 && (
                <Field label="Saved addresses"><select className="rounded-full border border-line bg-low px-4 py-2 text-body-md" onChange={(e) => { const a = addresses.find((x) => x.id === e.target.value); setAddress({ line1: a?.line1 ?? "", line2: a?.line2 ?? "", city: a?.city ?? "", state: a?.state ?? "", pincode: a?.pincode ?? "" }); }}>{addresses.map((a) => <option key={a.id} value={a.id}>{a.line1}, {a.city} {a.pincode}</option>)}<option value="">Use a new address</option></select></Field>
              )}
              <Field label="Address" error={bad["address.line1"]}><Input required autoComplete="address-line1" placeholder="House number and street" {...set("line1")} /></Field>
              <Field label="Landmark or area (optional)"><Input autoComplete="address-line2" {...set("line2")} /></Field>
              <div className="grid gap-3 lg:grid-cols-3">
                <Field label="PIN code" error={bad["address.pincode"] ?? (fee && !fee.ok ? fee.message : undefined)} hint={fee?.ok ? fee.message.replace(/^Same-day.*/, "We deliver to this PIN code") : undefined}><Input required inputMode="numeric" maxLength={6} autoComplete="postal-code" {...set("pincode")} /></Field>
                <Field label="City" error={bad["address.city"]}><Input required autoComplete="address-level2" {...set("city")} /></Field>
                <Field label="State" error={bad["address.state"]}><Input required autoComplete="address-level1" {...set("state")} /></Field>
              </div>
              {user && <label className="flex items-center gap-2 text-body-md"><input type="checkbox" name="save" className="rounded-sm" /> Save this address to my account</label>}
            </>
          )}
        </section>
      </div>

      <aside className={cx(card, "flex flex-col gap-3 p-3 lg:sticky lg:top-24 lg:col-span-5 lg:gap-4 lg:p-6")}>
        <h2 className="hidden text-title-lg lg:block">Order Summary</h2>
        {q.coupon ? (
          <div className="flex items-center justify-between gap-2"><p className={cx("text-label-sm", q.coupon.problem ? "text-danger" : "text-success")}>{q.coupon.problem ?? `${q.coupon.code} applied: ${q.coupon.description}`}</p><button type="button" disabled={busy} onClick={() => change(() => api("/api/cart/coupon", "DELETE"))} className="text-label-sm text-primary underline">Remove</button></div>
        ) : (
          <div className="flex items-center gap-2">
            <input value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (code.trim()) void change(() => api("/api/cart/coupon", "POST", { code })); } }} aria-label="Promo code" placeholder="Enter code (try KASHI15)" className="min-w-0 flex-1 rounded-full border border-line bg-low px-4 py-2 font-mono text-mono-md focus:border-primary focus:ring-0" />
            <button type="button" disabled={busy || !code.trim()} onClick={() => change(() => api("/api/cart/coupon", "POST", { code }))} className={cx(btn.outline, "px-4 py-2 text-label-md")}>Apply</button>
          </div>
        )}
        <dl className="flex flex-col gap-2 border-t border-line pt-3 text-body-md">
          <div className="flex justify-between"><dt className="text-muted">Subtotal ({q.itemCount} {q.itemCount === 1 ? "item" : "items"})</dt><dd className="font-mono text-mono-md tabular-nums">{inr(q.subtotal)}</dd></div>
          {q.discount > 0 && <div className="flex justify-between"><dt className="text-muted">Discount ({q.coupon?.code})</dt><dd className="font-mono text-mono-md tabular-nums text-success">−{inr(q.discount)}</dd></div>}
          <div className="flex justify-between"><dt className="text-muted">Insured Shipping</dt><dd className="text-label-md text-success">{shipping ? inr(shipping) : "Free"}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">3% Jewellery GST</dt><dd className="text-label-md">Included</dd></div>
          <div className="flex justify-between border-t border-line pt-3 text-title-lg"><dt>Payable Total</dt><dd className="tabular-nums">{inr(total)}</dd></div>
        </dl>
        {cod && mode === "DELIVERY" && (
          <fieldset className="flex flex-col gap-2 text-body-md"><legend className="mb-1 text-label-sm text-muted">Payment</legend>
            <label className="flex items-center gap-2"><input type="radio" name="method" checked={method === "ONLINE"} onChange={() => setMethod("ONLINE")} /> UPI, card or net banking</label>
            <label className="flex items-center gap-2"><input type="radio" name="method" checked={method === "COD"} onChange={() => setMethod("COD")} /> Cash on delivery</label>
          </fieldset>
        )}
        {error && <Notice tone="error">{error}</Notice>}
        {payments === "unavailable" && <Notice tone="error">Online payment is not available right now. Please call the showroom to order.</Notice>}
        <button type="submit" disabled={blocked} className={cx(btn.primary, "w-full py-3 text-label-lg")}>{busy ? "Please wait…" : method === "COD" && cod && mode === "DELIVERY" ? `Place Order — ${inr(total)}` : `Pay ${inr(total)} via UPI / Card`}</button>
        <p className="text-center text-label-md font-normal text-muted">Accepts UPI, Visa, Mastercard, RuPay &amp; Net Banking</p>
      </aside>

      <dialog ref={mock} onCancel={() => { settle.current?.(null); setMockSession(null); }} aria-labelledby="mock-title" className="w-full max-w-md rounded-lg border border-line bg-bright p-6">
        <div className="flex flex-col gap-3">
          <span className="self-start rounded-full bg-amber px-3 py-1 text-label-sm text-accent-ink">Development only</span>
          <h2 id="mock-title" className="font-serif text-headline-md">Simulated Payment</h2>
          <p className="text-body-md text-muted">No Razorpay keys are set, so no money moves. Choose an outcome to test the rest of the checkout.</p>
          <p className="text-title-lg tabular-nums">{mockSession && inr(mockSession.amount)}</p>
          <button type="button" onClick={() => mockOutcome("success")} className={cx(btn.primary, "py-3 text-label-lg")}>Simulate Successful Payment</button>
          <button type="button" onClick={() => mockOutcome("failure")} className={cx(btn.outline, "py-3 text-label-lg")}>Simulate Declined Payment</button>
        </div>
      </dialog>
    </form>
  );
}

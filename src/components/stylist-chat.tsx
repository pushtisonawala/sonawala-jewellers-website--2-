"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./icon";
import { AddToBag } from "./shop-buttons";
import { btn, cx } from "./ui";
import type { StylistAnswer } from "@/server/services/ai";
import type { ProductCard } from "@/server/services/catalogue";
import { api, ApiError } from "@/lib/api";
import { inr } from "@/lib/format";

type Message = { role: "user" | "assistant"; text: string; products: ProductCard[]; mode?: "ai" | "catalogue" };
const METALS = [{ label: "22K Hallmarked Gold", say: "22K gold" }, { label: "Kundan & Polki", say: "Kundan" }, { label: "18K Diamond", say: "18K diamond" }, { label: "925 Sterling Silver", say: "925 silver" }];
const OCCASIONS = [
  { label: "Varanasi Wedding", short: "Wedding", ask: (m: string) => `Show me ${m} pieces for a Varanasi wedding` },
  { label: "Festive & Puja", short: "Festive", ask: (m: string) => `Suggest ${m} jewellery for a festive puja` },
  { label: "Daily 18K", short: "Daily 18K", ask: () => "Suggest a lightweight 18K diamond pendant for daily wear" },
  { label: "Gifting", short: "Gifting", ask: (m: string) => `What are good ${m} gifting ideas?` },
];

function Pieces({ products }: { products: ProductCard[] }) {
  if (!products.length) return null;
  return (
    <div className="grid gap-2 lg:grid-cols-3 lg:gap-3">
      {products.map((p) => (
        <article key={p.id} className="flex items-center gap-2 overflow-hidden rounded-lg border border-line bg-bright p-2 lg:flex-col lg:items-stretch lg:gap-0 lg:bg-low lg:p-0">
          <Link href={`/products/${p.slug}`} className="relative block h-16 w-16 shrink-0 overflow-hidden rounded-md lg:aspect-square lg:h-auto lg:w-full lg:rounded-none"><Image src={p.image} alt={p.imageAlt} fill sizes="(min-width:1024px) 250px, 64px" className="object-cover" /></Link>
          <div className="flex min-w-0 flex-1 flex-col justify-between gap-1 lg:p-3">
            <div><h3 className="text-title-md"><Link href={`/products/${p.slug}`} className="hover:text-primary">{p.shortName}</Link></h3><span className="font-mono text-mono-sm tabular-nums text-muted">{p.metalShort} • {p.weight} • {inr(p.price)}</span></div>
            <div className="flex items-center gap-1 pt-1 lg:[&>*]:flex-1">
              {p.tryOnAsset ? <Link href={`/try-on?piece=${p.slug}`} className={cx(btn.outline, "px-3 py-1 text-label-sm")}>Try On</Link> : <Link href={`/products/${p.slug}`} className={cx(btn.outline, "px-3 py-1 text-label-sm")}>View</Link>}
              <AddToBag product={p} label="Add" done="Added" className="px-3 py-1 text-label-sm" />
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export function StylistChat({ history, live, rate, opening }: { history: Message[]; live: boolean; rate: string; opening: ProductCard[] }) {
  const [messages, setMessages] = useState(history);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [metal, setMetal] = useState(0);
  const [occasion, setOccasion] = useState(0);
  const feed = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) return;
    const f = feed.current!;
    if (f.scrollHeight > f.clientHeight + 4) f.scrollTo({ top: f.scrollHeight, behavior: "smooth" });
    else f.lastElementChild?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [messages, busy]);

  async function ask(message: string) {
    message = message.trim();
    if (busy || message.length < 2) return;
    moved.current = true;
    setBusy(true); setError(""); setText("");
    setMessages((m) => [...m, { role: "user", text: message, products: [] }]);
    try {
      const a = await api<StylistAnswer>("/api/ai/chat", "POST", { message });
      setMessages((m) => [...m, { role: "assistant", ...a }]);
    } catch (e) {
      setError((e as ApiError).message);
      setText(message);
      setMessages((m) => m.slice(0, -1));
    } finally {
      setBusy(false);
    }
  }
  const pick = (i: number) => { setOccasion(i); void ask(OCCASIONS[i].ask(METALS[metal].say)); };
  const label = (mode?: string) => (
    <div className="flex items-center gap-1"><span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-accent text-accent-ink lg:h-7 lg:w-7"><Icon name="auto_awesome" size={14} /></span><span className="text-label-sm text-primary lg:text-label-md">{mode === "catalogue" ? "Sonawala Catalogue Match" : <><span className="lg:hidden">Sonawala AI</span><span className="hidden lg:inline">Sonawala AI Stylist</span></>} • <span className="lg:hidden">22K Rate: {rate}</span><span className="hidden lg:inline">Priced at {rate} (22K)</span></span></div>
  );
  const occasionButtons = (mobile: boolean) => OCCASIONS.map((o, i) => (
    <button key={o.label} type="button" disabled={busy} onClick={() => pick(i)} className={cx("shrink-0 rounded-full border px-3 py-1 text-label-sm transition-colors", i === occasion ? "border-primary bg-primary text-white" : cx("border-line hover:border-primary", mobile ? "bg-bright" : "bg-low"))}>{mobile ? o.short : o.label}</button>
  ));

  return (
    <>
      <div className="no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-line bg-low px-4 py-2 lg:hidden">{occasionButtons(true)}</div>
      <main id="main" className="mx-auto grid w-full max-w-7xl flex-1 gap-6 lg:grid-cols-12 lg:px-6 lg:py-6">
        <aside className="hidden lg:col-span-4 lg:block">
          <div className="flex flex-col gap-3 rounded-lg border border-line bg-bright p-4">
            <div><h1 className="font-serif text-headline-md">Curate Your Look</h1><p className="text-body-md text-muted">Tailored recommendations priced at today&apos;s Varanasi 22K &amp; 18K rates.</p></div>
            <div className="flex flex-col gap-1"><span className="text-label-md">Occasion</span><div className="flex flex-wrap gap-1">{occasionButtons(false)}</div></div>
            <div className="flex flex-col gap-1"><span className="text-label-md">Preferred Metal &amp; Craft</span><div className="grid grid-cols-2 gap-1">{METALS.map((m, i) => <button key={m.label} type="button" aria-pressed={i === metal} onClick={() => setMetal(i)} className={cx("rounded-md border px-2 py-1 text-left text-label-sm", i === metal ? "border-primary bg-low text-primary" : "border-line bg-bright text-muted hover:border-primary")}>{m.label}</button>)}</div></div>
            <div className="flex items-center justify-between rounded-md border border-line bg-low p-3"><div><span className="text-label-sm text-muted">Private Styling</span><p className="text-title-md">Bhaironath Showroom</p></div><Link href="/showroom#book" className={cx(btn.accent, "px-3 py-1 text-label-sm")}>Book Visit</Link></div>
          </div>
        </aside>
        <section aria-label="Conversation" className="flex flex-col justify-between overflow-hidden lg:col-span-8 lg:h-[797px] lg:rounded-lg lg:border lg:border-line lg:bg-bright">
          <div ref={feed} aria-live="polite" className="flex flex-1 flex-col gap-3 px-4 py-4 lg:gap-4 lg:overflow-y-auto lg:p-6">
            <div className="flex flex-col gap-2 lg:gap-3">
              {label(live ? "ai" : "catalogue")}
              <p className="max-w-2xl text-body-md text-muted">For a Banarasi silk saree, warm 22K Kundan with Meenakari pairs beautifully. {opening.length ? "Here are handcrafted pieces currently ready at our Bhaironath showroom. Tell me your occasion and budget for something closer:" : "Tell me your occasion and budget."}</p>
              <Pieces products={opening} />
            </div>
            {messages.map((m, i) => m.role === "user" ? (
              <div key={i} className="max-w-[85%] self-end rounded-lg bg-primary px-3 py-2 text-white lg:max-w-lg lg:px-4 lg:py-3"><p className="whitespace-pre-wrap break-words text-body-md">{m.text}</p></div>
            ) : (
              <div key={i} className="flex flex-col gap-2 lg:gap-3">{label(m.mode)}<p className="max-w-2xl whitespace-pre-line text-body-md text-muted">{m.text}</p><Pieces products={m.products} /></div>
            ))}
            {busy && <p className="text-body-md text-muted">Looking through the catalogue…</p>}
            {error && <p role="alert" className="rounded-md bg-danger-soft px-3 py-2 text-body-md text-danger-ink">{error}</p>}
            {messages.length > 0 && !busy && <button type="button" onClick={async () => { await api("/api/ai/chat", "DELETE").catch(() => null); setMessages([]); setError(""); }} className="self-start text-label-sm text-muted underline">Clear conversation</button>}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); void ask(text); }} className="sticky bottom-0 flex items-center gap-1 border-t border-line bg-bright px-4 py-2 lg:static lg:gap-3 lg:bg-low lg:p-4">
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={600} aria-label="Ask the stylist" placeholder="Ask about 22K gold weight, bridal sets, or gifting under ₹20,000..." className="min-w-0 flex-1 rounded-full border border-line bg-low px-4 py-2 text-body-md placeholder:text-muted focus:border-primary focus:ring-0 lg:bg-bright" />
            <button type="submit" disabled={busy} aria-label="Ask Stylist" className={cx(btn.primary, "h-10 w-10 shrink-0 gap-1 text-label-md lg:h-auto lg:w-auto lg:px-6 lg:py-2")}><span className="hidden lg:inline">Ask Stylist</span><Icon name="send" /></button>
          </form>
        </section>
      </main>
    </>
  );
}

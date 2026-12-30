"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "./icon";
import { btn, cx } from "./ui";
import type { StylistAnswer } from "@/server/services/ai";
import { api, ApiError } from "@/lib/api";

const PROMPTS = [
  { ask: "Bridal Kundan under ₹1.5L", short: "Bridal Kundan" },
  { ask: "925 Silver Gift under ₹3,500", short: "Gift under ₹3,500" },
  { ask: "Daily 18K Diamond Pendant", short: "Daily 18K" },
];

export function StylistCard({ live, opening }: { live: boolean; opening: string }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<StylistAnswer | null>(null);
  const [error, setError] = useState("");

  async function ask(message: string) {
    if (busy || message.trim().length < 2) return;
    setBusy(true);
    setError("");
    try {
      setAnswer(await api<StylistAnswer>("/api/ai/chat", "POST", { message, compact: true }));
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section aria-label="AI jewellery stylist" className="flex flex-col gap-2 rounded-lg border border-line bg-bright p-4 lg:gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-accent text-accent-ink"><Icon name="auto_awesome" size={16} /></span>
          <div>
            <h2 className="text-title-md"><span className="lg:hidden">Sonawala AI Stylist</span><span className="hidden lg:inline">Sonawala AI Jewellery Stylist</span></h2>
            <p className="text-label-md text-muted"><span className="lg:hidden">Tap an occasion for instant matches</span><span className="hidden lg:inline">Instant picks by occasion, metal &amp; budget</span></p>
          </div>
        </div>
        <span className="hidden font-mono text-mono-sm text-primary lg:inline">{live ? "AI Live" : "Catalogue Match"}</span>
      </div>
      <div className="flex flex-wrap gap-1 lg:gap-2">
        {PROMPTS.map((p) => (
          <button key={p.ask} type="button" disabled={busy} onClick={() => ask(p.ask)} className="rounded-full border border-line bg-low px-3 py-1 text-label-sm hover:border-primary disabled:opacity-60"><span className="lg:hidden">{p.short}</span><span className="hidden lg:inline">{p.ask}</span></button>
        ))}
      </div>
      <form className="hidden items-center gap-2 lg:flex" onSubmit={(e) => { e.preventDefault(); void ask(text); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={600} aria-label="Describe what you are looking for" placeholder="Ask e.g. '22K gold jhumkas for sister wedding'..." className="flex-1 rounded-full border border-line bg-low px-4 py-2 text-body-md placeholder:text-muted focus:border-primary focus:ring-0" />
        <button type="submit" disabled={busy} className={cx(btn.primary, "px-4 py-2 text-label-md")}>Match</button>
      </form>
      <div aria-live="polite" className={cx("rounded-md px-3 py-2 text-body-md", error ? "bg-danger-soft text-danger-ink" : "bg-tint text-primary")}>
        {busy ? "Looking through the catalogue…" : error || (answer ? (
          <>{answer.mode === "ai" ? "AI Pick: " : "Our match: "}{answer.text}{" "}
            {answer.products.map((p) => <Link key={p.id} href={`/products/${p.slug}`} className="mr-2 whitespace-nowrap font-bold underline">View {p.shortName}</Link>)}
            <Link href="/stylist" className="whitespace-nowrap underline">Continue with the stylist</Link></>
        ) : opening || "Tell us the occasion and your budget.")}
      </div>
    </section>
  );
}

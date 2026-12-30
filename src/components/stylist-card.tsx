"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "./icon";
import { cx } from "./ui";
import type { StylistAnswer } from "@/server/services/ai";
import { api, ApiError } from "@/lib/api";

const PROMPTS = ["Bridal Kundan under ₹1.5L", "Silver gift under ₹5,000", "Diamond pendant for daily wear"];

export function StylistCard() {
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
    <section aria-label="AI jewellery stylist" className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <div><h2 className="font-display text-headline-md lg:text-headline-lg">Not sure what to pick?</h2><p className="mt-1 text-body-md text-muted">Tell our AI stylist the occasion and your budget.</p></div>
      <form className="flex items-center rounded-md border border-ink/25 bg-white pl-4 focus-within:border-primary" onSubmit={(e) => { e.preventDefault(); void ask(text); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={600} aria-label="Describe what you are looking for" placeholder="Jhumkas for my sister's wedding" className="h-14 min-w-0 flex-1 border-0 bg-transparent p-0 text-body-md placeholder:text-muted focus:ring-0" />
        <button type="submit" disabled={busy} aria-label="Ask the stylist" className="inline-flex h-14 w-14 shrink-0 items-center justify-center text-primary disabled:opacity-50"><Icon name="send" size={22} /></button>
      </form>
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 lg:mx-0 lg:px-0">
        {PROMPTS.map((p) => <button key={p} type="button" disabled={busy} onClick={() => ask(p)} className="shrink-0 rounded-full border border-line px-4 py-2.5 text-label-md hover:border-primary disabled:opacity-60">{p}</button>)}
      </div>
      <div aria-live="polite" className={cx("text-body-md", error ? "text-danger" : (busy || answer) && "rounded-md bg-low p-4")}>
        {busy ? "Looking through the catalogue…" : error || (answer && (
          <>{answer.text}
            <span className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-label-md text-primary">{answer.products.map((p) => <Link key={p.id} href={`/products/${p.slug}`} className="underline">{p.shortName}</Link>)}<Link href="/stylist" className="underline">Continue with the stylist</Link></span></>
        ))}
      </div>
    </section>
  );
}

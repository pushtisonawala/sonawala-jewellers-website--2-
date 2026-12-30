"use client";
import { useState } from "react";
import { btn, cx, field, Notice } from "./ui";
import { api, ApiError } from "@/lib/api";
import { SLOTS } from "@/lib/brand";

export function BookingForm({ days, productId, name, phone, label = "Confirm Bhaironath Try-On" }: { days: { value: string; label: string }[]; productId?: string; name?: string; phone?: string | null; label?: string }) {
  const [s, set] = useState<{ busy?: boolean; error?: string; done?: { day: string; slot: string } }>({});
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    set({ busy: true });
    try {
      set({ done: await api("/api/appointments", "POST", { ...Object.fromEntries(new FormData(e.currentTarget)), productId }) });
    } catch (x) {
      set({ error: (x as ApiError).message });
    }
  }
  if (s.done) return <Notice>Your visit is requested for {s.done.day}, {s.done.slot}. The showroom will call to confirm.</Notice>;
  return (
    <form onSubmit={send} className="flex flex-col gap-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <input name="name" required aria-label="Your name" placeholder="Your Name" autoComplete="name" defaultValue={name} className={field} />
        <input name="phone" type="tel" required aria-label="Mobile number" placeholder="+91 Mobile" autoComplete="tel" defaultValue={phone ?? ""} className={cx(field, "font-mono")} />
        <select name="date" aria-label="Preferred day" className={cx(field, "pr-9")}>{days.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}</select>
        <select name="slot" aria-label="Preferred slot" className={cx(field, "pr-9")}>{SLOTS.map((x) => <option key={x}>{x}</option>)}</select>
      </div>
      {s.error && <Notice tone="error">{s.error}</Notice>}
      <button disabled={s.busy} className={cx(btn.accent, "w-full py-3 text-label-lg")}>{s.busy ? "Sending…" : label}</button>
    </form>
  );
}

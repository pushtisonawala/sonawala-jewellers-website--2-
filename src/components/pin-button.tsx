"use client";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./icon";
import { btn, cx } from "./ui";
import { api, ApiError } from "@/lib/api";
import { readPin, savePin } from "@/lib/pin";

/** Remembers where to deliver, and says at once whether we can. */
export function PinButton() {
  const box = useRef<HTMLDialogElement>(null);
  const [pin, setPin] = useState("");
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { const p = readPin(); setPin(p); setText(p); }, []);
  async function check(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api<{ serviceable: boolean; message: string }>(`/api/delivery/${encodeURIComponent(text.trim() || "0")}`);
      setMsg({ ok: r.serviceable, text: r.message });
      if (r.serviceable) { savePin(text.trim()); setPin(text.trim()); }
    } catch (err) {
      setMsg({ ok: false, text: (err as ApiError).message });
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button type="button" onClick={() => box.current?.showModal()} className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap text-label-sm hover:text-primary"><Icon name="location_on" size={17} className="text-primary" />{pin ? `Deliver to ${pin}` : "Enter PIN code"}</button>
      <dialog ref={box} aria-label="Delivery PIN code" onClick={(e) => { if (e.target === e.currentTarget) box.current?.close(); }} className="w-full max-w-sm rounded-lg bg-white p-0 max-lg:mx-0 max-lg:mb-0 max-lg:mt-auto max-lg:max-w-none max-lg:rounded-b-none">
        <form onSubmit={check} className="flex flex-col gap-4 p-5">
          <div className="flex items-center justify-between"><h2 className="text-title-lg">Where should we deliver?</h2><button type="button" aria-label="Close" onClick={() => box.current?.close()} className="-m-2 p-2"><Icon name="close" size={22} /></button></div>
          <input value={text} onChange={(e) => setText(e.target.value)} inputMode="numeric" maxLength={6} aria-label="PIN code" placeholder="6-digit PIN code" className="h-12 w-full rounded-md border border-line px-3 text-body-md focus:border-primary focus:ring-1 focus:ring-primary" />
          {msg && <p role="status" className={cx("text-body-md", msg.ok ? "text-success" : "text-danger")}>{msg.text}</p>}
          <button disabled={busy} className={cx(btn.primary, "py-3.5 text-label-lg")}>Check delivery</button>
        </form>
      </dialog>
    </>
  );
}

"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { btn, cx, Notice } from "./ui";
import { api, ApiError } from "@/lib/api";

type Props = {
  url: string; method?: string; submit: string; done?: string; children: ReactNode; className?: string; button?: string;
  /** Field names to send as numbers, rupees (converted to paise), booleans (checkboxes) or null when blank. */
  numbers?: string[]; rupees?: string[]; checks?: string[]; nullable?: string[]; extra?: Record<string, unknown>;
  redirect?: string; reset?: boolean; confirm?: string;
};

/** A form that posts JSON to our API and shows the result. */
export function ApiForm({ url, method = "POST", submit, done, children, className, button, numbers = [], rupees = [], checks = [], nullable = [], extra, redirect, reset, confirm: ask }: Props) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [state, setState] = useState<{ busy?: boolean; error?: string; ok?: boolean }>({});
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (ask && !window.confirm(ask)) return;
    const data: Record<string, unknown> = { ...extra };
    new FormData(e.currentTarget).forEach((v, k) => { data[k] = v; });
    for (const k of checks) data[k] = data[k] === "on";
    for (const k of [...numbers, ...rupees]) {
      const s = String(data[k] ?? "").replace(/[₹,\s]/g, "");
      data[k] = s === "" ? null : Math.round(Number(s) * (rupees.includes(k) ? 100 : 1));
    }
    for (const k of nullable) if (data[k] === "") data[k] = null;
    setState({ busy: true });
    try {
      await api(url, method, data);
      setState({ ok: true });
      if (reset) form.current?.reset();
      if (redirect) router.push(redirect);
      router.refresh();
    } catch (err) {
      setState({ error: (err as ApiError).message });
    }
  }
  return (
    <form ref={form} onSubmit={send} className={cx("flex flex-col gap-3", className)}>
      {children}
      {state.error && <Notice tone="error">{state.error}</Notice>}
      {state.ok && done && <Notice>{done}</Notice>}
      <button type="submit" disabled={state.busy} className={button ?? cx(btn.primary, "self-start px-6 py-2 text-label-lg")}>{state.busy ? "Please wait…" : submit}</button>
    </form>
  );
}

/** One button, one API call. */
export function ActionButton({ url, method = "POST", body, children, className, confirm: ask, redirect }: { url: string; method?: string; body?: unknown; children: ReactNode; className: string; confirm?: string; redirect?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run() {
    if (ask && !window.confirm(ask)) return;
    setBusy(true);
    setError("");
    try {
      await api(url, method, body);
      if (redirect) router.push(redirect);
      router.refresh();
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button type="button" disabled={busy} onClick={run} className={className}>{children}</button>
      {error && <span role="alert" className="max-w-60 text-right text-label-md text-danger">{error}</span>}
    </span>
  );
}

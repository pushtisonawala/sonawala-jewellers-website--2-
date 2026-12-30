"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Icon } from "./icon";

export function RefreshRate({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [checked, setChecked] = useState(false);
  const run = () => start(() => { router.refresh(); setChecked(true); setTimeout(() => setChecked(false), 3000); });
  if (compact) return <button type="button" onClick={run} className="text-label-sm text-accent underline">{busy ? "Checking" : checked ? "Up to date" : "Live"}</button>;
  return (
    <button type="button" onClick={run} disabled={busy} className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-label-sm text-white transition-colors hover:bg-accent hover:text-accent-ink">
      <Icon name="refresh" size={13} /> {busy ? "Checking…" : checked ? "Up to Date" : "Refresh Rate"}
    </button>
  );
}

"use client";
import { ApiForm } from "../api-form";
import { btn, cx } from "../ui";
import type { Rates } from "@/lib/pricing";

const FIELDS = [["gold24k", "24K (999)"], ["gold22k", "22K (916)"], ["gold18k", "18K Gold"], ["silver925", "925 Silver"]] as const;
export function RatesForm({ rates, editable }: { rates: Rates; editable: boolean }) {
  const inputs = (
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">{FIELDS.map(([k, label]) => <label key={k} className="flex flex-col gap-1"><span className="text-label-sm text-muted">{label}</span><input key={rates[k]} name={k} required readOnly={!editable} inputMode="decimal" defaultValue={"₹" + (rates[k] / 100).toLocaleString("en-IN")} className="w-full rounded-md border border-line bg-low px-2 py-1 font-mono text-mono-md tabular-nums focus:border-primary focus:ring-0" /></label>)}</div>
  );
  if (!editable) return inputs;
  return <ApiForm url="/api/admin/rates" method="PUT" rupees={FIELDS.map((f) => f[0])} submit="Save Rates" done="Saved. Every live-priced piece now uses these rates." confirm="This changes the price of every live-rate piece on the storefront. Save these rates?" button={cx(btn.primary, "self-start px-4 py-1 text-label-sm")}>{inputs}</ApiForm>;
}

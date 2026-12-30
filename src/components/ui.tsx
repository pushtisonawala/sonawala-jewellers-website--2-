import type { ComponentProps, ReactNode } from "react";
import { Icon } from "./icon";

/** Shared class names, so every button and field stays consistent. */
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
const base = "inline-flex items-center justify-center rounded-md text-center transition-colors disabled:cursor-not-allowed disabled:opacity-60";
export const btn = {
  primary: `${base} bg-primary text-white hover:bg-primary-soft`,
  outline: `${base} border border-primary bg-transparent text-primary hover:bg-tint`,
  accent: `${base} bg-accent text-accent-ink hover:bg-amber`,
  quiet: `${base} border border-line bg-bright text-ink hover:border-primary`,
  danger: `${base} border border-danger bg-bright text-danger hover:bg-danger-soft`,
};
export const field = "w-full rounded-md border border-line bg-bright px-3 py-3 text-body-md lg:py-2.5 text-ink placeholder:text-muted focus:border-primary focus:ring-1 focus:ring-primary";
export const area = field;
export const card = "rounded-lg border border-line bg-bright";

export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cx("flex flex-col gap-1", className)}>
      <span className="text-label-md">{label}</span>
      {children}
      {error ? <span role="alert" className="text-body-md text-danger">{error}</span> : hint ? <span className="text-label-md font-normal text-muted">{hint}</span> : null}
    </label>
  );
}
export const Input = ({ className, ...p }: ComponentProps<"input">) => <input {...p} className={cx(field, className)} />;

export function Notice({ tone = "info", children }: { tone?: "info" | "error" | "success"; children: ReactNode }) {
  const tones = { info: "bg-tint text-primary", error: "bg-danger-soft text-danger-ink", success: "bg-success text-white" };
  return <p role={tone === "error" ? "alert" : "status"} className={cx("rounded-md px-3 py-2 text-body-md", tones[tone])}>{children}</p>;
}
export function Empty({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className={"flex flex-col items-center gap-3 px-4 py-16 text-center"}>
      <h2 className="font-display text-headline-md">{title}</h2>
      <p className="max-w-md text-body-md text-muted">{text}</p>
      {children}
    </div>
  );
}
/** A row that opens. Keeps long pages short on phones. */
export function Fold({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="border-b border-line">
      <summary className="flex min-h-14 items-center justify-between gap-3 text-title-md"><h2>{title}</h2><Icon name="expand_more" size={20} className="turn text-muted transition-transform" /></summary>
      <div className="pb-5 text-body-md text-muted">{children}</div>
    </details>
  );
}

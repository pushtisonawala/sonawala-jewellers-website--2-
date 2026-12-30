import type { ReactNode } from "react";
import { card, cx } from "../ui";

export function AdminPage({ title, text, action, children }: { title: string; text?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-bright px-4 py-4 lg:px-6">
        <div><h1 className="font-serif text-headline-md lg:text-headline-lg">{title}</h1>{text && <p className="hidden text-body-md text-muted lg:block">{text}</p>}</div>
        {action}
      </header>
      <main id="main" className="flex flex-1 flex-col gap-4 p-4 lg:gap-6 lg:p-6">{children}</main>
    </>
  );
}
export const Panel = ({ title, action, children, className, id }: { title?: string; action?: ReactNode; children: ReactNode; className?: string; id?: string }) => (
  <section id={id} className={cx(card, "flex min-w-0 flex-col gap-3 p-3 lg:p-4", className)}>{(title || action) && <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-title-md lg:text-title-lg">{title}</h2>{action}</div>}{children}</section>
);
const TONES = { teal: "bg-tint text-primary", amber: "bg-amber text-accent-ink", red: "bg-danger-soft text-danger-ink", green: "bg-success text-white" };
export const Pill = ({ tone = "teal", children }: { tone?: keyof typeof TONES; children: ReactNode }) => <span className={cx("inline-block shrink-0 whitespace-nowrap rounded-full px-2 py-1 text-label-sm", TONES[tone])}>{children}</span>;
export const statusTone = (s: string): keyof typeof TONES => (["ON_HOLD", "CANCELLED", "EXPIRED", "FAILED"].includes(s) ? "red" : ["DELIVERED", "COMPLETED"].includes(s) ? "green" : ["PENDING_PAYMENT", "REQUESTED"].includes(s) ? "amber" : "teal");
export function Table({ head, children, empty }: { head: string[]; children: ReactNode[]; empty: string }) {
  if (!children.length) return <p className="py-4 text-body-md text-muted">{empty}</p>;
  return (
    <div className="overflow-x-auto"><table className="w-full border-collapse text-left"><thead><tr className="border-b border-line text-label-sm text-muted">{head.map((h, i) => <th key={i} className="whitespace-nowrap py-2 pr-3">{h}</th>)}</tr></thead><tbody className="divide-y divide-line text-body-md [&_td]:py-2 [&_td]:pr-3">{children}</tbody></table></div>
  );
}
export const mono = "font-mono text-mono-sm tabular-nums whitespace-nowrap";
export const small = "px-3 py-1 text-label-sm";

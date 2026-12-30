import Image from "next/image";
import type { ReactNode } from "react";
import { PageShell } from "./page-shell";

export const AuthPage = ({ title, text, children }: { title: string; text: string; children: ReactNode }) => (
  <PageShell>
    <div className="mx-auto grid max-w-4xl items-center gap-8 lg:grid-cols-2">
      <div className="flex flex-col gap-4 rounded-lg border border-line bg-bright p-6"><div><h1 className="font-serif text-headline-lg">{title}</h1><p className="text-body-md text-muted">{text}</p></div>{children}</div>
      <div className="hidden rounded-b-lg rounded-t-full border border-line bg-bright p-3 lg:block"><Image src="/images/cat_kundan_earrings.webp" alt="" width={600} height={600} className="aspect-[4/5] w-full rounded-b-md rounded-t-full object-cover" /></div>
    </div>
  </PageShell>
);
/** Only same-site paths are followed after sign-in. */
export const safeNext = (v: unknown) => (typeof v === "string" && /^\/(?![/\\])/.test(v) ? v : "");

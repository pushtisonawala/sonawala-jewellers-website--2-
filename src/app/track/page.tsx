import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { TrackForm } from "@/components/account-forms";

export const metadata: Metadata = { title: "Track an Order" };
export default function Track() {
  return <PageShell title="Track an Order" eyebrow="Home / Track"><div className="max-w-md rounded-lg border border-line bg-bright p-6"><TrackForm /></div></PageShell>;
}

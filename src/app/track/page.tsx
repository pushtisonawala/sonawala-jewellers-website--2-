import type { Metadata } from "next";
import { PageShell } from "@/components/page-shell";
import { TrackForm } from "@/components/account-forms";

export const metadata: Metadata = { title: "Track an Order" };
export default function Track() {
  return <PageShell title="Track an order"><div className="max-w-md"><TrackForm /></div></PageShell>;
}

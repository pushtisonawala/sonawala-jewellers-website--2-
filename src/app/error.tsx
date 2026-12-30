"use client";
import { btn, cx, Empty } from "@/components/ui";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main id="main" className="mx-auto max-w-2xl px-4 py-24"><Empty title="Something went wrong" text="Please try again. If it keeps happening, call the showroom on +91 98390 59963."><button type="button" onClick={reset} className={cx(btn.primary, "px-6 py-3 text-label-lg")}>Try Again</button></Empty></main>;
}

import Link from "next/link";
import { btn, cx, Empty } from "@/components/ui";

export default function NotFound() {
  return <main id="main" className="mx-auto max-w-2xl px-4 py-24"><Empty title="We could not find that page" text="It may have moved, or the piece may no longer be available."><div className="flex gap-2"><Link href="/" className={cx(btn.primary, "px-6 py-3 text-label-lg")}>Go Home</Link><Link href="/collections" className={cx(btn.outline, "px-6 py-3 text-label-lg")}>Shop Jewellery</Link></div></Empty></main>;
}

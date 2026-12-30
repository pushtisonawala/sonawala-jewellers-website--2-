"use client";
import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./icon";
import { cx } from "./ui";

/** Full-width slides: swipe on phones, arrows on computers, dots on both. */
export function Slides({ label, children }: { label: string; children: ReactNode }) {
  const slides = Children.toArray(children);
  const row = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [touched, setTouched] = useState(false);
  const go = (i: number) => { const r = row.current; if (r) r.scrollTo({ left: r.clientWidth * ((i + slides.length) % slides.length), behavior: "smooth" }); };
  // Moves on by itself until someone takes over, and never for people who ask for less motion.
  useEffect(() => {
    if (touched || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => { if (!document.hidden) go(at + 1); }, 6000);
    return () => clearTimeout(t);
  });
  const take = (i: number) => { setTouched(true); go(i); };
  const arrow = "absolute top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-ink hover:bg-tint lg:inline-flex";
  return (
    <section aria-label={label} aria-roledescription="carousel" className="relative" onPointerDown={() => setTouched(true)} onFocus={() => setTouched(true)}>
      <div ref={row} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto">{slides.map((s, i) => <div key={i} className="w-full shrink-0 snap-center" inert={i !== at}>{s}</div>)}</div>
      <button type="button" aria-label="Previous slide" onClick={() => take(at - 1)} className={cx(arrow, "left-5")}><Icon name="arrow_back" size={20} /></button>
      <button type="button" aria-label="Next slide" onClick={() => take(at + 1)} className={cx(arrow, "right-5")}><Icon name="arrow_back" size={20} className="rotate-180" /></button>
      <div className="flex justify-center gap-1 py-2">{slides.map((_, i) => <button key={i} type="button" aria-label={`Slide ${i + 1}`} aria-current={i === at} onClick={() => take(i)} className="p-1.5"><span className={cx("block h-1.5 rounded-full transition-all", i === at ? "w-6 bg-gulabi" : "w-1.5 bg-line")} /></button>)}</div>
    </section>
  );
}

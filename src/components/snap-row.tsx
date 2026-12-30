"use client";
import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "./ui";

/** Pictures that fill their space: swipe on phones, dots everywhere. */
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
  return (
    <section aria-label={label} aria-roledescription="carousel" className="relative aspect-[5/4] overflow-hidden lg:aspect-auto" onPointerDown={() => setTouched(true)} onFocus={() => setTouched(true)}>
      <div ref={row} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto">{slides.map((s, i) => <div key={i} className="relative h-full w-full shrink-0 snap-center" inert={i !== at}>{s}</div>)}</div>
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 rounded-full bg-white px-1.5 lg:bottom-5">{slides.map((_, i) => <button key={i} type="button" aria-label={`Slide ${i + 1}`} aria-current={i === at} onClick={() => take(i)} className="p-1.5"><span className={cx("block h-1.5 rounded-full transition-all", i === at ? "w-6 bg-gulabi" : "w-1.5 bg-ink/30")} /></button>)}</div>
    </section>
  );
}

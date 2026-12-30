"use client";
import Link from "next/link";
import { useRef } from "react";
import { Icon } from "./icon";
import { SearchBar } from "./search-bar";
import { BRAND } from "@/lib/brand";
import { HOME_TILES, tileHref } from "@/lib/home";

const button = "inline-flex h-11 w-11 items-center justify-center rounded-full";
const MORE = [["AI stylist", "/stylist"], ["Virtual try-on", "/try-on"], ["Visit the showroom", "/showroom"], ["My account", "/account"], ["Track an order", "/track"], ["Our heritage", "/info/heritage"]];

export function MenuButton() {
  const box = useRef<HTMLDialogElement>(null);
  const close = () => box.current?.close();
  return (
    <>
      <button type="button" aria-label="Open menu" onClick={() => box.current?.showModal()} className={button}><Icon name="menu" size={24} /></button>
      <dialog ref={box} aria-label="Menu" onClick={(e) => { if (e.target === e.currentTarget) close(); }} className="m-0 h-dvh max-h-none w-[86vw] max-w-sm bg-white p-0">
        <nav className="flex min-h-full flex-col px-5 pb-8 pt-3">
          <button type="button" aria-label="Close menu" onClick={close} className={`${button} -mr-2 self-end`}><Icon name="close" size={24} /></button>
          <Link href="/collections" onClick={close} className="py-3 font-display text-headline-md">All jewellery</Link>
          {HOME_TILES.map((t) => <Link key={t.title} href={tileHref(t)} onClick={close} className="py-3 font-display text-headline-md">{t.title}</Link>)}
          <div className="mt-5 flex flex-col border-t border-line pt-4">{MORE.map(([t, h]) => <Link key={h} href={h} onClick={close} className="py-2.5 text-body-lg">{t}</Link>)}</div>
          <a href={BRAND.phoneHref} className="mt-auto flex items-center gap-2 pt-6 text-title-md text-primary"><Icon name="call" size={20} /> {BRAND.phone}</a>
        </nav>
      </dialog>
    </>
  );
}

export function SearchButton() {
  const box = useRef<HTMLDialogElement>(null);
  const close = () => box.current?.close();
  return (
    <>
      <button type="button" aria-label="Search" onClick={() => box.current?.showModal()} className={button}><Icon name="search" size={23} /></button>
      <dialog ref={box} aria-label="Search" onClick={(e) => { if (e.target === e.currentTarget) close(); }} className="m-0 w-full max-w-none bg-white p-0">
        <div className="flex flex-col gap-4 px-4 pb-6 pt-3">
          <div className="flex items-center gap-1"><SearchBar autoFocus onSubmit={close} /><button type="button" aria-label="Close search" onClick={close} className={button}><Icon name="close" size={22} /></button></div>
          <div className="flex flex-wrap gap-2">{["Bridal Kundan", "Gifts under 5000", "Daily diamond"].map((q) => <Link key={q} href={`/collections?q=${encodeURIComponent(q)}`} onClick={close} className="rounded-full border border-line px-4 py-2 text-label-md">{q}</Link>)}</div>
        </div>
      </dialog>
    </>
  );
}

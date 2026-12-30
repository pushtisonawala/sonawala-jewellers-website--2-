"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./icon";
import { AddToBag } from "./shop-buttons";
import { btn, cx } from "./ui";
import type { ProductCard } from "@/server/services/catalogue";
import { fitToFace, type Overlay, type Point } from "@/lib/face-fit";
import { inr } from "@/lib/format";

const MODEL = "/images/tryon_model.webp";
const LIGHTS = [
  { name: "Daylight", filter: "none", wash: "" },
  { name: "Wedding Mandap", filter: "brightness(0.96) saturate(1.22) contrast(1.04)", wash: "radial-gradient(circle at 50% 30%, rgb(252 191 85 / .28), rgb(117 70 31 / .34))" },
  { name: "Evening Warm", filter: "brightness(0.82) saturate(1.08) sepia(0.14)", wash: "linear-gradient(rgb(90 48 10 / .14), rgb(24 28 29 / .3))" },
];
const SHORT: Record<string, string> = { EARS: "Jhumka", NECK: "Pendant", WRIST: "Kada" };

type Mesh = { setOptions(o: object): void; onResults(f: (r: { multiFaceLandmarks?: Point[][] }) => void): void; send(i: { image: HTMLCanvasElement }): Promise<void> };
let mesh: Promise<(image: HTMLCanvasElement) => Promise<Point[] | null>> | null = null;

/** Loads MediaPipe Face Mesh from this site. The photo is analysed in the browser and never uploaded. */
function loadMesh() {
  mesh ??= (async () => {
    await new Promise<void>((ok, fail) => {
      const s = document.createElement("script");
      s.src = "/vendor/face_mesh/face_mesh.js";
      s.onload = () => ok();
      s.onerror = () => fail(new Error("face mesh script"));
      document.head.append(s);
    });
    const m = new (window as unknown as { FaceMesh: new (o: object) => Mesh }).FaceMesh({ locateFile: (f: string) => `/vendor/face_mesh/${f}` });
    m.setOptions({ maxNumFaces: 1, refineLandmarks: false, minDetectionConfidence: 0.5, selfieMode: false });
    let latest: Point[] | null = null;
    m.onResults((r) => { latest = r.multiFaceLandmarks?.[0] ?? null; });
    // The runtime handles one image at a time; a second call would stall both.
    let queue: Promise<unknown> = Promise.resolve();
    return (image) => {
      const run = async () => {
        latest = null;
        await m.send({ image });
        return (latest as Point[] | null)?.map((p) => ({ x: p.x * image.width, y: p.y * image.height })) ?? null;
      };
      const result = queue.then(run, run);
      queue = result;
      return result;
    };
  })();
  mesh.catch(() => { mesh = null; });
  return mesh;
}
const loadImage = (src: string) => new Promise<HTMLImageElement>((ok, fail) => { const i = new window.Image(); i.onload = () => ok(i); i.onerror = () => fail(new Error("image")); i.src = src; });

export function TryOnStudio({ pieces, initial, children }: { pieces: ProductCard[]; initial?: string; children: ReactNode }) {
  const [slug, setSlug] = useState(() => pieces.find((p) => p.slug === initial)?.slug ?? pieces[0]?.slug);
  const piece = pieces.find((p) => p.slug === slug);
  const [photo, setPhoto] = useState(MODEL);
  const [base, setBase] = useState<HTMLCanvasElement | null>(null);
  const [face, setFace] = useState<Point[] | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "none" | "failed">("loading");
  const [light, setLight] = useState(0);
  const [scale, setScale] = useState(1);
  const [shift, setShift] = useState({ x: 0, y: 0 });
  const [problem, setProblem] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number; from: { x: number; y: number }; k: number } | null>(null);
  const upload = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let live = true;
    setStatus("loading"); setFace(null); setProblem("");
    (async () => {
      const img = await loadImage(photo);
      const k = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * k);
      c.height = Math.round(img.naturalHeight * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      if (!live) return;
      setBase(c);
      try {
        const points = await (await loadMesh())(c);
        if (live) { setFace(points); setStatus(points ? "ready" : "none"); }
      } catch {
        if (live) setStatus("failed");
      }
    })().catch(() => { if (live) { setStatus("failed"); setProblem("That photo could not be opened. Please try a JPEG or PNG."); } });
    return () => { live = false; };
  }, [photo]);
  useEffect(() => () => { if (photo.startsWith("blob:")) URL.revokeObjectURL(photo); }, [photo]);
  useEffect(() => { setScale(1); setShift({ x: 0, y: 0 }); }, [slug, photo]);

  // Our model already wears jhumkas in the photograph, so earrings are not drawn over them.
  const worn = photo === MODEL && piece?.tryOnAnchor === "EARS";
  const fit = piece?.tryOnAnchor && face ? fitToFace(face, piece.tryOnAnchor) : null;
  const byHand = Boolean(base && piece && !worn && !fit && status !== "loading");

  // The wide desktop frame crops a portrait photo, so it is moved to keep the piece above the product card.
  const focus = (() => {
    if (!base || worn || !piece || piece.tryOnAnchor === "EARS") return "50% 0%";
    const seen = base.width * 0.75, spare = base.height - seen;
    if (spare <= 0) return "50% 0%";
    const centre = fit ? fit.overlays[0].y + fit.overlays[0].width * (piece.crafts.includes("diamond-studio") ? 0.3 : 0.42) : base.height * 0.76;
    return `50% ${Math.round(Math.min(1, Math.max(0, (centre - seen * 0.46) / spare)) * 100)}%`;
  })();

  const draw = useCallback(async () => {
    const c = canvas.current;
    if (!c || !base) return;
    const overlays: Overlay[] = worn || !piece ? [] : fit?.overlays ?? (status === "loading" ? [] : [{ x: base.width / 2, y: base.height * (piece.tryOnAnchor === "WRIST" ? 0.72 : 0.5), width: base.width * (piece.tryOnAnchor === "WRIST" ? 0.115 : 0.22), angle: 0 }]);
    const art = overlays.length && piece?.tryOnAsset ? await loadImage(piece.tryOnAsset) : null;
    if (c.width !== base.width || c.height !== base.height) { c.width = base.width; c.height = base.height; }
    const g = c.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.shadowColor = "transparent";
    g.drawImage(base, 0, 0);
    if (!art) return;
    const pendant = piece!.tryOnAnchor === "NECK" && piece!.crafts.includes("diamond-studio");
    for (const o of overlays) {
      g.save();
      g.translate(o.x + shift.x, o.y + shift.y);
      g.rotate(o.angle);
      if (o.flip) g.scale(-1, 1);
      g.shadowColor = "rgb(40 22 10 / .45)";
      g.shadowBlur = o.width * 0.03;
      g.shadowOffsetY = o.width * 0.015;
      if (pendant) {
        // A solitaire hangs on a chain drawn to the neckline.
        const w = o.width * 0.62 * scale, drop = w * 0.62, stone = w * 0.17;
        const line = (style: string | CanvasGradient, lw: number, dash: number[]) => { g.beginPath(); g.moveTo(-w / 2, -drop * 0.15); g.quadraticCurveTo(-w * 0.3, drop * 0.72, 0, drop); g.quadraticCurveTo(w * 0.3, drop * 0.72, w / 2, -drop * 0.15); g.strokeStyle = style; g.lineWidth = lw; g.setLineDash(dash); g.stroke(); };
        const u = Math.max(1.4, w * 0.011);
        line("#a8752f", u, []);
        g.shadowColor = "transparent";
        line("#f3d9a0", u * 0.6, [u * 1.4, u * 1.1]);
        g.setLineDash([]);
        g.drawImage(art, -stone / 2, drop - stone * 0.12, stone, (stone * art.height) / art.width);
      } else {
        const w = o.width * scale;
        g.drawImage(art, -w / 2, 0, w, (w * art.height) / art.width);
      }
      g.restore();
    }
  }, [base, fit, piece, scale, shift, status, worn]);
  useEffect(() => { void draw(); }, [draw]);

  const start = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (worn || !base) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const box = e.currentTarget.getBoundingClientRect();
    drag.current = { x: e.clientX, y: e.clientY, from: shift, k: 1 / Math.max(box.width / base.width, box.height / base.height) };
  };
  const move = (e: React.PointerEvent) => { const d = drag.current; if (d) setShift({ x: d.from.x + (e.clientX - d.x) * d.k, y: d.from.y + (e.clientY - d.y) * d.k }); };
  const nudge = (e: React.KeyboardEvent) => { const by = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] }[e.key]; if (by && !worn) { e.preventDefault(); setShift((s) => ({ x: s.x + by[0], y: s.y + by[1] })); } };

  const badge = status === "ready" ? "AI Face Mesh Active" : status === "loading" ? "Finding Face…" : status === "none" ? "No Face Found" : "Place by Hand";
  const note = worn ? "Jhumka style shown on our model" : byHand ? (piece?.tryOnAnchor === "WRIST" ? "Drag the kada to your wrist" : "Drag the piece into place") : fit ? `${piece?.tryOnAnchor === "EARS" ? "Ear" : "Neckline"} Alignment: ${Math.round(fit.alignment * 100)}%` : "Placing…";
  const choose = (p: ProductCard) => ({ type: "button" as const, "aria-pressed": p.slug === slug, onClick: () => setSlug(p.slug) });
  if (!piece) return null;
  return (
    <div className="grid items-start gap-3 lg:grid-cols-12 lg:gap-6">
      <div className="flex flex-col gap-3 lg:col-span-7 lg:rounded-lg lg:border lg:border-line lg:bg-bright lg:p-4">
        <div className="hidden items-center justify-between gap-3 lg:flex">
          <div><h1 className="font-display text-headline-lg">Live Bridal &amp; Everyday Try-On</h1><p className="text-body-md text-muted">Preview 22K Kundan, Diamond &amp; Silver pieces before visiting Bhaironath</p></div>
          <span role="status" className="shrink-0 rounded-full bg-tint px-3 py-1 text-label-sm text-primary">{badge}</span>
        </div>
        <div className="relative aspect-[3/4] overflow-hidden rounded-lg border border-line bg-low lg:aspect-[4/3]">
          <canvas ref={canvas} role="img" tabIndex={worn ? -1 : 0} aria-label={`${piece.name} previewed on a photo. Use the arrow keys to move it.`} onPointerDown={start} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onKeyDown={nudge} style={{ filter: LIGHTS[light].filter, objectPosition: focus }} className={cx("h-full w-full object-cover", !worn && "cursor-grab touch-none active:cursor-grabbing")} />
          {LIGHTS[light].wash && <div aria-hidden="true" className="pointer-events-none absolute inset-0 mix-blend-soft-light" style={{ background: LIGHTS[light].wash }} />}
          <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 rounded-lg border border-line bg-bright/95 p-2 lg:inset-x-4 lg:bottom-4 lg:gap-3 lg:p-3">
            <div className="flex min-w-0 items-center gap-2 lg:gap-3">
              <Image src={piece.image} alt="" width={56} height={56} className="h-11 w-11 shrink-0 rounded-md object-cover lg:h-14 lg:w-14" />
              <div className="min-w-0"><span className="hidden text-label-sm text-primary lg:block">{piece.purityLabel} • {note}</span><h2 className="truncate text-title-md"><span className="lg:hidden">{piece.shortName}</span><span className="hidden lg:inline">{piece.name}</span></h2><span className="text-num-sm tabular-nums text-muted">{inr(piece.price)}<span className="hidden lg:inline"> • {piece.weight}</span></span></div>
            </div>
            <div className="shrink-0"><AddToBag key={piece.id} product={piece} label="Add to bag" className="px-4 py-2.5 text-label-md lg:px-4 lg:py-2 lg:text-label-md" /></div>
          </div>
        </div>
        <p className="text-center text-label-md font-normal text-muted lg:hidden">{badge} • {note}</p>
        {!worn && <label className="flex items-center gap-3 text-label-md text-muted">Size<input type="range" min={0.6} max={1.6} step={0.02} value={scale} onChange={(e) => setScale(Number(e.target.value))} className="flex-1 accent-primary" /><button type="button" onClick={() => { setScale(1); setShift({ x: 0, y: 0 }); }} className="text-label-sm text-primary underline">Reset</button></label>}
        <div className="flex flex-wrap items-center justify-between gap-3 max-lg:flex-col-reverse max-lg:items-stretch lg:pt-1">
          <div className="flex flex-wrap items-center gap-2"><span className="hidden text-label-md text-muted lg:inline">Lighting:</span>{LIGHTS.map((l, i) => <button key={l.name} type="button" aria-pressed={i === light} onClick={() => setLight(i)} className={cx("rounded-full border px-4 py-2 text-label-sm", i === light ? "border-primary bg-primary text-white" : "border-line hover:border-primary")}>{l.name}</button>)}</div>
          <div className="flex items-center gap-2">
            {photo !== MODEL && <button type="button" onClick={() => setPhoto(MODEL)} className="text-label-sm text-primary underline">Use our model</button>}
            <button type="button" onClick={() => upload.current?.click()} className={cx(btn.primary, "gap-2 px-4 py-3 text-label-md max-lg:flex-1")}><Icon name="photo_camera" size={18} /> Use your own photo</button>
            <input ref={upload} type="file" accept="image/*" className="hidden" aria-label="Upload your photo" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; if (!f.type.startsWith("image/")) return setProblem("Please choose a photo."); setPhoto(URL.createObjectURL(f)); }} />
          </div>
        </div>
        {problem && <p role="alert" className="text-body-md text-danger">{problem}</p>}
        <p className="text-label-md font-normal text-muted">Your photo stays on your device and is never uploaded. Size and drape are approximate.</p>
      </div>
      <div className="flex flex-col gap-3 lg:col-span-5 lg:gap-4">
        <section className="hidden flex-col gap-3 rounded-lg border border-line bg-bright p-4 lg:flex">
          <h2 className="text-title-lg">Try On Another Piece</h2>
          <div className="grid grid-cols-2 gap-2">{pieces.map((p) => <button key={p.id} {...choose(p)} className={cx("flex items-center gap-2 rounded-md border p-2 text-left", p.slug === slug ? "border-primary bg-low" : "border-line hover:border-primary")}><Image src={p.image} alt="" width={48} height={48} className="h-12 w-12 shrink-0 rounded-sm object-cover" /><span><span className="block text-title-md">{p.shortName}</span><span className="text-num-sm tabular-nums text-muted">{inr(p.price)}</span></span></button>)}</div>
        </section>
        <div className="grid grid-cols-4 gap-1 lg:hidden">{pieces.map((p) => <button key={p.id} {...choose(p)} className={cx("rounded-md border bg-bright p-1 text-center", p.slug === slug ? "border-primary" : "border-line")}><Image src={p.image} alt="" width={120} height={120} className="mb-1 aspect-square w-full rounded-sm object-cover" /><span className="text-label-sm">{p.metal === "GOLD_18K" || p.tryOnAnchor !== "NECK" ? SHORT[p.tryOnAnchor!] : "Bridal"}</span></button>)}</div>
        {children}
      </div>
    </div>
  );
}

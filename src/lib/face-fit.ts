import type { TryOnAnchor } from "@prisma/client";

export type Point = { x: number; y: number };
export type Overlay = { x: number; y: number; width: number; angle: number; flip?: boolean };
export type Fit = { overlays: Overlay[]; alignment: number };

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const mid = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/**
 * Places a piece from face-mesh landmarks. `points` are pixels in the photo.
 * x and y are the top centre of the piece; angle is in radians.
 * Alignment is how squarely the face meets the camera, 0 to 1.
 */
export function fitToFace(points: Point[], anchor: TryOnAnchor): Fit | null {
  if (points.length < 468) return null;
  const rightEdge = points[234], leftEdge = points[454], nose = points[1], brow = points[10], chin = points[152];
  const width = dist(rightEdge, leftEdge);
  const tilt = Math.atan2(leftEdge.y - rightEdge.y, leftEdge.x - rightEdge.x);
  const a = Math.hypot(nose.x - rightEdge.x, nose.y - rightEdge.y), b = Math.hypot(nose.x - leftEdge.x, nose.y - leftEdge.y);
  const alignment = Math.min(a, b) / Math.max(a, b);
  const across = { x: Math.cos(tilt), y: Math.sin(tilt) };
  const down = { x: (chin.x - brow.x) / dist(chin, brow), y: (chin.y - brow.y) / dist(chin, brow) };

  if (anchor === "EARS") {
    const size = width * 0.24;
    const lobe = (edge: Point, side: -1 | 1): Overlay => ({ x: edge.x + across.x * side * width * 0.035 + down.x * width * 0.16, y: edge.y + across.y * side * width * 0.035 + down.y * width * 0.16, width: size, angle: 0, flip: side === 1 });
    // An ear turned away from the camera is hidden, so nothing is drawn there.
    const out: Overlay[] = [];
    if (a / b > 0.35) out.push(lobe(rightEdge, -1));
    if (b / a > 0.35) out.push(lobe(leftEdge, 1));
    return { overlays: out, alignment };
  }
  if (anchor === "NECK") {
    // The neck stays under the jaw even when the head tilts, so follow the jaw corners.
    const jaw = mid(points[172], points[397]);
    const base = { x: jaw.x * 0.6 + chin.x * 0.4, y: chin.y };
    return { overlays: [{ x: base.x, y: base.y + width * 0.2, width: width * 1.35, angle: tilt * 0.4 }], alignment };
  }
  return null;
}

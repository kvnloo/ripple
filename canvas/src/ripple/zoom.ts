/**
 * Ripple's zoom language, extended past the node: one object, five depths.
 *
 *   unit → pattern → node      the docked intent node (README "Zoom language";
 *                              ported from the IntentSurface on
 *                              incomplete/cursor/intent-surface-e30f, src/zoom.ts @ 4579bd9)
 *   room (canvas)              zooming out of the node lands on the full canvas
 *   card                       zooming into one canvas card collapses back to the dock
 *
 * Pure math for the continuous dock ↔ canvas transition: the stage's clip rect
 * and the React Flow viewport are interpolated on the same eased clock, so the
 * cards you saw in the dock are the cards the canvas zooms out from.
 */

export const ZOOM_UNIT = 0;
export const ZOOM_PATTERN = 1;
export const ZOOM_NODE = 2;
export type NodeDepth = typeof ZOOM_UNIT | typeof ZOOM_PATTERN | typeof ZOOM_NODE;

export function nextDepth(d: NodeDepth): NodeDepth {
  return d === ZOOM_UNIT ? ZOOM_PATTERN : d === ZOOM_PATTERN ? ZOOM_NODE : ZOOM_UNIT;
}
export function depthLabel(d: NodeDepth): "unit" | "pattern" | "node" {
  return d === ZOOM_UNIT ? "unit" : d === ZOOM_PATTERN ? "pattern" : "node";
}

export type Rect = { x: number; y: number; w: number; h: number };
export type Viewport = { x: number; y: number; zoom: number };

/** Same limits as the canvas's <ReactFlow minZoom maxZoom>. */
export const MIN_ZOOM = 0.05;
export const MAX_ZOOM = 4;
export const TRANSITION_MS = 520;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Bounding box of cards (flow coordinates); null for none. */
export function bbox(cards: Iterable<Rect>): Rect | null {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const c of cards) {
    x0 = Math.min(x0, c.x); y0 = Math.min(y0, c.y);
    x1 = Math.max(x1, c.x + c.w); y1 = Math.max(y1, c.y + c.h);
  }
  return Number.isFinite(x0) ? { x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) } : null;
}

/** Viewport that shows flow rect `b` centred inside screen rect `s` (stage coordinates). */
export function viewportFor(b: Rect, s: Rect, pad = 0.1, maxZoom = MAX_ZOOM): Viewport {
  const zoom = clamp(Math.min(s.w / (b.w * (1 + 2 * pad)), s.h / (b.h * (1 + 2 * pad))), MIN_ZOOM, maxZoom);
  return { zoom, x: s.x + s.w / 2 - (b.x + b.w / 2) * zoom, y: s.y + s.h / 2 - (b.y + b.h / 2) * zoom };
}

/** Flow point at the centre of screen rect `s` under viewport `v`. */
export function flowCenter(v: Viewport, s: Rect): { x: number; y: number } {
  return { x: (s.x + s.w / 2 - v.x) / v.zoom, y: (s.y + s.h / 2 - v.y) / v.zoom };
}

export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * Viewport at eased time `e` of a zoom from (`a` seen in screen rect `sa`) to (`b` seen in `sb`):
 * zoom is interpolated in log space and the anchored flow point moves with the screen anchor,
 * so the motion reads as one continuous zoom rather than a pan plus a scale.
 */
export function lerpViewport(a: Viewport, sa: Rect, b: Viewport, sb: Rect, e: number): Viewport {
  const ca = flowCenter(a, sa), cb = flowCenter(b, sb);
  const zoom = Math.exp(Math.log(a.zoom) + (Math.log(b.zoom) - Math.log(a.zoom)) * e);
  const c = { x: ca.x + (cb.x - ca.x) * e, y: ca.y + (cb.y - ca.y) * e };
  const s = { x: sa.x + sa.w / 2 + (sb.x + sb.w / 2 - sa.x - sa.w / 2) * e, y: sa.y + sa.h / 2 + (sb.y + sb.h / 2 - sa.y - sa.h / 2) * e };
  return { zoom, x: s.x - c.x * zoom, y: s.y - c.y * zoom };
}

/** CSS inset() that clips a W×H stage to rect `r`, interpolated toward the full stage by `e` (0 = r, 1 = full). */
export function clipInset(r: Rect, W: number, H: number, e: number, radius = 14): string {
  const k = 1 - e;
  const top = r.y * k, left = r.x * k, right = (W - r.x - r.w) * k, bottom = (H - r.y - r.h) * k;
  return `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(1)}px ${left.toFixed(1)}px round ${(radius * k).toFixed(1)}px)`;
}

/**
 * Expand target: the whole board in the full stage at most at 100%, and always farther out than
 * where we start (the dock view is one card fitted into the dock), so expanding is a zoom out.
 */
export function expandTarget(board: Rect | null, focus: Rect | null, stage: Rect, start: Viewport): Viewport {
  const b = board ?? focus;
  const z = Math.max(MIN_ZOOM, Math.min(b ? viewportFor(b, stage, 0.08, 1).zoom : start.zoom, start.zoom * 0.85));
  if (!b) return { zoom: z, x: start.x, y: start.y };
  return { zoom: z, x: stage.x + stage.w / 2 - (b.x + b.w / 2) * z, y: stage.y + stage.h / 2 - (b.y + b.h / 2) * z };
}

/** Two-finger distance tracker: `true` once fingers close by `ratio` (a pinch = zoom out). */
export function pinchedOut(start: number, now: number, ratio = 0.75): boolean {
  return start > 0 && now / start <= ratio;
}

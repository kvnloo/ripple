import { useRef, useState } from "react";
import getStroke from "perfect-freehand";
import { type Ink, type Marks, type PickKind } from "./ops";

const MARKS_KEY = (board: string) => `ripple.desk.marks.${board}`;
export const loadMarks = (board: string): Marks => {
  try { const m = JSON.parse(localStorage.getItem(MARKS_KEY(board)) ?? ""); if (m && typeof m === "object" && m.picks && m.ink) return m; } catch { /* none yet */ }
  return { picks: {}, ink: {} };
};
export const saveMarks = (board: string, m: Marks) => { try { localStorage.setItem(MARKS_KEY(board), JSON.stringify(m)); } catch { /* private mode */ } };

let seq = 0;
/** `ripple.review/v1` events leave the desk as window messages (a hosting page, e.g. Dash, listens) and a DOM event. */
export function emitReview(board: string, event_type: "decision_pick" | "annotation_commit", payload: unknown) {
  const ev = { type: "ripple.review", v: 1, event_type, session_id: `desk:${board}`, source_device: "desk", generation: 1, sequence: ++seq, payload };
  window.dispatchEvent(new CustomEvent("ripple.review", { detail: ev }));
  if (window.parent !== window) window.parent.postMessage(ev, "*");
  return ev;
}

const outline = (pts: [number, number][], w: number, h: number, pressure: boolean) =>
  getStroke(pts.map(([x, y]) => [x * w, y * h]), { size: 5, thinning: 0.6, smoothing: 0.5, simulatePressure: !pressure });
const path = (o: number[][]) => (o.length ? `M${o.map(([x, y]) => `${x!.toFixed(1)},${y!.toFixed(1)}`).join("L")}Z` : "");

/** Ink over one window, in window-normalised coordinates so it survives resize and zoom. Pen, touch and mouse all draw. */
export function InkLayer({ strokes, active, onStroke }: { strokes: Ink[]; active: boolean; onStroke: (s: Ink) => void }) {
  const el = useRef<SVGSVGElement>(null);
  const [live, setLive] = useState<[number, number][] | null>(null);
  const pen = useRef(false);
  const w = el.current?.clientWidth ?? 1, h = el.current?.clientHeight ?? 1;
  const at = (e: React.PointerEvent): [number, number] => { const r = el.current!.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  return (
    <svg ref={el} className={`dk-ink${active ? " is-on" : ""}`} data-chrome={active ? "" : undefined} data-testid="ink" width="100%" height="100%"
      onPointerDown={(e) => { if (!active) return; e.currentTarget.setPointerCapture(e.pointerId); pen.current = e.pointerType === "pen"; setLive([at(e)]); }}
      onPointerMove={(e) => { if (live) setLive([...live, at(e)]); }}
      onPointerUp={() => { if (live && live.length > 1) onStroke({ id: `s${Date.now().toString(36)}${strokes.length}`, pts: live }); setLive(null); }}>
      {strokes.map((s) => <path key={s.id} d={path(outline(s.pts, w, h, false))} fill="#ffd54a" />)}
      {live && <path d={path(outline(live, w, h, pen.current))} fill="#ffd54a" />}
    </svg>
  );
}

export const PICK_LABEL: Record<PickKind, string> = { approve: "✓ Approve", reject: "✕ Reject", mark: "★ Mark" };

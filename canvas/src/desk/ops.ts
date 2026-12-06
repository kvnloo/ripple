import { boardBounds, type Board, type Camera, type Command, type Placement, type Win } from "@kvnloo/canvas-wm";

/**
 * Pure helpers behind the desk chrome: what the launcher builds, what the palette finds, what the minimap draws,
 * and what Alt+O remembers. No DOM, so vitest covers all of it.
 *
 * `app` is a launcher kind, not a canvas-wm kind: an app window is a `web` window with `props.app`
 * (the canvas-wm WINDOW_KINDS union is SHA-pinned; promote it there when the next canvas-wm lands).
 */
export const LAUNCH_KINDS = ["dzi", "video", "image", "pdf", "glb", "web", "audio", "code", "markdown", "repo", "note", "app"] as const;
export type LaunchKind = (typeof LAUNCH_KINDS)[number];

const EXT: [RegExp, LaunchKind][] = [
  [/\.dzi$/i, "dzi"], [/\.(mp4|webm|mov|m4v|mkv)$/i, "video"], [/\.(png|jpe?g|webp|gif|avif|svg)$/i, "image"],
  [/\.pdf$/i, "pdf"], [/\.(glb|gltf)$/i, "glb"], [/\.(md|markdown)$/i, "markdown"], [/\.(mp3|wav|ogg|flac|m4a)$/i, "audio"],
  [/\.(ts|tsx|js|jsx|mjs|py|rs|go|json|css|html|sh|yaml|yml|toml|c|cc|cpp|h|java|rb|sql)$/i, "code"],
];

/** Which kind a dropped file or pasted URL most likely is. A bare `owner/repo` or a github.com link is a repo. */
export function guessKind(input: string, mime = ""): LaunchKind {
  const s = input.trim();
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("audio/")) return "audio";
  if (mime === "application/pdf") return "pdf";
  if (mime.startsWith("model/gltf")) return "glb";
  const path = s.replace(/[?#].*$/, "");
  for (const [re, k] of EXT) if (re.test(path)) return k;
  if (/^[\w.-]+\/[\w.-]+$/.test(s)) return "repo";
  if (/^https?:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(s)) return "repo";
  return /^(https?:)?\/\//.test(s) || s.startsWith("/") ? "web" : "note";
}

export const repoSlug = (s: string): string => s.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\/+$/, "").replace(/\.git$/, "");
export const slug = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32) || "x";

export function uniqueId(base: string, taken: Iterable<string>): string {
  const t = new Set(taken);
  const b = slug(base);
  if (!t.has(b)) return b;
  for (let i = 2; ; i++) if (!t.has(`${b}-${i}`)) return `${b}-${i}`;
}

export const titleOf = (kind: LaunchKind, src: string): string =>
  kind === "repo" ? repoSlug(src) : (src.replace(/[?#].*$/, "").split("/").filter(Boolean).pop() ?? kind).slice(0, 48) || kind;

/** The window a launcher entry makes. `note` and inline markdown/code keep their text in props, not a URL. */
export function makeWin(b: Board, kind: LaunchKind, input: string, title?: string): Win {
  const t = title?.trim() || titleOf(kind, input);
  const id = uniqueId(`${kind}-${t}`, Object.keys(b.windows));
  const text = input.includes("\n") || (kind === "note");
  if (kind === "app") return { id, kind: "web", title: t, props: { app: input.trim() || "counter" } };
  if (kind === "repo") return { id, kind, title: t, src: repoSlug(input) };
  if (text && (kind === "note" || kind === "markdown" || kind === "code")) return { id, kind, title: t, props: { text: input } };
  return { id, kind, title: t, src: input.trim() };
}

export const openCmd = (win: Win, ws?: string): Command => ({ t: "open", win, ...(ws ? { ws } : {}) });

export function duplicateBoard(b: Board, id: string, name: string): Board {
  return { ...structuredClone(b), id, name };
}

export const renameBoard = (b: Board, name: string): Board => ({ ...b, name });

// ---- Alt+O: exact round-trip ----

export interface OverviewMemo { camera: Camera; active: string; focus: Record<string, string | null> }

/** What to bring back when overview closes: the camera, the active workspace, and each workspace's focus. */
export function rememberView(b: Board, camera: Camera): OverviewMemo {
  return { camera: { ...camera }, active: b.active, focus: Object.fromEntries(b.workspaces.map((w) => [w.id, w.focus])) };
}

export function restoreView(b: Board, m: OverviewMemo): Board {
  const workspaces = b.workspaces.map((w) => {
    const f = m.focus[w.id];
    return f !== undefined && (f === null || w.order.includes(f)) ? { ...w, focus: f } : w;
  });
  return { ...b, workspaces, active: workspaces.some((w) => w.id === m.active) ? m.active : b.active, camera: { ...m.camera } };
}

// ---- palette ----

export interface Hit { kind: "window" | "workspace" | "board" | "action"; id: string; label: string; hint: string; score: number }

/** Subsequence match: every query char in order. Earlier and tighter matches score higher; -1 = no match. */
export function fuzzy(q: string, text: string): number {
  const s = text.toLowerCase(), n = q.toLowerCase().trim();
  if (!n) return 1;
  let at = 0, first = -1, last = 0;
  for (const ch of n) {
    const i = s.indexOf(ch, at);
    if (i < 0) return -1;
    if (first < 0) first = i;
    last = i; at = i + 1;
  }
  return 1000 - first * 4 - (last - first) - s.length * 0.1 + (s.includes(n) ? 500 : 0);
}

export interface Action { id: string; label: string }

export function search(b: Board, boards: { id: string; name: string }[], actions: Action[], q: string, limit = 12): Hit[] {
  const out: Hit[] = [];
  const add = (kind: Hit["kind"], id: string, label: string, hint: string) => {
    const score = fuzzy(q, `${label} ${hint}`);
    if (score >= 0) out.push({ kind, id, label, hint, score });
  };
  for (const w of Object.values(b.windows)) add("window", w.id, w.title, `${w.kind}${w.src ? ` · ${w.src}` : ""}`);
  for (const w of b.workspaces) add("workspace", w.id, w.name, `workspace · ${w.kind}`);
  for (const x of boards) if (x.id !== b.id) add("board", x.id, x.name, `board · ${x.id}`);
  for (const a of actions) add("action", a.id, a.label, "action");
  return out.sort((a, b2) => b2.score - a.score).slice(0, limit);
}

// ---- minimap ----

export interface MiniRect { x: number; y: number; w: number; h: number }
export interface Mini {
  scale: number; ox: number; oy: number;
  workspaces: { id: string; name: string; active: boolean; rect: MiniRect }[];
  windows: { id: string; focused: boolean; rect: MiniRect }[];
  view: MiniRect;
}

/** The whole board scaled into a `w x h` box, with the viewport rect on it. The inverse is `miniToWorld`. */
export function minimap(b: Board, cam: Camera, vp: { w: number; h: number }, placements: { id: string; ps: Placement[] }[], w: number, h: number): Mini {
  const bb = boardBounds(b);
  const pad = 6;
  const scale = Math.min((w - pad * 2) / bb.w, (h - pad * 2) / bb.h);
  const ox = pad + ((w - pad * 2) - bb.w * scale) / 2 - bb.x * scale, oy = pad + ((h - pad * 2) - bb.h * scale) / 2 - bb.y * scale;
  const r = (x: number, y: number, rw: number, rh: number): MiniRect => ({ x: x * scale + ox, y: y * scale + oy, w: rw * scale, h: rh * scale });
  const focusOf = new Map(b.workspaces.map((x) => [x.id, x.focus]));
  return {
    scale, ox, oy,
    workspaces: b.workspaces.map((x) => ({ id: x.id, name: x.name, active: x.id === b.active, rect: r(x.frame.x, x.frame.y, x.frame.w, x.frame.h) })),
    windows: placements.flatMap(({ id, ps }) => ps.filter((p) => p.visible).map((p) => ({ id: p.id, focused: b.active === id && focusOf.get(id) === p.id, rect: r(p.rect.x, p.rect.y, p.rect.w, p.rect.h) }))),
    view: r(cam.x, cam.y, vp.w / cam.zoom, vp.h / cam.zoom),
  };
}

/** A point in the minimap box -> the world point under it. */
export const miniToWorld = (m: Pick<Mini, "scale" | "ox" | "oy">, x: number, y: number) => ({ x: (x - m.ox) / m.scale, y: (y - m.oy) / m.scale });

/** Camera that keeps its zoom and centres on a world point. */
export const centreOn = (cam: Camera, vp: { w: number; h: number }, p: { x: number; y: number }): Camera => ({ ...cam, x: p.x - vp.w / cam.zoom / 2, y: p.y - vp.h / cam.zoom / 2 });

// ---- review marks ----

export type PickKind = "approve" | "reject" | "mark";
export interface Ink { id: string; pts: [number, number][]; }
/** Per-board review state: a pick per window and ink strokes in window-normalised (0..1) coordinates. */
export interface Marks { picks: Record<string, PickKind>; ink: Record<string, Ink[]> }
export const emptyMarks = (): Marks => ({ picks: {}, ink: {} });

export function togglePick(m: Marks, win: string, pick: PickKind): Marks {
  const { [win]: cur, ...rest } = m.picks;
  return { ...m, picks: cur === pick ? rest : { ...rest, [win]: pick } };
}

export const addInk = (m: Marks, win: string, s: Ink): Marks => ({ ...m, ink: { ...m.ink, [win]: [...(m.ink[win] ?? []), s] } });
export const clearInk = (m: Marks, win: string): Marks => { const { [win]: _x, ...ink } = m.ink; return { ...m, ink }; };

/** `ripple.review/v1` decision_pick envelope for a pick (the dock's own vocabulary). */
export function pickEvent(board: string, win: string, pick: PickKind | null, seq: number) {
  return { type: "ripple.review", v: 1, event_type: "decision_pick", session_id: `desk:${board}`, source_device: "desk", generation: 1, sequence: seq, payload: { card_id: win, pick: pick ?? "none" } };
}

// ---- compare lock ----

/** A zoom/pan inside a dzi window, as the image point at the window centre (0..1) and a zoom over fit. */
export interface View { z: number; cx: number; cy: number }
export const FIT: View = { z: 1, cx: 0.5, cy: 0.5 };
export const clampView = (v: View): View => {
  const z = Math.min(256, Math.max(1, v.z));
  const half = 0.5 / z;
  return { z, cx: Math.min(1 - half, Math.max(half, v.cx)), cy: Math.min(1 - half, Math.max(half, v.cy)) };
};
/** Zoom by `k` keeping the image point under (fx, fy) (window fractions 0..1) fixed. */
export function zoomView(v: View, k: number, fx: number, fy: number): View {
  const z = Math.min(256, Math.max(1, v.z * k));
  const px = v.cx + (fx - 0.5) / v.z, py = v.cy + (fy - 0.5) / v.z;
  return clampView({ z, cx: px - (fx - 0.5) / z, cy: py - (fy - 0.5) / z });
}
export const panView = (v: View, dfx: number, dfy: number): View => clampView({ ...v, cx: v.cx - dfx / v.z, cy: v.cy - dfy / v.z });


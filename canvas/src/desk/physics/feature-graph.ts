/**
 * Causal Feature Dependency Graph: types, snapshot-override parser and pure graph derivers (no DOM, so vitest covers it).
 * Columns: 0 micro-kernel features -> 1 causal mechanisms -> 2 model x effort regimes -> 3 outcomes.
 * Data is domain-general (anonymized task classes + aggregate deltas only). The default set lives in ./feature-graph-data;
 * `snapshot.featureGraph` (physics-snapshot/1, additive + optional) replaces it when it validates.
 */
export type FgStatus = "lift" | "bifurcated" | "hurt" | "pilot";
export type FgCol = 0 | 1 | 2 | 3;
export type FocusId = "all" | "quality" | "spend" | "floor" | "cross";

export interface FgNode { id: string; col: FgCol; group?: string; title: string; sub: string; status: FgStatus; desc: string; metrics: string[] }
export interface FgEdge { s: string; t: string; p: FgStatus; w: number; note: string }
export interface FgBar { name: string; pct: number; label: string; status: FgStatus }
export interface FgConfounder { title: string; note: string }
export interface FgData {
  nodes: FgNode[]; edges: FgEdge[];
  /** which outcome node each focus pill lights up */
  focus: Record<Exclude<FocusId, "all">, string>;
  leverage: { quality: FgBar[]; spend: FgBar[] };
  quarantined: FgConfounder[];
  groups: string[];
}

export const BADGE: Record<FgStatus, string> = { lift: "PROVEN LIFT", bifurcated: "BIFURCATED", hurt: "PROVEN HURT", pilot: "PILOT" };
export const COLUMNS = ["Micro-kernels & features", "Causal mechanisms", "Model × effort", "Outcomes"] as const;
export const FOCUS_PILLS: [FocusId, string][] = [["all", "All clean pathways"], ["quality", "↑ Output quality"], ["spend", "↓ Token / spend"], ["floor", "🛡 Floor stability"], ["cross", "🧬 Cross-model"]];

const STATUSES: FgStatus[] = ["lift", "bifurcated", "hurt", "pilot"];
const str = (v: unknown): v is string => typeof v === "string" && v.length > 0;
const arr = (v: unknown): v is unknown[] => Array.isArray(v);
const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const isStatus = (v: unknown): v is FgStatus => STATUSES.includes(v as FgStatus);

/** Strict structural validation of an untrusted override. Returns null (=> keep default) on any violation. */
export function parseFeatureGraph(raw: unknown): FgData | null {
  if (!obj(raw) || !arr(raw.nodes) || !arr(raw.edges) || !obj(raw.focus) || !obj(raw.leverage) || !arr(raw.quarantined)) return null;
  const nodes: FgNode[] = [];
  for (const n of raw.nodes) {
    if (!obj(n) || !str(n.id) || ![0, 1, 2, 3].includes(n.col as number) || !str(n.title) || !str(n.sub) || !isStatus(n.status) || !str(n.desc)) return null;
    if (!arr(n.metrics) || !n.metrics.every(str)) return null;
    nodes.push({ id: n.id, col: n.col as FgCol, group: str(n.group) ? n.group : undefined, title: n.title, sub: n.sub, status: n.status, desc: n.desc, metrics: n.metrics as string[] });
  }
  const ids = new Set(nodes.map((n) => n.id));
  if (ids.size !== nodes.length || nodes.length === 0) return null;
  const edges: FgEdge[] = [];
  const byId = new Map(nodes.map((n) => [n.id, n]));
  for (const e of raw.edges) {
    if (!obj(e) || !str(e.s) || !str(e.t) || !isStatus(e.p) || typeof e.w !== "number" || !Number.isFinite(e.w) || !str(e.note)) return null;
    const a = byId.get(e.s), b = byId.get(e.t);
    if (!a || !b || b.col !== a.col + 1) return null; // strictly layered: edges only go one column right
    edges.push({ s: e.s, t: e.t, p: e.p, w: Math.max(0.5, Math.min(4, e.w)), note: e.note });
  }
  const focus = {} as FgData["focus"];
  for (const k of ["quality", "spend", "floor", "cross"] as const) { const v = raw.focus[k]; if (!str(v) || byId.get(v)?.col !== 3) return null; focus[k] = v; }
  const bars = (v: unknown): FgBar[] | null => {
    if (!arr(v)) return null; const out: FgBar[] = [];
    for (const b of v) { if (!obj(b) || !str(b.name) || typeof b.pct !== "number" || !Number.isFinite(b.pct) || !str(b.label) || !isStatus(b.status)) return null; out.push({ name: b.name, pct: Math.max(0, Math.min(100, b.pct)), label: b.label, status: b.status }); }
    return out;
  };
  const quality = bars(raw.leverage.quality), spend = bars(raw.leverage.spend);
  if (!quality || !spend) return null;
  const quarantined: FgConfounder[] = [];
  for (const q of raw.quarantined) { if (!obj(q) || !str(q.title) || !str(q.note)) return null; quarantined.push({ title: q.title, note: q.note }); }
  const groups = [...new Set(nodes.filter((n) => n.col === 0).map((n) => n.group ?? ""))];
  return { nodes, edges, focus, leverage: { quality, spend }, quarantined, groups };
}

export interface Reach { nodes: Set<string>; edges: Set<number> }
/** Full upstream + downstream causal subgraph of one node. */
export function reach(d: Pick<FgData, "edges">, id: string): Reach {
  const nodes = new Set([id]), edges = new Set<number>();
  for (const dir of ["down", "up"] as const) {
    const q = [id], seen = new Set([id]);
    while (q.length) {
      const u = q.shift()!;
      d.edges.forEach((e, i) => {
        const [from, to] = dir === "down" ? [e.s, e.t] : [e.t, e.s];
        if (from !== u) return;
        edges.add(i); nodes.add(to);
        if (!seen.has(to)) { seen.add(to); q.push(to); }
      });
    }
  }
  return { nodes, edges };
}
/** Everything upstream of an outcome (its causes), used by the focus pills. */
export function upstream(d: Pick<FgData, "edges">, id: string): Reach {
  const nodes = new Set([id]), edges = new Set<number>(), q = [id];
  while (q.length) {
    const u = q.shift()!;
    d.edges.forEach((e, i) => { if (e.t !== u) return; edges.add(i); if (!nodes.has(e.s)) { nodes.add(e.s); q.push(e.s); } });
  }
  return { nodes, edges };
}
/** Active subgraph for the current state; null = nothing dimmed. A node selection wins over a pill. */
export function activeReach(d: FgData, focus: FocusId, selected: string | null): Reach | null {
  if (selected && d.nodes.some((n) => n.id === selected)) return reach(d, selected);
  if (focus === "all") return null;
  return upstream(d, d.focus[focus]);
}
export const rankBars = (b: FgBar[]) => [...b].sort((x, y) => y.pct - x.pct);

export interface Laid { id: string; x: number; y: number; w: number; h: number }
export const LAYOUT = { width: 1000, colX: [8, 322, 576, 822], colW: [262, 196, 196, 170], top: 38, rowH: 40, rowGap: 8, groupH: 24, groupGap: 8 } as const;
/** Deterministic layered layout: column 0 stacks by group, the others spread evenly over the same height. */
export function layout(d: Pick<FgData, "nodes">): { boxes: Map<string, Laid>; groupLabels: { label: string; y: number }[]; height: number } {
  const L = LAYOUT, boxes = new Map<string, Laid>(), groupLabels: { label: string; y: number }[] = [];
  let y: number = L.top, last: string | undefined;
  for (const n of d.nodes.filter((n) => n.col === 0)) {
    if (n.group !== last) { if (last !== undefined) y += L.groupGap; groupLabels.push({ label: n.group ?? "", y: y + 14 }); y += L.groupH; last = n.group; }
    boxes.set(n.id, { id: n.id, x: L.colX[0], y, w: L.colW[0], h: L.rowH }); y += L.rowH + L.rowGap;
  }
  const height = y + 6, span = height - L.top - 6;
  for (const c of [1, 2, 3] as const) {
    const col = d.nodes.filter((n) => n.col === c), h = c === 3 ? 62 : L.rowH + 6, step = col.length > 1 ? (span - h) / (col.length - 1) : 0;
    col.forEach((n, i) => boxes.set(n.id, { id: n.id, x: L.colX[c], y: L.top + (col.length > 1 ? i * step : (span - h) / 2), w: L.colW[c], h }));
  }
  return { boxes, groupLabels, height };
}
export const edgePath = (a: Laid, b: Laid) => { const x1 = a.x + a.w, y1 = a.y + a.h / 2, x2 = b.x, y2 = b.y + b.h / 2, mx = (x1 + x2) / 2; return `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`; };

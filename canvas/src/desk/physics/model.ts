/**
 * Physics Control Center model: pure functions over the `physics-snapshot/1` payload
 * (sci-fi atlas/CONTRACT.md, served as GET /api/desk/physics-snapshot). No DOM, so vitest covers it.
 */
export type Layer = "crm" | "project" | "all";
export type Tab = "atlas" | "charts" | "control";
export type Facet = "all" | "bottlenecks";

export interface Item {
  id: string; name: string; kind: string; layer: "crm" | "project" | "cross";
  lane?: string; status?: string; desc?: string; src?: string; owner?: string; next?: string;
  role?: string; score?: number; scores?: Record<string, number>; category?: string;
}
export interface Link { from: string; to: string; layer: string; relation: string }
export interface Decision {
  id: string; title: string; status: string; why: string; owner?: string; src?: string;
  actions: { kind: string; ref: string; allowed_kinds?: string[]; requires_owner_approval?: boolean }[];
}
export interface Snapshot {
  schema: "physics-snapshot/1"; board: "physics";
  atlas: { layers: string[]; items: Item[]; links: Link[]; dimensions?: unknown[] };
  telemetry: Telemetry; decisions: Decision[];
  /** Additive, optional (physics-snapshot/1 is unchanged). Absent => render exactly as before. See ./live.ts. */
  live?: import("./live").Live;
}
export interface Telemetry {
  /** Additive, optional: hourly publisher rows (numeric aggregates only). */
  live_roi?: { ts_utc: string; total_burn_hr: number; llm_usd_60m: number; infra_usd_hr: number; est_cum_spend_usd: number; over_200k_total: number; cliff_extra_usd_total: number }[];
  burn: { allocations: { priority: string; problem: string; share_pct: number; usd: number }[]; budget_usd: number; llm_hard_cap_usd: number; remaining_usd: number; spent_usd: number; src?: string[] };
  climbs: {
    cairn?: { receipts: { target: string; wave: number; speedup: number | null; passed: boolean; bit_exact: boolean | null; claim?: string; created_utc?: string }[] };
    ple?: { points: { model: string; score: number; thinking?: string; usd_per_task: number; conditional_audit: boolean }[] };
    squares?: { series: { n: number; L: number; trivial_term: number; kaggle_term: number; iv_valid?: boolean }[]; n_range?: [number, number]; n_improved_over_trivial?: number; n_nagamochi_exact?: number; excess_reduction_pct?: number; note?: string };
    tao?: { tao3_best_certified?: number; tao6_best_certified?: number };
    vqcc?: { series: { m_thc: number; lambda_end: number; frobenius_end: number; cost_proxy: number; lam_w: number }[]; invsqrt_configs?: { checked: number; passing: number }; note?: string };
  };
  distance_to_target: { climb: string; current: number | Record<string, number>; metric: string; pct_to_target: number | null; target: number | null; unit?: string; note?: string }[];
}

export const isSnapshot = (v: unknown): v is Snapshot => {
  const s = v as Snapshot | null;
  return !!s && s.schema === "physics-snapshot/1" && Array.isArray(s.atlas?.items) && Array.isArray(s.atlas?.links) && !!s.telemetry?.climbs && Array.isArray(s.decisions);
};

export interface View { layer: Layer; lane: string; stage: string; facet: Facet }
export const DEFAULT_VIEW: View = { layer: "all", lane: "all", stage: "all", facet: "all" };

const BLOCKED = /block|quota|stuck|fail|retire/i;
export const isBottleneck = (i: Item) => BLOCKED.test(i.status ?? "") && !/^DONE/i.test(i.status ?? "") ;

export function laneNames(items: Item[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of items) if (i.kind === "lane" && i.lane) out[i.lane] = i.name.replace(/^Lane\s+\S+?:\s*/i, "");
  return out;
}
export const lanesOf = (items: Item[]) => [...new Set(items.map((i) => i.lane).filter((l): l is string => !!l))].sort();
/** CRM outreach stages are the CRM items' statuses (target, open, READY TO SEND ...). Dates are activity stamps, not stages. */
export const stagesOf = (items: Item[]) => [...new Set(items.filter((i) => i.layer === "crm" && i.kind !== "activity").map((i) => i.status).filter((s): s is string => !!s))].sort();

export function visibleItems(items: Item[], v: View): Item[] {
  return items.filter((i) => {
    if (v.layer !== "all" && i.layer !== v.layer && i.layer !== "cross") return false;
    if (v.lane !== "all" && (i.lane ?? "") !== v.lane) return false;
    if (v.stage !== "all" && !(i.layer === "crm" && i.status === v.stage)) return false;
    if (v.facet === "bottlenecks" && !isBottleneck(i)) return false;
    return true;
  });
}
export const visibleLinks = (links: Link[], shown: Item[]) => {
  const ids = new Set(shown.map((i) => i.id));
  return links.filter((l) => ids.has(l.from) && ids.has(l.to));
};

/** One hop around `id`, plus itself. */
export function neighbourhood(id: string, links: Link[]): string[] {
  const out = new Set([id]);
  for (const l of links) { if (l.from === id) out.add(l.to); else if (l.to === id) out.add(l.from); }
  return [...out];
}

const PALETTE: [string, string][] = [
  ["#c27c0e", "#ffbf4d"], ["#2b8a93", "#5fd3dc"], ["#c2457a", "#ff86b8"], ["#2f6fd6", "#6ea8ff"],
  ["#d6453d", "#ff6b5f"], ["#5a9a3a", "#9be36b"], ["#7a5ad6", "#b79cff"], ["#8a8a8a", "#c8c8c8"],
];
const KIND_NAME: Record<string, string> = {
  account: "Accounts", contact: "Contacts", opportunity: "Opportunities", activity: "Activity", lane: "Lanes", climb: "Hill climbs",
  compute: "Compute", falsifier: "Falsifiers", antibody: "Antibodies", task: "Tasks",
};
const RANK: Record<string, number> = { lane: 0, climb: 1, compute: 2, task: 3, falsifier: 4, antibody: 5, account: 6, opportunity: 7, contact: 8, activity: 9 };

export interface AtlasInput { items: (Item & { path: [string, string, number?][]; sort: number })[]; groups: { id: string; name: string; color: string; night: string; ask: string }[] }

/** Radial-atlas input. One layer: ring 1 = lane, ring 2 = kind, ring 3 = status. All: ring 1 = layer, ring 2 = lane, ring 3 = kind. */
export function atlasInput(all: Item[], v: View): AtlasInput {
  const shown = visibleItems(all, v), names = laneNames(all);
  const single = v.layer !== "all";
  const laneName = (l?: string) => (l ? `Lane ${l}${names[l] ? ` · ${names[l]}` : ""}` : "Cross-lane");
  const top = (i: Item): [string, string] => single ? [i.lane || "x", laneName(i.lane || undefined)] : [i.layer, i.layer === "crm" ? "CRM" : i.layer === "project" ? "Project architecture" : "Cross"];
  const items = shown.map((i) => {
    const [t, tn] = top(i);
    const kind: [string, string, number] = [i.kind, KIND_NAME[i.kind] ?? i.kind, RANK[i.kind] ?? 20];
    const status: [string, string] = [(i.status ?? "none").toLowerCase().replace(/\W+/g, "-"), i.status ?? "—"];
    const path = (single ? [[t, tn], kind, status] : [[t, tn], [i.lane || "x", laneName(i.lane || undefined)], kind]) as [string, string, number?][];
    return { ...i, path, sort: RANK[i.kind] ?? 20 };
  });
  const seen = new Map<string, string>();
  for (const i of items) seen.set(i.path[0]![0], i.path[0]![1]);
  const groups = [...seen].sort(([a], [b]) => a.localeCompare(b)).map(([id, name], n) => ({ id, name, color: PALETTE[n % PALETTE.length]![0], night: PALETTE[n % PALETTE.length]![1], ask: name }));
  return { items, groups };
}

// ---- drawer facts -------------------------------------------------------------------------------------------------
export interface Fact { label: string; value: string; href?: string; tone?: "bad" | "ok" | "warn"; go?: string; gos?: { id: string; name: string }[] }
const REPO = "https://github.com/kvnloo/sci-fi/blob/main/";
const isPath = (s?: string) => !!s && /[/.]/.test(s) && !/\s/.test(s);

export function drawerFacts(item: Item, all: Item[], links: Link[]): Fact[] {
  const by = new Map(all.map((i) => [i.id, i]));
  const near = neighbourhood(item.id, links).filter((x) => x !== item.id).map((x) => by.get(x)).filter((x): x is Item => !!x);
  const of = (k: string) => near.filter((n) => n.kind === k);
  const src: Fact[] = item.src ? [{ label: "Receipt / source", value: item.src, href: isPath(item.src.split(" ")[0]) ? REPO + item.src.split(" ")[0] : undefined }] : [];
  const lane: Fact[] = item.lane ? [{ label: "Lane", value: `Lane ${item.lane}${laneNames(all)[item.lane] ? ` · ${laneNames(all)[item.lane]}` : ""}` }] : [];
  const nearFacts = (label: string, xs: Item[]): Fact[] => xs.length ? [{ label, value: xs.map((x) => x.name).join(" · "), go: xs[0]!.id, gos: xs.map((x) => ({ id: x.id, name: x.name })) }] : [];
  if (item.layer === "crm") {
    const act = of("activity")[0];
    return [
      { label: "Stage", value: item.status ?? "—", tone: isBottleneck(item) ? "bad" : undefined },
      ...nearFacts("Organization", item.kind === "account" ? [item] : of("account")),
      ...(item.role ? [{ label: "Role", value: item.role }] : []),
      { label: "Last activity", value: act ? `${act.name} (${act.status})` : item.kind === "activity" ? `${item.name} (${item.status})` : "None logged" },
      { label: "Next action", value: item.next ?? act?.next ?? (item.desc ?? "Not set") },
      ...(item.score != null ? [{ label: "Score", value: String(item.score) }] : []),
      ...lane, ...nearFacts("Linked", of("opportunity").concat(of("contact"))), ...src,
    ];
  }
  return [
    { label: "Status", value: item.status ?? "—", tone: isBottleneck(item) ? "bad" : /live|done|active/i.test(item.status ?? "") ? "ok" : undefined },
    ...(item.desc ? [{ label: "What", value: item.desc }] : []),
    ...lane,
    ...(item.kind === "falsifier" ? [{ label: "Verdict", value: item.status ?? "—" }] : []),
    ...(item.kind === "antibody" ? [{ label: "Category", value: item.category ?? "—" }] : []),
    ...nearFacts("Compute node", of("compute")), ...nearFacts("Falsifiers", of("falsifier")), ...nearFacts("Antibodies", of("antibody")),
    ...nearFacts("Hill climbs", of("climb")), ...nearFacts("Tasks", of("task")),
    ...(item.owner ? [{ label: "Owner", value: item.owner }] : []), ...src,
  ];
}

// ---- headline numbers ---------------------------------------------------------------------------------------------
export interface Gauge { id: string; label: string; pct: number | null; text: string; sub: string; beat?: boolean }
const LABEL: Record<string, string> = { squares: "Squares in Squares", vqcc: "VQCC invsqrt configs", tao6: "Tao #6 autocorrelation", cairn: "Cairn AutoKernel", tao3: "Tao #3" };
export function gauges(t: Telemetry): Gauge[] {
  return t.distance_to_target.map((d) => {
    if (d.climb === "cairn" && typeof d.current === "object") {
      const best = Math.max(...Object.values(d.current));
      return { id: d.climb, label: LABEL.cairn!, pct: null, text: `${best.toFixed(1)}×`, sub: `best bit-exact speedup · ${Object.keys(d.current).length} kernels · no committed target` };
    }
    const cur = d.current as number;
    const beat = d.target != null && d.pct_to_target == null && cur > d.target;
    return {
      id: d.climb, label: LABEL[d.climb] ?? d.climb, pct: d.pct_to_target,
      text: d.pct_to_target != null ? `${d.pct_to_target.toFixed(0)}%` : beat ? `+${(((cur - d.target!) / d.target!) * 100).toFixed(0)}%` : String(cur),
      sub: `${cur}${d.target != null ? ` of ${d.target}` : ""} · ${d.unit ?? d.metric}`, beat,
    };
  });
}

// ---- voice -> UI intents ------------------------------------------------------------------------------------------
export type Intent =
  | { t: "layer"; layer: Layer } | { t: "tab"; tab: Tab } | { t: "lane"; lane: string } | { t: "facet"; facet: Facet }
  | { t: "focus"; id: string; chart?: string } | { t: "clear" } | { t: "self" };
const CLIMBS: [RegExp, string][] = [
  [/\bvqcc\b|\bthc\b|\bconvergence\b/, "vqcc"], [/\bsquares?\b/, "squares"], [/\bple\b|\bpareto\b/, "ple"],
  [/\bcairn\b|\bautokernel\b|\bkernel\b/, "cairn"], [/\bburn\b|\brunway\b|\bcompute\b|\bspend\b/, "burn"], [/\btao\s?3\b/, "tao3"], [/\btao\s?6\b/, "tao6"],
];
/** Maps a z0live voice verb (switch_board / focus_card / zoom ...) to what the control center should do, or null. */
export function intentOf(c: { verb: string; target?: string; board?: string; utterance?: string }): Intent | null {
  const t = ` ${[c.board, c.target, c.utterance].filter(Boolean).join(" ").toLowerCase().replace(/[^a-z0-9# ]+/g, " ")} `;
  if (c.verb === "switch_board" && /\bphysics\b/.test(t) && !/\b(crm|project|layer)\b/.test(t)) return { t: "self" };
  if (/\bcrm\b|\bcustomers?\b|\boutreach\b/.test(t)) return { t: "layer", layer: "crm" };
  if (/\bproject\b|\barchitecture\b/.test(t)) return { t: "layer", layer: "project" };
  if (/\ball (layers?|nodes?)\b|\beverything\b|\bboth layers\b/.test(t)) return { t: "layer", layer: "all" };
  if (/\bbottlenecks?\b|\bblockers?\b|\bblocked\b/.test(t)) return { t: "facet", facet: "bottlenecks" };
  const lane = /\blane\s*(1a|1b|2|3|4|5)\b/.exec(t);
  if (lane) return { t: "lane", lane: lane[1]!.toUpperCase() };
  for (const [re, id] of CLIMBS) if (re.test(t)) return { t: "focus", id, chart: id };
  if (/\b(graphs?|charts?|hill ?climbs?|dashboards?)\b/.test(t)) return { t: "tab", tab: "charts" };
  if (/\b(decisions?|how close|control|actions?|deck)\b/.test(t)) return { t: "tab", tab: "control" };
  if (/\b(atlas|map|architecture)\b/.test(t)) return { t: "tab", tab: "atlas" };
  if (/\b(clear|reset|back|zoom out|overview|show all)\b/.test(t)) return { t: "clear" };
  return null;
}
/** Which atlas node a climb id names. */
export const climbNode = (id: string, items: Item[]) => items.find((i) => i.id === `climb:${id}` || i.id === id)?.id ?? null;

export function nextView(v: View, i: Intent): View {
  switch (i.t) {
    case "layer": return { ...DEFAULT_VIEW, layer: i.layer };
    case "lane": return { ...v, lane: i.lane };
    case "facet": return { ...v, facet: i.facet };
    case "clear": return DEFAULT_VIEW;
    default: return v;
  }
}

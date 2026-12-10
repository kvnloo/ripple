/**
 * Pure adapter builder for the Atlas lens: turns the physics-snapshot nodes into an atlas-engine `createAtlasApp`
 * adapter (command menu, Radial/Tree/Wall, metro card, Similar-with-why, Portfolio, Dissect, Ask). No DOM, so vitest
 * covers it. Only the engine's public adapter contract is used (no engine patches).
 */
import { RELATION_COLOR } from "./atlas-helpers";
import { drawerFacts, isBottleneck, neighbourhood, type AtlasInput, type Item, type Link, type Layer } from "./model";

export type LensItem = AtlasInput["items"][number] & { sub: string; text: string; m: Record<string, number>; receipt?: string };

const RUNNING = /running|live|active|in.?progress|wip/i;
const CLIFF = /cliff|quota|over|burn/i;
/** 0..1 "something is happening here" for the engine's ambient pulse: running work and cliff/quota nodes ring. */
export function activityOf(i: Pick<Item, "status" | "kind" | "name">): number {
  const s = `${i.status ?? ""} ${i.name}`;
  if (/^DONE/i.test(i.status ?? "")) return 0;
  if (CLIFF.test(s) && /block|quota|fail|over|cliff/i.test(s)) return 1;
  if (RUNNING.test(i.status ?? "")) return 0.75;
  if (isBottleneck(i as Item)) return 0.55;
  return 0;
}

export const healthOf = (i: Item): "blocked" | "running" | "done" | "idle" =>
  /^DONE/i.test(i.status ?? "") ? "done" : isBottleneck(i) ? "blocked" : RUNNING.test(i.status ?? "") ? "running" : "idle";

/** Item ids that touch two or more of `ids` (the shared neighbours Dissect lights up). */
export function sharedNeighbours(ids: string[], links: Link[]): string[] {
  const hits = new Map<string, Set<string>>();
  for (const l of links) {
    for (const [a, b] of [[l.from, l.to], [l.to, l.from]] as const) if (ids.includes(a) && !ids.includes(b)) (hits.get(b) ?? hits.set(b, new Set()).get(b)!).add(a);
  }
  return [...hits].filter(([, s]) => s.size >= 2).map(([id]) => id);
}

export interface CrossLink { from: string; to: string; alpha: number; w: number; color: string; relation: string }
/** Threads around one item, coloured by relation (the slice-1 behaviour: meaning readable before any leaf is tapped). */
export const linksAround = (id: string, links: Link[]): CrossLink[] =>
  links.filter((l) => l.from === id || l.to === id).map((l) => ({ from: l.from, to: l.to, alpha: 0.85, w: 1.8, color: RELATION_COLOR(l.relation), relation: l.relation }));

const escHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export interface LensOpts {
  input: AtlasInput; all: Item[]; links: Link[]; layer: Layer;
  /** extra haptic hook (the engine's own gestures already buzz on holds/taps) */
  haptic?: (kind: string) => void; askEndpoint?: string | null;
}

export function buildLensItems(input: AtlasInput, links: Link[]): LensItem[] {
  const deg = new Map<string, number>();
  for (const l of links) { deg.set(l.from, (deg.get(l.from) ?? 0) + 1); deg.set(l.to, (deg.get(l.to) ?? 0) + 1); }
  return input.items.map((i) => ({ ...i, src: undefined, receipt: i.src, sub: `${i.kind}${i.status ? ` · ${i.status}` : ""}`, text: i.desc ?? "", m: { degree: deg.get(i.id) ?? 0, ...(i.score != null ? { score: i.score } : {}) } }));
}

export function buildLensAdapter(o: LensOpts) {
  const { input, all, links, layer } = o;
  const byId = new Map(all.map((i) => [i.id, i]));
  const adj = new Map<string, Map<string, string>>();
  for (const l of links) {
    (adj.get(l.from) ?? adj.set(l.from, new Map()).get(l.from)!).set(l.to, l.relation);
    (adj.get(l.to) ?? adj.set(l.to, new Map()).get(l.to)!).set(l.from, l.relation);
  }
  const single = layer !== "all";
  const sharedN = (a: Item, b: Item) => { const A = adj.get(a.id), B = adj.get(b.id); if (!A || !B) return 0; let n = 0; for (const k of A.keys()) if (B.has(k)) n++; return n; };

  const adapter = {
    id: "physics-lens", title: "Physics", noun: ["node", "nodes"] as [string, string], caps: false, pretty: "node",
    levels: single ? ["Lane", "Kind", "Status", "Node"] : ["Layer", "Lane", "Kind", "Node"],
    groups: input.groups,
    media: false, panel: "wide", api: null, embedMissing: false, defaultTheme: "dark",
    searchPlaceholder: "Search nodes, lanes, receipts…",
    commandMenu: true, menuPillLabel: "Atlas",
    layouts: ["radial", "tree", "wall"], defaultLayout: "radial",
    layout: { share: "sqrt" }, // big groups no longer swallow the circle
    metroCard: true,
    themes: false,
    tabs: ["track", "similar", "library", "dissect", "portfolio", ...(o.askEndpoint ? ["ask"] : [])],
    views: { track: "Node" },
    emptyTitle: "No node selected",
    tapHint: "Tap a node to zoom in on it and its neighbours.",
    lenses: [
      { id: "path", name: single ? "Lane" : "Layer" },
      { id: "health", name: "Health", legend: "blocked · running · done · idle", groups: [
        { id: "blocked", name: "Blocked", color: "#d6453d", night: "#ff6b5f", ask: "bottlenecks" },
        { id: "running", name: "Running", color: "#c27c0e", night: "#ffbf4d", ask: "in flight" },
        { id: "done", name: "Done", color: "#5a9a3a", night: "#9be36b", ask: "finished" },
        { id: "idle", name: "Idle", color: "#8a8a8a", night: "#c8c8c8", ask: "waiting" },
      ], of: (t: Item) => healthOf(t) },
      { id: "degree", name: "Connections", legend: "isolated → hub", key: "degree", bands: ["Isolated", "Linked", "Connected", "Hub"], stops: [[64, 120, 220], [95, 211, 220], [236, 232, 223], [244, 178, 90]] },
    ],
    facets: [
      { id: "bottlenecks", name: "Bottlenecks", group: "Health", test: (t: Item) => isBottleneck(t) },
      { id: "running", name: "Running", group: "Health", test: (t: Item) => healthOf(t) === "running" },
      { id: "linked", name: "Has links", group: "Shape", test: (t: Item) => (adj.get(t.id)?.size ?? 0) > 0 },
    ],
    pins: [{ id: "crm", label: "CRM", title: "Only CRM nodes", test: (t: Item) => t.layer === "crm" }, { id: "project", label: "Project", title: "Only project-architecture nodes", test: (t: Item) => t.layer === "project" }],
    radius: (t: Item) => t.score ?? null,
    activity: (t: Item) => activityOf(t),
    hay: (t: Item & { sub: string; text: string; receipt?: string }) => ({ title: t.name, author: t.sub, meta: `${t.lane ?? ""} ${t.kind} ${t.status ?? ""} ${t.owner ?? ""} ${t.receipt ?? t.src ?? ""}`, desc: t.text }),
    // Similar, with the reason stated: linked / same lane / shared neighbours / same status
    scorers: [
      { id: "link", w: 3, score: (a: Item, b: Item) => (adj.get(a.id)?.has(b.id) ? 1 : 0), why: (a: Item, b: Item) => `linked · ${adj.get(a.id)?.get(b.id) ?? "related"}` },
      { id: "shared", w: 2, score: (a: Item, b: Item) => { const n = sharedN(a, b); return n ? Math.min(1, n / 3) : 0; }, why: (a: Item, b: Item) => `${sharedN(a, b)} shared neighbour${sharedN(a, b) === 1 ? "" : "s"}` },
      { id: "lane", w: 1, score: (a: Item, b: Item) => (a.lane && a.lane === b.lane ? 1 : 0), why: (a: Item) => `same lane · ${a.lane}` },
      { id: "kind", w: 0.6, score: (a: Item, b: Item) => (a.kind === b.kind ? 1 : 0), why: (a: Item) => `same kind · ${a.kind}` },
      { id: "status", w: 0.6, score: (a: Item, b: Item) => (a.status && a.status === b.status ? 1 : 0), why: (a: Item) => `same status · ${a.status}` },
    ],
    similarFallback: "same neighbourhood", teaseLabel: "Neighbours",
    portfolio: {
      columns: [
        { id: "name", name: "Node", value: (t: Item) => t.name, sort: (t: Item) => t.name.toLowerCase() },
        { id: "kind", name: "Kind", value: (t: Item) => t.kind },
        { id: "status", name: "Status", value: (t: Item) => t.status ?? "" },
        { id: "lane", name: "Lane", value: (t: Item) => t.lane ?? "" },
        { id: "links", name: "Links", num: true, mono: true, value: (t: Item & { m?: { degree?: number } }) => t.m?.degree ?? 0 },
        { id: "owner", name: "Owner", value: (t: Item) => t.owner ?? "" },
      ],
      sort: { col: "links", dir: "desc" },
    },
    dissect: {
      sharedNodes: (items: Item[]) => sharedNeighbours(items.map((i) => i.id), links),
      crossLinks: (items: Item[]): CrossLink[] => {
        const ids = items.map((i) => i.id), shared = new Set(sharedNeighbours(ids, links));
        return links.filter((l) => (ids.includes(l.from) && shared.has(l.to)) || (ids.includes(l.to) && shared.has(l.from)))
          .map((l) => ({ from: l.from, to: l.to, alpha: 0.9, w: 2, color: "#ffbf4d", relation: l.relation }));
      },
      render: (items: Item[], { esc = escHtml }: { esc?: (s: string) => string } = {}) => {
        if (!items.length) return `<div class="pcc-dx"><h3>Compare nodes</h3><p>Shift-click nodes or tap <b>+ Dissect</b> on a card. Neighbours they share light up in gold.</p></div>`;
        const shared = sharedNeighbours(items.map((i) => i.id), links).map((id) => byId.get(id)).filter((x): x is Item => !!x);
        return `<div class="pcc-dx"><h3>${items.length} node${items.length === 1 ? "" : "s"} compared</h3>
          <ul>${items.map((i) => `<li><button type="button" class="pcc-go" data-act="go" data-id="${esc(i.id)}">${esc(i.name)}</button><small>${esc(i.kind)} · ${esc(i.status ?? "—")}</small></li>`).join("")}</ul>
          <h4>Shared neighbours <small>${shared.length}</small></h4>
          ${shared.length ? `<ul>${shared.map((s) => `<li><button type="button" class="pcc-go" data-act="go" data-id="${esc(s.id)}">${esc(s.name)}</button><small>${esc(s.kind)}</small></li>`).join("")}</ul>` : `<p>Nothing links two of these. Add one more node, or one that shares a lane.</p>`}</div>`;
      },
    },
    ...(o.askEndpoint ? { ask: {
      endpoint: o.askEndpoint, title: "Ask about this node", note: "Answers come from the published snapshot, with sources.",
      context: (t: Item) => `${t.name} (${t.kind}, ${t.status ?? "no status"}). ${t.desc ?? ""}`,
      global: { title: "Ask the physics board", cta: "Ask about all nodes", context: (items: Item[]) => items.slice(0, 40).map((t) => `${t.name} [${t.kind}/${t.status ?? "-"}]`).join("; ") },
    } } : {}),
    itemLinks: (t: Item) => linksAround(t.id, links),
    /** The drawer content from slice 1, now inside the engine card: facts + one clickable button per neighbour. */
    card: (t: Item, { esc = escHtml }: { esc?: (s: string) => string } = {}) => {
      const it = byId.get(t.id); if (!it) return "";
      const facts = drawerFacts(it, all, links);
      const rows = facts.map((f) => `<div class="pcc-fact ${f.tone ?? ""}"><dt>${esc(f.label)}</dt><dd>${
        f.href ? `<a href="${esc(f.href)}" target="_blank" rel="noreferrer">${esc(f.value)}</a>`
        : f.gos ? f.gos.map((g, k) => `${k ? " · " : ""}<button type="button" class="pcc-go" data-testid="neighbour-link" data-act="go" data-id="${esc(g.id)}">${esc(g.name)}</button>`).join("")
        : esc(f.value)}</dd></div>`).join("");
      const rel = [...(adj.get(t.id) ?? [])].map(([id, r]) => `<span class="pcc-rel" style="--c:${RELATION_COLOR(r)}">${esc(r)}${byId.get(id) ? ` → ${esc(byId.get(id)!.name)}` : ""}</span>`).join("");
      return `<div class="pcc-facts" data-testid="drawer"><dl>${rows}</dl>${rel ? `<div class="pcc-rels" aria-label="Relations">${rel}</div>` : ""}<small class="pcc-foot">${neighbourhood(t.id, links).length - 1} linked node${neighbourhood(t.id, links).length === 2 ? "" : "s"} in focus${isBottleneck(it) ? " · bottleneck" : ""}</small></div>`;
    },
    rowSub: (t: Item & { sub: string }) => t.sub,
    onAction: (act: string, el: HTMLElement, ctx: { select(id: string, o?: object): void }) => {
      if (act !== "go" || !el.dataset.id) return false;
      o.haptic?.("touch");
      ctx.select(el.dataset.id, { fly: true, view: "track" });
      return true;
    },
  };
  return adapter;
}

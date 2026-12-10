/**
 * Compat shim: `physics-snapshot/1` (what sci-fi publishes to /api/boards/physics) -> `board/1`.
 * This file and ./index.ts are the ONLY place in the frontend allowed to know a board's domain; the engine in ../
 * renders whatever `board/1` it is handed (tests/board-guard.test.ts enforces that).
 */
import type { AtlasItem, Block, Board, Cell, Column, Leaf, Point, Row, Tone } from "../contract";

type O = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const obj = (v: unknown): v is O => typeof v === "object" && v !== null && !Array.isArray(v);
const arr = (v: unknown): O[] => (Array.isArray(v) ? (v.filter(obj) as O[]) : []);
const leaf = (v: unknown): Leaf | null => (obj(v) && "v" in v ? (v as Leaf) : null);
const num = (v: unknown): number | null => { const l = leaf(v); const x = l ? l.v : v; return typeof x === "number" && Number.isFinite(x) ? x : null; };
const cellOf = (v: unknown): Cell => (leaf(v) ?? (typeof v === "number" || typeof v === "string" ? v : null));

export const isPhysicsSnapshot = (v: unknown): v is O => obj(v) && v.schema === "physics-snapshot/1" && obj(v.atlas) && Array.isArray(v.decisions);

const GROUP_NAME: Record<string, string> = { crm: "CRM", project: "Project architecture", cross: "Cross" };
const FLAGGED = /block|quota|stuck|fail|retire/i;

function atlasBlock(s: O): Block {
  const items: AtlasItem[] = arr(s.atlas.items).map((i) => ({
    id: String(i.id), name: String(i.name ?? i.id), kind: String(i.kind ?? "node"), group: String(i.layer ?? "cross"), cluster: i.lane ? String(i.lane) : undefined,
    status: i.status != null ? String(i.status) : undefined, tone: FLAGGED.test(String(i.status ?? "")) && !/^DONE/i.test(String(i.status ?? "")) ? "bad" : undefined,
    desc: i.desc, src: i.src, owner: i.owner, next: i.next,
  }));
  const ids = [...new Set(items.map((i) => i.group))];
  return { t: "atlas", id: "atlas", groups: ids.map((id) => ({ id, name: GROUP_NAME[id] ?? id })), items, links: arr(s.atlas.links).map((l) => ({ from: String(l.from), to: String(l.to), relation: String(l.relation ?? "related") })) };
}

function liveViews(live: O): Board["views"] {
  const views: Board["views"] = [];
  const cost = obj(live.cost) ? live.cost : {}, ple = obj(live.ple) ? live.ple : {};
  const tasks = arr(ple.tasks), th = typeof ple.threshold === "number" ? ple.threshold : 0.9;
  const atTarget = tasks.filter((t) => (num(t.current) ?? -1) >= th).length;
  const kag = arr(cost.kaggle)[0];

  const taskCols: Column[] = [
    { id: "id", label: "Task" }, { id: "status", label: "Status" }, { id: "current", label: "Current", fmt: "num4", num: true, phone: true },
    { id: "baseline", label: "Baseline", fmt: "num4", num: true, phone: true }, { id: "trap", label: "Trap" },
  ];
  const taskRows: Row[] = tasks.map((t) => {
    const cur = num(t.current);
    return { id: String(t.id), tone: cur != null && cur >= th ? "ok" : undefined, cells: { id: String(t.id), status: String(t.status_code ?? "unknown"), current: cellOf(t.current), baseline: cellOf(t.baseline), trap: cellOf(t.trap) } };
  });
  views.push({
    id: "overview", title: "Overview", blocks: [
      { t: "kpis", items: [
        { id: "runway", label: "Days to freeze", value: cellOf(obj(cost.runway) ? cost.runway.days_to_freeze : null), fmt: "num" },
        { id: "burn", label: "Burn / hr", value: cellOf(cost.burn_hr), fmt: "usd2" },
        { id: "quality", label: `Tasks ≥ ${th}`, value: { v: atTarget, prov: "measured" }, fmt: "int", sub: `of ${tasks.length}` },
        ...(kag ? [{ id: "gap", label: String(kag.name ?? "Leaderboard") + " gap", value: cellOf(kag.gap_pct), fmt: "pct" as const, goto: "standings" }] : []),
      ] },
      { t: "table", id: "tasks", title: "Tasks", columns: taskCols, rows: taskRows, sort: { col: "current", dir: "desc" } },
    ],
  });

  const arms = arr(ple.arms);
  const pts: Point[] = arms.map((a) => ({ x: num(a.usd_per_task), y: num(a.mean), label: String(a.label ?? a.id), r: num(a.cliff_calls) ?? 0 }));
  views.push({
    id: "leaderboard", title: "Leaderboard", blocks: [
      { t: "chart", id: "pareto", kind: "scatter", title: "Accuracy vs cost per task", x: { label: "$ / task", log: true }, y: { label: "mean score", min: 0, max: 1 }, series: [{ name: "arms", points: pts }] },
      { t: "table", id: "arms", title: "Profiles", columns: [
        { id: "label", label: "Profile" }, { id: "mean", label: "Mean", fmt: "num4", num: true, phone: true }, { id: "n", label: "n", fmt: "int", num: true, phone: true },
        { id: "usd", label: "$/task", fmt: "usd2", num: true, phone: true }, { id: "cache", label: "Cache", fmt: "pct", num: true }, { id: "cliff", label: "Cliff calls", fmt: "int", num: true },
      ], rows: arms.map((a) => ({ id: String(a.id), cells: { label: String(a.label ?? a.id), mean: cellOf(a.mean), n: typeof a.n === "number" ? a.n : null, usd: cellOf(a.usd_per_task), cache: cellOf(a.cache_pct), cliff: cellOf(a.cliff_calls) } })), sort: { col: "mean", dir: "desc" } },
    ],
  });

  const vms = arr(cost.vms);
  views.push({
    id: "fleet", title: "Runs / Fleet", blocks: [
      { t: "table", id: "vms", title: "Machines", columns: [
        { id: "name", label: "Machine" }, { id: "tier", label: "Tier" }, { id: "usd_hr", label: "$/hr", fmt: "usd2", num: true, phone: true }, { id: "sc", label: "Score/$", fmt: "num", num: true, phone: true },
        { id: "cache", label: "Cache", fmt: "pct", num: true }, { id: "cliff", label: "Cliff calls", fmt: "int", num: true }, { id: "action", label: "Action", phone: true },
      ], rows: vms.map((m) => ({ id: String(m.name), tone: ((num(m.cliff_calls) ?? 0) > 0 ? "warn" : undefined) as Tone | undefined, cells: { name: String(m.name), tier: String(m.tier ?? ""), usd_hr: cellOf(m.usd_hr), sc: cellOf(m.sc_per_usd), cache: cellOf(m.cache_pct), cliff: cellOf(m.cliff_calls), action: String(m.action ?? "") } })), sort: { col: "usd_hr", dir: "desc" } },
    ],
  });

  views.push({
    id: "standings", title: "Standings", blocks: [
      { t: "table", id: "kaggle", title: "Competitions", columns: [
        { id: "name", label: "Competition" }, { id: "ours", label: "Ours", fmt: "int", num: true, phone: true }, { id: "leader", label: "Leader", fmt: "int", num: true, phone: true },
        { id: "gap", label: "Gap", fmt: "pct", num: true, phone: true }, { id: "subs", label: "Subs", fmt: "int", num: true }, { id: "prize", label: "Prize", fmt: "usd", num: true },
      ], rows: arr(cost.kaggle).map((k) => ({ id: String(k.slug ?? k.name), cells: { name: String(k.name), ours: cellOf(k.ours), leader: cellOf(k.leader), gap: cellOf(k.gap_pct), subs: cellOf(k.subs), prize: typeof k.prize_usd === "number" ? k.prize_usd : null } })), sort: { col: "gap", dir: "asc" } },
    ],
  });
  return views;
}

export function physicsToBoard(s: O): Board {
  const live = obj(s.live) && obj(s.live.cost) && obj(s.live.ple) ? s.live : null;
  return {
    schema: "board/1", id: String(s.board ?? "board"), title: "Physics Control Center", as_of: live?.as_of,
    views: [
      ...(live ? liveViews(live) : []),
      { id: "atlas", title: "Atlas", blocks: [atlasBlock(s)] },
      { id: "decisions", title: "Decisions", blocks: [{ t: "decisions", id: "decisions", items: arr(s.decisions).map((d) => ({
        id: String(d.id), title: String(d.title ?? d.id), status: String(d.status ?? ""), why: String(d.why ?? ""), owner: d.owner, tone: /block/i.test(String(d.status)) ? "bad" as const : undefined,
        actions: arr(d.actions).map((a) => ({ kind: String(a.kind) })),
      })) }] },
    ],
  };
}

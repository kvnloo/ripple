/**
 * Additive `live` block of `physics-snapshot/1` (emitted by the hourly publisher, never committed to sci-fi) and the pure
 * derivers the Z0/Z1 views and the Compete Pareto draw from. No DOM, so vitest covers it.
 *
 * Rule: a figure is a Leaf `{v, prov, src}`. `v: null` (prov "unknown") is HOLLOW, never zero and never plotted.
 */
export type Prov = "measured" | "estimated" | "projected" | "unknown";
export interface Leaf<T = number> { v: T | null; prov: Prov; src: string }

export type StatusCode = "passed" | "running" | "building" | "deferred" | "unknown";
export interface LiveNow { sentence: string; verb: string; decision_id: string; owner: string; rule: string; usd_at_stake: Leaf }
export interface LiveVm {
  name: string; tier: string; usd_hr: Leaf; sc_per_usd: Leaf; cache_pct: Leaf; cliff_calls: Leaf; cliff_usd: Leaf; verdict_code: string; action: string;
}
export interface LiveWaste { kind: "cliff_surcharge" | "orphan_disk"; target: string; usd: Leaf; calls?: Leaf; usd_hr?: Leaf }
export interface LiveKaggle { slug: string; name: string; prize_usd?: number; direction?: "lower" | "higher"; subs: Leaf; ours: Leaf; leader: Leaf; gap_pct: Leaf }
export interface LiveRunway {
  credit_budget: Leaf; credit_remaining: Leaf; billing_balance: Leaf; days_to_freeze: Leaf; daily_burn: Leaf; target_daily: Leaf; pace_pct: Leaf; cum_spend: Leaf;
}
export interface LiveTask {
  id: string; status_code: StatusCode; baseline: Leaf; current: Leaf; trap: Leaf<string>;
  solver: { kind: "deterministic"; seconds: Leaf; usd: Leaf; llm_usd: Leaf } | null;
}
export interface LiveArm { id: string; label: string; n: number; mean: Leaf; usd_per_task: Leaf; cliff_calls: Leaf }
export interface Live {
  as_of: string;
  now: LiveNow | null;
  cost: { burn_hr: Leaf; runway: LiveRunway; stage1_cap: Leaf; vms: LiveVm[]; waste: LiveWaste[]; kaggle: LiveKaggle[] };
  ple: { threshold: number; tasks: LiveTask[]; solvers: Leaf; arms: LiveArm[]; leaderboard: { leader: Leaf; ours: Leaf; subs: Leaf } };
}

const isLeaf = (x: unknown): x is Leaf => !!x && typeof x === "object" && "v" in (x as object) && "prov" in (x as object);
/** Number of a leaf, or null when hollow. Anything that is not a finite number is hollow. */
export const val = (l: Leaf | null | undefined): number | null => (isLeaf(l) && typeof l.v === "number" && Number.isFinite(l.v) ? l.v : null);
export const hollow = (l: Leaf | null | undefined) => val(l) == null;
/** Mark form encodes provenance: solid = measured, hatched = estimated|projected, hollow = unknown. */
export type Form = "solid" | "hatched" | "hollow";
export const formOf = (l: Leaf | null | undefined): Form => (hollow(l) ? "hollow" : l!.prov === "measured" ? "solid" : l!.prov === "unknown" ? "hollow" : "hatched");

/** Defensive read: a snapshot whose `live` is malformed is treated as having no live block. */
export function liveOf(s: { live?: unknown } | null | undefined): Live | null {
  const l = s?.live as Live | undefined;
  return l && typeof l === "object" && l.cost && l.ple && Array.isArray(l.ple.tasks) && Array.isArray(l.ple.arms) ? l : null;
}

// ---- Z0 vital strips ----------------------------------------------------------------------------------------------
export interface Runway { pacePct: number | null; underUse: boolean; daysToFreeze: number | null; form: Form }
/** `% of linear pace`: actual daily burn / the burn needed to use the credits by the freeze. Under 100% is under-use (amber), never "good". */
export function runwayOf(l: Live): Runway {
  const r = l.cost.runway, d = val(r.daily_burn), t = val(r.target_daily);
  const pct = d != null && t != null && t > 0 ? Math.round((d / t) * 1000) / 10 : null;
  return { pacePct: pct, underUse: pct != null && pct < 100, daysToFreeze: val(r.days_to_freeze), form: pct == null ? "hollow" : formOf(r.target_daily) };
}

export type DotState = "solid" | "hatched" | "hollow";
export interface ClimbRow { id: string; status: StatusCode; baseline: number | null; current: number | null; atTarget: boolean; gapTo1: number | null; dot: DotState; trap: string | null }
/** One row per task. Null score => hollow row (current null), never 0. `dot`: solid >= target, hatched = measured below target, hollow = unknown. */
export function climbRows(l: Live): ClimbRow[] {
  const th = l.ple.threshold;
  return l.ple.tasks.map((t) => {
    const cur = val(t.current), at = cur != null && cur >= th;
    return {
      id: t.id, status: t.status_code, baseline: val(t.baseline), current: cur, atTarget: at, gapTo1: cur == null ? null : Math.max(0, +(1 - cur).toFixed(4)),
      dot: (cur == null ? "hollow" : at ? "solid" : "hatched") as DotState, trap: typeof t.trap?.v === "string" ? t.trap.v : null,
    };
  }).sort((a, b) => (b.current ?? -1) - (a.current ?? -1) || a.id.localeCompare(b.id));
}
/** "X/N tasks >= 0.90". N counts every task, scored or not, so unknowns weigh against the headline instead of vanishing. */
export const qualityStrip = (l: Live) => { const rows = climbRows(l); return { atTarget: rows.filter((r) => r.atTarget).length, total: rows.length, unknown: rows.filter((r) => r.current == null).length, threshold: l.ple.threshold }; };

export interface SolverChip { id: string; seconds: number; usd: number; llmUsd: number | null }
/** End 2: only tasks whose scoreboard row carries a measured, zero-dollar deterministic arm. */
export const solverChips = (l: Live): SolverChip[] =>
  l.ple.tasks.flatMap((t) => { const s = t.solver, sec = val(s?.seconds), usd = val(s?.usd); return s && sec != null && usd != null ? [{ id: t.id, seconds: sec, usd, llmUsd: val(s.llm_usd) }] : []; });
export const chipText = (c: SolverChip) => `${+c.seconds.toFixed(1)}s / $${c.usd.toFixed(2)}`;

// ---- Compete Pareto: Y = local graded mean (with n), X = $/task on a LOG axis ---------------------------------------
export interface ParetoPoint { id: string; label: string; n: number; x: number; y: number; cliff: number; ring: number; form: Form; frontier: boolean }
export interface Pareto { points: ParetoPoint[]; hollowArms: { id: string; label: string; n: number }[]; xDomain: [number, number]; xTicks: number[]; yDomain: [number, number] }

/** Ring radius encodes cliff (>200k) calls: sqrt-scaled so 114 calls does not swamp 0. 0 calls => 0 (no halo). */
export const ringOf = (calls: number, max: number, rMax = 16) => (calls <= 0 || max <= 0 ? 0 : +(4 + (rMax - 4) * Math.sqrt(calls / max)).toFixed(2));

/** 1-2-5 ticks across decades, so a $5-$10/task point is never cut off (the old chart stopped at $0.20). */
export function logTicks(lo: number, hi: number): number[] {
  if (!(lo > 0) || !(hi > lo)) return [];
  const out: number[] = [];
  for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++) for (const k of [1, 2, 5]) { const v = +(k * 10 ** e).toPrecision(6); if (v >= lo / 1.0001 && v <= hi * 1.0001) out.push(v); }
  return out;
}

export function paretoOf(l: Live): Pareto {
  const arms = l.ple.arms, hollowArms: Pareto["hollowArms"] = [];
  const plotted = arms.flatMap((a) => {
    const x = val(a.usd_per_task), y = val(a.mean);
    if (x == null || y == null || x <= 0) { hollowArms.push({ id: a.id, label: a.label, n: a.n }); return []; }
    return [{ a, x, y }];
  });
  const maxCliff = Math.max(0, ...plotted.map((p) => val(p.a.cliff_calls) ?? 0));
  const points: ParetoPoint[] = plotted.map(({ a, x, y }) => {
    const cliff = val(a.cliff_calls) ?? 0;
    const dominated = plotted.some((o) => o.a !== a && o.x <= x && o.y >= y && (o.x < x || o.y > y));
    return { id: a.id, label: a.label, n: a.n, x, y, cliff, ring: ringOf(cliff, maxCliff), form: formOf(a.mean), frontier: !dominated };
  });
  const xs = points.map((p) => p.x), lo = xs.length ? Math.min(...xs) / 1.8 : 0.01, hi = xs.length ? Math.max(...xs) * 1.8 : 10;
  return { points, hollowArms, xDomain: [lo, hi], xTicks: logTicks(lo, hi), yDomain: [0, 1] };
}

/** Leaderboard rail. `ours` is null until a real submission exists; the gap exists only when both numbers do. It is NEVER a Pareto point. */
export interface LeaderboardView { leader: number | null; ours: number | null; subs: number | null; gapPct: number | null; oursHollow: boolean }
export function leaderboardOf(l: Live): LeaderboardView {
  const lb = l.ple.leaderboard, leader = val(lb.leader), ours = val(lb.ours), subs = val(lb.subs);
  return { leader, ours, subs, gapPct: leader != null && ours != null && leader > 0 ? +(((leader - ours) / leader) * 100).toFixed(1) : null, oursHollow: ours == null };
}

export interface KaggleRow { slug: string; name: string; prize: number | null; subs: number | null; ours: number | null; leader: number | null; gapPct: number | null }
export const kaggleRows = (l: Live): KaggleRow[] => l.cost.kaggle.map((k) => ({ slug: k.slug, name: k.name, prize: k.prize_usd ?? null, subs: val(k.subs), ours: val(k.ours), leader: val(k.leader), gapPct: val(k.gap_pct) }));

/** Budget separation: the $5k Stage-1 cap and the $90k credit grant are different budgets and must never be summed or merged. */
export const budgets = (l: Live) => ({ stage1Cap: val(l.cost.stage1_cap), creditBudget: val(l.cost.runway.credit_budget) });

/** Headline sentence budget: Z0 allows <= 18 words. */
export const wordCount = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

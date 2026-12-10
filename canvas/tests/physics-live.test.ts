import { describe, expect, it } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { isSnapshot } from "../src/desk/physics/model";
import {
  budgets, chipText, climbRows, formOf, kaggleRows, leaderboardOf, liveOf, logTicks, paretoOf, qualityStrip, ringOf, runwayOf, solverChips, val, wordCount,
  type Leaf, type Live,
} from "../src/desk/physics/live";

const L = (v: number | null, prov: Leaf["prov"] = "measured"): Leaf => ({ v, prov: v == null ? "unknown" : prov, src: "t" });
const live = (over: Partial<Live["ple"]> = {}): Live => ({
  as_of: "2026-12-09T00:00:00Z", now: null,
  cost: {
    burn_hr: L(10), stage1_cap: L(5000), vms: [], waste: [], kaggle: [{ slug: "ple", name: "PLE", subs: L(0), ours: L(null), leader: L(0.599), gap_pct: L(null) }],
    runway: { credit_budget: L(90000), credit_remaining: L(89000, "estimated"), billing_balance: L(null), days_to_freeze: L(11), daily_burn: L(300), target_daily: L(8000, "projected"), pace_pct: L(3.7, "projected"), cum_spend: L(1000, "estimated") },
  },
  ple: {
    threshold: 0.9, solvers: L(1), leaderboard: { leader: L(0.599), ours: L(null), subs: L(0) },
    tasks: [
      { id: "pt-aaaaaa", status_code: "passed", baseline: L(null), current: L(1), trap: { v: null, prov: "unknown", src: "t" }, solver: { kind: "deterministic", seconds: L(7), usd: L(0), llm_usd: L(null) } },
      { id: "pt-bbbbbb", status_code: "running", baseline: L(null), current: L(null), trap: { v: null, prov: "unknown", src: "t" }, solver: null },
      { id: "pt-cccccc", status_code: "running", baseline: L(null), current: L(0.5), trap: { v: null, prov: "unknown", src: "t" }, solver: null },
    ],
    arms: [
      { id: "vm:cheap", label: "cheap", n: 6, mean: L(0.4), usd_per_task: L(0.05), cliff_calls: L(0) },
      { id: "vm:mid", label: "mid", n: 10, mean: L(0.6), usd_per_task: L(0.5), cliff_calls: L(10) },
      { id: "vm:big", label: "big", n: 12, mean: L(0.55), usd_per_task: L(7.2), cliff_calls: L(114) },
      { id: "vm:new", label: "new", n: 0, mean: L(null), usd_per_task: L(null), cliff_calls: L(0) },
    ],
    ...over,
  },
});

describe("live leaves", () => {
  it("null leaf is hollow, never zero", () => {
    expect(val(L(null))).toBeNull();
    expect(val(L(0))).toBe(0);
    expect(formOf(L(null))).toBe("hollow");
    expect(formOf(L(1, "measured"))).toBe("solid");
    expect(formOf(L(1, "projected"))).toBe("hatched");
    expect(val({ v: NaN, prov: "measured", src: "t" })).toBeNull();
  });
  it("liveOf tolerates absence and malformed blocks", () => {
    expect(liveOf({})).toBeNull();
    expect(liveOf({ live: { cost: {} } })).toBeNull();
    expect(liveOf({ live: live() })).not.toBeNull();
  });
});

describe("Z0 derivers", () => {
  it("runway pace is actual / needed and flags under-use", () => {
    const r = runwayOf(live());
    expect(r.pacePct).toBe(3.8);
    expect(r.underUse).toBe(true);
    expect(r.form).toBe("hatched");
  });
  it("runway hollow when a side is unknown", () => {
    const l = live(); l.cost.runway.daily_burn = L(null);
    expect(runwayOf(l)).toMatchObject({ pacePct: null, underUse: false, form: "hollow" });
  });
  it("quality strip counts unknown tasks against the total", () => {
    expect(qualityStrip(live())).toEqual({ atTarget: 1, total: 3, unknown: 1, threshold: 0.9 });
  });
  it("climb rows: unscored are hollow and sort last, scored below target hatched", () => {
    const rows = climbRows(live());
    expect(rows.map((r) => r.dot)).toEqual(["solid", "hatched", "hollow"]);
    expect(rows[2]!.current).toBeNull();
    expect(rows[1]!.gapTo1).toBe(0.5);
  });
  it("solver chips only for measured zero-dollar arms", () => {
    const c = solverChips(live());
    expect(c).toHaveLength(1);
    expect(chipText(c[0]!)).toBe("7s / $0.00");
  });
  it("kept $5k cap and $90k grant stay separate", () => expect(budgets(live())).toEqual({ stage1Cap: 5000, creditBudget: 90000 }));
  it("kaggle rows keep ours hollow", () => expect(kaggleRows(live())[0]).toMatchObject({ ours: null, gapPct: null, leader: 0.599 }));
  it("word budget helper", () => expect(wordCount("Downsize vm: 114 calls over 200k cost $9.")).toBe(8));
});

describe("Compete Pareto", () => {
  it("log x domain spans every arm (a $7.20 arm is not clipped) and ticks cover decades", () => {
    const p = paretoOf(live());
    expect(p.xDomain[0]).toBeLessThan(0.05);
    expect(p.xDomain[1]).toBeGreaterThan(7.2);
    expect(p.xTicks).toContain(5);
    expect(p.xTicks).toContain(0.05);
    expect(p.xTicks).toEqual([...p.xTicks].sort((a, b) => a - b));
  });
  it("unscored/uncosted arms are hollow and never plotted at zero", () => {
    const p = paretoOf(live());
    expect(p.points.map((x) => x.id)).toEqual(["vm:cheap", "vm:mid", "vm:big"]);
    expect(p.hollowArms).toEqual([{ id: "vm:new", label: "new", n: 0 }]);
    expect(p.points.every((x) => x.x > 0 && x.y > 0)).toBe(true);
  });
  it("frontier excludes dominated arms (big is costlier and worse than mid)", () => {
    const f = Object.fromEntries(paretoOf(live()).points.map((x) => [x.id, x.frontier]));
    expect(f).toEqual({ "vm:cheap": true, "vm:mid": true, "vm:big": false });
  });
  it("cliff ring is sqrt scaled, zero for zero calls", () => {
    expect(ringOf(0, 114)).toBe(0);
    expect(ringOf(114, 114)).toBe(16);
    expect(ringOf(10, 114)).toBeLessThan(ringOf(114, 114));
    expect(ringOf(10, 114)).toBeGreaterThan(4);
  });
  it("y is the local graded mean on 0..1 only; leaderboard is NOT a point", () => {
    const p = paretoOf(live());
    expect(p.yDomain).toEqual([0, 1]);
    expect(p.points.some((x) => x.id.includes("leader") || x.y === 0.599)).toBe(false);
  });
  it("leaderboard rail: ours hollow until submitted, gap only with both", () => {
    expect(leaderboardOf(live()).oursHollow).toBe(true);
    expect(leaderboardOf(live()).gapPct).toBeNull();
    const l = live({ leaderboard: { leader: L(0.6), ours: L(0.45), subs: L(3) } });
    expect(leaderboardOf(l)).toMatchObject({ gapPct: 25, oursHollow: false, subs: 3 });
  });
  it("empty arms give empty chart state", () => expect(paretoOf(live({ arms: [] })).points).toEqual([]));
  it("logTicks guards bad domains", () => { expect(logTicks(0, 5)).toEqual([]); expect(logTicks(2, 2)).toEqual([]); });
});

describe("published snapshot (real file when present)", () => {
  const p = `${homedir()}/.local/state/research-network-kb/live_physics_snapshot.json`;
  it.skipIf(!existsSync(p))("validates against isSnapshot, is < 900KB, and its live block is derivable", () => {
    const raw = readFileSync(p, "utf8"), s = JSON.parse(raw);
    expect(Buffer.byteLength(raw)).toBeLessThan(900 * 1024);
    expect(isSnapshot(s)).toBe(true);
    const lv = liveOf(s)!;
    expect(lv).not.toBeNull();
    expect(paretoOf(lv).points.length + paretoOf(lv).hollowArms.length).toBe(lv.ple.arms.length);
    expect(lv.ple.tasks.every((t) => /^pt-[0-9a-f]{6}$/.test(t.id))).toBe(true);
    expect(wordCount(lv.now?.sentence ?? "")).toBeLessThanOrEqual(24);
    expect(val(lv.cost.runway.billing_balance)).toBeNull();
  });
});

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LENSES, asZoom, evidenceFor, isLens, isSnapshot, lensOfChart, lensOfTab, nowCard, vitals, type Snapshot } from "../src/desk/physics/model";

const fixture = JSON.parse(readFileSync(join(import.meta.dirname, "..", "e2e", "fixtures", "physics-snapshot.json"), "utf8")) as Snapshot;
const L = (v: unknown, prov = "measured") => ({ v, prov: v == null ? "unknown" : prov, src: "t" });
const NOW = { sentence: "x", verb: "y", decision_id: "dec:K7", owner: "Kevin", rule: "r", usd_at_stake: L(1) };
/** Full publisher-shaped `live` block; `over` replaces top-level cost/ple parts. */
const withLive = (o: { now?: unknown; runway?: Record<string, unknown>; ple?: Record<string, unknown> }) => ({ ...fixture, live: {
  as_of: "2026-12-09T00:00:00Z", now: o.now ?? null,
  cost: { burn_hr: L(10), stage1_cap: L(5000), vms: [], waste: [], kaggle: [], runway: { credit_budget: L(90000), credit_remaining: L(null), billing_balance: L(null), days_to_freeze: L(null), daily_burn: L(null), target_daily: L(null), pace_pct: L(null), cum_spend: L(null), ...o.runway } },
  ple: { threshold: 0.9, solvers: L(0), arms: [], tasks: [], leaderboard: { leader: L(null), ours: L(null), subs: L(null) }, ...o.ple },
} }) as unknown as Snapshot;
const T = (id: string, cur: number | null, solver: unknown = null) => ({ id, status_code: "running", baseline: L(null), current: L(cur), trap: L(null), solver });

describe("physics v2 shell model", () => {
  it("has exactly 8 lenses and maps the old voice tabs onto them", () => {
    expect(LENSES.map(([k]) => k)).toEqual(["warroom", "singularity", "money", "climb", "compete", "atlas", "causal", "decisions"]);
    expect([lensOfTab("charts"), lensOfTab("control"), lensOfTab("atlas")]).toEqual(["climb", "decisions", "atlas"]);
    expect(lensOfChart("burn")).toBe("money"); expect(lensOfChart("ple")).toBe("compete"); expect(lensOfChart("vqcc")).toBe("climb");
    expect(isLens("money")).toBe(true); expect(isLens("charts")).toBe(false);
    expect([asZoom(0), asZoom(2), asZoom(3), asZoom("1")]).toEqual([0, 2, null, null]);
  });
  it("a snapshot without `live` still validates and yields a Now card, 4 vitals and evidence", () => {
    expect(isSnapshot(fixture)).toBe(true);
    const n = nowCard(fixture)!; expect(n.sentence.split(/\s+/).length).toBeLessThanOrEqual(18); expect(n.owner).toBeTruthy(); expect(n.kind).toBeTruthy();
    const v = vitals(fixture); expect(v.map((x) => x.id)).toEqual(["runway", "quality", "zero", "compete"]);
    expect(v[3]!.big).toBe("unknown"); expect(v[2]!.marks.every((m) => m.mark === "hollow" && m.v === null)).toBe(true); // nothing fabricated
    for (const l of LENSES) for (const r of evidenceFor(l[0], fixture)) { expect(r.src).toBeTruthy(); expect(["measured", "estimated", "projected", "unknown"]).toContain(r.prov); }
  });
  it("prefers the publisher's live.now and truncates it to 18 words", () => {
    const long = Array.from({ length: 30 }, (_, i) => `w${i}`).join(" ");
    const n = nowCard(withLive({ now: { ...NOW, sentence: long, verb: "Downsize ple-full29-vm", owner: "Harsha" } }))!;
    expect(n.owner).toBe("Harsha"); expect(n.verb).toBe("Downsize ple-full29-vm"); expect(n.decisionId).toBe("dec:K7"); expect(n.sentence.split(/\s+/).length).toBeLessThanOrEqual(18); expect(n.prov).toBe("projected");
  });
  it("null PLE scores are hollow, never zero; #1 is not on the local axis", () => {
    const sv = { kind: "deterministic", seconds: L(7), usd: L(0), llm_usd: L(null) };
    const v = vitals(withLive({ ple: { tasks: [T("t1", 0.95), T("t2", null), T("t3", 0.4, sv)], leaderboard: { leader: L(0.599), ours: L(null), subs: L(0) } } }));
    expect(v[1]!.big).toBe("1/3"); expect(v[1]!.marks.map((m) => m.mark)).toEqual(["solid", "hatched", "hollow"]); expect(v[1]!.marks[2]!.v).toBeNull() // ranked, nulls last;
    expect(v[2]!.big).toBe("1"); expect(v[2]!.sub).toContain("7s / $0.00");
    expect(v[3]!.sub).toContain("#1 0.599"); expect(v[3]!.marks[0]!.mark).toBe("hollow");
  });
  it("runway shows % of linear pace when the publisher gives credit pace", () => {
    const v = vitals(withLive({ runway: { daily_burn: L(3440), target_daily: L(4000, "projected"), days_to_freeze: L(11, "projected") } }));
    expect(v[0]!.big).toBe("86%"); expect(v[0]!.sub).toContain("11d to freeze"); expect(v[0]!.tone).toBe("warn"); // under-use is amber, never green
  });
});

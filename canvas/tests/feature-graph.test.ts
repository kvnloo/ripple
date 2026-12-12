import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FOCUS_PILLS, activeReach, layout, parseFeatureGraph, rankBars, reach, upstream } from "../src/desk/physics/feature-graph";
import { DEFAULT_FEATURE_GRAPH as D } from "../src/desk/physics/feature-graph-data";
import { LENSES, isSnapshot, type Snapshot } from "../src/desk/physics/model";

const fixture = JSON.parse(readFileSync(join(import.meta.dirname, "..", "e2e", "fixtures", "physics-snapshot.json"), "utf8")) as Snapshot;
const clone = () => JSON.parse(JSON.stringify(D));

describe("feature graph default dataset", () => {
  it("has the 4 layered columns with the specified counts and validates through its own parser", () => {
    const n = (c: number) => D.nodes.filter((x) => x.col === c).length;
    expect([n(0), n(1), n(2), n(3)]).toEqual([15, 7, 6, 4]);
    expect(D.groups).toHaveLength(4); expect(D.quarantined).toHaveLength(7);
    expect(parseFeatureGraph(clone())).not.toBeNull();
  });
  it("every edge goes exactly one column right and every node is connected", () => {
    const by = new Map(D.nodes.map((x) => [x.id, x]));
    for (const e of D.edges) expect(by.get(e.t)!.col).toBe(by.get(e.s)!.col + 1);
    for (const x of D.nodes) expect(D.edges.some((e) => e.s === x.id || e.t === x.id)).toBe(true);
  });
  it("keeps the real aggregate deltas", () => {
    const all = JSON.stringify(D);
    for (const s of ["−42.6%", "−459 tok", "81–84%", "+12.0 pts", "−28.5%", "0 >200k", "467 tok"]) expect(all).toContain(s);
  });
  it("AB-21: contains no task slugs, snake_case ids in text, prompts or trace markers", () => {
    const text = JSON.stringify(D, (k, v) => (k === "id" || k === "s" || k === "t" || k === "focus" ? undefined : v));
    // no snake_case task ids (the fail-closed slug list itself lives outside the repo, in the pre-commit gate)
    expect(text.replace(/\bon_turn\b/g, "")).not.toMatch(/\b[a-z]+_[a-z0-9_]+\b/i);
    expect(text).not.toMatch(/rubric|prompt text|trace excerpt|transcript/i);
  });
});

describe("graph derivers", () => {
  it("reach() is the full upstream + downstream subgraph", () => {
    const r = reach(D, "m_kv");
    expect(r.nodes.has("f_kv")).toBe(true); expect(r.nodes.has("r_nm")).toBe(true); expect(r.nodes.has("o_s")).toBe(true);
    expect(r.nodes.has("f_salvage")).toBe(false);
  });
  it("outcome pills light all causes of that outcome and nothing downstream of siblings", () => {
    const u = upstream(D, "o_x"); expect(u.nodes.has("r_gm")).toBe(true); expect(u.nodes.has("m_cascade")).toBe(true); expect(u.nodes.has("f_armor")).toBe(true); expect(u.nodes.has("o_q")).toBe(false);
    expect(activeReach(D, "all", null)).toBeNull();
    expect(activeReach(D, "spend", null)!.nodes.has("o_s")).toBe(true);
    expect(activeReach(D, "spend", "f_trim")!.nodes.has("o_s")).toBe(true); // a node selection wins over the pill
    expect(FOCUS_PILLS.map(([k]) => k)).toEqual(["all", "quality", "spend", "floor", "cross"]);
  });
  it("layout gives every node a non-overlapping box inside the viewBox", () => {
    const { boxes, height } = layout(D); expect(boxes.size).toBe(D.nodes.length);
    for (const col of [0, 1, 2, 3]) {
      const bs = D.nodes.filter((n) => n.col === col).map((n) => boxes.get(n.id)!).sort((a, b) => a.y - b.y);
      bs.forEach((b, i) => { expect(b.y + b.h).toBeLessThanOrEqual(height); if (i) expect(b.y).toBeGreaterThanOrEqual(bs[i - 1]!.y + bs[i - 1]!.h); });
    }
  });
  it("ranks leverage bars descending", () => { const r = rankBars(D.leverage.spend); expect(r.map((b) => b.pct)).toEqual([...r.map((b) => b.pct)].sort((a, b) => b - a)); });
});

describe("snapshot.featureGraph override", () => {
  it("accepts a valid override and rejects malformed ones (fail to default)", () => {
    const ok = clone(); ok.nodes[0].title = "Renamed"; expect(parseFeatureGraph(ok)!.nodes[0]!.title).toBe("Renamed");
    expect(parseFeatureGraph(null)).toBeNull(); expect(parseFeatureGraph({})).toBeNull();
    const bad = clone(); bad.edges[0].t = "nope"; expect(parseFeatureGraph(bad)).toBeNull();
    const skip = clone(); skip.edges.push({ s: "f_trim", t: "r_nm", p: "lift", w: 1, note: "x" }); expect(parseFeatureGraph(skip)).toBeNull();
    const st = clone(); st.nodes[0].status = "weird"; expect(parseFeatureGraph(st)).toBeNull();
    const dup = clone(); dup.nodes[1].id = dup.nodes[0].id; expect(parseFeatureGraph(dup)).toBeNull();
  });
  it("a snapshot with or without featureGraph still validates; the Causal lens exists", () => {
    expect(isSnapshot(fixture)).toBe(true); expect(isSnapshot({ ...fixture, featureGraph: clone() })).toBe(true);
    expect(LENSES.map(([k]) => k)).toContain("causal");
  });
});

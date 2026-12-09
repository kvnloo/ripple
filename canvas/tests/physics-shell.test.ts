import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LENSES, asZoom, evidenceFor, isLens, isSnapshot, lensOfChart, lensOfTab, nowCard, vitals, type Snapshot } from "../src/desk/physics/model";

const fixture = JSON.parse(readFileSync(join(import.meta.dirname, "..", "e2e", "fixtures", "physics-snapshot.json"), "utf8")) as Snapshot;
const withLive = (live: unknown) => ({ ...fixture, live }) as Snapshot;

describe("physics v2 shell model", () => {
  it("has exactly 5 lenses and maps the old voice tabs onto them", () => {
    expect(LENSES.map(([k]) => k)).toEqual(["money", "climb", "compete", "atlas", "decisions"]);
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
    const n = nowCard(withLive({ now: { sentence: long, verb: "Downsize ple-full29-vm", decision_id: "dec:K7", owner: "Harsha" } }))!;
    expect(n.owner).toBe("Harsha"); expect(n.verb).toBe("Downsize ple-full29-vm"); expect(n.decisionId).toBe("dec:K7"); expect(n.sentence.split(/\s+/).length).toBeLessThanOrEqual(18); expect(n.prov).toBe("projected");
  });
  it("null PLE scores are hollow, never zero; #1 is not on the local axis", () => {
    const v = vitals(withLive({ ple: { threshold: 0.9, tasks: [{ id: "t1", current: 0.95 }, { id: "t2", current: null }, { id: "t3", current: 0.4, solver: { s: 7, usd: 0 } }], leaderboard: { leader: { v: 0.599, prov: "measured" }, ours: { v: null, prov: "unknown" }, subs: { v: 0, prov: "measured" } } } }));
    expect(v[1]!.big).toBe("1/3"); expect(v[1]!.marks.map((m) => m.mark)).toEqual(["solid", "hollow", "solid"]); expect(v[1]!.marks[1]!.v).toBeNull();
    expect(v[2]!.big).toBe("1"); expect(v[2]!.sub).toContain("7s / $0.00");
    expect(v[3]!.sub).toContain("#1 0.599"); expect(v[3]!.marks[0]!.mark).toBe("hollow");
  });
  it("runway shows % of linear pace when the publisher gives credit pace", () => {
    const v = vitals(withLive({ cost: { runway: { live_usd_hr: { v: 144, prov: "measured" }, target_daily_pace_usd: { v: 4000, prov: "projected" }, days_to_freeze: { v: 11, prov: "projected" } } } }));
    expect(v[0]!.big).toBe("86%"); expect(v[0]!.sub).toContain("11d to freeze"); expect(v[0]!.tone).toBe("warn"); // under-use is amber, never green
  });
});

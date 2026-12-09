import { describe, expect, it } from "vitest";
import { freeRegion, subtreeIds, RELATION_COLOR } from "../src/desk/physics/atlas-helpers";
import { DEFAULT_VIEW, atlasInput, drawerFacts, gauges, intentOf, isSnapshot, neighbourhood, nextView, visibleItems, visibleLinks, type Item, type Link, type Snapshot } from "../src/desk/physics/model";

const items: Item[] = [
  { id: "l:1A", kind: "lane", layer: "project", lane: "1A", name: "Lane 1A: Chemistry", status: "live" },
  { id: "c:v", kind: "climb", layer: "project", lane: "1A", name: "VQCC", status: "BLOCKED quota" },
  { id: "k:1", kind: "compute", layer: "project", lane: "1A", name: "GCP TPU", status: "live" },
  { id: "a:1", kind: "account", layer: "crm", lane: "2", name: "Acme", status: "target" },
  { id: "o:1", kind: "opportunity", layer: "crm", lane: "2", name: "Acme pilot", status: "open", next: "email" },
  { id: "x:1", kind: "activity", layer: "crm", lane: "2", name: "Intro", status: "2026-11-02" },
];
const links: Link[] = [{ from: "c:v", to: "k:1", layer: "project", relation: "runs_on" }, { from: "a:1", to: "o:1", layer: "crm", relation: "has" }, { from: "a:1", to: "x:1", layer: "crm", relation: "has" }];

describe("physics model", () => {
  it("filters by layer, lane, stage and bottleneck", () => {
    expect(visibleItems(items, { ...DEFAULT_VIEW, layer: "crm" }).map((i) => i.id)).toEqual(["a:1", "o:1", "x:1"]);
    expect(visibleItems(items, { ...DEFAULT_VIEW, layer: "project" })).toHaveLength(3);
    expect(visibleItems(items, { ...DEFAULT_VIEW, lane: "1A" })).toHaveLength(3);
    expect(visibleItems(items, { ...DEFAULT_VIEW, stage: "open" }).map((i) => i.id)).toEqual(["o:1"]);
    expect(visibleItems(items, { ...DEFAULT_VIEW, facet: "bottlenecks" }).map((i) => i.id)).toEqual(["c:v"]);
  });
  it("drops links whose ends are filtered out", () => {
    expect(visibleLinks(links, visibleItems(items, { ...DEFAULT_VIEW, layer: "crm" }))).toHaveLength(2);
  });
  it("neighbourhood is one hop", () => expect(neighbourhood("a:1", links).sort()).toEqual(["a:1", "o:1", "x:1"]));
  it("atlas paths are 3 deep with groups for each top ring", () => {
    const a = atlasInput(items, { ...DEFAULT_VIEW, layer: "all" });
    expect(a.items.every((i) => i.path.length === 3)).toBe(true);
    expect(a.groups.map((g) => g.id)).toEqual(["crm", "project"]);
    expect(atlasInput(items, { ...DEFAULT_VIEW, layer: "crm" }).groups.map((g) => g.id)).toEqual(["2"]);
  });
  it("CRM drawer carries org, stage, last activity, next action", () => {
    const f = Object.fromEntries(drawerFacts(items[4]!, items, links).map((x) => [x.label, x.value]));
    expect(f.Stage).toBe("open"); expect(f["Next action"]).toBe("email"); expect(f.Organization).toBe("Acme");
    expect(drawerFacts(items[3]!, items, links).find((x) => x.label === "Last activity")?.value).toContain("Intro");
  });
  it("every linked neighbour is its own clickable target", () => {
    const l2: Link[] = [...links, { from: "a:1", to: "x:1", layer: "crm", relation: "has" }];
    const org = drawerFacts(items[4]!, items, links).find((x) => x.label === "Organization")!;
    expect(org.gos).toEqual([{ id: "a:1", name: "Acme" }]);
    const linked = drawerFacts(items[3]!, items, l2).find((x) => x.label === "Linked")!;
    expect(linked.gos?.map((g) => g.id)).toEqual(["o:1"]);
    const proj = drawerFacts({ ...items[1]!, id: "c:w" }, [...items, { ...items[2]!, id: "k:2", name: "GCP GPU" }, { ...items[1]!, id: "c:w" }], [...links, { from: "c:w", to: "k:1", layer: "project", relation: "runs_on" }, { from: "c:w", to: "k:2", layer: "project", relation: "runs_on" }]).find((x) => x.label === "Compute node")!;
    expect(proj.gos?.map((g) => g.id)).toEqual(["k:1", "k:2"]);
  });
  it("atlas helpers: drawer-safe region, hub subtree, stable relation colour", () => {
    expect(freeRegion(1200, 800, false)).toEqual({ x: 0, y: 0, w: 1200, h: 800 });
    expect(freeRegion(1200, 800, true)).toEqual({ x: 0, y: 0, w: 820, h: 800 });
    expect(freeRegion(390, 844, true)).toEqual({ x: 0, y: 0, w: 390, h: 405 });
    expect(subtreeIds({ id: "g", level: 1, children: [{ id: "a", level: 4 }, { id: "s", level: 2, children: [{ id: "b", level: 4 }] }] })).toEqual(["a", "b"]);
    expect(RELATION_COLOR("runs_on")).toBe(RELATION_COLOR("runs_on")); expect(RELATION_COLOR("has")).toMatch(/^#/);
  });
  it("project drawer links the compute node", () => expect(drawerFacts(items[1]!, items, links).find((x) => x.label === "Compute node")?.value).toBe("GCP TPU"));
  it("voice phrases map to intents", () => {
    expect(intentOf({ verb: "switch_board", board: "physics" })).toEqual({ t: "self" });
    expect(intentOf({ verb: "switch_board", target: "CRM layer" })).toEqual({ t: "layer", layer: "crm" });
    expect(intentOf({ verb: "focus_card", target: "VQCC" })).toEqual({ t: "focus", id: "vqcc", chart: "vqcc" });
    expect(intentOf({ verb: "focus_card", target: "lane 1b" })).toEqual({ t: "lane", lane: "1B" });
    expect(intentOf({ verb: "focus_card", target: "show the bottlenecks" })).toEqual({ t: "facet", facet: "bottlenecks" });
    expect(intentOf({ verb: "focus_card", target: "banana" })).toBeNull();
    expect(nextView({ ...DEFAULT_VIEW, lane: "2" }, { t: "layer", layer: "crm" })).toEqual({ ...DEFAULT_VIEW, layer: "crm" });
  });
  it("gauges tell beat-the-target from percent", () => {
    const g = gauges({ burn: {} as never, climbs: {}, distance_to_target: [{ climb: "squares", current: 90, metric: "m", pct_to_target: null, target: 80 }, { climb: "vqcc", current: 3, metric: "m", pct_to_target: 42.4, target: 7 }, { climb: "cairn", current: { a: 3, b: 9 }, metric: "x", pct_to_target: null, target: null }] });
    expect(g.map((x) => x.text)).toEqual(["+13%", "42%", "9.0×"]);
  });
  it("rejects a non-snapshot", () => { expect(isSnapshot({})).toBe(false); expect(isSnapshot({ schema: "physics-snapshot/1", atlas: { items, links }, telemetry: { climbs: {} }, decisions: [] } as unknown as Snapshot)).toBe(true); });
});

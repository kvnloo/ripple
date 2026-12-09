import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { activityOf, buildLensAdapter, buildLensItems, linksAround, sharedNeighbours } from "../src/desk/physics/lens-adapter";
import { atlasInput, DEFAULT_VIEW, isSnapshot, visibleItems, visibleLinks } from "../src/desk/physics/model";

const snap = JSON.parse(readFileSync(join(import.meta.dirname, "..", "e2e", "fixtures", "physics-snapshot.json"), "utf8"));

describe("physics atlas lens adapter", () => {
  it("fixture is a snapshot", () => expect(isSnapshot(snap)).toBe(true));
  const all = snap.atlas.items, shown = visibleItems(all, { ...DEFAULT_VIEW, layer: "all" }), links = visibleLinks(snap.atlas.links, shown);
  const input = atlasInput(all, { ...DEFAULT_VIEW, layer: "all" });
  const ad = buildLensAdapter({ input, all: shown, links, layer: "all" });

  it("offers Radial/Tree/Wall, command menu, metro card, sqrt layout share", () => {
    expect(ad.layouts).toEqual(["radial", "tree", "wall"]);
    expect(ad.commandMenu && ad.metroCard).toBe(true);
    expect(ad.layout.share).toBe("sqrt");
    expect(ad.tabs).toEqual(expect.arrayContaining(["similar", "dissect", "portfolio"]));
  });
  it("Ask only when an endpoint exists", () => {
    expect(ad.tabs).not.toContain("ask");
    expect(buildLensAdapter({ input, all: shown, links, layer: "all", askEndpoint: "/api/x" }).tabs).toContain("ask");
  });
  it("Similar states why", () => {
    const l = links[0]!, a = shown.find((i: { id: string }) => i.id === l.from)!, b = shown.find((i: { id: string }) => i.id === l.to)!;
    expect(ad.scorers[0]!.score(a, b)).toBe(1);
    expect(ad.scorers[0]!.why(a, b)).toMatch(/^linked · /);
  });
  it("items carry degree for Portfolio and Connections lens", () => {
    const items = buildLensItems(input, links);
    expect(items.length).toBe(input.items.length);
    expect(Math.max(...items.map((i) => i.m.degree))).toBeGreaterThan(0);
  });
  it("activity pulses on blocked/running nodes, not done ones", () => {
    expect(activityOf({ name: "x", kind: "k", status: "DONE" })).toBe(0);
    expect(activityOf({ name: "x", kind: "k", status: "running" })).toBeGreaterThan(0.5);
    expect(activityOf({ name: "x", kind: "k", status: "" })).toBe(0);
  });
  it("dissect finds only neighbours shared by two items; crosslinks coloured per relation", () => {
    const L = [{ from: "a", to: "x", relation: "r" }, { from: "b", to: "x", relation: "r" }, { from: "a", to: "y", relation: "r" }] as never[];
    expect(sharedNeighbours(["a", "b"], L)).toEqual(["x"]);
    expect(linksAround("a", L)).toHaveLength(2);
  });
});

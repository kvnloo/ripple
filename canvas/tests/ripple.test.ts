import { beforeEach, describe, expect, it } from "vitest";
import { Sequencer, type Envelope } from "@ripple/review/events";
import type { Author, InkStroke } from "@kvnloo/ripple-sync/model";
import { ui } from "../src/app/ui";
import { MemoryHub } from "../src/model/memoryTransport";
import { Room } from "../src/model/room";
import { dockCards } from "../src/ripple/Dock";
import { applyRippleEvent, declareEvent, FINISH_LINE_CAPTURE, gateEvent, splitFinishLine, type RippleTarget } from "../src/ripple/events";
import {
  bbox, clipInset, depthLabel, expandTarget, flowCenter, lerpViewport, nextDepth, pinchedOut, viewportFor,
  ZOOM_NODE, ZOOM_PATTERN, ZOOM_UNIT, type NodeDepth,
} from "../src/ripple/zoom";

const me: Author = { peerId: "ana", kind: "human", name: "Ana" };
const agent: Author = { peerId: "ana-hermes", kind: "agent", ownerPeerId: "ana", name: "Ana's Hermes" };

describe("zoom language and transition math", () => {
  it("intent node cycles unit → pattern → node", () => {
    expect(([ZOOM_UNIT, ZOOM_PATTERN, ZOOM_NODE] as NodeDepth[]).map(nextDepth)).toEqual([ZOOM_PATTERN, ZOOM_NODE, ZOOM_UNIT]);
    expect(([ZOOM_UNIT, ZOOM_PATTERN, ZOOM_NODE] as NodeDepth[]).map(depthLabel)).toEqual(["unit", "pattern", "node"]);
  });
  it("viewportFor centres the flow rect in the screen rect", () => {
    const s = { x: 10, y: 600, w: 400, h: 200 };
    const v = viewportFor({ x: 100, y: 100, w: 200, h: 100 }, s, 0);
    expect(v.zoom).toBeCloseTo(2);
    expect(flowCenter(v, s)).toEqual({ x: 200, y: 150 });
  });
  it("lerpViewport hits both ends and zooms monotonically in between", () => {
    const sa = { x: 0, y: 700, w: 400, h: 200 }, sb = { x: 0, y: 0, w: 1440, h: 900 };
    const a = viewportFor({ x: 0, y: 0, w: 300, h: 150 }, sa), b = viewportFor({ x: -2000, y: -1000, w: 5000, h: 3000 }, sb);
    const at = (e: number) => lerpViewport(a, sa, b, sb, e);
    for (const k of ["x", "y", "zoom"] as const) { expect(at(0)[k]).toBeCloseTo(a[k]); expect(at(1)[k]).toBeCloseTo(b[k]); }
    const zs = [0, 0.25, 0.5, 0.75, 1].map((e) => at(e).zoom);
    for (let i = 1; i < zs.length; i++) expect(zs[i]).toBeLessThan(zs[i - 1]);
  });
  it("clipInset goes from the dock rect to the full stage", () => {
    const r = { x: 8, y: 700, w: 1424, h: 192 };
    expect(clipInset(r, 1440, 900, 0)).toBe("inset(700.0px 8.0px 8.0px 8.0px round 14.0px)");
    expect(clipInset(r, 1440, 900, 1)).toBe("inset(0.0px 0.0px 0.0px 0.0px round 0.0px)");
  });
  it("expanding is always a zoom out: board at most 100%, below the dock view", () => {
    const stage = { x: 0, y: 0, w: 1440, h: 900 };
    const card = { x: 0, y: 0, w: 180, h: 140 };
    const start = viewportFor(card, { x: 8, y: 668, w: 1424, h: 224 }); // one card fitted into a wide dock
    const small = expandTarget(bbox([card, { x: 520, y: 200, w: 180, h: 140 }]), card, stage, start);
    expect(small.zoom).toBeLessThanOrEqual(1);
    expect(small.zoom).toBeLessThan(start.zoom);
    expect(expandTarget({ x: -5000, y: 0, w: 9000, h: 4000 }, null, stage, start).zoom).toBeLessThan(0.2);
    const tinyStart = { x: 0, y: 0, zoom: 0.5 };
    expect(expandTarget(card, card, stage, tinyStart).zoom).toBeCloseTo(0.425); // still out from 0.5
    expect(bbox([])).toBeNull();
  });
  it("pinch closes by 25% = zoom out", () => {
    expect(pinchedOut(200, 160)).toBe(false);
    expect(pinchedOut(200, 140)).toBe(true);
    expect(pinchedOut(0, 0)).toBe(false);
  });
});

describe("Ripple events on cards", () => {
  let t: RippleTarget;
  let room: Room;
  let seq: Sequencer;
  beforeEach(() => {
    const tr = new MemoryHub().connect({ peerId: "ana", name: "Ana" });
    room = new Room(tr.getDoc());
    t = { room, transport: tr, me, agent };
    seq = new Sequencer("room", "web-ana", 1);
    ui.set({ runRequests: [], runOutcomes: [] });
  });
  const stroke = (id: string) => ({ stroke_id: id, tool: "pen", points: [{ x: 0, y: 0 }, { x: 0.5, y: 0.5 }, { x: 1, y: 1 }], pressure: [0.4, 0.5, 0.6], pointer_type: "pen", color: "#e5484d", width: 4 });
  const annotation = (target: string, id: string, origin: "user" | "agent" = "user", suggested = origin === "agent"): Envelope =>
    ({ ...seq.make("annotation_delta", target, { stroke: stroke(id), ...(suggested ? { suggested: true } : {}) }), origin });

  it("owner annotation → ink on the target card, in its pixels; undo removes it", async () => {
    const s = room.create(me, { type: "sticky", x: 0, y: 0, w: 200, h: 100, data: { text: "hi" } });
    expect(await applyRippleEvent(t, annotation(s.id, "k1"))).toMatchObject({ ok: true, action: "annotation", effect: "ink", cardId: s.id });
    const ink = room.card(s.id)!.data.ink as InkStroke[];
    expect(ink).toHaveLength(1);
    expect(ink[0]).toMatchObject({ id: "k1", by: "ana", color: "#e5484d", points: [[0, 0, 0.4], [100, 50, 0.5], [200, 100, 0.6]] });
    expect(await applyRippleEvent(t, seq.make("annotation_undo", s.id, { stroke_id: "k1", undone: true }))).toMatchObject({ ok: true, effect: "ink_undo" });
    expect(room.card(s.id)!.data.ink).toEqual([]);
  });

  it("agent annotation → a patch proposal beside the target; the target is untouched until Apply", async () => {
    const s = room.create(me, { type: "sticky", x: 0, y: 0, w: 200, h: 100, data: { text: "hi" } });
    const r = await applyRippleEvent(t, annotation(s.id, "a1", "agent"));
    expect(r).toMatchObject({ ok: true, effect: "patch" });
    const prop = room.card((r as { cardId: string }).cardId)!;
    expect(prop).toMatchObject({ state: "ghost", author: { peerId: agent.peerId, kind: "agent" }, data: { patchOf: { cardId: s.id, baseRev: 0 } } });
    expect((prop.data.ink as InkStroke[])[0]).toMatchObject({ id: "a1", by: agent.peerId });
    expect(prop.x).toBeGreaterThanOrEqual(s.x + s.w); // beside it
    expect(room.card(s.id)!.data.ink).toBeUndefined();
    room.applyPatch(me, prop.id);
    expect((room.card(s.id)!.data.ink as InkStroke[]).map((k) => k.id)).toEqual(["a1"]);
  });

  it("refuses unsuggested agent marks, agent gates/declares, and garbage", async () => {
    const s = room.create(me, { type: "sticky", data: { text: "x" } });
    expect(await applyRippleEvent(t, annotation(s.id, "z", "agent", false))).toMatchObject({ ok: false, error: /suggested/ });
    expect(await applyRippleEvent(t, { ...gateEvent(seq, "r1", "approve"), origin: "agent" })).toMatchObject({ ok: false, error: /owner/ });
    expect(await applyRippleEvent(t, { ...declareEvent(seq, FINISH_LINE_CAPTURE, "x"), origin: "agent" })).toMatchObject({ ok: false });
    expect(await applyRippleEvent(t, { hello: 1 })).toMatchObject({ ok: false, error: /schema_version/ });
    expect(await applyRippleEvent(t, annotation("nope", "k"))).toMatchObject({ ok: false, error: /not on the board/ });
    const noAgent = { ...t, agent: undefined };
    expect(await applyRippleEvent(noAgent, annotation(s.id, "q", "agent"))).toMatchObject({ ok: false, error: /no agent/ });
  });

  it("gate → run_request approval (hand_outcome), variant mark, poll vote", async () => {
    ui.set({ runRequests: [{ id: "run1", summary: "npm test", estSec: 20 }, { id: "run2", summary: "rm -rf build", estSec: 2 }] });
    expect(await applyRippleEvent(t, gateEvent(seq, "run1", "approve"))).toMatchObject({ ok: true, action: "gate", effect: "run_approved", runId: "run1" });
    expect(await applyRippleEvent(t, gateEvent(seq, "run2", "decline"))).toMatchObject({ ok: true, effect: "run_declined" });
    expect(ui.get().runRequests).toEqual([]);
    expect(ui.get().runOutcomes.map((o) => [o.id, o.approved])).toEqual([["run1", true], ["run2", false]]);
    expect(room.events().filter((e) => e.kind === "hand_outcome").map((e) => e.data)).toEqual([
      { runId: "run1", approved: true, via: "ripple" }, { runId: "run2", approved: false, via: "ripple" }]);
    const vs = room.create(me, { type: "variant_set", data: { prompt: "p", variantIds: ["v1", "v2", "v3"], marks: {} } });
    expect(await applyRippleEvent(t, gateEvent(seq, vs.id, "v2"))).toMatchObject({ ok: true, effect: "mark" });
    expect(room.card(vs.id)!.data.marks).toEqual({ ana: { v2: 1 } });
    const poll = room.create(me, { type: "poll", data: { question: "q", options: ["a", "b"], votes: {} } });
    expect(await applyRippleEvent(t, gateEvent(seq, poll.id, "1"))).toMatchObject({ ok: true, effect: "vote" });
    expect(await applyRippleEvent(t, gateEvent(seq, poll.id, "7"))).toMatchObject({ ok: false });
    expect(await applyRippleEvent(t, gateEvent(seq, "ghost-run", "approve"))).toMatchObject({ ok: false, error: /nothing to gate/ });
  });

  it("declare → Finish Line, or a decision card + decision log entry", async () => {
    expect(await applyRippleEvent(t, declareEvent(seq, FINISH_LINE_CAPTURE, "Which pricing page ships? done when 3 people pick one"))).toMatchObject({ ok: true, action: "declare", effect: "finish_line" });
    expect(room.meta().finishLine).toEqual({ question: "Which pricing page ships?", doneWhen: "3 people pick one" });
    const s = room.create(me, { type: "sticky", x: 0, y: 0, data: { text: "B" } });
    const r = await applyRippleEvent(t, declareEvent(seq, s.id, "Go with B"));
    expect(r).toMatchObject({ ok: true, effect: "decision" });
    const d = room.card((r as { cardId: string }).cardId)!;
    expect(d).toMatchObject({ type: "decision", data: { text: "Go with B" } });
    expect(room.decisions()).toMatchObject([{ text: "Go with B", by: "ana", cardIds: [d.id, s.id] }]);
    const unconfirmed = seq.make("utterance", s.id, { utterance_id: "u", text: "maybe", words: [], confirmed: false });
    expect(await applyRippleEvent(t, unconfirmed)).toMatchObject({ ok: true, effect: "none" });
  });

  it("splitFinishLine", () => {
    expect(splitFinishLine("Ship v2 — done when: CI green")).toEqual({ question: "Ship v2", doneWhen: "CI green" });
    expect(splitFinishLine("just a question")).toEqual({ question: "just a question", doneWhen: "" });
  });

  it("dock lists the 3 newest canvas cards, focus first, no strokes or patch proposals", () => {
    let n = 0;
    room.now = () => ++n;
    const ids = ["a", "b", "c", "d"].map((x) => room.create(me, { type: "sticky", data: { text: x } }).id);
    room.create(me, { type: "stroke", data: { points: [], color: "#000", size: 4 } });
    room.proposePatch(agent, { cardId: ids[0], baseRev: 0, data: { text: "A" } });
    expect(dockCards(room.cards(), "diverge").map((c) => c.data.text)).toEqual(["d", "c", "b"]);
    expect(dockCards(room.cards(), "diverge", ids[0]).map((c) => c.data.text)).toEqual(["a", "d", "c"]);
  });
});

describe("Dash stage options (page URL → size, channel)", async () => {
  const { optionsFromUrl } = await import("../src/ripple/boot");
  const { channelOf } = await import("../src/ripple/served");
  const at = (u: string) => { const x = new URL(u); return { search: x.search, hash: x.hash, href: x.href } as Location; };
  it("?channel=dash (Dash's forDash) starts docked; an explicit ?mode wins; elsewhere the canvas", () => {
    expect([
      optionsFromUrl(at("https://h:1/?channel=dash")).mode,
      optionsFromUrl(at("https://h:1/?mode=dock&channel=dash")).mode,
      optionsFromUrl(at("https://h:1/?mode=canvas&channel=dash")).mode,
      optionsFromUrl(at("https://h:1/")).mode,
    ]).toEqual(["dock", "dock", "canvas", undefined]);
    expect(optionsFromUrl(at("https://h:1/?mode=dock&channel=dash")).channel).toBe("dash");
    expect(optionsFromUrl(at("https://h:1/?mode=dock")).channel).toBe("desktop");
  });
  it("channelOf: only channel=dash is Dash", () => {
    expect(["?channel=dash", "?channel=Dash", "?channel=desktop", ""].map(channelOf)).toEqual(["dash", "desktop", "desktop", "desktop"]);
  });
});

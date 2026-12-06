import { describe, expect, it } from "vitest";
import { newBoard, resolve, run, type Board, type Command } from "@kvnloo/canvas-wm";
import {
  addInk, centreOn, clampView, clearInk, duplicateBoard, emptyMarks, FIT, fuzzy, guessKind, makeWin, minimap, miniToWorld, panView, pickEvent,
  rememberView, restoreView, search, togglePick, uniqueId, zoomView,
} from "../src/desk/ops";

const board = (): Board => run(newBoard("t", "T"), [
  { t: "renameWorkspace", name: "alpha", kind: "review" },
  { t: "open", win: { id: "a", kind: "web", title: "Alpha page" } }, { t: "open", win: { id: "b", kind: "glb", title: "Duck model", src: "/duck.glb" } },
  { t: "newWorkspace", id: "w2", name: "beta", kind: "media" },
  { t: "open", win: { id: "c", kind: "video", title: "8K reel" } },
] as Command[]);

describe("guessKind", () => {
  it.each([
    ["https://x/y/sheet.dzi", "dzi"], ["clip.MP4", "video"], ["a.png?x=1", "image"], ["doc.pdf", "pdf"], ["duck.glb", "glb"], ["README.md", "markdown"],
    ["x.ts", "code"], ["kvnloo/ripple", "repo"], ["https://github.com/kvnloo/ripple", "repo"], ["https://example.com", "web"], ["remember the milk", "note"],
  ])("%s -> %s", (input, kind) => expect(guessKind(input)).toBe(kind));
  it("trusts a mime type over the name", () => expect(guessKind("blob", "video/webm")).toBe("video"));
});

describe("makeWin", () => {
  it("app is a web window carrying props.app, repo normalises a url, note keeps text", () => {
    const b = board();
    expect(makeWin(b, "app", "counter").props).toEqual({ app: "counter" });
    expect(makeWin(b, "repo", "https://github.com/kvnloo/ripple.git/")).toMatchObject({ kind: "repo", src: "kvnloo/ripple" });
    expect(makeWin(b, "note", "hello").props).toEqual({ text: "hello" });
  });
  it("ids never collide", () => {
    let b = board();
    for (let i = 0; i < 3; i++) b = run(b, [{ t: "open", win: makeWin(b, "web", "https://a.com/x") }]);
    expect(new Set(Object.keys(b.windows)).size).toBe(Object.keys(b.windows).length);
    expect(uniqueId("a", ["a", "a-2"])).toBe("a-3");
  });
});

describe("boards", () => {
  it("duplicate is a deep copy under a new id", () => {
    const b = board(), d = duplicateBoard(b, "t2", "T2");
    expect(d.id).toBe("t2");
    d.windows.a!.title = "changed";
    expect(b.windows.a!.title).toBe("Alpha page");
  });
});

describe("Alt+O round trip", () => {
  it("overview then back restores camera, active workspace and every focus exactly", () => {
    const b0 = run(board(), [{ t: "goto", ws: 1 }, { t: "focus", to: { id: "b" } }, { t: "view", to: "window" }]);
    const memo = rememberView(b0, b0.camera);
    const away = run(b0, [{ t: "view", to: "overview" }, { t: "goto", ws: 2 }]);
    expect(away.camera).not.toEqual(b0.camera);
    const back = restoreView(away, memo);
    expect(back.camera).toEqual(b0.camera);
    expect(back.active).toBe(b0.active);
    expect(back.workspaces.map((w) => w.focus)).toEqual(b0.workspaces.map((w) => w.focus));
  });
  it("drops a focus whose window was closed meanwhile", () => {
    const b0 = board(), memo = rememberView(b0, b0.camera);
    const after = run(b0, [{ t: "close", id: "b" }]);
    expect(restoreView(after, memo).workspaces[0]!.focus).not.toBe("b");
  });
});

describe("palette search", () => {
  it("finds windows, workspaces, boards and actions; best match first", () => {
    const hits = search(board(), [{ id: "t", name: "T" }, { id: "perf", name: "perf" }], [{ id: "overview", label: "Toggle overview" }], "duck");
    expect(hits[0]).toMatchObject({ kind: "window", id: "b" });
    expect(search(board(), [{ id: "perf", name: "perf" }], [], "perf")[0]).toMatchObject({ kind: "board", id: "perf" });
    expect(search(board(), [], [{ id: "overview", label: "Toggle overview" }], "ovw")[0]).toMatchObject({ kind: "action" });
    expect(search(board(), [], [], "zzzz")).toEqual([]);
  });
  it("fuzzy needs every char in order", () => { expect(fuzzy("abc", "a_b_c")).toBeGreaterThan(0); expect(fuzzy("cba", "abc")).toBe(-1); });
});

describe("minimap", () => {
  const vp = { w: 1440, h: 900 };
  it("maps world <-> minimap and is clickable back", () => {
    const b = board();
    const m = minimap(b, b.camera, vp, resolve(b).map((r) => ({ id: r.ws.id, ps: r.placements })), 200, 130);
    expect(m.workspaces).toHaveLength(2);
    expect(m.workspaces.filter((w) => w.active)).toHaveLength(1);
    const r = m.workspaces[1]!.rect;
    const w = miniToWorld(m, r.x + r.w / 2, r.y + r.h / 2);
    const f = b.workspaces[1]!.frame;
    expect(w.x).toBeCloseTo(f.x + f.w / 2, 3);
    expect(w.y).toBeCloseTo(f.y + f.h / 2, 3);
    for (const x of [...m.workspaces]) { expect(x.rect.x).toBeGreaterThanOrEqual(0); expect(x.rect.x + x.rect.w).toBeLessThanOrEqual(200.001); }
  });
  it("centreOn puts the point mid-viewport at the same zoom", () => {
    const c = centreOn({ x: 0, y: 0, zoom: 2 }, vp, { x: 1000, y: 500 });
    expect(c).toEqual({ x: 1000 - 360, y: 500 - 225, zoom: 2 });
  });
});

describe("review marks", () => {
  it("a pick toggles off when repeated and replaces a different pick", () => {
    let m = togglePick(emptyMarks(), "a", "approve");
    expect(m.picks.a).toBe("approve");
    m = togglePick(m, "a", "mark"); expect(m.picks.a).toBe("mark");
    m = togglePick(m, "a", "mark"); expect(m.picks.a).toBeUndefined();
  });
  it("ink adds per window and clears per window", () => {
    let m = addInk(addInk(emptyMarks(), "a", { id: "1", pts: [[0, 0], [1, 1]] }), "b", { id: "2", pts: [[0, 0], [1, 1]] });
    m = clearInk(m, "a");
    expect(m.ink.a).toBeUndefined(); expect(m.ink.b).toHaveLength(1);
  });
  it("pick events use the ripple.review/v1 decision_pick envelope", () => {
    expect(pickEvent("pretotypes", "pt-clay", "approve", 3)).toMatchObject({ type: "ripple.review", v: 1, event_type: "decision_pick", session_id: "desk:pretotypes", payload: { card_id: "pt-clay", pick: "approve" } });
  });
});

describe("compare lock views", () => {
  it("clamps inside the image and zooms about the cursor point", () => {
    expect(clampView({ z: 4, cx: 0, cy: 2 })).toEqual({ z: 4, cx: 0.125, cy: 0.875 });
    expect(clampView({ z: 0.1, cx: 9, cy: 9 })).toEqual(FIT);
    const v = zoomView(FIT, 4, 0.75, 0.25);
    // the image point that was under (0.75, 0.25) is still there
    const px = v.cx + (0.75 - 0.5) / v.z, py = v.cy + (0.25 - 0.5) / v.z;
    expect(px).toBeCloseTo(0.75, 6); expect(py).toBeCloseTo(0.25, 6);
  });
  it("panning by a window fraction moves the image the other way, scaled by zoom", () => {
    const v = panView({ z: 2, cx: 0.5, cy: 0.5 }, 0.2, 0);
    expect(v.cx).toBeCloseTo(0.4, 6);
  });
});

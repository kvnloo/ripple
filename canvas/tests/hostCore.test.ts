/** Ripple's layout core against a fake Host: what each host adapter can rely on. */
import { describe, expect, it } from "vitest";
import { createCore, MAX_WIDGETS, type Host, type Pane } from "../src/host/core";
import { parseDirective, parseFrameRequest } from "../src/host/protocol";

function fakeHost(said = "move the deadline card to Friday") {
  const log: string[] = [];
  const open = new Map<string, Pane>();
  const posts: { id: string; msg: unknown }[] = [];
  let chromeHidden = false;
  let listening = false;
  const host: Host = {
    open(p) { open.set(p.id, p); log.push(`open ${p.id}`); },
    close(id) { open.delete(id); log.push(`close ${id}`); },
    fullscreen(on) { chromeHidden = on; log.push(`chrome ${on ? "hidden" : "shown"}`); },
    mic: {
      async start() { listening = true; },
      async stop() { if (!listening) throw new Error("not listening"); listening = false; return said; },
    },
    files: { save: async (name) => name.endsWith(".json") },
    notify(text) { log.push(`notify ${text}`); },
    post(id, msg) { posts.push({ id, msg }); },
  };
  return { host, log, open, posts, chrome: () => chromeHidden, listening: () => listening };
}

describe("host core", () => {
  it("opens one widget, splits more onto the same doc, docked one below the other", () => {
    const f = fakeHost();
    const core = createCore(f.host, "doc1");
    expect(core.openWidget()).toBe("ripple:doc1:1");
    expect(core.split("card-a")).toBe("ripple:doc1:2");
    expect(core.split()).toBe("ripple:doc1:3");
    expect([...f.open.values()].map((p) => p.dock)).toEqual([
      { edge: "right" },
      { edge: "bottom", after: "ripple:doc1:1" },
      { edge: "bottom", after: "ripple:doc1:2" },
    ]);
    // the same focus again brings that widget forward instead of opening another
    expect(core.openWidget("card-a")).toBe("ripple:doc1:2");
    expect(f.open.size).toBe(3);
  });

  it("caps widgets and says so", () => {
    const f = fakeHost();
    const core = createCore(f.host, "d");
    for (let i = 0; i < MAX_WIDGETS; i++) core.split();
    expect(core.split()).toBeNull();
    expect(f.log.at(-1)).toMatch(/at most/);
  });

  it("fullscreen hides chrome and closing it restores it, however it closes", async () => {
    const f = fakeHost();
    const core = createCore(f.host, "d");
    core.setFullscreen(true);
    expect(core.isFullscreen()).toBe(true);
    expect(f.chrome()).toBe(true);
    core.setFullscreen(true); // twice is once
    expect(f.log.filter((l) => l === "chrome hidden")).toHaveLength(1);
    await core.receive("ripple:d", { ripple: "close" }); // Esc in the canvas
    expect(f.chrome()).toBe(false);
    expect(f.open.has("ripple:d")).toBe(false);
    core.close("ripple:d"); // already gone: nothing happens
    expect(f.log.filter((l) => l === "chrome shown")).toHaveLength(1);
  });

  it("fullscreen puts the widgets away and brings the same ones back, in order", () => {
    const f = fakeHost();
    const core = createCore(f.host, "d");
    core.openWidget();
    core.split("card-a");
    const before = [...f.open.values()];
    core.setFullscreen(true);
    expect([...f.open.keys()]).toEqual(["ripple:d"]); // the canvas is the only view
    core.setFullscreen(false);
    expect([...f.open.values()]).toEqual(before);
    // a widget opened during fullscreen does not take a put-away widget's id
    core.setFullscreen(true);
    expect(core.openWidget("card-b")).toBe("ripple:d:3");
    core.setFullscreen(false);
    expect([...f.open.keys()].sort()).toEqual(["ripple:d:1", "ripple:d:2", "ripple:d:3"]);
  });

  it("a pushed-to-talk turn comes back to the pane that asked", async () => {
    const f = fakeHost();
    const core = createCore(f.host, "d");
    core.setFullscreen(true);
    await core.receive("ripple:d", { ripple: "mic", op: "start", id: "t1" });
    expect(f.listening()).toBe(true);
    await core.receive("ripple:d", { ripple: "mic", op: "stop", id: "t1" });
    expect(f.posts.at(-1)).toEqual({ id: "ripple:d", msg: { ripple: "heard", id: "t1", text: "move the deadline card to Friday" } });
  });

  it("one pane at a time holds the mic; closing it releases the mic", async () => {
    const f = fakeHost();
    const core = createCore(f.host, "d");
    const a = core.openWidget()!;
    const b = core.split()!;
    await core.receive(a, { ripple: "mic", op: "start", id: "1" });
    await core.receive(b, { ripple: "mic", op: "start", id: "2" });
    expect(f.posts.at(-1)).toMatchObject({ id: b, msg: { ripple: "heard", id: "2", error: expect.stringMatching(/in use/) } });
    core.close(a);
    expect(f.listening()).toBe(false);
  });

  it("tells a pane when it is hidden and shown, once per change", () => {
    const f = fakeHost();
    const core = createCore(f.host, "d");
    const a = core.openWidget()!;
    core.visible(a, false);
    core.visible(a, false);
    core.visible(a, true);
    expect(f.posts).toEqual([{ id: a, msg: { ripple: "visible", on: false } }, { id: a, msg: { ripple: "visible", on: true } }]);
    core.visible("ripple:d:99", false); // not a pane
    expect(f.posts).toHaveLength(2);
  });

  it("drops messages from unknown panes and malformed ones", async () => {
    const f = fakeHost();
    const core = createCore(f.host, "d");
    const a = core.openWidget()!;
    await core.receive("ripple:other:1", { ripple: "close" });
    await core.receive(a, { ripple: "fullscreen", on: "yes" });
    await core.receive(a, { ripple: "nope" });
    await core.receive(a, "close");
    expect(f.open.size).toBe(1);
    expect(core.isFullscreen()).toBe(false);
    await core.receive(a, { ripple: "split" });
    expect(f.open.size).toBe(2);
  });

  it("a resolved widget closes itself; save goes through host files", async () => {
    const f = fakeHost();
    const core = createCore(f.host, "d");
    const a = core.openWidget()!;
    await core.receive(a, { ripple: "save", name: "board.txt", text: "x" });
    expect(f.log.at(-1)).toMatch(/could not save board.txt/);
    await core.receive(a, { ripple: "resolved", kind: "decision" });
    expect(f.open.size).toBe(0);
  });

  it("subscribers hear every layout change", () => {
    const f = fakeHost();
    const core = createCore(f.host, "d");
    let n = 0;
    const off = core.subscribe(() => n++);
    core.openWidget();
    core.split();
    core.closeAll();
    off();
    core.openWidget();
    expect(n).toBe(4);
  });
});

describe("protocol", () => {
  it("validates ::ripple attrs from model output", () => {
    expect(parseDirective({ doc: "ripple-1a2b", card: "te-hermes-3" })).toEqual({ doc: "ripple-1a2b", card: "te-hermes-3" });
    expect(parseDirective({})).toEqual({});
    expect(parseDirective({ card: "<img onerror=x>" })).toBeNull();
    expect(parseDirective({ card: "a".repeat(65) })).toBeNull();
    expect(parseDirective({ card: "ok", src: "https://evil" })).toBeNull();
    expect(parseDirective(null)).toBeNull();
  });

  it("parses only well-formed frame requests", () => {
    expect(parseFrameRequest({ ripple: "notify", text: "hi" })).toEqual({ ripple: "notify", text: "hi" });
    expect(parseFrameRequest({ ripple: "notify", text: "x".repeat(9000) })).toBeNull();
    expect(parseFrameRequest({ ripple: "mic", op: "record", id: "1" })).toBeNull();
    expect(parseFrameRequest({ ripple: "save", name: "../../etc/passwd", text: "" })).toBeNull();
  });
});

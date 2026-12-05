/**
 * Ripple: one object, two sizes, over the default transport (sync's RoomSession,
 * Trystero signalling through sync's local Nostr test relay, WebRTC on loopback).
 */
import { expect, test, type Browser, type BrowserContext, type CDPSession, type Page } from "@playwright/test";

const RELAY = "ws://127.0.0.1:7448";
type Sample = { clip: string; top: number; zoom: number; t: number };

async function openRipple(ctx: BrowserContext, q: string, hash = ""): Promise<Page> {
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.error("pageerror", e));
  await page.goto(`/?relay=${encodeURIComponent(RELAY)}&test=1&${q}${hash}`);
  await page.waitForFunction(() => !!(window as any).__ripple && !!(window as any).__room);
  return page;
}

/** Sample the stage clip and the React Flow zoom every frame until stopped. */
async function startSampling(page: Page) {
  await page.evaluate(() => {
    const w = window as any;
    w.__samples = [];
    w.__sampling = true;
    const stage = document.querySelector('[data-testid="ripple-stage"]') as HTMLElement;
    const tick = () => {
      if (!w.__sampling) return;
      const clip = getComputedStyle(stage).clipPath;
      const m = /inset\(([\d.]+)px/.exec(clip);
      const tr = (document.querySelector(".react-flow__viewport") as HTMLElement | null)?.style.transform ?? "";
      const z = /scale\(([\d.]+)\)/.exec(tr);
      w.__samples.push({ clip, top: m ? Number(m[1]) : clip === "none" ? 0 : NaN, zoom: z ? Number(z[1]) : NaN, t: performance.now() });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
async function stopSampling(page: Page): Promise<Sample[]> {
  return page.evaluate(() => { const w = window as any; w.__sampling = false; return w.__samples; });
}

/** The frames of the transition: from the last frame at the start value to the first at the end value. */
function transition(samples: Sample[], key: "top" | "zoom") {
  const vals = samples.map((s) => s[key]).filter((v) => Number.isFinite(v));
  const first = vals[0], last = vals[vals.length - 1];
  const a = vals.lastIndexOf(first), b = vals.indexOf(last);
  return { first, last, mid: vals.slice(a + 1, b), all: vals };
}

function expectContinuous(samples: Sample[], key: "top" | "zoom", dir: "down" | "up") {
  const { first, last, mid } = transition(samples, key);
  // several distinct intermediate frames, strictly between the ends, in one direction: a zoom, not a swap
  expect(mid.length, `${key}: intermediate frames`).toBeGreaterThanOrEqual(5);
  const lo = Math.min(first, last), hi = Math.max(first, last);
  for (const v of mid) { expect(v).toBeGreaterThanOrEqual(lo - 1e-6); expect(v).toBeLessThanOrEqual(hi + 1e-6); }
  const seq = [first, ...mid, last];
  for (let i = 1; i < seq.length; i++) {
    if (dir === "down") expect(seq[i]).toBeLessThanOrEqual(seq[i - 1] + 1e-6);
    else expect(seq[i]).toBeGreaterThanOrEqual(seq[i - 1] - 1e-6);
  }
  // no single frame does most of the work
  const maxStep = Math.max(...seq.slice(1).map((v, i) => Math.abs(v - seq[i])));
  expect(maxStep / (hi - lo), `${key}: largest single-frame step`).toBeLessThan(0.5);
  return { first, last, frames: mid.length };
}

async function addCards(page: Page, n: number) {
  return page.evaluate((n) => {
    const r = (window as any).__room;
    const ids: string[] = [];
    for (let i = 0; i < n; i++) ids.push(r.room.create(r.me, { type: "sticky", x: (i % 3) * 260, y: Math.floor(i / 3) * 200, data: { text: `card ${i}` } }).id);
    return ids;
  }, n);
}

test("dock ↔ canvas: one continuous zoom both ways, no reload, same doc instance", async ({ context }) => {
  const page = await openRipple(context, "mode=dock&name=Ana");
  await expect(page.getByTestId("ripple")).toHaveAttribute("data-mode", "dock");
  await expect(page.getByTestId("ripple-dock")).toBeVisible();
  await expect(page.getByTestId("ripple-stage")).toBeHidden(); // visibility: hidden while docked
  const ids = await addCards(page, 5);
  await expect(page.getByTestId("dock-card")).toHaveCount(3);
  await expect(page.getByTestId("dock-card").first()).toHaveAttribute("data-card-id", ids[4]);
  const url = page.url();
  await page.evaluate(() => {
    const w = window as any;
    w.__noReload = Math.random();
    w.__probe = { doc: w.__ripple.doc, room: w.__ripple.room, transport: w.__ripple.transport, sentinel: w.__noReload };
  });

  // dock → canvas (zoom out)
  await startSampling(page);
  await page.getByTestId("ripple-expand").click();
  await expect(page.getByTestId("ripple")).toHaveAttribute("data-mode", "canvas");
  const out = await stopSampling(page);
  const clipOut = expectContinuous(out, "top", "down");
  expect(clipOut.first).toBeGreaterThan(300); // started clipped to the dock at the bottom
  expect(clipOut.last).toBe(0);
  const zoomOut = expectContinuous(out, "zoom", "down");
  expect(zoomOut.last).toBeLessThan(zoomOut.first);
  console.log(`expand: ${clipOut.frames} clip frames, zoom ${zoomOut.first.toFixed(2)} → ${zoomOut.last.toFixed(2)} over ${zoomOut.frames} frames`);
  await expect(page.getByTestId("canvas")).toBeVisible();
  await expect(page.locator(".react-flow__node")).toHaveCount(5);
  await expect(page.getByTestId("ripple-dock")).toHaveCount(0);

  // canvas → dock: zoom into one card
  await page.locator(`.react-flow__node[data-id="${ids[1]}"]`).click();
  await startSampling(page);
  await page.getByTestId("ripple-collapse").click();
  await expect(page.getByTestId("ripple")).toHaveAttribute("data-mode", "dock");
  const back = await stopSampling(page);
  const clipIn = expectContinuous(back, "top", "up");
  expect(clipIn.first).toBe(0);
  const zoomIn = expectContinuous(back, "zoom", "up");
  expect(zoomIn.last).toBeGreaterThan(zoomIn.first);
  console.log(`collapse: ${clipIn.frames} clip frames, zoom ${zoomIn.first.toFixed(2)} → ${zoomIn.last.toFixed(2)}`);
  await expect(page.getByTestId("dock-card").first()).toHaveAttribute("data-card-id", ids[1]); // landed on that card

  // same page, same doc, same Room, same transport; still writable
  expect(page.url()).toBe(url);
  const same = await page.evaluate(() => {
    const w = window as any;
    return {
      sentinel: w.__noReload === w.__probe.sentinel,
      doc: w.__ripple.doc === w.__probe.doc && w.__room.room.doc === w.__probe.doc,
      room: w.__ripple.room === w.__probe.room && w.__room.room === w.__probe.room,
      transport: w.__ripple.transport === w.__probe.transport,
      navigations: performance.getEntriesByType("navigation").length,
      cards: w.__ripple.room.cards().size,
    };
  });
  expect(same).toEqual({ sentinel: true, doc: true, room: true, transport: true, navigations: 1, cards: 5 });
});

async function pinch(cdp: CDPSession, cx: number, cy: number, from: number, to: number) {
  const pts = (d: number) => [{ x: cx - d / 2, y: cy, id: 1 }, { x: cx + d / 2, y: cy, id: 2 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: pts(from) });
  for (let i = 1; i <= 8; i++) await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: pts(from + ((to - from) * i) / 8) });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
}

test("Dash WebView: phone-size dock, pinch out to the canvas, declare + gate as Ripple events to the native host", async ({ browser }) => {
  const ctx = await browser.newContext({
    viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true,
    userAgent: "Mozilla/5.0 (Linux; Android 15; SM-S938U Build/AP3A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/151.0.0.0 Mobile Safari/537.36",
  });
  // react-native-webview's bridge object, recorded
  await ctx.addInitScript(() => {
    (window as any).__native = [];
    (window as any).ReactNativeWebView = { postMessage: (s: string) => (window as any).__native.push(JSON.parse(s)) };
  });
  const page = await openRipple(ctx, "mode=dock&name=Kev&bridge=mock");
  await expect(page.getByTestId("ripple-dock")).toBeVisible();
  const box = (await page.getByTestId("ripple-dock").boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(380); // full width of a 412 px phone minus margins
  expect(box.y + box.height).toBeLessThanOrEqual(915);

  // declare the Finish Line from the dock (IntentSurface chip → declare)
  await expect(page.getByTestId("chip-fl")).toBeVisible();
  await page.getByTestId("ripple-declare").fill("Which onboarding flow do we ship?");
  await page.getByTestId("ripple-declare").press("Enter");
  await expect(page.getByTestId("dock-finish-line")).toContainText("Which onboarding flow do we ship?");
  await page.getByTestId("chip-dw").click();
  await page.getByTestId("ripple-declare").fill("2 of 3 testers finish without help");
  await page.getByTestId("ripple-declare").press("Enter");
  await expect(page.getByTestId("dock-finish-line")).toContainText("done when 2 of 3 testers finish without help");

  // the owner's agent asks to run something and reports checks; the owner gates it from the dock
  await page.evaluate(() => {
    const b = (window as any).__room.bridge;
    b.emit({ v: 0, type: "status", text: "running e2e", checks: { passed: 2, total: 3 } });
    b.emit({ v: 0, type: "run_request", id: "run-7", summary: "npm run test:e2e", estSec: 40 });
  });
  await expect(page.getByTestId("dock-halo")).toContainText("checks 2/3");
  await page.getByTestId("dock-run-approve").tap();
  await expect(page.getByTestId("dock-run-outcome")).toHaveText("run run-7: approved");
  const outcome = await page.evaluate(() => (window as any).__room.room.events().filter((e: any) => e.kind === "hand_outcome").map((e: any) => e.data));
  expect(outcome).toEqual([{ runId: "run-7", approved: true, via: "ripple" }]);

  // pinch (two fingers closing) on the dock = zoom out = the canvas
  const cdp = await ctx.newCDPSession(page);
  const b2 = (await page.getByTestId("ripple-dock").boundingBox())!;
  await pinch(cdp, b2.x + b2.width / 2, b2.y + b2.height / 2, 260, 80);
  await expect(page.getByTestId("ripple")).toHaveAttribute("data-mode", "canvas");
  await expect(page.getByTestId("canvas")).toBeVisible();

  const native = await page.evaluate(() => (window as any).__native);
  const events = native.filter((m: any) => m.ripple === "event").map((m: any) => [m.event.event_type, m.event.action, m.event.capture_id]);
  expect(events).toEqual([["utterance", "declare", "finish-line"], ["utterance", "declare", "finish-line"], ["decision_pick", "gate", "run-7"]]);
  expect(native.filter((m: any) => m.ripple === "mode")).toEqual([{ ripple: "mode", mode: "canvas" }]);
  await ctx.close();
});

async function twoPeers(browser: Browser, aMode: string, bMode: string) {
  const ca = await browser.newContext(), cb = await browser.newContext();
  const a = await openRipple(ca, `mode=${aMode}&name=Ana&bridge=mock`);
  await expect.poll(() => new URL(a.url()).hash.length).toBeGreaterThan(20); // invite secret in the fragment
  const secret = new URL(a.url()).hash;
  const b = await openRipple(cb, `mode=${bMode}&name=Bo`, secret);
  await expect.poll(() => b.evaluate(() => (window as any).__ripple.transport.readOnly), { timeout: 20_000 }).toBe(false);
  return { a, b, close: () => Promise.all([ca.close(), cb.close()]) };
}

test("two peers through sync's local relay: one docked, one on the canvas, same room live", async ({ browser }) => {
  const { a, b, close } = await twoPeers(browser, "canvas", "dock");
  expect(await a.evaluate(() => (window as any).__ripple.transport.isHost)).toBe(true);
  expect(await b.evaluate(() => (window as any).__ripple.transport.isHost)).toBe(false);
  await expect(b.getByTestId("ripple")).toHaveAttribute("data-mode", "dock");

  // canvas → dock: a new card shows in the dock's last 3 within 1 s
  const t0 = Date.now();
  const id = await a.evaluate(() => { const r = (window as any).__room; return r.room.create(r.me, { type: "sticky", x: 40, y: 40, data: { text: "from the canvas" } }).id; });
  await expect(b.locator(`[data-testid="dock-card"][data-card-id="${id}"]`)).toContainText("from the canvas", { timeout: 5000 });
  const ms = Date.now() - t0;
  console.log(`canvas → dock card visible after ${ms} ms`);
  expect(ms).toBeLessThan(1000);

  // the canvas peer's agent reports checks: halo with checks p/t in the other peer's dock
  await a.evaluate(() => (window as any).__room.bridge.emit({ v: 0, type: "status", text: "building", checks: { passed: 1, total: 2 } }));
  await expect(b.getByTestId("dock-halo")).toContainText("checks 1/2", { timeout: 10_000 });
  await expect(b.getByTestId("dock-halo")).toContainText("Ana's Hermes");

  // dock → canvas: declare the Finish Line from the dock, the canvas top bar shows it
  await b.getByTestId("ripple-declare").fill("Pick a name for the beta — done when the domain is bought");
  await b.getByTestId("ripple-declare").press("Enter");
  await expect(a.getByLabel("finish line question")).toHaveValue("Pick a name for the beta", { timeout: 5000 });
  await expect(a.getByLabel("done when")).toHaveValue("the domain is bought");

  // phase from the canvas → phase chip in the dock
  await a.locator('[data-testid="phase"] button', { hasText: "build" }).click();
  await expect(b.getByTestId("dock-phase")).toHaveText("build", { timeout: 5000 });

  // a decision declared in the dock lands on the canvas as a card and in the shared log
  await b.getByTestId("ripple-declare").fill("Go with Ripple");
  await b.getByTestId("ripple-declare").press("Enter");
  await expect(a.locator('.card[data-card-type="decision"]')).toContainText("Go with Ripple", { timeout: 5000 });
  expect(await a.evaluate(() => (window as any).__room.room.decisions().map((d: any) => d.text))).toEqual(["Go with Ripple"]);

  // the docked peer expands: same room, now on its canvas too
  await b.getByTestId("ripple-expand").click();
  await expect(b.getByTestId("ripple")).toHaveAttribute("data-mode", "canvas");
  await expect(b.locator(`.react-flow__node[data-id="${id}"]`)).toBeVisible();
  await close();
});

test("ripple annotation → patch preview on the target card (agent, host-checked), owner applies; owner ink lands directly", async ({ browser }) => {
  const { a, b, close } = await twoPeers(browser, "canvas", "canvas");
  const target = await a.evaluate(() => { const r = (window as any).__room; return r.room.create(r.me, { type: "sticky", x: 0, y: 0, w: 220, h: 160, data: { text: "Hero copy: Try Ripple" } }).id; });
  await expect(b.locator(`.react-flow__node[data-id="${target}"]`)).toBeVisible({ timeout: 5000 });

  // the owner's agent circles the headline in Ripple: an agent-origin annotation, delivered the way a host injects events
  const stroke = { stroke_id: "agent-circle-1", tool: "ellipse", points: [{ x: 0.1, y: 0.2 }, { x: 0.5, y: 0.05 }, { x: 0.9, y: 0.2 }, { x: 0.5, y: 0.4 }, { x: 0.1, y: 0.2 }], pointer_type: "mouse", color: "#7a5af8", width: 5 };
  await a.evaluate(([target, stroke]) => {
    const seq = (window as any).__ripple.seq;
    const env = { ...seq.make("annotation_delta", target, { stroke, suggested: true }), origin: "agent" };
    window.postMessage({ ripple: "event", event: env }, "*");
  }, [target, stroke] as const);

  // patch preview beside the target, on both peers (it went through the host: A is the host here)
  for (const p of [a, b]) {
    const preview = p.locator(".card.patch").filter({ has: p.getByTestId("patch-ink") });
    await expect(preview).toBeVisible({ timeout: 5000 });
    await expect(preview.getByTestId("patch-ink")).toHaveAttribute("data-fresh", "1");
    await expect(preview.locator('path[data-ink-id="agent-circle-1"]')).toHaveClass(/ink-fresh/);
    await expect(preview).toContainText("Hero copy: Try Ripple");
    const [tb, pb] = [await p.locator(`.react-flow__node[data-id="${target}"]`).boundingBox(), await preview.boundingBox()];
    expect(pb!.x).toBeGreaterThan(tb!.x + tb!.width - 1); // beside, not on top
  }
  const prop = await a.evaluate((target) => [...(window as any).__room.room.cards().values()].find((c: any) => c.data.patchOf?.cardId === target), target);
  expect(prop).toMatchObject({ state: "ghost", author: { kind: "agent", name: "Ana's Hermes" }, data: { patchOf: { cardId: target, baseRev: 0 } } });
  await expect(a.locator(`.react-flow__node[data-id="${target}"]`).getByTestId("ink-layer")).toHaveCount(0); // target untouched

  // the owner applies on the canvas → the ink is on the target, everywhere
  await a.locator(".card.patch").getByTestId("apply-patch").click();
  for (const p of [a, b]) await expect(p.locator(`.react-flow__node[data-id="${target}"] path[data-ink-id="agent-circle-1"]`)).toHaveCount(1, { timeout: 5000 });

  // the owner's own mark (origin user) is a direct edit: no proposal
  await b.evaluate(([target]) => {
    const seq = (window as any).__ripple.seq;
    window.postMessage({ ripple: "event", event: seq.make("annotation_delta", target, { stroke: { stroke_id: "bo-1", tool: "pen", points: [{ x: 0.1, y: 0.9 }, { x: 0.9, y: 0.9 }], pointer_type: "pen", color: "#e5484d", width: 3 } }) }, "*");
  }, [target] as const);
  for (const p of [a, b]) await expect(p.locator(`.react-flow__node[data-id="${target}"] path[data-ink-id="bo-1"]`)).toHaveCount(1, { timeout: 5000 });
  expect(await a.locator(".card.patch").count()).toBe(0);
  await close();
});

test("a framing page cannot inject the owner's gate; the page itself (native WebView injection) can", async ({ page }) => {
  await page.setContent(`<iframe id="r" style="width:1200px;height:800px" src="http://127.0.0.1:4173/?t=bc&room=frame${Date.now()}&name=Ana&test=1&mode=dock"></iframe>`);
  const frame = page.frameLocator("#r");
  await expect(frame.getByTestId("ripple-dock")).toBeVisible();
  const f = page.frames().find((x) => x.url().includes("4173"))!;
  const env = await f.evaluate(() => {
    const w = window as any;
    w.__ripple.ui.set({ runRequests: [{ id: "run-x", summary: "deploy", estSec: 5 }], runOutcomes: [] });
    return w.__ripple.seq.make("decision_pick", "run-x", { card_id: "run-x", pick: "approve" });
  });
  await expect(frame.getByTestId("dock-run")).toBeVisible();
  // the (cross-origin) parent posts a perfectly valid owner gate: ignored
  await page.evaluate((env) => (document.getElementById("r") as HTMLIFrameElement).contentWindow!.postMessage({ ripple: "event", event: env }, "*"), env);
  await page.waitForTimeout(300);
  await expect(frame.getByTestId("dock-run")).toBeVisible();
  expect(await f.evaluate(() => (window as any).__ripple.room.events().filter((e: any) => e.kind === "hand_outcome").length)).toBe(0);
  // injected into the page itself (how react-native-webview's injectJavaScript delivers it): applied
  await f.evaluate((env) => window.postMessage({ ripple: "event", event: env }, location.origin), env);
  await expect(frame.getByTestId("dock-run-outcome")).toHaveText("run run-x: approved");
});

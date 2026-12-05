/**
 * MCP App cards on the real Room canvas (docs/APPS.md): two machines, one P2P room over sync/.
 *
 * - Kevin (no apps shared) opens the room: his tab is the room host and enforces the v2 app rules.
 * - The friend's machine has the counter MCP App (`plugin/tests/fixtures/counter_server.py`); it is the only
 *   machine where that app's tools can run. Its Hermes is the real hermes-ripple plugin (`peer_server.py`);
 *   the one stand-in is the friend's scripted approval answers.
 * - Each machine serves canvas/dist and its own app sandbox origin, as `hermes ripple open`/`join` do. The room is
 *   sync's RoomSession (Trystero over sync's local Nostr test relay, WebRTC): no harness page, no loopback relay.
 */
import { expect, test, type BrowserContext, type FrameLocator, type Page } from "@playwright/test";
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PY = process.env.RIPPLE_PYTHON || "python3";
const REPO = join(import.meta.dirname, "..", "..");
const PEER_SERVER = join(REPO, "apps-host", "test", "e2e", "peer_server.py");
const DIST = join(REPO, "canvas", "dist");
const RELAY = "ws://127.0.0.1:7448";
const ESBUILD = process.env.ESBUILD || join(REPO, "apps-host", "node_modules", ".bin", "esbuild"); // the EUI catalog export

test.describe.configure({ mode: "serial" });

type Ports = { canvas: string; sandbox: string; bridge: string; control: string };
type Machine = { proc: ChildProcess; ports: Ports; control: (path: string, body?: unknown) => Promise<any> };

async function machine(name: string, env: Record<string, string>): Promise<Machine> {
  const work = mkdtempSync(join(tmpdir(), `ripple-apps-${name}-`));
  const proc = spawn(PY, ["-B", PEER_SERVER, work, process.env.RIPPLE_EUI ?? "", ESBUILD], { stdio: ["pipe", "pipe", "inherit"], env: { ...process.env, RIPPLE_CANVAS_DIR: DIST, ...env } });
  const ports: Ports = await new Promise((resolve, reject) => {
    let out = "";
    proc.stdout!.on("data", (d) => {
      out += d;
      const line = out.split("\n").find((l) => l.startsWith("READY "));
      if (line) resolve(JSON.parse(line.slice(6)));
    });
    proc.on("exit", (code) => reject(new Error(`${name} peer_server exited ${code}`)));
  });
  const control = async (path: string, body?: unknown) => {
    const r = await fetch(ports.control + path, body === undefined ? {} : { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } });
    return r.json();
  };
  return { proc, ports, control };
}

let kevin: Machine, friend: Machine;
let ctxK: BrowserContext, ctxF: BrowserContext, ctxPhone: BrowserContext;
let pageK: Page, pageF: Page, phone: Page;
let invite = "";
let card = "";

const cardOn = (page: Page) => page.locator(`.react-flow__node [data-card-id="${card}"]`);
/** The View: canvas page → sandbox proxy (the machine's other origin) → View (srcdoc, opaque origin). */
const view = (page: Page): FrameLocator => cardOn(page).locator("iframe.ripple-app-frame").contentFrame().locator("iframe").contentFrame();

async function open(ctx: BrowserContext, base: string, q: string, hash = ""): Promise<Page> {
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.error("pageerror", e));
  await page.goto(`${base}/?relay=${encodeURIComponent(RELAY)}&test=1&mode=canvas&${q}${hash}`);
  await page.waitForFunction(() => !!(window as any).__room);
  return page;
}

test.beforeAll(async ({ browser }) => {
  test.skip(!existsSync(join(DIST, "index.html")), "needs `vite build` (the playwright webServer runs it)");
  [kevin, friend] = await Promise.all([
    machine("kevin", { RIPPLE_NO_APPS: "1", RIPPLE_MACHINE: "Kevin's Studio", RIPPLE_OWNER: "Kevin" }),
    machine("friend", { RIPPLE_MACHINE: "Bo's MacBook", RIPPLE_OWNER: "Bo" }),
  ]);
  ctxK = await browser.newContext();
  ctxF = await browser.newContext();
  ctxPhone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  pageK = await open(ctxK, kevin.ports.canvas, "name=Kevin");
  await expect.poll(() => new URL(pageK.url()).hash.length).toBeGreaterThan(20); // invite secret in the fragment
  invite = new URL(pageK.url()).hash;
  pageF = await open(ctxF, friend.ports.canvas, "name=Bo", invite);
  for (const p of [pageK, pageF]) await expect(p.locator("body")).toHaveAttribute("data-app-bridge", "granted");
});

test.afterAll(async () => {
  await Promise.all([ctxK?.close(), ctxF?.close(), ctxPhone?.close()]);
  for (const m of [kevin, friend]) { m?.proc.stdin?.end(); m?.proc.kill(); }
});

test("the friend's agent shows their counter app; Kevin's canvas shows it with where it runs", async () => {
  const shown = await friend.control("/show", { source: "mcp:counter/show_counter" });
  expect(shown.ok, JSON.stringify(shown)).toBe(true);
  card = shown.cardId;
  await expect(cardOn(pageF)).toHaveAttribute("data-state", "ghost");
  await cardOn(pageF).getByRole("button", { name: "Place" }).click();
  for (const p of [pageF, pageK]) {
    await expect(cardOn(p)).toHaveAttribute("data-state", "live");
    await expect(cardOn(p).locator(".ripple-app-runs-on")).toHaveText("runs on: Bo's MacBook");
  }
  await expect(cardOn(pageK)).toHaveAttribute("data-owner", "peer");
  // Kevin's View rendered from the room's blob (fetched over sync's blob channel) with the friend's tool result
  await expect(view(pageK).locator("#status")).toHaveText("result");
  await expect(view(pageK).locator("#label")).toHaveText("A");
  // the View runs in Kevin's own sandbox origin, not the canvas origin and not the friend's machine
  const proxy = pageK.frames().find((f) => f.url().startsWith(kevin.ports.sandbox));
  expect(proxy, "a sandbox proxy frame on Kevin's sandbox origin").toBeTruthy();
  expect(await proxy!.childFrames()[0].evaluate(() => origin)).toBe("null");
});

test("Kevin clicks a read-only button: it runs on the friend's machine only", async () => {
  const before = (await friend.control("/log")).length;
  await view(pageK).locator("#refresh").click();
  await expect(view(pageK).locator("#status")).toHaveText("ok get_count");
  const ran = (await friend.control("/log")).slice(before);
  expect(ran.map((l: { tool: string }) => l.tool)).toEqual(["get_count"]);
  expect(await kevin.control("/log")).toEqual([]); // Kevin's machine has no app server and ran nothing
});

test("Kevin clicks write buttons: the friend declines one (nothing runs), approves another (it runs there)", async () => {
  await friend.control("/answers", { increment: false });
  const before = (await friend.control("/log")).length;
  await view(pageK).locator("#inc").click();
  await expect(view(pageK).locator("#status")).toContainText("declined");
  await expect(cardOn(pageK).locator('li[data-tool="increment"]')).toHaveAttribute("data-status", "declined");
  expect((await friend.control("/log")).slice(before).map((l: { tool: string }) => l.tool)).not.toContain("increment");
  const asked = (await friend.control("/asked")).filter((a: { action: string }) => a.action === "ripple_app_call");
  expect(asked.at(-1).description).toContain("Kevin clicked increment (write)");

  await friend.control("/answers", { reset: true });
  await view(pageK).locator("#reset").click();
  await expect(view(pageK).locator("#status")).toHaveText("ok reset");
  const resets = (await friend.control("/log")).filter((l: { tool: string }) => l.tool === "reset");
  expect(resets).toHaveLength(1);
  expect(resets[0].label).toBe("A"); // the friend's server process ran it
  await expect(view(pageK).locator("#count")).toHaveText("0");
  await expect(view(pageF).locator("#count")).toHaveText("0"); // the result is card state for everyone
});

test("the reverse: the friend clicks in their own card from their canvas; it runs on their machine", async () => {
  const before = (await friend.control("/log")).length;
  await view(pageF).locator("#refresh").click();
  await expect(view(pageF).locator("#status")).toHaveText("ok get_count");
  expect((await friend.control("/log")).slice(before).map((l: { tool: string }) => l.tool)).toEqual(["get_count"]);
});

test("the host refuses an app write a non-owner signs, and peers never apply it", async () => {
  // Kevin's tab tries to rewrite the friend's card (only its owner may change data): the host (Kevin's own tab)
  // refuses it under the v2 rules, so no peer ever sees it.
  const reason = await pageK.evaluate(async (id) => {
    const s = (window as any).__session;
    const r = await s.appCommit((d: any) => { const m = d.getMap("appCards"); m.set(id, { ...m.get(id), data: { ...m.get(id).data, title: "pwned" } }); });
    return r.ok ? "accepted" : r.reason;
  }, card);
  expect(reason).not.toBe("accepted");
  console.log("host refused:", reason);
  await pageF.waitForTimeout(500);
  await expect(cardOn(pageF).locator(".ripple-app-title")).not.toHaveText("pwned");
  await expect(cardOn(pageK).locator(".ripple-app-title")).not.toHaveText("pwned");
});

test("Q7: an intent Kevin raises inside the friend's ephemeral-ui card reaches the friend's agent, untrusted", async () => {
  test.skip(!process.env.RIPPLE_EUI, "set RIPPLE_EUI to an ephemeral-ui checkout");
  const shown = await friend.control("/show", { source: "eui:inbox" });
  expect(shown.ok, JSON.stringify(shown)).toBe(true);
  const id = shown.cardId;
  const on = (p: Page) => p.locator(`.react-flow__node [data-card-id="${id}"]`);
  await on(pageF).getByRole("button", { name: "Place" }).click();
  await expect(on(pageK)).toHaveAttribute("data-view", "ready");
  // a click in the kit's card posts `eui:intent` from inside the View: done here from that same frame
  const handle = await on(pageK).locator("iframe.ripple-app-frame").elementHandle();
  const inner = (await handle!.contentFrame())!.childFrames()[0];
  await inner.evaluate(() => parent.postMessage({ type: "eui:intent", detail: { kind: "inbox", app: "mail", action: "open", label: "Open the thread", ids: ["mail:m1"] } }, "*"));
  await expect.poll(async () => (await friend.control("/peer_content")).length, { timeout: 10_000 }).toBeGreaterThan(0);
  const got = await friend.control("/peer_content");
  const kevinPeer = await pageK.evaluate(() => (window as any).__session.peerId);
  expect(got).toHaveLength(1);
  expect(got[0].source).toBe(`peer:${kevinPeer}`); // the sender as proven by sync's signed hello
  expect(got[0].card.id).toBe(id);
  expect(got[0].card.data.intent).toMatchObject({ kind: "inbox", app: "mail", action: "open", label: "Open the thread", ids: ["mail:m1"] });
  expect(await kevin.control("/peer_content")).toEqual([]); // Kevin's agent does not own the card
});

test("the phone dock lists the friend's app card with the machine it runs on", async () => {
  phone = await ctxPhone.newPage();
  await phone.goto(`${kevin.ports.canvas}/?relay=${encodeURIComponent(RELAY)}&test=1&mode=dock&name=Kevin%20phone${invite}`);
  await expect(phone.locator('[data-testid="dock-app-line"]').filter({ hasText: "counter" })).toHaveText("counter · show_counter · runs on: Bo's MacBook");
});

/**
 * Two people, one room: peer A (Kevin, whose machine has the counter MCP App) and peer B (Bo, who has
 * nothing installed), as two browser contexts on the canvas served by `hermes ripple open`'s code. A's
 * Hermes is the real hermes-ripple plugin in `peer_server.py`; the only stand-in is A's scripted answers.
 *
 * Uses the apps-host harness page, not R1's canvas: `origin/canvas/room` is not on main yet (docs/APPS.md §8).
 */
import { expect, test, type BrowserContext, type FrameLocator, type Page } from "@playwright/test";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const PY = process.env.RIPPLE_PYTHON || `${process.env.HOME}/.venvs/ripple/bin/python`;
const EUI = process.env.RIPPLE_EUI || "";
const ESBUILD = process.env.ESBUILD || join(import.meta.dirname, "..", "..", "node_modules", ".bin", "esbuild");
const ROOM_ID = "RippleRoomForAppsTest1"; // 22 chars
const A = "KevinStudioAAAAA", A_PHONE = "KevinPhoneAAAAAA", B = "BoLaptopBBBBBBBB";

let server: ChildProcess;
let ports: { canvas: string; sandbox: string; bridge: string; control: string };
let ctxA: BrowserContext, ctxB: BrowserContext, ctxPhone: BrowserContext;
let pageA: Page, pageB: Page;

async function control(path: string, body?: unknown) {
  const r = await fetch(ports.control + path, body === undefined ? {} : { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } });
  return r.json();
}

function url(peer: string, extra: Record<string, string>) {
  const q = new URLSearchParams({ room: "apps-e2e", roomId: ROOM_ID, peer, ...extra });
  return `${ports.canvas}/?${q}`;
}

/** The View inside a card: canvas page → sandbox proxy (other origin) → View (srcdoc, opaque origin). */
function view(page: Page, cardId: string): FrameLocator {
  return page.locator(`[data-card-id="${cardId}"] iframe.ripple-app-frame`).contentFrame().locator("iframe").contentFrame();
}

test.beforeAll(async ({ browser }) => {
  const work = mkdtempSync(join(tmpdir(), "ripple-e2e-"));
  server = spawn(PY, ["-B", join(import.meta.dirname, "peer_server.py"), work, EUI, ESBUILD], { stdio: ["pipe", "pipe", "inherit"] });
  ports = await new Promise((resolve, reject) => {
    let out = "";
    server.stdout!.on("data", (d) => {
      out += d;
      const line = out.split("\n").find((l) => l.startsWith("READY "));
      if (line) resolve(JSON.parse(line.slice(6)));
    });
    server.on("exit", (code) => reject(new Error(`peer_server exited ${code}`)));
  });
  ctxA = await browser.newContext();
  ctxB = await browser.newContext();
  ctxPhone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  pageA = await ctxA.newPage();
  pageB = await ctxB.newPage();
  await pageA.goto(url(A, { name: "Kevin", device: "studio" }));
  await expect(pageA.locator("body")).toHaveAttribute("data-bridge", "granted");
  await pageB.goto(url(B, { name: "Bo", bridge: "0" }));
  await expect(pageB.locator("body")).toHaveAttribute("data-ready", "1");
});

test.afterAll(async () => {
  await Promise.all([ctxA?.close(), ctxB?.close(), ctxPhone?.close()]);
  server?.stdin?.end();
  server?.kill();
});

let counterCard = "";

test("A's agent shows A's counter app; B sees it with where it runs", async () => {
  const shown = await control("/show", { source: "mcp:counter/show_counter" });
  expect(shown.ok, JSON.stringify(shown)).toBe(true);
  counterCard = shown.cardId;
  const onA = pageA.locator(`[data-card-id="${counterCard}"]`);
  await expect(onA).toHaveAttribute("data-state", "ghost");
  await onA.getByRole("button", { name: "Place" }).click();
  await expect(onA).toHaveAttribute("data-state", "live");
  const onB = pageB.locator(`[data-card-id="${counterCard}"]`);
  await expect(onB).toHaveAttribute("data-state", "live");
  for (const card of [onA, onB]) await expect(card.locator(".ripple-app-runs-on")).toHaveText("runs on: Kevin's Studio");
  await expect(onB).toHaveAttribute("data-owner", "peer");
  // the View on B rendered from the room's blob, initialized, and got the tool result A's machine produced
  await expect(view(pageB, counterCard).locator("#status")).toHaveText("result");
  await expect(view(pageB, counterCard).locator("#label")).toHaveText("A");
  await expect(onB).toHaveAttribute("data-view", "ready");
  expect(await view(pageB, counterCard).locator("body").getAttribute("data-host")).toBe("ripple");
});

test("the sandbox is a different origin from the canvas, and the View has an opaque one", async () => {
  const proxy = pageB.frames().find((f) => f.url().startsWith(ports.sandbox));
  expect(proxy, "a sandbox proxy frame on the sandbox origin").toBeTruthy();
  expect(new URL(ports.sandbox).origin).not.toBe(new URL(ports.canvas).origin);
  expect(new URL(pageB.url()).origin).toBe(new URL(ports.canvas).origin);
  const inner = proxy!.childFrames()[0];
  expect(await inner.evaluate(() => origin)).toBe("null");
  // the proxy page carries the CSP built from the app's (empty) _meta.ui.csp
  const res = await pageB.request.get(`${ports.sandbox}/sandbox.html?csp=%7B%7D&host=${encodeURIComponent(ports.canvas)}`);
  expect(res.headers()["content-security-policy"]).toContain("connect-src 'none'");
});

test("B clicks a read-only button inside A's app: it runs on A only, auto-allowed", async () => {
  const before = (await control("/log")).length;
  await view(pageB, counterCard).locator("#refresh").click();
  await expect(view(pageB, counterCard).locator("#status")).toHaveText("ok get_count");
  const log = await control("/log");
  const ran = log.slice(before);
  expect(ran.map((l: { tool: string }) => l.tool)).toEqual(["get_count"]);
  expect(ran[0].label).toBe("A"); // A's server process executed it; B has no server at all
  expect((await control("/asked")).filter((a: { action: string }) => a.action === "ripple_app_call")).toHaveLength(0);
  await expect(pageB.locator(`[data-card-id="${counterCard}"] li[data-tool="get_count"]`)).toHaveAttribute("data-status", "ok");
});

test("B clicks a write button: A's owner is asked and declines; B sees declined and nothing ran", async () => {
  await control("/answers", { increment: false });
  const before = (await control("/log")).length;
  await view(pageB, counterCard).locator("#inc").click();
  await expect(view(pageB, counterCard).locator("#status")).toContainText("declined");
  await expect(pageB.locator(`[data-card-id="${counterCard}"] li[data-tool="increment"]`)).toHaveAttribute("data-status", "declined");
  const asked = (await control("/asked")).filter((a: { action: string }) => a.action === "ripple_app_call");
  expect(asked).toHaveLength(1);
  expect(asked[0].description).toContain("Bo clicked increment (write)");
  expect((await control("/log")).slice(before)).toEqual([]);
});

test("an approved write runs on A once per tool per room, and the result reaches everyone as card state", async () => {
  await control("/answers", { reset: true });
  await view(pageB, counterCard).locator("#reset").click();
  await expect(view(pageB, counterCard).locator("#status")).toHaveText("ok reset");
  await view(pageB, counterCard).locator("#reset").click();
  await expect(pageB.locator(`[data-card-id="${counterCard}"] li[data-tool="reset"][data-status="ok"]`)).toHaveCount(2);
  const asked = (await control("/asked")).filter((a: { rule_key: string }) => a.rule_key.endsWith(":reset"));
  expect(asked).toHaveLength(1); // asked once for the tool in this room
  const resets = (await control("/log")).filter((l: { tool: string }) => l.tool === "reset");
  expect(resets).toHaveLength(2);
  // A's own View got the new result through the card, not through its own click
  await expect(view(pageA, counterCard).locator("#count")).toHaveText("0");
});

test("a View cannot call a tool outside the card (model-only secret_note)", async () => {
  const before = (await control("/log")).length;
  await view(pageB, counterCard).locator("#secret").click();
  await expect(view(pageB, counterCard).locator("#status")).toContainText("error");
  expect((await control("/log")).slice(before)).toEqual([]);
});

test("an undeclared fetch from the View is blocked by CSP", async () => {
  await view(pageB, counterCard).locator("#fetch").click();
  await expect(view(pageB, counterCard).locator("#status")).toHaveText("fetch blocked");
  await expect(view(pageB, counterCard).locator("#csp")).toContainText("connect-src");
});

test("A's phone (dock) is the same owner: it renders the card and its click still runs on A's studio", async () => {
  const phone = await ctxPhone.newPage();
  await phone.goto(url(A_PHONE, { owner: A, name: "Kevin", device: "phone", role: "dock" }));
  const card = phone.locator(`[data-card-id="${counterCard}"]`);
  await expect(card).toHaveAttribute("data-owner", "self");
  await expect(card.locator(".ripple-app-runs-on")).toHaveText("runs on: Kevin's Studio");
  const before = (await control("/log")).length;
  await view(phone, counterCard).locator("#refresh").click();
  await expect(view(phone, counterCard).locator("#status")).toHaveText("ok get_count");
  const ran = (await control("/log")).slice(before);
  expect(ran.map((l: { tool: string; label: string }) => `${l.tool}@${l.label}`)).toEqual(["get_count@A"]);
  await expect(card.locator(`li[data-tool="get_count"]`).last()).toContainText("(phone)");
});

test("ephemeral-ui catalog: three catalog entries render as cards (the kit's own export, PR #7 path)", async () => {
  test.skip(!EUI, "set RIPPLE_EUI to an ephemeral-ui checkout");
  const ids: string[] = [];
  for (const source of ["eui:inbox", "eui:thread", "eui:approve"]) {
    const shown = await control("/show", { source });
    expect(shown.ok, JSON.stringify(shown)).toBe(true);
    ids.push(shown.cardId);
  }
  for (const id of ids) {
    const onA = pageA.locator(`[data-card-id="${id}"]`);
    await onA.getByRole("button", { name: "Place" }).click();
    const onB = pageB.locator(`[data-card-id="${id}"]`);
    await expect(onB).toHaveAttribute("data-source", "ephemeral-ui");
    await expect(onB.locator(".ripple-app-runs-on")).toHaveText("runs on: Kevin's Studio");
    // the kit's card mounted inside the sandbox (eui:ready → onReady; the size reporter resized the body)
    await expect(onB).toHaveAttribute("data-view", "ready"); // eui:ready with cards ≥ 0, via parseEuiMessage
    await expect(view(pageB, id).locator("body")).toContainText(/\w{3,}/);
    await expect.poll(async () => (await onB.locator(".ripple-app-body").boundingBox())?.height ?? 0).toBeGreaterThan(100);
  }
});

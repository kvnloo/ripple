/**
 * Ripple's web app host (src/hosts/web.tsx at /app.html) end to end, headless, against the real
 * canvas server (plugin/canvas_server.py) with a scratch HERMES_HOME:
 *
 *   (b) a widget opens beside the page
 *   (c) split gives a second widget on the same doc; one edit shows in both
 *   (d) fullscreen hides the page's chrome and closing it (Esc in the canvas) brings it back
 *
 * The desktop half runs the same core (src/host/core.ts) behind Hermes Desktop's SDK; this is the
 * part of that path a browser can prove without the app.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, type Frame, type Page } from "@playwright/test";

const REPO = join(import.meta.dirname, "..", "..");
const PORT = 43481;
const BASE = `http://127.0.0.1:${PORT}`;

let proc: ChildProcess;
let token: string;
let doc: string;

test.beforeAll(async () => {
  const home = mkdtempSync(join(tmpdir(), "ripple-web-"));
  proc = spawn("python3", [join(REPO, "plugin", "canvas_server.py"), "--port", String(PORT), "--relay", "ws://127.0.0.1:7448"], {
    env: { ...process.env, HERMES_HOME: home }, stdio: ["ignore", "pipe", "pipe"],
  });
  let log = "";
  proc.stdout!.on("data", (d) => (log += d));
  proc.stderr!.on("data", (d) => (log += d));
  const launch = join(home, "ripple", "launch.json");
  await expect.poll(() => existsSync(launch) || proc.exitCode !== null, { timeout: 15_000 }).toBe(true);
  if (proc.exitCode !== null) throw new Error(`canvas_server exited ${proc.exitCode}:\n${log}`);
  token = JSON.parse(readFileSync(launch, "utf8")).token;
  doc = JSON.parse(readFileSync(join(home, "ripple", "session.json"), "utf8")).session_id;
});

test.afterAll(() => { proc?.kill(); });

const pane = (page: Page, id: string) => page.locator(`[data-pane="${id}"]`);
async function frameOf(page: Page, id: string): Promise<Frame> {
  const f = await pane(page, id).locator("iframe").elementHandle().then((h) => h!.contentFrame());
  await expect(f!.locator(".ripple")).toBeVisible({ timeout: 20_000 });
  return f!;
}

test("web host: widget, split in sync, fullscreen hides and restores chrome", async ({ page }, info) => {
  const shot = async (name: string) => info.attach(name, { body: await page.screenshot(), contentType: "image/png" });
  await page.goto(`${BASE}/app.html?test=1#t=${token}`);
  await expect(page.getByTestId("web-chrome-header")).toBeVisible();
  expect(page.url()).not.toContain(token);

  // (b) widget
  await page.getByRole("button", { name: "Open widget" }).click();
  const w1 = `ripple:${doc}:1`, w2 = `ripple:${doc}:2`;
  await expect(pane(page, w1)).toHaveAttribute("data-mode", "widget");
  const f1 = await frameOf(page, w1);
  await shot("b-widget");

  // (c) split: two widgets, one room
  await pane(page, w1).getByRole("button", { name: "Split" }).click();
  await expect(page.getByTestId("ripple-pane")).toHaveCount(2);
  const f2 = await frameOf(page, w2);
  await f1.evaluate(() => {
    const r = (window as unknown as { __room: { room: { create(a: unknown, i: unknown): unknown }; me: unknown } }).__room;
    r.room.create(r.me, { type: "sticky", x: 40, y: 40, data: { text: "edited in widget one" } });
  });
  await expect.poll(() => f2.evaluate(() => document.body.innerText), { timeout: 20_000 }).toContain("edited in widget one");
  await shot("c-split-synced");

  // (d) fullscreen: chrome folds; Esc in the canvas closes it; chrome and widgets come back
  await pane(page, w2).getByRole("button", { name: "Fullscreen" }).click();
  const full = `ripple:${doc}`;
  await expect(pane(page, full)).toHaveAttribute("data-mode", "canvas");
  await expect(page.getByTestId("web-chrome-header")).toHaveCount(0);
  await expect(page.getByTestId("web-chrome-rail")).toHaveCount(0);
  await expect(page.getByTestId("ripple-pane")).toHaveCount(1); // the widgets are put away
  const fc = await frameOf(page, full);
  await expect(fc.getByTestId("talk-bar")).toBeVisible({ timeout: 20_000 });
  await expect.poll(() => fc.evaluate(() => document.body.innerText), { timeout: 20_000 }).toContain("edited in widget one");
  await shot("d-fullscreen");
  await pane(page, full).locator("iframe").focus();
  await page.keyboard.press("Escape");
  await expect(pane(page, full)).toHaveCount(0);
  await expect(page.getByTestId("web-chrome-header")).toBeVisible();
  await expect(page.getByTestId("ripple-pane")).toHaveCount(2);
  await shot("d-restored");
});

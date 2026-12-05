/**
 * Ripple's Hermes plugin as a web app, end to end against its real server
 * (hermes-plugin/canvas_server.py) serving the built canvas, with a scratch HERMES_HOME.
 *
 * - The fullscreen canvas (`?mode=canvas&channel=web`) shows the talk bar; a typed turn lands on
 *   the canvas as the owner's card and reaches the server as a Hermes turn (turns.jsonl).
 * - The agent's answer, delivered the way Hermes delivers it (the plugin's post_llm_call hook, run
 *   in a separate Python process), lands on the canvas as a card from the owner's Hermes, and in a
 *   second pane (a split widget at dock size) through the shared room.
 * - A widget framed by a host page (as the Hermes desktop pane frames it) asks to close on Esc.
 * - `/api/*` refuses requests without the per-launch token.
 *
 * Signalling goes through sync's local relay (playwright.config.ts), passed with `--relay`.
 */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

const REPO = join(import.meta.dirname, "..", "..");
const PLUGIN = join(REPO, "hermes-plugin");
const PORT = 43480;
const BASE = `http://127.0.0.1:${PORT}`;

test.describe.configure({ mode: "serial" });

let proc: ChildProcess;
let home: string;
let launch: { token: string; canvas: string; dock: string };
const state = (f: string) => join(home, "ripple", f);
const url = (q: string) => `${BASE}/?${q}#t=${launch.token}`;

/** What Hermes does after the turn: run the plugin's post_llm_call hook (another process, same files). */
function hermesAnswers(userMessage: string, reply: string) {
  const code = `import importlib.util, sys
spec = importlib.util.spec_from_file_location("ripple_plugin", sys.argv[1], submodule_search_locations=[])
m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
m.on_post_llm_call(user_message=sys.argv[2], assistant_response=sys.argv[3])`;
  const r = spawnSync("python3", ["-c", code, join(PLUGIN, "__init__.py"), userMessage, reply], { env: { ...process.env, HERMES_HOME: home }, encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr);
}

test.beforeAll(async () => {
  home = mkdtempSync(join(tmpdir(), "ripple-hermes-"));
  proc = spawn("python3", [join(PLUGIN, "canvas_server.py"), "--port", String(PORT), "--relay", "ws://127.0.0.1:7448"], {
    env: { ...process.env, HERMES_HOME: home }, stdio: ["ignore", "pipe", "pipe"],
  });
  let log = "";
  proc.stdout!.on("data", (d) => (log += d));
  proc.stderr!.on("data", (d) => (log += d));
  await expect.poll(() => existsSync(state("launch.json")) || proc.exitCode !== null, { timeout: 15_000 }).toBe(true);
  if (proc.exitCode !== null) throw new Error(`canvas_server exited ${proc.exitCode}:\n${log}`);
  launch = JSON.parse(readFileSync(state("launch.json"), "utf8"));
  expect(log).toContain("dash://stage?url=");
});

test.afterAll(() => { proc?.kill(); });

test("api needs the per-launch token", async ({ request }) => {
  expect((await request.get(`${BASE}/api/room`)).status()).toBe(401);
  expect((await request.get(`${BASE}/api/room`, { headers: { authorization: "Bearer nope" } })).status()).toBe(401);
  const ok = await request.get(`${BASE}/api/room`, { headers: { authorization: `Bearer ${launch.token}` } });
  expect(ok.status()).toBe(200);
  expect((await request.post(`${BASE}/api/turn`, { headers: { authorization: `Bearer ${launch.token}` }, data: { text: "x" } })).status()).toBe(403);
});

test("talk on the canvas: the turn reaches Hermes and the answer lands on every pane", async ({ browser }) => {
  const ctx = await browser.newContext();
  const canvas = await ctx.newPage();
  await canvas.goto(url("mode=canvas&channel=web&test=1"));
  const bar = canvas.getByTestId("talk-bar");
  await expect(bar).toBeVisible({ timeout: 20_000 });
  expect(canvas.url()).not.toContain(launch.token); // the token leaves the address bar

  await bar.getByRole("textbox", { name: "talk to Hermes" }).fill("what is on my board?");
  await bar.getByRole("button", { name: "Send" }).click();
  await expect(canvas.locator(".react-flow__node", { hasText: "what is on my board?" })).toBeVisible();
  await expect.poll(() => existsSync(state("turns.jsonl")) && readFileSync(state("turns.jsonl"), "utf8")).toContain("what is on my board?");
  const turn = JSON.parse(readFileSync(state("turns.jsonl"), "utf8").trim().split("\n").at(-1)!);
  expect(turn.channel).toBe("web");

  // a split widget (dock size) on the same room, opened before the answer arrives
  const widget = await ctx.newPage();
  await widget.setViewportSize({ width: 420, height: 520 });
  await widget.goto(url("mode=dock&channel=hermes"));
  await expect(widget.locator(".ripple")).toBeVisible({ timeout: 20_000 });

  hermesAnswers("what is on my board?", "One card: your question. Nothing else yet.");
  const answer = canvas.locator(".react-flow__node", { hasText: "One card: your question." });
  await expect(answer).toBeVisible({ timeout: 10_000 });
  const card = await canvas.evaluate(() => {
    const { room } = (window as unknown as { __room: { room: { card(id: string): unknown } } }).__room;
    return room.card("te-hermes-0");
  });
  expect(card).toMatchObject({ state: "live", author: { kind: "agent" } });
  // the hook answers a canvas turn once; an unrelated chat turn is not put on the canvas
  hermesAnswers("what is on my board?", "a second answer");
  hermesAnswers("some other chat", "not for the canvas");
  await canvas.waitForTimeout(1500);
  await expect(canvas.locator(".react-flow__node", { hasText: "a second answer" })).toHaveCount(0);

  await expect.poll(() => widget.evaluate(() => document.body.innerText), { timeout: 15_000 }).toContain("One card: your question.");
  await ctx.close();
});

test("a framed widget asks its host pane to close on Esc", async ({ page }) => {
  await page.goto(`${BASE}/manifest.json`); // any page on another origin would do; this one is handy
  await page.setContent(`<iframe id="w" style="width:420px;height:520px;border:0" src="${url("mode=dock&channel=hermes")}"></iframe>`);
  await page.evaluate(() => {
    (window as unknown as { got: unknown[] }).got = [];
    addEventListener("message", (e) => (window as unknown as { got: unknown[] }).got.push(e.data));
  });
  const frame = page.frameLocator("#w");
  await expect(frame.locator(".ripple")).toBeVisible({ timeout: 20_000 });
  await page.locator("#w").focus(); // keys go to the focused frame, as in the desktop pane
  await page.keyboard.press("Escape");
  await expect.poll(() => page.evaluate(() => (window as unknown as { got: unknown[] }).got)).toContainEqual({ ripple: "close" });
});

// Two real machines in one Room: this machine ("Kevin") and a remote one ("the friend", over ssh), each running
// its own hermes-ripple service + canvas + app sandbox, joined P2P through a Nostr relay on the tailnet.
// The app owner's server-side call log is the evidence: a click on one machine runs only on the app's owner.
//
// Not a Playwright test (it needs a second host). Before running, on the friend's host:
//   peer_server.py <work>  (RIPPLE_CANVAS_DIR=canvas/dist, RIPPLE_MACHINE, RIPPLE_NO_APPS when OWNER=kevin)
//   chrome-headless-shell --remote-debugging-port=9333 --remote-debugging-address=127.0.0.1
// and tunnel both to here (ssh -L). Then:
//   RELAY=wss://studio.<tailnet>.ts.net:7449 OWNER=friend|kevin FRIEND_CONTROL=http://127.0.0.1:16647 \
//   FRIEND_CDP=http://127.0.0.1:19333 FRIEND_CANVAS=http://127.0.0.1:8798 PW_CHROMIUM=... RIPPLE_PYTHON=... \
//   node e2e/two-host.mjs
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { hostname, tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const env = (k, d) => process.env[k] ?? d ?? (() => { throw new Error(`set ${k}`); })();
const REPO = join(import.meta.dirname, "..", "..");
const RELAY = env("RELAY");
const OWNER = env("OWNER", "friend"); // whose machine has the app installed
const FRIEND_CONTROL = env("FRIEND_CONTROL");
const FRIEND_HOST = env("FRIEND_HOST", "mbp");
const KEVIN_MACHINE = env("KEVIN_MACHINE", "Kevin's Studio");
const FRIEND_MACHINE = env("FRIEND_MACHINE", "Bo's MBP");

const log = (who, what, extra) => console.log(`${new Date().toISOString()} [${who}] ${what}${extra === undefined ? "" : " " + JSON.stringify(extra)}`);
const fail = (why) => { log("run", `FAIL: ${why}`); process.exitCode = 1; throw new Error(why); };
const check = (ok, what, extra) => (ok ? log("check", `ok: ${what}`, extra) : fail(`${what} ${JSON.stringify(extra ?? "")}`));

async function kevinMachine() {
  const work = mkdtempSync(join(tmpdir(), "ripple-two-host-kevin-"));
  const proc = spawn(env("RIPPLE_PYTHON", "python3"), ["-B", join(REPO, "apps-host", "test", "e2e", "peer_server.py"), work], {
    stdio: ["pipe", "pipe", "inherit"],
    env: { ...process.env, HERMES_HOME: join(work, "hermes-home"), RIPPLE_CANVAS_DIR: join(REPO, "canvas", "dist"),
      RIPPLE_MACHINE: KEVIN_MACHINE, RIPPLE_OWNER: "Kevin", ...(OWNER === "kevin" ? {} : { RIPPLE_NO_APPS: "1" }) },
  });
  const ports = await new Promise((resolve, reject) => {
    let out = "";
    proc.stdout.on("data", (d) => { out += d; const l = out.split("\n").find((x) => x.startsWith("READY ")); if (l) resolve(JSON.parse(l.slice(6))); });
    proc.on("exit", (c) => reject(new Error(`peer_server exited ${c}`)));
  });
  return { proc, ports, work, control: controlAt(ports.control) };
}

function controlAt(base) {
  return async (path, body) => (await fetch(base + path, body === undefined ? {} : { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } })).json();
}

async function open(ctx, base, name, hash = "") {
  const page = await ctx.newPage();
  page.on("pageerror", (e) => log(name, "pageerror", String(e)));
  await page.goto(`${base}/?relay=${encodeURIComponent(RELAY)}&test=1&mode=canvas&name=${encodeURIComponent(name)}${hash}`);
  await page.waitForFunction(() => !!window.__room, null, { timeout: 30_000 });
  return page;
}

const until = async (what, fn, timeout = 30_000) => {
  const end = Date.now() + timeout;
  for (;;) {
    const v = await fn().catch(() => undefined);
    if (v) return v;
    if (Date.now() > end) fail(`timed out: ${what}`);
    await new Promise((r) => setTimeout(r, 200));
  }
};

const kevin = await kevinMachine();
const friend = { control: controlAt(FRIEND_CONTROL) };
log("run", "start", { owner: OWNER, kevinHost: hostname(), friendHost: FRIEND_HOST, relay: RELAY });

const studioBrowser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined });
const friendBrowser = await chromium.connectOverCDP(env("FRIEND_CDP"));
const pageK = await open(await studioBrowser.newContext(), kevin.ports.canvas, "Kevin");
const invite = await until("Kevin's room link", async () => { const h = new URL(pageK.url()).hash; return h.length > 20 && h; });
log("Kevin", `opened a room on ${hostname()} (secret not logged)`, { canvas: kevin.ports.canvas });
// INVITE_FILE: hand the room's secret (0600) to another surface, e.g. a ripple-review session's .room for Dash's dock
if (process.env.INVITE_FILE) writeFileSync(process.env.INVITE_FILE, invite.slice(1) + "\n", { mode: 0o600 });
const pageF = await open(await friendBrowser.newContext(), env("FRIEND_CANVAS"), "Bo", invite);
log("Bo", `joined from ${FRIEND_HOST} via the room link`, { canvas: env("FRIEND_CANVAS") });
const bridge = async (p) => p.evaluate(() => document.body.dataset.appBridge);
for (const [who, p] of [["Kevin", pageK], ["Bo", pageF]]) await until(`${who}'s page ↔ own Hermes`, async () => (await bridge(p)) === "granted");
const peers = await until("both peers connected", async () => {
  const [k, f] = await Promise.all([pageK, pageF].map((p) => p.evaluate(() => window.__session.peerId)));
  const seen = await pageK.evaluate(() => [...(window.__session.peers?.values?.() ?? [])].map((x) => x.peerId));
  return seen.includes(f) && { kevin: k, friend: f };
});
log("run", "both canvases are in one room over the relay; each owns its bridge", peers);

const [owner, other, ownerPage, otherPage, ownerName, otherName, ownerMachine] = OWNER === "friend"
  ? [friend, kevin, pageF, pageK, "Bo", "Kevin", FRIEND_MACHINE] : [kevin, friend, pageK, pageF, "Kevin", "Bo", KEVIN_MACHINE];

const shown = await owner.control("/show", { source: "mcp:counter/show_counter" });
check(shown.ok, `${ownerName}'s agent shows the counter app installed only on ${ownerMachine}`, { cardId: shown.cardId });
const card = shown.cardId;
const cardOn = (p) => p.locator(`.react-flow__node [data-card-id="${card}"]`);
const view = (p) => cardOn(p).locator("iframe.ripple-app-frame").contentFrame().locator("iframe").contentFrame();
await cardOn(ownerPage).getByRole("button", { name: "Place" }).click({ timeout: 30_000 });
for (const [who, p] of [[ownerName, ownerPage], [otherName, otherPage]]) {
  await cardOn(p).locator(".ripple-app-runs-on").filter({ hasText: `runs on: ${ownerMachine}` }).waitFor({ timeout: 30_000 });
  log(who, `sees the card: "${await cardOn(p).locator(".ripple-app-title").textContent()}" · "${await cardOn(p).locator(".ripple-app-runs-on").textContent()}"`);
}
await view(otherPage).locator("#status").filter({ hasText: "result" }).waitFor({ timeout: 30_000 });
check(true, `${otherName}'s View rendered from the room's blob in ${otherName}'s own sandbox`);

const ran = async (m) => ((await m.control("/log")) ?? []).map((l) => l.tool);
const before = (await ran(owner)).length;
await view(otherPage).locator("#refresh").click();
await view(otherPage).locator("#status").filter({ hasText: "ok get_count" }).waitFor({ timeout: 30_000 });
check(JSON.stringify((await ran(owner)).slice(before)) === '["get_count"]', `${otherName} clicked get_count (read-only): it ran on ${ownerMachine}`, (await owner.control("/log")).slice(before));
check((await ran(other)).length === 0, `${otherName}'s machine ran nothing (no app server there)`, await ran(other));

await owner.control("/answers", { increment: false });
const b2 = (await ran(owner)).length;
await view(otherPage).locator("#inc").click();
await view(otherPage).locator("#status").filter({ hasText: "declined" }).waitFor({ timeout: 30_000 });
const asked = (await owner.control("/asked")).filter((a) => a.action === "ripple_app_call").at(-1);
check(!(await ran(owner)).slice(b2).includes("increment"), `${ownerName} DECLINED ${otherName}'s increment: nothing ran`, { asked: asked?.description, answer: asked?.answer });

await owner.control("/answers", { reset: true });
await view(otherPage).locator("#reset").click();
await view(otherPage).locator("#status").filter({ hasText: "ok reset" }).waitFor({ timeout: 30_000 });
const resets = (await owner.control("/log")).filter((l) => l.tool === "reset");
check(resets.length === 1, `${ownerName} approved ${otherName}'s reset: it ran once, on ${ownerMachine}`, resets);
await view(ownerPage).locator("#count").filter({ hasText: "0" }).waitFor({ timeout: 30_000 });
check(true, `the result is card state on both machines (count 0 on ${ownerName}'s canvas too)`);

const b3 = (await ran(owner)).length;
await view(ownerPage).locator("#refresh").click();
await view(ownerPage).locator("#status").filter({ hasText: "ok get_count" }).waitFor({ timeout: 30_000 });
check(JSON.stringify((await ran(owner)).slice(b3)) === '["get_count"]', `${ownerName} clicks in their own card: runs on ${ownerMachine}`);
check((await ran(other)).length === 0, `${otherName}'s machine still ran nothing`);

log("evidence", `${ownerName}'s server-side counter log (${ownerMachine})`, await owner.control("/log"));
log("evidence", `${otherName}'s server-side counter log`, await other.control("/log"));
log("run", "PASS");
if (process.env.HOLD_MS) { log("run", `holding the room open ${process.env.HOLD_MS}ms`); await new Promise((r) => setTimeout(r, Number(process.env.HOLD_MS))); }
await studioBrowser.close();
await friendBrowser.close().catch(() => {});
kevin.proc.stdin.end();
kevin.proc.kill();

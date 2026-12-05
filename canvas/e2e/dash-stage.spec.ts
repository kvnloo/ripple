/**
 * Ripple in Dash's stage, end to end against the real server: `bin/ripple-review SESSION --host
 * <tailnet addr>` (server/serve.ts, ripple #8's token model) serving the built canvas. The URL
 * the phone opens is the one Dash builds: the server's DASH-DOCK.txt link, accepted by Dash's
 * own `isStageUrl` / `STAGE_RE` and decorated by Dash's own `forDash` (verbatim copies in
 * ./fixtures/dash-stage-link.ts, pinned to a kvnloo/dash commit).
 *
 * The phone context matches what Dash's ArtifactStage gives the page: an Android WebView user
 * agent, touch, and the stage's size, with no `window.ReactNativeWebView` (ArtifactStage sets no
 * onMessage). So events must reach the agent through the server, as in #8.
 *
 * The canvas needs a secure context (WebCrypto), so the server runs with TLS: a throwaway
 * self-signed certificate for the tailnet address stands in for `tailscale cert`, and the browser
 * contexts ignore its issuer. A second, plain-http server checks that #8's review link is
 * unchanged and that the canvas says it needs https instead of failing obscurely.
 *
 * Needs an address in 100.64.0.0/10 on this machine (serve.ts binds only loopback or the
 * tailnet): `tailscale up`, or on a box without tailscale `sudo ip addr add 100.100.7.7/32 dev lo`.
 * RIPPLE_STAGE_HOST picks one explicitly. Signalling goes through sync's local relay (started by
 * playwright.config.ts) and is passed to the server with `--relay`, so nothing leaves the box.
 */
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { networkInterfaces, tmpdir } from "node:os";
import { join } from "node:path";
import { expect, request, test, type APIRequestContext, type Browser, type Page } from "@playwright/test";
import { forDash, isStageUrl, parseStageDeepLink, STAGE_RE, stageLinks } from "./fixtures/dash-stage-link";
import { pinch } from "./helpers";

const REPO = join(import.meta.dirname, "..", "..");
const RELAY = "ws://127.0.0.1:7448";
const TAILNET = /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3}$/;
const HOST = process.env.RIPPLE_STAGE_HOST
  ?? Object.values(networkInterfaces()).flat().find((i) => i && i.family === "IPv4" && TAILNET.test(i.address))?.address;
/** The S25 stage: 412 css px wide, the screen minus Dash's compact header and safe areas. */
const STAGE = { width: 412, height: 800 };
const WEBVIEW_UA = "Mozilla/5.0 (Linux; Android 15; SM-S938U Build/AP3A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/151.0.0.0 Mobile Safari/537.36";

test.describe.configure({ mode: "serial" });
test.skip(!HOST, "no 100.64.0.0/10 address on this machine: `tailscale up`, or `sudo ip addr add 100.100.7.7/32 dev lo`, or set RIPPLE_STAGE_HOST");

type Links = { review: string; dock: string; canvas: string; deep: { review: string; dock: string; canvas: string } };
type Server = { proc: ChildProcess; session: string; token: string; log: () => string };
let srv: Server;
let plain: Server;
let session: string;
let token: string;
let base: string;
let links: Links;
let api: APIRequestContext;

/** bin/ripple-review on a scratch session; resolves once it has written its links. */
async function startServer(port: number, extra: string[], ready: string): Promise<Server> {
  const session = mkdtempSync(join(tmpdir(), "ripple-dash-stage-"));
  writeFileSync(join(session, "manifest.json"), JSON.stringify({ session_id: `dash-stage-${Date.now()}`, title: "Dash stage e2e", built: new Date().toISOString(), cards: [] }));
  // RIPPLE_CANVAS_BUILD=0: playwright.config.ts's web server already built canvas/dist, and the other
  // specs are reading it; ripple-review serves that build.
  const proc = spawn(join(REPO, "bin/ripple-review"), [session, "--host", HOST!, "--port", String(port), "--no-whisper", ...extra], {
    cwd: REPO, env: { ...process.env, RIPPLE_CANVAS_BUILD: "0" }, stdio: ["ignore", "pipe", "pipe"],
  });
  let log = "";
  proc.stdout!.on("data", (d) => (log += d));
  proc.stderr!.on("data", (d) => (log += d));
  await expect.poll(() => existsSync(join(session, ready)) || proc.exitCode !== null, { timeout: 30_000 }).toBe(true);
  if (proc.exitCode !== null) throw new Error(`ripple-review exited ${proc.exitCode}:\n${log}`);
  return { proc, session, token: readFileSync(join(session, ".token"), "utf8").trim(), log: () => log };
}

const twoLines = (f: string) => readFileSync(join(session, f), "utf8").trim().split("\n") as [string, string];
const bearer = () => ({ authorization: `Bearer ${token}` });
type Req = { method?: string; headers?: Record<string, string>; data?: unknown };
const status = (url: string, r: Req = {}) => api.fetch(url.startsWith("http") ? url : base + url, { ...r, maxRedirects: 0 }).then((x) => x.status(), () => 0);
const getJson = async (path: string) => (await api.get(base + path, { headers: bearer() })).json();
const events = async () => (await getJson("/api/events")) as any[];

test.beforeAll(async () => {
  const certDir = mkdtempSync(join(tmpdir(), "ripple-dash-cert-"));
  // named_curve: macOS's LibreSSL otherwise writes explicit curve parameters, which Bun's BoringSSL rejects
  execFileSync("openssl", ["req", "-x509", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:prime256v1", "-pkeyopt", "ec_param_enc:named_curve", "-nodes", "-days", "1",
    "-subj", "/CN=ripple-e2e", "-addext", `subjectAltName=IP:${HOST}`, "-keyout", join(certDir, "key.pem"), "-out", join(certDir, "cert.pem")], { stdio: "ignore" });
  srv = await startServer(43470, ["--relay", RELAY, "--tls-cert", join(certDir, "cert.pem"), "--tls-key", join(certDir, "key.pem")], "DASH-CANVAS.txt");
  plain = await startServer(43490, [], "DASH-LINK.txt");
  ({ session, token } = srv);
  const [review, dReview] = twoLines("DASH-LINK.txt"), [dock, dDock] = twoLines("DASH-DOCK.txt"), [canvas, dCanvas] = twoLines("DASH-CANVAS.txt");
  links = { review, dock, canvas, deep: { review: dReview, dock: dDock, canvas: dCanvas } };
  base = new URL(dock).origin;
  api = await request.newContext({ ignoreHTTPSErrors: true });
});

test.afterAll(async () => {
  srv?.proc.kill("SIGTERM");
  plain?.proc.kill("SIGTERM");
  await api?.dispose();
});

test("stage links: Dash's STAGE_RE / isStageUrl accept the dock and canvas links, forDash keeps them valid; one token gate", async () => {
  const hide = (s: string) => s.replaceAll(token, "<token>");
  expect(base).toMatch(/^https:\/\/100\.\d+\.\d+\.\d+:\d+$/);
  expect(hide(links.dock)).toBe(`${base}/?mode=dock#t=<token>`);
  expect(hide(links.canvas)).toBe(`${base}/?mode=canvas#t=<token>`);
  expect(hide(links.review)).toBe(`${base}/#t=<token>`); // #8's review link, unchanged
  for (const [k, l] of Object.entries({ review: links.review, dock: links.dock, canvas: links.canvas })) {
    // a chat reply carrying the link: Dash's matcher finds exactly it ("Open in stage" pill)
    const reply = `Ripple ${k} is ready: ${l} (tap to open)`;
    expect([...reply.matchAll(STAGE_RE)].map((m) => m[0]), k).toEqual([l]);
    expect(stageLinks(reply), k).toEqual([l]);
    expect(isStageUrl(l), k).toBe(true);
    expect(parseStageDeepLink(links.deep[k as keyof Links["deep"]]), k).toBe(l);
    // ArtifactStageScreen: isStageUrl(url), then <ArtifactStage url={forDash(url)} />
    const staged = forDash(l);
    expect(hide(staged)).toBe(k === "review" ? `${base}/?channel=dash#t=<token>` : `${base}/?mode=${k}&channel=dash#t=<token>`);
  }
  expect(existsSync(join(session, ".room"))).toBe(false); // no page has opened the canvas yet

  // shells are public (canvas page + its assets, as the review shell); every data route needs the token
  const shell = await api.get(`${base}/?mode=dock`);
  expect(shell.status()).toBe(200);
  const html = await shell.text();
  expect(html).toContain('<meta name="ripple-review" content="1" />');
  const asset = /src="(\/assets\/[^"]+\.js)"/.exec(html)![1];
  expect(await status(asset)).toBe(200);
  expect(await status("/")).toBe(200);
  const post = (data: unknown, headers: Record<string, string> = {}): Req => ({ method: "POST", headers: { "content-type": "application/json", "x-ripple": "1", ...headers }, data });
  const noToken = {
    "GET /api/room": await status("/api/room"),
    "POST /api/room": await status("/api/room", post({ secret: "A".repeat(43) })),
    "GET /api/events": await status("/api/events"),
    "POST /api/events": await status("/api/events", post([])),
    "GET /manifest.json": await status("/manifest.json"),
    "GET /api/cards": await status("/api/cards"),
  };
  expect(noToken).toEqual(Object.fromEntries(Object.keys(noToken).map((k) => [k, 401])));
  expect(await status("/api/room", { headers: { authorization: `Bearer ${"0".repeat(32)}` } })).toBe(401);
  expect(await status("/api/room", { headers: bearer() })).toBe(200);
  // a card frame's per-doc HMAC token opens only that card: not the room, not the events
  expect(await status("/api/cards", post({ doc: "hello.html", html: "<!doctype html><title>Hello</title><p>hi</p>" }, bearer()))).toBe(200);
  const cards = await getJson("/api/cards");
  const ct = cards.find((c: any) => c.doc === "hello.html").t as string;
  expect(ct).toMatch(/^[a-f0-9]{32}$/);
  expect(ct).not.toBe(token);
  expect(await status(`/cards/hello.html?t=${ct}`)).toBe(200);
  expect({ room: await status(`/api/room?t=${ct}`), events: await status(`/api/events?t=${ct}`) }).toEqual({ room: 401, events: 401 });
  // tailnet mode binds only the tailnet address
  const port = new URL(base).port;
  expect(await status(`http://127.0.0.1:${port}/api/room`)).toBe(0);
  expect(await status(`https://127.0.0.1:${port}/api/room`)).toBe(0);
});

async function phone(browser: Browser) {
  const ctx = await browser.newContext({ viewport: STAGE, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true, userAgent: WEBVIEW_UA, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.error("[dash] pageerror", e));
  return { ctx, page };
}

async function declare(page: Page, text: string) {
  await page.getByTestId("ripple-declare").fill(text);
  await page.getByTestId("ripple-declare").press("Enter");
}

test("Dash opens the dock stage link: docked and fitted to the stage, same room as the desktop canvas, events stored from a dash- device", async ({ browser }, info) => {
  // the owner's desktop opens the canvas link first: it creates the session's room and hosts it
  const desk = await browser.newContext({ ignoreHTTPSErrors: true });
  const d = await desk.newPage();
  d.on("pageerror", (e) => console.error("[desk] pageerror", e));
  const deskUrl = new URL(links.canvas);
  deskUrl.searchParams.set("test", "1");
  await d.goto(deskUrl.toString());
  await expect(d.getByTestId("ripple")).toHaveAttribute("data-mode", "canvas", { timeout: 30_000 });
  expect(d.url()).not.toContain(token); // token left the address bar (web/auth.ts, as #8)
  await expect.poll(async () => (await getJson("/api/room")).secret).toMatch(/^[A-Za-z0-9_-]{43}$/);
  const room = (await getJson("/api/room")).secret as string;
  expect(d.url()).not.toContain(room); // the room secret never goes in a URL
  expect(await d.evaluate(() => (window as any).__ripple.transport.isHost)).toBe(true);
  const cardId = await d.evaluate(() => { const r = (window as any).__room; return r.room.create(r.me, { type: "sticky", x: 40, y: 40, data: { text: "from the desktop canvas" } }).id; });

  // Dash: exactly what ArtifactStageScreen renders for the dock link
  expect(isStageUrl(links.dock)).toBe(true);
  const stageUrl = forDash(links.dock);
  const { ctx, page } = await phone(browser);
  const failed: string[] = [];
  page.on("response", (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url().replaceAll(token, "<token>")}`); });
  await page.goto(stageUrl);
  await expect(page.getByTestId("ripple-dock")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("ripple")).toHaveAttribute("data-mode", "dock");
  expect(page.url()).toBe(`${base}/?mode=dock&channel=dash`);
  expect(await page.evaluate(() => typeof (window as any).ReactNativeWebView)).toBe("undefined");

  // fitted to the stage viewport: the dock fills the WebView (Dash does not resize it), nothing scrolls, no page zoom
  const fit = await page.evaluate(() => {
    const r = document.querySelector(".ripple-dock")!.getBoundingClientRect();
    return { w: innerWidth, h: innerHeight, top: r.top, bottom: r.bottom, left: r.left, right: r.right,
      scroll: document.scrollingElement!.scrollHeight, viewport: document.querySelector('meta[name="viewport"]')!.getAttribute("content") };
  });
  expect(fit.w).toBe(STAGE.width);
  expect(fit.h).toBe(STAGE.height);
  expect(fit.top).toBeLessThanOrEqual(8);
  expect(fit.bottom).toBeGreaterThanOrEqual(STAGE.height - 8);
  expect(fit.left).toBeLessThanOrEqual(8);
  expect(fit.right).toBeGreaterThanOrEqual(STAGE.width - 8);
  expect(fit.scroll).toBeLessThanOrEqual(STAGE.height);
  expect(fit.viewport).toContain("user-scalable=no");

  // same room: the desktop's card is in the dock, and the dock can write once it has synced with the host
  await expect(page.locator(`[data-testid="dock-card"][data-card-id="${cardId}"]`)).toContainText("from the desktop canvas", { timeout: 20_000 });
  await expect(page.getByTestId("dock-readonly")).toHaveCount(0, { timeout: 20_000 });

  // declare from the dock: Finish Line (chips), done-when, then a decision
  await declare(page, "Which onboarding flow do we ship?");
  await expect(page.getByTestId("dock-finish-line")).toContainText("Which onboarding flow do we ship?");
  await page.getByTestId("chip-dw").tap();
  await declare(page, "2 of 3 testers finish without help");
  await expect(d.getByLabel("finish line question")).toHaveValue("Which onboarding flow do we ship?", { timeout: 5000 });
  await expect(d.getByLabel("done when")).toHaveValue("2 of 3 testers finish without help", { timeout: 5000 });
  await declare(page, "Ship flow B");
  await page.screenshot({ path: info.outputPath("dash-dock.png") });
  await expect(d.locator('.card[data-card-type="decision"]')).toContainText("Ship flow B", { timeout: 5000 });

  // the agent's side: ripple.review/v1 envelopes in the server's store, from a dash- device (as #8)
  await expect.poll(async () => (await events()).length, { timeout: 10_000 }).toBe(3);
  const evs = await events();
  const manifestSession = JSON.parse(readFileSync(join(session, "manifest.json"), "utf8")).session_id;
  expect(evs.map((e) => [e.event_type, e.action, e.origin, e.capture_id, e.payload.text, e.generation, e.sequence])).toEqual([
    ["utterance", "declare", "user", "finish-line", "Which onboarding flow do we ship?", 1, 1],
    ["utterance", "declare", "user", "finish-line", "Which onboarding flow do we ship? done when 2 of 3 testers finish without help", 1, 2],
    ["utterance", "declare", "user", expect.any(String), "Ship flow B", 1, 3],
  ]);
  const device = evs[0].source_device as string;
  expect(device).toMatch(/^dash-[a-z0-9]{1,6}$/);
  expect(new Set(evs.map((e) => e.source_device))).toEqual(new Set([device]));
  expect(new Set(evs.map((e) => e.session_id))).toEqual(new Set([manifestSession]));
  const jsonl = readFileSync(join(session, "data", "events.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
  expect(jsonl.map((e) => e.payload.text)).toEqual(["Which onboarding flow do we ship?", "Which onboarding flow do we ship? done when 2 of 3 testers finish without help", "Ship flow B"]);

  // a reload in the stage keeps the token (sessionStorage) and the room (/api/room); the next event is generation 2
  await page.reload();
  await expect(page.getByTestId("dock-finish-line")).toContainText("Which onboarding flow do we ship?", { timeout: 20_000 });
  await expect(page.getByTestId("dock-readonly")).toHaveCount(0, { timeout: 20_000 });
  await declare(page, "Write the release note");
  await expect(d.locator('.card[data-card-type="decision"]', { hasText: "Write the release note" })).toBeVisible({ timeout: 5000 });
  await expect.poll(async () => (await events()).length, { timeout: 10_000 }).toBe(4);
  const last = (await events()).at(-1);
  expect([last.source_device, last.generation, last.sequence]).toEqual([device, 2, 1]);

  // pinch out on the dock: the canvas, filling the same stage
  const cdp = await ctx.newCDPSession(page);
  const b = (await page.getByTestId("ripple-dock").boundingBox())!;
  await pinch(cdp, b.x + b.width / 2, b.y + b.height / 2, 260, 80);
  await expect(page.getByTestId("ripple")).toHaveAttribute("data-mode", "canvas");
  await expect(page.locator(`.react-flow__node[data-id="${cardId}"]`)).toBeVisible();
  const st = (await page.getByTestId("ripple-stage").boundingBox())!;
  expect([st.x, st.y, Math.round(st.width), Math.round(st.height)]).toEqual([0, 0, STAGE.width, STAGE.height]);
  expect(await page.getByTestId("ripple-stage").evaluate((el) => getComputedStyle(el).clipPath)).toBe("none");
  await page.screenshot({ path: info.outputPath("dash-canvas.png") });

  // every request the stage made was authorised (bearer header from web/auth.ts), and the room did not change
  expect(failed).toEqual([]);
  expect(readFileSync(join(session, ".room"), "utf8").trim()).toBe(room);
  await ctx.close();
  await desk.close();
});

test("plain http on the tailnet: #8's review link unchanged, no canvas links, and the canvas says it needs https", async ({ browser }) => {
  const s = plain.session;
  const [review, deep] = readFileSync(join(s, "DASH-LINK.txt"), "utf8").trim().split("\n");
  const origin = new URL(review).origin;
  expect(review.replaceAll(plain.token, "<token>")).toBe(`${origin}/#t=<token>`);
  expect(origin).toMatch(/^http:\/\/100\./);
  expect(stageLinks(review)).toEqual([review]);
  expect(parseStageDeepLink(deep)).toBe(review);
  expect([existsSync(join(s, "DASH-DOCK.txt")), existsSync(join(s, "DASH-CANVAS.txt"))]).toEqual([false, false]);
  expect(plain.log()).toContain("the canvas needs https on the tailnet");
  expect(await status(`${origin}/`)).toBe(200);
  expect(await status(`${origin}/manifest.json`)).toBe(401);
  // someone opens the canvas over plain http anyway (Dash would accept the URL): an honest message, no crash
  const { ctx, page } = await phone(browser);
  await page.goto(forDash(`${origin}/?mode=dock#t=${plain.token}`));
  await expect(page.getByRole("alert")).toContainText("the canvas needs https here", { timeout: 15_000 });
  expect(page.url()).not.toContain(plain.token);
  await ctx.close();
});

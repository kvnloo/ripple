// Cross-browser desk pan/zoom cadence (rAF interval) with game source + speed overridden. EMULATION on the Studio.
//   node perf/xbrowser.mjs --engine webkit|firefox|chromium --dpr 2 --game r1|r2|prod --speed 5 [--vp 1440x900] [--reps 2]
// r1/r2 = round-1/round-2 game builds served locally (ports 43401/43402); prod = the deployed vercel page.
import { chromium, firefox, webkit } from "@playwright/test";
import { parseArgs } from "node:util";
const { values: a } = parseArgs({ options: {
  engine: { type: "string", default: "webkit" }, dpr: { type: "string", default: "2" }, game: { type: "string", default: "prod" },
  speed: { type: "string", default: "5" }, vp: { type: "string", default: "1440x900" }, reps: { type: "string", default: "2" },
  url: { type: "string", default: "http://127.0.0.1:43391" }, board: { type: "string", default: "dirt-to-ai-protos" },
  label: { type: "string", default: "x" },
} });
const [W, H] = a.vp.split("x").map(Number);
const T = { chromium, firefox, webkit }[a.engine];
const q = (xs, p) => { const s = [...xs].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const r2 = (n) => Math.round(n * 100) / 100;
const pct = (d) => ({ n: d.length, p50: r2(q(d, .5)), p95: r2(q(d, .95)), p99: r2(q(d, .99)), fps: r2(1000 / (d.reduce((s, x) => s + x, 0) / d.length)) });
const LOCAL = { r1: "http://127.0.0.1:43401", r2: "http://127.0.0.1:43402", r2h: "http://127.0.0.1:43403" }[a.game];

for (let rep = 0; rep < Number(a.reps); rep++) {
  const browser = await T.launch({ headless: false, ...(a.engine === "chromium" ? { channel: "chromium" } : {}) });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: Number(a.dpr) });
  // proxied through node: the browser still sees the https vercel origin, so the games run exactly as embedded
  await ctx.route(/dirt-to-ai-game\.vercel\.app/, async (route) => {
    const u = new URL(route.request().url());
    if (u.pathname.endsWith(".html")) u.searchParams.set("speed", a.speed);
    if (LOCAL) { const l = new URL(LOCAL); u.protocol = l.protocol; u.host = l.host; }
    return route.fulfill({ response: await route.fetch({ url: u.toString() }) });
  });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    window.__raf = () => new Promise((res) => {
      const d = []; let last = 0;
      const f = (t) => { if (last) d.push(t - last); last = t; if (window.__stop) { window.__stop = false; res(d); } else requestAnimationFrame(f); };
      requestAnimationFrame(f);
    });
  });
  await page.goto(`${a.url}/?mode=desk&board=${a.board}&test=1`, { waitUntil: "domcontentloaded" });
  await page.getByTestId("desk").waitFor();
  await page.evaluate(() => window.__desk.dispatch({ t: "view", to: "workspace" }));
  await page.waitForTimeout(6000);
  const cx = W / 2, cy = H / 2, out = { label: a.label, engine: a.engine, dpr: a.dpr, game: a.game, speed: a.speed, vp: a.vp };
  await page.evaluate(() => { window.__stop = false; window.__p = window.__raf(); });
  await page.mouse.move(cx, cy - 100); await page.mouse.down();
  const t0 = Date.now(); let i = 0;
  while (Date.now() - t0 < 4000) { i++; await page.mouse.move(cx + 140 * Math.sin(i / 30), cy - 100 + 90 * Math.sin(i / 17)); await page.waitForTimeout(8); }
  await page.mouse.up();
  await page.evaluate(() => { window.__stop = true; });
  out.pan = pct(await page.evaluate(() => window.__p));
  await page.evaluate(() => { window.__stop = false; window.__p = window.__raf(); });
  await page.keyboard.down("Control"); const t1 = Date.now(); i = 0;
  while (Date.now() - t1 < 4000) { i++; await page.mouse.move(cx, cy); await page.mouse.wheel(0, Math.sin(i / 20) * 40); await page.waitForTimeout(8); }
  await page.keyboard.up("Control");
  await page.evaluate(() => { window.__stop = true; });
  out.zoom = pct(await page.evaluate(() => window.__p));
  out.frames = page.frames().length - 1;
  console.log(JSON.stringify(out));
  await browser.close();
}

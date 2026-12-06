// Cross-engine desk bench (chromium | webkit | firefox): same pan+zoom journey as desk-bench.mjs, rAF cadence only
// (WebKit/Firefox have no CDP; frame time = rAF interval, plus a dropped-frame ratio against the measured vsync).
//   node perf/engine-bench.mjs --engine webkit --board protos-r2-s5 --dpr 2 --vp 1440x900 --reps 3 --label wk
import { chromium, webkit, firefox } from "@playwright/test";
import { parseArgs } from "node:util";

const { values: a } = parseArgs({ options: {
  url: { type: "string", default: "http://localhost:43391" },
  engine: { type: "string", default: "webkit" },
  board: { type: "string", default: "dirt-to-ai-protos" },
  vp: { type: "string", default: "1440x900" },
  dpr: { type: "string", default: "2" },
  reps: { type: "string", default: "3" },
  label: { type: "string", default: "run" },
  settle: { type: "string", default: "6000" },
  fit: { type: "string", default: "workspace" },
  mobile: { type: "boolean", default: false },
  query: { type: "string", default: "" },
} });
const [W, H] = a.vp.split("x").map(Number);
const q = (xs, p) => { const s = [...xs].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null; };
const r2 = (n) => (n == null ? null : Math.round(n * 100) / 100);
const pct = (xs, vsync) => ({ n: xs.length, p50: r2(q(xs, 0.5)), p95: r2(q(xs, 0.95)), p99: r2(q(xs, 0.99)), max: r2(Math.max(...xs, 0)), over1p5: r2(xs.filter((x) => x > vsync * 1.5).length / xs.length), fps: r2(1000 / (xs.reduce((s, x) => s + x, 0) / xs.length)) });
const eng = { chromium, webkit, firefox }[a.engine];

async function once() {
  const browser = await eng.launch({ headless: false, ...(a.engine === "chromium" ? { channel: "chromium" } : {}) });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: Number(a.dpr), isMobile: a.mobile && a.engine !== "firefox", hasTouch: a.mobile && a.engine !== "firefox" });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    window.__raf = () => new Promise((res) => {
      const d = []; let last = 0;
      const f = (t) => { if (last) d.push(t - last); last = t; if (window.__stop) { window.__stop = false; res(d); } else requestAnimationFrame(f); };
      requestAnimationFrame(f);
    });
  });
  await page.goto(`${a.url}/?mode=desk&board=${a.board}&test=1${a.query}`, { waitUntil: "domcontentloaded" });
  await page.getByTestId("desk").waitFor();
  await page.evaluate((fit) => window.__desk.dispatch({ t: "view", to: fit }), a.fit);
  await page.waitForTimeout(Number(a.settle));
  // idle vsync reference
  await page.evaluate(() => { window.__stop = false; window.__p = window.__raf(); });
  await page.waitForTimeout(1500);
  await page.evaluate(() => { window.__stop = true; });
  const idle = await page.evaluate(() => window.__p);
  const vsync = q(idle, 0.5) || 16.7;
  const cx = W / 2, cy = H / 2, res = {};
  await page.evaluate(() => { window.__stop = false; window.__p = window.__raf(); });
  await page.mouse.move(cx, cy - 100); await page.mouse.down();
  let t0 = Date.now(), i = 0;
  while (Date.now() - t0 < 4000) { i++; await page.mouse.move(cx + 140 * Math.sin(i / 30), cy - 100 + 90 * Math.sin(i / 17)); await page.waitForTimeout(8); }
  await page.mouse.up();
  await page.evaluate(() => { window.__stop = true; });
  res.pan = await page.evaluate(() => window.__p);
  await page.evaluate(() => { window.__stop = false; window.__p = window.__raf(); });
  await page.keyboard.down("Control");
  t0 = Date.now(); i = 0;
  while (Date.now() - t0 < 4000) { i++; await page.mouse.move(cx, cy); await page.mouse.wheel(0, Math.sin(i / 20) * 40); await page.waitForTimeout(8); }
  await page.keyboard.up("Control");
  await page.evaluate(() => { window.__stop = true; });
  res.zoom = await page.evaluate(() => window.__p);
  const info = await page.evaluate(() => ({ iframes: document.querySelectorAll("iframe").length, dpr: devicePixelRatio, ua: navigator.userAgent.slice(-40) }));
  await browser.close();
  return { label: a.label, engine: a.engine, board: a.board, vp: a.vp, dpr: a.dpr, vsync: r2(vsync), idle: pct(idle, vsync), pan: pct(res.pan, vsync), zoom: pct(res.zoom, vsync), ...info };
}
const reps = [];
for (let r = 0; r < Number(a.reps); r++) { try { const o = await once(); reps.push(o); console.log(JSON.stringify(o)); } catch (e) { console.log(JSON.stringify({ label: a.label, error: String(e).slice(0, 300) })); } }
if (reps.length) {
  const med = (f) => r2(q(reps.map(f), 0.5));
  console.log(JSON.stringify({ summary: a.label, engine: a.engine, board: a.board, vp: a.vp, dpr: a.dpr, reps: reps.length, vsync: med((o) => o.vsync), panP50: med((o) => o.pan.p50), panP95: med((o) => o.pan.p95), panP99: med((o) => o.pan.p99), panFps: med((o) => o.pan.fps), panDrop: med((o) => o.pan.over1p5), zoomP50: med((o) => o.zoom.p50), zoomP95: med((o) => o.zoom.p95), zoomP99: med((o) => o.zoom.p99), zoomFps: med((o) => o.zoom.fps), zoomDrop: med((o) => o.zoom.over1p5) }));
}

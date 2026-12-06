// Desk frame-budget harness. One scripted journey per (board, viewport, mode); numbers go to stdout as JSON lines.
//   node perf/desk-bench.mjs --url http://127.0.0.1:43391 --board dirt-to-ai-protos --vp 1440x900 --reps 3 [--uncapped] [--label base]
// Metrics (all measured in the page or from a Chrome trace of the same journey):
//   rafMs      rAF interval p50/p95/p99 during pan and during zoom (cadence; vsync-capped unless --uncapped)
//   workMs     main-thread busy ms per presented frame (trace: sum of CrRendererMain task time / rAF count) p50/p95
//   longTasks  count + total ms of >50 ms tasks (all frames, via PerformanceObserver in the top page)
//   cdp        LayoutCount/RecalcStyleCount deltas, JSHeapUsedSize, Nodes, Documents, Frames
//   layers     compositing layer count (LayerTree domain)
//   threads    trace busy ms per thread class over the journey (renderer main, compositor, GPU, raster)
import { chromium } from "@playwright/test";
import { parseArgs } from "node:util";

const { values: a } = parseArgs({ options: {
  url: { type: "string", default: "http://127.0.0.1:43391" },
  board: { type: "string", default: "dirt-to-ai-protos" },
  vp: { type: "string", default: "1440x900" },
  reps: { type: "string", default: "3" },
  uncapped: { type: "boolean", default: false },
  label: { type: "string", default: "run" },
  settle: { type: "string", default: "6000" },
  fit: { type: "string", default: "workspace" },
  mobile: { type: "boolean", default: false },
  trace: { type: "boolean", default: true },
  cpu: { type: "string", default: "1" },
  game: { type: "string", default: "" }, // r1 | r2 | r2h: local round-1/round-2/round-2+rate-hint game builds instead of vercel prod
} });
const [W, H] = a.vp.split("x").map(Number);
const q = (xs, p) => { const s = [...xs].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : null; };
const round = (n) => (n == null ? null : Math.round(n * 100) / 100);
const pct = (xs) => ({ n: xs.length, p50: round(q(xs, 0.5)), p95: round(q(xs, 0.95)), p99: round(q(xs, 0.99)), max: round(Math.max(...xs, 0)) });

async function once() {
  const args = ["--autoplay-policy=no-user-gesture-required", "--enable-gpu-rasterization", "--ignore-gpu-blocklist"];
  if (a.uncapped) args.push("--disable-gpu-vsync", "--disable-frame-rate-limit");
  const browser = await chromium.launch({ channel: "chromium", headless: false, args });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: a.mobile ? 3 : 2, isMobile: a.mobile, hasTouch: a.mobile });
  const LOCAL = { r1: 43401, r2: 43402, r2h: 43403 }[a.game];
  if (LOCAL) await ctx.route(/dirt-to-ai-game\.vercel\.app/, async (route) => { // serve a local game build under the vercel origin
    const u = new URL(route.request().url()); u.protocol = "http:"; u.host = `127.0.0.1:${LOCAL}`;
    return route.fulfill({ response: await route.fetch({ url: u.toString() }) });
  });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    window.__lt = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push(e.duration); }).observe({ type: "longtask", buffered: true });
    window.__rec = null;
    window.__raf = (label) => new Promise((res) => {
      const d = []; let last = 0; const t0 = performance.now();
      const f = (t) => { if (last) d.push(t - last); last = t; if (window.__stop) { window.__stop = false; res(d); } else requestAnimationFrame(f); };
      requestAnimationFrame(f);
    });
  });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Performance.enable");
  if (Number(a.cpu) > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: Number(a.cpu) });
  await page.goto(`${a.url}/?mode=desk&board=${a.board}&test=1`, { waitUntil: "domcontentloaded" });
  await page.getByTestId("desk").waitFor();
  // fit to workspace so every window is on screen and on the move
  await page.evaluate((fit) => window.__desk.dispatch({ t: "view", to: fit }), a.fit);
  await page.waitForTimeout(Number(a.settle)); // games load and run
  const m = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((x) => [x.name, x.value]));

  const idleM0 = await m();
  await page.waitForTimeout(2000);
  const idleM1 = await m();
  const idle = { taskMsPerSec: round(((idleM1.TaskDuration - idleM0.TaskDuration) / 2) * 1000) };

  await cdp.send("LayerTree.enable");
  let layers = 0;
  cdp.on("LayerTree.layerTreeDidChange", (e) => { if (e.layers) layers = e.layers.length; });

  if (a.trace && !a.uncapped) await ctx.browser().startTracing(page, { categories: ["toplevel"] });
  const m0 = await m();
  const res = {};
  const cx = W / 2, cy = H / 2;
  // PAN: drag in a figure-eight at ~60 Hz for 4 s
  await page.evaluate(() => { window.__stop = false; window.__p = window.__raf(); });
  await page.mouse.move(cx, cy - 100); await page.mouse.down();
  const t0 = Date.now(); let i = 0;
  while (Date.now() - t0 < 4000) { i++; await page.mouse.move(cx + 140 * Math.sin(i / 30), cy - 100 + 90 * Math.sin(i / 17)); await page.waitForTimeout(8); }
  await page.mouse.up();
  await page.evaluate(() => { window.__stop = true; });
  res.pan = await page.evaluate(() => window.__p);
  // ZOOM: ctrl+wheel in/out about the centre for 4 s
  await page.evaluate(() => { window.__stop = false; window.__p = window.__raf(); });
  await page.keyboard.down("Control");
  const t1 = Date.now(); i = 0;
  while (Date.now() - t1 < 4000) { i++; await page.mouse.move(cx, cy); await page.mouse.wheel(0, Math.sin(i / 20) * 40); await page.waitForTimeout(8); }
  await page.keyboard.up("Control");
  await page.evaluate(() => { window.__stop = true; });
  res.zoom = await page.evaluate(() => window.__p);
  const m1 = await m();
  let threads = null;
  if (a.trace && !a.uncapped) {
    const buf = await ctx.browser().stopTracing();
    threads = summarize(JSON.parse(buf.toString()));
  }
  const lt = await page.evaluate(() => window.__lt);
  const out = {
    label: a.label, board: a.board, vp: a.vp, uncapped: a.uncapped, idle,
    panRaf: pct(res.pan), zoomRaf: pct(res.zoom),
    panFps: round(1000 / (res.pan.reduce((s, x) => s + x, 0) / res.pan.length)),
    zoomFps: round(1000 / (res.zoom.reduce((s, x) => s + x, 0) / res.zoom.length)),
    longTasks: { n: lt.length, totalMs: round(lt.reduce((s, x) => s + x, 0)) },
    cdp: { layoutCount: m1.LayoutCount - m0.LayoutCount, recalcStyle: m1.RecalcStyleCount - m0.RecalcStyleCount, taskMs: round((m1.TaskDuration - m0.TaskDuration) * 1000), scriptMs: round((m1.ScriptDuration - m0.ScriptDuration) * 1000), heapMB: round(m1.JSHeapUsedSize / 1e6), nodes: m1.Nodes, frames: m1.Frames, docs: m1.Documents },
    layers, threads,
    iframes: await page.evaluate(() => document.querySelectorAll("iframe").length),
  };
  await browser.close();
  return out;
}

/** Busy ms per thread class, from complete ("X") events with nesting collapsed by taking only top-level toplevel tasks. */
function summarize(trace) {
  const ev = trace.traceEvents ?? trace;
  const names = new Map();
  for (const e of ev) if (e.ph === "M" && e.name === "thread_name") names.set(`${e.pid}:${e.tid}`, e.args.name);
  const procs = new Map();
  for (const e of ev) if (e.ph === "M" && e.name === "process_name") procs.set(e.pid, e.args.name);
  const busy = {};
  const per = new Map();
  for (const e of ev) {
    if (e.ph !== "X" || !e.dur) continue;
    if (!/toplevel|disabled-by-default-devtools.timeline|cc|viz|gpu/.test(e.cat)) continue;
    if (e.name !== "ThreadControllerImpl::RunTask" && e.name !== "ThreadControllerImpl::DoWork" && e.name !== "TaskAnnotator::RunTask" && e.name !== "RunTask") continue;
    const k = `${e.pid}:${e.tid}`;
    const arr = per.get(k) ?? []; arr.push([e.ts, e.ts + e.dur]); per.set(k, arr);
  }
  for (const [k, arr] of per) {
    arr.sort((x, y) => x[0] - y[0]);
    let tot = 0, end = -1;
    for (const [s, e] of arr) { if (s >= end) { tot += e - s; end = e; } else if (e > end) { tot += e - end; end = e; } }
    const th = names.get(k) ?? "?", pr = procs.get(Number(k.split(":")[0])) ?? "?";
    const cls = /CrRendererMain/.test(th) ? `rendererMain(${pr.includes("Renderer") ? "r" : pr})` : /Compositor$|VizCompositor/.test(th) ? "compositor" : /CrGpuMain/.test(th) ? "gpuMain" : /Raster|CompositorTile/.test(th) ? "raster" : /CrBrowserMain/.test(th) ? "browserMain" : null;
    if (cls) busy[cls] = (busy[cls] ?? 0) + tot / 1000;
  }
  for (const k of Object.keys(busy)) busy[k] = round(busy[k]);
  // frames drawn by the compositor
  const draws = ev.filter((e) => e.name === "DrawFrame" || e.name === "Display::DrawAndSwap").length;
  return { busyMs: busy, draws };
}

const reps = [];
for (let r = 0; r < Number(a.reps); r++) { const o = await once(); reps.push(o); console.log(JSON.stringify(o)); }
const med = (f) => round(q(reps.map(f), 0.5));
console.log(JSON.stringify({ summary: a.label, board: a.board, vp: a.vp, uncapped: a.uncapped, reps: reps.length, panP95: med((o) => o.panRaf.p95), panP50: med((o) => o.panRaf.p50), panP99: med((o) => o.panRaf.p99), zoomP95: med((o) => o.zoomRaf.p95), zoomP50: med((o) => o.zoomRaf.p50), zoomP99: med((o) => o.zoomRaf.p99), panFps: med((o) => o.panFps), zoomFps: med((o) => o.zoomFps), longTaskMs: med((o) => o.longTasks.totalMs), idleTaskMsPerSec: med((o) => o.idle.taskMsPerSec), layers: med((o) => o.layers) }));

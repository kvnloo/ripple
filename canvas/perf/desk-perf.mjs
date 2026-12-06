// 60 fps harness: node perf/desk-perf.mjs "<desk url with ?board=perf&test=1>" [1=headed GPU | 0=headless]. TOK=<review token> clears the saved board first.
// Needs a served board "perf" (src/desk/seeds.ts): five 1 GP pyramids plus an 8K video under /tiles/perf/8k.mp4. Headless has no GPU: read the headed run.
import { chromium } from "playwright-core";
const [url, headed = "0"] = process.argv.slice(2);
const b = await chromium.launch({ headless: headed !== "1", executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", args: ["--autoplay-policy=no-user-gesture-required", "--enable-gpu-rasterization"] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const log = [];
p.on("pageerror", (e) => log.push(`pageerror: ${e.message}`));
await p.goto(url);
await p.evaluate(async (t) => { await fetch("/api/boards/perf", { method: "DELETE", headers: { Authorization: "Bearer " + t, "x-ripple": "1" } }); }, process.env.TOK);
await p.goto(url);
await p.waitForSelector("[data-testid=desk]");
await p.waitForFunction(() => window.__desk.cache.size > 20, null, { timeout: 60000 });
await p.waitForTimeout(4000); // let the first screen settle
const video = () => p.evaluate(() => { const v = document.querySelector("video"); return { paused: v.paused, t: v.currentTime, w: v.videoWidth, h: v.videoHeight, ready: v.readyState, dropped: v.getVideoPlaybackQuality?.().droppedVideoFrames, total: v.getVideoPlaybackQuality?.().totalVideoFrames, err: v.error?.message }; });
if (process.env.NOVIDEO) await p.evaluate(() => { const v = document.querySelector("video"); v.dataset.want = "0"; v.pause(); });
console.log("video at start", JSON.stringify(await video()));
await p.evaluate(() => {
  window.__ft = [];
  let last = performance.now();
  const tick = (n) => { window.__ft.push(n - last); last = n; requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
});
const stats = async (name) => {
  const ft = await p.evaluate(() => { const a = window.__ft; window.__ft = []; return a; });
  ft.sort((x, y) => x - y);
  const q = (f) => ft[Math.min(ft.length - 1, Math.floor(f * ft.length))];
  const mean = ft.reduce((a, c) => a + c, 0) / ft.length;
  console.log(JSON.stringify({ phase: name, frames: ft.length, fps: +(1000 / mean).toFixed(1), p50: +q(0.5).toFixed(1), p95: +q(0.95).toFixed(1), p99: +q(0.99).toFixed(1), worst: +ft[ft.length - 1].toFixed(1), over20ms: ft.filter((x) => x > 20).length }));
};
// phase 1: drag-pan across the whole workspace
await p.mouse.move(700, 450);
await p.mouse.down();
for (let i = 0; i < 120; i++) { await p.mouse.move(700 + Math.sin(i / 8) * 250, 450 + Math.cos(i / 8) * 150); await p.waitForTimeout(16); }
await p.mouse.up();
await stats("pan 2s");
// phase 2: wheel zoom in on a pyramid (to ~10x), then out
for (let i = 0; i < 90; i++) { await p.mouse.wheel(0, -60); await p.waitForTimeout(16); }
await stats("zoom in");
await p.waitForTimeout(1500);
await stats("settle");
for (let i = 0; i < 90; i++) { await p.mouse.wheel(0, 60); await p.waitForTimeout(16); }
await stats("zoom out");
// phase 3: overview and back, with the tween
await p.keyboard.press("Alt+KeyO");
await p.waitForTimeout(600);
await stats("overview tween");
console.log("video after zooms", JSON.stringify(await video()));
// the on-screen-only rule: pan far away, nothing should play
await p.evaluate(() => window.__desk.dispatch({ t: "camera", cam: { x: 50000, y: 50000, zoom: 1 } }));
await p.waitForTimeout(800);
console.log("video far away", JSON.stringify(await video()));
console.log("cache", await p.evaluate(() => ({ tiles: window.__desk.cache.size, mb: Math.round(window.__desk.cache.resident / 1048576), stats: window.__desk.cache.stats })));
console.log(log.join("\n"));
await b.close();

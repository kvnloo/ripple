// One game page, no desk: rAF cadence after 5 s. node perf/solo.mjs webkit|chromium <url> [dpr]
import { webkit, chromium } from "@playwright/test";
const [eng, url, dpr = "2"] = process.argv.slice(2);
const b = await ({ webkit, chromium }[eng]).launch({ headless: false, ...(eng === "chromium" ? { channel: "chromium" } : {}) });
const p = await (await b.newContext({ viewport: { width: 480, height: 800 }, deviceScaleFactor: Number(dpr) })).newPage();
await p.goto(url); await p.waitForTimeout(5000);
const d = await p.evaluate(() => new Promise((r) => { const a = []; let l = 0; const f = (t) => { if (l) a.push(t - l); l = t; if (a.length > 120) r(a); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
d.sort((x, y) => x - y);
console.log(JSON.stringify({ eng, dpr, game: new URL(url).searchParams.get("p"), p50: +d[60].toFixed(1), p95: +d[114].toFixed(1) }));
await b.close();

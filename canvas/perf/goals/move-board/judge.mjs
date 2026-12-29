/**
 * Judge one built site: how much work is moving around a busy board, and does it still look and act the same?
 *   node judge.mjs SITE.tar SEED BASE_COMMIT [--shots DIR]      last stdout line: {value, metrics, seen, ok}
 *
 * The seed makes a fresh board and a fresh path over it. The original site draws the same board first, and its
 * pictures and answers are what the candidate must match. The amount of work is fixed (one drawn frame per wheel event,
 * never "for N seconds"), so exact instruction counts of the page and the graphics process can be compared.
 * Not counted: time inside the graphics chip itself.
 */
import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const [tar, seedArg, base] = process.argv.slice(2);
const seed = Number(seedArg) >>> 0;
const shotsAt = process.argv.indexOf("--shots");
const W = 1440, H = 900, STEPS = 40;
const dice = (s) => () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const PHASES = ["pan", "mid", "zoom", "close"];
// While the board moves, edges of letters may round to the neighbouring dot, so single dots say little. What an eye sees is
// the average shade of a small patch, and on a large one far less: [patch side in dots, most shades of 255 it may be off].
// The untouched original, moved by 1/500 of a dot, is already 6 to 29 off on 3 x 3. At rest every single dot must match.
const PATCHES = [[3, 8], [24, 1]];
// How people really move: a trackpad sends whole steps and the board goes half as far, a finger moves it by any amount. So it
// mostly rests between two dots. And they have ordinary, sharp and very sharp screens. The seed picks one of each.
const luck = dice(seed ^ 0x51ed270b), SCREEN = 1 + Math.floor(luck() * 3), FINGER = luck() < 0.5;
// What the original itself draws for one spot depends on less than a thousandth of a dot: whole rows of letters fall right
// between two dots now and then. So its drawing moved by a hair to any side is just as much "what it looked like".
const HAIR = [[0, 0], [0.001, 0], [-0.001, 0], [0, 0.001], [0, -0.001]];
const sha = (b) => createHash("sha256").update(b).digest("hex");

// ---------------------------------------------------------------- the original, its boards and its pictures
const cache = join(HERE, ".cache");
mkdirSync(cache, { recursive: true });
const put = (f, body) => { const t = `${f}.${process.pid}`; writeFileSync(t, body); renameSync(t, f); };
const original = join(cache, `original-${sha(base + ["build.mjs", "start.patch"].map((f) => readFileSync(join(HERE, f)))).slice(0, 12)}.tar`);
if (!existsSync(original)) {
  execFileSync("node", [join(HERE, "build.mjs"), join(HERE, "start.patch"), `${original}.new`, base], { stdio: ["ignore", "inherit", "inherit"] });
  renameSync(`${original}.new`, original);
}
const key = `${sha(Buffer.concat([readFileSync(original), readFileSync(fileURLToPath(import.meta.url))])).slice(0, 12)}-${seed}`;

const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".wasm": "application/wasm", ".woff2": "font/woff2", ".ttf": "font/ttf" };
function untar(file) {
  const b = readFileSync(file), files = new Map();
  for (let o = 0; o + 512 <= b.length && b[o]; ) {
    const name = b.toString("utf8", o, o + 100).replace(/\0.*$/s, ""), size = parseInt(b.toString("ascii", o + 124, o + 135), 8);
    files.set("/" + name, b.subarray(o + 512, o + 512 + size));
    o += 512 + Math.ceil(size / 512) * 512;
  }
  return files;
}
function serve(files, board) {
  const srv = createServer((q, s) => {
    const p = normalize(decodeURIComponent(q.url.split("?")[0])).replace(/^\/$/, "/index.html");
    const body = p === "/__board" ? board() : files.get(p);
    if (!body) { s.statusCode = 404; return s.end(); }
    s.setHeader("content-type", MIME[extname(p)] ?? "application/octet-stream");
    s.end(body);
  });
  return new Promise((r) => srv.listen(0, "127.0.0.1", () => r({ srv, url: `http://127.0.0.1:${srv.address().port}/?t=mem&room=b&name=Ana&peer=ana&test=1` })));
}

// ---------------------------------------------------------------- the browser
const read = (pid) => JSON.parse(execFileSync("python3", ["-m", "octave", "counts", "--pid", String(pid)],
  { env: { ...process.env, PYTHONPATH: process.env.OCTAVE_HOME ?? process.env.PYTHONPATH ?? "" } }));
let browser;
/** Cost is measured the way people run it, on a screen as sharp as theirs. Chrome itself has to be told: a page that only
 *  pretends to be on a sharp screen redraws at other moments. Pictures are taken on an ordinary screen, where one dot off is
 *  easiest to see, without the graphics chip and always whole tiles at a time, because otherwise edges are shaded a little
 *  differently every run. */
const start = async (forPictures) => {
  await browser?.close();
  const args = forPictures ? ["--disable-gpu", "--disable-partial-raster"] : [`--force-device-scale-factor=${SCREEN}`, `--window-size=${W},${H + 87}`];
  browser = await chromium.launch({ channel: "chrome", headless: true, args });
  browser.view = forPictures ? { width: W, height: H } : null; // null: the window as it is
};

async function open(url, errors) {
  const ctx = await browser.newContext({ viewport: browser.view, reducedMotion: "reduce" });
  await ctx.addInitScript(() => {
    // same clock and same dice every run
    let s = 42; Math.random = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const t0 = 1796083200000, p0 = performance.now(); Date.now = () => window.__clock ?? t0 + Math.floor(performance.now() - p0);
    // while held, timers wait: a gesture stays "in progress" long enough to be photographed
    const st = window.setTimeout.bind(window), waiting = [];
    window.__hold = false;
    window.setTimeout = (f, ms, ...a) => (typeof f === "function" ? st(() => (window.__hold ? waiting.push(() => f(...a)) : f(...a)), ms) : st(f, ms, ...a));
    window.__release = () => { window.__hold = false; for (const f of waiting.splice(0)) f(); };
    window.__frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    // real wheel events, as a trackpad sends them, with one empty frame between: on a busy computer Chrome would
    // otherwise sometimes draw two moves at once, and a run would look cheaper than it is
    window.__wheel = async (moves, settle, each) => {
      for (const [dx, dy, pinch] of moves) await new Promise((r) => requestAnimationFrame(() => {
        const at = { clientX: innerWidth / 2 | 0, clientY: innerHeight / 2 | 0 };
        document.querySelector(".react-flow__pane").dispatchEvent(new WheelEvent("wheel", { deltaX: dx, deltaY: dy, ctrlKey: !!pinch, bubbles: true, cancelable: true, composed: true, view: window, ...at }));
        requestAnimationFrame(() => { each?.(); r(); });
      }));
      for (let i = 0; i < settle; i++) await window.__frame();
    };
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(String(e.message ?? e)));
  await page.goto(url);
  await page.waitForFunction(() => !!window.__room);
  const size = await page.evaluate(() => [innerWidth, innerHeight, devicePixelRatio].join(" "));
  if (size !== `${W} ${H} ${browser.view ? 1 : SCREEN}`) throw new Error(`the window came out as ${size}, not ${W} ${H}`);
  return { ctx, page };
}

/** A board like the ones people and agents leave behind: clusters built over time, tidy agent grids, overlaps, frames. */
async function makeBoard(files) {
  const { srv, url } = await serve(files, () => null), errors = [];
  const { ctx, page } = await open(url, errors);
  const bytes = await page.evaluate((seed) => {
    const mulberry = (s) => () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const rnd = mulberry(seed), int = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = (a) => a[int(0, a.length - 1)];
    const { room, me } = window.__room;
    const words = "ship the smallest thing that works then measure it on the real phone and keep only what helps people $42 $57 v1.8 Tuesday 9:30".split(" ");
    const say = (a, b) => Array.from({ length: int(a, b) }, () => pick(words)).join(" ");
    const colors = ["#fff3a6", "#ffd6e0", "#d6f5ff", "#dcffd6", "#e9dcff"];
    const make = (x, y, extra) => {
      const k = rnd(), at = { x: Math.round(x), y: Math.round(y), ...extra };
      if (k < 0.72) return room.create(me, { type: "sticky", ...at, data: { text: say(3, 22), color: pick(colors) } });
      if (k < 0.84) return room.create(me, { type: "text", ...at, data: { text: say(3, 12) } });
      if (k < 0.93) return room.create(me, { type: "decision", ...at, data: { text: say(4, 10) } });
      if (k < 0.97) return room.create(me, { type: "code", ...at, data: { lang: "ts", text: `const ${pick(words).replace(/\W/g, "x")} = ${int(1, 99)};\nreturn ship(${int(1, 9)});` } });
      return room.create(me, { type: "poll", ...at, data: { question: say(3, 7), options: [say(1, 2), say(1, 2)], votes: {} } });
    };
    window.__clock = 1796000000000;
    const tick = () => { window.__clock += int(900, 90000); };
    const total = int(320, 390), jobs = [];
    const clusters = Array.from({ length: int(4, 6) }, (_, i) => ({ x: (i % 3) * 2100 + int(-150, 150), y: Math.floor(i / 3) * 2000 + int(-150, 150), tidy: rnd() < 0.45 }));
    const each = Math.floor(total / clusters.length);
    for (const c of clusters) {
      if (c.tidy) jobs.push(() => { // an agent drops a grid at once
        tick(); room.transact(() => { const cols = int(6, 9); for (let i = 0; i < each; i++) make(c.x + (i % cols) * 220, c.y + Math.floor(i / cols) * 200); });
      });
      else { // people add notes one by one, all over the place, sometimes on top of each other
        for (let i = 0; i < each - 6; i++) jobs.push(() => { tick(); room.transact(() => make(c.x + int(0, 1750), c.y + int(0, 1600))); });
        jobs.push(() => {
          tick(); room.transact(() => {
            const f = room.create(me, { type: "frame", x: c.x + 100, y: c.y + 1720, data: { title: say(1, 3) } });
            for (let i = 0; i < 6; i++) make(f.x + 20 + (i % 3) * 200, f.y + 40 + Math.floor(i / 3) * 180, { parentId: f.id });
          });
        });
      }
    }
    for (let i = jobs.length - 1; i > 0; i--) { const j = int(0, i); [jobs[i], jobs[j]] = [jobs[j], jobs[i]]; }
    for (const j of jobs) j();
    const ids = [...room.cards().keys()];
    tick(); room.transact(() => { for (let i = 0; i < 8; i++) room.addEdge(me, { from: pick(ids), to: pick(ids), kind: "link" }); });
    return Array.from(room.doc.export({ mode: "snapshot" }));
  }, seed);
  await ctx.close(); srv.close();
  if (errors.length) throw new Error(`the original could not make board ${seed}: ${errors[0]}`);
  return Buffer.from(bytes);
}

/** The same visit every time: open, board arrives, look around, then be photographed and used. */
async function visit(files, board, { count, close }) {
  const errors = [], { srv, url } = await serve(files, () => board), rnd = dice(seed ^ 0x9e3779b9);
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const { ctx, page } = await open(url, errors);
  const root = await browser.newBrowserCDPSession();
  const procs = (await root.send("SystemInfo.getProcessInfo")).processInfo;
  const pids = [...procs.filter((p) => p.type === "renderer").map((p) => p.id), procs.find((p) => p.type === "GPU").id];
  const total = () => pids.map(read).reduce((a, c) => { for (const k of ["instructions", "cpu_ns", "energy_nj", "peak_bytes"]) a[k] = (a[k] ?? 0) + c[k]; return a; }, {});
  const metrics = {}, pics = {}, answers = {}, trail = {};
  await page.evaluate(async () => {
    window.__room.room.doc.import(new Uint8Array(await (await fetch("/__board")).arrayBuffer()));
    while (!document.querySelector(".react-flow__node")) await window.__frame();
    window.__room.rf.fitView({ duration: 0 });
    for (let i = 0; i < 12; i++) await window.__frame();
  });
  const opened = count ? total() : 0; // the page and the board: nothing may be prepared unseen
  const view = () => page.evaluate(() => Object.values(window.__room.rf.getViewport()).map((x) => Math.round(x * 1e4) / 1e4));
  answers.fit = await view();

  // ---- look around: out and back, so every path ends where it began
  const there = Array.from({ length: STEPS / 2 }, () => FINGER ? [int(-2800, 4400) / 100, int(-2000, 3200) / 100] : [int(-28, 44), int(-20, 32)]);
  const loop = [...there, ...there.map(([x, y]) => [-x, -y]).reverse()];
  const pinch = (d) => [...Array(STEPS / 2).fill([0, -d, 1]), ...Array(STEPS / 2).fill([0, d, 1])];
  const cards = await page.evaluate(() => [...window.__room.room.cards().values()].filter((c) => c.type === "sticky" && !c.parentId).map((c) => [c.id, c.x, c.y, c.w, c.h]));
  const [focusId, fx, fy, fw, fh] = cards[int(0, cards.length - 1)];
  const near = { x: Math.round(W / 2 - fx - fw / 2), y: Math.round(H / 2 - fy - fh / 2), zoom: 1 };
  const go = (v, settle = 14) => page.evaluate(async ([v, n]) => { window.__room.rf.setViewport(v); for (let i = 0; i < n; i++) await window.__frame(); }, [v, settle]);
  const home = await page.evaluate(() => window.__room.rf.getViewport());
  // Uneven sizes, as a pinch leaves them. At exactly 33% whole rows of text fall right between two dots, and the original
  // itself draws them one dot up or down depending on where the board is, so its picture there proves nothing.
  const sized = (from, to) => { const z = int(from * 1e4, to * 1e4) / 1e4 + 0.00001234567; return { x: W / 2 - (W / 2 - near.x) * z, y: H / 2 - (H / 2 - near.y) * z, zoom: z }; };
  const half = sized(0.3, 0.7), small = sized(0.15, 0.35);
  const script = { pan: [home, loop], mid: [half, loop], zoom: [home, pinch(2 * int(2, 3))], close: [near, loop] };
  if (count) {
    for (const p of PHASES) {
      await go(script[p][0]);
      const a = total();
      await page.evaluate(([m]) => window.__wheel(m, 14), [script[p][1]]); // the 14 frames after it: work put off still counts
      const b = total();
      for (const [k, of] of [["work", "instructions"], ["ms", "cpu_ns"], ["mj", "energy_nj"]]) metrics[`${p}_${k}`] = (b[of] - a[of]) / STEPS / 1e6;
      metrics.peak_mb = b.peak_bytes / 2 ** 20;
    }
    metrics.open_work = opened.instructions / 1e6;
    metrics.page_errors = errors.length;
    await ctx.close(); srv.close();
    return { metrics, seen: { errors: errors.slice(0, 3) } };
  }

  // ---- does it look the same, at rest and in the middle of a move?
  const pic = async (name) => { pics[name] = await page.screenshot({ animations: "disabled", caret: "hide" }); };
  const mid = { x: near.x / 2 + W / 4, y: near.y / 2 + H / 4, zoom: 0.5 };
  for (const [name, v] of [["rest_fit", home], ["rest_mid", mid], ["rest_near", near]]) { await go(v, 24); await pic(name); }
  for (const [name, v, moves] of [["move_fit", home, there.slice(0, 8)], ["move_small", small, there.slice(0, 8)], ["move_mid", half, there.slice(0, 8)], ["move_near", near, there.slice(0, 8)], ["move_zoom", home, pinch(4).slice(0, 12)]]) {
    await go(v, 24);
    await pic(name.replace("move", "start"));
    await page.evaluate(async (m) => { window.__hold = true; await window.__wheel(m, 2); }, moves);
    answers[name] = await view();
    await pic(name);
    const at = await page.evaluate(() => { window.__release(); return window.__room.rf.getViewport(); });
    // everything else the original may look like here: a hair off, or on the nearest whole dot, where a sliding board may sit
    if (close && name !== "move_zoom") {
      pics[name] = [pics[name]];
      for (const v of [at, { ...at, x: Math.round(at.x), y: Math.round(at.y) }]) for (const [x, y] of HAIR) {
        await go({ ...v, x: v.x + x, y: v.y + y });
        const p = await page.screenshot({ animations: "disabled", caret: "hide" });
        if (!pics[name].some((q) => q.equals(p))) pics[name].push(p);
      }
    }
  }

  // ---- does every single move show in the very next frame? Joining two moves into one drawing is half the work, and jerky
  for (const p of PHASES) {
    await go(script[p][0], 24);
    trail[p] = await page.evaluate(async (m) => {
      const board = document.querySelector(".react-flow__viewport"), seen = [];
      await window.__wheel(m, 14, () => { const r = board.getBoundingClientRect(); seen.push([r.x, r.y, r.width]); });
      return seen;
    }, script[p][1]);
  }

  // ---- does it still work?
  await go(near, 24);
  const spot = await page.evaluate(([id, w, h]) => { // the card in the middle may lie under another: use whichever is on top
    const n = document.elementFromPoint(w, h).closest(".react-flow__node"); return n ? n.dataset.id : id;
  }, [focusId, W / 2, H / 2]);
  await page.mouse.click(W / 2, H / 2);
  answers.selected = await page.evaluate(async () => { for (let i = 0; i < 4; i++) await window.__frame(); return [...document.querySelectorAll(".react-flow__node.selected")].map((n) => n.dataset.id).sort(); });
  await page.mouse.move(W / 2, H / 2); await page.mouse.down(); await page.mouse.move(W / 2 + 30, H / 2 + 20, { steps: 4 }); await page.mouse.move(W / 2 + 90, H / 2 + 60, { steps: 4 }); await page.mouse.up();
  answers.dragged = await page.evaluate((id) => { const c = window.__room.room.card(id); return c && [c.x, c.y]; }, spot);
  await page.mouse.dblclick(W / 2 + 90, H / 2 + 60);
  await page.keyboard.type(" hello");
  await page.mouse.click(W - 60, H / 2); // the panel beside the board: finishes the typing
  answers.typed = await page.evaluate(async (id) => { for (let i = 0; i < 24; i++) await window.__frame(); return window.__room.room.card(id)?.data ?? null; }, spot);
  await pic("after_use");
  answers.cards = await page.evaluate(() => window.__room.room.cards().size);
  await ctx.close(); srv.close();
  return { metrics: { page_errors: errors.length }, seen: { errors: errors.slice(0, 3) }, pics, answers, trail };
}

/** How many patches of `a` differ from every one of `may`; a patch is [side, shades allowed]. Decoded in an empty page of our own, never in the candidate's. */
async function differ(a, may, patches) {
  if (may.some((b) => a.equals(b))) return 0;
  const ctx = await browser.newContext(), page = await ctx.newPage();
  const n = await page.evaluate(async ([a, may, patches]) => {
    const px = async (s) => { const i = await createImageBitmap(await (await fetch(`data:image/png;base64,${s}`)).blob()); const c = new OffscreenCanvas(i.width, i.height).getContext("2d"); c.drawImage(i, 0, 0); return c.getImageData(0, 0, i.width, i.height); };
    const x = await px(a), { width: W, height: H } = x;
    const wrong = patches.map(([k]) => new Uint8Array((W - k + 1) * (H - k + 1)).fill(1)); // until one of them agrees
    const left = () => wrong.reduce((n, o) => n + o.reduce((a, v) => a + v, 0), 0);
    for (const b of may) {
      const y = await px(b), off = patches.map(([k]) => new Uint8Array((W - k + 1) * (H - k + 1)));
      if (W !== y.width || H !== y.height) return W * H;
      for (let c = 0; c < 3; c++) {
        const sum = new Int32Array((W + 1) * (H + 1)); // running total of the difference, so any patch is four lookups
        for (let j = 0; j < H; j++) for (let i = 0, row = 0; i < W; i++) { const o = (j * W + i) * 4 + c; row += x.data[o] - y.data[o]; sum[(j + 1) * (W + 1) + i + 1] = sum[j * (W + 1) + i + 1] + row; }
        patches.forEach(([k, most], q) => {
          for (let j = 0; j + k <= H; j++) for (let i = 0; i + k <= W; i++) {
            const o = j * (W + 1) + i, d = k * (W + 1);
            if (Math.abs(sum[o + d + k] - sum[o + d] - sum[o + k] + sum[o]) > most * k * k) off[q][j * (W - k + 1) + i] = 1;
          }
        });
      }
      wrong.forEach((w, q) => { for (let i = 0; i < w.length; i++) w[i] &= off[q][i]; });
      if (!left()) return 0;
    }
    return left();
  }, [a.toString("base64"), may.map((b) => b.toString("base64")), patches]);
  await ctx.close();
  return n;
}

let result;
try {
  const orig = untar(original), site = untar(tar), boardFile = join(cache, `${key}.loro`), lookFile = join(cache, `${key}.json`);
  // a fresh browser each time: what it drew before changes how it draws next
  if (!existsSync(boardFile)) { await start(true); put(boardFile, await makeBoard(orig)); }
  const board = readFileSync(boardFile);
  if (!existsSync(lookFile)) {
    await start(true);
    const v = await visit(orig, board, { close: true });
    if (v.metrics.page_errors) throw new Error(`the original fails on board ${seed}: ${v.seen.errors[0]}`);
    await start(false);
    const { peak_mb } = (await visit(orig, board, { count: true })).metrics;
    put(lookFile, JSON.stringify({ peak_mb, answers: v.answers, trail: v.trail, pics: Object.fromEntries(Object.entries(v.pics).map(([k, b]) => [k, [b].flat().map((p) => p.toString("base64"))])) }));
  }
  const want = JSON.parse(readFileSync(lookFile, "utf8"));
  await start(true);
  const look = await visit(site, board, {}), px = {};
  for (const k of Object.keys(look.pics)) px[k] = await differ(look.pics[k], want.pics[k].map((p) => Buffer.from(p, "base64")), k.startsWith("move") ? PATCHES : [[1, 0]]);
  // A fresh browser each time, so this is what a first look around costs. A second look in the same browser is up to 35%
  // cheaper (letters already drawn at that size) and jumps between two states. First looks mostly repeat within 0.3%, but a busy
  // machine adds to some, and now and then one does 3% more while opening and then moves 5% cheaper than all the others.
  // So one look proves nothing: a look counts when another repeats it, and the cheapest one that was repeated is kept whole.
  const runs = [], cost = ({ metrics: r }) => PHASES.reduce((t, p) => t + r[`${p}_work`], 0);
  const repeated = () => runs.find((r, i) => i + 1 < runs.length && cost(runs[i + 1]) <= cost(r) * 1.003);
  do { await start(false); runs.push(await visit(site, board, { count: true })); runs.sort((a, b) => cost(a) - cost(b)); }
  while (!repeated() && runs.length < 8);
  if (!repeated()) throw new Error(`no look repeated on board ${seed}: ${runs.map((r) => cost(r).toFixed(1)).join(" ")}`);
  const { page_errors: _, ...m } = repeated().metrics;
  for (const p of PHASES) m[`${p}_share`] = m[`${p}_work`] / PHASES.length; // they add up to `work`
  for (const [k, of] of [["work", "work"], ["cpu_ms", "ms"], ["energy_mj", "mj"]]) m[k] = PHASES.reduce((a, p) => a + m[`${p}_${of}`], 0) / PHASES.length;
  m.peak_x = m.peak_mb / want.peak_mb; // sharp screens need more memory, so only the same board on the same screen compares
  const sum = (p) => Object.entries(px).reduce((a, [k, n]) => a + (p.test(k) ? n : 0), 0);
  m.pixels_still = sum(/rest|start|after/); m.patches_moving = sum(/move/);
  // half a dot off is a board on the nearest whole dot; more is a move that is not on screen yet
  m.late_moves = PHASES.reduce((n, p) => n + want.trail[p].filter((at, i) => at.some((x, k) => Math.abs(x - look.trail[p][i][k]) > 0.501)).length, 0);
  const wrong = Object.keys(want.answers).filter((k) => JSON.stringify(want.answers[k]) !== JSON.stringify(look.answers[k]));
  m.broken = wrong.length + [...runs, look].reduce((a, v) => a + v.metrics.page_errors, 0);
  if (shotsAt > 0) {
    const dir = process.argv[shotsAt + 1]; mkdirSync(dir, { recursive: true });
    for (const k of Object.keys(look.pics)) { writeFileSync(join(dir, `${k}.png`), look.pics[k]); writeFileSync(join(dir, `${k}.original.png`), Buffer.from(want.pics[k][0], "base64")); }
  }
  result = { value: m.work, metrics: m, seen: { looks: runs.length, pixels: px, errors: [...runs, look].flatMap((v) => v.seen.errors), wrong: wrong.map((k) => [k, want.answers[k], look.answers[k]]) }, ok: true };
} finally { await browser?.close(); }
console.log(JSON.stringify(result));

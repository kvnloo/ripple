// Phone ink-stability proof: the image must not move under the pen while the footer chips update.
//
//   NODE_PATH=<node_modules with playwright> node tests/browser/phone_stroke.mjs --session SRC --shots DIR [--host 100.x.y.z] [--port N]
//
// Starts the real server on a scratch copy of SRC (manifest.json + media/, never the owner's data/), opens the
// surface the way Dash's stage does (`?channel=dash`, S25 Ultra viewport 412x915 @2x, mobile UA), and draws with
// S Pen-type input through CDP (Input.dispatchMouseEvent pointerType "pen", as hermes-aodl tests/draw_phone.mjs).
// The pen follows FIXED screen positions computed once from the image box before the first stroke, like a hand
// that does not re-aim mid-stroke. While the stroke is in flight the chips under the canvas change (the hover
// chip updates from the page's own pointer handler; long "talking about" / transcript / pick-state text is set
// at 1/3 and 2/3 of the stroke). Pass: every recorded stroke endpoint, in source fractions, is within 0.01 of
// where the pen was aimed, and the canvas box never changed size or position.
// Exit 0 on pass, 1 on fail. Writes DIR/phone_stroke.json and screenshots.
import { cpSync, mkdirSync, mkdtempSync, writeFileSync, copyFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { join, resolve, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const nm = (process.env.NODE_PATH || '').split(':')[0];
const { chromium } = createRequire(nm ? resolve(nm) + '/' : import.meta.url)('playwright');

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
const SRC = resolve(arg('--session', ''));
const SHOTS = resolve(arg('--shots', join(tmpdir(), 'ripple-phone-stroke')));
const HOST = arg('--host', '127.0.0.1');
const PORT = arg('--port', String(43400 + Math.floor(Math.random() * 400)));
const TOL = 0.01;
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
mkdirSync(SHOTS, { recursive: true });

const sess = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'ripple-phone-'));
copyFileSync(join(SRC, 'manifest.json'), join(sess, 'manifest.json'));
cpSync(join(SRC, 'media'), join(sess, 'media'), { recursive: true });

const bun = process.env.BUN || 'bun';
const srv = spawn(bun, ['server/serve.ts', '--session', sess, '--host', HOST, '--port', PORT, '--no-whisper'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] });
let log = '';
srv.stdout.on('data', (d) => (log += d));
srv.stderr.on('data', (d) => (log += d));
const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok: !!ok, detail }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`); };

let br;
try {
  for (let i = 0; i < 100 && !log.includes('ripple review on'); i++) await new Promise((r) => setTimeout(r, 100));
  if (!log.includes('ripple review on')) throw new Error('server did not start: ' + log);
  let url = `http://${HOST}:${PORT}/?channel=dash`;
  if (HOST !== '127.0.0.1') {
    const { readFileSync } = await import('node:fs');
    const link = readFileSync(join(sess, 'DASH-LINK.txt'), 'utf8').split('\n')[0];
    const [base, frag] = link.split('#');
    url = base + '?channel=dash#' + frag; // stage-link.forDash
  }

  br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 15; SM-S938U) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36 Dash/0.1.0-rc4' });
  const pg = await ctx.newPage();
  const errors = [];
  pg.on('pageerror', (e) => errors.push(String(e)));
  await pg.goto(url);
  await pg.waitForFunction(() => window.__RIPPLE_TEST__?.ready?.(), null, { timeout: 15000 });
  await pg.waitForTimeout(500);
  await pg.screenshot({ path: join(SHOTS, '1-opened.png') });

  const nat = await pg.evaluate(() => { const i = [...document.images].find((x) => x.naturalWidth > 0); return [i.naturalWidth, i.naturalHeight]; });
  const canvasBox = () => pg.evaluate(() => { const b = document.querySelector('#panes .pane canvas').getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map((v) => Math.round(v * 10) / 10).join(','); });
  const seen = new Set([await canvasBox()]);
  // image box (contain fit, ripple geometry fitRect) measured ONCE: the pen aims at fixed screen points from here on
  const [bx, by, bw, bh] = (await canvasBox()).split(',').map(Number);
  const s = Math.min(bw / nat[0], bh / nat[1]);
  const iw = nat[0] * s, ih = nat[1] * s, ix = bx + (bw - iw) / 2, iy = by + (bh - ih) / 2;
  const scr = ([fx, fy]) => ({ x: ix + fx * iw, y: iy + fy * ih });

  const cdp = await ctx.newCDPSession(pg);
  const ev = (type, f) => { const p = scr(f); return cdp.send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'pen', force: 0.6 }); };
  const LONG = 'the left wing of the second building, roof edge and the parapet trim · pointing · corrected by hand';
  const reflow = (k) => pg.evaluate(([k, LONG]) => {
    const set = (sel, t) => { const e = document.querySelector(sel); if (e) e.textContent = t; };
    set('#hover-chip', k === 1 ? LONG : 'sky / background');
    set('#focus-chip', LONG + ' ' + k);
    set('#transcript', 'and this underline here, make it thicker and move it down a little bit please '.repeat(2));
    set('#pick-state', `picked: A — ${LONG}`);
  }, [k, LONG]);

  // Long strokes over the full image; the last one ends near the bottom edge (the run1 underline at y=0.93).
  const strokes = [
    [[0.08, 0.06], [0.92, 0.5], [0.1, 0.95]],
    [[0.1, 0.93], [0.5, 0.935], [0.9, 0.93]],
  ];
  const fixedAim = [];
  await pg.keyboard.press('p');
  for (const P of strokes) {
    await ev('mousePressed', P[0]);
    const dense = [];
    for (let i = 1; i < P.length; i++) for (let k = 1; k <= 24; k++) dense.push([P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k / 24, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k / 24]);
    for (let j = 0; j < dense.length; j++) {
      if (j === Math.floor(dense.length / 3)) await reflow(1);
      if (j === Math.floor((2 * dense.length) / 3)) await reflow(2);
      await ev('mouseMoved', dense[j]);
      seen.add(await canvasBox());
    }
    await ev('mouseReleased', P[P.length - 1]);
    seen.add(await canvasBox());
    fixedAim.push({ start: P[0], end: P[P.length - 1] });
    await pg.waitForTimeout(150);
  }
  await pg.screenshot({ path: join(SHOTS, '2-drawn.png') });
  const recorded = await pg.evaluate(() => window.__RIPPLE_TEST__.strokePoints('A'));

  check('two strokes recorded', recorded.length === 2, `${recorded.length}`);
  const err = [];
  recorded.forEach((pts, i) => {
    const a = pts[0], b = pts[pts.length - 1];
    const e0 = Math.hypot(a.x - fixedAim[i].start[0], a.y - fixedAim[i].start[1]);
    const e1 = Math.hypot(b.x - fixedAim[i].end[0], b.y - fixedAim[i].end[1]);
    err.push({ stroke: i, start_err: +e0.toFixed(4), end_err: +e1.toFixed(4), end: [+b.x.toFixed(4), +b.y.toFixed(4)], aim: fixedAim[i].end });
    check(`stroke ${i + 1} start within ${TOL}`, e0 <= TOL, e0.toFixed(4));
    check(`stroke ${i + 1} endpoint within ${TOL}`, e1 <= TOL, `${e1.toFixed(4)} (recorded ${b.x.toFixed(3)},${b.y.toFixed(3)} vs aimed ${fixedAim[i].end})`);
  });
  // opening the "talking about" correction list sits in the chip's own line: it must not resize the pane either
  await pg.evaluate(() => document.querySelector('#focus-chip').click());
  const fixShown = await pg.evaluate(() => !document.querySelector('#focus-fix').hidden);
  seen.add(await canvasBox());
  await pg.screenshot({ path: join(SHOTS, '3-correct-open.png') });
  check('correction list opened', fixShown);
  check('canvas box never changed', seen.size === 1, [...seen].join(' | '));
  check('no page errors', errors.length === 0, errors.join('; '));
  writeFileSync(join(SHOTS, 'phone_stroke.json'), JSON.stringify({ url_host: new URL(url).host, viewport: '412x915@2x', boxes: [...seen], errors: err, results, page_errors: errors }, null, 1));
} catch (e) {
  check('run', false, String(e && e.stack || e));
} finally {
  if (br) await br.close();
  srv.kill();
}
const failed = results.filter((r) => !r.ok).length;
console.log(`${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);

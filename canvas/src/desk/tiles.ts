import { fitImage, levelFor, parsePyramid, visibleTiles, type Box, type Pyramid, type TileRef } from "./pyramid";

/** Decoded-tile cache budget. A 512 px tile is 1 MB decoded; the budget is what bounds memory, not the image size. */
const BUDGET = 192 * 1024 * 1024;
const MAX_INFLIGHT = 8;

type Entry = { bmp: ImageBitmap; bytes: number; used: number };

/**
 * Streams tiles for any number of pyramids into one LRU. Requests are replaced every frame (`want`), so a tile
 * the camera has already left never costs a fetch, and the full image is never loaded.
 */
export class TileCache {
  private cache = new Map<string, Entry>();
  private inflight = new Map<string, AbortController>();
  private queue: string[] = [];
  private dead = new Set<string>();
  private bytes = 0;
  private tick = 0;
  /** Set by the owner: called when a tile lands, so the canvas can repaint. */
  onTile: () => void = () => {};
  /** Counters for the perf receipt. */
  stats = { fetched: 0, failed: 0, evicted: 0 };

  get(url: string): ImageBitmap | undefined {
    const e = this.cache.get(url);
    if (e) e.used = ++this.tick;
    return e?.bmp;
  }

  get size() { return this.cache.size; }
  get resident() { return this.bytes; }

  /** The tiles to have, most important first. Anything queued but not listed is dropped; in-flight ones the camera left are aborted. */
  want(urls: string[]) {
    const set = new Set(urls);
    this.queue = urls.filter((u) => !this.cache.has(u) && !this.inflight.has(u) && !this.dead.has(u));
    for (const [u, c] of this.inflight) if (!set.has(u)) (c.abort(), this.inflight.delete(u));
    this.pump();
  }

  private pump() {
    while (this.inflight.size < MAX_INFLIGHT && this.queue.length) {
      const url = this.queue.shift()!;
      const ac = new AbortController();
      this.inflight.set(url, ac);
      fetch(url, { signal: ac.signal })
        .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
        .then((b) => createImageBitmap(b))
        .then((bmp) => {
          this.inflight.delete(url);
          const bytes = bmp.width * bmp.height * 4;
          this.cache.set(url, { bmp, bytes, used: ++this.tick });
          this.bytes += bytes;
          this.stats.fetched++;
          this.evict();
          this.onTile();
          this.pump();
        })
        .catch((e) => {
          this.inflight.delete(url);
          if (e?.name !== "AbortError") { this.dead.add(url); this.stats.failed++; } // 404 etc: do not retry every frame
          this.pump();
        });
    }
  }

  private evict() {
    if (this.bytes <= BUDGET) return;
    const byAge = [...this.cache.entries()].sort((a, b) => a[1].used - b[1].used);
    for (const [u, e] of byAge) {
      if (this.bytes <= BUDGET * 0.8) break;
      e.bmp.close();
      this.cache.delete(u);
      this.bytes -= e.bytes;
      this.stats.evicted++;
    }
  }
}

export interface PyramidSource { url: string; pyramid?: Pyramid; error?: string }

/** Load a pyramid descriptor (`…/sheet.dzi` or quackles `source.dzi`); the tile directory is derived from the URL. */
export async function loadPyramid(url: string): Promise<Pyramid> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  const text = await r.text();
  const dir = url.replace(/[?#].*$/, "");
  const base = text.trimStart().startsWith("{") ? dir.replace(/\/[^/]*$/, "") : dir.replace(/\.dzi$/, "_files");
  return parsePyramid(text, base);
}

export interface DrawJob { pyramid: Pyramid; /** zoom/pan inside the window: z over fit, (cx,cy) the image point at the window centre */ view?: { z: number; cx: number; cy: number }; /** the window rect in screen px */ rect: Box; /** clip: the visible part of the viewport */ clip: Box }

/**
 * Paint every job into one canvas. Coarse levels first so a missing fine tile shows blur, never a hole.
 * Returns the tile urls it wants fetched (visible, at the right level, most useful first) and a count of what it drew.
 */
export function paint(ctx: CanvasRenderingContext2D, cache: TileCache, jobs: DrawJob[], dpr: number): { want: string[]; drawn: number; missing: number } {
  const want: string[] = [];
  let drawn = 0, missing = 0;
  for (const job of jobs) {
    const { pyramid: p, rect } = job;
    const clip = intersect(rect, job.clip);
    if (!clip) continue;
    const fit = fitImage(p, rect), v = job.view;
    const img = v && v.z !== 1 ? { x: rect.x + rect.w / 2 - v.cx * fit.w * v.z, y: rect.y + rect.h / 2 - v.cy * fit.h * v.z, w: fit.w * v.z, h: fit.h * v.z } : fit;
    const target = levelFor(p, img.w, dpr);
    // a floor: never draw below ~512 px wide (it would be a smear), but always include the chosen level
    const floor = Math.max(0, target.i - 3);
    ctx.save();
    ctx.beginPath();
    ctx.rect(clip.x, clip.y, clip.w, clip.h);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "medium";
    for (let i = floor; i <= target.i; i++) {
      const l = p.levels[i]!;
      if (l.w < 2 && i < target.i) continue;
      for (const t of visibleTiles(p, l, img, clip)) {
        const bmp = cache.get(t.url);
        if (bmp) {
          draw(ctx, bmp, t);
          drawn++;
        } else if (i === target.i) {
          want.push(t.url);
          missing++;
        } else if (i === floor) {
          want.push(t.url); // the cheap safety net underneath
        }
      }
    }
    ctx.restore();
  }
  return { want: [...new Set(want)], drawn, missing };
}

function draw(ctx: CanvasRenderingContext2D, bmp: ImageBitmap, t: TileRef) {
  // +0.5 px bleed hides hairline seams between tiles at fractional positions
  ctx.drawImage(bmp, t.sx, t.sy, t.sw, t.sh, t.dx, t.dy, t.dw + 0.5, t.dh + 0.5);
}

function intersect(a: Box, b: Box): Box | null {
  const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y);
  const r = Math.min(a.x + a.w, b.x + b.w), bt = Math.min(a.y + a.h, b.y + b.h);
  return r > x && bt > y ? { x, y, w: r - x, h: bt - y } : null;
}

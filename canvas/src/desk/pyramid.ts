/**
 * Tile pyramids, pure. Two on-disk formats become one `Pyramid`:
 *  - standard DZI XML (OpenSeadragon): level n is 2^(n-max) of full size, `<level>/<col>_<row>.<fmt>`, overlap px;
 *  - quackles-assets JSON: `levels[]` with level 0 = full resolution, no overlap, same tile path pattern.
 * Nothing here touches the DOM, the network or the GPU: the desk's tile canvas feeds it a rect and gets tiles back.
 */

export interface Level {
  /** Index into `Pyramid.levels`, coarsest first. */
  i: number;
  /** The level number used in the tile URL. */
  n: number;
  w: number;
  h: number;
  cols: number;
  rows: number;
}

export interface Pyramid {
  width: number;
  height: number;
  tileSize: number;
  overlap: number;
  format: string;
  /** Coarsest first. */
  levels: Level[];
  /** Base URL (directory of tiles) to which `<n>/<col>_<row>.<fmt>` is appended. */
  base: string;
}

const grid = (w: number, h: number, ts: number) => ({ cols: Math.ceil(w / ts), rows: Math.ceil(h / ts) });

/** Standard DZI. `xml` is the .dzi file; `base` is the tile directory (`…/sheet_files/`). */
export function parseDzi(xml: string, base: string): Pyramid {
  const attr = (tag: string, name: string) => new RegExp(`<${tag}\\b[^>]*\\b${name}="([^"]+)"`).exec(xml)?.[1];
  const tileSize = Number(attr("Image", "TileSize"));
  const overlap = Number(attr("Image", "Overlap") ?? 0);
  const format = attr("Image", "Format") ?? "jpg";
  const width = Number(attr("Size", "Width"));
  const height = Number(attr("Size", "Height"));
  if (![tileSize, width, height].every((n) => Number.isFinite(n) && n > 0)) throw new Error("not a DZI document");
  const max = Math.ceil(Math.log2(Math.max(width, height)));
  const levels: Level[] = [];
  for (let n = 0; n <= max; n++) {
    const s = 2 ** (n - max);
    const w = Math.max(1, Math.ceil(width * s)), h = Math.max(1, Math.ceil(height * s));
    levels.push({ i: n, n, w, h, ...grid(w, h, tileSize) });
  }
  return { width, height, tileSize, overlap, format, levels, base: base.endsWith("/") ? base : base + "/" };
}

/** quackles-assets `source.dzi` (JSON despite the name). */
export function parseQuackles(json: string, base: string): Pyramid {
  const j = JSON.parse(json) as { tileSize: number; format: string; overlap: number; size: [number, number]; levels: { level: number; size: [number, number] }[] };
  if (!j.tileSize || !j.size || !Array.isArray(j.levels)) throw new Error("not a quackles pyramid");
  // coarsest first: quackles numbers level 0 as full resolution
  const levels = [...j.levels].sort((a, b) => b.level - a.level).map((l, i) => ({ i, n: l.level, w: l.size[0], h: l.size[1], ...grid(l.size[0], l.size[1], j.tileSize) }));
  return { width: j.size[0], height: j.size[1], tileSize: j.tileSize, overlap: j.overlap ?? 0, format: j.format, levels, base: base.endsWith("/") ? base : base + "/" };
}

/** Either format, by sniffing. `base` is the tile directory. */
export function parsePyramid(text: string, base: string): Pyramid {
  return text.trimStart().startsWith("{") ? parseQuackles(text, base) : parseDzi(text, base);
}

export const tileUrl = (p: Pyramid, l: Level, col: number, row: number) => `${p.base}${l.n}/${col}_${row}.${p.format}`;

export interface Box { x: number; y: number; w: number; h: number }

/** The image box inside a window rect (screen px): contain-fit, centred. */
export function fitImage(p: { width: number; height: number }, win: Box): Box {
  const s = Math.min(win.w / p.width, win.h / p.height);
  const w = p.width * s, h = p.height * s;
  return { x: win.x + (win.w - w) / 2, y: win.y + (win.h - h) / 2, w, h };
}

/** Coarsest level that still has at least one level pixel per device pixel; the finest if none does. */
export function levelFor(p: Pyramid, onScreenW: number, dpr = 1): Level {
  const need = onScreenW * dpr;
  return p.levels.find((l) => l.w >= need) ?? p.levels[p.levels.length - 1]!;
}

export interface TileRef { key: string; url: string; level: Level; col: number; row: number; /** source px in the tile bitmap */ sx: number; sy: number; sw: number; sh: number; /** destination in screen px */ dx: number; dy: number; dw: number; dh: number }

/**
 * Tiles of `level` that intersect `clip` (screen px), with their draw rectangles.
 * `img` is where the whole image sits on screen. With overlap, a tile bitmap carries `overlap` extra px on its
 * inner edges; the source rect skips them so adjacent tiles butt exactly.
 */
export function visibleTiles(p: Pyramid, level: Level, img: Box, clip: Box): TileRef[] {
  const k = img.w / level.w; // screen px per level px
  const ts = p.tileSize, ov = p.overlap;
  const c0 = Math.max(0, Math.floor((clip.x - img.x) / k / ts));
  const c1 = Math.min(level.cols - 1, Math.floor((clip.x + clip.w - img.x) / k / ts));
  const r0 = Math.max(0, Math.floor((clip.y - img.y) / k / ts));
  const r1 = Math.min(level.rows - 1, Math.floor((clip.y + clip.h - img.y) / k / ts));
  const out: TileRef[] = [];
  for (let row = r0; row <= r1; row++) {
    for (let col = c0; col <= c1; col++) {
      const x0 = col * ts, y0 = row * ts; // tile's own region in level px
      const x1 = Math.min(level.w, x0 + ts), y1 = Math.min(level.h, y0 + ts);
      const sx = col > 0 ? ov : 0, sy = row > 0 ? ov : 0;
      const url = tileUrl(p, level, col, row);
      out.push({
        key: url, url, level, col, row,
        sx, sy, sw: x1 - x0, sh: y1 - y0,
        dx: img.x + x0 * k, dy: img.y + y0 * k, dw: (x1 - x0) * k, dh: (y1 - y0) * k,
      });
    }
  }
  return out;
}

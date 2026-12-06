import { describe, expect, it } from "vitest";
import { fitImage, levelFor, parseDzi, parsePyramid, parseQuackles, tileUrl, visibleTiles } from "../src/desk/pyramid";

const SHEET = `<?xml version="1.0" encoding="UTF-8"?>
<Image xmlns="http://schemas.microsoft.com/deepzoom/2008" Format="webp" Overlap="1" TileSize="254"><Size Width="7524" Height="5016"/></Image>`;
const QUACKLES = JSON.stringify({ tileSize: 512, format: "webp", overlap: 0, size: [11584, 17376], levels: [
  { level: 0, size: [11584, 17376] }, { level: 1, size: [5792, 8688] }, { level: 2, size: [2896, 4344] }, { level: 3, size: [1448, 2172] }] });

describe("parseDzi (the Dirt-to-AI sheets: 7524x5016, tile 254, overlap 1)", () => {
  const p = parseDzi(SHEET, "/tiles/d/sheet_files");
  it("has max level 13 and 815 tiles in total, as the director reported", () => {
    expect(p.levels.length).toBe(14);
    expect(p.levels[13]).toMatchObject({ n: 13, w: 7524, h: 5016, cols: 30, rows: 20 });
    expect(p.levels.reduce((a, l) => a + l.cols * l.rows, 0)).toBe(815);
  });
  it("level 0 is one pixel", () => expect(p.levels[0]).toMatchObject({ w: 1, h: 1, cols: 1, rows: 1 }));
  it("tile urls", () => expect(tileUrl(p, p.levels[13]!, 3, 4)).toBe("/tiles/d/sheet_files/13/3_4.webp"));
  it("rejects what is not a DZI", () => expect(() => parseDzi("<x/>", "/")).toThrow());
});

describe("parseQuackles (201 MP, level 0 = full resolution)", () => {
  const p = parseQuackles(QUACKLES, "https://x/blue/p0000000");
  it("orders coarsest first and keeps the URL level numbers", () => {
    expect(p.levels.map((l) => l.n)).toEqual([3, 2, 1, 0]);
    expect(p.levels[3]).toMatchObject({ w: 11584, cols: 23, rows: 34 });
    expect(tileUrl(p, p.levels[3]!, 0, 0)).toBe("https://x/blue/p0000000/0/0_0.webp");
  });
  it("parsePyramid sniffs both formats", () => {
    expect(parsePyramid(QUACKLES, "/a").width).toBe(11584);
    expect(parsePyramid(SHEET, "/a").width).toBe(7524);
  });
});

describe("levelFor / visibleTiles", () => {
  const p = parseDzi(SHEET, "/b");
  it("fit-to-window picks a level with >= 1 level px per device px", () => {
    expect(levelFor(p, 400).w).toBeGreaterThanOrEqual(400);
    expect(levelFor(p, 400).w).toBeLessThan(800); // not wasteful: the next coarser level is too small
    expect(levelFor(p, 400, 2).w).toBeGreaterThanOrEqual(800);
    expect(levelFor(p, 1e9)).toBe(p.levels[13]);
  });
  it("never asks for more than the clip needs, however large the image is on screen", () => {
    // a 1000x faster zoom-in: the 7524 px sheet shown 7.5 million px wide, clip is a 1440x900 viewport
    const img = { x: -3_000_000, y: -2_000_000, w: 7_524_000, h: 5_016_000 };
    const clip = { x: 0, y: 0, w: 1440, h: 900 };
    const l = levelFor(p, img.w);
    const ts = visibleTiles(p, l, img, clip);
    expect(l.n).toBe(13);
    expect(ts.length).toBeLessThanOrEqual(4);
  });
  it("tiles butt exactly: destination boxes tile the image box with no gaps or overlaps", () => {
    const img = fitImage(p, { x: 10, y: 20, w: 900, h: 700 });
    const l = p.levels[13]!;
    const ts = visibleTiles(p, l, img, { x: -1e9, y: -1e9, w: 2e9, h: 2e9 });
    expect(ts.length).toBe(l.cols * l.rows);
    const area = ts.reduce((a, t) => a + t.dw * t.dh, 0);
    expect(area).toBeCloseTo(img.w * img.h, 3);
    const t1 = ts.find((t) => t.col === 1 && t.row === 0)!;
    const t0 = ts.find((t) => t.col === 0 && t.row === 0)!;
    expect(t1.dx).toBeCloseTo(t0.dx + t0.dw, 6);
    expect(t0.sx).toBe(0);
    expect(t1.sx).toBe(1); // overlap pixel skipped on inner edges
  });
  it("clip outside the image gives no tiles", () => {
    expect(visibleTiles(p, p.levels[13]!, { x: 0, y: 0, w: 100, h: 100 }, { x: 500, y: 500, w: 10, h: 10 })).toEqual([]);
  });
});

describe("fitImage", () => {
  it("contains and centres", () => {
    const b = fitImage({ width: 200, height: 100 }, { x: 0, y: 0, w: 100, h: 100 });
    expect(b).toEqual({ x: 0, y: 25, w: 100, h: 50 });
  });
});

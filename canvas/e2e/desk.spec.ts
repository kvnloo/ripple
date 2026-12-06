import { expect, test, type Page } from "@playwright/test";

// A 4096x4096 pyramid whose tiles are generated here: the page must fetch only what is on screen.
const DZI = `<Image xmlns="http://schemas.microsoft.com/deepzoom/2008" Format="png" Overlap="1" TileSize="254"><Size Width="4096" Height="4096"/></Image>`;
// 1x1 opaque PNG
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkyOn7DwAEHwI/1o5W/gAAAABJRU5ErkJggg==", "base64");

async function open(page: Page) {
  const tiles: string[] = [];
  await page.route("**/tiles/test/**", (r) => {
    const u = new URL(r.request().url());
    if (u.pathname.endsWith(".dzi")) return r.fulfill({ body: DZI, contentType: "application/xml" });
    tiles.push(u.pathname);
    return r.fulfill({ body: PNG, contentType: "image/png" });
  });
  return tiles;
}

const boardJson = (id: string) => {
  const w = (n: string) => ({ id: n, kind: "dzi", title: n, src: "/tiles/test/sheet.dzi" });
  const ws = (wid: string, name: string, order: string[], x: number) => ({ id: wid, name, kind: "media", layout: "grid", order, floating: {}, focus: order[0] ?? null, weights: {}, ratio: 0.55, masters: 1, frame: { x, y: 0, w: 1600, h: 1000 } });
  return JSON.stringify({ v: 1, id, name: "e2e", projects: [], windows: { a: w("a"), b: w("b"), c: w("c") }, workspaces: [ws("ws1", "one", ["a", "b", "c"], 0), ws("ws2", "two", [], 1760)], active: "ws1", camera: { x: 0, y: 0, zoom: 1 } });
};

test("desk: tiles stream, keys re-tile, overview shows every workspace, and reload restores the exact board", async ({ page }) => {
  const tiles = await open(page);
  await page.addInitScript((json) => { if (!localStorage.getItem("ripple.desk.board.e2e")) localStorage.setItem("ripple.desk.board.e2e", json); }, boardJson("e2e"));
  await page.goto("/?mode=desk&board=e2e&test=1");
  await expect(page.getByTestId("desk")).toBeVisible();
  await expect.poll(() => tiles.length, { timeout: 10_000 }).toBeGreaterThan(0);

  const order = () => page.evaluate(() => (window as any).__desk.board().workspaces[0].order.join(","));
  const focus = () => page.evaluate(() => (window as any).__desk.board().workspaces[0].focus);

  // Alt+L focus right (grid: a b / c); Alt+Shift+L swaps it right; layout cycles with Alt+T
  expect(await focus()).toBe("a");
  await page.keyboard.press("Alt+KeyL");
  expect(await focus()).toBe("b");
  await page.keyboard.press("Alt+Shift+KeyH");
  expect(await order()).toBe("b,a,c");
  const before = await page.evaluate(() => (window as any).__desk.board().workspaces[0].layout);
  await page.keyboard.press("Alt+KeyT");
  expect(await page.evaluate(() => (window as any).__desk.board().workspaces[0].layout)).not.toBe(before);

  // overview: both workspace frames inside the viewport
  await page.keyboard.press("Alt+KeyO");
  await expect.poll(() => page.evaluate(() => (window as any).__desk.camera().zoom)).toBeLessThan(0.7);
  await page.waitForTimeout(700); // the camera tween is 380 ms
  for (const id of ["ws1", "ws2"]) {
    const box = await page.locator(`[data-ws="${id}"]`).boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(1440);
  }

  // saved after a beat, and a reload gives back the identical board (camera included)
  await expect(page.getByTestId("save")).toHaveAttribute("data-state", "saved", { timeout: 5000 });
  await page.waitForTimeout(600);
  const live = await page.evaluate(() => JSON.stringify((window as any).__desk.board()));
  const stored = await page.evaluate(() => localStorage.getItem("ripple.desk.board.e2e")!);
  expect(JSON.parse(stored)).toEqual(JSON.parse(live));
  await page.reload();
  await expect(page.getByTestId("desk")).toBeVisible();
  const again = await page.evaluate(() => JSON.stringify((window as any).__desk.board()));
  expect(JSON.parse(again)).toEqual(JSON.parse(live));
});

test("desk: zooming in on a 4096 px sheet asks for finer tiles, but never the whole image", async ({ page }) => {
  const tiles = await open(page);
  await page.addInitScript((json) => { if (!localStorage.getItem("ripple.desk.board.e2e")) localStorage.setItem("ripple.desk.board.e2e", json); }, boardJson("e2e"));
  await page.goto("/?mode=desk&board=e2e&test=1");
  await expect.poll(() => tiles.length, { timeout: 10_000 }).toBeGreaterThan(0);
  await page.waitForTimeout(800); // the first screen settles
  const coarse = new Set(tiles);
  await page.evaluate(() => (window as any).__desk.dispatch({ t: "camera", cam: { x: 100, y: 100, zoom: 8 } }));
  await expect.poll(() => new Set(tiles).size, { timeout: 10_000 }).toBeGreaterThan(coarse.size);
  const levels = new Set([...tiles].map((t) => t.split("/").at(-2)));
  expect(levels.size).toBeGreaterThan(1);
  // level 12 of a 4096 px image is 16x16 tiles = 256 per sheet; a tight view needs a handful
  expect([...tiles].filter((t) => t.includes("/12/")).length).toBeLessThan(40);
});

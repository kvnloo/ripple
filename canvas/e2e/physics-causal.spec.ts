import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Causal Feature Dependency Graph lens. Same committed snapshot fixture as physics.spec.ts; shots land in a gitignored .dream-loop/.
const SNAP = readFileSync(join(import.meta.dirname, "fixtures", "physics-snapshot.json"), "utf8");
const OUT = join(import.meta.dirname, "..", ".dream-loop", "physics");
mkdirSync(OUT, { recursive: true });

async function open(page: Page, errs: string[], snap = SNAP) {
  page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
  page.on("pageerror", (e) => errs.push(String(e)));
  await page.route("**/api/desk/physics-snapshot", (r) => r.fulfill({ body: snap, contentType: "application/json" }));
  await page.route("**/api/desk/voice-events*", (r) => r.fulfill({ body: ": ok\n\n", contentType: "text/event-stream" }));
  await page.goto("/?mode=desk&board=physics&test=1&lens=causal");
  await expect(page.getByTestId("feature-graph")).toBeVisible();
}
const dim = (page: Page) => page.locator('.fg-node[data-dim="1"]').count();
const noOverflow = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);

for (const vp of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
  test(`causal graph @${vp.width}: renders, highlights, no console errors or overflow`, async ({ page }) => {
    await page.setViewportSize(vp);
    const errs: string[] = []; await open(page, errs);
    await expect(page.locator(".fg-node")).toHaveCount(32);
    await expect(page.getByTestId("fg-quarantine").locator("li")).toHaveCount(7);
    expect(await dim(page)).toBe(0);
    await page.screenshot({ path: join(OUT, `causal-all-${vp.width}.png`) });

    await page.locator('.fg-pills button[data-focus="spend"]').click();
    expect(await dim(page)).toBeGreaterThanOrEqual(3);
    await expect(page.locator('.fg-node[data-id="o_s"]')).toHaveAttribute("data-dim", "0");
    await expect(page.locator('.fg-node[data-id="o_q"]')).toHaveAttribute("data-dim", "1");
    await page.screenshot({ path: join(OUT, `causal-spend-${vp.width}.png`) });

    await page.locator('.fg-node[data-id="f_dual"]').click();
    await expect(page.getByTestId("fg-badge")).toHaveText("PROVEN HURT");
    await expect(page.getByTestId("feature-graph")).toHaveAttribute("data-selected", "f_dual");
    await expect(page.getByTestId("fg-inspector").locator("li")).not.toHaveCount(0);
    await expect(page.locator('.fg-node[data-id="m_kv"]')).toHaveAttribute("data-dim", "1");
    await page.screenshot({ path: join(OUT, `causal-select-${vp.width}.png`) });

    await page.locator('.fg-node[data-id="f_code"]').click();
    await expect(page.getByTestId("fg-badge")).toHaveText("BIFURCATED");
    await page.locator('.fg-node[data-id="r_gm"]').focus(); await page.keyboard.press("Enter");
    await expect(page.getByTestId("fg-badge")).toHaveText("PILOT");

    await noOverflow(page);
    expect(errs).toEqual([]);
  });
}

test("snapshot.featureGraph override replaces the default; a malformed one falls back", async ({ page }) => {
  const errs: string[] = [];
  const base = JSON.parse(SNAP);
  const def = { nodes: [
    { id: "a", col: 0, group: "G", title: "Only feature", sub: "x", status: "lift", desc: "d", metrics: ["m"] },
    { id: "b", col: 1, title: "Only mechanism", sub: "x", status: "lift", desc: "d", metrics: [] },
    { id: "c", col: 2, title: "Only regime", sub: "x", status: "pilot", desc: "d", metrics: [] },
    { id: "d", col: 3, title: "Only outcome", sub: "x", status: "lift", desc: "d", metrics: [] },
  ], edges: [{ s: "a", t: "b", p: "lift", w: 2, note: "n" }, { s: "b", t: "c", p: "lift", w: 2, note: "n" }, { s: "c", t: "d", p: "lift", w: 2, note: "n" }],
  focus: { quality: "d", spend: "d", floor: "d", cross: "d" }, leverage: { quality: [], spend: [] }, quarantined: [] };
  await open(page, errs, JSON.stringify({ ...base, featureGraph: def }));
  await expect(page.locator(".fg-node")).toHaveCount(4);
  const p2 = await page.context().newPage(); const e2: string[] = [];
  await open(p2, e2, JSON.stringify({ ...base, featureGraph: { nodes: "garbage" } }));
  await expect(p2.locator(".fg-node")).toHaveCount(32);
  expect(errs.concat(e2)).toEqual([]);
});

import { expect, test, type Page } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Physics Control Center. The snapshot is the committed sci-fi fixture (physics-snapshot/1); shots land in a gitignored .dream-loop/.
const SNAP = readFileSync(join(import.meta.dirname, "fixtures", "physics-snapshot.json"), "utf8");
const OUT = join(import.meta.dirname, "..", ".dream-loop", "physics");
mkdirSync(OUT, { recursive: true });

async function open(page: Page, errs: string[]) {
  page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
  page.on("response", (r) => { if (r.status() === 404) errs.push(`404 ${r.url()}`); });
  page.on("pageerror", (e) => errs.push(String(e)));
  await page.route("**/api/desk/physics-snapshot", (r) => r.fulfill({ body: SNAP, contentType: "application/json" }));
  await page.route("**/api/desk/voice-events*", (r) => r.fulfill({ body: ": ok\n\n", contentType: "text/event-stream" })); // no ripple server behind vite preview
  await page.goto("/?mode=desk&board=physics&test=1");
  await expect(page.getByTestId("pcc")).toBeVisible();
  await expect(page.getByTestId("atlas-canvas")).toBeVisible();
  await page.waitForTimeout(1200);
}
const say = (page: Page, c: object) => page.evaluate((x) => window.__physics!.run(x as never), c);
const shot = (page: Page, n: string) => page.screenshot({ path: join(OUT, `${n}-${page.viewportSize()!.width}.png`) });
const canvasInk = (page: Page) => page.getByTestId("atlas-canvas").evaluate((c: HTMLCanvasElement) => {
  const x = c.getContext("2d"); if (!x) return -1;
  const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0;
  for (let i = 0; i < d.length; i += 4 * 7) if (d[i]! > 60 || d[i + 1]! > 60) n++;
  return n / (d.length / 28);
});

for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test(`physics v2 fixes @${vp.width}: live burn, neighbour links, hub drill, drawer-safe focus, y-label clear`, async ({ page }) => {
    const errs: string[] = [];
    await page.setViewportSize(vp);
    await open(page, errs);
    // live burn is on the burn card, with the real hourly rows
    await say(page, { verb: "focus_card", target: "show the graphs" });
    const burn = page.getByTestId("live-burn"); await burn.scrollIntoViewIfNeeded(); await expect(burn).toBeVisible();
    await expect(burn).toContainText("$144.02/hr"); await expect(burn).toContainText("114 total");
    // y-axis title never overlaps tick labels
    const ov = await page.getByTestId("chart-ple").locator("svg").first().evaluate((s) => {
      const t = [...s.querySelectorAll("text")]; const yl = t.find((x) => x.getAttribute("transform")?.includes("rotate(-90)"))!.getBoundingClientRect();
      return t.filter((x) => !x.getAttribute("transform") && x.getAttribute("text-anchor") === "end").some((x) => { const r = x.getBoundingClientRect(); return r.left < yl.right && r.right > yl.left && r.top < yl.bottom && r.bottom > yl.top; });
    });
    expect(ov).toBe(false);
    // every neighbour is a separate button
    await page.getByRole("tab", { name: "Atlas" }).click();
    await say(page, { verb: "focus_card", target: "VQCC" });
    await expect(page.getByTestId("drawer")).toBeVisible(); await page.waitForTimeout(1000);
    const nb = await page.getByTestId("neighbour-link").count(); expect(nb).toBeGreaterThan(0);
    await shot(page, "v2-focus-drawer-clear");
    if (nb > 1) { const before = await page.getByTestId("drawer").locator("h2").innerText(); await page.getByTestId("neighbour-link").nth(1).click(); await expect(page.getByTestId("drawer").locator("h2")).not.toHaveText(before); }
    expect(errs).toEqual([]);
  });
  test(`physics control center @${vp.width}: layers, focus, graphs, decisions, voice`, async ({ page }) => {
    const errs: string[] = [];
    await page.setViewportSize(vp);
    await open(page, errs);
    // gauges: how close
    await expect(page.getByTestId("gauge")).toHaveCount(4);
    // layers
    await page.getByRole("radio", { name: "All" }).click(); await page.waitForTimeout(900); await shot(page, "atlas-all");
    await page.getByRole("radio", { name: "CRM" }).click(); await page.waitForTimeout(900);
    await expect(page.getByTestId("pcc")).toHaveAttribute("data-layer", "crm");
    await shot(page, "atlas-crm");
    expect(await canvasInk(page)).toBeGreaterThan(0.002);
    await page.getByRole("radio", { name: "Project Architecture" }).click(); await page.waitForTimeout(900);
    await shot(page, "atlas-project");
    expect(await canvasInk(page)).toBeGreaterThan(0.002);
    // focus-zoom: select a node via the voice path -> drawer + dimmed rest
    await say(page, { verb: "focus_card", target: "VQCC" });
    await expect(page.getByTestId("drawer")).toBeVisible(); await page.waitForTimeout(1000); await shot(page, "focus-vqcc");
    await page.keyboard.press("Escape"); await expect(page.getByTestId("drawer")).toHaveCount(0);
    // bottleneck facet narrows
    await say(page, { verb: "focus_card", target: "bottlenecks" });
    await expect(page.getByRole("button", { name: "Bottlenecks" })).toHaveClass(/on/);
    await say(page, { verb: "focus_card", target: "reset" });
    // voice: CRM layer
    expect(await say(page, { verb: "switch_board", target: "CRM layer" })).toMatch(/CRM/);
    await expect(page.getByTestId("pcc")).toHaveAttribute("data-layer", "crm");
    // graphs
    await say(page, { verb: "focus_card", target: "show the graphs" });
    for (const id of ["vqcc", "squares", "ple", "cairn", "burn"]) await expect(page.getByTestId(`chart-${id}`).locator("svg").first()).toBeVisible();
    await shot(page, "charts");
    await page.getByTestId("chart-burn").scrollIntoViewIfNeeded(); await shot(page, "charts-end");
    // decisions
    await page.getByRole("tab", { name: "Decisions" }).click();
    expect(await page.getByTestId("decision").count()).toBeGreaterThan(0);
    await shot(page, "decisions");
    expect(errs).toEqual([]);
  });
}

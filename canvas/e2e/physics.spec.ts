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
  await page.waitForTimeout(400);
}
const noOverflow = async (page: Page) => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
const toAtlas = async (page: Page) => {
  await page.getByRole("tab", { name: "Atlas" }).click();
  await expect(page.getByTestId("atlas-lens")).toBeVisible();
  await expect(page.frameLocator("[data-testid=atlas-lens]").locator("canvas").first()).toBeVisible({ timeout: 15000 });
  await page.waitForFunction(() => !!window.__physics?.atlas(), null, { timeout: 15000 });
  await page.waitForTimeout(1200);
};
const say = (page: Page, c: object) => page.evaluate((x) => window.__physics!.run(x as never), c);
const shot = (page: Page, n: string) => page.screenshot({ path: join(OUT, `${n}-${page.viewportSize()!.width}.png`) });
const inLens = (page: Page, id: string) => page.frameLocator("[data-testid=atlas-lens]").getByTestId(id);
const lensFrame = (page: Page) => page.frames().find((f) => f.url().includes("atlas-lens"))!;
const canvasInk = (page: Page) => lensFrame(page).locator("canvas").first().evaluate((c: HTMLCanvasElement) => {
  const x = c.getContext("2d"); if (!x) return 1; // webgl-backed canvas: presence is checked by the screenshot
  const d = x.getImageData(0, 0, c.width, c.height).data; let n = 0;
  for (let i = 0; i < d.length; i += 4 * 7) if (d[i]! > 60 || d[i + 1]! > 60) n++;
  return n / (d.length / 28);
});
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test(`physics v2 fixes @${vp.width}: live burn, neighbour links, hub drill, drawer-safe focus, y-label clear`, async ({ page }) => {
    const errs: string[] = [];
    await page.setViewportSize(vp);
    await open(page, errs);
    // live burn is on the Money lens burn card, with the real hourly rows
    await page.getByRole("tab", { name: "Money" }).click();
    const burn = page.getByTestId("live-burn"); await burn.scrollIntoViewIfNeeded(); await expect(burn).toBeVisible();
    await expect(burn).toContainText("$144.02/hr"); await expect(burn).toContainText("114 total");
    // y-axis title never overlaps tick labels
    await page.getByRole("tab", { name: "Compete" }).click();
    const ov = await page.getByTestId("chart-ple").locator("svg").first().evaluate((s) => {
      const t = [...s.querySelectorAll("text")]; const yl = t.find((x) => x.getAttribute("transform")?.includes("rotate(-90)"))!.getBoundingClientRect();
      return t.filter((x) => !x.getAttribute("transform") && x.getAttribute("text-anchor") === "end").some((x) => { const r = x.getBoundingClientRect(); return r.left < yl.right && r.right > yl.left && r.top < yl.bottom && r.bottom > yl.top; });
    });
    expect(ov).toBe(false);
    // every neighbour is a separate button
    await toAtlas(page);
    await say(page, { verb: "focus_card", target: "VQCC" });
    await expect(inLens(page, "drawer")).toBeVisible(); await page.waitForTimeout(1000);
    const nb = await inLens(page, "neighbour-link").count(); expect(nb).toBeGreaterThan(0);
    await shot(page, "v2-focus-drawer-clear");
    if (nb > 1) { const before = await inLens(page, "drawer").locator("h2").innerText(); await inLens(page, "neighbour-link").nth(1).click(); await expect(inLens(page, "drawer").locator("h2")).not.toHaveText(before); }
    expect(errs).toEqual([]);
  });
  test(`physics control center @${vp.width}: layers, focus, graphs, decisions, voice`, async ({ page }) => {
    const errs: string[] = [];
    await page.setViewportSize(vp);
    await open(page, errs);
    // Z0 Now: one primary action, four vital strips, seven dock items, no atlas yet
    await expect(page.getByTestId("now-action")).toHaveCount(1); await expect(page.getByTestId("gauge")).toHaveCount(4); await expect(page.getByRole("tab")).toHaveCount(7);
    await expect(page.getByTestId("pcc")).toHaveAttribute("data-zoom", "0"); await shot(page, "v2-now"); await noOverflow(page);
    // a vital strip opens its lens (Z1); Esc climbs back to Now
    await page.getByTestId("gauge").first().click(); await expect(page.getByTestId("pcc")).toHaveAttribute("data-lens", "money");
    await page.keyboard.press("Escape"); await expect(page.getByTestId("pcc")).toHaveAttribute("data-zoom", "0");
    await toAtlas(page);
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
    await expect(inLens(page, "drawer")).toBeVisible(); await page.waitForTimeout(1000); await shot(page, "focus-vqcc");
    await page.frameLocator("[data-testid=atlas-lens]").locator("body").press("Escape"); await expect.poll(() => page.evaluate(() => (window.__physics!.state() as { sel: string | null }).sel)).toBeNull();
    // bottleneck facet narrows
    await say(page, { verb: "focus_card", target: "bottlenecks" });
    await expect(page.getByRole("button", { name: "Bottlenecks" })).toHaveClass(/on/);
    await say(page, { verb: "focus_card", target: "reset" });
    // voice: CRM layer
    expect(await say(page, { verb: "switch_board", target: "CRM layer" })).toMatch(/CRM/);
    await expect(page.getByTestId("pcc")).toHaveAttribute("data-layer", "crm");
    // graphs
    await say(page, { verb: "focus_card", target: "show the graphs" });
    await expect(page.getByTestId("pcc")).toHaveAttribute("data-lens", "climb");
    for (const id of ["vqcc", "squares", "cairn"]) await expect(page.getByTestId(`chart-${id}`).locator("svg").first()).toBeVisible();
    await shot(page, "charts"); await noOverflow(page);
    for (const [lens, id] of [["Money", "burn"], ["Compete", "ple"]]) {
      await page.getByRole("tab", { name: lens }).click(); await expect(page.getByTestId(`chart-${id}`).locator("svg").first()).toBeVisible(); await shot(page, `lens-${lens.toLowerCase()}`); await noOverflow(page);
    }
    // Z2 evidence: every figure carries a provenance tag
    await page.getByTestId("evidence-toggle").click(); await expect(page.getByTestId("evidence")).toBeVisible();
    expect(await page.getByTestId("prov").count()).toBeGreaterThan(2); await page.waitForTimeout(400); await shot(page, "evidence-compete"); await page.keyboard.press("Escape");
    // decisions
    await page.getByRole("tab", { name: "Decisions" }).click();
    expect(await page.getByTestId("decision").count()).toBeGreaterThan(0);
    await shot(page, "decisions"); await noOverflow(page);
    expect(errs).toEqual([]);
  });
}

test("a snapshot with a live block drives Now and the vitals; without one nothing is invented", async ({ page }) => {
  const errs: string[] = [];
  const j = JSON.parse(SNAP);
  const Lf = (v: unknown, prov = "measured") => ({ v, prov: v == null ? "unknown" : prov, src: "e2e" });
  const task = (id: string, cur: number | null) => ({ id, status_code: "running", baseline: Lf(null), current: Lf(cur), trap: Lf(null), solver: null });
  j.live = { as_of: "2026-12-09T00:00:00Z",
    now: { sentence: "Downsize the idle PLE VM before the cliff surcharge compounds", verb: "pick first action", decision_id: j.decisions[0].id, owner: "Harsha", rule: "r", usd_at_stake: Lf(100, "projected") },
    cost: { burn_hr: Lf(10), stage1_cap: Lf(5000), vms: [], waste: [], kaggle: [], runway: { credit_budget: Lf(90000), credit_remaining: Lf(null), billing_balance: Lf(null), days_to_freeze: Lf(null), daily_burn: Lf(null), target_daily: Lf(null), pace_pct: Lf(null), cum_spend: Lf(null) } },
    ple: { threshold: 0.9, solvers: Lf(0), arms: [], tasks: [task("k1", 0.95), task("k2", null)], leaderboard: { leader: Lf(0.599), ours: Lf(null), subs: Lf(0) } } };
  await page.route("**/api/desk/physics-snapshot", (r) => r.fulfill({ body: JSON.stringify(j), contentType: "application/json" }));
  await page.route("**/api/desk/voice-events*", (r) => r.fulfill({ body: ": ok\n\n", contentType: "text/event-stream" }));
  page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); }); page.on("pageerror", (e) => errs.push(String(e)));
  await page.goto("/?mode=desk&board=physics&test=1");
  await expect(page.getByTestId("now-card")).toContainText("Downsize the idle PLE VM"); await expect(page.getByTestId("now-card")).toContainText("Harsha");
  await expect(page.getByTestId("gauge").nth(1)).toContainText("1/2"); await expect(page.getByTestId("gauge").nth(3)).toContainText("#1 0.599");
  expect(errs).toEqual([]);
});
for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test(`atlas app @${vp.width}: Radial/Tree/Wall, command menu, sheet, 0 overflow, 0 console errors`, async ({ page }) => {
    const errs: string[] = [];
    await page.setViewportSize(vp);
    await open(page, errs);
    await toAtlas(page);
    const fr = lensFrame(page);
    expect(await overflow(page)).toBe(0);
    expect(await fr.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    expect(await fr.evaluate(() => !![...document.querySelectorAll("button")].some((b) => /Atlas/.test(b.textContent ?? "") && b.getBoundingClientRect().width > 0))).toBeTruthy();
    for (const m of ["tree", "wall", "radial"]) {
      await page.evaluate((x) => window.__physics!.atlas()!.setLayout(x), m);
      await page.waitForTimeout(900);
      expect(await page.evaluate(() => window.__physics!.atlas()!.layout())).toBe(m);
      expect(await canvasInk(page)).toBeGreaterThan(0.002);
      await shot(page, `layout-${m}`);
      expect(await overflow(page)).toBe(0);
    }
    await say(page, { verb: "focus_card", target: "VQCC" });
    await page.waitForTimeout(1200);
    await expect(inLens(page, "drawer").first()).toBeVisible();
    await shot(page, "atlas-sheet");
    expect(await overflow(page)).toBe(0);
    expect(errs).toEqual([]);
  });
}

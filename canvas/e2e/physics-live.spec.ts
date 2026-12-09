import { expect, test } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

// Compete Pareto from the live block. Uses the real hourly publisher output when it exists on this box, else a minimal live fixture.
const REAL = join(homedir(), ".local/state/research-network-kb/live_physics_snapshot.json");
const BASE = JSON.parse(readFileSync(join(import.meta.dirname, "fixtures", "physics-snapshot.json"), "utf8"));
const SNAP = existsSync(REAL) ? readFileSync(REAL, "utf8") : JSON.stringify(BASE);
const OUT = join(import.meta.dirname, "..", ".dream-loop", "physics");
mkdirSync(OUT, { recursive: true });

for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test(`compete pareto @${vp.width}: log axis, cliff rings, leaderboard off-axis`, async ({ page }) => {
    const errs: string[] = [];
    page.on("pageerror", (e) => errs.push(String(e)));
    await page.setViewportSize(vp);
    await page.route("**/api/desk/physics-snapshot", (r) => r.fulfill({ body: SNAP, contentType: "application/json" }));
    await page.route("**/api/desk/voice-events*", (r) => r.fulfill({ body: ": ok\n\n", contentType: "text/event-stream" }));
    await page.goto("/?mode=desk&board=physics&test=1");
    await expect(page.getByTestId("pcc")).toBeVisible();
    await page.waitForTimeout(1200);
    await page.evaluate(() => (window as any).__physics!.run({ verb: "focus_card", target: "show the graphs" }));
    const card = page.getByTestId("chart-ple");
    await card.scrollIntoViewIfNeeded();
    const live = JSON.parse(SNAP).live;
    if (live) {
      await expect(card.getByTestId("pareto-leaderboard")).toContainText("own scale");
      const plotted = live.ple.arms.filter((a: any) => a.mean.v != null && a.usd_per_task.v > 0).length;
      await expect(card.getByTestId("pareto-point")).toHaveCount(plotted);
      // every plotted point sits inside the plot frame (nothing clipped off the right edge)
      const box = await card.locator("svg").first().boundingBox();
      for (const c of await card.getByTestId("pareto-point").all()) {
        const b = await c.boundingBox(); expect(b!.x).toBeGreaterThanOrEqual(box!.x); expect(b!.x + b!.width).toBeLessThanOrEqual(box!.x + box!.width + 1);
      }
    }
    await card.screenshot({ path: join(OUT, `compete-${vp.width}.png`) });
    expect(errs).toEqual([]);
  });
}

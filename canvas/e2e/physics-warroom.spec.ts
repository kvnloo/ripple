import { expect, test } from "@playwright/test";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const REAL = join(homedir(), ".local/state/research-network-kb/live_physics_snapshot.json");
const BASE = JSON.parse(readFileSync(join(import.meta.dirname, "fixtures", "physics-snapshot.json"), "utf8"));
const SNAP = existsSync(REAL) ? readFileSync(REAL, "utf8") : JSON.stringify(BASE);
const OUT = join(import.meta.dirname, "..", ".dream-loop", "physics");
mkdirSync(OUT, { recursive: true });

for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  for (const [tabName, id] of [["War Room", "warroom-lens"], ["Arena", "singularity-lens"]] as const) {
    test(`${tabName} @${vp.width}: renders live data, no console errors, no horizontal overflow`, async ({ page }) => {
      const errs: string[] = [];
      page.on("pageerror", (e) => errs.push(String(e)));
      page.on("console", (m) => { if (m.type() === "error" && !/WebGL|GPU|swiftshader/i.test(m.text())) errs.push(m.text()); });
      await page.setViewportSize(vp);
      await page.route("**/api/desk/physics-snapshot", (r) => r.fulfill({ body: SNAP, contentType: "application/json" }));
      await page.route("**/api/desk/voice-events*", (r) => r.fulfill({ body: ": ok\n\n", contentType: "text/event-stream" }));
      await page.goto("/?mode=desk&board=physics&test=1");
      await expect(page.getByTestId("pcc")).toBeVisible();
      await page.waitForTimeout(800);
      await page.getByRole("tab", { name: tabName }).click();
      await expect(page.getByTestId(id)).toBeVisible();
      await page.waitForTimeout(1500);
      const live = JSON.parse(SNAP).live;
      if (live && id === "warroom-lens") {
        await expect(page.getByTestId("wr-vm-row")).toHaveCount(live.cost.vms.length);
        await expect(page.getByTestId("wr-task")).toHaveCount(live.ple.tasks.length);
        await page.getByTestId("wr-vm-row").first().click();
        await expect(page.getByTestId("wr-vm-detail")).toBeVisible();
        await page.getByTestId("wr-sort-name").click();
        await expect(page.getByTestId("wr-vm-row").first()).toBeVisible();
        const body = await page.getByTestId(id).innerText();
        expect(body).not.toMatch(/\bNaN\b|undefined|\$0\.00\/task/);
      }
      if (id === "singularity-lens") {
        const body = await page.getByTestId(id).innerText();
        expect(body).not.toMatch(/0\.856|0\.8801|3\/15|PNANO|Wind Diaphragm|Hidden-56|\bNaN\b/);
      }
      const ov = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(ov).toBeLessThanOrEqual(1);
      await page.screenshot({ path: join(OUT, `${id}-${vp.width}.png`) });
      expect(errs).toEqual([]);
    });
  }
}

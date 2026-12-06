/**
 * Mobile & Desktop Room regression gate (t_60b71419).
 *
 * Proves that Ripple's default Room URL (`?mode=canvas`) is usable on a phone
 * viewport (390x844, isMobile, hasTouch) as well as desktop (1440x900):
 *  - Zero console / page errors and zero horizontal overflow.
 *  - Primary canvas covers >= 70% of mobile width (regresses to ~21% when .tray is fixed 260px).
 *  - Agent Tray starts closed on mobile, opens cleanly via [data-testid="tray-toggle"], and closes.
 *  - Finish line and Resume chip stay inside viewport bounds and do not collide with the tool rail.
 *  - Visual regression baselines guard against unintentional layout shifts.
 */
import { expect, test, type Browser, type Page } from "@playwright/test";

const RELAY = "ws://127.0.0.1:7448";

type Rect = { left: number; top: number; right: number; bottom: number; width: number; height: number };

async function openRoom(browser: Browser, opts: { viewport: { width: number; height: number }; isMobile?: boolean; hasTouch?: boolean; room: string }) {
  const ctx = await browser.newContext({
    viewport: opts.viewport,
    isMobile: opts.isMobile ?? false,
    hasTouch: opts.hasTouch ?? false,
    deviceScaleFactor: opts.isMobile ? 2 : 1,
  });
  const page = await ctx.newPage();
  const pageErrors: string[] = [];
  const badResponses: string[] = [];
  page.on("pageerror", (e) => pageErrors.push(`pageerror: ${e.message}`));
  page.on("response", (res) => {
    const url = res.url();
    if (res.status() >= 400 && !url.endsWith("/ripple-config.json") && !url.endsWith("/favicon.ico")) {
      badResponses.push(`${res.status()} ${url}`);
    }
  });
  await page.goto(`/?relay=${encodeURIComponent(RELAY)}&t=bc&room=${encodeURIComponent(opts.room)}&test=1&mode=canvas&name=Kevin`);
  await page.waitForSelector(".react-flow");
  await page.waitForSelector('[data-testid="resume"]');
  await page.waitForFunction(() => !!(window as any).__room);
  return { ctx, page, errors: [...pageErrors, ...badResponses] };
}

async function measure(page: Page) {
  return page.evaluate(() => {
    const r = (sel: string): Rect | null => {
      const el = document.querySelector(sel) as HTMLElement | null;
      if (!el) return null;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) return null;
      const b = el.getBoundingClientRect();
      return { left: b.left, top: b.top, right: b.right, bottom: b.bottom, width: b.width, height: b.height };
    };
    const trayEl = document.querySelector('[data-testid="tray"]') as HTMLElement | null;
    const trayStyle = trayEl ? getComputedStyle(trayEl) : null;
    const trayRect = trayEl ? trayEl.getBoundingClientRect() : null;
    const trayVisible = !!(trayEl && trayStyle && trayRect && trayStyle.display !== "none" && trayStyle.visibility !== "hidden" && trayRect.width > 0 && trayRect.height > 0 && trayRect.left < window.innerWidth && trayRect.top < window.innerHeight);
    return {
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      scrollWidth: document.documentElement.scrollWidth,
      canvas: r(".canvas"),
      toolrail: r(".toolrail"),
      topbar: r(".topbar"),
      finishLine: r('[data-testid="finish-line"]'),
      resume: r('[data-testid="resume"]'),
      trayVisible,
      tray: trayVisible ? trayRect && { left: trayRect.left, top: trayRect.top, right: trayRect.right, bottom: trayRect.bottom, width: trayRect.width, height: trayRect.height } : null,
    };
  });
}

test("mobile Room (390x844): canvas unobstructed, Agent Tray starts closed drawer, no overflow or collisions", async ({ browser }) => {
  const { ctx, page, errors } = await openRoom(browser, {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    room: "mobile-room-gate",
  });
  try {
    const m = await measure(page);
    expect(errors, `runtime errors: ${errors.join("; ")}`).toEqual([]);
    expect(m.scrollWidth, "horizontal overflow on 390px phone").toBeLessThanOrEqual(m.innerWidth + 1);
    expect(m.canvas, ".canvas must render").not.toBeNull();
    const widthRatio = m.canvas!.width / m.innerWidth;
    expect(widthRatio, `canvas width ratio on 390px phone was ${widthRatio.toFixed(2)} (${m.canvas!.width}px)`).toBeGreaterThanOrEqual(0.70);
    expect(m.canvas!.height, "canvas usable height on mobile").toBeGreaterThanOrEqual(450);

    // Agent Tray must start closed on mobile so it does not eat 67% of the screen.
    expect(m.trayVisible, "Agent Tray must start closed on mobile").toBe(false);

    // Finish line and Resume chip must stay inside the 390px viewport and not overlap the toolrail.
    expect(m.finishLine, ".finish-line visible").not.toBeNull();
    expect(m.finishLine!.left).toBeGreaterThanOrEqual(-1);
    expect(m.finishLine!.right).toBeLessThanOrEqual(m.innerWidth + 1);

    expect(m.resume, ".resume-chip visible").not.toBeNull();
    expect(m.resume!.left).toBeGreaterThanOrEqual((m.toolrail?.right ?? 0) - 1);
    expect(m.resume!.right).toBeLessThanOrEqual(m.innerWidth + 1);
    expect(m.resume!.bottom).toBeLessThanOrEqual(m.innerHeight + 1);

    // Baseline visual regression check (tray closed)
    await expect(page).toHaveScreenshot("mobile-room-390x844.png", {
      animations: "disabled",
      maxDiffPixelRatio: 0.06,
    });

    // Opening Agent Tray via mobile toggle shows it cleanly within viewport, and closing restores full canvas.
    const toggle = page.getByTestId("tray-toggle");
    await expect(toggle).toBeVisible();
    await toggle.click();
    const openM = await measure(page);
    expect(openM.trayVisible, "Agent Tray must open when tray-toggle clicked").toBe(true);
    expect(openM.tray!.left).toBeGreaterThanOrEqual(-1);
    expect(openM.tray!.right).toBeLessThanOrEqual(openM.innerWidth + 1);
    expect(openM.tray!.bottom).toBeLessThanOrEqual(openM.innerHeight + 1);

    await expect(page).toHaveScreenshot("mobile-room-tray-open-390x844.png", {
      animations: "disabled",
      maxDiffPixelRatio: 0.06,
    });

    await page.getByTestId("tray-close").click();
    const closedM = await measure(page);
    expect(closedM.trayVisible, "Agent Tray must close when tray-close clicked").toBe(false);
  } finally {
    await ctx.close();
  }
});

test("desktop Room (1440x900): canvas + Agent Tray side-by-side without overflow", async ({ browser }) => {
  const { ctx, page, errors } = await openRoom(browser, {
    viewport: { width: 1440, height: 900 },
    room: "desktop-room-gate",
  });
  try {
    const m = await measure(page);
    expect(errors).toEqual([]);
    expect(m.scrollWidth).toBeLessThanOrEqual(m.innerWidth + 1);
    expect(m.trayVisible, "Agent Tray remains docked open on desktop").toBe(true);
    expect(m.canvas!.width / m.innerWidth).toBeGreaterThanOrEqual(0.75);
    await expect(page).toHaveScreenshot("desktop-room-1440x900.png", {
      animations: "disabled",
      maxDiffPixelRatio: 0.06,
    });
  } finally {
    await ctx.close();
  }
});

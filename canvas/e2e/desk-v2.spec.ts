import { expect, test, type Page } from "@playwright/test";

// Spatial Desk v2: boards, workspaces, launcher, per-kind modes, palette, overview, minimap, groups, live pretotypes.
const DZI = `<Image xmlns="http://schemas.microsoft.com/deepzoom/2008" Format="png" Overlap="1" TileSize="254"><Size Width="4096" Height="4096"/></Image>`;
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkyOn7DwAEHwI/1o5W/gAAAABJRU5ErkJggg==", "base64");
// a stand-in pretotype that speaks ripple.demo/v1, so the strip is tested against the contract, not a particular game
const PRETOTYPE = `<!doctype html><title>p</title><script>
let st={playing:true,speed:5,era:0,cash:0,units:0,t:0,eras:["Money","Dirt"]};
addEventListener("message",e=>{const m=e.data;if(!m||m.type!=="ripple.demo")return;
 if(m.cmd==="pause")st.playing=false;if(m.cmd==="play")st.playing=true;if(m.cmd==="speed")st.speed=m.value;if(m.cmd==="era")st.era=m.value;if(m.cmd==="reset"){st.t=0;st.cash=0;st.era=0}if(m.cmd==="unlock")st.units++;});
setInterval(()=>{if(st.playing){st.t+=.5*st.speed;st.cash+=st.speed}parent.postMessage({type:"ripple.demo.state",v:1,...st},"*")},250);
</script><body style="background:#223">live`;

async function setup(page: Page) {
  await page.route("**/tiles/**", (r) => {
    const u = new URL(r.request().url());
    return u.pathname.endsWith(".dzi") ? r.fulfill({ body: DZI, contentType: "application/xml" }) : r.fulfill({ body: PNG, contentType: "image/png" });
  });
  await page.route("**/pretotypes/**", (r) => r.fulfill({ body: PRETOTYPE, contentType: "text/html" }));
  await page.route("https://api.github.com/**", (r) => r.fulfill({ json: { description: "stub repo", stargazers_count: 7, open_issues_count: 2, default_branch: "main", language: "TypeScript", pushed_at: new Date().toISOString() } }));
}
const desk = (page: Page) => page.evaluate(() => (window as any).__desk.board());
const cam = (page: Page) => page.evaluate(() => (window as any).__desk.camera());

test("pretotypes board: three live pretotypes run in parallel and one strip drives all of them in lockstep", async ({ page }) => {
  await setup(page);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await visit(page, "/?mode=desk&test=1");
  await expect(page.getByTestId("desk")).toHaveAttribute("data-board", "pretotypes");
  await expect(page.locator("iframe[data-testid^=frame-pt-]")).toHaveCount(3);
  const tele = page.getByTestId("demo-telemetry");
  await expect(tele.locator("[data-win]")).toHaveCount(3);
  await expect(tele).toContainText("▶ 5x");
  await page.getByTestId("demo-play").click();
  await expect(tele).toContainText("⏸");
  await page.getByTestId("demo-speed-25").click();
  await expect(tele.locator("[data-win]").filter({ hasText: "25x" })).toHaveCount(3);
  await page.getByTestId("demo-era").selectOption("1");
  await expect(tele.locator("[data-win]").filter({ hasText: "Dirt" })).toHaveCount(3);
  expect(errors).toEqual([]);
});

test("clicking into a pretotype focuses its window and leaves the page playable", async ({ page }) => {
  await setup(page);
  await visit(page, "/?mode=desk&test=1");
  const frame = page.getByTestId("frame-pt-world");
  await expect(frame).toBeVisible();
  await frame.click();
  await expect.poll(async () => (await desk(page)).workspaces[0].focus).toBe("pt-world");
  // the frame itself still takes the pointer: nothing sits over it
  expect(await frame.evaluate((el) => { const r = el.getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === el; })).toBe(true);
});

test("boards: new, rename, duplicate and delete; the switcher lists them and survives reload", async ({ page }) => {
  await setup(page);
  await visit(page, "/?mode=desk&test=1");
  await page.getByTestId("board-menu").click();
  await page.getByTestId("board-new").click();
  await page.getByTestId("prompt-input").fill("Scratch pad");
  await page.getByTestId("prompt-ok").click();
  await expect(page).toHaveURL(/board=scratch-pad/);
  await expect(page.getByTestId("desk")).toHaveAttribute("data-board", "scratch-pad");
  await page.getByTestId("board-menu").click();
  await page.getByTestId("board-rename").click();
  await page.getByTestId("prompt-input").fill("Renamed");
  await page.getByTestId("prompt-ok").click();
  await expect(page.getByTestId("board-select").locator("option:checked")).toHaveText("Renamed");
  await page.getByTestId("board-menu").click();
  await page.getByTestId("board-dup").click();
  await expect(page).toHaveURL(/board=scratch-pad-copy/);
  await expect(page.getByTestId("board-select").locator("option", { hasText: /^Renamed$/ })).toHaveCount(1);
  await expect(page.getByTestId("board-select").locator("option", { hasText: /^Renamed copy$/ })).toHaveCount(1);
  await page.getByTestId("board-menu").click();
  await page.getByTestId("board-delete").click();
  await page.getByTestId("prompt-ok").click();
  await expect(page).not.toHaveURL(/scratch-pad-copy/);
  expect(await page.evaluate(() => localStorage.getItem("ripple.desk.board.scratch-pad-copy"))).toBeNull();
});

test("workspaces: add with a kind and a new project, edit, delete", async ({ page }) => {
  await setup(page);
  await visit(page, "/?mode=desk&board=perf&test=1");
  const n = (await desk(page)).workspaces.length;
  await page.getByTestId("ws-add").click();
  await page.getByTestId("ws-name").fill("Research");
  await page.getByTestId("ws-kind").selectOption("research");
  await page.getByTestId("ws-project").selectOption("+");
  await page.getByTestId("ws-newproject").fill("Moonshot");
  await page.getByTestId("ws-ok").click();
  let b = await desk(page);
  expect(b.workspaces).toHaveLength(n + 1);
  const w = b.workspaces.at(-1);
  expect(w).toMatchObject({ name: "Research", kind: "research" });
  expect(b.projects.find((p: any) => p.id === w.project)?.name).toBe("Moonshot");
  expect(b.active).toBe(w.id);
  await expect(page.getByTestId("research-bar")).toBeVisible();
  await page.getByTestId("ws-edit").click();
  await page.getByTestId("ws-name").fill("Notes");
  await page.getByTestId("ws-kind").selectOption("build");
  await page.getByTestId("ws-ok").click();
  b = await desk(page);
  expect(b.workspaces.at(-1)).toMatchObject({ name: "Notes", kind: "build" });
  await expect(page.getByTestId("build-bar")).toBeVisible();
  await page.getByTestId("ws-edit").click();
  await page.getByTestId("ws-delete").click();
  expect((await desk(page)).workspaces).toHaveLength(n);
});

test("launcher: every kind opens a window in the chosen workspace; kind follows what you type; drop a URL", async ({ page }) => {
  await setup(page);
  await visit(page, "/?mode=desk&board=kinds&test=1");
  const open = async (kind: string, input: string) => {
    await page.getByTestId("open").click();
    await page.getByTestId(`kind-${kind}`).click();
    await page.getByTestId("launch-input").fill(input);
    await page.getByTestId("launch-ok").click();
  };
  const before = Object.keys((await desk(page)).windows).length;
  await open("note", "hello");
  await open("repo", "kvnloo/canvas-wm");
  await open("app", "counter");
  await open("markdown", "# hi");
  await open("code", "const a = 1");
  await open("dzi", "/tiles/x/sheet.dzi");
  await open("video", "/v.mp4");
  await open("image", "/i.png");
  await open("pdf", "/d.pdf");
  await open("glb", "/m.glb");
  await open("audio", "/a.mp3");
  await open("web", "https://example.com/");
  const b = await desk(page);
  expect(Object.keys(b.windows).length).toBe(before + 12);
  expect(Object.values<any>(b.windows).filter((w) => w.props?.app === "counter").length).toBeGreaterThan(0);
  // typing a pyramid url picks dzi without touching the kind buttons
  await page.getByTestId("open").click();
  await page.getByTestId("launch-input").fill("https://x/y/sheet.dzi");
  await expect(page.getByTestId("kind-dzi")).toHaveClass(/on/);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("launcher")).toBeHidden();
  // dropping a URL pre-fills the launcher
  await page.getByTestId("desk").dispatchEvent("drop", { dataTransfer: await page.evaluateHandle(() => { const d = new DataTransfer(); d.setData("text/uri-list", "https://github.com/kvnloo/ripple"); return d; }) });
  await expect(page.getByTestId("kind-repo")).toHaveClass(/on/);
});

test("mouse: a floating window moves and resizes; a tiled window is dragged onto another to swap", async ({ page }) => {
  await setup(page);
  await visit(page, "/?mode=desk&board=perf&test=1");
  await page.evaluate(() => (window as any).__desk.dispatch({ t: "open", win: { id: "fl", kind: "note", title: "float", props: { text: "x" } } }));
  await page.evaluate(() => (window as any).__desk.dispatch({ t: "toggleFloat" }));
  const rect = async () => (await desk(page)).workspaces.find((w: any) => w.floating.fl).floating.fl;
  await page.evaluate(() => (window as any).__desk.dispatch({ t: "view", to: "window" })); await page.waitForTimeout(700);
  const r0 = await rect();
  const bar = page.getByTestId("bar-fl");
  await expect(bar).toBeVisible();
  const bb = (await bar.boundingBox())!;
  await page.mouse.move(bb.x + 20, bb.y + 10);
  await page.mouse.down(); await page.mouse.move(bb.x - 80, bb.y - 50, { steps: 5 }); await page.mouse.up();
  const r1 = await rect();
  expect(r1.x).toBeLessThan(r0.x - 10); expect(r1.y).toBeLessThan(r0.y - 10);
  const grip = (await page.getByTestId("grip-fl").boundingBox())!;
  await page.mouse.move(grip.x + 8, grip.y + 8);
  await page.mouse.down(); await page.mouse.move(grip.x + 68, grip.y + 30, { steps: 5 }); await page.mouse.up();
  const r2 = await rect();
  expect(r2.w).toBeGreaterThan(r1.w + 10); expect(r2.h).toBeGreaterThan(r1.h + 10);
  expect(r2.x).toBe(r1.x);
});

test("tiled swap by dragging a title bar onto another window", async ({ page }) => {
  await setup(page);
  await visit(page, "/?mode=desk&test=1");
  await page.evaluate(() => (window as any).__desk.dispatch({ t: "layout", to: "grid" }));
  const order = async () => (await desk(page)).workspaces[0].order.join(",");
  expect(await order()).toBe("pt-clay,pt-atelier,pt-world");
  const a = (await page.getByTestId("bar-pt-clay").boundingBox())!, b = (await page.getByTestId("bar-pt-atelier").boundingBox())!;
  await page.mouse.move(a.x + 40, a.y + 10);
  await page.mouse.down(); await page.mouse.move(b.x + 60, b.y + 100, { steps: 8 }); await page.mouse.up();
  await expect.poll(order).toBe("pt-atelier,pt-clay,pt-world");
});

test("review workspace: compare lock links sheets, pick/ink are saved and emit ripple.review/v1", async ({ page }) => {
  await setup(page);
  await visit(page, "/?mode=desk&board=dirt-to-ai&test=1");
  await expect(page.getByTestId("review-bar")).toBeVisible();
  await page.evaluate(() => (window as any).__desk.dispatch({ t: "view", to: "workspace" }));
  await page.waitForTimeout(600);
  // zoom the sheet under the pointer: all sheets share the view while locked
  const bar = (await page.getByTestId("bar-style-A").boundingBox())!;
  await page.mouse.move(bar.x + bar.width / 2, bar.y + 100);
  await page.mouse.wheel(0, -400);
  await expect.poll(() => page.evaluate(() => Object.keys((window as any).__desk.views()).length)).toBeGreaterThan(0);
  let v = await page.evaluate(() => (window as any).__desk.views());
  expect(Object.values<any>(v)[0].z).toBeGreaterThan(1);
  await page.getByTestId("compare-lock").click();
  await expect(page.getByTestId("compare-lock")).toHaveAttribute("aria-pressed", "false");
  // pick
  const events = await page.evaluateHandle(() => { const a: any[] = []; window.addEventListener("ripple.review", (e) => a.push((e as CustomEvent).detail)); return a; });
  await page.getByTestId("pick-approve").click();
  await expect(page.getByTestId("pick-approve")).toHaveAttribute("aria-pressed", "true");
  expect(await events.evaluate((a) => a[0])).toMatchObject({ type: "ripple.review", v: 1, event_type: "decision_pick" });
  // ink
  await page.getByTestId("ink-toggle").click();
  const ink = page.getByTestId("ink").first();
  const ib = (await ink.boundingBox())!;
  await page.mouse.move(ib.x + 40, ib.y + 40); await page.mouse.down(); await page.mouse.move(ib.x + 120, ib.y + 90, { steps: 6 }); await page.mouse.up();
  await expect(ink.locator("path")).toHaveCount(1);
  await page.reload();
  await expect(page.getByTestId("pick-approve")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("ink").first().locator("path")).toHaveCount(1);
});

test("media workspace: one transport, mute and live stats for every video", async ({ page }) => {
  await setup(page);
  await page.route("**/v.mp4", (r) => r.fulfill({ status: 404 }));
  await visit(page, "/?mode=desk&board=perf&test=1");
  await page.evaluate(() => { const d = (window as any).__desk; d.dispatch({ t: "newWorkspace", id: "mw", name: "m", kind: "media" }); });
  await expect(page.getByTestId("media-bar")).toBeVisible();
  await expect(page.getByTestId("tile-stats")).toContainText("tiles drawn");
  await page.getByTestId("media-mute").click();
  await expect(page.getByTestId("media-mute")).toHaveAttribute("aria-pressed", "false");
  await page.getByTestId("media-play").click();
  await expect(page.getByTestId("media-play")).toContainText("Play all");
});

test("build workspace: quick-focus switcher focuses and fits; research clips a window into a linked note", async ({ page }) => {
  await setup(page);
  await visit(page, "/?mode=desk&board=kinds&test=1");
  await page.getByTestId("ws-ws-build").click();
  await expect(page.getByTestId("build-bar")).toBeVisible();
  await page.getByTestId("qf-b-repo").click();
  expect((await desk(page)).workspaces.find((w: any) => w.id === "ws-build").focus).toBe("b-repo");
  await page.getByTestId("ws-ws-research").click();
  await expect(page.getByTestId("research-bar")).toBeVisible();
  await page.getByTestId("clip").click();
  await expect(page.getByTestId("clips")).toContainText("1 linked note");
  const b = await desk(page);
  const note = Object.values<any>(b.windows).find((w) => w.props?.from);
  expect(note.kind).toBe("note");
  expect(note.props.text).toContain("—");
});

test("app window: the MCP App host mounts, and says so honestly without a sandbox origin", async ({ page }) => {
  await setup(page);
  await visit(page, "/?mode=desk&board=kinds&test=1");
  const app = page.getByTestId("app-counter");
  await page.getByTestId("ws-ws-build").click();
  await expect(app).toBeVisible();
  await expect(app).toHaveAttribute("data-sandbox", /none|ready|probing/);
  await page.getByTestId("qf-b-repo").click();
  await expect(page.getByTestId("repo-card")).toContainText("stub repo");
});

test("palette: type to find glides the camera, Enter lands, Esc restores the exact view", async ({ page }) => {
  await setup(page);
  await visit(page, "/?mode=desk&test=1");
  await page.waitForTimeout(500);
  const before = await cam(page);
  const beforeBoard = await desk(page);
  await page.keyboard.press("Alt+Space");
  await expect(page.getByTestId("palette")).toBeVisible();
  await page.getByTestId("palette-input").fill("style C");
  await expect(page.getByTestId("hit-window-style-C")).toBeVisible();
  await expect.poll(async () => (await cam(page)).zoom, { timeout: 4000 }).not.toBe(before.zoom);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("palette")).toBeHidden();
  await expect.poll(async () => JSON.stringify(await cam(page))).toBe(JSON.stringify(before));
  expect((await desk(page)).active).toBe(beforeBoard.active);
  // land
  await page.keyboard.press("Meta+KeyK");
  await page.getByTestId("palette-input").fill("style C");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("palette")).toBeHidden();
  await expect.poll(async () => (await desk(page)).windows["style-C"] && (await desk(page)).workspaces.find((w: any) => w.order.includes("style-C")).focus).toBe("style-C");
  // Ctrl+Meta+G also opens it
  await page.keyboard.press("Control+Meta+KeyG");
  await expect(page.getByTestId("palette")).toBeVisible();
  await page.keyboard.press("Escape");
});

test("Alt+O: overview, then Alt+O again returns to the exact camera, workspace and focus", async ({ page }) => {
  await setup(page);
  await visit(page, "/?mode=desk&test=1");
  await page.waitForTimeout(500);
  await page.keyboard.press("Alt+KeyL");
  await page.waitForTimeout(500);
  const b0 = await desk(page);
  await page.keyboard.press("Alt+KeyO");
  await expect.poll(async () => (await cam(page)).zoom).toBeLessThan(b0.camera.zoom * 0.8);
  await page.keyboard.press("Alt+KeyO");
  await expect.poll(async () => JSON.stringify(await cam(page))).toBe(JSON.stringify(b0.camera));
  const b1 = await desk(page);
  expect(b1.active).toBe(b0.active);
  expect(b1.workspaces.map((w: any) => w.focus)).toEqual(b0.workspaces.map((w: any) => w.focus));
});

test("minimap: shows every workspace and the viewport; click jumps there", async ({ page }) => {
  await setup(page);
  await visit(page, "/?mode=desk&test=1");
  const mm = page.getByTestId("minimap");
  await expect(mm).toBeVisible();
  const n = (await desk(page)).workspaces.length;
  await expect(mm.locator("rect[data-mm]")).toHaveCount(n);
  const before = await cam(page);
  const last = (await mm.locator("rect[data-mm]").last().boundingBox())!;
  await page.mouse.click(last.x + last.width / 2, last.y + last.height / 2);
  await expect.poll(async () => (await cam(page)).x).toBeGreaterThan(before.x + 500);
  await page.getByTestId("minimap-toggle").click();
  await expect(mm).toBeHidden();
});

test("window groups: toggle groups the focused window with its neighbour, the badge shows, [ ] cycles", async ({ page }) => {
  await setup(page);
  await visit(page, "/?mode=desk&test=1");
  await page.getByTestId("group").click();
  await expect(page.getByTestId("group")).toContainText("Group 1/2");
  const g = async () => (await desk(page)).workspaces[0].groups[0];
  const a0 = (await g()).active;
  await page.getByTestId("group-next").click();
  expect((await g()).active).not.toBe(a0);
  await page.keyboard.press("Alt+Shift+BracketLeft");
  expect((await g()).active).toBe(a0);
  await page.getByTestId("group").click();
  expect((await desk(page)).workspaces[0].groups).toHaveLength(0);
});

test("mode switcher links Desk, Room and Dock", async ({ page }) => {
  await setup(page);
  await visit(page, "/?mode=desk&test=1");
  await expect(page.getByTestId("mode-dock")).toHaveAttribute("href", /mode=dock/);
  await expect(page.getByTestId("mode-room")).toBeVisible();
});

test("mobile: the demo strip and the bar never overlap", async ({ page }) => {
  await setup(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await visit(page, "/?mode=desk&test=1");
  await expect(page.getByTestId("demo-strip")).toBeVisible();
  const s = (await page.getByTestId("demo-strip").boundingBox())!, b = (await page.getByTestId("bar").boundingBox())!;
  expect(s.y + s.height).toBeLessThanOrEqual(b.y + 1);
  expect(b.y + b.height).toBeLessThanOrEqual(844 + 1);
});

async function visit(page: Page, url: string) {
  await page.goto(url);
  await page.waitForFunction(() => (window as any).__desk);
}

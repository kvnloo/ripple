import { newBoard, run, type Board, type Command, type Win } from "@kvnloo/canvas-wm";

/** Where the private Dirt-to-AI pyramids are served from: `bin/ripple-review --assets dirt-to-ai=<clone of kvnloo/dirt-to-ai-assets>`. */
export const DIRT_STYLES = ["A", "B", "C", "D", "E"] as const;
const PAGES = "https://kvnloo.github.io/quackles-assets";
export const QUACKLES = ["blue", "dark", "day", "night", "white", "mushroom"] as const;

const dzi = (id: string, title: string, src: string): Win => ({ id, kind: "dzi", title, src });
const open = (win: Win): Command => ({ t: "open", win });

/** The first deliverable: the five Dirt-to-AI style sheets as one tiled workspace, plus a notes workspace. */
export function dirtToAi(): Board {
  let b = newBoard("dirt-to-ai", "Dirt to AI");
  b = run(b, [
    { t: "renameWorkspace", name: "style sheets", kind: "review" },
    { t: "layout", to: "grid" },
    ...DIRT_STYLES.map((s) => open(dzi(`style-${s}`, `Style ${s}`, `/tiles/dirt-to-ai/styles/${s}/sheet.dzi`))),
    { t: "newWorkspace", id: "ws-notes", name: "process", kind: "research", layout: "master-stack" },
    open({ id: "note-1", kind: "note", title: "Round 0", props: { text: "Five style sheets, 7524x5016 each (37.7 MP, native 1254 px cells). DZI WebP pyramids, tile 254, overlap 1. Zoom into any sheet: only the tiles on screen are loaded." } }),
    open({ id: "repo-assets", kind: "repo", title: "dirt-to-ai-assets", src: "kvnloo/dirt-to-ai-assets" }),
    open({ id: "repo-artifacts", kind: "repo", title: "dirt-to-ai-artifacts", src: "kvnloo/dirt-to-ai-artifacts" }),
    { t: "goto", ws: 1 },
    { t: "focus", to: { id: "style-A" } },
    { t: "view", to: "workspace" },
  ]);
  return { ...b, projects: [{ id: "dirt-to-ai", name: "Dirt to AI", repo: "kvnloo/dirt-to-ai-assets" }] };
}

/** Fallback demo while a private pyramid is not available: quackles-assets' 1 GP pyramids (25820x38730), straight from Pages. */
export function quackles(): Board {
  let b = newBoard("quackles", "Quackles");
  b = run(b, [
    { t: "renameWorkspace", name: "1 GP", kind: "media" },
    { t: "layout", to: "grid" },
    ...QUACKLES.map((v) => open(dzi(`q-${v}`, `Quackles ${v}`, `${PAGES}/${v}/p0000000/gp/source.dzi`))),
    { t: "view", to: "workspace" },
  ]);
  return b;
}

/** Perf board: five 1-gigapixel pyramids (5 GP) and one 8K video in one grid. */
export function perf(video = "/tiles/perf/8k.mp4"): Board {
  let b = newBoard("perf", "Perf: 5 pyramids + 8K");
  b = run(b, [
    { t: "renameWorkspace", name: "perf", kind: "media" },
    { t: "layout", to: "grid" },
    ...QUACKLES.slice(0, 5).map((v) => open(dzi(`q-${v}`, `Quackles ${v}`, `${PAGES}/${v}/p0000000/gp/source.dzi`))),
    open({ id: "v8k", kind: "video", title: "8K 7680x4320", src: video, props: { poster: `${video}.jpg` } }),
    { t: "view", to: "workspace" },
  ]);
  return b;
}

export const SEEDS: Record<string, () => Board> = { "dirt-to-ai": dirtToAi, quackles, perf: () => perf() };

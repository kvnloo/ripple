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

/** Same-origin on purpose: `/pretotypes/` is staged next to the desk (scripts/deploy_desk.sh, `--assets pretotypes=<dir>`), so private hosts need no cross-origin cookies. */
export const PRETOTYPES = [
  { id: "pt-clay", p: "clay", title: "Pretotype 1: Claymation Diorama" },
  { id: "pt-atelier", p: "atelier", title: "Pretotype 2: Tactile Hardware Atelier" },
  { id: "pt-world", p: "world", title: "Pretotype 3: Painterly Living World" },
] as const;
export const pretotypeUrl = (p: string, speed = 5) => `/pretotypes/?p=${p}&demo=1&speed=${speed}`;

const GLB_SAMPLE = "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/Duck/glTF-Binary/Duck.glb";
const MD_SAMPLE = "# Spatial desk\n\nA **tiling window manager** on an *infinite canvas*. Boards hold workspaces; each workspace has a layout and a kind.\n\n- `review`: compare and pick\n- `media`: transport and stats\n- `build`: apps and repos\n\n> Alt+O is overview, Alt+Space finds anything.\n\n[ripple](https://github.com/kvnloo/ripple)";
const CODE_SAMPLE = "// the whole model: a board is data\nexport function run(b: Board, cmds: Command[]): Board {\n  return cmds.reduce((acc, c) => reduce(acc, c), b); // no side effects\n}";

/** The featured board: three live game pretotypes in parallel (demo mode, one control strip), the style sheets, and one of every asset kind. */
export function pretotypes(): Board {
  let b = newBoard("pretotypes", "Pretotypes");
  b = run(b, [
    { t: "renameWorkspace", name: "3 live pretotypes", kind: "review" },
    { t: "layout", to: "columns" },
    ...PRETOTYPES.map((x): Command => open({ id: x.id, kind: "web", title: x.title, src: pretotypeUrl(x.p), props: { demo: true } })),
    { t: "newWorkspace", id: "ws-sheets", name: "style sheets", kind: "review", layout: "grid" },
    ...DIRT_STYLES.map((s) => open(dzi(`style-${s}`, `Style ${s}`, `/tiles/dirt-to-ai/styles/${s}/sheet.dzi`))),
    { t: "newWorkspace", id: "ws-media", name: "all media & apps", kind: "media", layout: "grid" },
    open({ id: "m-glb", kind: "glb", title: "3D (GLB)", src: GLB_SAMPLE }),
    open({ id: "m-md", kind: "markdown", title: "Markdown", props: { text: MD_SAMPLE } }),
    open({ id: "m-code", kind: "code", title: "Code", props: { text: CODE_SAMPLE, lang: "ts" } }),
    open({ id: "m-repo", kind: "repo", title: "kvnloo/ripple", src: "kvnloo/ripple" }),
    { t: "goto", ws: 1 },
    { t: "view", to: "workspace" },
  ]);
  // `columns` gives each column weight x half the frame: 2/3 makes three columns fill the frame exactly
  const workspaces = b.workspaces.map((w) => (w.id === b.workspaces[0]!.id ? { ...w, weights: Object.fromEntries(PRETOTYPES.map((x) => [x.id, 2 / 3])) } : w));
  return { ...b, workspaces, projects: [{ id: "dirt-to-ai", name: "Dirt to AI", repo: "kvnloo/idle-clicker" }] };
}

/** Kevin's hyper-personalized live Command HQ: 5 tiling workspaces backed by live T3 Code, Hermes, Kanban, PRs, and Ripple boards. */
export function hq(): Board {
  let b = newBoard("hq", "Kevin · Command HQ");
  b = run(b, [
    { t: "renameWorkspace", name: "Finish Line", kind: "build" },
    { t: "layout", to: "master-stack" },
    open({ id: "hq-finish", kind: "note", title: "Needs You · Finish Line", props: { hqView: "finish-line" } }),
    open({ id: "hq-pulse", kind: "note", title: "Live Pulse Right Now", props: { hqView: "pulse" } }),
    { t: "newWorkspace", id: "ws-streams", name: "Streams", kind: "research", layout: "grid" },
    open({ id: "hq-streams", kind: "note", title: "6 Product Streams", props: { hqView: "streams" } }),
    { t: "newWorkspace", id: "ws-chats", name: "Chats", kind: "research", layout: "master-stack" },
    open({ id: "hq-inbox", kind: "note", title: "Unified T3 + Hermes Feed", props: { hqView: "inbox" } }),
    open({ id: "hq-reader", kind: "note", title: "Live Transcript & Follow-Up", props: { hqView: "reader" } }),
    { t: "newWorkspace", id: "ws-shipyard", name: "PRs", kind: "review", layout: "grid" },
    open({ id: "hq-shipyard", kind: "note", title: "PR Shipyard · Open Across Repos", props: { hqView: "shipyard" } }),
    { t: "newWorkspace", id: "ws-boards", name: "Boards", kind: "media", layout: "grid" },
    open({ id: "hq-boards", kind: "note", title: "Spatial Boards & Captures", props: { hqView: "boards" } }),
    { t: "goto", ws: 1 },
    { t: "focus", to: { id: "hq-finish" } },
    { t: "view", to: "workspace" },
  ]);
  return b;
}

/** Ripple × Taku OS × Orbitals × Elements: 5 spatial workspaces in Taku Pearl light-glass. */
export function taku(): Board {
  let b = newBoard("taku", "Taku × Ripple · Orbitals");
  b = run(b, [
    { t: "renameWorkspace", name: "Feed & Orbitals", kind: "build" },
    { t: "layout", to: "master-stack" },
    open({ id: "taku-feed", kind: "note", title: "Taku Feed · Morning Brief", props: { takuView: "feed" } }),
    open({ id: "taku-orbitals", kind: "note", title: "Orbitals · Multi-Model Voice Call", props: { takuView: "orbitals" } }),

    { t: "newWorkspace", id: "ws-monitors", name: "Virtual Monitors", kind: "media", layout: "grid" },
    open({ id: "taku-mirror-2", kind: "note", title: "Display 2 · X DM Draft", props: { takuView: "mirror", slotKey: "display-2" } }),
    open({ id: "taku-mirror-3", kind: "note", title: "Display 3 · PR #89 CI", props: { takuView: "mirror", slotKey: "display-3" } }),
    open({ id: "taku-mirror-4", kind: "note", title: "Display 4 · Flight + Calendar", props: { takuView: "mirror", slotKey: "display-4" } }),
    open({ id: "taku-mirror-5", kind: "note", title: "Display 5 · UIAutomator2 Action", props: { takuView: "mirror", slotKey: "display-5" } }),
    open({ id: "taku-mirror-6", kind: "note", title: "Display 6 · Elements Build", props: { takuView: "mirror", slotKey: "display-6" } }),
    open({ id: "taku-mirror-7", kind: "note", title: "Display 7 · Warp TV Ad-Mute", props: { takuView: "mirror", slotKey: "display-7" } }),

    { t: "newWorkspace", id: "ws-elements", name: "Elements Brain & AODL", kind: "research", layout: "master-stack" },
    open({ id: "taku-elements", kind: "note", title: "Elements Brain · TypeSafe Jev & BYO", props: { takuView: "elements" } }),
    open({ id: "taku-aodl", kind: "note", title: "AODL · 15 Topologies + C(RAID)", props: { takuView: "aodl" } }),

    { t: "newWorkspace", id: "ws-ink", name: "S-Pen & Voice", kind: "review", layout: "master-stack" },
    open({ id: "taku-ink", kind: "note", title: "S-Pen Ink · ripple.review/v1", props: { takuView: "ink" } }),

    { t: "newWorkspace", id: "ws-tailnet", name: "Tailnet Mesh", kind: "research", layout: "grid" },
    open({ id: "taku-tailnet", kind: "note", title: "Tailnet Mesh · Multi-Canvas Sync", props: { takuView: "tailnet" } }),

    { t: "goto", ws: 1 },
    { t: "focus", to: { id: "taku-orbitals" } },
    { t: "view", to: "workspace" },
  ]);
  // Give Feed a crisp phone-like column width (36%) and Orbitals generous wide-panel room (64%),
  // and give Elements Brain 38% alongside the 15-topology AODL periodic table (62%).
  const workspaces = b.workspaces.map((w) => {
    if (w.id === "ws1") return { ...w, ratio: 0.36 };
    if (w.id === "ws-elements") return { ...w, ratio: 0.38 };
    return w;
  });
  return { ...b, workspaces };
}

/** Learn the physics: five deterministic fframes films (illinois-physics-lean/course-films). Served by `bin/ripple-review --assets physics-course=<dir with the mp4 + .jpg posters>`. */
export const COURSE = [
  { id: "c0", f: "0-the-physics-path", title: "0 · The physics path: how to learn from these films" },
  { id: "c1", f: "1-motion-and-force", title: "1 · Motion & force (Q1–Q4)" },
  { id: "c2", f: "2-energy-and-oscillation", title: "2 · Energy & oscillation (Q5–Q8)" },
  { id: "c3", f: "3-fields-light-quanta", title: "3 · Fields, light & quanta (Q9–Q12)" },
  { id: "c4", f: "4-where-proofs-break", title: "4 · Where proofs break: Gödel loop + 3 Physlib bugs" },
] as const;
export function physicsCourse(): Board {
  let b = newBoard("physics-course", "Physics course");
  const film = (x: (typeof COURSE)[number]) => open({ id: x.id, kind: "video", title: x.title, src: `/tiles/physics-course/${x.f}.mp4`, props: { lesson: true, poster: `/tiles/physics-course/${x.f}.mp4.jpg` } });
  b = run(b, [
    { t: "renameWorkspace", name: "start here", kind: "media" },
    { t: "layout", to: "master-stack" },
    film(COURSE[0]),
    open({ id: "c-note", kind: "note", title: "How to use this board", props: { text: "Watch film 0 first. Then 1 to 3 in order: each question runs Predict, Watch, Prove, Break it. Pause on the ring and say your answer out loud. Film 4 shows where a proof's setup, not its logic, is the weak point. Source: illinois-physics-lean/course-films." } }),
    { t: "newWorkspace", id: "ws-ch", name: "chapters 1–3", kind: "media", layout: "columns" },
    ...COURSE.slice(1, 4).map(film),
    { t: "newWorkspace", id: "ws-break", name: "where proofs break", kind: "media", layout: "master-stack" },
    film(COURSE[4]),
    { t: "goto", ws: 1 },
    { t: "focus", to: { id: "c0" } },
    { t: "view", to: "workspace" },
  ]);
  return b;
}

export const SEEDS: Record<string, () => Board> = { "physics-course": physicsCourse, taku, hq, pretotypes, "dirt-to-ai": dirtToAi, quackles, perf: () => perf() };

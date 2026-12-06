# Desk stack decisions (first pass; research labelled, not all verified)

Evidence: `perf/BENCH.md`. Measured: on the Studio the desk with 3 live games pans/zooms at ~95-118 fps with 0 layouts and 0 long tasks.
The cost is GPU-process compositing of three cross-origin game iframes, which no desk-side code controls.

## Per layer

| layer | what we use | why / cost | alternative | verdict |
|---|---|---|---|---|
| server | TypeScript on bun | serves canvas, boards, tiles; idle cost ~0; not on the frame path | Rust | keep |
| canvas front end | TS + React, DOM windows under one `will-change: transform` world, 2D canvas for tiles | transform-only motion, 0 layout during pan; 14 layers | WebGPU/OffscreenCanvas | keep; no measured main-thread problem to solve |
| window manager | canvas-wm (TS, pure reducer + layouts) | tiny, unit-tested, shared by desk and tests | none needed | keep; fixed columns width bug here |
| storage | SQLite / JSON boards | not on the frame path | - | keep |
| gigapixel | DZI WebP pyramids, visible tiles only | earlier run 100-117 fps | - | keep |
| video | `<video>` poster until on-screen | earlier run 8K at 100+ fps | - | keep |

## Native app on GPUI?

Short answer: **no, not for this problem.** Inferred from search snippets, not yet a spike:
- GPUI draws its own UI; it has no embedded web engine. `gpui-webview` (longbridge/gpui-kit) wraps Wry as an OS child view and is labelled experimental; the native view sits above GPUI content and overlays freeze it (per its docs). The three games are web pages, so a native build still runs them in a WebView: the same WebKit/Chromium compositing cost, plus we lose phone access over the tailnet (the phone uses the web build today).
- The bottleneck measured is the games' own iframes. A native shell does not make them cheaper.
- Peers: Tauri v2 = same webview (child webviews need the `unstable` feature); Makepad has a WebView widget, Makepad 2.0 changed its DSL; Servo is at 0.8 (embeddable, young); Blitz/Dioxus Native is pre-alpha; Electron = Chromium, equivalent to what we measure now.
- Licences (AGENTS.md needs MIT/Apache/BSD/ISC) not yet checked per crate.

Revisit native only if a real-phone run shows the web desk cannot hold the target; then spike Tauri v2 (reuses this front end) before anything else. No rewrite without Kevin's go.

## What would actually help (hypotheses, untested)

Freeze or snapshot unfocused game iframes (A1 showed hiding tiny ones is not enough on its own at this size), lower DPR for unfocused windows, and ask the games for a `?paused`/low-rate mode. Needs the 4x-CPU/real-phone arm first.

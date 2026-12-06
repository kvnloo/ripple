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

Short answer: **no, not for this problem.** Facts below marked (primary) were read from crates.io / GitHub APIs and READMEs on 2026-12-06; the rest is inference. **No spike was run**: GPUI needs the Xcode Metal toolchain, and `xcrun -f metal` fails on this Mac. A wgpu spike would not need it but was not built.

Primary facts:
| project | version, date | licence | notes |
|---|---|---|---|
| gpui (Zed) | 0.2.2, crates.io update 2026-10-30 | Apache-2.0 | Zed itself (v1.31.0, 2026-12-02) is `NOASSERTION` on GitHub; use the crate, not the app |
| gpui-component / gpui-webview (longbridge) | 0.12.0, 2026-11-30 | Apache-2.0 | webview = Wry; macOS WKWebView; Windows overlays not supported; Linux Wayland unsupported; "experimental" |
| wry (Tauri) | 0.58.2, 2026-11-26 | Apache-2.0 OR MIT | OS webview, same engine as Safari on macOS |
| tauri | 3.0.0-alpha.6 (v2 stable line) | Apache-2.0 | |
| wgpu | 31.0.1, 2026-12-05 | MIT OR Apache-2.0 | |
| Makepad | widgets 1.0.0, last published 2025-05 | MIT OR Apache-2.0 | repo pushed 2026-12-04 |
| Iced | 0.14.0, 2025-12-07 | MIT | |
| Slint | 1.19.1, 2026-11-24 | `NOASSERTION` (GPL/royalty-free/commercial) | check before use |
| egui | 0.38.0, 2026-12-01 | Apache-2.0 | |
| Servo | 0.8.0, 2026-11-09 | MPL-2.0 | fails the AGENTS.md licence rule |
| Blitz | 0.3.0-beta.6 | MIT OR Apache-2.0 | beta |
| Electron | 45.6.1 | MIT | Chromium |

What it implies: the measured lag is WebKit compositing three web iframes at 2x (BENCH.md). On macOS every native option here (GPUI + gpui-webview, Tauri, Wry) hosts those games in the same WKWebView engine, so the slow path does not go away; Electron/CEF would swap in Chromium, which already measures fine, and that is a far cheaper experiment (open the desk in Chrome) than a rewrite. Phone access is lost with a native shell.

Original first-pass notes:
- GPUI draws its own UI; it has no embedded web engine. `gpui-webview` (longbridge/gpui-kit) wraps Wry as an OS child view and is labelled experimental; the native view sits above GPUI content and overlays freeze it (per its docs). The three games are web pages, so a native build still runs them in a WebView: the same WebKit/Chromium compositing cost, plus we lose phone access over the tailnet (the phone uses the web build today).
- The bottleneck measured is the games' own iframes. A native shell does not make them cheaper.
- Peers: Tauri v2 = same webview (child webviews need the `unstable` feature); Makepad has a WebView widget, Makepad 2.0 changed its DSL; Servo is at 0.8 (embeddable, young); Blitz/Dioxus Native is pre-alpha; Electron = Chromium, equivalent to what we measure now.
- Licences (AGENTS.md needs MIT/Apache/BSD/ISC) not yet checked per crate.

Revisit native only if a real-phone run shows the web desk cannot hold the target; then spike Tauri v2 (reuses this front end) before anything else. No rewrite without Kevin's go.

## What would actually help (hypotheses, untested)

Superseded by measurement (BENCH.md): the lag Kevin saw is Safari-engine at DPR 2 with 3 live iframes (bimodal ~10 fps), not Chromium. Tried and rejected there: per-window layers, no world `will-change`, game-side rAF rate hint. Next, in order: (1) reproduce in real Safari (not Playwright WebKit) and bisect with 1, 2, 3 iframes and overview vs fit; (2) try one live iframe (focused) with the others shown as a click-to-activate poster (cross-origin frames cannot be bitmap-snapshotted by the desk, so the games must supply a poster URL or the desk must hide them); (3) a DPR 1 render for iframes (CSS zoom/transform tricks do not change the iframe backing scale, so this needs the games to cap their canvas DPR, as `ux.js` already does at 2). A hint the games honour only matters once (1) shows which cost it reduces.

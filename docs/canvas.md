# Ripple canvas: one object, two sizes

Ripple is the ephemeral canvas. The **dock** is what Dash mounts beside the composer. The **canvas** is the infinite multiplayer Room (2–6 people, each with their own Hermes agent). They are the same object at two zoom levels, over one room session.

Code: `canvas/src/ripple/` (`Ripple.tsx`, `Dock.tsx`, `zoom.ts`, `events.ts`, `boot.ts`). Contract: [CONTRACT.md](CONTRACT.md) (v1). Ripple-specific readings: [CONTRACT-QUESTIONS-RIPPLE.md](CONTRACT-QUESTIONS-RIPPLE.md).

## One session per page

`openRoom()` opens the transport once: sync's `RoomSession` by default (Trystero P2P, Nostr signalling, host authority, IndexedDB persistence). It then builds one `Room` over the session's one `LoroDoc`. `<Ripple>` renders both sizes from that boot. Changing size never reopens, reloads or swaps the doc. The Playwright spec checks this by identity: the same `LoroDoc`, `Room` and transport objects, a single navigation entry, and an unchanged URL.

While docked, the canvas stays mounted but is invisible and inert (`visibility: hidden`, no keyboard shortcuts). The owner's agent bridge and presence keep running, so an agent's ghosts, statuses and run requests arrive while the owner is on the dock.

## Dock

```
┌──────────────────────────────────────────────────────────────┐
│ (●)  [finish line?]                                      (⤢) │  IntentSurface strip: node · chips · declare · expand
│      What is the one question? (Finish Line)______________   │
│ FINISH LINE  Which flow ships? · done when 2/3 testers finish│  Finish Line
│ [build]   ◆ Ana's Hermes running e2e · checks 2/3            │  phase chip · agent halos with checks p/t
│ sticky  Ana: hero copy v2                                    │  last 3 cards (focus card first)
│ decision  Kev: Go with B                                     │
│ Run: npm run test:e2e (~40s)   [Approve] [Not now]           │  run_request gate
└──────────────────────────────────────────────────────────────┘
```

- **Strip**: a DOM port of the IntentSurface (`src/Ripple.tsx` on `incomplete/cursor/intent-surface-e30f`, 4579bd9). Tapping the node cycles its depth: unit → pattern → node. The chips show unresolved intent: what the room still lacks (`finish line?`, then `done when?`). The declare field turns typed intent into a Ripple `declare` event.
- **Live view**: Finish Line, phase chip, the last 3 cards the canvas shows (no strokes, no patch proposals; the card you zoomed into comes first), agent halos with `checks p/t` (never a percentage), and pending `run_request`s with Approve / Not now (`gate`).
- **Read-only**: while the host is away, the dock shows `host offline · read-only` and the declare field is disabled.

## The zoom

| From | Gesture | To |
|---|---|---|
| dock | ⤢, pinch (two fingers closing by 25%), ctrl+wheel out | canvas |
| canvas | ⤓ Dock (selected card, else newest), ctrl+wheel in past max zoom over a card | dock, focused on that card |

The transition runs on a single clock (`TRANSITION_MS` = 520 ms, cubic ease):

- The stage clip (`clip-path: inset(...)`) grows from the dock's rect to the full stage, or shrinks back.
- The React Flow viewport is interpolated in log-zoom, with its anchor point moving between the dock's centre and the stage's centre (`lerpViewport`).

While docked, the hidden canvas is parked behind the dock, zoomed onto the dock's first card (`viewportFor(card, dockRect)`). The zoom-out therefore starts from exactly what the dock shows and ends on the whole board, at no more than 100% and always farther out than the start (`expandTarget`). The reverse ends with the card fitted into the dock.

The e2e spec samples every frame. The clip and the zoom must each pass through at least 5 intermediate frames, move in one direction, and no single frame may do half the work. Measured on this box: expand took 29 clip frames, zoom 1.45 → 1.00 over 31 frames; collapse was the mirror.

## In Dash (the stage)

What already exists, and is not changed here: Dash's `app/src/lib/stage-link.ts` recognises stage links (`STAGE_RE`; http on loopback or the tailnet, or https; `#t=<hex>` review token) and `dash://stage?url=…`. `ArtifactStageScreen` checks the link with `isStageUrl`, adds `?channel=dash` with `forDash`, and renders `ArtifactStage`: a full-stage native `react-native-webview` (the Expo DOM path crashed on the S25), with no `onMessage`. Ripple #8 made the visual review open there through `bin/ripple-review --host`.

The canvas uses the same path:

- **One server, one token.** `server/serve.ts` serves `canvas/dist` too. `/?mode=dock` and `/?mode=canvas` are the canvas page (path `/`, so `STAGE_RE` matches); the shell and `/assets` are public like the review shell. Every data route still needs the token, including the new `GET/POST /api/room`. Card frames keep their per-doc HMAC tokens, which open nothing else. On the page, `web/auth.ts` (the review page's own module) moves `#t=` into sessionStorage, takes it out of the address bar and sends it as a bearer header.
- **The room.** `/api/room` holds the session's invite secret (`.room`, 0600). The first page to open the canvas creates the room, hosts it and registers it; later pages (the Dash dock, other desktops) join. The secret never goes in a URL. `--relay` tells pages which Nostr relays to signal through.
- **`?channel=dash`.** Starts docked unless the link says `?mode=canvas`. Dash does not resize the WebView, so the dock fills the stage viewport. Page zoom is off (`user-scalable=no`), so a pinch reaches the dock and expands it to the canvas. Dock events (`declare`, `gate`) are POSTed to `/api/events` as `ripple.review/v1` envelopes from the same `ripple.device.dash` id as the review page, with the manifest's session id and a new generation per page load. The agent reads them from `data/events.jsonl`, like #8's events.
- **https.** The room keys and peer identity use WebCrypto, which browsers and Android WebView only give secure contexts. Plain-http tailnet pages don't qualify (the same reason #8's mic needs https), so the server writes `DASH-DOCK.txt` / `DASH-CANVAS.txt` only with `--tls-cert/--tls-key`. A canvas opened over plain http says so instead of failing.
- **Native bridge.** Size changes and dock events are also posted to `window.ReactNativeWebView` if it exists. Injected events (`window.postMessage({ripple: "event", event}, location.origin)`) are accepted only from the page itself. Dash's stage sets no `onMessage`, so today neither path is used there.
- **Test.** `canvas/e2e/dash-stage.spec.ts` starts the real `bin/ripple-review` on a tailnet address with TLS. It checks the written links with verbatim copies of Dash's `STAGE_RE` / `isStageUrl` / `parseStageDeepLink` / `forDash` (`e2e/fixtures/dash-stage-link.ts`, pinned to a Dash commit), and opens `forDash(DASH-DOCK link)` at stage size with an Android WebView user agent and no `ReactNativeWebView`.

## Ripple events → cards

See the table in the README and the header of `canvas/src/ripple/events.ts`. In short:

- `annotation` from the owner becomes ink on the target card.
- `annotation` from an agent (always `suggested`) becomes an ink patch proposal beside the target. The proposal is written through `RoomTransport.agentCommit`, so the host checks it against the same §2 rules.
- `gate` approves or declines a `run_request` (logged as `hand_outcome`), marks a variant, or votes a poll.
- `declare` sets the Finish Line or logs a decision.

## Known gaps

- The dock is a DOM port. The native React Native IntentSurface is unmerged and was not touched.
- Dash itself was not changed. On a phone, the canvas needs a tailnet https certificate (`tailscale cert`) and relays the phone can reach.
- The page never sends a bridge `hello`, so `hello.role: "dock"` exists in the types but nothing uses it yet (no real bridge connection in this repo; L3 lives in hermes-meetings).
- `clockOffsetMs` is not implemented by `RoomSession`, so synced video assumes the clocks agree.
- While docked the canvas stays mounted. That is cheap for small boards, but a 2,000-card board still pays React Flow's cost behind the dock.

## The spatial desk (`/?mode=desk&board=<id>`)

Tiling workspaces on an infinite canvas, i3/Hyprland style. The window-manager mechanics are a separate pure library,
[`kvnloo/canvas-wm`](https://github.com/kvnloo/canvas-wm) (pinned by SHA in `canvas/package.json`); `canvas/src/desk` renders it.

- Workspaces are frames on the canvas; zoom-out (`Alt+O`) is the overview. Layouts: master-stack, dwindle, columns, grid, floating, tabbed, stacked. Kinds: review, build, media, research. `?` lists the keys.
- Gigapixel: `dzi` windows draw from one tile canvas. Pyramids are DZI (WebP) or the quackles JSON; only tiles on screen are fetched, decoded bitmaps sit in a 192 MiB LRU.
- Video plays only while on screen; off-screen video is paused on its poster (`preload=metadata`).
- Boards: `data/boards/<id>.json` in the review session (token-guarded, canonical JSON), or localStorage off the server. `bin/ripple-review --assets name=/abs/dir` serves a directory at `/tiles/<name>/` (Range supported); `DESK-LINKS.txt` has one private link per board.
- Perf: `canvas/perf/desk-perf.mjs`.

### Desk chrome, modes and navigation

- **Boards.** The bar's board menu has New, Duplicate, Rename and Delete; the select switches boards (the current board is flushed first). Delete removes the saved board file (server: `DELETE /api/boards/<id>`, local: the localStorage key).
- **Workspaces.** `＋` adds one with a name, a kind and a project (existing or new, with an optional repo). `⚙` edits or deletes the active one. Workspaces belong to projects, so one board can hold several repos.
- **Open.** `＋ Open` (or drop a file or URL on the desk) opens a window: dzi, video, image, pdf, glb, web, audio, code, markdown, repo, note or app. The kind follows what you type until you pick one. `app` is a `web` window carrying `props.app`, rendered by apps-host's `AppCardNode`; the View only runs in a sandbox origin, and says so when there is none.
- **Mouse.** Drag a title bar to move a floating window, or onto another tiled window to swap. The corner grip resizes a floating window.
- **Kinds add controls.** `review`: demo strip (live pretotypes), Compare lock (wheel and drag zoom every sheet together; unlock for independent views), ✓/✕/★ picks and ✎ ink on the focused window. Picks and ink persist per board and leave as `ripple.review/v1` events (`decision_pick`, `annotation_commit`), as DOM events and as `postMessage` to a host page. `media`: one transport (play, mute, solo, seek) and live decode stats. `build`: quick-focus switcher, reload and open. `research`: clip the focused window, or the selected text, into a linked note.
- **Find.** `Alt+Space`, `⌘K` or `Super+Ctrl+G` search windows, workspaces, boards and actions. Arrow keys glide the camera to the hit; Enter lands, Esc restores the exact view.
- **Overview.** `Alt+O` toggles; pressing it again returns to the exact camera, workspace and focus. A minimap shows every workspace and the viewport; click or drag to jump.
- **Groups.** `Alt+G` groups the focused window with its neighbour (tabs within a tile); `Alt+Shift+[ ]` cycles. Desk, Room and Dock links sit in the bar.
- Specs: `canvas/e2e/desk-v2.spec.ts`; pure logic in `canvas/src/desk/ops.ts`, unit-tested in `canvas/tests/desk-ops.test.ts`.

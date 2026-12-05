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

## In Dash's WebView

- Nothing imports React Native. The page is plain DOM, `touch-action: none` on the dock so pinch reaches the page.
- Size changes post `{ripple: "mode", mode}` to `window.ReactNativeWebView` so Dash can grow or shrink the WebView. If Dash hosts the WebView full-screen, the dock simply sits at the bottom and the zoom runs inside it.
- Dock events post `{ripple: "event", event}` (the `ripple.review/v1` envelope), so Dash/Hermes queue them like visual-review events. Dash injects events back with `window.postMessage({ripple: "event", event}, location.origin)` from injected JavaScript. Only the page itself may send them (same window and origin), so a framing page cannot forge the owner's `gate` or `declare`. Every event is parsed at the boundary by `parseEnvelope`.
- The e2e spec runs a 412×915 Android WebView user agent with touch, stubs `ReactNativeWebView`, pinches through CDP touch events, and checks the posted messages.

## Ripple events → cards

See the table in the README and the header of `canvas/src/ripple/events.ts`. In short:

- `annotation` from the owner becomes ink on the target card.
- `annotation` from an agent (always `suggested`) becomes an ink patch proposal beside the target. The proposal is written through `RoomTransport.agentCommit`, so the host checks it against the same §2 rules.
- `gate` approves or declines a `run_request` (logged as `hand_outcome`), marks a variant, or votes a poll.
- `declare` sets the Finish Line or logs a decision.

## Known gaps

- The dock is a DOM port. The native React Native IntentSurface is unmerged and was not touched.
- Dash itself was not changed. Resizing the WebView on `{ripple: "mode"}` is Dash's side.
- The page never sends a bridge `hello`, so `hello.role: "dock"` exists in the types but nothing uses it yet (no real bridge connection in this repo; L3 lives in hermes-meetings).
- `clockOffsetMs` is not implemented by `RoomSession`, so synced video assumes the clocks agree.
- While docked the canvas stays mounted. That is cheap for small boards, but a 2,000-card board still pays React Flow's cost behind the dock.

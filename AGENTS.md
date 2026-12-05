# Ripple (aodl-ui): notes for agents

This repository is **Ripple, the ephemeral canvas**: one object, two sizes. The **dock** is the human↔AI intent surface Dash mounts. The **canvas** is the infinite multiplayer Room. AODL stays language + intent contract.

## Own

- One interaction object, two sizes: `<Ripple mode="dock"|"canvas">` (`canvas/src/ripple/`). The dock captures **declared intent** fast. The IntentSurface is its smallest size.
- The Room: `canvas/` (React Flow 13 cards), `sync/` (Loro + Trystero P2P, host authority; the one card model, §2 rules and `RoomTransport`), `turn-worker/`. Contract: `docs/CONTRACT.md`.
- Ripple events (`annotation` `gate` `declare`, envelope in `src/review/events.ts`) are the only UI protocol. The canvas maps them onto cards (`canvas/src/ripple/events.ts`). Extend the existing event types; do not invent a second protocol.
- S-Pen / pointer event contract (`hover` `down` `move` `up` `erase` `handwriting`) with a web/debug fallback.
- Zoom language: large unit → pattern (dots/wires) → the node stays a node. Not more orbs. Not a 16-topology gallery.
- Consume AODL as **data**: intent document fields, `visualId` from `encodings/visual.json`, harness ids from `harnesses/catalog.json`.

## Do not

- HOTL schema, `tests/validate.py`, EBNF, KaTeX catalog, or language formalization. That is [kvnloo/aodl](https://github.com/kvnloo/aodl).
- OpenAvatar, spinning orbs as product, Timebound / Orchestra galleries.
- Native modules outside the Expo SDK. Dash must stay Expo Go. S-Pen native APIs are a documented gap + optional future config plugin, not a dependency here.
- A second scheduler, Keel port, or payment executor.
- A second UI protocol, a second card model or a second copy of the §2 rules.
- The tldraw SDK, or any dependency that is not MIT / Apache-2.0 / BSD / ISC.
- Merge `main`. Workers open PRs.

## Export Dash mounts

```ts
import { Ripple } from "@kvnloo/aodl-ui/canvas";
<Ripple mode="dock" roomLink={invite} />
```

`Ripple` is the first-class object: dock and canvas are two sizes of it, over one room session. The native React Native `IntentSurface` (`incomplete/cursor/intent-surface-e30f`) is the same strip for Expo. Pretotype state may be in-memory. The component is the product. Motion between sizes is transforms/clip-path/opacity only (one clock, `canvas/src/ripple/zoom.ts`).

Peer deps: `react`, `react-dom`, `react-native`, all optional. The web canvas/dock (`canvas/`) never imports React Native. No Reanimated in this package (Dash docks it in `KeyboardDock` and owns Reanimated 4). Transforms/opacity only if you add motion later. No `GOLD_GLOW`. No `entering=` on list rows.

## Proof

```bash
bun test src
(cd sync && npx vitest run && npx playwright test)
(cd turn-worker && npx vitest run)
(cd canvas && npx vitest run && npx playwright test)
```

Pin geometry numbers in `src/geometry.ts`. Stylus parsers take `unknown` at the boundary.

## Device (Dash)

Galaxy S25 Ultra, Android 15 edge-to-edge. `softwareKeyboardLayoutMode: resize` does not lift the UI. Host must put this surface in `KeyboardDock` / `KeyboardStickyView`. Do not ship `paddingBottom: insets.bottom` here and assume resize.

# Ripple canvas: the Room page (`canvas/`, lane L1)

Vite + React 19 + TypeScript + `@xyflow/react` 13 + `loro-crdt` + `perfect-freehand`.
Spec: [`../docs/CONTRACT.md`](../docs/CONTRACT.md); open questions: [`../docs/CONTRACT-QUESTIONS-L1.md`](../docs/CONTRACT-QUESTIONS-L1.md).

**Ripple.** This package is also `<Ripple mode="dock"|"canvas" roomLink? />` (`src/ripple/`), the same room at two sizes. The design is in [`../docs/canvas.md`](../docs/canvas.md). The transport is sync's `RoomSession` by default (`../sync`, linked as `file:../sync`; run `npm ci` there first). The model, the §2 rules and `RoomTransport` are imported from `@kvnloo/ripple-sync`. The older e2e specs pass `?t=bc` to drive the UI over the local BroadcastChannel transport. `e2e/ripple.spec.ts` uses the P2P default through sync's local Nostr relay, which the Playwright config starts.

```sh
npm ci
npm run dev                 # http://<host>:5173/?mode=dock  (P2P; the invite is the URL with its #secret)
                            # one machine, no network: /?t=bc&room=demo&name=Ana (2nd tab: name=Bo)
npm test                    # Vitest: model, rules, transports, export, node mapping, licences
npx playwright install chromium
npm run test:e2e            # Playwright, headless: two-tab sync, Drop, sandbox, echo, video, ...
npm run test:perf           # perf spike → rewrites PERF.md
npm run typecheck
```

URL parameters: `room=<id>` (BroadcastChannel name), `name=`, `peer=` (fixed peer id),
`t=mem` (single-tab in-memory transport; default is BroadcastChannel), `bridge=mock`
(a `MockBridge` stands in for the owner's Hermes), `cull=0|1` (React Flow
`onlyRenderVisibleElements`; default on above 400 cards), `test=1` (exposes `window.__room`
for tests).

## Layout

| path | what |
|---|---|
| `src/model/types.ts` | Types transcribed from CONTRACT §2-§5, §7 (shared with L2). |
| `src/model/transport.ts` | `RoomTransport` + `BridgeClient` interfaces (what L2/L3 implement). |
| `src/model/memoryTransport.ts` | In-memory transport (`MemoryHub`), unit tests and `t=mem`. |
| `src/model/broadcastTransport.ts` | Two-tab BroadcastChannel transport for local multiplayer tests. |
| `src/model/rules.ts` | Pure §2 rules (`checkCardChange`, `isDone`, `checksLabel`, fold rules). L2's host can reuse them. |
| `src/model/room.ts` | `Room`: typed reads/writes on the LoroDoc; every write runs the rules for the acting `Author`. |
| `src/model/playback.ts` | Watch-together position math, YouTube id parsing. |
| `src/model/reel.ts` | JSON Canvas 1.0 + decisions markdown export. |
| `src/canvas/` | React Flow wiring: card→node mapping, drag/reparent, lasso, keyboard, pen. |
| `src/cards/` | One node component per card type (+ folded receipt + staged patch). |
| `src/app/` | Top bar (people/halos, Finish Line, phase, Drop, End), tool rail, Agent Tray, Resume chip, instruction box, Reel, bridge handling. |

## Implementing a transport (L2)

```ts
interface RoomTransport {
  roomId: string; self: { peerId; name; color };
  getDoc(): LoroDoc;                      // one long-lived doc; you import remote updates, ship local ones
  onPresence(h: (all: Presence[]) => void): () => void;   // full list incl. self, on every change
  setPresence(p: Presence): void;         // this tab's human, or its own agent (keyed by peerId)
  putBlob(bytes, mime): Promise<BlobRef>; // sha256 content address, ≤ 25 MiB
  getBlob(ref): Promise<Uint8Array>;      // must verify the hash
  bridge?: BridgeClient;                  // only this tab's owner's Hermes
  clockOffsetMs?(): number;               // host clock − Date.now(), for synced video
}
```

The page calls `doc.commit()` after each mutation (`Room.transact` batches). See
`broadcastTransport.ts` for a 150-line reference implementation.

## Page-side rules (CONTRACT §2) and where they live

- Agents create ghosts only, ≤ 3 per agent (variant sets count once) — `rules.checkCardChange`.
- Agents edit only their own cards; never move/delete human cards; edits to human cards are
  staged patches beside the target — `Room.proposePatch`, `PatchNode`.
- Agents cannot reveal ghosts, change meta (phase, Finish Line, Drop), log decisions, or add
  non-proposal edges.
- "done" only when `checks.passed == checks.total > 0` (and all items ok); otherwise the header
  shows `checks p/t`, never a percentage — `rules.isDone/checksLabel`. Losing done logs `done_reverted`.
- Folding: ghost/echo cards fold to a one-line receipt on phase change / End, never while
  anyone has them (or an echo's targets) selected, focused or open — `rules.foldCandidates`.

## Security notes

- Artifacts render in `<iframe sandbox="allow-scripts" srcdoc>` only (`ARTIFACT_SANDBOX`); never
  `allow-same-origin`. The e2e test checks the iframe's origin is `null` and that
  `parent.document`, `top.location` and storage all throw.
- Blobs from agents (`artifact` messages) and peers are hash-checked before use; > 25 MiB refused.
- Doc and bridge content is rendered as text (React escaping); no `dangerouslySetInnerHTML`.

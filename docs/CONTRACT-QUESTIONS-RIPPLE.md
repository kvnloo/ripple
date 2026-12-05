# Contract questions from the move into Ripple

`CONTRACT.md` was not changed beyond its §1 layout. Each item is a choice made while merging lanes L1 (canvas) and L2 (sync) into one package set in Ripple, and adding the dock. Each one names the code that encodes it.

1. **One rule set.** L1's page rules and L2's host rules disagreed in places. Now there is one copy, `sync/src/model/rules.ts`. The canvas runs it before local writes, and the host runs it on every agent update (`sync/src/rules.ts` diffs the forked update and calls `checkCardChange` / `checkEdgeChange` / `checkMetaChange` / `checkContainerChange`). Where the two lanes differed, the stricter reading won:
   - An agent never changes a card's `state` (L2). L1 had allowed live→folded.
   - An agent create must name the owner in the agent's certificate (`author.ownerPeerId`, L2).
   - An agent never moves anyone else's card, human or agent (L2). L1 had only mentioned human cards.
   - Variant members do not count toward the 3-ghost limit (L1). On the host the limit is counted over the whole update (a batch of creates counts together).
   - Edges are add-only `proposal`s with a non-empty reason (both lanes).
   - `type`, `createdAt` and `id` are immutable (L1).
2. **One RoomTransport** (`sync/src/transport.ts`). `onPresence` includes this tab's own human and agent records (L1). L2 had reported others only. `setPresence` accepts a record for this tab's own registered agent and ignores any other peerId. `agentCommit(agent, fn)` is the host-checked agent write path; transports without it (memory, BroadcastChannel) write directly after the page rules.
3. **Agent presence before its hello.** An agent's first presence can overtake the re-sent `hello` that carries its certificate. The host holds it, per connection and capped at 64, until that hello verifies. Before this it was dropped.
4. **Ink.** A Ripple `annotation` writes `card.data.ink: InkStroke[]` (`{id, points: [x, y, pressure][] in the card's pixels, color, size, by}`) on any card type. Agents propose ink as a patch (§5 `patch`, L1 representation), never a direct edit. A `stroke` card is unchanged and still a separate card. The contract could list `ink` under §3 for every type.
5. **Ripple events are the dock's protocol** (no new page↔agent message). `gate` on a `run_request` is the owner's approval *on the phone* that §5 already describes ("owner approves on phone/Hermes"). The page logs `hand_outcome {runId, approved, via: "ripple"}` and posts the event to its host (Dash), which carries it to Hermes's approval path. The bridge `hand` message is not used for this, because L3 reads `hand` as "never approves".
6. **`hello.role: "dock"`** is in the types (CONTRACT v1). The page does not open a bridge connection in this repo, so nothing sends it yet.
7. **Invite link.** The page's invite is `<page url>#<secret>`, query kept (e.g. `?relay=`), rather than `<origin>/r#<secret>`. The secret is still only in the fragment, and `/r` still works through the SPA fallback.
8. **Default transport.** The canvas defaults to P2P `RoomSession`. With no secret in the link it creates a room and that tab hosts. `?t=bc|mem` keeps the single-machine transports for tests.

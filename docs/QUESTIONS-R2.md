# Lane R2 questions (ripple as a Hermes plugin)

For each question, the lane took the most conservative reading it could and kept working. Owner, please confirm or correct.

**Q1. Bridge licence.** `plugin/bridge/` is vendored from hermes-meetings #15 (`b0cb26f`), which is
GPL-3.0-only there. It is relicensed MIT here, the same way R1 moved `canvas/`, `sync/` and `turn-worker/`
(`6522c69`), because the owner wrote it. If that is wrong, the bridge must stay GPL and ship as a separate
plugin that hermes-ripple depends on, instead of being vendored into `plugin/`.

**Q2. ephemeral-ui is GPL-3.0.** Ripple never vendors kit code. Cards are made at runtime from the owner's own
kit checkout (`ripple_eui_path`), by running the kit's `tools/export-cards.mjs`, exactly as `bin/ripple-cards`
does (PR #7). The exported HTML (kit code plus data) then travels through the room to peers. Is it fine to
distribute exports to room peers this way? Ripple's review surface already does the same thing locally.

**Q3. `@modelcontextprotocol/ext-apps`.** It is MIT (checked: 2.0.4). It is not used yet. The host
(`apps-host/src/host.ts`, ~200 lines) is written to the spec directly, so the two places Ripple departs
from a normal host stay explicit: `tools/call` goes to the room instead of an MCP client, and the View gets an
opaque origin inside the proxy. Swapping in ext-apps' `AppBridge` behind the same `AppView` API is a
contained follow-up if you want the dependency. The Python side uses the MCP Python SDK (MIT), including
`mcp.server.apps`, for the test fixture.

**Q4. R1's canvas.** `origin/canvas/room` is not on `main`, so the e2e runs on `apps-host/harness`. The
harness renders the same `AppCardNode` the canvas would register. The only canvas change needed is
`nodeTypes.app` plus an `AppRoom` over the Loro doc. I did not touch `canvas/`, `sync/` or `turn-worker/`.

**Q5. Room transport for apps.** The loopback relay in `plugin/web.py` is a harness stand-in: peer ids are
self-declared. Pages enforce the v2 rules on receipt, and the owner's bridge re-checks everything locally,
so a forged call cannot run anything the owner did not allow. But a real room needs `sync/`'s host-authoritative check
to apply `rules.ts`, and the `appCalls` container in the doc. That is R1/sync work, so it is proposed in
docs/APPS.md §2 rather than done.

**Q6. "Asks A once per tool per room."** A yes is kept in memory until Hermes restarts, not on disk. A no
also declines the calls queued behind it and holds for 60 s. Calls requested by agents ask every time. Should a
yes survive restarts?

**Q7. ephemeral-ui intents from peers.** When B clicks inside an ephemeral-ui card, the intent is parsed by
`parseEuiMessage` and only surfaced on B's page (`onIntent`). It is not sent to A's agent queue. Should a peer's
card intent reach the card owner's agent as untrusted `card_intent` context, the way PR #7 queues the owner's
own intents? That is the conservative open question, so it is not done.

**Q8. Install scan.** `hermes plugins install <git>#plugin` installs hermes-ripple (real-Hermes test). The
scanner reports medium findings for the minified harness bundle and the kit export `subprocess` call, and no
high or critical ones. A stray `__pycache__` in a source tree is a HIGH finding and blocks the install, so
never commit bytecode.

**Q9. Catalog fixture states.** The kit's `--cards app:kind` exports a kind's sample. Fixture ids that only
differ in `state` (e.g. `ci/github/input`) render the same card. Exporting a specific fixture state needs a
kit option the kit does not have yet.

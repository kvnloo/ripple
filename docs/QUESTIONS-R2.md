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

**Q4. R1's canvas.** Answered: the Room canvas registers `AppCardNode` as `nodeTypes.app`, and
`canvas/src/apps/appRoom.ts` is the `AppRoom` over the Loro doc (docs/APPS.md §8).

**Q5. Room transport for apps.** Answered: `sync/` applies the v2 rules (`sync/src/model/apps.ts`, `appup`,
dropping unsigned app updates, the call chain). The loopback relay is used only by the harness.

**Q6. "Asks A once per tool per room."** Answered: yes survives restarts. Grants persist per
(room, app, tool) in `app-grants.json`. Delete the file to revoke. Agent requests still ask every time.

**Q7. ephemeral-ui intents from peers.** Answered: yes, as untrusted context. A peer's intent goes P2P to
the owner's page (sender taken from the signed hello, ≤ 8 KiB, off the doc) and on to the owner's agent as
`peer_content` with `source: peer:<id>`. It reuses the #15 untrusted envelope, so the bridge is unchanged.

**Q8. Install scan.** `hermes plugins install <git>#plugin` installs hermes-ripple (real-Hermes test). The
scanner reports medium findings for the minified harness bundle and the kit export `subprocess` call, and no
high or critical ones. A stray `__pycache__` in a source tree is a HIGH finding and blocks the install, so
never commit bytecode.

**Q9. Catalog fixture states.** The kit's `--cards app:kind` exports a kind's sample. Fixture ids that only
differ in `state` (e.g. `ci/github/input`) render the same card. Exporting a specific fixture state needs a
kit option the kit does not have yet.

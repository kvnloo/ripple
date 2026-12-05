# Ripple apps: MCP Apps on a shared canvas (CONTRACT v2 proposal)

**Status: proposal.** This is an addendum to `CONTRACT.md` v1 (hermes-meetings `room/contract` @ `653f493`,
imported by lane R1 as `docs/CONTRACT.md`). It does not change CONTRACT.md. Everything in v0 and v1 behaves
as before: a bridge connection's `hello.v` picks its version, and `v: 2` only *adds* the messages below.

Built here: `plugin/` (the Hermes plugin `hermes-ripple`, which contains the #15 bridge) and `apps-host/`
(the canvas side). Standard: **MCP Apps**, SEP-1865, stable `2026-01-26`.

## 1. Who is who

- **Owner**: a person whose machine has the app (an MCP server in their Hermes `mcp_servers`, or a local
  server they opted into in `ripple_local_servers`). One owner may look from several devices: the **canvas**
  (`hello.role: "room"`) and the **dock** (`"dock"`, Dash's phone surface). CONTRACT v1 already binds them to
  one consent and one agent session per `roomId`.
- **Viewer**: anyone in the room, on any device. A viewer sees and clicks the app's View. Nothing a viewer
  does runs anywhere but on the owner's machine.
- **Runs on**: every `app` card's header says where its tools execute (`runs on: Kevin's Studio`, from
  `ripple_machine_name`). The label is shown on every device that renders the card.

## 2. The `app` card (§2/§3 addition)

`CardType` gains `"app"`. Its card is a normal §2 `Card` (an agent creates it as a ghost, like any agent card).

```ts
type AppCardData = {
  title: string;
  source: "mcp" | "ephemeral-ui";
  app: { id: string;                       // "mcp:<server>" | "eui:<kind>"
         server?: string; tool?: string; resourceUri?: string;          // mcp
         kind?: string; fixture?: string; catalogVersion?: string };    // ephemeral-ui
  html: BlobRef;                           // the ui:// resource (or the kit's export), mime text/html;profile=mcp-app
  csp: McpUiResourceCsp;                   // cleaned _meta.ui.csp (§6.4)
  permissionsRequested?: string[];         // shown; the v2 host grants none
  prefersBorder?: boolean;
  toolInput?: object;                      // the arguments the agent showed it with
  toolResult?: CallToolResult;             // the latest result: every device's View shows this one
  tools: { name: string; readOnly: boolean }[];  // tools a View may call: app-visible, shared by the owner
  runsOn: { peerId: string; name: string; machine: string };
  calls: { id, tool, by, status, at }[];   // last 20, for the header
};
```

New doc container: `appCalls: LoroMap<id, AppCall>`:

```ts
type AppCall = {
  id: string;            // 16–64 base64url chars, random
  cardId: string; tool: string; arguments: object; at: number;   // the request: immutable
  by: { peerId, kind: "human"|"agent", ownerPeerId?, name, device? };
  status: "pending"|"pending_approval"|"running"|"ok"|"declined"|"error"|"expired";
  result?: CallToolResult; error?: string; reason?: string; updatedAt?: number;
};
```

Blobs as in §3 (content-addressed, ≤ 25 MiB; the plugin caps app HTML at 5 MiB, catalog exports at 2 MB).

### 2.1 Rules (page-enforced; the authoritative host applies them too)

Implemented in `apps-host/src/rules.ts`, tested in `apps-host/test/unit/rules.test.ts`.

- Only the owner (`runsOn.peerId`) creates an app card or changes its `data`. Anyone may place or move it.
  `runsOn` and `author` never change; a placed card does not go back to the tray.
- Anyone may create a call **as themselves** (`by.peerId` or `by.ownerPeerId` is the writer), with
  `status: "pending"`, no result, arguments ≤ 64 KiB.
- Only the owner writes later statuses, only forward (`pending → pending_approval → running → terminal`),
  never after a terminal status, and never changes the request fields.

## 3. Bridge messages (§5 addition, `v: 2`)

| Dir | type | fields |
|---|---|---|
| page→agent | `hello` | as v1, with `v: 2` |
| agent→page | `app` | `card` (type `app`, ghost, agent author), `blobs: {sha256: base64}` |
| page→agent | `app_call` | `envelope: {untrusted: true, source: "self"\|"peer:<id>"\|"agent:<id>", call: {id, cardId, tool, arguments, at, by}}` |
| agent→page | `app_result` | `callId, cardId, status, result?, error?` (mirrored to every v2 connection of the owner) |
| agent→page | `app_request` | `call` (by an agent), `reason`: this owner's agent asks *another* owner's card |

Routing follows v1: `app` goes to the `room` connection (else headless, else the bounded queue);
`app_result` is mirrored so the dock shows outcomes too. A v0/v1 connection is never sent a v2 message.

The flow for a click (`apps-host/src/calls.ts`):

1. Any device: the View's `tools/call` → host checks the tool is in `data.tools` → writes a `pending` AppCall.
2. The owner's canvas page (`role: "room"`; exactly one forwarder) sees a pending call for its own card and
   sends `app_call` to its bridge. The dock never forwards.
3. The bridge decides (§4) and answers with `app_result`s; the page writes them to the call, and on `ok`
   also sets the card's `toolResult` (results are card state for everyone).
4. The requesting device resolves the View's `tools/call` with the result, or with JSON-RPC error `-32001`
   `declined: …` when the owner declined.

## 4. Approval model (`plugin/apps/calls.py`, `plugin/apps/policy.py`)

Everything is decided on the owner's machine from **local** state; the room only carries requests.

1. **Sharing** (`ripple_shared_apps`, default `[]`: nothing). Entries: `"mcp:<server>"`;
   `{app: "mcp:<server>", auto_read_only: true, tools: [...]}`; `"eui:<kind>"` or `"eui:*"`. No wildcard
   for MCP servers. Malformed entries are dropped, never widened. Unsharing stops calls at once.
2. **Binding**: the call's `cardId` must be a card this bridge published in this room; the tool must belong to
   that card's server, be in the card's `tools`, and have `"app"` in its `visibility`.
3. **Arguments**: JSON Schema of the tool's `inputSchema`, size-capped.
4. **Decision**:
   - `readOnlyHint` tools of an app shared with `auto_read_only: true` run at once (human callers only).
   - Everything else asks the owner **once per tool per room** through Hermes's approval path. Yes holds for
     that tool in that room, across Hermes restarts (`app-grants.json` in the plugin state dir; delete it to
     revoke; a new room asks again). No declines that call, every call waiting behind it for the same tool,
     and new ones for 60 s.
   - A call an **agent** asked for (`app_request`, `source: agent:…`) asks every time, approves only that call,
     and never uses the auto-allow or an earlier yes.
5. **Showing** an app (`ripple_show`) runs its UI tool on the owner's machine: read-only tools need no prompt,
   anything else asks first. Shown cards arrive as ghosts.

## 5. MCP Apps host (`apps-host/`)

- **Sandbox proxy on a different origin.** `hermes ripple open` serves the canvas on `127.0.0.1:<port>` and
  the proxy on `127.0.0.1:<port+1>` (configurable; equal ports are refused). The proxy page is the only thing
  the sandbox origin serves. Its `Content-Security-Policy` header is built from the card's `csp` and has
  `frame-ancestors` limited to the canvas origins. Both servers refuse foreign `Host` headers.
- The proxy iframe has `sandbox="allow-scripts allow-same-origin"` (required by the spec). The View is an inner
  `srcdoc` frame with `sandbox="allow-scripts"` (opaque origin), which inherits the header's CSP. The same
  policy is also injected as `<meta>`. The proxy forwards everything except `ui/notifications/sandbox-*` and
  creates no requests of its own.
- Host methods: `ui/initialize` (with `hostContext`: theme, `displayMode: inline`, `platform` web/mobile,
  `containerDimensions`, `toolInfo`), `ui/notifications/initialized` → `tool-input` then `tool-result`;
  `size-changed`; `notifications/message`; `ping`; `ui/request-display-mode` (always inline); `tools/call`
  (room, §3). Not offered, so they return `-32601`: `resources/read`, `ui/open-link`, `ui/message` and
  `ui/update-model-context`. A View cannot talk to anyone's model.
- **ephemeral-ui cards** go through the existing path (PR #7). The card is the kit's own export
  (`tools/export-cards.mjs`, called the way `bin/ripple-cards` calls it). It runs in the same sandbox with
  the same no-network CSP, and its `eui:*` messages are parsed by `src/review/cards.ts` `parseEuiMessage`
  with Ripple's `withSizeReporter`. Catalog entries map `kind` + fixture `card.app` → `--cards app:kind`.
- **The only canvas touch point** is `AppCardNode` (React), exported from `apps-host/src/index.ts`. Register
  it as the `app` node type. `AppRoom` is the interface the canvas implements over its Loro doc and blob store.

## 6. Threat model

| Threat | Mitigation |
|---|---|
| **Malicious app HTML** (from the owner's MCP server, rendered on every peer's device) | Different-origin proxy. View has an opaque origin (no storage or cookies, cannot reach the proxy or canvas DOM). CSP `default-src 'none'`, no `connect-src` unless declared, `object-src 'none'`, `form-action 'none'`, `frame-src 'none'` unless declared. Host accepts messages only from its own proxy window and origin, parses them strictly, and answers only the listed methods. `tools/call` only for the card's tool list. No `open-link`, `message` or model-context methods. No permissions granted. Size changes are clamped. |
| **Malicious peer** (B forges calls, answers or cards) | Room rules (§2.1): B can only request in B's own name. Only the owner writes statuses or results, and cards only come from their owner. A's bridge never trusts room state: binding, sharing, schema and approval are all decided locally (§4). Peer arguments travel in the #15 untrusted envelope and are shown to the owner defanged. |
| **Confused deputy** (a room call aimed at another server or tool of A's, or at a model-only tool; B's agent driving A's tools) | The card→server/tool binding lives only in A's bridge (`Published`), never in the room. A tool must be app-visible, in the share's `tools` and on that card. Agents never call another owner's tools directly: `ripple_request_call` only sends a request, which the other owner approves per call. |
| **Exfiltration via CSP** (an app declares broad domains, or injects directives) | Domains are kept only if they are exact `https`/`wss` origins (optionally `*.`) or loopback `http`/`ws`. Keywords, schemes, paths, `;` and bare `*` are dropped. Python and TS share test vectors. The declared network is shown on the card header (`network: …`). An undeclared `fetch` is blocked (e2e). Residual: an app that *declares* a domain can send it whatever it shows, including peer clicks. The owner chose to share that app; peers see `network:` before using it. |
| **Replay** (a recorded call re-sent, or a stale one) | Call ids run at most once per room, remembered on disk across restarts (`seen-calls.json`, 5000 most recent). `at` must be within 300 s past / 60 s future. Terminal calls are immutable in the room. |
| Malicious catalog | The catalog is untrusted data: pattern-checked `kind` and `app` reach the kit tool as one `--cards` value, with no shell and a scrubbed environment. The export is the owner's own kit checkout (`ripple_eui_path`), rendered sandboxed like any app. |
| Owner's agent prompt-injected by room content | #15 unchanged: room data reaches the model only as untrusted tool results. `ripple_show` and `ripple_request_call` are covered by the room guard after a session reads the room. |

## 7. Device synergy

- The phone dock and laptop canvas of one owner share `ownerPeerId`, one consent and one agent session. Both
  render app cards. A click on either becomes a call that only the owner's canvas page forwards, and it runs
  on the machine named in the header (e2e: the dock's click logs on A's server).
- `app_result` is mirrored to every v2 connection of the owner, so the dock shows outcomes even without the
  canvas page in front.
- **Two people.** `hermes ripple open` prints `hermes ripple join <link>`. The friend's `join` opens that room
  on the friend's own canvas and sandbox origins, with the friend's own Hermes. Only the link's relays and
  secret are kept, and the secret is never printed. Each machine's page links only to its own bridge, so a
  click anywhere runs on the card's owner. The phone dock joins through the `ripple-review` stage link
  (`DASH-DOCK.txt`) and shows `<app> · <tool> · runs on: <machine>`.
- **Ephemeral-ui intents from peers (Q7).** A peer's intent goes peer-to-peer to the card owner's page over
  `sync/` (`RoomSession.sendIntent`, ≤ 8 KiB, never written to the doc). The sender is the peerId its signed
  hello proved, not anything in the payload. The owner's page forwards it to the owner's agent as untrusted
  `peer_content` (`source: peer:<id>`). It is context for the agent, never an approval.

## 8. Room and canvas

- **Canvas**: the real Room canvas (`canvas/`) registers `AppCardNode` as node type `app`. `canvas/src/apps/appRoom.ts`
  implements `AppRoom` over the Loro doc (`cards`, `appCalls`, blob store). `apps-host/harness` stays only for
  the apps-host unit e2e.
- **Room transport**: `sync/` applies §2.1 (`src/model/apps.ts`). Humans write app calls through `appup`,
  unsigned app updates are dropped, and status changes must follow the call's chain. The loopback relay in
  `plugin/web.py` is used only by the harness canvas.
- **Proof**: `canvas/e2e/apps.spec.ts` (two owners plus a phone dock over canvas/ and sync/ with a real Nostr
  relay, no harness). `canvas/e2e/two-host.mjs` runs the same room across two real machines over a tailnet `wss`
  relay (header has the runbook).

## 9. Out of scope

- **Native GUI apps with no MCP App UI** (an app that is only a macOS/Linux window) cannot appear as cards.
  An app is in scope when it exposes `_meta.ui` through the owner's Hermes MCP config or an opted-in local
  server, or is an ephemeral-ui catalog kind. Streaming a native window would need a new capture-and-input
  path with a different threat model.

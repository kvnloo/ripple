# Hosts

Ripple runs inside other apps. One core decides what to show; a thin host adapter shows it. Hermes
Desktop and the web app have adapters today. Dash is designed for and not built.

## The seam

```
canvas/src/host/protocol.ts   what a framed canvas page and its host say to each other (validated both ways)
canvas/src/host/core.ts       createCore(host): widgets, split, fullscreen, the talk turn; no DOM, no host import
canvas/src/host/frame.ts      the canvas page's side of the protocol
canvas/src/hosts/desktop.tsx  Hermes Desktop adapter → plugin/desktop/plugin.js
canvas/src/hosts/web.tsx      web app adapter        → plugin/canvas/app.html
```

The core never imports a host and touches no DOM. An adapter implements `Host`:

| Member | Does | Desktop | Web |
| --- | --- | --- | --- |
| `open(pane)` | show a pane (or bring it forward); `pane.dock` says right of the chat or below another pane | `host.openWorkspace(id, {dock})`; the `/ripple` page on apps without it | a column of widgets (a row on narrow screens) |
| `close(id)` | remove it | the disposer `openWorkspace` returned | removes it |
| `fullscreen(on)` | hide or restore the host's own chrome | `ctx.runAction('view.toggle…')`, restoring only what it hid | hides its header and rail |
| `mic.start/stop` | push-to-talk on the host's grant; `stop` gives the text | renderer `MediaRecorder` → `POST /api/plugins/ripple/transcribe` | browser `SpeechRecognition` |
| `files.save` | save a file the user asked for | `ctx.files.writeText("data", "exports/…")` | a download |
| `notify(text)` | a toast | `host.notify` | its own toast |
| `post(id, msg)` | message one pane's canvas | `postMessage` to its frame | `postMessage` to its frame |

Every pane is the same canvas page (`/?mode=dock|canvas&channel=…&focus=…#t=<token>`) framed from
the canvas server, and every page joins the same room, so panes stay in sync without the host
copying anything. The mic stays in the host's top page and never enters a frame.

Tests: `canvas/tests/hostCore.test.ts` runs the core against a fake host. `canvas/e2e/web-host.spec.ts`
drives the web app headless (open, split + sync, fullscreen + restore).
`canvas/e2e/hermes-plugin.spec.ts` covers the canvas server and turn delivery.
`docs/proof/ripple-desktop-proof.spec.ts` drives real Hermes Desktop: it installs a pinned commit
with `--no-enable` into a throwaway HERMES_HOME, then covers the inline card, widget, split,
fullscreen and a talk turn. It runs from a hermes-agent checkout's `apps/desktop/e2e/`, because
it uses that repo's fixtures and mock provider:

```sh
cp docs/proof/ripple-desktop-proof.spec.ts <hermes-agent>/apps/desktop/e2e/
cd <hermes-agent>/apps/desktop && RIPPLE_SHA=<40-char sha> RIPPLE_SHOTS=<dir> \
  pnpm exec playwright test e2e/ripple-desktop-proof.spec.ts
```

Size (measured at the desktop-host merge):
- `plugin/desktop/plugin.js` is 22 KB (8 KB gzipped). It is the only code Desktop loads into the app.
- The framed canvas `plugin/canvas/` is 1.8 MB of readable JS/CSS/HTML. The canvas server serves it to
  the panes' frames. It is never inlined into `plugin.js`.
- Loro's 4.4 MB wasm is not committed (Hermes catalog rule 17: no compiled binaries). The build writes
  `plugin/canvas/wasm.json` instead: the npm tarball, its lockfile integrity, the member and its
  sha256. On start the canvas server downloads that tarball once from registry.npmjs.org (8.8 MB),
  verifies both hashes, and caches the file under `$HERMES_HOME/ripple/vendor/`.

## Dash (not built)

Dash already opens ripple pages in its stage (`dash://stage?url=…`, as `bin/ripple-review` does) and
mounts ripple's IntentSurface. A Dash host needs:

1. **An adapter, `canvas/src/hosts/dash.tsx` or an RN module, implementing `Host`.**
   - `open` and `close` map to stage panels.
   - `fullscreen` maps to Dash's immersive stage.
   - `notify` maps to Dash's toast.
   - The simplest version is a WebView of `app.html`: the web host already works on a phone. The adapter then only bridges `mic`, `files` and `notify` to native.
2. **The launch URL.** `GET /api/plugins/ripple/launch` already returns `dash`: the dock-mode canvas with `channel=dash`, so turns from Dash are labelled as such.
3. **Reachability.**
   - The canvas server must be reachable from the phone: bind a tailnet address with `tls_cert`/`tls_key` from `tailscale cert`.
   - WebCrypto needs a secure context, so plain http off loopback does not work.
4. **Mic.**
   - Either native speech-to-text in Dash, returning text to `mic.stop`, or record a clip and `POST` it to `/api/plugins/ripple/transcribe` (base64, 6 MB cap) with the dashboard token.
   - Never hand the mic to the WebView's framed canvas.
5. **Turn routing.** Nothing new is needed: `POST /api/turn` on the canvas server reaches Ripple's chat with `allow_gateway_injection` on.

No change in `kvnloo/dash` is needed for the web host or the desktop plugin.

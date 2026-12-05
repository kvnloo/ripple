# Ripple for Hermes

One plugin package (id `ripple`, folder `plugin/`) puts the Ripple canvas in Hermes Desktop, in a
browser tab as a web app, and on Dash's stage. Every surface loads the same build from one loopback
canvas server, so one room shows the same cards everywhere. How the surfaces split the work:
[`HOSTS.md`](HOSTS.md).

## Install

```sh
hermes plugins install kvnloo/ripple#plugin --enable   # from GitHub
bin/ripple-plugin-install                              # from a checkout (rebuilds first)
hermes plugins list | grep ripple                      # readback
```

The desktop half is opt-in: Hermes Desktop → Capabilities → Plugins → Ripple, toggle it on.

`bin/ripple-plugin-install` sets `plugins.entries.ripple.allow_gateway_injection: true`. That lets a
turn typed or spoken on the canvas reach the chat that opened Ripple when no chat composer is on
screen (fullscreen, a browser tab, Dash). Only that one chat receives canvas turns.

## The shapes

| Shape | How to get it | What it is |
| --- | --- | --- |
| Inline card | the agent writes `::ripple{doc="<id>" card="<id>"}` in a reply (the bundled skill tells it how) | one live card in the transcript, with Open widget and Fullscreen |
| Widget | ⌘K "Ripple: open widget", or ask "open ripple" (`ripple_open`) | a pane docked right of the chat (`?mode=dock`) |
| Split | the widget's Split button, ⌘K "Ripple: split widget", or `ripple_split(card_ids)` | another pane, `ripple:<doc>:<n>`, on the same doc; up to 6 |
| Fullscreen | the widget's Fullscreen button, ⌘K "Ripple: fullscreen canvas", the sidebar "Ripple" entry, or `ripple_open(mode="canvas")` | the canvas takes the main zone with a talk bar; sidebars and status bar hide and come back on close (Esc) |

All of them are views over one doc: an edit in one shows in every other. Panes the app hides pause
(`host.paneVisibility`). Where the app has no `openWorkspace`, fullscreen opens the `/ripple` page.

Agent tools: `ripple_open(mode, focus?)`, `ripple_split(card_ids)`, `ripple_close()`, `ripple_put(text)`.

## Talking to the agent

The talk bar takes typed text or the mic. On the desktop, the mic records in the app's renderer
(under the app's microphone grant, never inside a frame) and `POST /api/plugins/ripple/transcribe`
turns the clip into text with Hermes's configured speech-to-text. In the web app, the browser's own
speech recognition does it. Either way the text becomes a turn: `POST /api/turn` on the canvas server.

The plugin injects that turn into Ripple's chat: the chat that last called a Ripple tool or answered
a canvas turn. With no chat bound yet, the desktop half sends it to the composer on screen. The
reply lands on the canvas as a card from Hermes, which every view shows.

## Web app

`GET /api/plugins/ripple/launch` (or `$HERMES_HOME/ripple/launch.json`) returns the URLs with a
per-launch token in `#t=`:

- `app`: the web app (`/app.html`): widgets, split and fullscreen in any browser, phone included.
- `web`: the bare canvas in a browser tab.
- `dash`: the canvas for Dash's stage (`dash://stage?url=<dash URL>`), the path `bin/ripple-review` uses.

Standalone, without Hermes: `python3 plugin/canvas_server.py --host <tailnet IP> --tls-cert … --tls-key …`
prints the same URLs. Off loopback, serve https (`tailscale cert`): WebCrypto requires a secure context.

## Building

```sh
cd canvas && npm ci && npm run build:plugin   # → plugin/canvas/, plugin/desktop/plugin.js
npm run build:plugin:check                    # what CI runs: the committed build matches a fresh one
```

`plugin/desktop/plugin.js` is one readable ESM file (not minified, ~20 KB) that imports only
`@hermes/plugin-sdk`, `react` and `react/jsx-runtime`. It frames the canvas from the loopback server
rather than bundling it, so the desktop half stays small and the canvas is the same build the web
app serves.

## Extending

Card types render through the canvas's card registry (`nodeTypes` in `canvas/src/cards/index.ts`).
Ephemeral-ui components and other apps' interactive components plug in there; they are not built yet.

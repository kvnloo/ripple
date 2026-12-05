# Ripple for Hermes

One plugin package (id `ripple`) that puts the Ripple canvas inside the Hermes desktop app, in a
browser tab, and on Dash's stage. Every surface loads the same Vite build (`canvas/dist`) from one
loopback server, so one room shows the same cards everywhere.

## Install

```sh
bin/ripple-plugin-install          # builds canvas/, copies this folder to $HERMES_HOME/plugins/ripple, enables it
hermes plugins list | grep ripple  # readback
```

Then in the desktop app: Capabilities > Plugins > Ripple, toggle it on.

The installer sets `plugins.entries.ripple.allow_gateway_injection: true`. That lets a turn typed or
spoken on the canvas reach the chat that opened Ripple when no chat composer is on screen
(fullscreen, a browser tab, Dash). Only that one chat receives canvas turns.

## The three shapes

| Shape | How to get it | What it is |
| --- | --- | --- |
| Widget | ask any chat "open ripple", or palette "Ripple: open" | a docked pane at `?mode=dock`; closes on Esc or when its decision resolves |
| Split | the widget's Split button, palette "Ripple: split", or the agent's `ripple_split(card_ids)` | one pane per card (`?mode=dock&focus=<card>`), all on one Loro doc |
| Fullscreen | the widget's Fullscreen button, the sidebar "Ripple" entry, or `ripple_open(mode="canvas")` | the `/ripple` page at `?mode=canvas`, with a talk bar |

Agent tools: `ripple_open(mode, focus?)`, `ripple_split(card_ids)`, `ripple_close()`, `ripple_put(text)`.

## Talking to the agent

A turn from the talk bar (typed, or `mic`) goes to `POST /api/turn` on the canvas server. The plugin
injects it into Ripple's chat: the chat that last called a Ripple tool or answered a canvas turn. When
no chat is bound yet, the desktop half sends it to the composer on screen instead. The reply lands on
the canvas as a card from Hermes.

## Web and Dash

`GET /api/plugins/ripple/launch` (or `$HERMES_HOME/ripple/launch.json`) returns the URLs with a
per-launch token in `#t=`. `web` is the plain browser tab (`?channel=web`). `dash` is the same canvas
for Dash: `dash://stage?url=<dash URL>`, the path `bin/ripple-review` already uses. Dash needs no
separate build. Off loopback, serve over https (`tailscale cert`): WebCrypto requires a secure context.

## Extending

Card types render through the canvas's card registry (`nodeTypes` in `canvas/src/cards/index.ts`). Ephemeral-ui components
and other apps' interactive components plug in there; they are not built yet.

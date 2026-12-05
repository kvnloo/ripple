---
name: canvas
description: "Use when showing the user a Ripple canvas card inline: write ::ripple{card=\"<id>\"} on its own line."
---

# Ripple canvas in chat

In Hermes Desktop with the Ripple desktop half on, a line of its own in your reply

    ::ripple{card="te-hermes-3"}

shows the user's Ripple canvas inline, focused on that card, with buttons to open it as a widget or
fullscreen. `::ripple{}` with no card shows the whole canvas. Both attributes are optional:

- `card`: a card id on the canvas (letters, digits, `-`, `_`; up to 64). Ids come from `ripple_put`
  (`te-hermes-<seq>`) or from what the user said on the canvas.
- `doc`: the canvas id, only when you were given one. A different canvas than the one open renders a
  note instead of a card.

Anything else in the braces makes the line render as nothing, so keep it to those two.

Elsewhere (CLI, messaging, the web dashboard without the desktop half) the line shows as text; use
`ripple_open` when the user should see the canvas there, and `ripple_put` to write a card on it.

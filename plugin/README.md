# hermes-ripple

Ripple as a Hermes plugin: the Room bridge (hermes-meetings #15, vendored in `bridge/`, see
`bridge/VENDORED.md`) plus MCP Apps and ephemeral-ui cards on the shared canvas, executed only on the
machine that has the app. Design and threat model: [`docs/APPS.md`](../docs/APPS.md) (CONTRACT v2 proposal).

```sh
hermes plugins install https://github.com/kvnloo/ripple#plugin --enable
hermes config set plugins.entries.hermes-ripple.settings.owner_only true      # owner-only profile
hermes ripple open            # canvas + app sandbox on two loopback origins (prints the room_origins line to set)
hermes ripple dock            # the same at dock size (role "dock": same owner, same agent session)
hermes ripple apps            # your MCP App servers, the ephemeral-ui catalog, what is shared
hermes ripple join -          # headless join (the bridge's `hermes room join`)
```

Nothing is shared until you say so:

```yaml
plugins:
  entries:
    hermes-ripple:
      settings:
        ripple_shared_apps:
          - {app: "mcp:counter", auto_read_only: true}   # read-only tools run without asking
          - "mcp:notes"                                  # every call asks you once per tool per room
          - "eui:*"                                      # ephemeral-ui catalog cards
        ripple_eui_path: ~/src/ephemeral-ui               # as RIPPLE_EUI for bin/ripple-cards
        ripple_machine_name: "Kevin's Studio"             # shown on every card: "runs on: Kevin's Studio"
```

Agent tools: the seven `room_*` tools of the bridge, `ripple_show` (put an MCP App or catalog card on the
canvas), `ripple_apps`, `ripple_request_call` (ask another person's app; they approve each request).

`web/` is built from `apps-host/` (`npm run build` there); do not edit it by hand.

Tests: `tests/` (this plugin) and `bridge/tests/` (carried over from #15), with
`pip install -r tests/requirements.txt`.

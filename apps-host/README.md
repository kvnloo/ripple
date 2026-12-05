# @kvnloo/ripple-apps-host

The canvas side of MCP Apps (SEP-1865, 2026-01-26) for Ripple: a host with a sandbox proxy on a different
origin, CSP from `_meta.ui.csp`, `ui/initialize`, and `tools/call` proxied over the room to the machine
that runs the app. The canvas imports one thing, `AppCardNode`, and registers it as the `app` node type.
See [`docs/APPS.md`](../docs/APPS.md).

```sh
npm ci
npm test              # unit: room rules, CSP vectors (shared with plugin/apps/csp.py), JSON-RPC
npm run typecheck
npm run build         # harness + sandbox proxy → ../plugin/web (served by `hermes ripple open`)
npm run build:check   # the committed plugin/web matches the sources
npm run licenses      # every package permissive (MIT)
RIPPLE_EUI=~/src/ephemeral-ui npm run test:e2e   # two peers in Playwright (needs ~/.venvs/ripple or RIPPLE_PYTHON)
```

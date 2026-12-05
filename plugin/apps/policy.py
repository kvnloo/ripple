"""What the owner shares to rooms, and how a call from the room gets permission to run.

``ripple_shared_apps`` (default ``[]``: nothing is shared) lists app ids:

- ``"mcp:<server>"``: that MCP server's apps may be shown in rooms; every call asks.
- ``{"app": "mcp:<server>", "auto_read_only": true, "tools": ["get_count", ...]}``: read-only tools
  (``readOnlyHint``) run without asking; ``tools`` (optional) limits which tools a View may call.
- ``"eui:<kind>"`` or ``"eui:*"``: ephemeral-ui catalog cards (sample data, no tools).

There is no wildcard for MCP servers.
"""
from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Any, Callable, Optional

APP_ID = re.compile(r"^(?:mcp:[A-Za-z0-9_.\-]{1,64}|eui:(?:\*|[a-z][a-z0-9-]{0,63}))$")


@dataclass(frozen=True)
class Share:
    app: str
    tools: Optional[frozenset] = None  # None: every app-visible tool of the server
    auto_read_only: bool = False

    def allows_tool(self, name: str) -> bool:
        return self.tools is None or name in self.tools


def parse_shares(raw: Any) -> dict[str, Share]:
    """Malformed entries are ignored (never widened)."""
    out: dict[str, Share] = {}
    for entry in raw if isinstance(raw, list) else []:
        if isinstance(entry, str):
            entry = {"app": entry}
        if not isinstance(entry, dict) or not isinstance(entry.get("app"), str) or not APP_ID.match(entry["app"]):
            continue
        tools = entry.get("tools")
        if tools is not None:
            if not isinstance(tools, list) or not all(isinstance(t, str) for t in tools):
                continue
            tools = frozenset(tools)
        out[entry["app"]] = Share(entry["app"], tools, entry.get("auto_read_only") is True)
    return out


class SharePolicy:
    def __init__(self, raw: Callable[[], Any]):
        self._raw = raw

    def get(self, app: str) -> Optional[Share]:
        shares = parse_shares(self._raw())
        if app in shares:
            return shares[app]
        if app.startswith("eui:") and "eui:*" in shares:
            return Share(app)
        return None

    def listing(self) -> list[dict]:
        return [{"app": s.app, "tools": sorted(s.tools) if s.tools is not None else "all",
                 "auto_read_only": s.auto_read_only} for s in parse_shares(self._raw()).values()]

"""Which MCP servers the owner has, and which of their tools are apps (declare ``_meta.ui``).

Two sources: the ``mcp_servers`` of the owner's Hermes config, and ``ripple_local_servers`` (local
servers the owner opts into for Ripple only, same shape). A Hermes entry wins a name clash. Nothing is
contacted until the owner (or their agent) asks for the app list or shows an app.
"""
from __future__ import annotations

import logging
import os
import threading
import time
from pathlib import Path
from typing import Any, Callable, Optional

logger = logging.getLogger(__name__)

TOOLS_TTL = 300.0
NAME_CHARS = frozenset("abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-.")


def load_hermes_servers() -> dict:
    """``mcp_servers`` from the active Hermes profile. Public API first, then the file itself."""
    try:
        from hermes_cli.config import load_config  # public plugin API (hermes_cli.config: whole module)
        servers = (load_config() or {}).get("mcp_servers") or {}
        return servers if isinstance(servers, dict) else {}
    except Exception:  # not inside Hermes (tests, `hermes ripple` before Hermes imports), or an old Hermes
        pass
    home = Path(os.environ.get("HERMES_HOME") or Path.home() / ".hermes")
    try:
        import yaml
        data = yaml.safe_load((home / "config.yaml").read_text()) or {}
    except (OSError, ValueError, ImportError):
        return {}
    servers = data.get("mcp_servers") if isinstance(data, dict) else None
    return servers if isinstance(servers, dict) else {}


def ui_meta(tool: dict) -> Optional[dict]:
    """The tool's ``_meta.ui`` (or the deprecated flat ``ui/resourceUri``), normalised; ``None`` if not an app tool."""
    meta = tool.get("_meta") or {}
    ui = meta.get("ui") if isinstance(meta.get("ui"), dict) else {}
    uri = ui.get("resourceUri") or meta.get("ui/resourceUri")
    if not isinstance(uri, str) or not uri.startswith("ui://"):
        return None
    visibility = ui.get("visibility")
    if not isinstance(visibility, list) or not visibility:
        visibility = ["model", "app"]
    return {"resourceUri": uri, "visibility": [v for v in visibility if v in ("model", "app")]}


def tool_info(tool: dict) -> Optional[dict]:
    ui = ui_meta(tool)
    if ui is None:
        return None
    annotations = tool.get("annotations") or {}
    return {
        "name": tool.get("name"), "title": tool.get("title") or (annotations.get("title") if annotations else None),
        "description": (tool.get("description") or "")[:500], "resourceUri": ui["resourceUri"],
        "visibility": ui["visibility"], "readOnly": annotations.get("readOnlyHint") is True,
        "inputSchema": tool.get("inputSchema") if isinstance(tool.get("inputSchema"), dict) else {"type": "object"},
    }


class Discovery:
    def __init__(self, pool, hermes_servers: Callable[[], dict], local_servers: Callable[[], Any]):
        self.pool = pool
        self._hermes, self._local = hermes_servers, local_servers
        self._cache: dict[str, tuple[float, list[dict]]] = {}
        self._lock = threading.Lock()

    def sources(self) -> dict[str, dict]:
        """``{name: {"source": "hermes"|"local", "config": {...}}}`` for every enabled, well-named server."""
        out: dict[str, dict] = {}
        local = self._local() or {}
        for source, servers in (("local", local if isinstance(local, dict) else {}), ("hermes", self._hermes() or {})):
            for name, config in servers.items():
                if not isinstance(name, str) or not name or set(name) - NAME_CHARS or not isinstance(config, dict):
                    continue
                if config.get("enabled") is False:
                    continue
                out[name] = {"source": source, "config": config}  # hermes written last: it wins a clash
        return out

    def configs(self) -> dict[str, dict]:
        return {name: entry["config"] for name, entry in self.sources().items()}

    def tools(self, server: str, refresh: bool = False) -> list[dict]:
        """App tools (with ``_meta.ui``) of one server, cached for a few minutes."""
        with self._lock:
            hit = self._cache.get(server)
            if hit and not refresh and time.monotonic() - hit[0] < TOOLS_TTL:
                return hit[1]
        found = [info for info in (tool_info(t) for t in self.pool.list_tools(server)) if info and info["name"]]
        with self._lock:
            self._cache[server] = (time.monotonic(), found)
        return found

    def apps(self, refresh: bool = False) -> list[dict]:
        """Every server that has at least one app tool. Servers that fail are listed with their error."""
        listed = []
        for name, entry in sorted(self.sources().items()):
            try:
                tools = self.tools(name, refresh)
            except Exception as exc:  # McpError and anything a broken server does
                listed.append({"app": f"mcp:{name}", "server": name, "source": entry["source"], "error": str(exc)[:200]})
                continue
            if tools:
                listed.append({"app": f"mcp:{name}", "server": name, "source": entry["source"],
                               "entry_tools": [t["name"] for t in tools if "model" in t["visibility"]],
                               "tools": [{k: t[k] for k in ("name", "readOnly", "visibility", "resourceUri")}
                                         for t in tools]})
        return listed

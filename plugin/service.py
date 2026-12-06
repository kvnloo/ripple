"""``RippleService``: the #15 room bridge plus MCP Apps on the canvas (docs/APPS.md).

The ``room_*`` tools behave exactly as in the bridge. Added here:

- ``ripple_show``: put an MCP App (or an ephemeral-ui catalog card) on the canvas as an ``app`` card.
- ``ripple_apps``: list the owner's app servers, the catalog, and what is shared.
- ``ripple_request_call``: ask *another* person's machine to run a tool of their app card. The other
  owner approves every such request; this bridge cannot run anyone else's tools.

Calls from the room into apps this machine runs are handled by ``apps.calls.AppCalls``.
"""
from __future__ import annotations

import base64
import hashlib
import json
import platform
import secrets
import threading
import time
from pathlib import Path
from typing import Any, Callable, Iterable, Optional

from jsonschema import Draft202012Validator

from .apps import cards, catalog
from .apps.calls import AppCalls, Published
from .apps.discovery import Discovery, load_hermes_servers
from .apps.mcp_client import McpPool
from .apps.policy import SharePolicy
from .bridge import protocol
from .bridge.consent import Approver
from .bridge.envelope import defang
from .bridge.tools import MAX_WAIT, RoomService

TOOLSET = "ripple"
CARD_SIZE = (420, 360)


class RippleService(RoomService):
    def __init__(self, config: Callable[[str, Any], Any], approver: Approver, *, state_dir: Callable[[], Path],
                 session_cwd: Callable[[], str] = lambda: "", port: Optional[int] = None, pool=None,
                 hermes_servers: Callable[[], dict] = load_hermes_servers):
        super().__init__(config, approver, state_dir=state_dir, session_cwd=session_cwd, port=port)
        self.discovery = Discovery(None, hermes_servers, lambda: config("ripple_local_servers", {}))
        self.pool = pool or McpPool(self.discovery.configs)
        self.discovery.pool = self.pool
        self.shares = SharePolicy(lambda: config("ripple_shared_apps", []))
        self.published: dict[tuple[str, str], Published] = {}
        self.calls = AppCalls(self)
        self.hub.app_calls = self.calls.receive
        self.guard._extra = lambda: [*(config("room_guard_tools", []) or []), "ripple_show", "ripple_request_call"]
        self._catalog: Optional[tuple[str, float, dict]] = None
        self._catalog_lock = threading.Lock()

    def stop(self) -> None:
        super().stop()
        self.pool.close()

    # ── the #15 loop, plus app-call approvals ───────────────────────────

    def _ready(self) -> list[dict]:
        pairing = super()._ready()
        self.calls.process_approvals(self.approver)
        return pairing

    def _wait(self, seconds: float, room_id: str = "") -> list[dict]:
        deadline = time.monotonic() + min(seconds, MAX_WAIT)
        results: list[dict] = []
        while seconds:
            with self.hub.changed:
                woke = self.hub.changed.wait_for(
                    lambda: self.hub.has_pending() or self.hub.has_news(room_id) or self.calls.has_pending(),
                    timeout=max(0.0, deadline - time.monotonic()))
            if not woke:
                break
            if self.hub.has_pending():
                results += self.hub.process_pending(self.approver)
            if self.calls.has_pending():
                self.calls.process_approvals(self.approver)
            if self.hub.has_news(room_id) or time.monotonic() >= deadline:
                break
        return results

    # ── helpers ──────────────────────────────────────────────────────────

    def machine(self) -> str:
        label = self.config("ripple_machine_name", "") or self.config("room_machine_name", "")
        return str(label or f"{platform.system()}-{platform.machine()}".lower())[:100]

    def runs_on(self, room) -> dict:
        return {"peerId": room.peer, "name": str(self.config("ripple_owner_name", "") or "")[:100],
                "machine": self.machine()}

    def load_catalog(self) -> dict:
        path = str(self.config("ripple_catalog_path", "") or "")
        kit = str(self.config("ripple_eui_path", "") or "")
        if not path and kit:
            path = str(Path(kit).expanduser() / "catalog" / "catalog.json")
        with self._catalog_lock:
            try:
                mtime = Path(path).expanduser().stat().st_mtime if path else 0.0
            except OSError:
                mtime = 0.0
            if self._catalog and self._catalog[0] == path and self._catalog[1] == mtime:
                return self._catalog[2]
            data = catalog.load(path)
            self._catalog = (path, mtime, data)
            return data

    def _publish(self, room, args: dict, data: dict, html: bytes, published: Optional[Published]) -> dict:
        ref = {"sha256": hashlib.sha256(html).hexdigest(), "size": len(html), "mime": cards.APP_MIME}
        data = {**data, "html": ref}
        if "x" not in args and not (room.context or {}).get("selection"):
            # with nothing selected, beside this agent's last card rather than on top of it at the origin
            last = next(reversed(room.authored.values()), None)
            if last is not None and isinstance(last.get("x"), (int, float)) and isinstance(last.get("w"), (int, float)):
                args = {**args, "x": last["x"] + last["w"] + 40, "y": args.get("y", last.get("y", 0))}
        card = self._card(room, "app", data, args, size=CARD_SIZE)
        self.hub.send(room, protocol.message("app", card=card, blobs={ref["sha256"]: base64.b64encode(html).decode()}))
        self.hub.remember_authored(room, card)
        if published is not None:
            published.card_id = card["id"]
            self.published[(room.key[0], card["id"])] = published
        return card

    # ── tools ────────────────────────────────────────────────────────────

    def ripple_show(self, args: dict) -> dict:
        source = args["source"]
        app = f"mcp:{source[4:].partition('/')[0]}" if source.startswith("mcp:") else f"eui:{source[4:].split('/')[0]}"
        if self.shares.get(app) is None:  # before anything else: an unshared app is never even started
            raise ValueError(f"{app} is not shared. Only your owner can share it: add it to ripple_shared_apps"
                             + (" (or eui:* for every catalog card)." if app.startswith("eui:") else "."))
        self._ready()
        room = self.hub.select(args.get("roomId", ""))
        if source.startswith("eui:"):
            return self._show_catalog(room, args, source[4:])
        return self._show_mcp(room, args, source[4:])

    def _show_mcp(self, room, args: dict, ref: str) -> dict:
        server, _, tool_name = ref.partition("/")
        app = f"mcp:{server}"
        share = self.shares.get(app)
        if share is None:
            raise ValueError(f"{app} is not shared. Only your owner can share it: add it to ripple_shared_apps.")
        tools = {t["name"]: t for t in self.discovery.tools(server)}
        tool = tools.get(tool_name)
        if tool is None:
            raise ValueError(f"{server} has no app tool {tool_name!r}. App tools: {', '.join(sorted(tools)) or 'none'}")
        if "model" not in tool["visibility"]:
            raise ValueError(f"{tool_name} is callable by its app only, not by an agent.")
        arguments = cards.clean_input(args.get("arguments") or {})
        error = next(iter(Draft202012Validator(tool["inputSchema"]).iter_errors(arguments)), None)
        if error is not None:
            raise ValueError(f"arguments do not match {tool_name}'s input schema")
        if not tool["readOnly"]:
            decision = self.approver.approve(
                "ripple_show", f"Run {tool_name} on {server} and show its app to everyone in Room {room.key[0]}.",
                f"hermes-ripple:show:{room.key[0]}:{server}:{tool_name}")
            if not decision.approved:
                return {"ok": False, "error": "Your owner did not approve running that tool for the room."}
        result = cards.clean_result(self.pool.call_tool(server, tool_name, arguments, read_only=tool["readOnly"]))
        html, content_ui = cards.html_from_resource(self.pool.read_resource(server, tool["resourceUri"]),
                                                    tool["resourceUri"])
        app_tools = [t for t in tools.values() if t["resourceUri"] == tool["resourceUri"] and "app" in t["visibility"]
                     and share.allows_tool(t["name"])]
        title = str(args.get("title") or tool.get("title") or f"{server} · {tool_name}")
        data = cards.app_card_data(
            title=title, source="mcp", html_ref={}, ui=cards.ui_settings(content_ui), tool_input=arguments,
            tool_result=result, tools=app_tools, runs_on=self.runs_on(room),
            app={"id": app, "server": server, "tool": tool_name, "resourceUri": tool["resourceUri"]})
        published = Published(room.key[0], "", app, server, title, {t["name"]: t for t in app_tools})
        card = self._publish(room, args, data, html, published)
        return {"ok": True, "cardId": card["id"], "state": "ghost", "runsOn": data["runsOn"]["machine"],
                "callableTools": sorted(published.tools),
                "note": "The app card is a ghost in the Agent Tray until someone places it. Its tools run only on "
                        "this machine, under your owner's approval policy."}

    def _show_catalog(self, room, args: dict, ref: str) -> dict:
        data_catalog = self.load_catalog()
        kind, fixture = catalog.find(data_catalog, ref)
        app = f"eui:{kind['kind']}"
        if self.shares.get(app) is None:
            raise ValueError(f"{app} is not shared. Only your owner can share it: add it (or eui:*) to "
                             "ripple_shared_apps.")
        html = catalog.export_html(str(self.config("ripple_eui_path", "") or ""), catalog.card_app(kind, fixture),
                                   kind["kind"], esbuild=str(self.config("ripple_esbuild", "") or ""))
        data = cards.app_card_data(
            title=str(args.get("title") or catalog.card_title(kind, fixture)), source="ephemeral-ui", html_ref={},
            ui={"csp": {}}, tool_input={}, tool_result=None, tools=[], runs_on=self.runs_on(room),
            app={"id": app, "kind": kind["kind"], "fixture": str(fixture.get("id") or "")[:128],
                 "catalogVersion": str(data_catalog.get("version") or "")})
        card = self._publish(room, args, data, html, None)
        return {"ok": True, "cardId": card["id"], "state": "ghost", "fixture": data["app"]["fixture"]}

    def ripple_apps(self, args: dict) -> dict:
        out: dict[str, Any] = {"ok": True, "shared": self.shares.listing(), "machine": self.machine()}
        if args.get("servers", True):
            out["servers"] = self.discovery.apps(refresh=bool(args.get("refresh")))
        try:
            out["catalog"] = catalog.listing(self.load_catalog(), limit=args.get("catalog_limit", 200))
        except catalog.CatalogError as exc:
            out["catalog_error"] = str(exc)
        out["recent_calls"] = self.calls.log[-20:]
        return out

    def ripple_request_call(self, args: dict) -> dict:
        self._ready()
        room = self.hub.select(args.get("roomId", ""))
        if (room.key[0], args["cardId"]) in self.published:
            raise ValueError("That app runs on this machine; its View calls it directly.")
        call = {"id": secrets.token_urlsafe(18), "cardId": args["cardId"], "tool": args["tool"],
                "arguments": cards.clean_input(args.get("arguments") or {}), "at": int(time.time() * 1000),
                "by": self._author(room)}
        reason = " ".join(defang(args["reason"], 500).split())
        self.hub.send(room, protocol.message("app_request", call=call, reason=reason))
        return {"ok": True, "callId": call["id"],
                "note": "Sent as a request card. The app's owner must approve it; the result appears on the card."}


_ID = {"type": "string", "pattern": r"^[A-Za-z0-9_.:\-]{1,128}$"}
_GEOMETRY = {k: {"type": "number"} for k in ("x", "y", "w", "h")}
_ROOM = {"roomId": {"type": "string", "description": "Needed only when several rooms are connected."}}

TOOLS: dict[str, tuple[str, dict]] = {
    "ripple_show": (
        "Show an app on the shared canvas, for everyone in the room. source is mcp:<server>/<tool> (an MCP App "
        "tool of one of your owner's MCP servers; it runs on this machine) or eui:<kind>[/<app>[/<state>]] (an "
        "ephemeral-ui catalog card). Only apps your owner shared can be shown. The card arrives as a ghost.",
        {"type": "object", "additionalProperties": False, "required": ["source"], "properties": {
            "source": {"type": "string", "pattern": r"^(?:mcp:[A-Za-z0-9_.\-]{1,64}/[A-Za-z0-9_.:/\-]{1,128}"
                                                    r"|eui:[a-z][a-z0-9-]*(?:/[a-z0-9-]+(?:/[a-z]+)?)?)$"},
            "arguments": {"type": "object", "description": "Arguments for the MCP tool."},
            "title": {"type": "string", "maxLength": 200}, **_GEOMETRY, **_ROOM}}),
    "ripple_apps": (
        "List your owner's MCP App servers and tools, the ephemeral-ui catalog, what is shared to rooms, and recent "
        "calls from the room.",
        {"type": "object", "additionalProperties": False, "properties": {
            "refresh": {"type": "boolean"}, "servers": {"type": "boolean"},
            "catalog_limit": {"type": "integer", "minimum": 0, "maximum": 500}}}),
    "ripple_request_call": (
        "Ask the owner of an app card on the canvas (another person's machine) to run one of its tools. It never runs "
        "here and never runs without that owner's approval; the outcome shows on the card.",
        {"type": "object", "additionalProperties": False, "required": ["cardId", "tool", "reason"], "properties": {
            "cardId": _ID, "tool": {"type": "string", "pattern": r"^[A-Za-z0-9_.:/\-]{1,128}$"},
            "arguments": {"type": "object"}, "reason": {"type": "string", "minLength": 1, "maxLength": 500},
            **_ROOM}}),
}


def make_handler(service: RippleService, name: str) -> Callable:
    validator = Draft202012Validator(TOOLS[name][1])

    def handle(args, **_kw) -> str:
        if not service.enabled():
            return json.dumps({"ok": False, "error": "Set owner_only only on an authenticated owner-only profile."})
        try:
            args = args or {}
            error = next(iter(validator.iter_errors(args)), None)
            if error is not None:
                where = ".".join(str(p) for p in error.absolute_path) or "arguments"
                raise ValueError(f"Invalid {where[:80]}: fails '{error.validator}'.")
            return json.dumps(getattr(service, name)(args), default=str)
        except protocol.ProtocolError as exc:
            return json.dumps({"ok": False, "error": f"Not allowed by the Room protocol: {exc}"})
        except (ValueError, RuntimeError) as exc:
            return json.dumps({"ok": False, "error": str(exc)})
        except (ImportError, OSError) as exc:
            return json.dumps({"ok": False, "error": f"Ripple operation failed: {type(exc).__name__}"})

    return handle

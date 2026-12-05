"""Calls from the room into apps this machine runs (docs/APPS.md §4).

A View on any device calls ``tools/call``; the host there writes an ``AppCall`` into the room; the page
of the machine that runs the app forwards it here as ``app_call`` inside the untrusted envelope. Only
this module decides whether it runs, and it decides from *local* state, never from the room:

1. **Replay**: a call id runs at most once (ids are remembered on disk); ``at`` must be recent.
2. **Binding**: ``cardId`` must be a card this bridge published in this room; the tool must belong to
   that card's MCP server and be callable by apps (``visibility`` has ``app``). The room cannot point a
   card at another server or tool (confused deputy).
3. **Sharing**: the app must still be in ``ripple_shared_apps`` (and the tool in its ``tools``).
4. **Arguments**: JSON Schema of the tool's ``inputSchema``; size-capped. They are data for the tool,
   never shown to the model outside the untrusted envelope.
5. **Approval**: ``auto_read_only`` apps run ``readOnlyHint`` tools at once; anything else asks the owner
   once per tool per room (a denial holds for a minute); a call an *agent* requested asks every time.
"""
from __future__ import annotations

import json
import logging
import queue
import threading
import time
from collections import OrderedDict
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Callable, Optional

from jsonschema import Draft202012Validator, SchemaError

logger = logging.getLogger(__name__)

PAST_WINDOW = 300.0  # seconds a call may be old when it reaches this bridge
FUTURE_WINDOW = 60.0  # clock skew tolerated
PENDING_TTL = 600.0
DENIAL_COOLDOWN = 60.0
MAX_PENDING = 50
MAX_SEEN = 5000
MAX_QUEUE = 200


@dataclass
class Published:
    """What this bridge put on the canvas: the authority a card carries lives here, not in the room."""
    room_id: str
    card_id: str
    app: str
    server: str
    title: str
    tools: dict  # name -> tool_info (discovery.tool_info), app-visible tools of the server only


@dataclass
class Pending:
    room: Any
    call: dict
    source: str
    published: Published
    tool: dict
    since: float = field(default_factory=time.monotonic)


class SeenCalls:
    """Call ids that already ran or were refused, per room, persisted so a restart cannot replay them."""

    def __init__(self, path: Callable[[], Path]):
        self._path = path
        self._ids: "OrderedDict[str, float]" = OrderedDict()
        self._loaded = False
        self._lock = threading.Lock()

    def _load(self):
        if self._loaded:
            return
        self._loaded = True
        try:
            data = json.loads(self._path().read_text())
            for key, at in data.items() if isinstance(data, dict) else []:
                self._ids[str(key)] = float(at)
        except (OSError, ValueError, TypeError):
            pass

    def add(self, room_id: str, call_id: str) -> bool:
        """False if already seen."""
        key = f"{room_id}/{call_id}"
        with self._lock:
            self._load()
            if key in self._ids:
                return False
            self._ids[key] = time.time()
            while len(self._ids) > MAX_SEEN:
                self._ids.popitem(last=False)
            try:
                path = self._path()
                path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
                tmp = path.with_suffix(".tmp")
                tmp.write_text(json.dumps(self._ids))
                tmp.replace(path)
            except OSError as exc:
                logger.warning("hermes-ripple: cannot persist seen calls (%s)", type(exc).__name__)
            return True


class Grants:
    """The owner's yes per (room, app, tool), kept on disk so a Hermes restart does not ask again (Q6).

    Scoped to one room: a new room asks again. Agent requests are never granted here (they ask every time).
    Revoke by deleting ``app-grants.json`` in the plugin's state directory.
    """

    def __init__(self, path: Callable[[], Path]):
        self._path = path
        self._keys: Optional[set[tuple]] = None

    def _load(self) -> set[tuple]:
        if self._keys is None:
            self._keys = set()
            try:
                data = json.loads(self._path().read_text())
                for item in data if isinstance(data, list) else []:
                    if isinstance(item, list) and len(item) == 3 and all(isinstance(x, str) for x in item):
                        self._keys.add(tuple(item))
            except (OSError, ValueError):
                pass
        return self._keys

    def __contains__(self, key: tuple) -> bool:
        return key in self._load()

    def add(self, key: tuple) -> None:
        keys = self._load()
        if key in keys:
            return
        keys.add(key)
        try:
            path = self._path()
            path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
            tmp = path.with_suffix(".tmp")
            tmp.write_text(json.dumps(sorted(list(k) for k in keys)))
            tmp.chmod(0o600)
            tmp.replace(path)
        except OSError as exc:
            logger.warning("hermes-ripple: cannot persist app grants (%s)", type(exc).__name__)


class AppCalls:
    def __init__(self, service):
        self.service = service
        self.seen = SeenCalls(lambda: service.state_dir() / "seen-calls.json")
        self._queue: "queue.Queue[tuple]" = queue.Queue(MAX_QUEUE)
        self._pending: "OrderedDict[str, Pending]" = OrderedDict()
        self._granted = Grants(lambda: service.state_dir() / "app-grants.json")
        self._denied: dict[tuple, float] = {}
        self._lock = threading.Lock()
        self._worker: Optional[threading.Thread] = None
        self.log: list[dict] = []  # decisions, for the owner (``ripple_apps``) and tests

    # ── intake (transport thread, hub lock held: never block) ───────────

    def receive(self, room, tab, envelope: dict) -> None:
        try:
            self._queue.put_nowait(("call", room, envelope))
        except queue.Full:
            logger.warning("hermes-ripple: app call queue full; dropping a call")
            return
        self._ensure_worker()

    def _ensure_worker(self):
        with self._lock:
            if self._worker is None or not self._worker.is_alive():
                self._worker = threading.Thread(target=self._run, name="hermes-ripple-calls", daemon=True)
                self._worker.start()

    def _run(self):
        while True:
            try:
                kind, *rest = self._queue.get(timeout=30)
            except queue.Empty:
                return
            try:
                if kind == "call":
                    self._handle(*rest)
                elif kind == "execute":
                    self._execute(*rest)
            except Exception:  # never let one call kill the worker
                logger.exception("hermes-ripple: app call failed")

    # ── deciding ─────────────────────────────────────────────────────────

    def _reply(self, room, call: dict, status: str, result: Optional[dict] = None, error: Optional[str] = None):
        from ..bridge import protocol  # noqa: WPS433 (package-relative, lazy: tests load bridge standalone)
        self.log.append({"callId": call.get("id"), "tool": call.get("tool"), "status": status,
                         **({"error": error} if error else {})})
        del self.log[:-200]
        try:
            self.service.hub.send(room, protocol.message("app_result", callId=call["id"], cardId=call["cardId"],
                                                         status=status, result=result,
                                                         error=(error or None) and error[:500]))
        except ValueError as exc:
            logger.info("hermes-ripple: app_result not delivered (%s)", exc)

    def _handle(self, room, envelope: dict) -> None:
        call, source = envelope["call"], envelope["source"]
        room_id = room.key[0]
        now = time.time()
        at = float(call.get("at", 0)) / 1000.0
        if not self.seen.add(room_id, call["id"]):
            logger.info("hermes-ripple: duplicate app call %s ignored", call["id"])
            return  # its first copy has (or will have) its own result
        if at < now - PAST_WINDOW or at > now + FUTURE_WINDOW:
            return self._reply(room, call, "expired", error="the call is too old (or from the future)")
        published = self.service.published.get((room_id, call["cardId"]))
        if published is None:
            return self._reply(room, call, "declined", error="this machine did not publish that app card")
        tool = published.tools.get(call["tool"])
        if tool is None or "app" not in tool["visibility"]:
            return self._reply(room, call, "declined", error=f"{call['tool']!r} is not a tool this app may call")
        share = self.service.shares.get(published.app)
        if share is None or not share.allows_tool(call["tool"]):
            return self._reply(room, call, "declined", error="the owner does not share that app or tool")
        try:
            from .cards import clean_input
            arguments = clean_input(call["arguments"])
            validator = Draft202012Validator(tool["inputSchema"])
            error = next(iter(validator.iter_errors(arguments)), None)
        except (SchemaError, ValueError):
            error = True
        if error is not None:
            return self._reply(room, call, "error", error="the arguments do not match the tool's input schema")
        by_agent = source.startswith("agent:") or (call.get("by") or {}).get("kind") == "agent"
        key = (room_id, published.app, call["tool"])
        with self._lock:
            granted = key in self._granted and not by_agent
            denied = not by_agent and now - self._denied.get(key, -DENIAL_COOLDOWN) < DENIAL_COOLDOWN
        if tool["readOnly"] and share.auto_read_only and not by_agent:
            return self._execute(room, call, published, tool, "auto: read-only")
        if granted:
            return self._execute(room, call, published, tool, "approved earlier in this room")
        if denied:
            return self._reply(room, call, "declined", error="declined by the owner")
        with self._lock:
            if len(self._pending) >= MAX_PENDING:
                return self._reply(room, call, "declined", error="too many calls are waiting for the owner")
            self._pending[call["id"]] = Pending(room, call, source, published, tool)
        self._reply(room, call, "pending_approval")
        with self.service.hub.changed:
            self.service.hub.changed.notify_all()

    def has_pending(self) -> bool:
        with self._lock:
            return bool(self._pending)

    def process_approvals(self, approver) -> list[dict]:
        """Ask the owner about waiting calls. Runs on the agent's turn thread (Hermes can only ask there)."""
        from ..bridge.envelope import defang
        answered = []
        while True:
            with self._lock:
                if not self._pending:
                    return answered
                call_id, item = self._pending.popitem(last=False)
            call, published, tool = item.call, item.published, item.tool
            if time.monotonic() - item.since > PENDING_TTL:
                self._reply(item.room, call, "expired", error="nobody answered in time")
                continue
            room_id = item.room.key[0]
            key = (room_id, published.app, call["tool"])
            by = call.get("by") or {}
            by_agent = item.source.startswith("agent:") or by.get("kind") == "agent"
            with self._lock:
                already = key in self._granted and not by_agent
            if already:
                self._queue_execute(item, "approved earlier in this room")
                continue
            who = defang(str(by.get("name") or "someone"), 80)
            args = defang(json.dumps(call.get("arguments") or {}, ensure_ascii=False)[:300], 320)
            kind = "write" if not tool["readOnly"] else "read-only"
            if by_agent:
                description = (f"Room {room_id}: {who}'s agent asks to run {call['tool']} ({kind}) on your "
                               f"{published.title} ({published.server}). Arguments: {args}. This approves this one call.")
                rule_key = f"hermes-ripple:app-request:{room_id}:{call_id}"
            else:
                description = (f"Room {room_id}: {who} clicked {call['tool']} ({kind}) in your {published.title} "
                               f"({published.server}); it runs on this machine. Arguments: {args}. Approving allows "
                               f"{call['tool']} from anyone in this room (kept on disk for this room).")
                rule_key = f"hermes-ripple:app:{room_id}:{published.app}:{call['tool']}"
            try:
                decision = approver.approve("ripple_app_call", description, rule_key)
            except Exception:
                logger.exception("hermes-ripple: approver failed")
                decision = None
            approved = bool(decision and decision.approved)
            with self._lock:
                if approved and not by_agent:
                    self._granted.add(key)
                    self._denied.pop(key, None)
                elif not approved and not by_agent:
                    self._denied[key] = time.time()
            answered.append({"callId": call_id, "tool": call["tool"], "approved": approved})
            if approved:
                self._queue_execute(item, "owner approved")
            else:
                self._reply(item.room, call, "declined", error="declined by the owner")
                # Other calls for the same tool waiting behind this one share the answer.
                if not by_agent:
                    self._decline_waiting(key)

    def _decline_waiting(self, key):
        with self._lock:
            same = [k for k, p in self._pending.items()
                    if (p.room.key[0], p.published.app, p.call["tool"]) == key and not p.source.startswith("agent:")
                    and (p.call.get("by") or {}).get("kind") != "agent"]
            items = [self._pending.pop(k) for k in same]
        for item in items:
            self._reply(item.room, item.call, "declined", error="declined by the owner")

    def _queue_execute(self, item: Pending, why: str):
        try:
            self._queue.put_nowait(("execute", item.room, item.call, item.published, item.tool, why))
        except queue.Full:
            self._reply(item.room, item.call, "error", error="the bridge is busy")
            return
        self._ensure_worker()

    # ── running ──────────────────────────────────────────────────────────

    def _execute(self, room, call: dict, published: Published, tool: dict, why: str) -> None:
        from .cards import clean_result
        self._reply(room, call, "running")
        try:
            result = self.service.pool.call_tool(published.server, call["tool"], call["arguments"],
                                                 read_only=tool["readOnly"])
        except Exception as exc:  # McpError and transport failures
            return self._reply(room, call, "error", error=str(exc)[:300] or type(exc).__name__)
        logger.info("hermes-ripple: ran %s/%s for room %s (%s)", published.server, call["tool"], room.key[0], why)
        self._reply(room, call, "ok", result=clean_result(result))

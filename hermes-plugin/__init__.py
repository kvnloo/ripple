"""Ripple for Hermes: the agent half (tools + the reply hook). The desktop half is desktop/plugin.js;
the canvas server is canvas_server.py, started by dashboard/plugin_api.py inside the gateway.

Tools let the agent drive the same three shapes Kevin can: ``ripple_open`` (a widget at dock size,
or the fullscreen canvas), ``ripple_split`` (one widget per card, all on one room), ``ripple_close``,
and ``ripple_put`` (a card on the canvas). The ``post_llm_call`` hook puts the agent's answer to a
canvas turn on the canvas, so talking to Ripple needs no tool call.
"""
from __future__ import annotations

import importlib.util
import json
import logging
import sys
from pathlib import Path

PLUGIN = "ripple"
TOOLSET = "ripple"
log = logging.getLogger(__name__)


def canvas_server():
    """One module instance per process, shared with dashboard/plugin_api.py (so one server, one lock)."""
    mod = sys.modules.get("ripple_canvas_server")
    if mod is None:
        spec = importlib.util.spec_from_file_location("ripple_canvas_server", Path(__file__).with_name("canvas_server.py"))
        assert spec and spec.loader
        mod = importlib.util.module_from_spec(spec)
        sys.modules["ripple_canvas_server"] = mod
        spec.loader.exec_module(mod)
    return mod


def emit(event: str, payload: dict) -> bool:
    """Tell the desktop half (every window attached to this process) to change Ripple's shape."""
    try:
        from hermes_cli.plugin_events import broadcast_plugin_event
    except ImportError:
        return False
    broadcast_plugin_event(PLUGIN, event, payload)
    return True


_ctx = None  # this plugin's PluginContext, set by register()


def _store():
    cs = canvas_server()
    return cs.Store(cs.state_dir())


def bind_here() -> None:
    """Ripple talks to the session that last opened it or answered on it: remember this turn's session."""
    try:
        from gateway.session_context import bound_session_key
    except ImportError:  # an older Hermes without session binding: canvas turns use the chat in focus
        return
    key = bound_session_key()
    if key and _store().read("chat.json", {}).get("session_key") != key:
        _store().write("chat.json", {"session_key": key})


def deliver_turn(turn: dict) -> bool:
    """A turn spoken or typed on the canvas → a user turn in Ripple's session, even with no chat on screen
    (fullscreen canvas, a browser tab, Dash). False when no session is bound or Hermes refused it."""
    key = _store().read("chat.json", {}).get("session_key")
    if not key or _ctx is None:
        return False
    try:
        return bool(_ctx.inject_message(canvas_server().as_user_turn(turn["text"]), session_key=key))
    except Exception:
        log.warning("ripple: could not send the canvas turn to %s", key, exc_info=True)
        return False


def _launch() -> dict:
    cs = canvas_server()
    return cs.Store(cs.state_dir()).read("launch.json", {})


def _urls() -> dict:
    launch = _launch()
    return {k: launch[k] for k in ("canvas", "dock", "dash") if k in launch}


def _result(ok: bool, **extra) -> str:
    return json.dumps({"ok": ok, **extra})


def ripple_open(args: dict, **_) -> str:
    bind_here()
    mode = args.get("mode") if args.get("mode") in ("dock", "canvas") else "dock"
    focus = str(args.get("focus") or "")[:64]
    sent = emit("open", {"mode": mode, "focus": focus})
    return _result(sent, mode=mode, focus=focus or None, urls=_urls(),
                   note=None if sent else "no Hermes desktop is attached to this process; open a URL instead")


def ripple_split(args: dict, **_) -> str:
    ids = [str(i)[:64] for i in (args.get("card_ids") or []) if i][:6]
    if not ids:
        return _result(False, error="card_ids: give at least one card id")
    bind_here()
    return _result(emit("split", {"card_ids": ids}), card_ids=ids)


def ripple_close(args: dict, **_) -> str:
    return _result(emit("close", {"which": args.get("which") or "all"}))


def ripple_put(args: dict, **_) -> str:
    text = str(args.get("text") or "").strip()
    if not text:
        return _result(False, error="text is required")
    bind_here()
    row = _store().add_reply(text, args.get("turn"))
    return _result(True, seq=row["seq"], note="the card appears on every open Ripple pane within a second")


SCHEMAS = {
    "ripple_open": ({
        "name": "ripple_open",
        "description": "Open Ripple inside the Hermes desktop app: mode 'dock' is a small widget beside the chat "
                       "(closes itself when its question is answered, or on Esc); mode 'canvas' is the fullscreen canvas "
                       "the user talks to. focus: a card id to show first. Also returns the web/Dash URLs.",
        "parameters": {"type": "object", "properties": {
            "mode": {"type": "string", "enum": ["dock", "canvas"]},
            "focus": {"type": "string", "description": "card id to focus"}}},
    }, ripple_open),
    "ripple_split": ({
        "name": "ripple_split",
        "description": "Split Ripple into several widgets side by side, one per card id. All widgets show one room, "
                       "so an edit in one shows in every other.",
        "parameters": {"type": "object", "required": ["card_ids"], "properties": {
            "card_ids": {"type": "array", "items": {"type": "string"}, "maxItems": 6}}},
    }, ripple_split),
    "ripple_close": ({
        "name": "ripple_close",
        "description": "Close every Ripple widget and split in the desktop app.",
        "parameters": {"type": "object", "properties": {}},
    }, ripple_close),
    "ripple_put": ({
        "name": "ripple_put",
        "description": "Put a text card from you on the Ripple canvas (every open pane, browser tab and Dash stage). "
                       "Not for answering something said on the canvas: that reply lands there by itself.",
        "parameters": {"type": "object", "required": ["text"], "properties": {
            "text": {"type": "string", "maxLength": 8000},
            "turn": {"type": "string", "description": "the canvas turn id this answers (optional)"}}},
    }, ripple_put),
}


def on_post_llm_call(user_message: str = "", assistant_response: str = "", **_) -> None:
    """The answer to a turn spoken or typed on the canvas lands on the canvas as a card."""
    if not assistant_response:
        return
    try:
        store = _store()
        turn = store.take_pending(user_message)
        if turn:
            store.add_reply(assistant_response, turn["id"])
            bind_here()
    except Exception:  # a hook must never break the turn
        log.warning("ripple: could not put the reply on the canvas", exc_info=True)


def register(ctx):
    global _ctx
    _ctx = ctx
    canvas_server().deliver_turn = deliver_turn  # plugin_api's turn route reaches it through the shared module
    for name, (schema, handler) in SCHEMAS.items():
        ctx.register_tool(name=name, toolset=TOOLSET, schema=schema, handler=handler,
                          description=schema["description"], emoji="🌊")
    ctx.register_hook("post_llm_call", on_post_llm_call)

"""Ripple's backend routes (``/api/plugins/ripple/``), inside the gateway.

``GET /launch`` starts the canvas server once (canvas_server.py) and returns its URLs. The desktop
half frames those URLs; a browser tab and Dash's stage open the same ones. A turn spoken or typed on
the canvas is pushed to the desktop half as ``plugin.ripple.turn``, which sends it to the session
the user is looking at.
"""
from __future__ import annotations

import importlib.util
import sys
from pathlib import Path

from fastapi import APIRouter, HTTPException

router = APIRouter()
PLUGIN = "ripple"


def _canvas_server():
    mod = sys.modules.get("ripple_canvas_server")
    if mod is None:
        spec = importlib.util.spec_from_file_location("ripple_canvas_server", Path(__file__).resolve().parent.parent / "canvas_server.py")
        assert spec and spec.loader
        mod = importlib.util.module_from_spec(spec)
        sys.modules["ripple_canvas_server"] = mod
        spec.loader.exec_module(mod)
    return mod


def _settings() -> dict:
    try:
        from hermes_cli.config import load_config_readonly
        entry = ((load_config_readonly() or {}).get("plugins") or {}).get("entries", {}).get(PLUGIN) or {}
        return entry.get("settings") or {}
    except Exception:  # noqa: BLE001 — settings are optional; an unreadable config still opens the canvas on defaults
        return {}


def _on_turn(turn: dict) -> None:
    """Ripple's own session gets the turn first (it works with no chat on screen); otherwise the
    desktop half sends it to the chat in focus, and that chat becomes Ripple's session."""
    from hermes_cli.plugin_events import broadcast_plugin_event
    deliver = getattr(_canvas_server(), "deliver_turn", None)
    delivered = bool(deliver and deliver(turn))
    broadcast_plugin_event(PLUGIN, "turn", {"id": turn["id"], "text": turn["text"],
                                            "channel": turn.get("channel", ""), "delivered": delivered})


@router.get("/launch")
async def launch():
    try:
        srv = _canvas_server().ensure_server(_settings(), on_turn=_on_turn)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return {"origin": srv.origin, "token": srv.token, "canvas": srv.url("canvas", "hermes"),
            "dock": srv.url("dock", "hermes"), "web": srv.url("canvas", "web"), "dash": srv.url("dock", "dash")}

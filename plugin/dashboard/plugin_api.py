"""Ripple's backend routes (``/api/plugins/ripple/``), inside the gateway.

``GET /launch`` starts the canvas server once (canvas_server.py) and returns its URLs and the doc id
(the server's session id). The desktop half frames those URLs; a browser tab and Dash's stage open
the same ones. A turn spoken or typed on the canvas is pushed to the desktop half as
``plugin.ripple.turn``, which sends it to the session the user is looking at.

``POST /transcribe`` turns one push-to-talk clip, recorded by the desktop renderer under the app's
mic grant, into text with Hermes's own speech-to-text (``tools.transcription_tools``). The frame
never gets the mic; the canvas asks its host, the host records, this route hears.
"""
from __future__ import annotations

import base64
import binascii
import importlib.util
import sys
import tempfile
from pathlib import Path

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

router = APIRouter()
PLUGIN = "ripple"
MAX_AUDIO_B64 = 6 << 20
AUDIO_SUFFIX = {"audio/webm": ".webm", "audio/ogg": ".ogg", "audio/mp4": ".m4a", "audio/wav": ".wav", "audio/mpeg": ".mp3"}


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


def _injection_granted() -> bool:
    """The owner's grant for starting turns from outside a chat (off by default; Hermes enforces it)."""
    try:
        from hermes_cli.config import load_config_readonly
        entry = ((load_config_readonly() or {}).get("plugins") or {}).get("entries", {}).get(PLUGIN) or {}
        return entry.get("allow_gateway_injection") is True
    except Exception:  # noqa: BLE001 — only picks the wording of a hint
        return False


def _on_turn(turn: dict) -> None:
    """Ripple's own session gets the turn first (it works with no chat on screen); otherwise the
    desktop half sends it to the chat in focus, and that chat becomes Ripple's session. When neither
    can take it, ``reason`` lets the desktop half say what would."""
    from hermes_cli.plugin_events import broadcast_plugin_event
    deliver = getattr(_canvas_server(), "deliver_turn", None)
    delivered = bool(deliver and deliver(turn))
    broadcast_plugin_event(PLUGIN, "turn", {"id": turn["id"], "text": turn["text"],
                                            "channel": turn.get("channel", ""), "delivered": delivered,
                                            "reason": None if delivered else "ungranted" if not _injection_granted() else "unbound"})


@router.get("/launch")
async def launch():
    try:
        srv = _canvas_server().ensure_server(_settings(), on_turn=_on_turn)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return {"origin": srv.origin, "token": srv.token, "session_id": srv.session_id,
            "canvas": srv.url("canvas", "hermes"), "dock": srv.url("dock", "hermes"),
            "app": srv.app_url, "web": srv.url("canvas", "web"), "dash": srv.url("dock", "dash")}


class Clip(BaseModel):
    audio: str = Field(max_length=MAX_AUDIO_B64)
    mime: str = Field(default="audio/webm", max_length=64)


@router.post("/transcribe")
def transcribe(clip: Clip):
    """Sync on purpose: STT blocks, and FastAPI runs sync routes on its worker pool."""
    try:
        raw = base64.b64decode(clip.audio, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise HTTPException(status_code=400, detail="audio is not base64") from exc
    if not raw:
        return {"error": "nothing was recorded"}
    from tools.transcription_tools import transcribe_audio
    suffix = AUDIO_SUFFIX.get(clip.mime.split(";", 1)[0].strip(), ".webm")
    with tempfile.TemporaryDirectory(prefix="ripple-mic-") as d:
        path = Path(d) / f"turn{suffix}"
        path.write_bytes(raw)
        out = transcribe_audio(str(path), source="ripple")
    text = (out.get("transcript") or "").strip() if out.get("success") else ""
    return {"text": text} if text else {"error": out.get("error") or "nothing was heard"}

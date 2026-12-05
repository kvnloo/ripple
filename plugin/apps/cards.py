"""The ``app`` card (CONTRACT v2 proposal, docs/APPS.md §2) and what may travel in it.

Everything here becomes room data that other people's browsers render. Results are trimmed to a size
budget; the HTML travels as a content-addressed blob, never inline.
"""
from __future__ import annotations

import base64
import binascii
import json
from typing import Any, Optional

from . import csp as csp_mod

APP_MIME = "text/html;profile=mcp-app"
MAX_HTML_BYTES = 5 * 1024 * 1024
MAX_RESULT_CHARS = 256 * 1024
MAX_INPUT_CHARS = 64 * 1024
MAX_CALLS_SHOWN = 20


class CardError(ValueError):
    pass


def html_from_resource(read_result: dict, uri: str) -> tuple[bytes, dict]:
    """``(html, ui_meta)`` from a ``resources/read`` result for ``uri`` (text or base64 blob)."""
    contents = read_result.get("contents") if isinstance(read_result, dict) else None
    item = next((c for c in contents or [] if isinstance(c, dict) and c.get("uri") == uri), None)
    if item is None:
        item = (contents or [None])[0]
    if not isinstance(item, dict):
        raise CardError(f"{uri} returned no content")
    mime = str(item.get("mimeType") or "")
    if mime.split(";")[0].strip().lower() != "text/html" or "profile=mcp-app" not in mime.replace(" ", ""):
        raise CardError(f"{uri} is {mime or 'untyped'}, not {APP_MIME}")
    if isinstance(item.get("text"), str):
        html = item["text"].encode("utf-8")
    elif isinstance(item.get("blob"), str):
        try:
            html = base64.b64decode(item["blob"], validate=True)
        except (binascii.Error, ValueError):
            raise CardError(f"{uri} has an invalid base64 blob") from None
    else:
        raise CardError(f"{uri} has neither text nor blob")
    if not html.strip():
        raise CardError(f"{uri} is empty")
    if len(html) > MAX_HTML_BYTES:
        raise CardError(f"{uri} is larger than {MAX_HTML_BYTES // 1024 // 1024} MiB")
    meta = item.get("_meta") if isinstance(item.get("_meta"), dict) else {}
    ui = meta.get("ui") if isinstance(meta.get("ui"), dict) else {}
    return html, ui


def ui_settings(content_ui: dict, listed_ui: Optional[dict] = None) -> dict:
    """CSP/permissions/border from the content's ``_meta.ui`` (preferred) or the listed resource's."""
    ui = content_ui or listed_ui or {}
    out: dict[str, Any] = {"csp": csp_mod.clean_csp(ui.get("csp"))}
    permissions = ui.get("permissions")
    if isinstance(permissions, dict):
        # Recorded so people can see what the app asked for. The v2 host grants none of them.
        out["permissionsRequested"] = sorted(k for k in ("camera", "microphone", "geolocation", "clipboardWrite")
                                             if k in permissions)
    if isinstance(ui.get("prefersBorder"), bool):
        out["prefersBorder"] = ui["prefersBorder"]
    return out


def _json_size(value: Any) -> int:
    return len(json.dumps(value, ensure_ascii=False, default=str))


def clean_result(result: Any) -> dict:
    """A ``CallToolResult`` fit for the room: known fields only, within ``MAX_RESULT_CHARS``."""
    if not isinstance(result, dict):
        return {"content": [], "isError": True}
    out: dict[str, Any] = {"content": [], "isError": result.get("isError") is True}
    for block in result.get("content") or []:
        if isinstance(block, dict) and block.get("type") in ("text", "image", "audio", "resource_link", "resource"):
            out["content"].append(block)
    if isinstance(result.get("structuredContent"), dict):
        out["structuredContent"] = result["structuredContent"]
    if isinstance(result.get("_meta"), dict):
        out["_meta"] = result["_meta"]
    if _json_size(out) > MAX_RESULT_CHARS:
        out.pop("_meta", None)
        out["content"] = [b for b in out["content"] if b.get("type") == "text"]
    while out["content"] and _json_size(out) > MAX_RESULT_CHARS:
        out["content"].pop()
    if _json_size(out) > MAX_RESULT_CHARS:
        out.pop("structuredContent", None)
        out["content"] = [{"type": "text", "text": "[result too large for the room]"}]
        out["truncated"] = True
    return out


def clean_input(arguments: Any) -> dict:
    if not isinstance(arguments, dict):
        return {}
    if _json_size(arguments) > MAX_INPUT_CHARS:
        raise CardError("arguments are too large")
    return arguments


def app_card_data(*, title: str, source: str, app: dict, html_ref: dict, ui: dict, tool_input: dict,
                  tool_result: Optional[dict], tools: list[dict], runs_on: dict) -> dict:
    data: dict[str, Any] = {
        "title": title[:200], "source": source, "app": app, "html": html_ref,
        "csp": ui.get("csp", {}), "toolInput": tool_input,
        "tools": [{"name": t["name"], "readOnly": bool(t.get("readOnly"))} for t in tools],
        "runsOn": runs_on, "calls": [],
    }
    if tool_result is not None:
        data["toolResult"] = tool_result
    for key in ("permissionsRequested", "prefersBorder"):
        if key in ui:
            data[key] = ui[key]
    return data

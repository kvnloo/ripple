"""ephemeral-ui catalog entries as ``app`` cards (the adapter: catalog schema → card).

The catalog (``kvnloo/ephemeral-ui`` ``catalog/catalog.json``, shape ``v: 0``) is read from a path the owner
configures (``ripple_catalog_path``; vendor a tagged copy as the catalog README says). It is untrusted
data: only the fields below are read, every string is escaped, and the card's HTML is generated here, so
no kit code runs. Each fixture becomes a small MCP App View that renders the fixture's ``props`` with a
generic layout and speaks the MCP Apps handshake (it calls no tools).
"""
from __future__ import annotations

import html
import json
import re
from pathlib import Path
from typing import Any, Optional

MAX_CATALOG_BYTES = 8 * 1024 * 1024
KIND = re.compile(r"^[a-z][a-z0-9-]{0,63}$")
FIXTURE = re.compile(r"^[a-z][a-z0-9-]*/[a-z0-9-]+(/[a-z]+)?$")


class CatalogError(ValueError):
    pass


def load(path: str) -> dict:
    if not path:
        raise CatalogError("Set ripple_catalog_path to an ephemeral-ui catalog.json (a vendored, tagged copy).")
    file = Path(path).expanduser()
    try:
        raw = file.read_bytes()
    except OSError:
        raise CatalogError("The ephemeral-ui catalog could not be read.") from None
    if len(raw) > MAX_CATALOG_BYTES:
        raise CatalogError("The ephemeral-ui catalog is too large.")
    try:
        data = json.loads(raw)
    except ValueError:
        raise CatalogError("The ephemeral-ui catalog is not JSON.") from None
    if not isinstance(data, dict) or data.get("v") != 0 or not isinstance(data.get("kinds"), list):
        raise CatalogError("Not an ephemeral-ui catalog with v == 0.")
    return data


def find(catalog: dict, ref: str) -> tuple[dict, dict]:
    """``ref`` is a kind (``inbox``: its first fixture) or a fixture id (``inbox/gmail``, ``ci/github/input``)."""
    kind_name = ref.split("/", 1)[0]
    if not KIND.match(kind_name) or ("/" in ref and not FIXTURE.match(ref)):
        raise CatalogError(f"{ref!r} is not a catalog kind or fixture id")
    kind = next((k for k in catalog["kinds"] if isinstance(k, dict) and k.get("kind") == kind_name), None)
    if kind is None:
        raise CatalogError(f"no catalog kind {kind_name!r}")
    fixtures = [f for f in kind.get("fixtures") or [] if isinstance(f, dict)]
    fixture = fixtures[0] if "/" not in ref and fixtures else next((f for f in fixtures if f.get("id") == ref), None)
    if fixture is None:
        raise CatalogError(f"no catalog fixture {ref!r}")
    return kind, fixture


def _app_name(kind: dict, app_id: str) -> str:
    for app in kind.get("apps") or []:
        if isinstance(app, dict) and app.get("id") == app_id and isinstance(app.get("name"), str):
            return app["name"]
    return app_id


def _scalar(value: Any) -> bool:
    return value is None or isinstance(value, (str, int, float, bool))


def _text(value: Any, limit: int = 300) -> str:
    text = "" if value is None else str(value)
    return html.escape(text[:limit] + ("…" if len(text) > limit else ""))


def _render(value: Any, depth: int = 0) -> str:
    if _scalar(value):
        return f'<span class="v">{_text(value)}</span>'
    if depth >= 3:
        return '<span class="v muted">…</span>'
    if isinstance(value, list):
        items = value[:12]
        more = f'<div class="muted">+{len(value) - 12} more</div>' if len(value) > 12 else ""
        if all(_scalar(i) for i in items):
            return '<div class="chips">' + "".join(f'<span class="chip">{_text(i, 80)}</span>' for i in items) + "</div>" + more
        if all(isinstance(i, dict) for i in items):
            cols: list[str] = []
            for item in items:
                for key in item:
                    if key not in cols and len(cols) < 6:
                        cols.append(key)
            head = "".join(f"<th>{_text(c, 40)}</th>" for c in cols)
            rows = "".join("<tr>" + "".join(
                f"<td>{_text(i.get(c), 80) if _scalar(i.get(c)) else _render(i.get(c), depth + 1)}</td>" for c in cols)
                + "</tr>" for i in items)
            return f"<table><thead><tr>{head}</tr></thead><tbody>{rows}</tbody></table>{more}"
        return "<ol>" + "".join(f"<li>{_render(i, depth + 1)}</li>" for i in items) + "</ol>" + more
    if isinstance(value, dict):
        rows = "".join(f"<dt>{_text(k, 60)}</dt><dd>{_render(v, depth + 1)}</dd>" for k, v in list(value.items())[:24])
        return f"<dl>{rows}</dl>"
    return f'<span class="v">{_text(value)}</span>'


_VIEW_SCRIPT = """<script>
(()=>{let n=1;const w=new Map();const req=(m,p)=>{const id=n++;parent.postMessage({jsonrpc:"2.0",id,method:m,params:p},"*");return new Promise(r=>w.set(id,r))};
const note=(m,p)=>parent.postMessage({jsonrpc:"2.0",method:m,params:p},"*");
addEventListener("message",e=>{if(e.source!==parent)return;const d=e.data||{};if(d.id!==undefined&&w.has(d.id)&&!d.method){w.get(d.id)(d.result);w.delete(d.id)}
if(d.method==="ui/resource-teardown")parent.postMessage({jsonrpc:"2.0",id:d.id,result:{}},"*")});
const size=()=>note("ui/notifications/size-changed",{width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight});
req("ui/initialize",{protocolVersion:"2026-01-26",appInfo:{name:"ephemeral-ui card",version:"0"},appCapabilities:{availableDisplayModes:["inline"]}})
.then(()=>{note("ui/notifications/initialized",{});document.body.dataset.ready="1";size();new ResizeObserver(size).observe(document.body)});})();
</script>"""

_STYLE = """<style>
:root{color-scheme:light dark}
body{margin:0;padding:12px;font:13px/1.4 var(--font-sans,system-ui,sans-serif);color:var(--color-text-primary,#1b1b1f);background:var(--color-background-primary,transparent)}
header{display:flex;gap:8px;align-items:baseline;margin-bottom:8px}h1{font-size:15px;margin:0}
.chip{display:inline-block;padding:1px 6px;margin:2px;border-radius:9px;background:rgba(127,127,127,.15);font-size:12px}
.muted{opacity:.6}dl{display:grid;grid-template-columns:max-content 1fr;gap:2px 10px;margin:0}dt{opacity:.7}dd{margin:0}
table{border-collapse:collapse;font-size:12px}th,td{border-bottom:1px solid rgba(127,127,127,.25);padding:2px 6px;text-align:left}
footer{margin-top:8px;font-size:11px;opacity:.6}
</style>"""


def card_html(kind: dict, fixture: dict, version: str) -> str:
    card = fixture.get("card") if isinstance(fixture.get("card"), dict) else {}
    app_id = str(card.get("app") or "")
    props = fixture.get("props") if isinstance(fixture.get("props"), dict) else {}
    shown = {k: v for k, v in props.items() if k not in ("kind", "app")}
    state = str(fixture.get("state") or "")
    body = ('<p class="muted" data-state="unavailable">No data available.</p>' if state == "unavailable"
            else _render(shown))
    return ("<!doctype html><html><head><meta charset=\"utf-8\"><title>" + _text(kind.get("label"), 120)
            + "</title>" + _STYLE + "</head><body>"
            + f'<header><h1 data-kind="{_text(kind.get("kind"), 64)}">{_text(kind.get("label"), 120)}</h1>'
            + f'<span class="chip">{_text(_app_name(kind, app_id), 60)}</span>'
            + f'<span class="muted">{_text(kind.get("group"), 20)}</span></header>'
            + f"<main>{body}</main>"
            + f'<footer>ephemeral-ui catalog {_text(version, 20)} · {_text(fixture.get("id"), 80)} · sample data</footer>'
            + _VIEW_SCRIPT + "</body></html>")


def card_title(kind: dict, fixture: dict) -> str:
    card = fixture.get("card") if isinstance(fixture.get("card"), dict) else {}
    label = str(kind.get("label") or kind.get("kind") or "card")[:120]
    app = _app_name(kind, str(card.get("app") or ""))
    return f"{label} · {app}" if app else label


def listing(catalog: dict, limit: Optional[int] = None) -> list[dict]:
    out = []
    for kind in catalog.get("kinds", [])[:limit]:
        if isinstance(kind, dict) and isinstance(kind.get("kind"), str):
            out.append({"app": f"eui:{kind['kind']}", "label": str(kind.get("label") or "")[:120],
                        "fixtures": [f.get("id") for f in kind.get("fixtures") or [] if isinstance(f, dict)]})
    return out

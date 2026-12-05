"""Content-Security-Policy for an MCP App View, built from the resource's ``_meta.ui.csp``.

The same rules run in TypeScript (``apps-host/src/csp.ts``); both are checked against
``apps-host/test/csp-vectors.json``. A domain is kept only if it is an exact ``https``/``wss`` origin
(optionally ``*.`` for subdomains) or a loopback ``http``/``ws`` origin, so nothing in it can add a
directive, a keyword or a scheme source.
"""
from __future__ import annotations

import re
from typing import Any, Optional

KEYS = ("connectDomains", "resourceDomains", "frameDomains", "baseUriDomains")
MAX_DOMAINS = 32
_DOMAIN = re.compile(
    r"^(?:(?:https|wss)://(?:\*\.)?[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*"
    r"|(?:http|ws)://(?:localhost|127\.0\.0\.1|\[::1\]))(?::[0-9]{1,5})?$"
)


def clean_domains(value: Any) -> list[str]:
    if not isinstance(value, list):
        return []
    out: list[str] = []
    for item in value:
        if isinstance(item, str) and len(item) <= 253 and _DOMAIN.match(item.lower()) and item.lower() not in out:
            out.append(item.lower())
    return out[:MAX_DOMAINS]


def clean_csp(meta: Any) -> dict:
    """``_meta.ui.csp`` reduced to the four known lists of valid domains (empty lists dropped)."""
    meta = meta if isinstance(meta, dict) else {}
    return {k: v for k in KEYS if (v := clean_domains(meta.get(k)))}


def build(csp: Optional[dict], frame_ancestors: Optional[str] = None) -> str:
    """The policy the sandbox serves (and the View inherits). Spec defaults when nothing is declared;
    tighter in three places the spec allows: ``connect-src 'none'`` unless declared, ``form-action 'none'``
    and ``frame-ancestors`` limited to the canvas."""
    csp = clean_csp(csp)
    res = " ".join(csp.get("resourceDomains", []))
    connect = " ".join(csp.get("connectDomains", [])) or "'none'"
    frames = " ".join(csp.get("frameDomains", [])) or "'none'"
    base = " ".join(csp.get("baseUriDomains", [])) or "'self'"

    def src(*parts: str) -> str:
        return " ".join(p for p in parts if p)

    directives = [
        "default-src 'none'",
        src("script-src 'self' 'unsafe-inline'", res),
        src("style-src 'self' 'unsafe-inline'", res),
        src("img-src 'self' data:", res),
        src("font-src 'self'", res),
        src("media-src 'self' data:", res),
        f"connect-src {connect}",
        f"frame-src {frames}",
        "object-src 'none'",
        f"base-uri {base}",
        "form-action 'none'",
    ]
    if frame_ancestors:
        directives.append(f"frame-ancestors {frame_ancestors}")
    return "; ".join(directives)

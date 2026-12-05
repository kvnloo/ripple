"""ephemeral-ui catalog entries as ``app`` cards (the adapter: catalog schema → card).

The catalog (``kvnloo/ephemeral-ui`` ``catalog/catalog.json``, shape ``v: 0``) is read from the owner's kit
checkout (``ripple_eui_path``, the same checkout ``bin/ripple-cards`` uses) or ``ripple_catalog_path``. It is
untrusted data: only ``kind``, ``label``, ``group``, ``apps`` and each fixture's ``id`` and ``card.app`` are
read, and they are pattern-checked before they reach the kit's export tool as ``--cards app:kind``.

The card itself is the kit's own export (``export_html``), the document Ripple's review surface already hosts
(PR #7): it renders in the app sandbox with an opaque origin and a no-network CSP, and its ``eui:intent``
messages go through ``src/review/cards.ts`` ``parseEuiMessage`` on the viewing page.
"""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Any, Optional

MAX_CATALOG_BYTES = 8 * 1024 * 1024
MAX_EXPORT_BYTES = 2_000_000  # Ripple's cap for a card document (server/serve.ts LIMITS.html, bin/ripple-cards)
KIND = re.compile(r"^[a-z][a-z0-9-]{0,63}$")
FIXTURE = re.compile(r"^[a-z][a-z0-9-]*/[a-z0-9-]+(/[a-z]+)?$")


class CatalogError(ValueError):
    pass


def load(path: str) -> dict:
    if not path:
        raise CatalogError("Set ripple_eui_path to your ephemeral-ui checkout (or ripple_catalog_path to a catalog.json).")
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


def export_html(kit: str, app: str, kind: str, *, esbuild: str = "", timeout: float = 120.0) -> bytes:
    """The card's HTML, made exactly as ``bin/ripple-cards`` makes it (PR #7): the kit's own
    ``tools/export-cards.mjs`` with Ripple's theme and its 2 MB cap. One render path for ephemeral-ui cards:
    the export runs in the app sandbox (opaque origin, no-network CSP), as in Ripple's review surface."""
    if not (KIND.match(kind) and KIND.match(app)):
        raise CatalogError("not a catalog card")
    root = Path(kit).expanduser() if kit else None
    tool = root / "tools" / "export-cards.mjs" if root else None
    if tool is None or not tool.is_file():
        raise CatalogError("Set ripple_eui_path to your ephemeral-ui checkout (the kit bin/ripple-cards uses).")
    node = shutil.which("node")
    if not node:
        raise CatalogError("ephemeral-ui cards need Node.js (the kit's export tool) on this machine.")
    env = {"PATH": os.environ.get("PATH", ""), "HOME": os.environ.get("HOME", ""), "LANG": "C.UTF-8"}
    builder = esbuild or next((str(c) for c in (root / "tools" / "node_modules" / ".bin" / "esbuild",
                                                 root / "node_modules" / ".bin" / "esbuild") if c.is_file()), "")
    if builder:
        env["ESBUILD"] = builder
    with tempfile.TemporaryDirectory(prefix="ripple-eui-") as tmp:
        out = Path(tmp) / "card.html"
        try:
            done = subprocess.run([node, str(tool), "--cards", f"{app}:{kind}", "--theme", "hermes-slate",
                                   "--max-bytes", str(MAX_EXPORT_BYTES), "--out", str(out)],
                                  cwd=tmp, env=env, capture_output=True, text=True, timeout=timeout)
        except subprocess.TimeoutExpired:
            raise CatalogError("the ephemeral-ui export timed out") from None
        if done.returncode != 0 or not out.is_file():
            # the thrown error, not Node's version footer that ends every uncaught-exception trace
            lines = [ln for ln in done.stderr.strip().splitlines() if ln.strip() and not ln.startswith("Node.js v")]
            why = next((ln for ln in reversed(lines) if "Error" in ln), lines[-1] if lines else "?")
            raise CatalogError("the ephemeral-ui export failed: " + why.strip()[:200])
        data = out.read_bytes()
    if len(data) > MAX_EXPORT_BYTES:
        raise CatalogError("the ephemeral-ui export is too large")
    return data


def card_app(kind: dict, fixture: dict) -> str:
    card = fixture.get("card") if isinstance(fixture.get("card"), dict) else {}
    app = str(card.get("app") or "")
    if not KIND.match(app):
        raise CatalogError("the catalog fixture names no app")
    return app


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

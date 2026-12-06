"""``hermes ripple open``: the canvas and its app sandbox, served from this machine (no cloud).

Two loopback origins, as MCP Apps requires of a web host (the sandbox MUST be a different origin):

- **canvas** ``http://127.0.0.1:<canvas_port>``: the built canvas (static files), ``/ripple-config.json``
  (where the bridge and the sandbox are) and ``/relay``, a loopback room relay for the harness (a stand-in
  for the P2P room of ``sync/``: one machine, no identity checks).
- **sandbox** ``http://127.0.0.1:<sandbox_port>``: only ``/sandbox.html`` and ``/sandbox.js``. The page's
  ``Content-Security-Policy`` header is built from the ``csp`` query (the app's ``_meta.ui.csp``) by
  ``apps.csp.build``, with ``frame-ancestors`` limited to the canvas origin. The View is loaded into an
  inner ``srcdoc`` frame, which inherits that policy.

Both refuse a ``Host`` header that is not their own loopback address (DNS rebinding).
"""
from __future__ import annotations

import asyncio
import json
import logging
import mimetypes
import threading
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Callable, Optional
from urllib.parse import parse_qs, urlsplit

from .apps import csp as csp_mod

logger = logging.getLogger(__name__)

HOST = "127.0.0.1"
HERE = Path(__file__).resolve().parent
DEFAULT_CANVAS = HERE / "web"
MAX_CSP_QUERY = 8192
SECURITY_HEADERS = {"X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer",
                    "Cache-Control": "no-store"}


def _hosts(port: int) -> set[str]:
    return {f"127.0.0.1:{port}", f"localhost:{port}"}


class _Base(BaseHTTPRequestHandler):
    server_version = "ripple"
    sys_version = ""

    def log_message(self, fmt, *args):  # quiet; the CLI prints what matters
        logger.debug("ripple web: " + fmt, *args)

    def _host_ok(self) -> bool:
        hosts = self.headers.get_all("Host") or []
        return len(hosts) == 1 and hosts[0] in _hosts(self.server.server_address[1])

    def _send(self, status: int, body: bytes, ctype: str, extra: Optional[dict] = None):
        self.send_response(status)
        for key, value in {**SECURITY_HEADERS, "Content-Type": ctype, "Content-Length": str(len(body)),
                           **(extra or {})}.items():
            self.send_header(key, value)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def _refuse(self, status=HTTPStatus.NOT_FOUND, why="not found"):
        self._send(status, (why + "\n").encode(), "text/plain; charset=utf-8")

    def do_HEAD(self):
        self.do_GET()


class CanvasHandler(_Base):
    def do_GET(self):
        if not self._host_ok():
            return self._refuse(HTTPStatus.FORBIDDEN, "unexpected Host header")
        path = urlsplit(self.path).path
        site = self.server.site
        if path == "/ripple-config.json":
            body = json.dumps({"sandboxOrigin": site.sandbox_origin, "bridge": site.bridge_url,
                               "machine": site.machine, "announce": site.on_room_link is not None,
                               "relay": f"ws://{HOST}:{site.relay_port}/relay" if site.relay_port else None}).encode()
            return self._send(200, body, "application/json")
        root = site.canvas_dir.resolve()
        target = (root / path.lstrip("/")).resolve()
        if path.endswith("/") or target == root:
            target = target / "index.html"
        if not target.is_relative_to(root) or any(p.startswith(".") for p in target.relative_to(root).parts):
            return self._refuse()
        if not target.is_file():
            if "." in Path(path).name:
                return self._refuse()
            target = root / "index.html"  # client-side routes
            if not target.is_file():
                return self._refuse()
        ctype = mimetypes.guess_type(target.name)[0] or "application/octet-stream"
        if ctype.startswith("text/") or ctype in ("application/javascript", "application/json"):
            ctype += "; charset=utf-8"
        self._send(200, target.read_bytes(), ctype)

    def do_POST(self):
        """``/ripple-room``: the page this CLI opened reports its invite link, so ``hermes ripple open`` can print it."""
        site = self.server.site
        if not self._host_ok() or urlsplit(self.path).path != "/ripple-room" or site.on_room_link is None:
            return self._refuse()
        if self.headers.get("Origin") not in site.canvas_origins:
            return self._refuse(HTTPStatus.FORBIDDEN, "cross-origin")
        size = int(self.headers.get("Content-Length") or 0)
        if not 0 < size <= 4096:
            return self._refuse(HTTPStatus.BAD_REQUEST, "bad length")
        try:
            link = json.loads(self.rfile.read(size)).get("link")
        except (ValueError, AttributeError):
            link = None
        if not isinstance(link, str) or "#" not in link:
            return self._refuse(HTTPStatus.BAD_REQUEST, "link required")
        site.on_room_link(link)
        self._send(204, b"", "text/plain")


class SandboxHandler(_Base):
    def do_GET(self):
        if not self._host_ok():
            return self._refuse(HTTPStatus.FORBIDDEN, "unexpected Host header")
        parts = urlsplit(self.path)
        site = self.server.site
        if parts.path == "/sandbox.js":
            script = site.sandbox_dir / "sandbox.js"
            if not script.is_file():
                return self._refuse()
            return self._send(200, script.read_bytes(), "application/javascript; charset=utf-8")
        if parts.path != "/sandbox.html":
            return self._refuse()
        query = parse_qs(parts.query, max_num_fields=8)
        declared = {}
        raw = (query.get("csp") or [""])[0]
        if raw:
            if len(raw) > MAX_CSP_QUERY:
                return self._refuse(HTTPStatus.BAD_REQUEST, "csp too long")
            try:
                declared = json.loads(raw)
            except ValueError:
                return self._refuse(HTTPStatus.BAD_REQUEST, "csp is not JSON")
        policy = csp_mod.build(declared, frame_ancestors=" ".join(site.canvas_origins))
        logger.info("ripple sandbox CSP: %s", policy)  # audit trail (spec: SHOULD log CSP configurations)
        body = SANDBOX_HTML.encode()
        self._send(200, body, "text/html; charset=utf-8", {"Content-Security-Policy": policy})


SANDBOX_HTML = """<!doctype html>
<html><head><meta charset="utf-8"><meta name="color-scheme" content="light dark"><title>Ripple app sandbox</title>
<style>html,body{margin:0;height:100%;background:transparent}iframe{border:0;width:100%;height:100%;display:block}</style>
</head><body><script src="/sandbox.js"></script></body></html>
"""


class Site:
    def __init__(self, canvas_dir: Path, sandbox_dir: Path, canvas_port: int, sandbox_port: int,
                 bridge_url: str = "ws://127.0.0.1:8797/bridge", relay: bool = True, machine: str = ""):
        if canvas_port and canvas_port == sandbox_port:
            raise ValueError("the sandbox must be a different origin: use two different ports")
        self.machine = machine
        self.on_room_link: Optional[Callable[[str], None]] = None
        self.canvas_dir, self.sandbox_dir = Path(canvas_dir), Path(sandbox_dir)
        self.canvas_port, self.sandbox_port, self.bridge_url = canvas_port, sandbox_port, bridge_url
        self.relay_enabled = relay
        self.relay_port = 0
        self._servers: list[ThreadingHTTPServer] = []
        self._relay: Optional["Relay"] = None

    @property
    def canvas_origin(self) -> str:
        return f"http://{HOST}:{self.canvas_port}"

    @property
    def canvas_origins(self) -> list[str]:
        return [f"http://{HOST}:{self.canvas_port}", f"http://localhost:{self.canvas_port}"]

    @property
    def sandbox_origin(self) -> str:
        return f"http://{HOST}:{self.sandbox_port}"

    def start(self) -> None:
        sandbox = ThreadingHTTPServer((HOST, self.sandbox_port), SandboxHandler)
        self.sandbox_port = sandbox.server_address[1]
        canvas = ThreadingHTTPServer((HOST, self.canvas_port), CanvasHandler)
        self.canvas_port = canvas.server_address[1]
        if self.relay_enabled:
            self._relay = Relay(self.canvas_origins)
            self.relay_port = self._relay.start()
        for server in (sandbox, canvas):
            server.site = self
            server.daemon_threads = True
            threading.Thread(target=server.serve_forever, name="ripple-web", daemon=True).start()
            self._servers.append(server)

    def stop(self) -> None:
        for server in self._servers:
            server.shutdown()
            server.server_close()
        self._servers.clear()
        if self._relay:
            self._relay.stop()


class Relay:
    """A loopback stand-in for the room document: app cards, blobs and app calls, last-writer-wins.

    Only the canvas origins may connect. It enforces nothing but sizes and stamps each write with the writer's
    peer id; each page applies the v2 rules (``apps-host/src/rules.ts``) to what it receives, as canvas pages
    do with the Loro doc. Peer ids are self-declared at join: test/harness use only, not a room.
    """

    MAX_FRAME = 8 * 1024 * 1024
    MAX_ITEMS = 2000

    def __init__(self, origins: list[str]):
        self.origins = frozenset(origins)
        self.rooms: dict[str, dict] = {}
        self.loop: Optional[asyncio.AbstractEventLoop] = None
        self._stop: Optional[asyncio.Event] = None
        self._thread: Optional[threading.Thread] = None

    def start(self) -> int:
        from websockets.asyncio.server import serve

        ready = threading.Event()
        port = {}

        async def main():
            async with serve(self._handle, HOST, 0, max_size=self.MAX_FRAME, process_request=self._gate) as server:
                self.loop, self._stop = asyncio.get_running_loop(), asyncio.Event()
                port["n"] = server.sockets[0].getsockname()[1]
                ready.set()
                await self._stop.wait()

        self._thread = threading.Thread(target=lambda: asyncio.run(main()), name="ripple-relay", daemon=True)
        self._thread.start()
        ready.wait(10)
        return port["n"]

    def _gate(self, connection, request):
        if request.path != "/relay":
            return connection.respond(HTTPStatus.NOT_FOUND, "unknown path\n")
        if request.headers.get_all("Origin") not in [[o] for o in self.origins]:
            return connection.respond(HTTPStatus.FORBIDDEN, "origin not allowed\n")
        return None

    def stop(self):
        if self.loop and self._stop:
            self.loop.call_soon_threadsafe(self._stop.set)
            self._thread.join(5)

    async def _handle(self, ws):
        room, peer = None, ""
        try:
            async for raw in ws:
                try:
                    msg = json.loads(raw)
                except ValueError:
                    continue
                if not isinstance(msg, dict):
                    continue
                op = msg.get("op")
                if op == "join" and isinstance(msg.get("room"), str) and room is None:
                    peer = str(msg.get("peer", ""))[:64]
                    room = self.rooms.setdefault(msg["room"][:64], {"cards": {}, "calls": {}, "blobs": {},
                                                                     "peers": set()})
                    room["peers"].add(ws)
                    await ws.send(json.dumps({"op": "state", "cards": list(room["cards"].values()),
                                              "calls": list(room["calls"].values())}))
                    continue
                if room is None:
                    continue
                # Every write is stamped with its writer's peer id (self-declared at join: harness only).
                if op == "card" and isinstance(msg.get("card"), dict) and isinstance(msg["card"].get("id"), str):
                    if len(room["cards"]) < self.MAX_ITEMS or msg["card"]["id"] in room["cards"]:
                        room["cards"][msg["card"]["id"]] = {"from": peer, "card": msg["card"]}
                        await self._fan(room, ws, {"op": "card", "card": msg["card"], "from": peer})
                elif op == "call" and isinstance(msg.get("call"), dict) and isinstance(msg["call"].get("id"), str):
                    if len(room["calls"]) < self.MAX_ITEMS or msg["call"]["id"] in room["calls"]:
                        room["calls"][msg["call"]["id"]] = {"from": peer, "call": msg["call"]}
                        await self._fan(room, ws, {"op": "call", "call": msg["call"], "from": peer})
                elif op == "blob_put" and isinstance(msg.get("sha256"), str) and isinstance(msg.get("b64"), str):
                    if len(room["blobs"]) < self.MAX_ITEMS:
                        room["blobs"][msg["sha256"]] = {"mime": str(msg.get("mime", ""))[:100], "b64": msg["b64"]}
                elif op == "blob_get" and isinstance(msg.get("sha256"), str):
                    blob = room["blobs"].get(msg["sha256"])
                    await ws.send(json.dumps({"op": "blob", "sha256": msg["sha256"], **(blob or {"missing": True})}))
        except Exception:  # a dropped tab
            pass
        finally:
            if room is not None:
                room["peers"].discard(ws)

    @staticmethod
    async def _fan(room, sender, message):
        text = json.dumps(message)
        for peer in list(room["peers"]):
            if peer is not sender:
                try:
                    await peer.send(text)
                except Exception:
                    room["peers"].discard(peer)

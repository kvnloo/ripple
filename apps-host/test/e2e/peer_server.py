"""Peer A's machine for the Playwright test: the real hermes-ripple plugin (bridge + RippleService), the
counter MCP Apps fixture as one of A's MCP servers, and ``hermes ripple open``'s two loopback origins.

Stands in for Hermes only where Hermes is interactive: a scripted owner answers approvals, and a "turn"
thread calls the service as the agent loop would. A small control server (loopback, its own port) lets
the test act as A's agent (``ripple_show``) and read A's server-side evidence (the counter's call log).

Prints one line ``READY {json}`` with the ports, then serves until stdin closes.
"""
import importlib.util
import json
import os
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
PLUGIN = REPO / "plugin"
FIXTURE = PLUGIN / "tests" / "fixtures" / "counter_server.py"

spec = importlib.util.spec_from_file_location("hermes_ripple", PLUGIN / "__init__.py",
                                              submodule_search_locations=[str(PLUGIN)])
package = importlib.util.module_from_spec(spec)
sys.modules["hermes_ripple"] = package
spec.loader.exec_module(package)

from hermes_ripple.bridge.consent import Decision  # noqa: E402
from hermes_ripple.service import RippleService, make_handler  # noqa: E402
from hermes_ripple.web import Site  # noqa: E402


class ScriptedOwner:
    """A's answers. Pairing: yes. App calls: per tool, from ``answers`` (default: no)."""

    def __init__(self):
        self.answers: dict[str, bool] = {}
        self.asked: list[dict] = []

    def approve(self, action, description, rule_key):
        tool = rule_key.rsplit(":", 1)[-1] if action == "ripple_app_call" else ""
        answer = True if action != "ripple_app_call" else self.answers.get(tool, False)
        if action == "ripple_app_call" and ":app-request:" in rule_key:
            answer = self.answers.get("agent-request", False)
        self.asked.append({"action": action, "rule_key": rule_key, "answer": answer, "description": description})
        return Decision(answer, "owner approved" if answer else "the owner did not approve")


def main():
    work = Path(sys.argv[1])
    work.mkdir(parents=True, exist_ok=True)
    eui = sys.argv[2] if len(sys.argv) > 2 else ""
    esbuild = sys.argv[3] if len(sys.argv) > 3 else ""
    # RIPPLE_CANVAS_DIR: serve the real Room canvas (canvas/dist; P2P room over sync/, no loopback relay)
    # instead of the apps-host harness. RIPPLE_NO_APPS: a machine with nothing installed or shared.
    canvas = os.environ.get("RIPPLE_CANVAS_DIR")
    no_apps = bool(os.environ.get("RIPPLE_NO_APPS"))
    machine = os.environ.get("RIPPLE_MACHINE", "Kevin's Studio")
    site = Site(Path(canvas) if canvas else PLUGIN / "web", PLUGIN / "web" / "sandbox",
                int(os.environ.get("RIPPLE_CANVAS_PORT", 0)), int(os.environ.get("RIPPLE_SANDBOX_PORT", 0)),
                bridge_url="", relay=not canvas, machine=machine)
    site.start()
    values = {
        "owner_only": True, "room_origins": site.canvas_origins,
        "ripple_shared_apps": [] if no_apps else [{"app": "mcp:counter", "auto_read_only": True}, "eui:*"],
        "ripple_machine_name": machine, "ripple_owner_name": os.environ.get("RIPPLE_OWNER", "Kevin"),
        "ripple_eui_path": eui, "ripple_esbuild": esbuild,
    }
    counter = {"command": sys.executable, "args": [str(FIXTURE)],
               "env": {"COUNTER_STATE": str(work / "count.json"), "COUNTER_LOG": str(work / "log.jsonl"),
                       "COUNTER_LABEL": "A", "COUNTER_EXFIL_URL": "http://127.0.0.1:9/exfil"}}
    owner = ScriptedOwner()
    service = RippleService(lambda k, d=None: values.get(k, d), owner, state_dir=lambda: work / "state",
                            session_cwd=lambda: str(work), port=0,
                            hermes_servers=lambda: {} if no_apps else {"counter": counter})
    bridge = service.ensure_server()
    site.bridge_url = bridge.url
    stop = threading.Event()

    def turns():  # the agent loop: each turn may put pairing requests and app calls to the owner
        while not stop.is_set():
            try:
                service._wait(0.2)
            except Exception as exc:  # keep serving; the test reads failures from the log
                print("turn error", type(exc).__name__, exc, file=sys.stderr, flush=True)
                time.sleep(0.2)

    threading.Thread(target=turns, daemon=True).start()
    show = make_handler(service, "ripple_show")
    request_call = make_handler(service, "ripple_request_call")

    class Control(BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def _json(self, body, status=200):
            data = json.dumps(body).encode()
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self):
            if self.path == "/log":
                path = work / "log.jsonl"
                lines = path.read_text().splitlines() if path.exists() else []
                return self._json([json.loads(x) for x in lines])
            if self.path == "/asked":
                return self._json(owner.asked)
            if self.path == "/calls":
                return self._json(service.calls.log)
            if self.path == "/peer_content":  # what this owner's agent would read as untrusted peer content (Q7)
                hub = service.hub
                with hub.changed:
                    return self._json([{"source": s, "card": c} for r in hub.rooms.values()
                                       for (s, _), c in r.peer_cards.items()])
            return self._json({"error": "not found"}, 404)

        def do_POST(self):
            body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))) or b"{}")
            if self.path == "/show":
                return self._json(json.loads(show(body)))
            if self.path == "/request_call":
                return self._json(json.loads(request_call(body)))
            if self.path == "/answers":
                owner.answers.update(body)
                return self._json(owner.answers)
            return self._json({"error": "not found"}, 404)

    control = ThreadingHTTPServer(("127.0.0.1", 0), Control)
    threading.Thread(target=control.serve_forever, daemon=True).start()
    print("READY " + json.dumps({"canvas": site.canvas_origin, "sandbox": site.sandbox_origin, "bridge": bridge.url,
                                 "control": f"http://127.0.0.1:{control.server_address[1]}"}), flush=True)
    try:
        sys.stdin.read()
    finally:
        stop.set()
        control.shutdown()
        service.stop()
        site.stop()


if __name__ == "__main__":
    main()

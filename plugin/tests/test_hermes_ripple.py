"""hermes-ripple in the real Hermes installed on this machine (throwaway HERMES_HOME, scrubbed environment):
``hermes plugins install <git>#plugin``, then ``hermes ripple apps`` against the counter fixture configured
as one of the owner's ``mcp_servers``, and ``hermes ripple open`` serving the two origins. Skips without Hermes."""
import json
import os
import socket
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "bridge" / "tests"))
from test_hermes import CLI, PYTHON, SOURCE, environment  # noqa: E402

PLUGIN = Path(__file__).resolve().parents[1]
FIXTURE = Path(__file__).resolve().parent / "fixtures" / "counter_server.py"
pytestmark = [pytest.mark.hermes,
              pytest.mark.skipif(not (PYTHON and Path(SOURCE, "run_agent.py").exists() and CLI),
                                 reason="no Hermes install found")]


def run(home, *args, stdin="", timeout=400):
    return subprocess.run([CLI, *args], cwd=home.parent / "user", input=stdin, capture_output=True, text=True,
                          timeout=timeout, env=environment(home))


def free_port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


@pytest.fixture(scope="module")
def installed(tmp_path_factory):
    tmp = tmp_path_factory.mktemp("hermes-ripple")
    repo = tmp / "repo"
    import shutil
    shutil.copytree(PLUGIN, repo / "plugin", ignore=shutil.ignore_patterns("tests", "__pycache__"))
    git = ["git", "-C", str(repo), "-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false"]
    for step in (["init", "-q"], ["add", "-A"], ["commit", "-qm", "x"]):
        subprocess.run(git + step, check=True, capture_output=True)
    home = tmp / "home"
    home.mkdir()
    (tmp / "user").mkdir()
    done = run(home, "plugins", "install", f"file://{repo}#plugin", "--enable", "--yes-deps", stdin="y\ny\ny\n")
    assert (home / "plugins" / "ripple" / "plugin.yaml").exists(), done.stdout[-4000:] + done.stderr[-4000:]
    assert (home / "plugins" / "ripple" / "web" / "sandbox" / "sandbox.js").exists(), "the built canvas ships"
    assert (home / "plugins" / "ripple" / "desktop" / "plugin.js").exists(), "the desktop half ships"
    config = home / "config.yaml"
    text = config.read_text() if config.exists() else ""
    # the fixture needs the `mcp` package; COUNTER_PYTHON when Hermes' own interpreter lacks it
    counter = {"command": os.environ.get("COUNTER_PYTHON", PYTHON), "args": [str(FIXTURE)],
               "env": {"COUNTER_STATE": str(tmp / "count.json"), "COUNTER_LOG": str(tmp / "log.jsonl")}}
    config.write_text(text + "\nmcp_servers:\n  counter: " + json.dumps(counter) + "\n")
    for key, value in (("owner_only", "true"), ("ripple_shared_apps", '[{"app": "mcp:counter", "auto_read_only": true}]'),
                       ("ripple_machine_name", "Kevin's Studio")):
        done = run(home, "config", "set", f"plugins.entries.ripple.settings.{key}", value)
        assert done.returncode == 0, done.stdout + done.stderr
    return home, tmp


def test_ripple_apps_lists_the_owners_mcp_app_servers(installed):
    home, tmp = installed
    done = run(home, "ripple", "apps", "--json")
    assert done.returncode == 0, done.stdout[-3000:] + done.stderr[-3000:]
    listing = json.loads(done.stdout[done.stdout.index("{"):])
    assert listing["machine"] == "Kevin's Studio"
    assert listing["shared"] == [{"app": "mcp:counter", "tools": "all", "auto_read_only": True}]
    server = next(s for s in listing["servers"] if s["app"] == "mcp:counter")
    assert server["source"] == "hermes" and "entry_tools" in server, server
    assert sorted(server["entry_tools"]) == ["secret_note", "show_counter"]
    assert {t["name"] for t in server["tools"]} == {"show_counter", "get_count", "increment", "reset", "secret_note"}
    assert not (tmp / "log.jsonl").exists(), "listing apps never calls a tool"


def test_ripple_open_serves_canvas_and_sandbox_on_two_origins(installed):
    home, _ = installed
    canvas, sandbox = free_port(), free_port()
    proc = subprocess.Popen([CLI, "ripple", "open", "--no-browser", "--port", str(canvas), "--sandbox-port", str(sandbox)],
                            cwd=home.parent / "user", stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
                            env=environment(home))
    try:
        lines, deadline = [], time.time() + 120
        while time.time() < deadline and not any("room_origins" in line for line in lines):
            line = proc.stdout.readline()
            if not line:
                break
            lines.append(line)
        out = "".join(lines)
        assert f"http://127.0.0.1:{canvas}/?mode=canvas&role=room" in out, out
        assert f"http://127.0.0.1:{sandbox}" in out and "room_origins" in out, out
        with urllib.request.urlopen(f"http://127.0.0.1:{canvas}/ripple-config.json", timeout=5) as r:
            assert json.loads(r.read())["sandboxOrigin"] == f"http://127.0.0.1:{sandbox}"
        with urllib.request.urlopen(f"http://127.0.0.1:{sandbox}/sandbox.html", timeout=5) as r:
            assert "frame-ancestors" in r.headers["Content-Security-Policy"]
    finally:
        proc.terminate()
        proc.wait(10)

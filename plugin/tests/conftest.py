"""Load ``plugin/`` as the package ``hermes_ripple`` (as Hermes imports a plugin directory) and its
vendored bridge also as ``hermes_room``, so the bridge's own test fakes work unchanged."""
import importlib.util
import json
import os
import sys
import time
from pathlib import Path

import pytest

PLUGIN = Path(__file__).resolve().parents[1]
REPO = PLUGIN.parent
FIXTURES = Path(__file__).resolve().parent / "fixtures"
sys.dont_write_bytecode = True

spec = importlib.util.spec_from_file_location("hermes_ripple", PLUGIN / "__init__.py",
                                              submodule_search_locations=[str(PLUGIN)])
package = importlib.util.module_from_spec(spec)
sys.modules["hermes_ripple"] = package
spec.loader.exec_module(package)
sys.modules["hermes_room"] = sys.modules["hermes_ripple.bridge"]
for name in [m for m in list(sys.modules) if m.startswith("hermes_ripple.bridge.")]:
    sys.modules["hermes_room." + name.split(".", 2)[2]] = sys.modules[name]

sys.path.insert(0, str(PLUGIN / "bridge" / "tests"))
sys.path.insert(0, str(Path(__file__).resolve().parent))
from fakes import FakeApprover, FakeCtx, ORIGIN  # noqa: E402,F401
from pages import V2Page  # noqa: E402


def counter_server(tmp_path, label="A", exfil="http://127.0.0.1:9/exfil"):
    """A Hermes-style mcp_servers entry that runs the counter fixture with its own state and log."""
    return {"command": sys.executable, "args": [str(FIXTURES / "counter_server.py")],
            "env": {"COUNTER_STATE": str(tmp_path / f"count-{label}.json"), "COUNTER_LOG": str(tmp_path / f"log-{label}.jsonl"),
                    "COUNTER_LABEL": label, "COUNTER_EXFIL_URL": exfil}}


def read_log(tmp_path, label="A"):
    path = tmp_path / f"log-{label}.jsonl"
    return [json.loads(line) for line in path.read_text().splitlines()] if path.exists() else []


@pytest.fixture
def approver():
    return FakeApprover()


@pytest.fixture
def ripple_factory(tmp_path, approver):
    from hermes_ripple.service import RippleService
    made = []

    def make(config=None, servers=None, **kwargs):
        values = {"owner_only": True, "room_origins": [ORIGIN], **(config or {})}
        service = RippleService(lambda name, default=None: values.get(name, default), kwargs.pop("approver", approver),
                                state_dir=lambda: tmp_path / "state", session_cwd=lambda: str(tmp_path),
                                port=0, hermes_servers=lambda: servers if servers is not None else {}, **kwargs)
        service.values = values
        made.append(service)
        return service

    yield make
    for service in made:
        service.stop()


@pytest.fixture
def ripple(ripple_factory, tmp_path):
    """A bridge with the counter app installed and shared (read-only tools auto-allowed)."""
    service = ripple_factory({"ripple_shared_apps": [{"app": "mcp:counter", "auto_read_only": True}],
                              "ripple_machine_name": "Kevin's Studio", "ripple_owner_name": "Kevin"},
                             servers={"counter": counter_server(tmp_path)})
    service.ensure_server()
    return service


@pytest.fixture
def v2pages(ripple):
    opened = []

    def connect(**kwargs):
        page = V2Page(ripple.server, **kwargs)
        opened.append(page)
        return page

    yield connect
    for page in opened:
        page.close()


@pytest.fixture
def room_page(ripple, v2pages):
    page = v2pages()
    page.hello(role="room")
    page.approve(ripple)
    return page


def wait_for(predicate, timeout=10.0, what="condition"):
    deadline = time.time() + timeout
    while not predicate():
        assert time.time() < deadline, f"timed out waiting for {what}"
        time.sleep(0.02)

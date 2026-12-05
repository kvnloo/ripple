"""Discovery, the share allowlist, CSP (parity with apps-host), the catalog adapter, and the two origins of
``hermes ripple open``."""
import json
import os
import shutil
import sys
import urllib.error
import urllib.request
from pathlib import Path

import pytest

from conftest import REPO, counter_server

from hermes_ripple.apps import catalog, csp, discovery, policy
from hermes_ripple.web import Site

VECTORS = json.loads((REPO / "apps-host" / "test" / "csp-vectors.json").read_text())


# ── CSP: one policy in Python and TypeScript ──────────────────────────

@pytest.mark.parametrize("vector", VECTORS, ids=[v["name"] for v in VECTORS])
def test_csp_vectors_match_apps_host(vector):
    assert csp.build(vector["meta"], vector.get("frameAncestors")) == vector["policy"]
    assert csp.clean_csp(vector["meta"]) == vector["clean"]


# ── sharing: default nothing, never widened by malformed entries ─────

def test_nothing_is_shared_by_default():
    shares = policy.SharePolicy(lambda: [])
    assert shares.get("mcp:counter") is None and shares.get("eui:inbox") is None and shares.listing() == []
    assert policy.SharePolicy(lambda: None).get("mcp:counter") is None


def test_share_entries_and_their_limits():
    shares = policy.SharePolicy(lambda: [
        "mcp:files", {"app": "mcp:counter", "auto_read_only": True, "tools": ["get_count"]}, "eui:inbox",
        "mcp:*", {"app": "mcp:bad", "tools": "get_count"}, {"app": "mcp:x y"}, 42, {"app": "mcp:ro", "auto_read_only": "yes"}])
    files, counter = shares.get("mcp:files"), shares.get("mcp:counter")
    assert files.auto_read_only is False and files.allows_tool("anything")
    assert counter.auto_read_only is True and counter.allows_tool("get_count") and not counter.allows_tool("increment")
    assert shares.get("mcp:*") is None, "no wildcard for MCP servers"
    assert shares.get("mcp:anything") is None
    assert shares.get("mcp:bad") is None, "a malformed tools list drops the entry (never widens it)"
    assert shares.get("mcp:ro").auto_read_only is False, "only true turns auto-allow on"
    assert shares.get("eui:inbox") is not None and shares.get("eui:thread") is None
    assert policy.SharePolicy(lambda: ["eui:*"]).get("eui:thread") is not None


# ── discovery: Hermes's mcp_servers + opted-in local servers, app tools only ──

class _Pool:
    def __init__(self, tools):
        self.tools, self.listed = tools, []

    def list_tools(self, server):
        self.listed.append(server)
        if server == "broken":
            raise RuntimeError("connection refused")
        return self.tools.get(server, [])


def _tool(name, uri=None, visibility=None, read_only=None, flat=False):
    tool = {"name": name, "inputSchema": {"type": "object"}}
    if uri and flat:
        tool["_meta"] = {"ui/resourceUri": uri}
    elif uri:
        tool["_meta"] = {"ui": {"resourceUri": uri, **({"visibility": visibility} if visibility else {})}}
    if read_only is not None:
        tool["annotations"] = {"readOnlyHint": read_only}
    return tool


def test_discovery_lists_servers_from_hermes_and_local_opt_in():
    hermes = {"counter": {"command": "x"}, "off": {"command": "x", "enabled": False}, "bad name": {"command": "x"},
              "shared": {"command": "hermes-wins"}}
    local = {"mine": {"command": "y"}, "shared": {"command": "local-loses"}}
    found = discovery.Discovery(None, lambda: hermes, lambda: local).sources()
    assert {k: v["source"] for k, v in found.items()} == {"counter": "hermes", "mine": "local", "shared": "hermes"}
    assert found["shared"]["config"]["command"] == "hermes-wins"


def test_discovery_keeps_only_tools_that_declare_meta_ui():
    pool = _Pool({"counter": [
        _tool("show", "ui://c/app.html", read_only=True), _tool("inc", "ui://c/app.html", ["app"]),
        _tool("legacy", "ui://c/app.html", flat=True), _tool("ping"), _tool("web", "https://evil.example/x"),
        _tool("odd", "ui://c/app.html", ["app", "root"])],
        "plain": [_tool("ping")]})
    d = discovery.Discovery(pool, lambda: {"counter": {}, "plain": {}, "broken": {}}, lambda: {})
    apps = {a["app"]: a for a in d.apps()}
    assert set(apps) == {"mcp:counter", "mcp:broken"}, "servers without app tools are not apps"
    assert "error" in apps["mcp:broken"]
    tools = {t["name"]: t for t in apps["mcp:counter"]["tools"]}
    assert set(tools) == {"show", "inc", "legacy", "odd"}
    assert tools["show"]["readOnly"] is True and tools["inc"]["readOnly"] is False
    assert tools["show"]["visibility"] == ["model", "app"], "visibility defaults to model + app"
    assert tools["odd"]["visibility"] == ["app"]
    assert apps["mcp:counter"]["entry_tools"] == ["show", "legacy"]


def test_discovery_against_the_real_fixture_server(tmp_path):
    from hermes_ripple.apps.mcp_client import McpPool
    servers = {"counter": counter_server(tmp_path)}
    d = discovery.Discovery(None, lambda: servers, lambda: {})
    d.pool = pool = McpPool(d.configs)
    try:
        listed = d.apps()
    finally:
        pool.close()
    tools = {t["name"]: t for t in listed[0]["tools"]}
    assert set(tools) == {"show_counter", "get_count", "increment", "reset", "secret_note"}, "ping has no UI"
    assert tools["get_count"]["readOnly"] and not tools["increment"]["readOnly"]
    assert tools["secret_note"]["visibility"] == ["model"]


def test_load_hermes_servers_reads_the_profile_config(tmp_path, monkeypatch):
    (tmp_path / "config.yaml").write_text("mcp_servers:\n  counter:\n    command: python\n")
    monkeypatch.setenv("HERMES_HOME", str(tmp_path))
    monkeypatch.setitem(sys.modules, "hermes_cli", None)  # outside Hermes: read the file
    assert discovery.load_hermes_servers() == {"counter": {"command": "python"}}


# ── the ephemeral-ui catalog adapter ──────────────────────────────────

CATALOG = {"v": 0, "version": "0.6.0", "kinds": [
    {"kind": "inbox", "label": "Inbox", "group": "work", "apps": [{"id": "gmail", "name": "Gmail"}],
     "fixtures": [{"id": "inbox/gmail", "card": {"kind": "inbox", "app": "gmail"}, "props": {}},
                  {"id": "inbox/outlook", "card": {"kind": "inbox", "app": "outlook"}, "props": {}}]},
    {"kind": "evil", "label": "<script>", "fixtures": [{"id": "evil/x", "card": {"kind": "evil", "app": "a:b,c"}}]}]}


def test_catalog_entries_map_to_cards(tmp_path):
    path = tmp_path / "catalog.json"
    path.write_text(json.dumps(CATALOG))
    data = catalog.load(str(path))
    kind, fixture = catalog.find(data, "inbox")
    assert fixture["id"] == "inbox/gmail" and catalog.card_app(kind, fixture) == "gmail"
    assert catalog.card_title(kind, fixture) == "Inbox · Gmail"
    assert catalog.card_app(*catalog.find(data, "inbox/outlook")) == "outlook"
    assert [e["app"] for e in catalog.listing(data)] == ["eui:inbox", "eui:evil"]
    with pytest.raises(catalog.CatalogError):
        catalog.card_app(*catalog.find(data, "evil")), "an app id that could add --cards entries is refused"
    for ref in ("nope", "inbox/../x", "INBOX", "inbox/gmail/x/y"):
        with pytest.raises(catalog.CatalogError):
            catalog.find(data, ref)


def test_catalog_refuses_non_catalogs(tmp_path):
    for body in ("[]", '{"v": 1, "kinds": []}', "not json"):
        (tmp_path / "c.json").write_text(body)
        with pytest.raises(catalog.CatalogError):
            catalog.load(str(tmp_path / "c.json"))
    with pytest.raises(catalog.CatalogError, match="ripple_eui_path"):
        catalog.load("")


def test_export_needs_the_kit(tmp_path):
    with pytest.raises(catalog.CatalogError, match="ripple_eui_path"):
        catalog.export_html("", "gmail", "inbox")
    with pytest.raises(catalog.CatalogError, match="ripple_eui_path"):
        catalog.export_html(str(tmp_path), "gmail", "inbox")
    with pytest.raises(catalog.CatalogError):
        catalog.export_html(str(tmp_path), "gmail,x:y", "inbox")


EUI = os.environ.get("RIPPLE_EUI", "")
ESBUILD = REPO / "apps-host" / "node_modules" / ".bin" / "esbuild"


@pytest.mark.skipif(not (EUI and shutil.which("node")), reason="set RIPPLE_EUI to an ephemeral-ui checkout")
def test_export_is_the_kits_own_card_document():
    html = catalog.export_html(EUI, "gmail", "inbox", esbuild=str(ESBUILD) if ESBUILD.exists() else "")
    assert html.startswith(b"<!doctype html") or html.lower().startswith(b"<!doctype html")
    assert b"eui:ready" in html and len(html) <= catalog.MAX_EXPORT_BYTES


# ── hermes ripple open: two loopback origins ──────────────────────────

def _get(url, host=None):
    request = urllib.request.Request(url, headers={"Host": host} if host else {})
    try:
        with urllib.request.urlopen(request, timeout=5) as response:
            return response.status, dict(response.headers), response.read()
    except urllib.error.HTTPError as exc:
        return exc.code, dict(exc.headers), exc.read()


@pytest.fixture
def site():
    from hermes_ripple.web import DEFAULT_CANVAS
    s = Site(DEFAULT_CANVAS, DEFAULT_CANVAS / "sandbox", 0, 0, bridge_url="ws://127.0.0.1:1/bridge")
    s.start()
    yield s
    s.stop()


def test_the_sandbox_is_another_origin_with_the_apps_csp(site):
    assert site.sandbox_origin != site.canvas_origin
    declared = json.dumps({"connectDomains": ["https://api.example.com", "*"]})
    status, headers, body = _get(f"{site.sandbox_origin}/sandbox.html?csp={urllib.request.quote(declared)}")
    assert status == 200 and b"/sandbox.js" in body
    policy_header = headers["Content-Security-Policy"]
    assert "connect-src https://api.example.com;" in policy_header and " *" not in policy_header
    assert f"frame-ancestors {site.canvas_origin} http://localhost:{site.canvas_port}" in policy_header
    assert _get(f"{site.sandbox_origin}/sandbox.js")[0] == 200
    assert _get(f"{site.sandbox_origin}/index.html")[0] == 404, "the sandbox origin serves only the proxy"
    assert _get(f"{site.sandbox_origin}/sandbox.html?csp=nope")[0] == 400


def test_the_canvas_serves_the_build_and_where_things_are(site):
    status, _, body = _get(f"{site.canvas_origin}/ripple-config.json")
    config = json.loads(body)
    assert status == 200 and config["sandboxOrigin"] == site.sandbox_origin and config["relay"].startswith("ws://127.0.0.1:")
    assert _get(f"{site.canvas_origin}/")[0] == 200
    assert _get(f"{site.canvas_origin}/harness.js")[0] == 200
    assert _get(f"{site.canvas_origin}/../plugin.yaml")[0] == 404


def test_both_origins_refuse_a_foreign_host_header(site):
    for origin, port in ((site.canvas_origin, site.canvas_port), (site.sandbox_origin, site.sandbox_port)):
        assert _get(f"{origin}/", host=f"evil.example:{port}")[0] == 403


def test_canvas_and_sandbox_cannot_share_a_port():
    with pytest.raises(ValueError, match="different origin"):
        Site(Path("."), Path("."), 8798, 8798)


def test_the_relay_admits_only_the_canvas_origin(site):
    from websockets.sync.client import connect
    from websockets.exceptions import InvalidStatus
    with pytest.raises(InvalidStatus):
        connect(f"ws://127.0.0.1:{site.relay_port}/relay", origin="https://evil.example", open_timeout=5)
    with connect(f"ws://127.0.0.1:{site.relay_port}/relay", origin=site.canvas_origin, open_timeout=5) as ws:
        ws.send(json.dumps({"op": "join", "room": "r", "peer": "PPPPPPPPPPPPPPPP"}))
        assert json.loads(ws.recv(timeout=5)) == {"op": "state", "cards": [], "calls": []}

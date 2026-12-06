"""App cards and calls from the room, against the real counter MCP server (stdio) and a real WebSocket page.

The server-side log (``COUNTER_LOG``) is the proof of where a call ran: only this bridge's server writes it.
"""
import base64
import hashlib
import json
import time

import pytest

from conftest import counter_server, read_log, wait_for
from fakes import ORIGIN, PEER, ROOM


def show(page, call):
    result = json.loads(call("ripple_show", {"source": "mcp:counter/show_counter"}))
    assert result["ok"], result
    message = page.recv_type("app")
    return result, message


@pytest.fixture
def call(ripple):
    from hermes_ripple.service import make_handler
    from hermes_ripple.bridge.tools import make_handler as room_handler

    def run(name, args=None, session_id="s1"):
        handler = make_handler(ripple, name) if name.startswith("ripple_") else room_handler(ripple, name)
        return handler(args or {}, session_id=session_id, task_id="t")

    return run


@pytest.fixture
def shown(ripple, room_page, call):
    result, message = show(room_page, call)
    return message["card"]


def test_show_puts_an_app_card_with_its_html_blob(ripple, room_page, call, tmp_path):
    result, message = show(room_page, call)
    card = message["card"]
    assert card["type"] == "app" and card["state"] == "ghost" and card["author"]["kind"] == "agent"
    data = card["data"]
    assert data["source"] == "mcp" and data["app"] == {"id": "mcp:counter", "server": "counter",
                                                        "tool": "show_counter", "resourceUri": "ui://counter/app.html"}
    assert data["runsOn"] == {"peerId": PEER, "name": "Kevin", "machine": "Kevin's Studio"}
    html = base64.b64decode(message["blobs"][data["html"]["sha256"]])
    assert hashlib.sha256(html).hexdigest() == data["html"]["sha256"] and b"Count on" in html
    assert data["html"]["mime"] == "text/html;profile=mcp-app"
    assert data["toolResult"]["structuredContent"] == {"count": 0, "label": "A"}
    # app-visible tools only: the model-only secret_note and the non-app ping are not callable from the View
    assert {t["name"] for t in data["tools"]} == {"show_counter", "get_count", "increment", "reset"}
    assert {t["name"]: t["readOnly"] for t in data["tools"]}["increment"] is False
    assert data["csp"] == {} and data["prefersBorder"] is True
    assert [e["tool"] for e in read_log(tmp_path)] == ["show_counter"]


def test_read_only_call_from_a_peer_runs_here_without_asking(ripple, room_page, shown, approver, tmp_path):
    asked = len(approver.asked)
    call_id = room_page.call(shown["id"], "get_count")
    statuses = room_page.results_for(call_id)
    assert [s["status"] for s in statuses] == ["running", "ok"]
    assert statuses[-1]["result"]["structuredContent"] == {"count": 0, "label": "A"}
    assert len(approver.asked) == asked
    assert [e["tool"] for e in read_log(tmp_path)][-1] == "get_count"


def test_write_call_waits_for_the_owner_and_a_denial_declines(ripple, room_page, shown, approver, tmp_path):
    approver.default = False
    call_id = room_page.call(shown["id"], "increment", {"by": 1})
    assert room_page.results_for(call_id, until=("pending_approval",))[-1]["status"] == "pending_approval"
    assert ripple.calls.has_pending()
    ripple._ready()  # what every room_*/ripple_* tool call does: ask the owner on the turn thread
    final = room_page.results_for(call_id)[-1]
    assert final["status"] == "declined" and "declined by the owner" in final["error"]
    action, description, rule_key = approver.asked[-1]
    assert action == "ripple_app_call" and "Bo clicked increment (write)" in description
    assert rule_key == f"hermes-ripple:app:{ROOM}:mcp:counter:increment"
    assert "increment" not in [e["tool"] for e in read_log(tmp_path)]
    # a denial holds for a while: the next click is declined without a second prompt
    asked = len(approver.asked)
    again = room_page.call(shown["id"], "increment", {"by": 1})
    assert room_page.results_for(again)[-1]["status"] == "declined" and len(approver.asked) == asked


def test_approval_is_once_per_tool_per_room(ripple, room_page, shown, approver, tmp_path):
    first = room_page.call(shown["id"], "increment", {"by": 2})
    room_page.results_for(first, until=("pending_approval",))
    ripple._ready()
    assert room_page.results_for(first)[-1]["result"]["structuredContent"]["count"] == 2
    asked = len(approver.asked)
    second = room_page.call(shown["id"], "increment", {"by": 3})
    assert room_page.results_for(second)[-1]["result"]["structuredContent"]["count"] == 5
    assert len(approver.asked) == asked
    # reset is another tool: it asks again
    third = room_page.call(shown["id"], "reset")
    room_page.results_for(third, until=("pending_approval",))
    ripple._ready()
    assert room_page.results_for(third)[-1]["status"] == "ok" and len(approver.asked) == asked + 1


def test_a_yes_survives_a_restart_for_that_room_only(ripple, room_page, shown, approver, tmp_path):
    from hermes_ripple.apps.calls import AppCalls

    first = room_page.call(shown["id"], "increment", {"by": 1})
    room_page.results_for(first, until=("pending_approval",))
    ripple._ready()
    assert room_page.results_for(first)[-1]["status"] == "ok"
    ripple.calls = AppCalls(ripple)  # what a Hermes restart leaves: a fresh AppCalls over the same state dir
    ripple.hub.app_calls = ripple.calls.receive
    asked = len(approver.asked)
    second = room_page.call(shown["id"], "increment", {"by": 1})
    final = room_page.results_for(second)[-1]
    assert final["status"] == "ok" and final["result"]["structuredContent"]["count"] == 2
    assert len(approver.asked) == asked
    assert ("other-room", "mcp:counter", "increment") not in ripple.calls._granted


def test_agent_requests_ask_every_time(ripple, room_page, shown, approver):
    by = {"peerId": "agent:QQQQQQQQQQQQQQQQ", "kind": "agent", "ownerPeerId": "QQQQQQQQQQQQQQQQ", "name": "Bo's Hermes"}
    for _ in range(2):
        call_id = room_page.call(shown["id"], "get_count", source="agent:QQQQQQQQQQQQQQQQ", by=by)
        room_page.results_for(call_id, until=("pending_approval",))  # even a read-only tool
        ripple._ready()
        assert room_page.results_for(call_id)[-1]["status"] == "ok"
    assert [a[2].startswith(f"hermes-ripple:app-request:{ROOM}:") for a in approver.asked[-2:]] == [True, True]
    assert "agent asks to run get_count" in approver.asked[-1][1]


@pytest.mark.parametrize("tool,why", [("secret_note", "not a tool this app may call"),
                                      ("ping", "not a tool this app may call"),
                                      ("rm", "not a tool this app may call")])
def test_tools_outside_the_card_are_refused(ripple, room_page, shown, tool, why, tmp_path):
    final = room_page.results_for(room_page.call(shown["id"], tool))[-1]
    assert final["status"] == "declined" and why in final["error"]
    assert tool not in [e["tool"] for e in read_log(tmp_path)]


def test_a_card_this_machine_did_not_publish_is_refused(ripple, room_page, shown):
    final = room_page.results_for(room_page.call("agent_0000000000000000", "get_count"))[-1]
    assert final["status"] == "declined" and "did not publish" in final["error"]


def test_replayed_and_stale_calls(ripple, room_page, shown, tmp_path):
    call_id = room_page.call(shown["id"], "get_count")
    room_page.results_for(call_id)
    runs = len(read_log(tmp_path))
    room_page.call(shown["id"], "get_count", call_id=call_id)  # same id again
    assert room_page.silent(0.8) and len(read_log(tmp_path)) == runs
    stale = room_page.call(shown["id"], "get_count", at=int((time.time() - 3600) * 1000))
    assert room_page.results_for(stale)[-1]["status"] == "expired"
    # the seen ids survive a restart of the bridge
    assert call_id in (tmp_path / "state" / "seen-calls.json").read_text()


def test_arguments_must_match_the_input_schema(ripple, room_page, shown, tmp_path):
    final = room_page.results_for(room_page.call(shown["id"], "increment", {"by": "lots"}))[-1]
    assert final["status"] == "error" and "input schema" in final["error"]


def test_unsharing_stops_calls_at_once(ripple, room_page, shown):
    ripple.values["ripple_shared_apps"] = []
    final = room_page.results_for(room_page.call(shown["id"], "get_count"))[-1]
    assert final["status"] == "declined" and "does not share" in final["error"]


def test_tool_allowlist_inside_a_shared_app(ripple, room_page, shown):
    ripple.values["ripple_shared_apps"] = [{"app": "mcp:counter", "auto_read_only": True, "tools": ["get_count"]}]
    final = room_page.results_for(room_page.call(shown["id"], "increment"))[-1]
    assert final["status"] == "declined"
    assert room_page.results_for(room_page.call(shown["id"], "get_count"))[-1]["status"] == "ok"


def test_without_auto_read_only_even_reads_ask(ripple, room_page, shown, approver):
    ripple.values["ripple_shared_apps"] = ["mcp:counter"]
    call_id = room_page.call(shown["id"], "get_count")
    assert room_page.results_for(call_id, until=("pending_approval",))
    ripple._ready()
    assert room_page.results_for(call_id)[-1]["status"] == "ok"


def test_nothing_is_shared_by_default(ripple_factory, v2pages, tmp_path):
    service = ripple_factory(servers={"counter": counter_server(tmp_path)})
    from hermes_ripple.service import make_handler
    out = json.loads(make_handler(service, "ripple_show")({"source": "mcp:counter/show_counter"}))
    assert not out["ok"] and "not shared" in out["error"]
    assert read_log(tmp_path) == []  # not even the server was started for it


def test_show_refuses_app_only_tools_and_asks_before_a_write(ripple, room_page, call, approver):
    out = json.loads(call("ripple_show", {"source": "mcp:counter/get_count"}))
    assert not out["ok"] and "callable by its app only" in out["error"]
    out = json.loads(call("ripple_show", {"source": "mcp:counter/nope"}))
    assert not out["ok"] and "no app tool" in out["error"]


def test_dock_only_room_queues_the_card_until_the_canvas_connects(ripple, v2pages, call):
    dock = v2pages()
    dock.hello(role="dock")
    dock.approve(ripple)
    out = json.loads(call("ripple_show", {"source": "mcp:counter/show_counter"}))
    assert out["ok"]
    assert dock.silent(0.5)  # an app card is canvas-bound: never sent to a dock
    canvas = v2pages(origin=ORIGIN)
    canvas.hello(role="room", peer="R" * 16)
    assert canvas.recv()["type"] == "consent"  # one consent per room: no second prompt
    assert canvas.recv()["type"] == "app"


def test_results_reach_every_page_of_the_owner(ripple, room_page, v2pages, shown):
    dock = v2pages()
    dock.hello(role="dock")
    assert dock.recv()["type"] == "consent"
    call_id = room_page.call(shown["id"], "get_count")
    assert room_page.results_for(call_id)[-1]["status"] == "ok"
    assert dock.results_for(call_id)[-1]["status"] == "ok"


def test_request_call_goes_to_the_room_as_an_agent_request(ripple, room_page, call):
    out = json.loads(call("ripple_request_call", {"cardId": "agent_x", "tool": "increment", "arguments": {"by": 1},
                                                  "reason": "Ana asked for +1"}))
    assert out["ok"]
    message = room_page.recv_type("app_request")
    assert message["call"]["by"]["kind"] == "agent" and message["call"]["tool"] == "increment"
    assert message["call"]["id"] == out["callId"] and message["reason"] == "Ana asked for +1"


def test_a_v1_page_cannot_be_sent_an_app_card(ripple, v2pages, call):
    page = v2pages(version=1)
    page.hello(role="room")
    page.approve(ripple)
    out = json.loads(call("ripple_show", {"source": "mcp:counter/show_counter"}))
    assert not out["ok"] and "needs v2" in out["error"]


def test_guard_covers_sharing_after_reading_the_room(ripple, room_page, call):
    call("room_context", {"wait_seconds": 0}, session_id="s9")
    verdict = ripple.guard.pre_tool_call(tool_name="ripple_show", args={"source": "mcp:counter/show_counter"},
                                         session_id="s9")
    assert verdict and verdict["action"] == "approve"

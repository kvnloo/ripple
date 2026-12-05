"""``hermes ripple open`` prints the room link the page made; ``hermes ripple join <link>`` opens that room on the
friend's own canvas origin (their sandbox, their Hermes), keeping only the link's relays and invite secret."""
import io
import json
import types
import urllib.error
import urllib.request

import pytest

from hermes_ripple import command

SECRET = "A" * 43


def args(tmp_path, **kw):
    (tmp_path / "index.html").write_text("<!doctype html>")
    return types.SimpleNamespace(port=0, sandbox_port=0, canvas_dir=str(tmp_path), room="", relay=None,
                                 no_browser=True, **kw)


def post(site, body, origin=None):
    req = urllib.request.Request(f"{site.canvas_origin}/ripple-room", data=json.dumps(body).encode(), method="POST",
                                 headers={"Content-Type": "application/json", "Origin": origin or site.canvas_origin})
    try:
        return urllib.request.urlopen(req, timeout=5).status
    except urllib.error.HTTPError as exc:
        return exc.code


def config(values):
    return lambda key, default=None: values.get(key, default)


def test_open_prints_the_link_its_page_reports_once_and_no_loopback_relay(tmp_path):
    out = io.StringIO()
    site, url = command.start_site(config({"ripple_machine_name": "Studio"}), args(tmp_path), "canvas", out,
                                   relays=["wss://relay.example:7448"])
    try:
        assert url.startswith(site.canvas_origin) and "relay=wss%3A%2F%2Frelay.example%3A7448" in url and "#" not in url
        assert site.relay_port == 0  # the real canvas signals over Nostr; the harness's /relay is off
        cfg = json.loads(urllib.request.urlopen(f"{site.canvas_origin}/ripple-config.json", timeout=5).read())
        assert cfg["announce"] is True and cfg["machine"] == "Studio"
        assert post(site, {"link": "x"}, origin="http://evil.example") == 403
        assert post(site, {"link": "no-secret"}) == 400
        link = f"{url}#{SECRET}"
        assert post(site, {"link": link}) == 204
        assert post(site, {"link": link + "B"}) == 204
        printed = out.getvalue()
        assert printed.count("hermes ripple join") == 1 and f"hermes ripple join '{link}'" in printed
    finally:
        site.stop()


def test_join_opens_the_room_on_this_machines_canvas_with_the_links_relays(tmp_path):
    relays, secret = command.parse_link(f"http://127.0.0.1:8798/?mode=canvas&relay=wss%3A%2F%2Fr.example#{SECRET}")
    assert (relays, secret) == (["wss://r.example"], SECRET)
    out = io.StringIO()
    site, url = command.start_site(config({}), args(tmp_path), "canvas", out, relays, secret)
    try:
        assert url == f"{site.canvas_origin}/?mode=canvas&role=room&relay=wss%3A%2F%2Fr.example#{SECRET}"
        assert SECRET not in out.getvalue()  # printed without the secret
        cfg = json.loads(urllib.request.urlopen(f"{site.canvas_origin}/ripple-config.json", timeout=5).read())
        assert cfg["announce"] is False and post(site, {"link": f"{url}"}) == 404
    finally:
        site.stop()


@pytest.mark.parametrize("bad", ["", "http://x/", "http://x/#", "http://x/#a b", "javascript:alert(1)#x'y"])
def test_join_refuses_links_without_an_invite_secret(bad):
    with pytest.raises(ValueError):
        command.parse_link(bad)

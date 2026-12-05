"""The canvas's wasm is fetched from its pinned npm tarball and verified, never committed."""
import base64
import hashlib
import io
import json
import tarfile
import urllib.request

import pytest

from conftest import PLUGIN
from hermes_ripple import canvas_server as cs

WASM = b"\0asm\x01\0\0\0 pretend loro"


def tarball(member: str, body: bytes) -> bytes:
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w:gz") as tar:
        info = tarfile.TarInfo(member)
        info.size = len(body)
        tar.addfile(info, io.BytesIO(body))
    return buf.getvalue()


def pin_for(data: bytes, body: bytes = WASM) -> dict:
    return {"asset": "assets/loro_wasm_bg-x.wasm", "sha256": hashlib.sha256(body).hexdigest(),
            "package": "loro-crdt", "version": "1.0.0",
            "tarball": "https://registry.npmjs.org/loro-crdt/-/loro-crdt-1.0.0.tgz",
            "integrity": "sha512-" + base64.b64encode(hashlib.sha512(data).digest()).decode(),
            "member": "package/browser/loro_wasm_bg.wasm"}


class Opener:
    def __init__(self, data: bytes):
        self.data, self.urls = data, []

    def __call__(self, url, timeout):
        self.urls.append(url)
        return io.BytesIO(self.data)


def test_fetches_verifies_and_caches(tmp_path):
    data = tarball("package/browser/loro_wasm_bg.wasm", WASM)
    opener = Opener(data)
    pin = pin_for(data)
    assert cs.fetch_pinned(pin, tmp_path, opener) == WASM
    assert cs.fetch_pinned(pin, tmp_path, opener) == WASM
    assert opener.urls == [pin["tarball"]]  # second call is the cache


def test_rejects_a_tarball_that_is_not_the_pinned_one(tmp_path):
    pin = pin_for(tarball("package/browser/loro_wasm_bg.wasm", WASM))
    swapped = tarball("package/browser/loro_wasm_bg.wasm", b"\0asm evil")
    with pytest.raises(cs.VendorError, match="integrity"):
        cs.fetch_pinned(pin, tmp_path, Opener(swapped))
    assert not any(tmp_path.rglob("*.wasm"))


def test_rejects_a_member_that_is_not_the_pinned_file(tmp_path):
    data = tarball("package/browser/loro_wasm_bg.wasm", b"\0asm other")
    with pytest.raises(cs.VendorError, match="sha256"):
        cs.fetch_pinned(pin_for(data), tmp_path, Opener(data))


def test_refetches_a_tampered_cache(tmp_path):
    data = tarball("package/browser/loro_wasm_bg.wasm", WASM)
    pin = pin_for(data)
    cs.fetch_pinned(pin, tmp_path, Opener(data))
    next(tmp_path.rglob("loro_wasm_bg.wasm")).write_bytes(b"tampered")
    assert cs.fetch_pinned(pin, tmp_path, Opener(data)) == WASM


def test_only_the_npm_registry_is_a_source(tmp_path):
    (tmp_path / "wasm.json").write_text(json.dumps([pin_for(b"") | {"tarball": "https://example.com/x.tgz"}]))
    with pytest.raises(cs.VendorError, match="registry"):
        cs.wasm_pins(tmp_path)


def test_committed_canvas_has_no_binary_and_pins_npm():
    canvas = PLUGIN / "canvas"
    assert not list(canvas.rglob("*.wasm"))
    pins = cs.wasm_pins(canvas)
    assert pins and all(p["tarball"].startswith(cs.NPM_REGISTRY) for p in pins.values())


def test_server_serves_the_pinned_wasm(tmp_path, monkeypatch):
    data = tarball("package/browser/loro_wasm_bg.wasm", WASM)
    dist = tmp_path / "dist"
    dist.mkdir()
    (dist / "index.html").write_text("<head></head>")
    (dist / "wasm.json").write_text(json.dumps([pin_for(data)]))
    real = cs.fetch_pinned
    monkeypatch.setattr(cs, "fetch_pinned", lambda pin, cache: real(pin, cache, Opener(data)))
    srv = cs.CanvasServer(dist, cs.Store(tmp_path), port=0).start()
    try:
        with urllib.request.urlopen(f"{srv.origin}/assets/loro_wasm_bg-x.wasm") as r:
            assert r.headers["content-type"] == "application/wasm"
            assert r.read() == WASM
    finally:
        srv.stop()

"""``hermes room join <link>``: the §5 protocol without a browser tab.

A :class:`Transport` stands where the tab's WebSocket would: it delivers page→agent frames and takes
agent→page messages. ``stdio`` (one JSON message per line) is complete. ``room`` joins a hosted Spatial
Desk room (``https://<host>/?mode=desk&board=<id>#t=<token>``) over its HTTP room API with a scoped bot
token: desk transcripts arrive as frames, and proposals/artifacts go back as ghosts (CONTRACT §2: the
server keeps the 3-ghost cap and the done gate). ``p2p``, which would join the P2P room itself, is a
stub: it needs lane L2's transport in Python (see :data:`P2P_MISSING`).
"""
from __future__ import annotations

import abc
import base64
import binascii
import hashlib
import hmac
import json
import re
import secrets
import sys
import time
import urllib.error
import urllib.request
from dataclasses import dataclass, field
from typing import Callable, Iterable, Iterator, Optional, TextIO, Union
from urllib.parse import parse_qs, quote, urlsplit

from . import protocol
from .consent import Approver
from .rooms import LinkClosed, RoomHub, Tab
from .server import normalize_origin

P2P_MISSING = (
    "The p2p transport is not implemented. It needs lane L2 in Python: (1) Trystero-compatible Nostr signalling "
    "(appId hermes-room, password HKDF(secret, 'hermes-room/pw')) and WebRTC data channels with the TURN "
    "worker's ICE servers; (2) a Loro document mapping 'doc'/'presence' actions to context and peer_content, "
    "and applying propose/artifact/echo/status/run_request; (3) an Ed25519 peer identity and signed agent "
    "sub-identity; (4) 64 KiB chunked blob transfer; (5) a source of the owner's own transcript."
)


class TransportUnavailable(RuntimeError):
    pass


def hkdf(secret: bytes, info: str, length: int = 32, salt: bytes = b"") -> bytes:
    """RFC 5869 HKDF-SHA256."""
    prk = hmac.new(salt or bytes(32), secret, hashlib.sha256).digest()
    block, out = b"", b""
    for counter in range(1, (length + 31) // 32 + 1):
        block = hmac.new(prk, block + info.encode() + bytes([counter]), hashlib.sha256).digest()
        out += block
    return out[:length]


def _b64url(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()


@dataclass(frozen=True)
class RoomLink:
    origin: str
    secret: bytes = field(repr=False)  # never logged, never sent anywhere

    @property
    def room_id(self) -> str:
        return _b64url(hkdf(self.secret, "hermes-room/id"))[:22]

    @property
    def password(self) -> bytes:
        return hkdf(self.secret, "hermes-room/pw")


def parse_link(text: str, origins: Iterable[str]) -> RoomLink:
    """``https://<room-origin>/r#<secret>``. Errors never repeat the link: it contains the secret."""
    base, marker, fragment = (text or "").strip().partition("#")
    if not marker or not base.endswith("/r"):
        raise ValueError("An invite link looks like https://<room-origin>/r#<secret>.")
    try:
        origin = normalize_origin(base[:-2])
    except ValueError:
        raise ValueError("The invite link's origin is not an https (or loopback http) origin.") from None
    if origin not in {normalize_origin(o) for o in origins}:
        raise ValueError(f"{origin} is not in room_origins; add it if you trust that Room.")
    try:
        secret = base64.b64decode(fragment + "=", altchars=b"-_", validate=True) if len(fragment) == 43 else b""
    except (binascii.Error, ValueError):
        secret = b""
    if len(secret) != 32:
        raise ValueError("The invite secret must be 32 bytes, base64url.")
    return RoomLink(origin, secret)


BOARD_RE = re.compile(r"^[A-Za-z0-9_-]{1,64}$")
TOKEN_RE = re.compile(r"^[A-Za-z0-9_.~-]{0,512}$")
PRIVATE_BOARDS = frozenset({"hq"})
TEXT_MAX = 20000  # protocol.py: transcript text maxLength


@dataclass(frozen=True)
class HostedLink:
    """A hosted Spatial Desk room. ``token`` (a session or ``rpb_`` bot token) is never logged."""
    origin: str
    board: str
    token: str = field(default="", repr=False)

    @property
    def room_id(self) -> str:
        return _b64url(hashlib.sha256(f"{self.origin}|{self.board}".encode()).digest())[:22]


def is_hosted_link(text: str) -> bool:
    try:
        return "board" in parse_qs(urlsplit((text or "").strip()).query)
    except ValueError:
        return False


def parse_hosted_link(text: str, origins: Iterable[str]) -> HostedLink:
    """``https://<host>/?mode=desk&board=<id>[#t=<token>]``. Errors never repeat the link or the token."""
    try:
        parts = urlsplit((text or "").strip())
        origin = normalize_origin(f"{parts.scheme}://{parts.netloc}")
    except ValueError:
        raise ValueError("The desk link's origin is not an https (or loopback http) origin.") from None
    if origin not in {normalize_origin(o) for o in origins}:
        raise ValueError(f"{origin} is not in room_origins; add it if you trust that Room.")
    boards = parse_qs(parts.query).get("board", [])
    board = boards[0] if len(boards) == 1 else ""
    if not BOARD_RE.match(board):
        raise ValueError("The desk link's board must be 1-64 letters, digits, - or _.")
    if board.lower() in PRIVATE_BOARDS:
        raise ValueError("That board is private and cannot be joined.")
    tokens = parse_qs(parts.fragment, keep_blank_values=True).get("t", [""]) if parts.fragment else [""]
    token = tokens[0] if len(tokens) == 1 else None
    if token is None or not TOKEN_RE.match(token):
        raise ValueError("The desk link's #t= token is malformed.")
    return HostedLink(origin, board, token)


AnyLink = Union[RoomLink, HostedLink]


class Transport(abc.ABC):
    """A link (see ``rooms.Link``) that is also the source of page→agent frames."""

    @abc.abstractmethod
    def open(self, link: AnyLink) -> None: ...

    @abc.abstractmethod
    def frames(self) -> Iterator[str]: ...

    @abc.abstractmethod
    def send(self, message: dict) -> None: ...

    @abc.abstractmethod
    def close(self, code: int, reason: str) -> None: ...


class StdioTransport(Transport):
    def __init__(self, source: Optional[TextIO] = None, sink: Optional[TextIO] = None):
        self.source, self.sink = source or sys.stdin, sink or sys.stdout
        self.closed: Optional[tuple[int, str]] = None

    def open(self, link: AnyLink) -> None:
        self.closed = None

    def frames(self) -> Iterator[str]:
        while self.closed is None:
            line = self.source.readline(protocol.MAX_INBOUND_BYTES + 2)
            if not line:
                return
            if line.strip():
                yield line.rstrip("\r\n")

    def send(self, message: dict) -> None:
        if self.closed:
            raise LinkClosed("transport closed")
        try:
            print(protocol.encode(message), file=self.sink, flush=True)
        except (OSError, ValueError):
            raise LinkClosed("output closed") from None

    def close(self, code: int, reason: str) -> None:
        self.closed = (code, reason)


class P2PTransport(Transport):
    def open(self, link: AnyLink) -> None:
        raise TransportUnavailable(P2P_MISSING)

    def frames(self) -> Iterator[str]:
        raise TransportUnavailable(P2P_MISSING)

    def send(self, message: dict) -> None:
        raise TransportUnavailable(P2P_MISSING)

    def close(self, code: int, reason: str) -> None:
        pass


class HttpRoomTransport(Transport):
    """A hosted desk room over ``/api/room/<board>/{bots,state,ingest}``.

    A session token from the link is used once, to mint a scoped ``rpb_`` bot token; every later call
    carries only the bot token, which the server confines to ``state`` and ``ingest``. Final desk
    transcripts become ``transcript`` frames from ``meet:<speaker>`` (never the owner, always untrusted);
    ``propose``/``artifact`` become ghost ingests; everything else is local. Failures log the HTTP status
    only, never a URL, header or body.
    """
    SEEN_MAX = 2048

    def __init__(self, opener: Optional[Callable] = None, interval: float = 2.0, log: Optional[TextIO] = None,
                 bot: str = "hermes", sleep: Callable[[float], None] = time.sleep, version: int = 2):
        self.version = version  # the frame version join() was asked to speak (command.py joins as v2)
        self.opener = opener or urllib.request.urlopen
        self.interval, self.log, self.bot, self.sleep = interval, log or sys.stderr, bot, sleep
        self.link: Optional[HostedLink] = None
        self._token = ""
        self._seen: dict[str, None] = {}
        self.closed: Optional[tuple[int, str]] = None

    def __repr__(self) -> str:
        return f"HttpRoomTransport(board={self.link.board if self.link else None!r})"

    def _call(self, method: str, path: str, body: Optional[dict] = None, token: str = "") -> tuple[int, dict]:
        assert self.link is not None
        headers = {"accept": "application/json"}
        if method != "GET":
            headers.update({"x-ripple": "1", "content-type": "application/json"})
        if token:
            headers["authorization"] = f"Bearer {token}"
        url = f"{self.link.origin}/api/room/{quote(self.link.board, safe='')}/{path}"
        data = json.dumps(body).encode() if body is not None else None
        request = urllib.request.Request(url, data=data, headers=headers, method=method)
        try:
            with self.opener(request, timeout=15) as response:
                status, raw = response.status, response.read(1 << 20)
        except urllib.error.HTTPError as exc:
            status, raw = exc.code, b""
            exc.close()
        except (urllib.error.URLError, OSError, ValueError):
            return 0, {}
        try:
            parsed = json.loads(raw or b"{}")
        except ValueError:
            parsed = {}
        return status, parsed if isinstance(parsed, dict) else {}

    def open(self, link: AnyLink) -> None:
        if not isinstance(link, HostedLink):
            raise TransportUnavailable("the room transport needs a desk link (https://<host>/?mode=desk&board=<id>)")
        self.link, self.closed, self._seen = link, None, {}
        self._token = link.token
        if not self._token.startswith("rpb_"):
            status, minted = self._call("POST", "bots", {"name": self.bot}, link.token)
            token = minted.get("token") if status == 200 else None
            if not isinstance(token, str) or not token.startswith("rpb_"):
                raise TransportUnavailable(f"cannot mint a scoped bot token (HTTP {status or 'unreachable'})")
            self._token = token
        status, state = self._call("GET", "state", token=self._token)
        if status != 200:
            raise TransportUnavailable(f"cannot read the room (HTTP {status or 'unreachable'})")
        self._take(state)  # what was said before we joined is not replayed

    def _take(self, state: dict) -> list[dict]:
        fresh = []
        for line in state.get("transcripts") or []:
            if not isinstance(line, dict) or not isinstance(line.get("id"), str) or line["id"] in self._seen:
                continue
            if line.get("final") is not True:
                continue
            self._seen[line["id"]] = None
            fresh.append(line)
        while len(self._seen) > self.SEEN_MAX:
            self._seen.pop(next(iter(self._seen)))
        return fresh

    @staticmethod
    def _speaker(name) -> str:
        cleaned = re.sub(r"[^A-Za-z0-9_.:-]+", "-", str(name or "")).strip("-")[:120]
        return f"meet:{cleaned or 'anon'}"

    def frames(self) -> Iterator[str]:
        while self.closed is None:
            self.sleep(self.interval)
            if self.closed is not None:
                return
            status, state = self._call("GET", "state", token=self._token)
            if status in (401, 403, 404):
                print(f"hermes room: the room refused this bot (HTTP {status})", file=self.log)
                return
            if status != 200:
                continue
            for line in self._take(state):
                text = str(line.get("text") or "")[:TEXT_MAX]
                if not text.strip():
                    continue
                ts = line.get("ts") if isinstance(line.get("ts"), (int, float)) else int(time.time() * 1000)
                yield json.dumps({"v": self.version, "type": "transcript", "speakerPeerId": self._speaker(line.get("speaker")),
                                  "isOwner": False, "text": text, "final": True, "ts": ts})

    @staticmethod
    def _ghost(card: dict, bot: str) -> dict:
        data = card.get("data") if isinstance(card.get("data"), dict) else {}
        kind_of = str(card.get("type") or "note")
        title = next((str(data[k]) for k in ("title", "text", "name", "label") if data.get(k)), kind_of)
        body = next((str(data[k]) for k in ("text", "body", "code", "markdown") if data.get(k)), "")
        url = data.get("url") if isinstance(data.get("url"), str) and data["url"].startswith(("https://", "http://")) \
            else None
        kind = "link" if (kind_of == "link" or url) else "code" if kind_of == "code" else "note"
        ghost = {"type": "ghost", "title": title.strip()[:200] or kind_of, "kind": kind, "bot": bot}
        if isinstance(card.get("id"), str):
            ghost["id"] = card["id"]
        if body and body != title:
            ghost["body"] = body[:8000]
        if url:
            ghost["url"] = url[:2000]
        return ghost

    def _artifact(self, card: dict, blobs: dict) -> dict:
        data = card.get("data") if isinstance(card.get("data"), dict) else {}
        bundle = data.get("bundle") if isinstance(data.get("bundle"), dict) else {}
        html = ""
        encoded = (blobs or {}).get(bundle.get("sha256")) if bundle.get("sha256") else None
        if isinstance(encoded, str):
            try:
                html = base64.b64decode(encoded, validate=True).decode("utf-8", "replace")
            except (binascii.Error, ValueError):
                html = ""
        if not html.strip():
            return self._ghost(card, self.bot)
        out = {"type": "artifact", "title": str(data.get("title") or "Artifact").strip()[:200] or "Artifact",
               "html": html, "bot": self.bot}
        if isinstance(card.get("id"), str):
            out["id"] = card["id"]
        checks = card.get("checks")
        if isinstance(checks, dict) and isinstance(checks.get("passed"), int) and isinstance(checks.get("total"), int):
            out["checks"] = {"passed": checks["passed"], "total": checks["total"]}  # the server derives done
        return out

    def send(self, message: dict) -> None:
        if self.closed is not None or self.link is None:
            raise LinkClosed("transport closed")
        kind, card = message.get("type"), message.get("card")
        if kind == "propose" and isinstance(card, dict):
            body = self._ghost(card, self.bot)
        elif kind == "artifact" and isinstance(card, dict):
            body = self._artifact(card, message.get("blobs") or {})
        else:
            return  # consent, echo, status, run_request and patches have no desk counterpart
        status, _ = self._call("POST", "ingest", body, self._token)
        if status != 200:
            print(f"hermes room: ingest refused (HTTP {status or 'unreachable'})", file=self.log)

    def close(self, code: int, reason: str) -> None:
        self.closed = (code, reason)


TRANSPORTS = {"p2p": P2PTransport, "room": HttpRoomTransport, "stdio": StdioTransport}


def join(link_text: str, *, origins: Iterable[str], approver: Approver, transport: Transport,
         peer_id: str = "", hub: Optional[RoomHub] = None, log: Optional[TextIO] = None, version: int = 0) -> int:
    """Exit status: 0 ended cleanly, 1 not approved, 2 cannot join, 3 protocol violation.
    ``version`` >= 1 joins as CONTRACT v1 ``role: "headless"`` (one session with the owner's pages).
    ``link_text`` is a P2P invite (``/r#<secret>``) or a hosted desk link (``?board=<id>``); both must be
    from an origin in ``origins``."""
    log = log or sys.stderr
    hub = hub or RoomHub()
    try:
        link: AnyLink = parse_hosted_link(link_text, origins) if is_hosted_link(link_text) \
            else parse_link(link_text, origins)
        hello = {"v": version, "type": "hello", "roomId": link.room_id,
                 "peerId": peer_id or _b64url(secrets.token_bytes(12)), "origin": link.origin, "shell": "own"}
        if version >= 1:
            hello["role"] = "headless"
        hello = protocol.validate(hello, "page", version)
        transport.open(link)
    except (ValueError, TransportUnavailable) as exc:
        print(f"hermes room: {exc}", file=log)
        return 2
    tab = Tab(transport, hello, require_token=False)  # in-process: there is no other tab to tell apart
    try:
        hub.hello(tab)
        results = hub.process_pending(approver)
        if not tab.token or not all(r["granted"] for r in results):
            print("hermes room: not approved", file=log)
            return 1
        print(f"hermes room: joined {link.room_id}", file=log)
        for raw in transport.frames():
            hub.receive(tab, protocol.decode(raw, tab.version))
    except protocol.ProtocolError as exc:
        transport.close(exc.code, str(exc))
        print(f"hermes room: protocol violation ({exc.code}): {exc}", file=log)
        return 3
    except KeyboardInterrupt:
        pass
    finally:
        room = hub.rooms.get(tab.key)
        if room is not None:
            print(f"hermes room: left; received {room.seq} utterances, {len(room.peer_cards)} peer cards, "
                  f"context {'yes' if room.context else 'no'}", file=log)
        hub.drop(tab)
    return 0

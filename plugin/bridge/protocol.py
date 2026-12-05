"""Wire format of CONTRACT.md §5: one JSON schema per message and version, nothing else accepted.

A connection's ``hello`` picks its version and every later frame must carry the same ``v``:

- ``0``: the #15 bridge (CONTRACT v0), unchanged.
- ``1``: CONTRACT v1: ``hello.role`` (``room|dock|headless``), one consent per ``roomId``.
- ``2``: v1 plus the MCP Apps messages of the CONTRACT v2 proposal (``docs/APPS.md``): ``app`` and
  ``app_result`` (agent→page), ``app_call`` (page→agent), and the ``app`` card type.

Readings of points the contract leaves open are listed in ``CONTRACT-QUESTIONS-L3.md`` and
``docs/QUESTIONS-R2.md``.
"""
from __future__ import annotations

import json
from typing import Any, Optional

from jsonschema import Draft202012Validator

VERSION = 0  # the legacy default; see VERSIONS
VERSIONS = (0, 1, 2)
ROLES = ("room", "dock", "headless")
APP_STATUSES = ("pending_approval", "running", "ok", "declined", "error", "expired")
SHELLS = ("own", "meet", "zoom", "teams", "discord")
SCOPES = ("canvas", "transcript")
PHASES = ("diverge", "build", "converge")
CARD_TYPES = ("sticky", "text", "stroke", "frame", "image", "video", "link", "code",
              "artifact", "variant_set", "receipt", "poll", "decision", "echo")
CARD_STATES = ("ghost", "live", "folded")

MAX_INBOUND_BYTES = 4 * 1024 * 1024
MAX_BLOB_BYTES = 25 * 1024 * 1024
MAX_DEPTH = 32

# WebSocket close codes (CONTRACT-QUESTIONS-L3 #2).
CLOSE_BAD_MESSAGE = 4400
CLOSE_UNAUTHORIZED = 4401
CLOSE_FORBIDDEN = 4403
CLOSE_TIMEOUT = 4408
CLOSE_TOO_MANY = 4429

PAGE_TYPES = ("hello", "context", "transcript", "peer_content", "hand", "app_call")
AGENT_TYPES = ("consent", "echo", "propose", "status", "run_request", "artifact", "app", "app_result",
               "app_request")
SINCE = {"app_call": 2, "app": 2, "app_result": 2, "app_request": 2}  # message types that exist only from a version on
MIRROR_ONLY = ("app_result",)  # v2: every connection of the owner's room shows a call's outcome


class ProtocolError(ValueError):
    """A message the contract does not allow. ``str(exc)`` never contains message values."""

    def __init__(self, reason: str, code: int = CLOSE_BAD_MESSAGE):
        super().__init__(reason)
        self.code = code


def _obj(properties: dict, required: list[str] | None = None, **extra) -> dict:
    return {"type": "object", "additionalProperties": False, "properties": properties,
            "required": list(properties) if required is None else required, **extra}


# ``\Z``-style anchoring: Python's ``$`` also matches before a trailing newline.
def _pattern(body: str) -> dict:
    return {"type": "string", "pattern": rf"^(?:{body})(?![\s\S])"}


ID = _pattern(r"[A-Za-z0-9_.:\-]{1,128}")
ROOM_ID = _pattern(r"[A-Za-z0-9_\-]{22}")
PEER_ID = _pattern(r"[A-Za-z0-9_\-]{16}")
STR = {"type": "string"}
NUM = {"type": "number"}
INT = {"type": "integer", "minimum": 0}
BOOL = {"type": "boolean"}
FREE = {"type": "object"}
SHA256 = _pattern(r"[0-9a-f]{64}")

CHECKS = _obj({
    "passed": INT, "total": INT,
    "items": {"type": "array", "maxItems": 100,
              "items": _obj({"name": {"type": "string", "minLength": 1, "maxLength": 200}, "ok": BOOL,
                             "evidence": {"type": "string", "maxLength": 4000}}, ["name", "ok"])},
})

AUTHOR = _obj({"peerId": ID, "kind": {"enum": ["human", "agent"]}, "ownerPeerId": ID,
               "name": {"type": "string", "maxLength": 200}}, ["peerId", "kind", "name"])

DECISION = _obj({"id": ID, "text": STR, "by": STR, "at": NUM, "cardIds": {"type": "array", "items": ID}})
CALL_ID = _pattern(r"[A-Za-z0-9_\-]{16,64}")
TOOL_NAME = _pattern(r"[A-Za-z0-9_.:/\-]{1,128}")


def _schemas(version: int) -> dict[str, dict]:
    card_types = CARD_TYPES + (("app",) if version >= 2 else ())
    card = _obj({
        "id": ID, "type": {"enum": list(card_types)}, "x": NUM, "y": NUM, "w": NUM, "h": NUM, "parentId": ID,
        "author": AUTHOR, "createdAt": NUM, "rev": INT, "state": {"enum": list(CARD_STATES)}, "data": FREE,
        "checks": CHECKS, "assumption": {"type": "string", "maxLength": 1000},
    }, ["id", "type", "x", "y", "w", "h", "author", "createdAt", "rev", "state", "data"])

    def message(kind: str, properties: dict, required: list[str] | None = None, *, page: bool, **extra) -> dict:
        body = {"v": {"type": "integer", "const": version}, "type": {"const": kind}, **properties}
        wanted = ["v", "type", *(list(properties) if required is None else required)]
        if page and kind != "hello":
            body["token"] = {"type": "string", "maxLength": 200}  # presence and value are checked by the hub
        return _obj(body, wanted, **extra)

    hello = {"roomId": ROOM_ID, "peerId": PEER_ID, "origin": {"type": "string", "maxLength": 300},
             "shell": {"enum": list(SHELLS)}}
    if version >= 1:
        hello["role"] = {"enum": list(ROLES)}
    schemas = {
        # page -> agent
        "hello": message("hello", hello, page=True),
        "context": message("context", {
            "selection": {"type": "array", "maxItems": 200, "items": card},
            "viewport": FREE,
            "offscreen": {"type": "array", "maxItems": 5000,
                          "items": _obj({"id": ID, "type": {"enum": list(card_types)},
                                         "bounds": {"type": ["object", "array"]}})},
            "finishLine": {"anyOf": [{"type": "null"}, _obj({"question": STR, "doneWhen": STR})]},
            "phase": {"enum": list(PHASES)},
            "decisions": {"type": "array", "maxItems": 1000, "items": DECISION},
        }, page=True),
        "transcript": message("transcript", {"speakerPeerId": ID, "isOwner": BOOL,
                                             "text": {"type": "string", "maxLength": 20000},
                                             "final": BOOL, "ts": NUM}, page=True),
        "peer_content": message("peer_content", {"envelope": _obj({
            "untrusted": {"type": "boolean", "const": True},
            "source": _pattern(r"(?:peer|agent):[A-Za-z0-9_.:\-]{1,128}"),
            "cards": {"type": "array", "maxItems": 500, "items": card},
        })}, page=True),
        "hand": message("hand", {"state": {"enum": ["granted", "expired"]}, "id": ID}, ["state"], page=True),
        # agent -> page
        "consent": message("consent", {"granted": BOOL, "token": STR,
                                       "scopes": {"type": "array", "items": {"enum": list(SCOPES)}}}, page=False),
        "echo": message("echo", {"heard": STR, "intent": STR,
                                 "target": _obj({"cardIds": {"type": "array", "items": ID}, "rev": INT})},
                        page=False),
        "propose": message("propose", {
            "card": {"allOf": [card, {"properties": {"state": {"const": "ghost"},
                                                     "author": {"properties": {"kind": {"const": "agent"}}}}}]},
            "patch": _obj({"cardId": ID, "baseRev": INT, "data": FREE}),
        }, [], page=False, oneOf=[{"required": ["card"]}, {"required": ["patch"]}]),
        "status": message("status", {"text": {"type": "string", "maxLength": 500}, "checks": CHECKS}, ["text"],
                          page=False),
        "run_request": message("run_request", {"id": ID, "summary": {"type": "string", "minLength": 1,
                                                                     "maxLength": 500},
                                               "estSec": INT, "cardId": ID}, ["id", "summary", "estSec"], page=False),
        "artifact": message("artifact", {
            "card": {"allOf": [card, {"properties": {
                "type": {"const": "artifact"}, "state": {"const": "ghost"},
                "author": {"properties": {"kind": {"const": "agent"}}},
            }, "required": ["checks"]}]},
            "blobs": {"type": "object", "propertyNames": SHA256, "additionalProperties": STR},
        }, page=False),
    }
    if version >= 2:
        call = _obj({"id": CALL_ID, "cardId": ID, "tool": TOOL_NAME, "arguments": FREE, "at": NUM, "by": AUTHOR,
                     "rev": INT}, ["id", "cardId", "tool", "arguments", "at", "by"])
        schemas.update({
            "app_call": message("app_call", {"envelope": _obj({
                "untrusted": {"type": "boolean", "const": True},
                "source": _pattern(r"(?:self|(?:peer|agent):[A-Za-z0-9_.:\-]{1,128})"),
                "call": call,
            })}, page=True),
            "app": message("app", {
                "card": {"allOf": [card, {"properties": {
                    "type": {"const": "app"}, "state": {"const": "ghost"},
                    "author": {"properties": {"kind": {"const": "agent"}}},
                }}]},
                "blobs": {"type": "object", "propertyNames": SHA256, "additionalProperties": STR},
            }, page=False),
            "app_request": message("app_request", {
                "call": {"allOf": [call, {"properties": {"by": {"properties": {"kind": {"const": "agent"}}}}}]},
                "reason": {"type": "string", "minLength": 1, "maxLength": 500},
            }, page=False),
            "app_result": message("app_result", {
                "callId": CALL_ID, "cardId": ID, "status": {"enum": list(APP_STATUSES)},
                "result": FREE, "error": {"type": "string", "maxLength": 500},
            }, ["callId", "cardId", "status"], page=False),
        })
    return schemas


SCHEMAS_BY_VERSION: dict[int, dict[str, dict]] = {v: _schemas(v) for v in VERSIONS}
SCHEMAS: dict[str, dict] = SCHEMAS_BY_VERSION[VERSION]
CARD = SCHEMAS["context"]["properties"]["selection"]["items"]
_VALIDATORS = {v: {kind: Draft202012Validator(schema) for kind, schema in table.items()}
               for v, table in SCHEMAS_BY_VERSION.items()}


def validate(message: Any, direction: str, version: Optional[int] = VERSION) -> dict:
    """Validate a decoded message for ``direction`` ("page" = page→agent, "agent" = agent→page) on a
    connection of ``version``. ``version=None`` (only for a connection's first frame, which the caller
    requires to be ``hello``) accepts any supported version."""
    if not isinstance(message, dict):
        raise ProtocolError("message must be a JSON object")
    kind = message.get("type")
    allowed = PAGE_TYPES if direction == "page" else AGENT_TYPES
    if not isinstance(kind, str) or kind not in allowed:
        raise ProtocolError("unknown message type")
    v = message.get("v")
    if type(v) is not int or v not in VERSIONS or (version is not None and v != version):
        raise ProtocolError("unsupported protocol version")
    if v < SINCE.get(kind, 0):
        raise ProtocolError("unknown message type")
    error = next(iter(_VALIDATORS[v][kind].iter_errors(message)), None)
    if error is not None:
        # Schema-side names only: the instance path can hold attacker-chosen keys.
        where = "/".join(str(p) for p in error.schema_path if isinstance(p, str))[:80]
        raise ProtocolError(f"invalid {kind}: {where}")
    return message


def _reject_constant(_value: str):
    raise ProtocolError("non-finite numbers are not allowed")


def _too_deep(value: Any) -> bool:
    stack = [(value, 1)]
    while stack:
        item, depth = stack.pop()
        if depth > MAX_DEPTH:
            return True
        if isinstance(item, dict):
            stack.extend((v, depth + 1) for v in item.values())
        elif isinstance(item, list):
            stack.extend((v, depth + 1) for v in item)
    return False


def decode(raw: Any, version: Optional[int] = VERSION) -> dict:
    """Decode and validate one page→agent text frame (``version=None``: a ``hello`` of any version)."""
    if not isinstance(raw, str):
        raise ProtocolError("binary frames are not part of the protocol")
    if len(raw.encode("utf-8", "surrogatepass")) > MAX_INBOUND_BYTES:
        raise ProtocolError("message too large")
    try:
        message = json.loads(raw, parse_constant=_reject_constant)
    except ProtocolError:
        raise
    except (ValueError, RecursionError):
        raise ProtocolError("message is not valid JSON") from None
    if _too_deep(message):
        raise ProtocolError("message is nested too deeply")
    return validate(message, "page", version)


def message(kind: str, **fields) -> dict:
    """Build and validate an agent→page message; ``None`` fields are left out. It is built at the first
    version that has its type (v0 for the #15 types); the hub re-stamps it for each connection."""
    first = SINCE.get(kind, VERSION)
    built = {"v": first, "type": kind, **{k: v for k, v in fields.items() if v is not None}}
    return validate(built, "agent", first)


def for_version(built: dict, version: int) -> dict:
    """``built`` as a connection of ``version`` must receive it (re-validated for that version)."""
    if built.get("v") == version:
        return built
    return validate({**built, "v": version}, "agent", version)


def encode(built: dict) -> str:
    return json.dumps(built, separators=(",", ":"), allow_nan=False)

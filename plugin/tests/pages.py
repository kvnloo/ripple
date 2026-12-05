"""A page that speaks protocol v1/v2 (CONTRACT v1 roles; v2 proposal app messages)."""
import json
import secrets
import time

from fakes import FakePage, PEER, ROOM


class V2Page(FakePage):
    def __init__(self, server, version=2, **kwargs):
        super().__init__(server, **kwargs)
        self.version = version

    def send(self, message, token=True):
        body = {"v": self.version, **message}
        if token and self.token and "token" not in body and body["type"] != "hello":
            body["token"] = self.token
        self.raw(json.dumps(body))

    def hello(self, room=ROOM, peer=PEER, origin=None, shell="own", role="room"):
        self.send({"type": "hello", "roomId": room, "peerId": peer, "origin": origin or self.origin, "shell": shell,
                   "role": role})

    def recv(self, timeout=5):
        from hermes_room import protocol
        message = json.loads(self.ws.recv(timeout=timeout))
        protocol.validate(message, "agent", self.version)
        if message["type"] == "consent":
            self.token = message["token"]
        return message

    def recv_type(self, kind, timeout=10, keep=None):
        """Next message of ``kind``, skipping (and collecting in ``keep``) others."""
        deadline = time.time() + timeout
        while True:
            message = self.recv(timeout=max(0.05, deadline - time.time()))
            if message["type"] == kind:
                return message
            if keep is not None:
                keep.append(message)

    def results_for(self, call_id, until=("ok", "declined", "error", "expired"), timeout=30):
        seen = []
        deadline = time.time() + timeout
        while True:
            message = self.recv_type("app_result", timeout=max(0.05, deadline - time.time()))
            if message["callId"] != call_id:
                continue
            seen.append(message)
            if message["status"] in until:
                return seen

    def call(self, card_id, tool, arguments=None, *, source="peer:QQQQQQQQQQQQQQQQ", by=None, at=None, call_id=None):
        call = {"id": call_id or secrets.token_urlsafe(18), "cardId": card_id, "tool": tool,
                "arguments": arguments or {}, "at": at if at is not None else int(time.time() * 1000),
                "by": by or {"peerId": "QQQQQQQQQQQQQQQQ", "kind": "human", "name": "Bo"}}
        self.send({"type": "app_call", "envelope": {"untrusted": True, "source": source, "call": call}})
        return call["id"]

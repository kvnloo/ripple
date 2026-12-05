import { test } from "node:test";
import assert from "node:assert/strict";
import { parseInbound } from "../../src/jsonrpc.ts";

test("well-formed requests, notifications and responses parse", () => {
  assert.equal(parseInbound({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "x" } })?.kind, "request");
  assert.equal(parseInbound({ jsonrpc: "2.0", method: "ui/notifications/initialized" })?.kind, "notification");
  assert.equal(parseInbound({ jsonrpc: "2.0", id: "a", result: {} })?.kind, "response");
});

test("anything else is dropped", () => {
  for (const bad of [null, "x", [], { id: 1, method: "m" }, { jsonrpc: "1.0", id: 1, method: "m" },
    { jsonrpc: "2.0", id: 1, method: "m", params: [1] }, { jsonrpc: "2.0", id: {}, method: "m" },
    { jsonrpc: "2.0", id: 1, method: "bad method" }, { jsonrpc: "2.0", id: 1.5, method: "m" },
    { jsonrpc: "2.0", id: "x".repeat(200), method: "m" }, { jsonrpc: "2.0", id: 1 }]) {
    assert.equal(parseInbound(bad), null, JSON.stringify(bad));
  }
});

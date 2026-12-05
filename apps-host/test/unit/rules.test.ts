import { test } from "node:test";
import assert from "node:assert/strict";
import { checkCall, checkCard, newCallId, ownerOf } from "../../src/rules.ts";
import type { AppCall, AppCard } from "../../src/types.ts";

const A = "KevinStudioAAAAA", B = "BoLaptopBBBBBBBB";
const card = (over: Partial<AppCard> = {}): AppCard => ({
  id: "agent_0123456789abcdef", type: "app", x: 0, y: 0, w: 420, h: 360, createdAt: 1, rev: 0, state: "ghost",
  author: { peerId: `agent:${A}`, kind: "agent", ownerPeerId: A, name: "Hermes" },
  data: { title: "counter", source: "mcp", app: { id: "mcp:counter" }, html: { sha256: "0".repeat(64), size: 1, mime: "text/html;profile=mcp-app" },
          csp: {}, tools: [{ name: "get_count", readOnly: true }], runsOn: { peerId: A, name: "Kevin", machine: "Kevin's Studio" }, calls: [] },
  ...over,
});
const call = (over: Partial<AppCall> = {}): AppCall => ({
  id: newCallId(), cardId: card().id, tool: "get_count", arguments: {}, at: Date.now(),
  by: { peerId: B, kind: "human", name: "Bo" }, status: "pending", ...over,
});

test("only the machine that runs the app puts its card on the canvas", () => {
  assert.equal(ownerOf(card()), A);
  assert.ok(checkCard(undefined, card(), A).ok);
  assert.deepEqual(checkCard(undefined, card(), B).ok, false);
});

test("anyone may place or move a card; only its owner changes its data; runsOn never changes", () => {
  const c = card();
  assert.ok(checkCard(c, { ...c, state: "live", x: 50 }, B).ok);
  assert.equal(checkCard(c, { ...c, data: { ...c.data, title: "pwned" } }, B).ok, false);
  assert.ok(checkCard(c, { ...c, data: { ...c.data, title: "renamed" } }, A).ok);
  assert.equal(checkCard(c, { ...c, data: { ...c.data, runsOn: { ...c.data.runsOn, peerId: B } } }, A).ok, false);
  assert.equal(checkCard({ ...c, state: "live" }, { ...c, state: "ghost" }, A).ok, false);
});

test("anyone requests a call as themselves, pending, with no result", () => {
  const c = card();
  assert.ok(checkCall(undefined, call(), B, c).ok);
  assert.equal(checkCall(undefined, call(), A, c).ok, false, "A cannot request in B's name");
  assert.equal(checkCall(undefined, call({ status: "ok" }), B, c).ok, false);
  assert.equal(checkCall(undefined, call({ result: { content: [] } }), B, c).ok, false);
  assert.equal(checkCall(undefined, call(), B, undefined).ok, false, "unknown card");
  assert.equal(checkCall(undefined, call({ arguments: { x: "y".repeat(70_000) } }), B, c).ok, false);
  assert.equal(checkCall(undefined, call({ id: "short" }), B, c).ok, false);
});

test("only the app's owner answers, forward only, and the request is immutable", () => {
  const c = card(), p = call();
  assert.ok(checkCall(p, { ...p, status: "running" }, A, c).ok);
  assert.equal(checkCall(p, { ...p, status: "ok", result: {} }, B, c).ok, false, "B cannot answer its own call");
  assert.equal(checkCall(p, { ...p, status: "ok", tool: "increment" }, A, c).ok, false);
  assert.equal(checkCall(p, { ...p, arguments: { by: 9 } }, A, c).ok, false);
  const done = { ...p, status: "declined" as const };
  assert.equal(checkCall(done, { ...done, status: "ok" }, A, c).ok, false, "finished calls stay finished");
  const running = { ...p, status: "running" as const };
  assert.equal(checkCall(running, { ...running, status: "pending" }, A, c).ok, false, "no going back");
});

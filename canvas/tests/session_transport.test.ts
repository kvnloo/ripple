/**
 * The canvas over sync's RoomSession (the default transport), through the one
 * RoomTransport interface: doc sync, presence incl. own records, and agent writes
 * that the host checks with the same §2 rules the page runs.
 */
import { afterEach, describe, expect, it } from "vitest";
import { createAgentIdentity, createRoom, joinRoom, memoryHub, memoryStore, type RoomSession } from "@kvnloo/ripple-sync";
import type { Author, Presence } from "@kvnloo/ripple-sync/model";
import type { RoomTransport } from "@kvnloo/ripple-sync/transport";
import { AgentRejected, agentWrite } from "../src/model/agentWrite";
import { Room } from "../src/model/room";

const open: RoomSession[] = [];
afterEach(async () => { await Promise.all(open.splice(0).map((s) => s.leave().catch(() => {}))); });
const until = async (fn: () => boolean, ms = 3000) => {
  const t0 = Date.now();
  while (!fn()) {
    if (Date.now() - t0 > ms) throw new Error("timeout");
    await new Promise((r) => setTimeout(r, 10));
  }
};

async function pair() {
  const hub = memoryHub();
  const opts = () => ({ store: memoryStore(), net: async () => hub.join(), persistDebounceMs: 5, syncIntervalMs: 50 });
  const host = await createRoom(undefined, { ...opts(), name: "Host" });
  const guest = await joinRoom(host.link("https://ripple.example"), { ...opts(), name: "Guest" });
  open.push(host, guest);
  await until(() => !guest.readOnly);
  const t: RoomTransport = guest; // RoomSession *is* the canvas's RoomTransport
  return { host, guest, t };
}

describe("RoomSession as the canvas RoomTransport", () => {
  it("syncs Room edits both ways with the same doc instance", async () => {
    const { host, guest } = await pair();
    const H = new Room(host.getDoc()), G = new Room(guest.getDoc());
    expect(guest.getDoc()).toBe(guest.doc);
    const hm: Author = { peerId: host.peerId, kind: "human", name: "Host" };
    const gm: Author = { peerId: guest.peerId, kind: "human", name: "Guest" };
    const c = H.create(hm, { type: "sticky", data: { text: "from host" } });
    await until(() => G.card(c.id)?.data.text === "from host");
    G.update(gm, c.id, { data: { text: "edited by guest" } });
    await until(() => H.card(c.id)?.data.text === "edited by guest");
    G.setFinishLine(gm, { question: "q?", doneWhen: "d" });
    await until(() => H.meta().finishLine?.question === "q?");
  });

  it("onPresence includes this tab's own human and agent records", async () => {
    const { guest, host } = await pair();
    const aid = await createAgentIdentity(guest.identity);
    guest.agent(aid);
    let mine: Presence[] = [], theirs: Presence[] = [];
    guest.onPresence((p) => (mine = p));
    host.onPresence((p) => (theirs = p));
    guest.setPresence({ peerId: guest.peerId, kind: "human", name: "Guest", color: "#000", selection: ["x"], headsDown: false });
    guest.setPresence({ peerId: aid.peerId, kind: "agent", name: "Guest's Hermes", color: "#7a5af8", selection: [], headsDown: false, status: { text: "testing", checks: { passed: 2, total: 3 } } });
    expect(mine.map((p) => p.peerId)).toEqual(expect.arrayContaining([guest.peerId, aid.peerId]));
    await until(() => theirs.some((p) => p.peerId === aid.peerId && p.status?.checks?.passed === 2));
    expect(theirs.find((p) => p.peerId === aid.peerId)).toMatchObject({ kind: "agent", ownerPeerId: guest.peerId });
    // a record for someone else's agent is not ours to publish
    guest.setPresence({ peerId: "notMyAgent123456", kind: "agent", name: "x", color: "#000", selection: [], headsDown: false });
    expect(mine.some((p) => p.peerId === "notMyAgent123456")).toBe(false);
  });

  it("agent writes go through the host: accepted ghosts land everywhere, rule breaks are rejected by the host", async () => {
    const { host, guest, t } = await pair();
    const aid = await createAgentIdentity(guest.identity);
    guest.agent(aid);
    const agent: Author = { peerId: aid.peerId, kind: "agent", ownerPeerId: guest.peerId, name: "Hermes" };
    const H = new Room(host.getDoc()), G = new Room(guest.getDoc());
    const hm: Author = { peerId: host.peerId, kind: "human", name: "Host" };
    const human = H.create(hm, { type: "sticky", data: { text: "human" } });
    await until(() => !!G.card(human.id));

    const ghost = await agentWrite(G, t, agent, (r) => r.create(agent, { type: "sticky", data: { text: "idea" } }));
    expect(ghost.state).toBe("ghost");
    await until(() => H.card(ghost.id)?.state === "ghost");
    // the page's own rules stop an obvious violation before it is sent
    await expect(agentWrite(G, t, agent, (r) => r.update(agent, human.id, { data: { text: "pwned" } }))).rejects.toThrow(/agent_edit_foreign/);
    // a raw update that skips the page rules is still rejected by the host's copy of the same rules
    const raw = await t.agentCommit!(agent, (d) => { (d.getMap("cards").get(human.id) as { set(k: string, v: unknown): void }).set("x", 999); });
    expect(raw).toMatchObject({ ok: false, reason: expect.stringMatching(/never move/) });
    expect(H.card(human.id)!.x).toBe(human.x);
    // patch proposals count as ghosts: 3 total, the 4th is refused by the host
    await agentWrite(G, t, agent, (r) => r.proposePatch(agent, { cardId: human.id, baseRev: human.rev, data: { text: "better" } }));
    await agentWrite(G, t, agent, (r) => r.create(agent, { type: "sticky", data: { text: "idea 3" } }));
    const fourth = t.agentCommit!(agent, (d) => {
      const r = new Room(d);
      // bypass the page's limit check: write the 4th ghost as raw JSON
      d.getMap("cards").set("raw4", { id: "raw4", type: "sticky", x: 0, y: 0, w: 10, h: 10, author: agent, createdAt: 1, rev: 0, state: "ghost", data: {} });
      r.dispose();
    });
    expect(await fourth).toMatchObject({ ok: false, reason: expect.stringMatching(/max 3/) });
    await expect(agentWrite(G, t, agent, (r) => r.create(agent, { type: "sticky", data: { text: "4" } }))).rejects.toThrow(/ghost_limit/);
    expect(AgentRejected).toBeTypeOf("function");
  });

  it("guests are read-only while the host is away; the page sees it as a thrown write", async () => {
    const { host, guest } = await pair();
    const G = new Room(guest.getDoc());
    await host.leave();
    await until(() => guest.readOnly);
    expect(() => G.create({ peerId: guest.peerId, kind: "human", name: "g" }, { type: "sticky", data: { text: "x" } })).toThrow(/readonly|detached/i);
  });
});

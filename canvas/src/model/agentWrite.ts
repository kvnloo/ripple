/**
 * Writes made on behalf of this tab's own agent.
 *
 * With a host-authority transport (`RoomSession.agentCommit`) the mutation runs
 * on a fork of the doc (the page's §2 rules run first, inside `Room`), and the
 * resulting update is signed with the agent's key and checked by the host
 * against the same rules; it lands in the shared doc only if accepted. Local
 * transports (memory, BroadcastChannel) have no host, so the page applies it
 * directly after the same rule check.
 */
import type { Author } from "@kvnloo/ripple-sync/model";
import type { RoomTransport } from "@kvnloo/ripple-sync/transport";
import { Room } from "./room";

export class AgentRejected extends Error {
  constructor(public reason: string) { super(`host rejected the agent update: ${reason}`); this.name = "AgentRejected"; }
}

export async function agentWrite<T>(room: Room, transport: RoomTransport, agent: Author, fn: (r: Room) => T): Promise<T> {
  if (!transport.agentCommit) return fn(room);
  let out: T | undefined;
  const verdict = await transport.agentCommit(agent, (doc) => {
    const fork = new Room(doc, { now: room.now });
    try { out = fn(fork); } finally { fork.dispose(); }
  });
  if (!verdict.ok) throw new AgentRejected(verdict.reason);
  return out as T;
}

/**
 * RoomTransport: the only thing the canvas needs from the network. One
 * definition, here; the canvas imports it (`@kvnloo/ripple-sync/transport`).
 *
 * Implementations: `RoomSession` (sync/src/session.ts: Trystero P2P, host
 * authority, persistence; the canvas default) and, for local tests only, the
 * canvas's in-memory hub and BroadcastChannel transports.
 *
 * Contract for implementers:
 * - `getDoc()` returns one long-lived LoroDoc for the room. The transport owns
 *   sync: it imports remote updates into it and ships local updates out (e.g. via
 *   `doc.subscribeLocalUpdates`). The page calls `doc.commit()` after every local
 *   mutation and never replaces the doc.
 * - Presence is ephemeral (not in the doc). `setPresence` publishes this tab's own
 *   record, or that of the tab's own agent (`kind: "agent"`, `ownerPeerId` = this
 *   tab); one record per `peerId`. `onPresence` fires with the full current list,
 *   **this tab's own records included**, whenever it changes, and once on subscribe.
 * - Blobs are content-addressed: `putBlob` hashes (SHA-256, lowercase hex), stores
 *   and returns the BlobRef; `getBlob` resolves locally or from peers and must
 *   verify the hash. Max 25 MiB (`BLOB_MAX_BYTES`); larger files must be a `link`.
 * - `agentCommit` (optional): the write path for this tab's own agent when the
 *   transport enforces host authority. `fn` mutates a fork; the delta is checked
 *   by the host against the §2 rules and lands in `getDoc()` only if accepted.
 *   Without it, the page writes agent changes directly (the page runs the same
 *   rules first).
 * - `isHost` / `readOnly` / `onStatus` (optional): host authority status. While
 *   `readOnly`, writes to the doc throw.
 * - `bridge` is present only when this tab's own owner's Hermes is paired (§5).
 * - `clockOffsetMs` (optional): estimated `hostClock - Date.now()` for synced video. Defaults to 0.
 */
import type { LoroDoc } from 'loro-crdt'
import type { AgentToPage, Author, BlobRef, PageToAgent, Presence } from './model'

export type RoomStatus = {
  roomId: string
  peerId: string
  isHost: boolean
  /** true when the host is not connected (and we are not the host): the doc is detached and edits throw. */
  readOnly: boolean
  hostPresent: boolean
  hostPeerId: string | null
  /** verified peers currently connected (excluding self) */
  peers: number
  /** a host snapshot has been received (or we are the host) */
  synced: boolean
}

export type AgentVerdict = { ok: true } | { ok: false; reason: string }

export interface BridgeClient {
  send(msg: PageToAgent): void
  /** Subscribe to messages from the owner's agent. Returns unsubscribe. */
  onMessage(handler: (msg: AgentToPage) => void): () => void
  /** The agent sub-identity this bridge speaks for (peerId, name). */
  readonly agent: { peerId: string; name: string }
}

export interface RoomTransport {
  readonly roomId: string
  readonly self: { peerId: string; name: string; color: string }
  /** The one LoroDoc for this room. Same instance for the whole session. Call `doc.commit()` after edits. */
  getDoc(): LoroDoc
  /** Everyone's presence (own records included). Called once on subscribe and on every change. */
  onPresence(cb: (all: Presence[]) => void): () => void
  /** Publish this tab's presence, or its own agent's (`p.peerId` = the agent). */
  setPresence(p: Presence): void
  /** Store locally (content-addressed) and make available to peers. Max 25 MiB. */
  putBlob(bytes: Uint8Array, mime: string): Promise<BlobRef>
  /** Local copy or fetched from peers, sha256-verified. */
  getBlob(ref: BlobRef): Promise<Uint8Array>
  /** Host-checked write path for this tab's own agent (see header). */
  agentCommit?(agent: Author, fn: (doc: LoroDoc) => void): Promise<AgentVerdict>
  readonly isHost?: boolean
  readonly readOnly?: boolean
  onStatus?(cb: (s: RoomStatus) => void): () => void
  bridge?: BridgeClient
  clockOffsetMs?(): number
  close?(): void
}

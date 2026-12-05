/**
 * The `app` card and the room data for proxied calls (CONTRACT v2 proposal, docs/APPS.md §2-§3).
 * The data and the rules live once in sync's room model (`sync/src/model/apps.ts`): the room host enforces
 * them on every app write. This file adds what only the canvas side needs: who is looking, and the room seam.
 */
export * from "../../sync/src/model/apps.ts";
import type { AppBlobRef, AppCall, AppCard } from "../../sync/src/model/apps.ts";
export type { AppBlobRef as BlobRef, AppAuthor as Author } from "../../sync/src/model/apps.ts";

/** Who is looking: one owner (`ownerPeerId`) may look from several devices (CONTRACT v1 roles). */
export interface Viewer {
  peerId: string;
  ownerPeerId: string;
  name: string;
  device: string;
  role: "room" | "dock";
}

/**
 * What the apps host needs from the room. The harness implements it over a loopback relay
 * (`relayRoom.ts`); `loroRoom.ts` implements it over sync's RoomSession (Loro doc, blobs, host authority).
 * `putCard`/`putCall` check locally and throw on a rule failure; the write lands when the room accepts it,
 * and `onChange`/`onCall` fire then.
 */
export interface AppRoom {
  readonly viewer: Viewer;
  cards(): AppCard[];
  card(id: string): AppCard | undefined;
  onChange(handler: () => void): () => void;
  putCard(card: AppCard): void;
  getBlob(ref: AppBlobRef): Promise<Uint8Array>;
  putBlob(bytes: Uint8Array, mime: string): Promise<AppBlobRef>;
  calls(): AppCall[];
  call(id: string): AppCall | undefined;
  onCall(handler: (call: AppCall) => void): () => void;
  putCall(call: AppCall): void;
}

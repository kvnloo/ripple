/**
 * apps-host's `AppRoom` over the real room: app cards and calls live in the Room's Loro doc
 * (`appCards`, `appCalls`), blobs in sync's content-addressed store, and every write goes through the
 * room host's v2 check (`RoomSession.appCommit` → `appup`, docs/APPS.md §3). Nothing here is trusted:
 * the local check only saves a round trip; the host decides, with the signer of the update as the writer.
 */
import type { LoroDoc } from "loro-crdt";
import { APP_CALLS, APP_CARDS, checkCall, checkCard, type AppBlobRef, type AppCall, type AppCard } from "@kvnloo/ripple-sync/model";
import type { AgentVerdict, RoomSession } from "@kvnloo/ripple-sync/session";
import type { AppRoom, Viewer } from "../../../apps-host/src/types.ts";

type Commit = (fn: (doc: LoroDoc) => void) => Promise<AgentVerdict>;
type Session = Pick<RoomSession, "doc" | "putBlob" | "getBlob"> & { appCommit: Commit };

const values = <T,>(doc: LoroDoc, key: string): Record<string, T> => ((doc.toJSON() as Record<string, unknown>)[key] ?? {}) as Record<string, T>;

export class LoroAppRoom implements AppRoom {
  private callSeen = new Map<string, string>();
  private callCbs = new Set<(c: AppCall) => void>();
  private off: () => void;

  constructor(private s: Session, readonly viewer: Viewer, private onReject: (why: string) => void = () => {}) {
    for (const c of this.calls()) this.callSeen.set(c.id, c.status);
    this.off = s.doc.subscribe(() => this.diffCalls());
  }

  close() { this.off(); }

  cards(): AppCard[] { return Object.values(values<AppCard>(this.s.doc, APP_CARDS)); }
  card(id: string): AppCard | undefined { return values<AppCard>(this.s.doc, APP_CARDS)[id]; }
  calls(): AppCall[] { return Object.values(values<AppCall>(this.s.doc, APP_CALLS)); }
  call(id: string): AppCall | undefined { return values<AppCall>(this.s.doc, APP_CALLS)[id]; }

  onChange(handler: () => void): () => void { return this.s.doc.subscribe(() => handler()); }
  onCall(handler: (call: AppCall) => void): () => void { this.callCbs.add(handler); return () => { this.callCbs.delete(handler); }; }

  putCard(card: AppCard): void {
    const v = checkCard(this.card(card.id), card, this.viewer.peerId);
    if (!v.ok) throw new Error(v.why);
    this.commit((d) => d.getMap(APP_CARDS).set(card.id, card));
  }

  putCall(call: AppCall): void {
    const v = checkCall(this.call(call.id), call, this.viewer.peerId, this.card(call.cardId));
    if (!v.ok) throw new Error(v.why);
    this.commit((d) => d.getMap(APP_CALLS).set(call.id, call));
  }

  getBlob(ref: AppBlobRef) { return this.s.getBlob(ref); }
  putBlob(bytes: Uint8Array, mime: string) { return this.s.putBlob(bytes, mime); }

  private commit(fn: (d: LoroDoc) => void) {
    void this.s.appCommit(fn).then((r) => { if (!r.ok) this.onReject(r.reason); }, (e) => this.onReject(String(e?.message ?? e)));
  }

  /** `onCall` fires once per call per status the room reaches (new calls included). */
  private diffCalls() {
    for (const c of this.calls()) {
      if (this.callSeen.get(c.id) === c.status) continue;
      this.callSeen.set(c.id, c.status);
      this.callCbs.forEach((cb) => cb(c));
    }
  }
}

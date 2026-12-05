/**
 * `AppRoom` over the loopback relay of `hermes ripple open` (`plugin/web.py` `Relay`): the harness stand-in
 * for the P2P room of `sync/`. The relay stamps every message with the writer's (self-declared) peer id; this
 * page applies the v2 rules (`rules.ts`) to everything it receives, as canvas pages do with the Loro doc, and
 * keeps blobs content-addressed (a blob whose hash does not match is dropped).
 */
import { checkCall, checkCard } from "./rules.ts";
import type { AppCall, AppCard, AppRoom, BlobRef, Viewer } from "./types.ts";

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes as BufferSource);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function b64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export class RelayRoom implements AppRoom {
  private ws!: WebSocket;
  private cardMap = new Map<string, AppCard>();
  private callMap = new Map<string, AppCall>();
  private blobs = new Map<string, Uint8Array>();
  private blobWait = new Map<string, ((b: Uint8Array | null) => void)[]>();
  private changeHandlers = new Set<() => void>();
  private callHandlers = new Set<(c: AppCall) => void>();
  readonly refused: string[] = []; // what the rules refused, for the harness and tests

  constructor(readonly viewer: Viewer, private url: string, private roomName: string) {}

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.url);
      this.ws.onopen = () => this.send({ op: "join", room: this.roomName, peer: this.viewer.peerId });
      this.ws.onerror = () => reject(new Error("relay unreachable"));
      this.ws.onmessage = (e) => {
        let m: Record<string, unknown>;
        try { m = JSON.parse(String(e.data)); } catch { return; }
        if (m.op === "state") {
          for (const c of (m.cards as { from: string; card: AppCard }[]) ?? []) this.applyCard(c.card, c.from);
          for (const c of (m.calls as { from: string; call: AppCall }[]) ?? []) this.applyCall(c.call, c.from);
          resolve();
        } else if (m.op === "card") this.applyCard(m.card as AppCard, String(m.from));
        else if (m.op === "call") this.applyCall(m.call as AppCall, String(m.from));
        else if (m.op === "blob") void this.applyBlob(m);
      };
    });
  }

  private send(m: unknown) { this.ws.send(JSON.stringify(m)); }
  private changed() { for (const h of this.changeHandlers) h(); }

  private applyCard(card: AppCard, from: string) {
    const v = checkCard(this.cardMap.get(card?.id), card, from);
    if (!v.ok) { this.refused.push(`card ${card?.id}: ${v.why}`); return; }
    this.cardMap.set(card.id, card);
    this.changed();
  }

  private applyCall(call: AppCall, from: string) {
    const v = checkCall(this.callMap.get(call?.id), call, from, this.cardMap.get(call?.cardId));
    if (!v.ok) { this.refused.push(`call ${call?.id}: ${v.why}`); return; }
    this.callMap.set(call.id, call);
    for (const h of this.callHandlers) h(call);
    this.changed();
  }

  private async applyBlob(m: Record<string, unknown>) {
    const sha = String(m.sha256);
    let bytes: Uint8Array | null = null;
    if (typeof m.b64 === "string") {
      const got = Uint8Array.from(atob(m.b64), (ch) => ch.charCodeAt(0));
      if ((await sha256Hex(got)) === sha) { bytes = got; this.blobs.set(sha, got); }
    }
    for (const w of this.blobWait.get(sha) ?? []) w(bytes);
    this.blobWait.delete(sha);
  }

  cards() { return [...this.cardMap.values()]; }
  card(id: string) { return this.cardMap.get(id); }
  onChange(h: () => void) { this.changeHandlers.add(h); return () => { this.changeHandlers.delete(h); }; }

  putCard(card: AppCard) {
    const v = checkCard(this.cardMap.get(card.id), card, this.viewer.peerId);
    if (!v.ok) throw new Error(v.why);
    this.cardMap.set(card.id, card);
    this.send({ op: "card", card });
    this.changed();
  }

  async getBlob(ref: BlobRef): Promise<Uint8Array> {
    const have = this.blobs.get(ref.sha256);
    if (have) return have;
    const got = await new Promise<Uint8Array | null>((resolve) => {
      const list = this.blobWait.get(ref.sha256) ?? [];
      list.push(resolve);
      this.blobWait.set(ref.sha256, list);
      this.send({ op: "blob_get", sha256: ref.sha256 });
    });
    if (!got) throw new Error("blob missing or corrupt");
    return got;
  }

  async putBlob(bytes: Uint8Array, mime: string): Promise<BlobRef> {
    const sha256 = await sha256Hex(bytes);
    this.blobs.set(sha256, bytes);
    this.send({ op: "blob_put", sha256, mime, b64: b64(bytes) });
    return { sha256, size: bytes.length, mime };
  }

  calls() { return [...this.callMap.values()]; }
  call(id: string) { return this.callMap.get(id); }
  onCall(h: (c: AppCall) => void) { this.callHandlers.add(h); return () => { this.callHandlers.delete(h); }; }

  putCall(call: AppCall) {
    const v = checkCall(this.callMap.get(call.id), call, this.viewer.peerId, this.cardMap.get(call.cardId));
    if (!v.ok) throw new Error(v.why);
    this.callMap.set(call.id, call);
    this.send({ op: "call", call });
    for (const h of this.callHandlers) h(call);
    this.changed();
  }
}

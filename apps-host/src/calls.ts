/**
 * Proxied app calls over the room (docs/APPS.md §3-§4).
 *
 * - `requestCall`: any device, any person. A View's `tools/call` becomes a `pending` AppCall in the room,
 *   and the promise settles when the machine that runs the app writes a terminal status.
 * - `OwnerLink`: only the owner's canvas page. It holds the owner's bridge connection (CONTRACT v1/v2 over
 *   loopback WebSocket): `app` messages put the owner's cards on the canvas, pending calls for those cards go
 *   to the bridge inside the untrusted envelope, and `app_result`s are written back to the room. Nothing here
 *   decides whether a call runs: the bridge does, from local state, after the owner's policy.
 */
import { checkCall, newCallId, ownerOf } from "./rules.ts";
import { TERMINAL, type AppCall, type AppCard, type AppRoom, type Author, type CallToolResult, type Viewer } from "./types.ts";
import { DeclinedError } from "./host.ts";

export const CALL_TIMEOUT_MS = 10 * 60 * 1000;

export function authorOf(viewer: Viewer): Author & { device: string } {
  return { peerId: viewer.peerId, ownerPeerId: viewer.ownerPeerId, kind: "human", name: viewer.name, device: viewer.device };
}

export function requestCall(room: AppRoom, card: AppCard, tool: string, args: Record<string, unknown>,
                            by: AppCall["by"] = authorOf(room.viewer), extra: Partial<AppCall> = {}): Promise<CallToolResult> & { callId: string } {
  const call: AppCall = { id: newCallId(), cardId: card.id, tool, arguments: args, at: Date.now(), by, status: "pending", ...extra };
  const verdict = checkCall(undefined, call, room.viewer.peerId, card);
  let off = () => {};
  const promise = new Promise<CallToolResult>((resolve, reject) => {
    if (!verdict.ok) return reject(new Error(verdict.why));
    const timer = setTimeout(() => { off(); reject(new Error("no answer from the app's machine")); }, CALL_TIMEOUT_MS);
    const settle = (c: AppCall) => {
      if (c.id !== call.id || !TERMINAL.has(c.status)) return;
      clearTimeout(timer);
      off();
      if (c.status === "ok") resolve(c.result ?? {});
      else if (c.status === "declined") reject(new DeclinedError(c.error || "declined by the owner"));
      else reject(new Error(c.error || c.status));
    };
    off = room.onCall(settle);
    room.putCall(call);
  });
  return Object.assign(promise, { callId: call.id });
}

type BridgeMessage = { v: number; type: string; [k: string]: unknown };

export interface OwnerLinkOptions {
  bridgeUrl: string;
  roomId: string; // 22 chars, base64url (CONTRACT)
  shell?: string;
  onStatus?(status: "connecting" | "waiting_consent" | "granted" | "denied" | "closed"): void;
  WebSocketImpl?: typeof WebSocket;
}

/** The owner's page ↔ the owner's Hermes bridge. One per owner device; only role "room" forwards calls. */
export class OwnerLink {
  private ws: WebSocket | null = null;
  private token = "";
  private forwarded = new Set<string>();
  private offs: (() => void)[] = [];
  status: "connecting" | "waiting_consent" | "granted" | "denied" | "closed" = "connecting";

  constructor(private room: AppRoom, private opts: OwnerLinkOptions) {}

  start() {
    const WS = this.opts.WebSocketImpl ?? WebSocket;
    const ws = new WS(this.opts.bridgeUrl);
    this.ws = ws;
    ws.onopen = () => {
      this.raw({ v: 2, type: "hello", roomId: this.opts.roomId, peerId: this.room.viewer.peerId, origin: location.origin,
                 shell: this.opts.shell ?? "own", role: this.room.viewer.role });
      this.setStatus("waiting_consent");
    };
    ws.onmessage = (e) => { try { void this.receive(JSON.parse(String(e.data))); } catch { /* not JSON */ } };
    ws.onclose = () => this.setStatus(this.status === "denied" ? "denied" : "closed");
    this.offs.push(this.room.onCall((c) => this.maybeForward(c)));
  }

  stop() { this.offs.forEach((f) => f()); this.ws?.close(); }

  private setStatus(s: OwnerLink["status"]) { this.status = s; this.opts.onStatus?.(s); }

  private raw(body: Record<string, unknown>) {
    if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(body));
  }

  private send(body: Record<string, unknown>) { this.raw({ v: 2, token: this.token, ...body }); }

  private mine(card: AppCard | undefined): card is AppCard {
    return !!card && ownerOf(card) === this.room.viewer.ownerPeerId;
  }

  /** A pending call for one of this owner's cards goes to the owner's bridge, once, from the canvas device. */
  private maybeForward(call: AppCall) {
    if (this.status !== "granted" || this.room.viewer.role !== "room") return;
    if (call.status !== "pending" || this.forwarded.has(call.id)) return;
    const card = this.room.card(call.cardId);
    if (!this.mine(card)) return;
    this.forwarded.add(call.id);
    const by = call.by ?? ({} as AppCall["by"]);
    const self = by.ownerPeerId === this.room.viewer.ownerPeerId && by.kind !== "agent";
    const source = by.kind === "agent" ? `agent:${by.ownerPeerId ?? by.peerId}` : self ? "self" : `peer:${by.peerId}`;
    // Exactly the bridge's v2 call shape (additionalProperties: false): the device label stays in the room.
    const author = { peerId: String(by.peerId), kind: by.kind === "agent" ? "agent" : "human", name: String(by.name ?? "").slice(0, 200),
                     ...(by.ownerPeerId ? { ownerPeerId: String(by.ownerPeerId) } : {}) };
    const request = { id: call.id, cardId: call.cardId, tool: call.tool, arguments: call.arguments ?? {}, at: call.at, by: author };
    this.send({ type: "app_call", envelope: { untrusted: true, source, call: request } });
  }

  /**
   * Q7: an ephemeral-ui intent from inside one of this owner's cards (raised on any device, by `fromPeerId`) reaches
   * the owner's agent as untrusted `peer_content`: context it may act on, never an approval.
   */
  forwardIntent(cardId: string, fromPeerId: string, intent: unknown) {
    const card = this.room.card(cardId);
    if (this.status !== "granted" || this.room.viewer.role !== "room" || !this.mine(card)) return false;
    if (!/^[A-Za-z0-9_.:\-]{1,128}$/.test(fromPeerId)) return false;
    const self = fromPeerId === this.room.viewer.peerId;
    const note = { ...card, data: { title: card.data.title, app: card.data.app, intent } };
    this.send({ type: "peer_content", envelope: { untrusted: true, source: `peer:${self ? "self" : fromPeerId}`, cards: [note] } });
    return true;
  }

  private async receive(m: BridgeMessage) {
    if (!m || typeof m !== "object" || typeof m.type !== "string") return;
    switch (m.type) {
      case "consent":
        if (m.granted === true && typeof m.token === "string") {
          this.token = m.token;
          this.setStatus("granted");
          for (const c of this.room.calls()) this.maybeForward(c);
        } else this.setStatus("denied");
        return;
      case "app": return this.receiveApp(m);
      case "app_result": return this.receiveResult(m);
      case "app_request": return this.receiveRequest(m);
      default: return; // the #15 types are the canvas's business
    }
  }

  private async receiveApp(m: BridgeMessage) {
    const card = m.card as AppCard;
    const blobs = (m.blobs ?? {}) as Record<string, string>;
    if (!card || card.type !== "app" || card.data?.runsOn?.peerId !== this.room.viewer.ownerPeerId) return;
    for (const [sha, b64] of Object.entries(blobs)) {
      const bytes = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
      const ref = await this.room.putBlob(bytes, card.data.html.mime);
      if (ref.sha256 !== sha) return; // the blob store hashes; a mismatch is a broken message
    }
    const prev = this.room.card(card.id);
    this.room.putCard(prev ? { ...card, x: prev.x, y: prev.y, w: prev.w, h: prev.h, state: prev.state === "live" ? "live" : card.state } : card);
  }

  private receiveResult(m: BridgeMessage) {
    const prev = this.room.call(String(m.callId));
    const card = this.room.card(String(m.cardId));
    if (!prev || !this.mine(card) || prev.cardId !== card.id) return;
    const next: AppCall = { ...prev, status: m.status as AppCall["status"], updatedAt: Date.now(),
      ...(m.result ? { result: m.result as CallToolResult } : {}), ...(m.error ? { error: String(m.error) } : {}) };
    if (!checkCall(prev, next, this.room.viewer.ownerPeerId, card).ok) return;
    this.room.putCall(next);
    if (next.status === "ok" && next.result) {
      // Results return as card state for everyone: every device's View gets the new tool-result.
      const summary = { id: next.id, tool: next.tool, by: next.by.name, status: next.status, at: next.at };
      this.room.putCard({ ...card, rev: card.rev + 1, data: { ...card.data, toolResult: next.result, calls: [...card.data.calls, summary].slice(-20) } });
    }
  }

  /** This owner's agent asks another person's app card to run a tool: a request card the other owner approves. */
  private receiveRequest(m: BridgeMessage) {
    const call = m.call as AppCall;
    const card = this.room.card(call?.cardId);
    if (!call || !card || this.mine(card)) return;
    const by = { ...call.by, ownerPeerId: this.room.viewer.ownerPeerId };
    void requestCall(this.room, card, call.tool, call.arguments ?? {}, by, { reason: String(m.reason ?? "").slice(0, 500) }).catch(() => {});
  }
}

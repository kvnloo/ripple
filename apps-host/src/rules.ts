/**
 * Room rules for app cards and proxied calls (CONTRACT v2 proposal, docs/APPS.md §3). Pure functions:
 * every page applies them to what it receives, and a host-authoritative sync layer can apply them too.
 *
 * - An app card's `data` (HTML, tools, runsOn, results) changes only by its owner (`runsOn.peerId`, or the
 *   author's `ownerPeerId`); anyone may move it or place a ghost.
 * - Anyone may *request* a call (`status: "pending"`, `by` = the writer, no result). Only the machine that
 *   runs the card's app (its owner) may move a call past `pending`, and never back.
 */
import { TERMINAL, type AppCall, type AppCard, type CallStatus } from "./types.ts";

const ORDER: Record<CallStatus, number> = { pending: 0, pending_approval: 1, running: 2, ok: 3, declined: 3, error: 3, expired: 3 };
const ID = /^[A-Za-z0-9_-]{16,64}$/;
const TOOL = /^[A-Za-z0-9_.:/-]{1,128}$/;
export const MAX_ARGS_CHARS = 64 * 1024;

export function ownerOf(card: AppCard): string {
  return card.data?.runsOn?.peerId || card.author.ownerPeerId || card.author.peerId;
}

export type Verdict = { ok: true } | { ok: false; why: string };
const no = (why: string): Verdict => ({ ok: false, why });
const yes: Verdict = { ok: true };

export function checkCard(prev: AppCard | undefined, next: AppCard, writer: string): Verdict {
  if (!next || next.type !== "app" || typeof next.id !== "string") return no("not an app card");
  if (!prev) {
    // created by the owner's page from its own bridge's `app` message
    return ownerOf(next) === writer ? yes : no("only the machine that runs an app can put its card on the canvas");
  }
  if (ownerOf(prev) !== ownerOf(next)) return no("runsOn cannot change");
  const dataChanged = JSON.stringify(prev.data) !== JSON.stringify(next.data);
  if (dataChanged && writer !== ownerOf(prev)) return no("only the app's owner changes its card data");
  if (prev.author.peerId !== next.author.peerId) return no("author cannot change");
  if (prev.state === "live" && next.state === "ghost") return no("a placed card does not go back to the tray");
  return yes;
}

export function checkCall(prev: AppCall | undefined, next: AppCall, writer: string, card: AppCard | undefined): Verdict {
  if (!next || !ID.test(next.id) || !TOOL.test(next.tool)) return no("malformed call");
  if (!card) return no("unknown card");
  if (!prev) {
    if (next.status !== "pending" || next.result !== undefined) return no("a new call is pending with no result");
    const writerIsCaller = next.by?.peerId === writer || next.by?.ownerPeerId === writer;
    if (!writerIsCaller) return no("a call is requested by its own caller");
    if (JSON.stringify(next.arguments ?? {}).length > MAX_ARGS_CHARS) return no("arguments too large");
    return yes;
  }
  if (writer !== ownerOf(card)) return no("only the app's owner answers a call");
  for (const k of ["cardId", "tool", "at"] as const) if (prev[k] !== next[k]) return no(`${k} cannot change`);
  if (JSON.stringify(prev.arguments) !== JSON.stringify(next.arguments) || prev.by.peerId !== next.by.peerId) return no("request cannot change");
  if (TERMINAL.has(prev.status)) return no("call already finished");
  if (ORDER[next.status] < ORDER[prev.status]) return no("status cannot go back");
  return yes;
}

export function newCallId(): string {
  const b = crypto.getRandomValues(new Uint8Array(18));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

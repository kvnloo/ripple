/**
 * The one contract between a framed Ripple canvas and whatever hosts the frame: the Hermes
 * Desktop plugin (`src/hosts/desktop.tsx`), the web app shell (`src/hosts/web.tsx`), and later
 * Dash (docs/HOSTS.md). Both directions are untrusted input, parsed here and nowhere else.
 *
 *   canvas → host   FrameRequest   a pane asks for something only its host can do
 *   host → canvas   HostReply      the answer, or a fact about the pane (visible or not)
 *
 * A pane is one frame of the canvas. Every pane on a doc shows the same room (one store, CONTRACT.md);
 * a pane is only a viewport: its size (`widget` or `canvas`) and the card it focuses on.
 */

export type Mode = "widget" | "canvas";

/** A doc is a canvas server's session id; a card is a card id in that doc's room. */
const ID = /^[A-Za-z0-9_-]{1,64}$/;
export const isId = (v: unknown): v is string => typeof v === "string" && ID.test(v);

export const MAX_TEXT = 8000;
const text = (v: unknown, max = MAX_TEXT): v is string => typeof v === "string" && v.length > 0 && v.length <= max;

export type FrameRequest =
  | { ripple: "close" }                                  // Esc: close this pane
  | { ripple: "resolved"; kind?: string }                // a declare or gate answered: an ephemeral widget closes
  | { ripple: "split"; focus?: string }                  // another widget on the same doc
  | { ripple: "fullscreen"; on: boolean }                // into (or out of) the canvas you talk to
  | { ripple: "mic"; op: "start" | "stop"; id: string }  // push-to-talk; the host owns the mic grant
  | { ripple: "save"; name: string; text: string }       // a file out, through the host's file door
  | { ripple: "notify"; text: string };

export type HostReply =
  | { ripple: "heard"; id: string; text: string }
  | { ripple: "heard"; id: string; error: string }
  | { ripple: "visible"; on: boolean };

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

export function parseFrameRequest(raw: unknown): FrameRequest | null {
  if (!isObj(raw)) return null;
  switch (raw.ripple) {
    case "close": return { ripple: "close" };
    case "resolved": return { ripple: "resolved", ...(text(raw.kind, 32) ? { kind: raw.kind } : {}) };
    case "split": return raw.focus === undefined ? { ripple: "split" } : isId(raw.focus) ? { ripple: "split", focus: raw.focus } : null;
    case "fullscreen": return typeof raw.on === "boolean" ? { ripple: "fullscreen", on: raw.on } : null;
    case "mic": return (raw.op === "start" || raw.op === "stop") && isId(raw.id) ? { ripple: "mic", op: raw.op, id: raw.id } : null;
    case "save": return /^[A-Za-z0-9_.-]{1,64}$/.test(String(raw.name)) && !String(raw.name).startsWith(".") && text(raw.text, 1 << 20)
      ? { ripple: "save", name: raw.name as string, text: raw.text } : null;
    case "notify": return text(raw.text, 280) ? { ripple: "notify", text: raw.text } : null;
    default: return null;
  }
}

export function parseHostReply(raw: unknown): HostReply | null {
  if (!isObj(raw)) return null;
  if (raw.ripple === "visible" && typeof raw.on === "boolean") return { ripple: "visible", on: raw.on };
  if (raw.ripple !== "heard" || !isId(raw.id)) return null;
  if (typeof raw.text === "string" && raw.text.length <= MAX_TEXT) return { ripple: "heard", id: raw.id, text: raw.text };
  if (text(raw.error, 280)) return { ripple: "heard", id: raw.id, error: raw.error };
  return null;
}

/** `::ripple{doc="…" card="…"}`: model output, so anything off renders nothing rather than a guess. */
export function parseDirective(attrs: unknown): { doc?: string; card?: string } | null {
  if (!isObj(attrs)) return null;
  const out: { doc?: string; card?: string } = {};
  for (const [k, v] of Object.entries(attrs)) {
    if ((k !== "doc" && k !== "card") || !isId(v)) return null;
    out[k] = v;
  }
  return out;
}

/** Split pane ids, `ripple:<doc>:<n>`; the fullscreen canvas is `ripple:<doc>`. */
export const paneId = (doc: string, n: number) => `ripple:${doc}:${n}`;
export const canvasId = (doc: string) => `ripple:${doc}`;

/** The canvas page a pane frames. The token rides in the fragment, never in a request line. */
export function frameUrl(origin: string, token: string, mode: Mode, o: { focus?: string; channel?: "hermes" | "web" | "dash"; test?: boolean } = {}): string {
  const u = new URL("/", origin);
  u.searchParams.set("mode", mode === "widget" ? "dock" : "canvas");
  u.searchParams.set("channel", o.channel ?? "hermes");
  if (o.focus) u.searchParams.set("focus", o.focus);
  if (o.test) u.searchParams.set("test", "1");
  return `${u}#t=${token}`;
}

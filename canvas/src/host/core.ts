/**
 * Ripple's layout core: which panes show a doc, and what a pane's requests do. No DOM, no
 * framework, no host import: a host adapter implements `Host` and forwards its panes' messages
 * to `receive`. The Hermes Desktop plugin, the web app shell and (later) Dash are such adapters.
 *
 *   widget      a small pane beside the chat: `ripple:<doc>:1`
 *   split       more widgets on the same doc, each below the last: `ripple:<doc>:<n>`
 *   fullscreen  the canvas you talk to, in the host's main area: `ripple:<doc>`; the host's own
 *               chrome and Ripple's widgets are put away while it is open and come back when it
 *               closes
 *
 * Every pane frames the same room, so an edit in one shows in all of them; nothing here copies
 * state between panes.
 */
import { canvasId, paneId, parseFrameRequest, type HostReply, type Mode } from "./protocol";

export type Pane = {
  id: string;
  mode: Mode;
  focus?: string;
  /** Where a host with docking puts it: right of the chat, or below `after`. */
  dock: { edge: "right" | "bottom"; after?: string };
};

/** What a host does for Ripple. Everything else (the doc, sync, the canvas) is Ripple's own. */
export interface Host {
  /** Show the pane, or bring it to the front if it is already open (same id). */
  open(pane: Pane): void;
  close(id: string): void;
  /** Hide (true) or restore (false) the host's own chrome around the fullscreen canvas. */
  fullscreen(on: boolean): void;
  /** Push-to-talk on the host's mic grant; `stop` resolves to what was said. */
  mic: { start(): Promise<void>; stop(): Promise<string> };
  files: { save(name: string, text: string): Promise<boolean> };
  notify(text: string): void;
  /** Message one pane's canvas. */
  post(id: string, msg: HostReply): void;
}

export const MAX_WIDGETS = 6;

export type Core = ReturnType<typeof createCore>;

export function createCore(host: Host, doc: string) {
  const panes = new Map<string, Pane>();
  const shown = new Map<string, boolean>();
  const listeners = new Set<() => void>();
  let micBy: { pane: string; id: string } | null = null;
  const changed = () => { for (const f of listeners) f(); };

  /** Widgets put away while the fullscreen canvas is open; they come back, in order, when it closes. */
  let parked: Pane[] = [];
  const widgets = () => [...panes.values()].filter((p) => p.mode === "widget");
  const nextN = () => Math.max(0, ...[...widgets(), ...parked].map((p) => Number(p.id.split(":").pop()))) + 1;

  const show = (p: Pane) => { panes.set(p.id, p); host.open(p); changed(); return p.id; };

  function openWidget(focus?: string): string | null {
    const same = widgets().find((p) => p.focus === focus);
    if (same) { host.open(same); return same.id; }
    if (widgets().length === 0) return show({ id: paneId(doc, nextN()), mode: "widget", focus, dock: { edge: "right" } });
    return split(focus);
  }

  function split(focus?: string): string | null {
    const ws = widgets();
    if (ws.length === 0) return openWidget(focus);
    if (ws.length >= MAX_WIDGETS) { host.notify(`Ripple shows at most ${MAX_WIDGETS} widgets`); return null; }
    return show({ id: paneId(doc, nextN()), mode: "widget", focus, dock: { edge: "bottom", after: ws.at(-1)!.id } });
  }

  function setFullscreen(on: boolean) {
    const id = canvasId(doc);
    if (on === panes.has(id)) { if (on) host.open(panes.get(id)!); return; }
    if (!on) return close(id);
    const ws = widgets();
    for (const p of ws) close(p.id);
    parked = ws;
    show({ id, mode: "canvas", dock: { edge: "right" } });
    host.fullscreen(true);
  }

  /** The pane is gone: the user closed it, the host tore it down, or Ripple asked. Idempotent. */
  function close(id: string) {
    const p = panes.get(id);
    if (!p) return;
    panes.delete(id);
    shown.delete(id);
    if (micBy?.pane === id) { micBy = null; void host.mic.stop().catch(() => {}); }
    host.close(id);
    if (p.mode === "canvas") {
      host.fullscreen(false);
      for (const w of parked.splice(0)) if (!panes.has(w.id)) show(w);
    }
    changed();
  }

  function closeAll() { for (const id of [...panes.keys()]) close(id); }

  /** A host-observed visibility change (tab switched away, zone minimized, zero size). */
  function visible(id: string, on: boolean) {
    if (!panes.has(id) || shown.get(id) === on) return;
    shown.set(id, on);
    host.post(id, { ripple: "visible", on });
  }

  async function mic(pane: string, op: "start" | "stop", id: string) {
    const reply = (m: { text: string } | { error: string }) => host.post(pane, { ripple: "heard", id, ...m });
    if (op === "start") {
      if (micBy) return reply({ error: "the mic is in use by another Ripple pane" });
      micBy = { pane, id };
      try { await host.mic.start(); } catch (e) { micBy = null; reply({ error: msg(e) }); }
      return;
    }
    if (micBy?.pane !== pane || micBy.id !== id) return reply({ error: "not listening" });
    micBy = null;
    try { reply({ text: await host.mic.stop() }); } catch (e) { reply({ error: msg(e) }); }
  }

  /** One message from a pane's canvas. Unknown panes and malformed messages are dropped. */
  async function receive(from: string, raw: unknown): Promise<void> {
    const pane = panes.get(from);
    const m = parseFrameRequest(raw);
    if (!pane || !m) return;
    switch (m.ripple) {
      case "close": return close(from);
      case "resolved": if (pane.mode === "widget") close(from); return;
      case "split": split(m.focus); return;
      case "fullscreen": return setFullscreen(m.on);
      case "mic": return mic(from, m.op, m.id);
      case "save": if (!(await host.files.save(m.name, m.text))) host.notify(`Ripple could not save ${m.name}`); return;
      case "notify": return host.notify(m.text);
    }
  }

  return {
    doc,
    panes: () => [...panes.values()],
    isFullscreen: () => panes.has(canvasId(doc)),
    openWidget, split, setFullscreen, close, closeAll, visible, receive,
    subscribe(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; },
  };
}

const msg = (e: unknown) => String((e as Error)?.message ?? e).slice(0, 280) || "failed";

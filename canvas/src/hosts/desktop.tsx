/**
 * Ripple's Hermes Desktop host: the `Host` (../host/core.ts) on the desktop plugin SDK. Built by
 * `npm run build:plugin` into ONE readable ESM file, plugin/desktop/plugin.js, importing only
 * `@hermes/plugin-sdk`, `react` and `react/jsx-runtime` (the app's own copies).
 *
 *   ::ripple{doc card}  an assistant message shows the canvas inline (TRANSCRIPT_DIRECTIVE_AREA)
 *   widget              ⌘K "Ripple: open widget": a pane docked right of the chat
 *   split               another widget under the last one, on the same doc
 *   fullscreen          the canvas you talk to, in the main zone; the sidebar, right side and
 *                       status bar fold away and come back when it closes
 *
 * Every pane frames the canvas this plugin's backend serves (plugin/canvas_server.py). Why a plain
 * <iframe> and not <SandboxedFrame>: the canvas is the plugin's own first-party page on loopback,
 * not generated content, and it needs its origin (module scripts, IndexedDB for the room, the token
 * in sessionStorage); SandboxedFrame's opaque origin stops its scripts (measured). The frame is
 * still sandboxed (scripts, same-origin, forms) and gets no mic or camera: the mic is recorded
 * here, in the renderer under the app's grant, and transcribed by the backend.
 */
import { Button, host, PALETTE_AREA, ROUTES_AREA, SIDEBAR_NAV_AREA, STATUSBAR_AREAS, TRANSCRIPT_DIRECTIVE_AREA, type PluginContext } from "@hermes/plugin-sdk";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createCore, type Core, type Host } from "../host/core";
import { frameUrl, parseDirective, type Mode } from "../host/protocol";

const ROUTE = "/ripple";
const SANDBOX = "allow-scripts allow-same-origin allow-forms";
const MAX_AUDIO = 6 << 20; // base64 chars of one push-to-talk clip (~4.5 MB of audio)

type Launch = { origin: string; token: string; session_id: string };

let ctx: PluginContext;
let launch: Promise<Launch> | null = null;
let core: Core | null = null;
/** The package switch turns both halves on at once, but this half loads in the renderer while the
 *  agent half's enable is still a gateway round trip, so the first /launch can meet the backend's
 *  "Plugin not found" gate (measured: a fresh install, switch clicked, inline card asked at once).
 *  Wait that out, bounded; any other failure is real. */
const ENABLE_WAIT_MS = 30_000;
async function fetchLaunch(): Promise<Launch> {
  for (const until = Date.now() + ENABLE_WAIT_MS; ;) {
    try {
      return await ctx.rest<Launch>("/launch");
    } catch (e) {
      if (!/^404\b/.test(String((e as Error)?.message ?? e)) || Date.now() > until) throw e;
      await new Promise((r) => setTimeout(r, 500));
    }
  }
}
const loadLaunch = () => (launch ??= fetchLaunch().catch((e) => { launch = null; throw e; }));
const getCore = async () => (core ??= createCore(desktopHost, (await loadLaunch()).session_id));

const workspaceId = (id: string) => `plugin-workspace:${id}`;
const frames = new Map<string, HTMLIFrameElement>();
const disposers = new Map<string, () => void>();

// ------------------------------------------------------------------ chrome
/** The chrome fullscreen folds, each with how to tell it is on screen. Actions are toggles, so
 *  only what was showing is folded, and exactly that is unfolded on close.
 *  Each read names the core panes its toggle flips. The tree id of the sessions column is `sessions`
 *  in both shells. The right toggle folds the tool panel in the redesigned shell (Overview, files,
 *  review, terminal) and the file tree in the classic one; when nothing is there it OPENS one, so
 *  it must not run on Ripple's own widgets. */
const anyShown = (...ids: string[]) => ids.some((id) => host.paneVisibility?.(id).get() ?? false);
const CHROME: { action: string; showing: () => boolean }[] = [
  { action: "view.toggleSidebar", showing: () => anyShown("sessions", "chat-sidebar") },
  { action: "view.toggleRightSidebar", showing: () => anyShown("portal-overview", "files", "review", "terminal", "file-browser") },
  { action: "view.toggleStatusbar", showing: () => statusbarMounts > 0 || document.documentElement.hasAttribute("data-portal-status-bar") },
];
/** The status bar has no public visibility read. The classic bar mounts its items only while it
 *  shows, so an item that renders nothing counts that. The redesigned shell's bar keeps its frame
 *  and drops the probe item, but marks <html data-portal-status-bar> while open (an app attribute,
 *  not SDK: a missing attribute only leaves the bar unfolded). */
let statusbarMounts = 0;
function StatusbarProbe() {
  useEffect(() => { statusbarMounts++; return () => { statusbarMounts--; }; }, []);
  return null;
}
let folded: string[] = [];

function fullscreen(on: boolean) {
  if (!ctx.runAction) return;
  if (on) {
    if (folded.length) return;
    folded = CHROME.filter((c) => c.showing()).map((c) => c.action).filter((a) => ctx.runAction!(a).ok);
  } else {
    for (const a of folded.splice(0)) ctx.runAction(a);
  }
}

// ------------------------------------------------------------------ mic
let rec: { stream: MediaStream; recorder: MediaRecorder; chunks: Blob[] } | null = null;

const mic: Host["mic"] = {
  async start() {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const recorder = new MediaRecorder(stream);
    rec = { stream, recorder, chunks: [] };
    recorder.ondataavailable = (e) => rec?.chunks.push(e.data);
    recorder.start();
  },
  async stop() {
    const r = rec;
    rec = null;
    if (!r) throw new Error("not listening");
    const done = new Promise<void>((res) => { r.recorder.onstop = () => res(); });
    if (r.recorder.state !== "inactive") r.recorder.stop();
    await done;
    for (const t of r.stream.getTracks()) t.stop();
    const blob = new Blob(r.chunks, { type: r.recorder.mimeType || "audio/webm" });
    const audio = await base64(blob);
    if (audio.length > MAX_AUDIO) throw new Error("that was too long to send; keep a turn under a minute");
    const out = await ctx.rest<{ text?: string; error?: string }>("/transcribe", { method: "POST", body: { audio, mime: blob.type } });
    if (!out?.text) throw new Error(out?.error || "nothing was heard");
    return out.text;
  },
};

const base64 = (b: Blob) => new Promise<string>((res, rej) => {
  const fr = new FileReader();
  fr.onload = () => res(String(fr.result).split(",", 2)[1] ?? "");
  fr.onerror = () => rej(fr.error);
  fr.readAsDataURL(b);
});

// ------------------------------------------------------------------ the Host
const desktopHost: Host = {
  open(pane) {
    if (typeof host.openWorkspace !== "function") return host.navigate(ROUTE); // older app: the page
    const dock = pane.mode === "canvas" ? undefined
      : pane.dock.after ? { pane: workspaceId(pane.dock.after), pos: "bottom" as const }
      : { pane: "workspace", pos: "right" as const };
    disposers.set(pane.id, host.openWorkspace(pane.id, {
      title: pane.mode === "canvas" ? "Ripple" : pane.focus ? `Ripple · ${pane.focus}` : "Ripple widget",
      dock, minWidth: pane.mode === "widget" ? "18rem" : undefined,
      render: () => <PaneView id={pane.id} />,
      onClose: () => { disposers.delete(pane.id); core?.close(pane.id); },
    }));
  },
  close(id) {
    const d = disposers.get(id);
    disposers.delete(id);
    d?.();
  },
  fullscreen,
  mic,
  files: { save: async (name, text) => (await ctx.files.writeText("data", `exports/${name}`, text)).ok },
  notify: (message) => host.notify({ kind: "info", message }),
  post(id, msg) {
    void loadLaunch().then((l) => frames.get(id)?.contentWindow?.postMessage(msg, l.origin));
  },
};

// ------------------------------------------------------------------ views
const S = {
  shell: { display: "flex", flexDirection: "column", height: "100%", minHeight: 0 },
  bar: { display: "flex", gap: 4, alignItems: "center", padding: "2px 6px", borderBottom: "1px solid var(--ui-stroke-secondary)" },
  label: { flex: 1, fontSize: 12, color: "var(--ui-text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  frame: { flex: 1, width: "100%", border: 0, minHeight: 0, display: "block" },
  msg: { padding: 12, fontSize: 12, color: "var(--ui-text-tertiary)" },
} as const;

function useCore(): Core | null {
  const [c, setC] = useState(core);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { if (!c) getCore().then(setC, (e) => setErr(String(e?.message ?? e))); }, [c]);
  useSyncExternalStore((f) => c?.subscribe(f) ?? (() => {}), () => c?.panes().length ?? 0);
  if (err) throw new Error(`Ripple's canvas server did not start: ${err}`);
  return c;
}

/** One framed canvas. Hears only its own frame; tells the core when it is (not) on screen. */
function Frame({ mode, focus, paneId, title }: { mode: Mode; focus?: string; paneId?: string; title: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    loadLaunch().then((l) => live && setSrc(frameUrl(l.origin, l.token, mode, { focus })), (e) => live && setErr(String(e?.message ?? e)));
    return () => { live = false; };
  }, [mode, focus]);
  useEffect(() => {
    const el = ref.current;
    if (!paneId || !el || !core) return;
    const c = core;
    frames.set(paneId, el);
    const onMsg = (ev: MessageEvent) => { if (ev.source === el.contentWindow) void c.receive(paneId, ev.data); };
    window.addEventListener("message", onMsg);
    // On screen = the app says the pane holds its zone's tab AND the zone has a size (ResizeObserver).
    let sized = true;
    const atom = host.paneVisibility?.(workspaceId(paneId));
    const report = () => c.visible(paneId, sized && (atom?.get() ?? true));
    const offAtom = atom?.subscribe(report);
    const ro = new ResizeObserver(([e]) => { sized = e.contentRect.width > 0 && e.contentRect.height > 0; report(); });
    ro.observe(el);
    return () => { frames.delete(paneId); window.removeEventListener("message", onMsg); offAtom?.(); ro.disconnect(); };
  }, [paneId, src]);
  if (err) return <div style={S.msg}>Ripple's canvas server did not start: {err}</div>;
  if (!src) return <div style={S.msg}>Opening Ripple…</div>;
  return <iframe ref={ref} src={src} title={title} sandbox={SANDBOX} style={S.frame} data-ripple-pane={paneId} />;
}

function PaneView({ id }: { id: string }) {
  const c = useCore();
  const pane = c?.panes().find((p) => p.id === id);
  if (!c || !pane) return <div style={S.msg}>Opening Ripple…</div>;
  return (
    <div style={S.shell} data-testid="ripple-pane" data-mode={pane.mode}>
      <div style={S.bar}>
        <span style={S.label}>{pane.mode === "canvas" ? "Ripple · talk to Hermes below" : pane.focus ? `card ${pane.focus}` : "Ripple"}</span>
        {pane.mode === "widget" && <Button variant="ghost" size="xs" title="another widget on the same canvas" onClick={() => c.split()}>Split</Button>}
        <Button variant="ghost" size="xs" title={pane.mode === "canvas" ? "back to the chat" : "the canvas you talk to"}
          onClick={() => c.setFullscreen(pane.mode !== "canvas")}>{pane.mode === "canvas" ? "Exit fullscreen" : "Fullscreen"}</Button>
        <Button variant="ghost" size="xs" title="close (Esc)" onClick={() => c.close(id)}>Close</Button>
      </div>
      <Frame mode={pane.mode} focus={pane.focus} paneId={id} title={pane.mode === "canvas" ? "Ripple canvas" : "Ripple widget"} />
    </div>
  );
}

/** `::ripple{doc="…" card="…"}` in an assistant message. */
function InlineCard({ attrs }: { attrs: unknown }) {
  const a = parseDirective(attrs);
  const c = useCore();
  if (!a) return null; // model output: garbage renders nothing
  if (c && a.doc && a.doc !== c.doc) return <div style={S.msg}>That Ripple canvas ({a.doc}) is not open here.</div>;
  return (
    <div style={{ ...S.shell, height: 280, border: "1px solid var(--ui-stroke-secondary)" }} data-testid="ripple-inline">
      <div style={S.bar}>
        <span style={S.label}>{a.card ? `Ripple · card ${a.card}` : "Ripple"}</span>
        <Button variant="ghost" size="xs" onClick={() => c?.openWidget(a.card)}>Open widget</Button>
        <Button variant="ghost" size="xs" onClick={() => c?.setFullscreen(true)}>Fullscreen</Button>
      </div>
      <Frame mode="widget" focus={a.card} title="Ripple card" />
    </div>
  );
}

/** Older desktops (no openWorkspace): the fullscreen canvas as a page. */
function RipplePage() {
  useEffect(() => { fullscreen(true); return () => fullscreen(false); }, []);
  return <div style={S.shell}><Frame mode="canvas" title="Ripple canvas" /></div>;
}

// ------------------------------------------------------------------ events
/** A canvas turn the backend could not deliver itself → the chat on screen, once. With no chat on
 *  screen (the fullscreen canvas) say what would let it through. */
const sent = new Set<string>();
const UNDELIVERED = {
  ungranted: "Ripple can't start a turn without a chat on screen until you allow it: run "
    + "`hermes config set plugins.entries.ripple.allow_gateway_injection true`, or talk from a chat beside the canvas.",
  unbound: "Ripple has no chat yet: open a chat beside the canvas and talk there once.",
};
function sendTurn({ payload }: { payload?: Record<string, unknown> }) {
  const id = String(payload?.id ?? ""), text = payload?.text;
  if (typeof text !== "string" || !text || payload?.delivered || sent.has(id) || !core?.panes().length) return;
  sent.add(id);
  if (host.composer.submit(null, text)) return;
  host.notify({ kind: "warning", message: payload?.reason === "ungranted" ? UNDELIVERED.ungranted : UNDELIVERED.unbound });
}

const withCore = (f: (c: Core) => unknown) => () => void getCore().then(f, (e) => host.notify({ kind: "error", message: `Ripple could not open: ${e?.message ?? e}` }));
const str = (v: unknown) => (typeof v === "string" ? v : undefined);

export default {
  id: "ripple",
  name: "Ripple",
  defaultEnabled: false,
  register(c: PluginContext) {
    ctx = c;
    c.registerMany([
      { id: "directive", area: TRANSCRIPT_DIRECTIVE_AREA, data: { name: "ripple", render: ({ attrs }: { attrs: unknown }) => <InlineCard attrs={attrs} /> } },
      { id: "page", area: ROUTES_AREA, data: { path: ROUTE }, render: () => <RipplePage /> },
      { id: "statusbar-probe", area: STATUSBAR_AREAS.right, render: () => <StatusbarProbe /> },
      { id: "nav", area: SIDEBAR_NAV_AREA, data: { path: ROUTE, label: "Ripple", codicon: "symbol-event" } },
      { id: "open", area: PALETTE_AREA, data: { id: "ripple.open", label: "Ripple: open widget", keywords: ["ripple", "canvas", "widget"], run: withCore((k) => k.openWidget()) } },
      { id: "split", area: PALETTE_AREA, data: { id: "ripple.split", label: "Ripple: split widget", keywords: ["ripple", "split"], run: withCore((k) => k.split()) } },
      { id: "full", area: PALETTE_AREA, data: { id: "ripple.fullscreen", label: "Ripple: fullscreen canvas", keywords: ["ripple", "canvas", "talk"], run: withCore((k) => k.setFullscreen(true)) } },
      { id: "close", area: PALETTE_AREA, data: { id: "ripple.close", label: "Ripple: close", keywords: ["ripple"], run: withCore((k) => k.closeAll()) } },
    ]);
    // The agent's ripple_open / ripple_split / ripple_close tools, and canvas turns.
    c.onEvent("plugin.ripple.open", ({ payload }) => withCore((k) => (payload?.mode === "canvas" ? k.setFullscreen(true) : k.openWidget(str(payload?.focus))))());
    c.onEvent("plugin.ripple.split", ({ payload }) => withCore((k) => {
      const ids = Array.isArray(payload?.card_ids) ? payload.card_ids : [undefined];
      for (const card of ids) k.split(str(card));
    })());
    c.onEvent("plugin.ripple.close", () => core?.closeAll());
    c.onEvent("plugin.ripple.turn", sendTurn);
    c.onDispose(() => { core?.closeAll(); core = null; launch = null; });
  },
};

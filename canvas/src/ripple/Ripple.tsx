/**
 * <Ripple mode="dock" | "canvas" roomLink? />: one object, two sizes.
 *
 * One room per Ripple: the transport, the LoroDoc and the `Room` are opened once
 * (`openRoom`) and both sizes render them. The canvas stays mounted while
 * docked (inert and invisible, so the owner's agent bridge and presence keep
 * running); the dock is drawn over it. Switching size is a continuous zoom on
 * one clock: the stage's clip grows from the dock's rect to the full stage while
 * the React Flow viewport zooms out from the cards the dock was showing to the
 * whole board, and the reverse for "zoom into card". No page swap, no reload.
 *
 * Host integration (Dash): Dash opens Ripple as a stage link served by bin/ripple-review; events
 * reach the agent through that server (`onRippleEvent` → /api/events, see ./served.ts), and
 * `fit` makes the dock fill the stage, which Dash does not resize. For a native host that
 * listens (Dash's ArtifactStage sets no onMessage today), size changes and Ripple events are
 * also posted to `window.ReactNativeWebView` when present ({ripple: "mode", mode} and
 * {ripple: "event", event}); a native host injects events into the page with
 * `window.postMessage({ripple: "event", event}, location.origin)` (same window
 * and origin only), an embedding React host with `handle.ingest(raw)`.
 * No React Native import: RN stays an optional peer of the package.
 */
import { ReactFlowProvider, useReactFlow } from "@xyflow/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RoomApp } from "../app/App";
import { ui } from "../app/ui";
import { openRoom, type BootOptions, type RoomBoot } from "./boot";
import { Dock, dockCards } from "./Dock";
import type { Sequencer } from "@ripple/review/events";
import { applyRippleEvent, declareEvent, gateEvent, rippleSequencer, type Applied, type Envelope } from "./events";
import { bbox, clipInset, ease, expandTarget, lerpViewport, TRANSITION_MS, viewportFor, type Rect, type Viewport } from "./zoom";

export type RippleMode = "dock" | "canvas";

export type RippleHandle = {
  mode(): RippleMode;
  expand(): Promise<void>;
  collapse(cardId?: string): Promise<void>;
  /** Apply a Ripple event (`ripple.review/v1` envelope; untrusted input, parsed at the boundary). */
  ingest(raw: unknown): Promise<Applied>;
  boot: RoomBoot;
};

export type RippleProps = {
  /** Size to show. Changing it animates; `onModeChange` reports user-driven changes. */
  mode?: RippleMode;
  /** Invite link (`…#<secret>`): join that room. Absent (and no `boot`): create one. */
  roomLink?: string;
  /** Already-opened room (wins over roomLink/options). */
  boot?: RoomBoot;
  options?: Omit<BootOptions, "roomLink">;
  onModeChange?: (mode: RippleMode) => void;
  /** Card the dock shows first (a split widget's card: `?focus=<cardId>`). */
  focus?: string;
  /** Every Ripple event the dock produces (declare, gate), for the host's agent queue. */
  onRippleEvent?: (e: Envelope) => void;
  /** Sequencer for those events (session id, device, generation). Default: room id + this tab's peer. */
  sequencer?: Sequencer;
  /** Fill the host's viewport when docked (Dash's stage: the WebView is the whole stage and is not resized). */
  fit?: boolean;
  onReady?: (h: RippleHandle) => void;
  /** Canvas test hooks (window.__room, window.__ripple). */
  test?: boolean;
  cull?: boolean | null;
};

type NativeBridge = { postMessage(s: string): void };
const native = () => (globalThis as unknown as { ReactNativeWebView?: NativeBridge }).ReactNativeWebView;

export function Ripple(props: RippleProps) {
  const [boot, setBoot] = useState<RoomBoot | null>(props.boot ?? null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (props.boot) { setBoot(props.boot); return; }
    let dead = false;
    openRoom({ ...props.options, roomLink: props.roomLink }).then((b) => { if (!dead) setBoot(b); }, (e) => setErr(String(e?.message ?? e)));
    return () => { dead = true; };
    // the room is opened once per link; options are read at open time
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.boot, props.roomLink]);
  if (err) return <div className="ripple-error" role="alert">Ripple could not open the room: {err}</div>;
  if (!boot) return <div className="ripple-loading" data-testid="ripple-loading">joining…</div>;
  return (
    <ReactFlowProvider>
      <Sized {...props} boot={boot} />
    </ReactFlowProvider>
  );
}

type Anim = { dir: "out" | "in"; cardId?: string; resolve: () => void };

function Sized(props: RippleProps & { boot: RoomBoot }) {
  const { boot } = props;
  const rf = useReactFlow();
  const [mode, setMode] = useState<RippleMode>(props.mode ?? "canvas");
  const [anim, setAnim] = useState<Anim | null>(null);
  const [focusId, setFocusId] = useState<string | null>(props.focus ?? null);
  const [status, setStatus] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const busy = useRef(false);
  const seq = useMemo(() => props.sequencer ?? rippleSequencer(boot.transport.roomId || "room", `${/Android|iPhone/.test(navigator.userAgent) ? "phone" : "web"}-${boot.me.peerId}`.slice(0, 64)), [boot, props.sequencer]);

  const announce = useCallback((m: RippleMode) => {
    props.onModeChange?.(m);
    native()?.postMessage(JSON.stringify({ ripple: "mode", mode: m }));
  }, [props.onModeChange]);

  // ------------------------------------------------------------ geometry
  const rects = useCallback(() => {
    const r = root.current!.getBoundingClientRect();
    const d = dock.current?.getBoundingClientRect();
    const full: Rect = { x: 0, y: 0, w: r.width, h: r.height };
    const dockR: Rect = d ? { x: d.left - r.left, y: d.top - r.top, w: d.width, h: d.height } : { x: 0, y: r.height - 200, w: r.width, h: 200 };
    return { full, dockR };
  }, []);

  const run = useCallback((from: Viewport, sFrom: Rect, to: Viewport, sTo: Rect, clip: (e: number) => string, dockOpacity: (e: number) => number, done: () => void) => {
    const t0 = performance.now();
    const st = stage.current!, dk = dock.current;
    const frame = (now: number) => {
      const t = Math.min(1, (now - t0) / TRANSITION_MS);
      const e = ease(t);
      st.style.clipPath = clip(e);
      void rf.setViewport(lerpViewport(from, sFrom, to, sTo, e));
      if (dk) dk.style.opacity = String(dockOpacity(e));
      if (t < 1) requestAnimationFrame(frame);
      else done();
    };
    requestAnimationFrame(frame);
  }, [rf]);

  // ------------------------------------------------------------ dock → canvas
  const expand = useCallback(() => new Promise<void>((resolve) => {
    if (modeRef.current === "canvas" || busy.current) return resolve();
    busy.current = true;
    setAnim({ dir: "out", resolve });
  }), []);

  // ------------------------------------------------------------ canvas → dock ("zoom into card")
  const collapse = useCallback((cardId?: string) => new Promise<void>((resolve) => {
    if (modeRef.current === "dock" || busy.current) return resolve();
    const sel = rf.getNodes().filter((n) => n.selected).map((n) => n.id);
    const phase = boot.room.phase();
    const id = cardId ?? sel[0] ?? dockCards(boot.room.cards(), phase)[0]?.id;
    busy.current = true;
    setAnim({ dir: "in", cardId: id, resolve });
  }), [rf, boot]);

  // runs after the render that mounted the dock (in) / made the stage visible (out)
  useEffect(() => {
    if (!anim) return;
    const { full, dockR } = rects();
    const finish = (m: RippleMode) => {
      stage.current!.style.clipPath = m === "canvas" ? "" : clipInset(dockR, full.w, full.h, 0);
      if (dock.current) dock.current.style.opacity = "";
      setMode(m);
      setAnim(null);
      busy.current = false;
      announce(m);
      anim.resolve();
    };
    if (anim.dir === "out") {
      const focus = dockCards(boot.room.cards(), boot.room.phase(), focusId)[0] ?? null;
      const board = bbox([...boot.room.cards().values()].filter((c) => c.state !== "folded"));
      const from = focus ? viewportFor(focus, dockR, 0.05) : rf.getViewport(); // = the parked viewport
      const to = expandTarget(board, focus, full, from);
      void rf.setViewport(from);
      run(from, dockR, to, full, (e) => clipInset(dockR, full.w, full.h, e), (e) => Math.max(0, 1 - e * 2.2), () => { setFocusId(null); finish("canvas"); });
    } else {
      const card = anim.cardId ? boot.room.card(anim.cardId) : undefined;
      const from = rf.getViewport();
      const to = card ? viewportFor(card, dockR, 0.05) : { ...from, zoom: from.zoom * 2 };
      setFocusId(card?.id ?? null);
      run(from, full, to, dockR, (e) => clipInset(dockR, full.w, full.h, 1 - e), (e) => Math.max(0, e * 2.2 - 1.2), () => finish("dock"));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anim]);

  // controlled mode prop: act only when the prop itself changes (a user-driven expand must not snap back)
  const lastPropMode = useRef(props.mode);
  useEffect(() => {
    if (props.mode === lastPropMode.current) return;
    lastPropMode.current = props.mode;
    if (!props.mode || props.mode === modeRef.current) return;
    void (props.mode === "canvas" ? expand() : collapse());
  }, [props.mode, expand, collapse]);

  // While docked, the (hidden) canvas is parked exactly behind the dock: clipped to its rect and
  // zoomed onto the cards it lists. Expanding then starts from what the dock shows, with no jump.
  useEffect(() => {
    if (mode !== "dock" || anim) return;
    let raf = 0;
    const apply = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (busy.current) return;
        const { full, dockR } = rects();
        if (stage.current) stage.current.style.clipPath = clipInset(dockR, full.w, full.h, 0);
        // the docked node: the dock's first card (focus, else newest) fitted into the dock
        const focus = dockCards(boot.room.cards(), boot.room.phase(), focusId)[0];
        if (focus) void rf.setViewport(viewportFor(focus, dockR, 0.05));
      });
    };
    apply();
    const ro = new ResizeObserver(apply);
    if (root.current) ro.observe(root.current);
    if (dock.current) ro.observe(dock.current);
    const off = boot.room.subscribe(apply);
    return () => { ro.disconnect(); off(); cancelAnimationFrame(raf); };
  }, [mode, anim, rects, boot, focusId, rf]);

  // ------------------------------------------------------------ Ripple events
  const ingest = useCallback(async (raw: unknown): Promise<Applied> => {
    const r = await applyRippleEvent({ room: boot.room, transport: boot.transport, me: boot.me, agent: boot.agent }, raw);
    setStatus(r.ok ? null : r.error);
    if (r.ok && r.effect === "focus" && r.cardId) {
      const c = boot.room.card(r.cardId);
      if (c && modeRef.current === "dock") setFocusId(c.id);
      else if (c) void rf.fitBounds({ x: c.x, y: c.y, width: c.w, height: c.h }, { padding: 0.5, duration: 250 });
    }
    return r;
  }, [boot, rf]);

  const emit = useCallback(async (env: Envelope) => {
    const r = await ingest(env);
    if (r.ok) {
      props.onRippleEvent?.(env);
      native()?.postMessage(JSON.stringify({ ripple: "event", event: env }));
    }
    return r;
  }, [ingest, props.onRippleEvent]);

  useEffect(() => {
    const onMsg = (ev: MessageEvent) => {
      // only this window may speak (a native WebView injects into the page itself); a framing page
      // must not be able to forge the owner's gate/declare. Embedding hosts use the handle (onReady).
      if (ev.source !== window || ev.origin !== location.origin) return;
      const d = ev.data as { ripple?: unknown; event?: unknown } | null;
      if (!d || typeof d !== "object" || d.ripple !== "event") return;
      void ingest(d.event);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, [ingest]);

  const handle = useMemo<RippleHandle>(() => ({ mode: () => modeRef.current, expand, collapse, ingest, boot }), [expand, collapse, ingest, boot]);
  useEffect(() => { props.onReady?.(handle); }, [handle]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!props.test) return;
    (window as unknown as Record<string, unknown>).__ripple = { ...handle, room: boot.room, transport: boot.transport, doc: boot.room.doc, ui, seq };
  }, [props.test, handle, boot, seq]);

  const showDock = mode === "dock" || !!anim;
  const hidden = mode === "dock" && !anim;
  return (
    <div ref={root} className={`ripple ripple--${mode}${anim ? ` ripple--anim-${anim.dir}` : ""}${props.fit ? " ripple--fit" : ""}`} data-testid="ripple" data-mode={mode} data-anim={anim?.dir ?? ""}>
      <div ref={stage} className="ripple-stage" data-testid="ripple-stage" aria-hidden={hidden || undefined}>
        <RoomApp room={boot.room} transport={boot.transport} me={boot.me} agent={boot.agent} cull={props.cull ?? null} test={!!props.test}
          hidden={hidden} collapse={(id) => void collapse(id)} apps={boot.apps} inviteLink={boot.inviteLink?.(location.origin + location.pathname + location.search)} />
      </div>
      {showDock && (
        <div ref={dock} className="ripple-dock">
          <Dock boot={boot} focusId={focusId} status={status} onExpand={() => void expand()}
            onDeclare={(capture, text) => void emit(declareEvent(seq, capture, text))}
            onGate={(id, pick) => void emit(gateEvent(seq, id, pick))} />
        </div>
      )}
    </div>
  );
}

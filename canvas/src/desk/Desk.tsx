import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  activeWorkspace, bind, keymap, LAYOUTS, onScreen, reduce, resolve, screenToWorld, TITLEBAR, worldToScreen, zoomAt,
  type Board, type Camera, type Command, type Placement, type Win,
} from "@kvnloo/canvas-wm";
import { withT } from "@ripple/web/auth";
import { loadPyramid, paint, TileCache } from "./tiles";
import type { Pyramid } from "./pyramid";
import type { Store } from "./store";
import { WindowBody } from "./windows";
import { DemoBus, DemoStrip } from "./demo";
import "./desk.css";

/** A camera move longer than this many ms is a tween; panning and wheel zoom set the camera directly. */
const TWEEN_MS = 380;
const ease = (t: number) => 1 - (1 - t) ** 3;
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const isView = (c: Command) => c.t === "view" || c.t === "camera";

export interface DeskApi {
  board(): Board;
  camera(): Camera;
  dispatch(c: Command): void;
  cache: TileCache;
  stats(): { drawn: number; missing: number; frames: number };
}

export function Desk({ initial, store, test }: { initial: Board; store: Store; test: boolean }) {
  const [board, setBoard] = useState(initial);
  const boardRef = useRef(initial);
  const cam = useRef<Camera>(initial.camera);
  const host = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const vp = useRef({ w: 1440, h: 900 });
  const dirty = useRef(true);
  const tween = useRef<{ from: Camera; to: Camera; t0: number } | null>(null);
  const pyramids = useRef(new Map<string, Pyramid | "loading" | "error">());
  const cache = useMemo(() => new TileCache(), []);
  const frames = useRef({ drawn: 0, missing: 0, frames: 0 });
  const km = useMemo(() => keymap(), []);
  const saveTimer = useRef(0);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");
  const [help, setHelp] = useState(false);
  const [ready, setReady] = useState(0); // bumps when a pyramid descriptor arrives (the canvas repaints)

  const bus = useMemo(() => new DemoBus(), []);
  const placements = useMemo(() => resolve(board), [board]);
  const ws = activeWorkspace(board);
  // the windows of the active workspace that speak ripple.demo/v1: the Demo Control Strip drives exactly these
  const demoIds = useMemo(() => ws.order.filter((id) => board.windows[id]?.props?.demo), [ws, board.windows]);

  const persist = useCallback(() => {
    setSaveState("saving");
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      store.save({ ...boardRef.current, camera: cam.current }).then(() => setSaveState("saved"), () => setSaveState("error"));
    }, 400);
  }, [store]);

  const dispatch = useCallback((c: Command) => {
    const cur = { ...boardRef.current, camera: cam.current };
    const next = reduce(cur, c, { viewport: vp.current });
    if (isView(c) && !reduced()) {
      tween.current = { from: cam.current, to: next.camera, t0: performance.now() };
    } else {
      cam.current = next.camera;
    }
    const keep = tween.current ? { ...next, camera: cam.current } : next;
    boardRef.current = keep;
    setBoard(keep);
    dirty.current = true;
    persist();
  }, [persist]);

  // descriptors: tiny, so every dzi window's is loaded up front; tiles are not
  useEffect(() => {
    for (const w of Object.values(board.windows)) {
      if (w.kind !== "dzi" || !w.src || pyramids.current.has(w.src)) continue;
      const src = w.src;
      pyramids.current.set(src, "loading");
      loadPyramid(src).then(
        (p) => { pyramids.current.set(src, p); setReady((n) => n + 1); dirty.current = true; },
        () => { pyramids.current.set(src, "error"); setReady((n) => n + 1); },
      );
    }
  }, [board.windows]);

  // the frame loop: camera -> world transform, tile canvas, play/pause. React is not in this path.
  useEffect(() => {
    cache.onTile = () => { dirty.current = true; };
    const el = host.current!;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      vp.current = { w: r.width, h: r.height };
      dirty.current = true;
    });
    ro.observe(el);
    let raf = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const t = tween.current;
      if (t) {
        const k = Math.min(1, (now - t.t0) / TWEEN_MS), e = ease(k);
        // zoom interpolates in log space so the move feels even
        const z = Math.exp(Math.log(t.from.zoom) + (Math.log(t.to.zoom) - Math.log(t.from.zoom)) * e);
        cam.current = { zoom: z, x: t.from.x + (t.to.x - t.from.x) * e, y: t.from.y + (t.to.y - t.from.y) * e };
        if (k >= 1) { cam.current = t.to; tween.current = null; boardRef.current = { ...boardRef.current, camera: t.to }; persist(); }
        dirty.current = true;
      }
      if (!dirty.current) return;
      dirty.current = false;
      const c = cam.current, v = vp.current, dpr = Math.min(2, window.devicePixelRatio || 1);
      world.current!.style.transform = `scale(${c.zoom}) translate(${-c.x}px, ${-c.y}px)`;
      const cv = canvas.current!;
      if (cv.width !== Math.round(v.w * dpr) || cv.height !== Math.round(v.h * dpr)) { cv.width = Math.round(v.w * dpr); cv.height = Math.round(v.h * dpr); }
      const ctx = cv.getContext("2d")!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, v.w, v.h);
      const jobs = [];
      for (const { placements } of resolve(boardRef.current)) {
        for (const p of placements) {
          const w = boardRef.current.windows[p.id];
          if (!w || w.kind !== "dzi" || !w.src || !p.visible) continue;
          const py = pyramids.current.get(w.src);
          if (!py || typeof py === "string" || !onScreen(c, v, p.rect)) continue;
          const a = worldToScreen(c, p.rect.x, p.rect.y);
          jobs.push({ pyramid: py, rect: { x: a.x, y: a.y + TITLEBAR * c.zoom, w: p.rect.w * c.zoom, h: (p.rect.h - TITLEBAR) * c.zoom }, clip: { x: 0, y: 0, w: v.w, h: v.h } });
        }
      }
      const r = paint(ctx, cache, jobs, dpr);
      cache.want(r.want);
      frames.current = { drawn: r.drawn, missing: r.missing, frames: frames.current.frames + 1 };
      // only on-screen video plays; the rest sit on their poster
      for (const vid of el.querySelectorAll<HTMLVideoElement>("video[data-win]")) {
        const p = findPlacement(boardRef.current, vid.dataset.win!);
        const show = !!p && p.visible && onScreen(c, v, p.rect);
        if (show && vid.paused && vid.dataset.want !== "0") vid.play().catch(() => {});
        else if (!show && !vid.paused) vid.pause();
      }
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [cache, persist]);

  // repaint when the layout changes
  useEffect(() => { dirty.current = true; }, [board, ready]);

  // keyboard
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea,[contenteditable]")) return;
      if (e.key === "?" ) { setHelp((h) => !h); return; }
      const c = bind(km, { code: e.code, alt: e.altKey, ctrl: e.ctrlKey, shift: e.shiftKey, meta: e.metaKey });
      if (!c) return;
      e.preventDefault();
      dispatch(c);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [km, dispatch]);

  // pointer: drag pans, wheel zooms (or pans on a trackpad), two fingers pinch
  useEffect(() => {
    const el = host.current!;
    const pts = new Map<number, { x: number; y: number }>();
    let moved = 0, pinch = 0, downAt = { x: 0, y: 0 };
    const rel = (e: { clientX: number; clientY: number }) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const set = (c: Camera) => { tween.current = null; cam.current = c; boardRef.current = { ...boardRef.current, camera: c }; dirty.current = true; persist(); };
    const down = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("[data-chrome]")) return;
      el.setPointerCapture(e.pointerId);
      el.classList.add("is-dragging"); // shields iframes so a pan that crosses one keeps its pointer
      pts.set(e.pointerId, rel(e));
      downAt = rel(e); moved = 0;
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a!.x - b!.x, a!.y - b!.y); }
    };
    const move = (e: PointerEvent) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const n = rel(e);
      if (pts.size === 1) {
        moved += Math.abs(n.x - p.x) + Math.abs(n.y - p.y);
        const c = cam.current;
        set({ ...c, x: c.x - (n.x - p.x) / c.zoom, y: c.y - (n.y - p.y) / c.zoom });
      } else if (pts.size === 2) {
        const other = [...pts.entries()].find(([id]) => id !== e.pointerId)![1];
        pts.set(e.pointerId, n);
        const d = Math.hypot(n.x - other.x, n.y - other.y);
        if (pinch > 0) set(zoomAt(cam.current, d / pinch, (n.x + other.x) / 2, (n.y + other.y) / 2));
        pinch = d;
        return;
      }
      pts.set(e.pointerId, n);
    };
    const up = (e: PointerEvent) => {
      if (pts.size === 1 && moved < 5) {
        // a click: focus the window under the pointer
        const w = screenToWorld(cam.current, downAt.x, downAt.y);
        const hit = [...resolve(boardRef.current)].flatMap((r) => r.placements).reverse().find((p) => p.visible && w.x >= p.rect.x && w.x <= p.rect.x + p.rect.w && w.y >= p.rect.y && w.y <= p.rect.y + p.rect.h);
        if (hit) dispatch({ t: "focus", to: { id: hit.id } });
      }
      pts.delete(e.pointerId); pinch = 0;
      if (pts.size === 0) el.classList.remove("is-dragging");
    };
    const wheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest("[data-scroll]")) return;
      e.preventDefault();
      const r = rel(e), c = cam.current;
      const mouseWheel = e.deltaMode === 1 || (e.deltaX === 0 && Number.isInteger(e.deltaY) && Math.abs(e.deltaY) >= 40);
      if (e.ctrlKey || e.metaKey || mouseWheel) set(zoomAt(c, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), r.x, r.y));
      else set({ ...c, x: c.x + e.deltaX / c.zoom, y: c.y + e.deltaY / c.zoom });
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); el.removeEventListener("wheel", wheel);
    };
  }, [dispatch, persist]);

  // a click inside an iframe never reaches the desk, but the desk window blurs and the iframe becomes the active element:
  // that is the focus event for embedded pages
  useEffect(() => {
    const onBlur = () => requestAnimationFrame(() => {
      const a = document.activeElement;
      const id = a instanceof HTMLIFrameElement ? a.closest<HTMLElement>("[data-win]")?.dataset.win : undefined;
      if (id && activeWorkspace(boardRef.current).focus !== id) dispatch({ t: "focus", to: { id } });
    });
    window.addEventListener("blur", onBlur);
    return () => window.removeEventListener("blur", onBlur);
  }, [dispatch]);

  useEffect(() => {
    if (!test) return;
    const api: DeskApi = { board: () => ({ ...boardRef.current, camera: cam.current }), camera: () => cam.current, dispatch, cache, stats: () => frames.current };
    (window as unknown as { __desk: DeskApi }).__desk = api;
  }, [test, dispatch, cache]);

  // flush a pending save before the page goes away
  useEffect(() => {
    const flush = () => { if (saveTimer.current) { window.clearTimeout(saveTimer.current); void store.save({ ...boardRef.current, camera: cam.current }); } };
    window.addEventListener("pagehide", flush);
    return () => window.removeEventListener("pagehide", flush);
  }, [store]);

  return (
    <div className="dk" ref={host} data-testid="desk" data-board={board.id}>
      <canvas className="dk-tiles" ref={canvas} data-testid="desk-tiles" />
      <div className="dk-world" ref={world}>
        {placements.map(({ ws: w, placements: ps }) => (
          <section key={w.id} className={`dk-ws${w.id === board.active ? " is-active" : ""}`} data-ws={w.id} data-kind={w.kind}
            style={{ left: w.frame.x, top: w.frame.y, width: w.frame.w, height: w.frame.h }}>
            <header className="dk-ws-title"><b>{w.name}</b> <i>{w.kind}</i> <span>{w.layout}</span></header>
            {ps.map((p) => <WindowView key={p.id} bus={bus} p={p} win={board.windows[p.id]!} focused={w.id === board.active && w.focus === p.id} offset={w.frame} onClose={() => dispatch({ t: "close", id: p.id })} onFocus={() => dispatch({ t: "focus", to: { id: p.id } })} />)}
          </section>
        ))}
      </div>
      <nav className="dk-bar" data-chrome>
        <span className="dk-board" title={board.id}>{board.name}</span>
        <span className="dk-tabs">
          {board.workspaces.map((w, i) => (
            <button key={w.id} className={w.id === board.active ? "on" : ""} data-testid={`ws-${w.id}`} onClick={() => { dispatch({ t: "goto", ws: i + 1 }); dispatch({ t: "view", to: "workspace" }); }}>{w.name}</button>
          ))}
        </span>
        <span className="dk-tools">
          <select aria-label="layout" value={ws.layout} onChange={(e) => dispatch({ t: "layout", to: e.target.value as (typeof LAYOUTS)[number] })}>{LAYOUTS.map((l) => <option key={l}>{l}</option>)}</select>
          <button onClick={() => dispatch({ t: "view", to: "overview" })} data-testid="overview" title="Alt+O">overview</button>
          <button onClick={() => dispatch({ t: "view", to: "window" })} title="Alt+F">fit window</button>
          <button onClick={() => setHelp((h) => !h)} aria-label="keys">?</button>
          <em data-testid="save" data-state={saveState}>{saveState}</em>
        </span>
      </nav>
      {demoIds.length > 0 && <DemoStrip bus={bus} ids={demoIds} titles={Object.fromEntries(demoIds.map((i) => [i, board.windows[i]!.title.replace(/^Pretotype \d: /, "")]))} />}
      {help && <aside className="dk-help" data-chrome><pre>{HELP}</pre></aside>}
    </div>
  );
}

const HELP = `Alt+h/j/k/l or arrows  focus      Alt+Shift+…  move window
Alt+Ctrl+…             resize     Alt+1..9     workspace
Alt+Shift+1..9         send to    Alt+[ ]      prev / next
Alt+T  next layout    Alt+Enter  make master
Alt+Shift+Space float  Alt+Shift+Q close
Alt+F  fit window     Alt+W fit workspace   Alt+O overview
Alt+= / Alt+-  zoom   drag = pan   wheel = zoom   pinch = zoom`;

function findPlacement(b: Board, id: string): Placement | undefined {
  for (const { placements } of resolve(b)) { const p = placements.find((x) => x.id === id); if (p) return p; }
  return undefined;
}

function WindowView({ p, win, bus, focused, offset, onClose, onFocus }: { bus: DemoBus; p: Placement; win: Win; focused: boolean; offset: { x: number; y: number }; onClose: () => void; onFocus: () => void }) {
  const r = p.rect;
  return (
    <article className={`dk-win${focused ? " is-focus" : ""}${p.visible ? "" : " is-hidden"}${p.titlebarOnly ? " is-bar" : ""}`} data-win={win.id} data-kind={win.kind}
      style={{ left: r.x - offset.x, top: r.y - offset.y, width: r.w, height: r.h }}>
      <header className="dk-win-bar" onPointerDown={onFocus} data-chrome>
        <span>{p.tab ? `${p.tab.index + 1}/${p.tab.count} ` : ""}{win.title}</span>
        <small>{win.kind}</small>
        <button aria-label={`close ${win.title}`} onPointerDown={(e) => e.stopPropagation()} onClick={onClose}>×</button>
      </header>
      {!p.titlebarOnly && <div className="dk-win-body"><WindowBody win={win} bus={bus} src={win.src ? srcOf(win.src) : undefined} /></div>}
    </article>
  );
}

/** Same-origin media cannot carry a header (video/img/iframe): they take the token in the query. */
const srcOf = (s: string) => withT(s);

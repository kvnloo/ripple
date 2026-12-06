import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  activeWorkspace, bind, keymap, LAYOUTS, newBoard, onScreen, reduce, resolve, screenToWorld, TITLEBAR, worldToScreen, zoomAt,
  type Board, type Camera, type Command, type Placement, type Win,
} from "@kvnloo/canvas-wm";
import { withT } from "@ripple/web/auth";
import { loadPyramid, paint, TileCache } from "./tiles";
import type { Pyramid } from "./pyramid";
import type { Store } from "./store";
import { WindowBody } from "./windows";
import { DemoBus } from "./demo";
import { ModeBar } from "./modes";
import { InkLayer, emitReview, loadMarks, saveMarks } from "./review";
import { Launcher, Minimap, Palette, Prompt, WorkspaceForm, type LaunchInput, type WsFormValue } from "./chrome";
import {
  addInk, centreOn, clearInk, duplicateBoard, FIT, guessKind, makeWin, panView, pickEvent, rememberView, renameBoard, restoreView,
  togglePick, uniqueId, zoomView, type Action, type Hit, type Marks, type OverviewMemo, type PickKind, type View,
} from "./ops";
import { SEEDS } from "./seeds";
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
  views(): Record<string, View>;
}

type Dialog =
  | { t: "board-new" } | { t: "board-rename" } | { t: "board-delete" }
  | { t: "ws-new" } | { t: "ws-edit" }
  | { t: "launch"; init?: Partial<LaunchInput> }
  | { t: "palette" };

const go = (id: string) => { const q = new URLSearchParams(location.search); q.set("board", id); location.search = q.toString(); };

export function Desk({ initial, store, test }: { initial: Board; store: Store; test: boolean }) {
  const [board, setBoard] = useState(initial);
  const boardRef = useRef(initial);
  const cam = useRef<Camera>(initial.camera);
  const host = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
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
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [boards, setBoards] = useState<{ id: string; name: string }[]>([]);
  const [mini, setMini] = useState(true);
  const [camView, setCamView] = useState<Camera>(initial.camera);
  const [notice, setNotice] = useState("");

  // review state: per-window image views (compare lock), picks and ink
  const views = useRef<Record<string, View>>({});
  const [lock, setLockState] = useState(true);
  const lockRef = useRef(true);
  const [marks, setMarks] = useState<Marks>(() => loadMarks(initial.id));
  const [ink, setInk] = useState(false);

  const bus = useMemo(() => new DemoBus(), []);
  const placements = useMemo(() => resolve(board), [board]);
  const ws = activeWorkspace(board);

  const persist = useCallback(() => {
    setSaveState("saving");
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      store.save({ ...boardRef.current, camera: cam.current }).then(() => setSaveState("saved"), () => setSaveState("error"));
    }, 400);
  }, [store]);

  const commit = useCallback((next: Board, animate: boolean) => {
    if (animate && !reduced()) tween.current = { from: cam.current, to: next.camera, t0: performance.now() };
    else { tween.current = null; cam.current = next.camera; }
    const keep = tween.current ? { ...next, camera: cam.current } : next;
    boardRef.current = keep;
    setBoard(keep);
    dirty.current = true;
    persist();
  }, [persist]);

  const dispatch = useCallback((c: Command) => {
    const cur = { ...boardRef.current, camera: cam.current };
    const next = reduce(cur, c, { viewport: vp.current });
    commit(next, isView(c));
  }, [commit]);

  const dispatchAll = useCallback((cs: Command[]) => {
    let cur = { ...boardRef.current, camera: cam.current };
    for (const c of cs) cur = reduce(cur, c, { viewport: vp.current });
    commit(cur, cs.some(isView));
  }, [commit]);

  useEffect(() => { void store.list().then((l) => setBoards([...l, ...Object.keys(SEEDS).filter((id) => !l.some((x) => x.id === id)).map((id) => ({ id, name: id }))]), () => {}); }, [store, board.id, board.name]);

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
      // fits and the minimap use the space above the dock, so a fitted window is never behind a toolbar
      vp.current = { w: r.width, h: Math.max(200, r.height - (dock.current?.offsetHeight ?? 0)) };
      dirty.current = true;
    });
    ro.observe(el);
    if (dock.current) ro.observe(dock.current);
    let raf = 0, lastMini = 0;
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
      if (now - lastMini > 80) { lastMini = now; setCamView(c); }
      world.current!.style.transform = `scale(${c.zoom}) translate(${-c.x}px, ${-c.y}px)`;
      const cv = canvas.current!;
      if (cv.width !== Math.round(v.w * dpr) || cv.height !== Math.round(v.h * dpr)) { cv.width = Math.round(v.w * dpr); cv.height = Math.round(v.h * dpr); }
      const ctx = cv.getContext("2d")!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, v.w, v.h);
      const jobs = [];
      for (const { placements, ws: w0 } of resolve(boardRef.current)) {
        for (const p of placements) {
          const w = boardRef.current.windows[p.id];
          if (!w || w.kind !== "dzi" || !w.src || !p.visible) continue;
          const py = pyramids.current.get(w.src);
          if (!py || typeof py === "string" || !onScreen(c, v, p.rect)) continue;
          const a = worldToScreen(c, p.rect.x, p.rect.y);
          const rect = { x: a.x, y: a.y + TITLEBAR * c.zoom, w: p.rect.w * c.zoom, h: (p.rect.h - TITLEBAR) * c.zoom };
          const view = lockRef.current ? views.current[`ws:${w0.id}`] : views.current[p.id];
          jobs.push({ pyramid: py, rect, view, clip: { x: 0, y: 0, w: v.w, h: v.h } });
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
  useEffect(() => { dirty.current = true; }, [board, ready, lock, marks]);

  // ---- compare lock: a zoom/pan inside the window under the pointer (one shared view when locked) ----
  const viewKey = useCallback((winId: string) => (lockRef.current ? `ws:${activeWorkspace(boardRef.current).id}` : winId), []);
  const setView = useCallback((winId: string, v: View) => { views.current[viewKey(winId)] = v; dirty.current = true; }, [viewKey]);
  const getView = useCallback((winId: string) => views.current[viewKey(winId)] ?? FIT, [viewKey]);
  const setLock = useCallback((v: boolean) => {
    // locking adopts the focused sheet's view for all of them
    const w = activeWorkspace(boardRef.current);
    if (v && w.focus) views.current[`ws:${w.id}`] = views.current[w.focus] ?? views.current[`ws:${w.id}`] ?? FIT;
    lockRef.current = v; setLockState(v); dirty.current = true;
  }, []);
  const dziIds = useCallback(() => { const w = activeWorkspace(boardRef.current); return w.order.filter((id) => boardRef.current.windows[id]?.kind === "dzi"); }, []);
  const zoomImages = useCallback((k: number) => { for (const id of lockRef.current ? dziIds().slice(0, 1) : dziIds()) setView(id, zoomView(getView(id), k, 0.5, 0.5)); }, [dziIds, getView, setView]);
  const fitImages = useCallback(() => { for (const id of dziIds()) setView(id, FIT); }, [dziIds, setView]);

  // ---- review marks ----
  const onPick = useCallback((winId: string, p: PickKind) => {
    setMarks((m) => {
      const n = togglePick(m, winId, p);
      saveMarks(boardRef.current.id, n);
      emitReview(boardRef.current.id, "decision_pick", pickEvent(boardRef.current.id, winId, n.picks[winId] ?? null, 0).payload);
      return n;
    });
  }, []);
  const onStroke = useCallback((winId: string, s: { id: string; pts: [number, number][] }) => {
    setMarks((m) => { const n = addInk(m, winId, s); saveMarks(boardRef.current.id, n); emitReview(boardRef.current.id, "annotation_commit", { card_id: winId, stroke_id: s.id, points: s.pts.length }); return n; });
  }, []);
  const onClearInk = useCallback((winId: string) => setMarks((m) => { const n = clearInk(m, winId); saveMarks(boardRef.current.id, n); return n; }), []);

  // ---- boards ----
  const flush = useCallback(async () => { window.clearTimeout(saveTimer.current); await store.save({ ...boardRef.current, camera: cam.current }); }, [store]);
  const createBoard = useCallback(async (name: string) => { const id = uniqueId(name, boards.map((b) => b.id)); await flush(); await store.save(newBoard(id, name)); go(id); }, [boards, flush, store]);
  const dupBoard = useCallback(async () => { const id = uniqueId(`${boardRef.current.id}-copy`, boards.map((b) => b.id)); await flush(); await store.save(duplicateBoard({ ...boardRef.current, camera: cam.current }, id, `${boardRef.current.name} copy`)); go(id); }, [boards, flush, store]);
  const deleteBoard = useCallback(async () => {
    const id = boardRef.current.id;
    window.clearTimeout(saveTimer.current);
    await store.remove(id);
    saveMarksReset(id);
    const other = boards.find((b) => b.id !== id)?.id ?? "pretotypes";
    go(other);
  }, [boards, store]);

  // ---- launcher ----
  const openWin = useCallback((l: LaunchInput) => {
    const win = makeWin(boardRef.current, l.kind, l.input, l.title);
    dispatchAll([...(l.ws && l.ws !== boardRef.current.active ? [{ t: "goto", ws: l.ws } as Command] : []), { t: "open", win }, { t: "view", to: "window" }]);
    setDialog(null);
  }, [dispatchAll]);

  // ---- research: clip into a linked note ----
  const clip = useCallback((from: string, text: string) => {
    const b = boardRef.current, src = b.windows[from];
    const id = uniqueId(`clip-${from}`, Object.keys(b.windows));
    dispatch({ t: "open", win: { id, kind: "note", title: `Clip: ${src?.title ?? from}`, props: { text, from } } });
  }, [dispatch]);

  // ---- Alt+O: exact round trip ----
  const overview = useRef<OverviewMemo | null>(null);
  const toggleOverview = useCallback(() => {
    const cur = { ...boardRef.current, camera: cam.current };
    if (overview.current) { const next = restoreView(cur, overview.current); overview.current = null; commit(next, true); }
    else { overview.current = rememberView(cur, cam.current); dispatch({ t: "view", to: "overview" }); }
  }, [commit, dispatch]);

  // ---- palette: preview glides the camera, Enter lands, Esc restores ----
  const palMemo = useRef<OverviewMemo | null>(null);
  const actions: Action[] = useMemo(() => [
    { id: "overview", label: "Toggle overview" }, { id: "launch", label: "Open window / asset / app…" }, { id: "ws-new", label: "New workspace…" },
    { id: "board-new", label: "New board…" }, { id: "group", label: "Group focused window with its neighbour" }, { id: "minimap", label: "Toggle minimap" },
    ...LAYOUTS.map((l) => ({ id: `layout:${l}`, label: `Layout: ${l}` })),
  ], []);
  const target = useCallback((h: Hit | null): Camera | null => {
    if (!h) return null;
    const cur = { ...boardRef.current, camera: cam.current };
    if (h.kind === "window") return reduce(reduce(cur, { t: "focus", to: { id: h.id } }), { t: "view", to: "window" }, { viewport: vp.current }).camera;
    if (h.kind === "workspace") return reduce(reduce(cur, { t: "goto", ws: h.id }), { t: "view", to: "workspace" }, { viewport: vp.current }).camera;
    return null;
  }, []);
  const openPalette = useCallback(() => { palMemo.current = rememberView({ ...boardRef.current, camera: cam.current }, cam.current); setDialog({ t: "palette" }); }, []);
  const closePalette = useCallback((restore: boolean) => {
    const m = palMemo.current; palMemo.current = null; setDialog(null);
    if (restore && m) commit(restoreView({ ...boardRef.current, camera: cam.current }, m), true);
  }, [commit]);
  const landHit = useCallback((h: Hit) => {
    palMemo.current = null; setDialog(null);
    if (h.kind === "window") dispatchAll([{ t: "focus", to: { id: h.id } }, { t: "view", to: "window" }]);
    else if (h.kind === "workspace") dispatchAll([{ t: "goto", ws: h.id }, { t: "view", to: "workspace" }]);
    else if (h.kind === "board") void flush().then(() => go(h.id));
    else if (h.id === "overview") toggleOverview();
    else if (h.id === "launch") setDialog({ t: "launch" });
    else if (h.id === "ws-new") setDialog({ t: "ws-new" });
    else if (h.id === "board-new") setDialog({ t: "board-new" });
    else if (h.id === "group") dispatch({ t: "toggleGroup" });
    else if (h.id === "minimap") setMini((m) => !m);
    else if (h.id.startsWith("layout:")) dispatch({ t: "layout", to: h.id.slice(7) as (typeof LAYOUTS)[number] });
  }, [dispatch, dispatchAll, flush, toggleOverview]);

  // keyboard
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const find = (e.altKey && e.code === "Space" && !e.shiftKey) || ((e.metaKey || e.ctrlKey) && !e.altKey && e.code === "KeyK") || (e.metaKey && e.ctrlKey && e.code === "KeyG");
      if (find) { e.preventDefault(); if (dialogRef.current?.t === "palette") closePalette(true); else openPalette(); return; }
      if ((e.target as HTMLElement)?.closest("input,textarea,select,[contenteditable]")) return;
      if (dialogRef.current) return;
      if (e.key === "?" ) { setHelp((h) => !h); return; }
      if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.code === "KeyO") { e.preventDefault(); toggleOverview(); return; }
      const c = bind(km, { code: e.code, alt: e.altKey, ctrl: e.ctrlKey, shift: e.shiftKey, meta: e.metaKey });
      if (!c) return;
      e.preventDefault();
      dispatch(c);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [km, dispatch, openPalette, closePalette, toggleOverview]);
  const dialogRef = useRef<Dialog | null>(null);
  dialogRef.current = dialog;

  // pointer: drag pans, wheel zooms (or pans on a trackpad), two fingers pinch; over a deep-zoom sheet the wheel zooms the sheet
  useEffect(() => {
    const el = host.current!;
    const pts = new Map<number, { x: number; y: number }>();
    let moved = 0, pinch = 0, downAt = { x: 0, y: 0 };
    let imgDrag: string | null = null;
    const rel = (e: { clientX: number; clientY: number }) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const set = (c: Camera) => { tween.current = null; cam.current = c; boardRef.current = { ...boardRef.current, camera: c }; dirty.current = true; persist(); };
    const dziAt = (t: EventTarget | null) => { const a = (t as HTMLElement | null)?.closest?.<HTMLElement>("article.dk-win[data-kind=\"dzi\"]"); return a?.dataset.win ?? null; };
    const down = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("[data-chrome]")) return;
      el.setPointerCapture(e.pointerId);
      el.classList.add("is-dragging"); // shields iframes so a pan that crosses one keeps its pointer
      pts.set(e.pointerId, rel(e));
      downAt = rel(e); moved = 0;
      const d = dziAt(e.target);
      imgDrag = d && getView(d).z > 1 ? d : null;
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a!.x - b!.x, a!.y - b!.y); imgDrag = null; }
    };
    const move = (e: PointerEvent) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const n = rel(e);
      if (pts.size === 1) {
        moved += Math.abs(n.x - p.x) + Math.abs(n.y - p.y);
        const c = cam.current;
        if (imgDrag) {
          const rect = el.querySelector<HTMLElement>(`[data-win="${imgDrag}"]`)!.getBoundingClientRect();
          setView(imgDrag, panView(getView(imgDrag), (n.x - p.x) / rect.width, (n.y - p.y) / rect.height));
        } else set({ ...c, x: c.x - (n.x - p.x) / c.zoom, y: c.y - (n.y - p.y) / c.zoom });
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
      pts.delete(e.pointerId); pinch = 0; imgDrag = null;
      if (pts.size === 0) el.classList.remove("is-dragging");
    };
    const wheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest("[data-scroll]")) return;
      e.preventDefault();
      const r = rel(e), c = cam.current;
      const mouseWheel = e.deltaMode === 1 || (e.deltaX === 0 && Number.isInteger(e.deltaY) && Math.abs(e.deltaY) >= 40);
      const zooming = e.ctrlKey || e.metaKey || mouseWheel;
      const d = dziAt(e.target);
      if (d && zooming && !e.shiftKey) {
        // zoom the sheet under the pointer (all sheets, when locked): the point under the cursor stays put
        const box = el.querySelector<HTMLElement>(`[data-win="${d}"]`)!.getBoundingClientRect();
        setView(d, zoomView(getView(d), Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), (e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height));
        return;
      }
      if (zooming) set(zoomAt(c, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), r.x, r.y));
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
  }, [dispatch, persist, getView, setView]);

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

  // drop a file or a URL on the desk: it opens in the active workspace
  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    const text = e.dataTransfer.getData("text/uri-list") || e.dataTransfer.getData("text/plain");
    // a dropped file is a blob URL: it lives for this tab, not across a reload
    if (f) openWin({ kind: guessKind(f.name, f.type), input: URL.createObjectURL(f), title: f.name, ws: boardRef.current.active });
    else if (text.trim()) setDialog({ t: "launch", init: { input: text.trim().split("\n")[0], kind: guessKind(text.trim()), ws: boardRef.current.active } });
  }, [openWin]);

  useEffect(() => {
    if (!test) return;
    const api: DeskApi = { board: () => ({ ...boardRef.current, camera: cam.current }), camera: () => cam.current, dispatch, cache, stats: () => frames.current, views: () => views.current };
    (window as unknown as { __desk: DeskApi }).__desk = api;
  }, [test, dispatch, cache]);

  // flush a pending save before the page goes away
  useEffect(() => {
    const flushNow = () => { if (saveTimer.current) { window.clearTimeout(saveTimer.current); void store.save({ ...boardRef.current, camera: cam.current }); } };
    window.addEventListener("pagehide", flushNow);
    return () => window.removeEventListener("pagehide", flushNow);
  }, [store]);

  useEffect(() => { if (!notice) return; const t = setTimeout(() => setNotice(""), 3500); return () => clearTimeout(t); }, [notice]);

  const wsEdit = ws;
  const submitWs = (v: WsFormValue, editing: boolean) => {
    const cs: Command[] = [];
    let project = v.project;
    if (v.newProject) { project = uniqueId(v.newProject.name, board.projects.map((p) => p.id)); cs.push({ t: "project", id: project, name: v.newProject.name, repo: v.newProject.repo }); }
    if (editing) cs.push({ t: "renameWorkspace", name: v.name, kind: v.kind, project: project ?? null });
    else cs.push({ t: "newWorkspace", id: uniqueId(v.name, board.workspaces.map((w) => w.id)), name: v.name, kind: v.kind, project }, { t: "view", to: "workspace" });
    dispatchAll(cs);
    setDialog(null);
  };
  const focusedGroup = ws.focus ? placements.find((r) => r.ws.id === ws.id)?.placements.find((p) => p.id === ws.focus)?.group : undefined;

  return (
    <div className="dk" ref={host} data-testid="desk" data-board={board.id} onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
      <canvas className="dk-tiles" ref={canvas} data-testid="desk-tiles" />
      <div className="dk-world" ref={world}>
        {placements.map(({ ws: w, placements: ps }) => (
          <section key={w.id} className={`dk-ws${w.id === board.active ? " is-active" : ""}`} data-ws={w.id} data-kind={w.kind}
            style={{ left: w.frame.x, top: w.frame.y, width: w.frame.w, height: w.frame.h }}>
            <header className="dk-ws-title"><b>{w.name}</b> <i>{w.kind}</i> <span>{w.layout}</span>{w.project && <small> · {board.projects.find((p) => p.id === w.project)?.name ?? w.project}</small>}</header>
            {ps.map((p) => (
              <WindowView key={p.id} bus={bus} p={p} win={board.windows[p.id]!} floating={!!w.floating[p.id]} zoom={() => cam.current.zoom} offset={w.frame}
                focused={w.id === board.active && w.focus === p.id} pick={marks.picks[p.id]} strokes={marks.ink[p.id] ?? []} inking={ink && w.id === board.active && w.focus === p.id}
                onClose={() => dispatch({ t: "close", id: p.id })} onFocus={() => dispatch({ t: "focus", to: { id: p.id } })}
                onFloat={(rect) => dispatch({ t: "floatRect", id: p.id, rect })} onSwap={(other) => dispatch({ t: "swap", a: p.id, b: other })}
                onStroke={(s) => onStroke(p.id, s)} />
            ))}
          </section>
        ))}
      </div>
      {mini && <Minimap board={board} cam={camView} vp={vp.current} placements={placements.map((r) => ({ id: r.ws.id, ps: r.placements }))}
        onJump={(pt) => dispatch({ t: "camera", cam: centreOn(cam.current, vp.current, pt) })} />}
      {notice && <div className="dk-notice" role="status" data-chrome>{notice}</div>}
      <div className="dk-dock" ref={dock} data-chrome>
        <ModeBar board={board} ws={ws} bus={bus} host={host} marks={marks} onPick={onPick} ink={ink} setInk={setInk} clearInk={onClearInk}
          lock={lock} setLock={setLock} zoomImages={zoomImages} fitImages={fitImages}
          focus={(id) => dispatch({ t: "focus", to: { id } })} fit={() => dispatch({ t: "view", to: "window" })} clip={clip} stats={() => frames.current} />
        <nav className="dk-bar" data-chrome data-testid="bar">
          <span className="dk-seg dk-modes" role="group" aria-label="mode">
            <a className="on" href="#desk" aria-current="page">Desk</a>
            <a href={`${location.pathname}`} data-testid="mode-room">Room</a>
            <a href={`${location.pathname}?mode=dock`} data-testid="mode-dock">Dock</a>
          </span>
          <span className="dk-boardsel">
            <select aria-label="board" data-testid="board-select" value={board.id} onChange={(e) => void flush().then(() => go(e.target.value))}>
              {(boards.some((b) => b.id === board.id) ? boards.map((b) => (b.id === board.id ? { ...b, name: board.name } : b)) : [{ id: board.id, name: board.name }, ...boards]).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
            <details className="dk-menu"><summary aria-label="board actions" data-testid="board-menu">⋯</summary>
              <div role="menu" onClick={(e) => { (e.currentTarget.closest("details") as HTMLDetailsElement).open = false; }}>
                <button role="menuitem" data-testid="board-new" onClick={() => setDialog({ t: "board-new" })}>New board…</button>
                <button role="menuitem" data-testid="board-dup" onClick={() => void dupBoard()}>Duplicate</button>
                <button role="menuitem" data-testid="board-rename" onClick={() => setDialog({ t: "board-rename" })}>Rename…</button>
                <button role="menuitem" className="dk-danger" data-testid="board-delete" onClick={() => setDialog({ t: "board-delete" })}>Delete…</button>
              </div>
            </details>
          </span>
          <span className="dk-tabs">
            {board.workspaces.map((w, i) => (
              <button key={w.id} className={w.id === board.active ? "on" : ""} data-testid={`ws-${w.id}`} title={`${w.kind} · Alt+${i + 1}`}
                onClick={() => { dispatch({ t: "goto", ws: i + 1 }); dispatch({ t: "view", to: "workspace" }); }}>{w.name}</button>
            ))}
            <button data-testid="ws-add" aria-label="add workspace" onClick={() => setDialog({ t: "ws-new" })}>＋</button>
            <button data-testid="ws-edit" aria-label="edit workspace" title="rename · kind · project · delete" onClick={() => setDialog({ t: "ws-edit" })}>⚙</button>
          </span>
          <span className="dk-tools">
            <button data-testid="open" onClick={() => setDialog({ t: "launch" })}>＋ Open</button>
            <button data-testid="find" onClick={openPalette} title="Alt+Space · ⌘K">Find</button>
            <select aria-label="layout" value={ws.layout} onChange={(e) => dispatch({ t: "layout", to: e.target.value as (typeof LAYOUTS)[number] })}>{LAYOUTS.map((l) => <option key={l}>{l}</option>)}</select>
            <button className={focusedGroup ? "on" : ""} data-testid="group" aria-pressed={!!focusedGroup} title="Alt+G group · Alt+Shift+[ ] cycle" onClick={() => dispatch({ t: "toggleGroup" })}>{focusedGroup ? `Group ${focusedGroup.index + 1}/${focusedGroup.count}` : "Group"}</button>
            {focusedGroup && <><button aria-label="previous in group" data-testid="group-prev" onClick={() => dispatch({ t: "cycleGroup", by: -1 })}>‹</button><button aria-label="next in group" data-testid="group-next" onClick={() => dispatch({ t: "cycleGroup", by: 1 })}>›</button></>}
            <button onClick={toggleOverview} data-testid="overview" title="Alt+O">overview</button>
            <button onClick={() => dispatch({ t: "view", to: "window" })} title="Alt+F">fit</button>
            <button className={mini ? "on" : ""} aria-pressed={mini} data-testid="minimap-toggle" onClick={() => setMini((m) => !m)}>map</button>
            <button onClick={() => setHelp((h) => !h)} aria-label="keys">?</button>
            <em data-testid="save" data-state={saveState}>{saveState}</em>
          </span>
        </nav>
      </div>
      {help && <aside className="dk-help" data-chrome><pre>{HELP}</pre></aside>}
      {dialog?.t === "board-new" && <Prompt title="New board" label="name" onSubmit={(n) => void createBoard(n)} onCancel={() => setDialog(null)} />}
      {dialog?.t === "board-rename" && <Prompt title="Rename board" label="name" initial={board.name} onSubmit={(n) => { commit(renameBoard({ ...boardRef.current, camera: cam.current }, n), false); setDialog(null); }} onCancel={() => setDialog(null)} />}
      {dialog?.t === "board-delete" && <Prompt title={`Delete “${board.name}”?`} confirm="This removes the saved board. Its windows are not touched on disk." onSubmit={() => void deleteBoard()} onCancel={() => setDialog(null)} />}
      {dialog?.t === "ws-new" && <WorkspaceForm title="New workspace" board={board} initial={{ name: "", kind: "free" }} onSubmit={(v) => submitWs(v, false)} onCancel={() => setDialog(null)} />}
      {dialog?.t === "ws-edit" && <WorkspaceForm title="Workspace" board={board} initial={{ name: wsEdit.name, kind: wsEdit.kind, project: wsEdit.project }} canDelete={board.workspaces.length > 1}
        onSubmit={(v) => submitWs(v, true)} onDelete={() => { dispatch({ t: "closeWorkspace" }); setDialog(null); }} onCancel={() => setDialog(null)} />}
      {dialog?.t === "launch" && <Launcher board={board} initial={dialog.init} onOpen={openWin} onCancel={() => setDialog(null)} />}
      {dialog?.t === "palette" && <Palette board={board} boards={boards} actions={actions}
        onPreview={(h) => { const c = target(h); if (c) { tween.current = { from: cam.current, to: c, t0: performance.now() }; if (reduced()) { cam.current = c; tween.current = null; } dirty.current = true; } }}
        onLand={landHit} onCancel={() => closePalette(true)} />}
    </div>
  );
}

function saveMarksReset(id: string) { try { localStorage.removeItem(`ripple.desk.marks.${id}`); } catch { /* ignore */ } }

const HELP = `Alt+Space / ⌘K / Super+Ctrl+G  find anything (Enter lands, Esc restores)
Alt+h/j/k/l or arrows  focus      Alt+Shift+…  move window
Alt+Ctrl+…             resize     Alt+1..9     workspace
Alt+Shift+1..9         send to    Alt+[ ]      prev / next
Alt+T  next layout    Alt+Enter  make master
Alt+Shift+Space float  Alt+Shift+Q close
Alt+G group           Alt+Shift+[ ]  cycle group
Alt+F  fit window     Alt+W fit workspace   Alt+O overview (again = back exactly)
Alt+= / Alt+-  zoom   drag = pan   wheel = zoom   pinch = zoom
over a sheet: wheel zooms the sheet, drag pans it (Compare lock links them)
drag a title bar to move a floating window or swap a tiled one; corner grip resizes`;

function findPlacement(b: Board, id: string): Placement | undefined {
  for (const { placements } of resolve(b)) { const p = placements.find((x) => x.id === id); if (p) return p; }
  return undefined;
}

interface WinProps {
  bus: DemoBus; p: Placement; win: Win; focused: boolean; offset: { x: number; y: number }; floating: boolean; zoom: () => number;
  pick?: PickKind; strokes: { id: string; pts: [number, number][] }[]; inking: boolean;
  onClose: () => void; onFocus: () => void; onFloat: (r: { x: number; y: number; w: number; h: number }) => void; onSwap: (other: string) => void;
  onStroke: (s: { id: string; pts: [number, number][] }) => void;
}

function WindowView({ p, win, bus, focused, offset, floating, zoom, pick, strokes, inking, onClose, onFocus, onFloat, onSwap, onStroke }: WinProps) {
  const r = p.rect;
  const art = useRef<HTMLElement>(null);
  const drag = useRef<{ x: number; y: number; rect: typeof r; moved: boolean } | null>(null);
  // title bar: a floating window moves; a tiled one is dragged onto another to swap
  const barDown = (e: React.PointerEvent) => {
    onFocus();
    if ((e.target as HTMLElement).closest("button")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, rect: r, moved: false };
  };
  const barMove = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    const dx = (e.clientX - d.x) / zoom(), dy = (e.clientY - d.y) / zoom();
    if (!d.moved && Math.abs(dx) + Math.abs(dy) < 4 / zoom()) return;
    d.moved = true;
    if (floating) onFloat({ ...d.rect, x: d.rect.x + dx, y: d.rect.y + dy });
    else if (art.current) { art.current.style.transform = `translate(${dx}px, ${dy}px)`; art.current.style.zIndex = "9"; art.current.style.opacity = ".8"; art.current.style.pointerEvents = "none"; }
  };
  const barUp = (e: React.PointerEvent) => {
    const d = drag.current; drag.current = null;
    if (!d?.moved || floating) return;
    const el = art.current;
    if (el) { el.style.transform = ""; el.style.zIndex = ""; el.style.opacity = ""; el.style.pointerEvents = ""; }
    const other = document.elementsFromPoint(e.clientX, e.clientY).map((n) => (n as HTMLElement).closest?.<HTMLElement>("article.dk-win")?.dataset.win).find((id) => id && id !== win.id);
    if (other) onSwap(other);
  };
  const gripDown = (e: React.PointerEvent) => {
    e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, rect: r, moved: true };
  };
  const gripMove = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    onFloat({ ...d.rect, w: Math.max(200, d.rect.w + (e.clientX - d.x) / zoom()), h: Math.max(140, d.rect.h + (e.clientY - d.y) / zoom()) });
  };
  return (
    <article ref={art} className={`dk-win${focused ? " is-focus" : ""}${p.visible ? "" : " is-hidden"}${p.titlebarOnly ? " is-bar" : ""}${floating ? " is-float" : ""}`} data-win={win.id} data-kind={win.kind}
      data-pick={pick} style={{ left: r.x - offset.x, top: r.y - offset.y, width: r.w, height: r.h }}>
      <header className="dk-win-bar" onPointerDown={barDown} onPointerMove={barMove} onPointerUp={barUp} onPointerCancel={barUp} data-chrome data-testid={`bar-${win.id}`}>
        <span>{p.tab ? `${p.tab.index + 1}/${p.tab.count} ` : ""}{p.group ? `▤ ${p.group.index + 1}/${p.group.count} ` : ""}{pick ? { approve: "✓ ", reject: "✕ ", mark: "★ " }[pick] : ""}{win.title}</span>
        <small>{win.kind}</small>
        <button aria-label={`close ${win.title}`} onPointerDown={(e) => e.stopPropagation()} onClick={onClose}>×</button>
      </header>
      {!p.titlebarOnly && <div className="dk-win-body"><WindowBody win={win} bus={bus} src={win.src ? srcOf(win.src) : undefined} /></div>}
      {!p.titlebarOnly && (strokes.length > 0 || inking) && <div className="dk-ink-wrap"><InkLayer strokes={strokes} active={inking} onStroke={onStroke} /></div>}
      {floating && !p.titlebarOnly && <span className="dk-grip" data-chrome data-testid={`grip-${win.id}`} onPointerDown={gripDown} onPointerMove={gripMove} onPointerUp={() => { drag.current = null; }} />}
    </article>
  );
}

/** Same-origin media cannot carry a header (video/img/iframe): they take the token in the query. */
const srcOf = (s: string) => withT(s);


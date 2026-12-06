import { useEffect, useState } from "react";
import type { Board, Workspace } from "@kvnloo/canvas-wm";
import { DemoStrip, type DemoBus } from "./demo";
import { PICK_LABEL } from "./review";
import type { Marks, PickKind } from "./ops";

export interface ModeCtx {
  board: Board; ws: Workspace; bus: DemoBus; host: React.RefObject<HTMLElement | null>;
  marks: Marks; onPick(win: string, p: PickKind): void;
  ink: boolean; setInk(v: boolean): void; clearInk(win: string): void;
  lock: boolean; setLock(v: boolean): void; zoomImages(k: number): void; fitImages(): void;
  focus(id: string): void; fit(id: string): void; clip(from: string, text: string): void;
  stats(): { drawn: number; missing: number; frames: number };
}

const title = (b: Board, id: string) => b.windows[id]?.title.replace(/^Pretotype \d: /, "") ?? id;

/**
 * The per-kind toolbar above the desk bar: a workspace's kind decides which controls it has.
 *   review    demo strip (live pretotypes), compare lock + zoom (deep-zoom sheets), pick / ink on the focused window
 *   media     one transport for every video/audio window, mute/solo, seek, live decode stats
 *   build     quick-focus switcher over the workspace's windows, reload/open for the focused page
 *   research  clip the focused window (or the text selected in a rendered page) into a linked note
 *   free      nothing
 */
export function ModeBar(c: ModeCtx) {
  switch (c.ws.kind) {
    case "review": return <ReviewBar {...c} />;
    case "media": return <MediaBar {...c} />;
    case "build": return <BuildBar {...c} />;
    case "research": return <ResearchBar {...c} />;
    default: return null;
  }
}

function ReviewBar(c: ModeCtx) {
  const { board, ws } = c;
  const demo = ws.order.filter((id) => board.windows[id]?.props?.demo);
  const dzi = ws.order.filter((id) => board.windows[id]?.kind === "dzi");
  const f = ws.focus;
  const cur = f ? c.marks.picks[f] : undefined;
  return (
    <>
      {demo.length > 0 && <DemoStrip bus={c.bus} ids={demo} titles={Object.fromEntries(demo.map((i) => [i, title(board, i)]))} />}
      {(dzi.length > 0 || f) && <div className="dk-strip" data-chrome data-testid="review-bar" role="toolbar" aria-label="Review">
      {dzi.length > 0 && (
        <span className="dk-grp" role="group" aria-label="compare">
          <button className={c.lock ? "on" : ""} data-testid="compare-lock" aria-pressed={c.lock} onClick={() => c.setLock(!c.lock)}>{c.lock ? "🔒 Compare locked" : "🔓 Compare free"}</button>
          <button onClick={() => c.zoomImages(1.5)} aria-label="zoom in sheets">＋</button>
          <button onClick={() => c.zoomImages(1 / 1.5)} aria-label="zoom out sheets">－</button>
          <button onClick={c.fitImages}>Fit</button>
        </span>
      )}
      {f && (
        <span className="dk-grp" role="group" aria-label="pick" data-testid="pick-group">
          <b className="dk-who">{title(board, f)}</b>
          {(Object.keys(PICK_LABEL) as PickKind[]).map((p) => <button key={p} className={cur === p ? "on" : ""} data-testid={`pick-${p}`} aria-pressed={cur === p} onClick={() => c.onPick(f, p)}>{PICK_LABEL[p]}</button>)}
          <button className={c.ink ? "on" : ""} data-testid="ink-toggle" aria-pressed={c.ink} onClick={() => c.setInk(!c.ink)}>✎ Ink</button>
          {(c.marks.ink[f]?.length ?? 0) > 0 && <button onClick={() => c.clearInk(f)}>Clear ink</button>}
        </span>
      )}
    </div>}
    </>
  );
}

const els = (c: ModeCtx) => [...(c.host.current?.querySelectorAll<HTMLMediaElement>(`[data-ws="${c.ws.id}"] video[data-win], [data-ws="${c.ws.id}"] audio`) ?? [])];

function MediaBar(c: ModeCtx) {
  const [, tick] = useState(0);
  const [muted, setMuted] = useState(true);
  const [solo, setSolo] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 500); return () => clearInterval(t); }, []);
  const media = els(c);
  const vids = media.filter((m): m is HTMLVideoElement => m instanceof HTMLVideoElement);
  const focusVid = vids.find((v) => v.dataset.win === c.ws.focus) ?? vids[0];
  const q = focusVid?.getVideoPlaybackQuality?.();
  const s = c.stats();
  const apply = (p: boolean, m: boolean, so: string | null) => {
    for (const v of media) {
      v.dataset.want = p ? "0" : "1";
      if (p) v.pause();
      v.muted = m || (so !== null && (v as HTMLElement).dataset.win !== so);
    }
  };
  return (
    <div className="dk-strip" data-chrome data-testid="media-bar" role="toolbar" aria-label="Media transport">
      <button className={!paused ? "on" : ""} data-testid="media-play" onClick={() => { const p = !paused; setPaused(p); apply(p, muted, solo); }}>{paused ? "▶ Play all" : "⏸ Pause all"}</button>
      <button data-testid="media-mute" className={muted ? "on" : ""} aria-pressed={muted} onClick={() => { setMuted(!muted); apply(paused, !muted, solo); }}>{muted ? "🔇 Muted" : "🔊 Sound"}</button>
      {focusVid && (
        <>
          <button data-testid="media-solo" className={solo ? "on" : ""} aria-pressed={!!solo} onClick={() => { const so = solo ? null : focusVid.dataset.win ?? null; setSolo(so); setMuted(false); apply(paused, false, so); }}>Solo {title(c.board, focusVid.dataset.win ?? "")}</button>
          <input type="range" aria-label="seek" data-testid="media-seek" min={0} max={Math.max(1, Math.round(focusVid.duration || 1))} step={0.1} value={focusVid.currentTime || 0} onChange={(e) => { focusVid.currentTime = Number(e.target.value); }} />
          <span className="dk-telemetry" data-testid="media-stats">{focusVid.videoWidth}×{focusVid.videoHeight} · {q ? `${q.totalVideoFrames} decoded / ${q.droppedVideoFrames} dropped` : "decode n/a"}</span>
        </>
      )}
      <span className="dk-telemetry" data-testid="tile-stats">{vids.length} video · tiles drawn {s.drawn} / missing {s.missing}</span>
    </div>
  );
}

function BuildBar(c: ModeCtx) {
  const { board, ws } = c;
  const f = ws.focus ? board.windows[ws.focus] : undefined;
  const frame = ws.focus ? c.host.current?.querySelector<HTMLIFrameElement>(`[data-win="${ws.focus}"] iframe`) : null;
  const href = f?.kind === "repo" ? `https://github.com/${f.src}` : f?.src;
  return (
    <div className="dk-strip" data-chrome data-testid="build-bar" role="toolbar" aria-label="Build">
      <span className="dk-seg" role="group" aria-label="quick focus">
        {ws.order.map((id, i) => <button key={id} className={id === ws.focus ? "on" : ""} data-testid={`qf-${id}`} onClick={() => { c.focus(id); c.fit(id); }} title={`${board.windows[id]?.kind}`}>{i + 1} {title(board, id)}</button>)}
      </span>
      {frame && <button onClick={() => { frame.src = frame.src; }}>↻ Reload</button>}
      {href && /^https?:|^\//.test(href) && <a className="dk-btn" href={href} target="_blank" rel="noreferrer">Open ↗</a>}
    </div>
  );
}

function ResearchBar(c: ModeCtx) {
  const { board, ws } = c;
  const f = ws.focus ? board.windows[ws.focus] : undefined;
  const clippable = f && ["web", "pdf", "markdown", "code", "repo"].includes(f.kind);
  const clip = () => {
    const sel = window.getSelection()?.toString().trim() ?? "";
    const link = f!.src ? `[${f!.title}](${f!.src.startsWith("/") || /^https?:/.test(f!.src) ? f!.src : `https://github.com/${f!.src}`})` : f!.title;
    c.clip(f!.id, `${sel ? `> ${sel.replace(/\n+/g, "\n> ")}\n\n` : ""}— ${link}`);
  };
  const notes = ws.order.filter((id) => board.windows[id]?.props?.from);
  return (
    <div className="dk-strip" data-chrome data-testid="research-bar" role="toolbar" aria-label="Research">
      <button disabled={!clippable} data-testid="clip" onClick={clip}>✂ Clip {f ? title(board, f.id) : ""} into a note</button>
      <span className="dk-telemetry" data-testid="clips">{notes.length} linked note{notes.length === 1 ? "" : "s"}</span>
    </div>
  );
}

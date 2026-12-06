import { useEffect, useMemo, useRef, useState } from "react";
import { WORKSPACE_KINDS, type Board, type Camera, type Placement, type WorkspaceKind } from "@kvnloo/canvas-wm";
import { LAUNCH_KINDS, guessKind, miniToWorld, minimap, search, type Action, type Hit, type LaunchKind } from "./ops";

/** A small form dialog: one text field (or none, for a confirm), Enter submits, Esc cancels. */
export function Prompt({ title, label, initial = "", confirm, onSubmit, onCancel }: { title: string; label?: string; initial?: string; confirm?: string; onSubmit: (v: string) => void; onCancel: () => void }) {
  const [v, setV] = useState(initial);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.select(); }, []);
  return (
    <div className="dk-modal" data-chrome role="dialog" aria-label={title} onKeyDown={(e) => { if (e.key === "Escape") onCancel(); }}>
      <form className="dk-card" onSubmit={(e) => { e.preventDefault(); if (confirm || v.trim()) onSubmit(v.trim()); }}>
        <h3>{title}</h3>
        {confirm ? <p>{confirm}</p> : <label>{label}<input ref={input} autoFocus value={v} onChange={(e) => setV(e.target.value)} data-testid="prompt-input" /></label>}
        <div className="dk-row"><button type="button" onClick={onCancel}>Cancel</button><button type="submit" className="on" data-testid="prompt-ok">OK</button></div>
      </form>
    </div>
  );
}

export interface LaunchInput { kind: LaunchKind; input: string; title?: string; ws?: string }

const HINT: Record<LaunchKind, string> = {
  dzi: "URL of a .dzi pyramid", video: "URL of a video (8K ok)", image: "image URL", pdf: "PDF URL", glb: "URL of a .glb model", web: "any page URL",
  audio: "audio URL", code: "source URL, or paste code", markdown: "URL of a .md file, or paste markdown", repo: "owner/name or GitHub URL", note: "type a note", app: "built-in app id (counter)",
};

/** Add Window / Open Asset / Open App. The kind follows what you type until you pick one yourself. */
export function Launcher({ board, initial, onOpen, onCancel }: { board: Board; initial?: Partial<LaunchInput>; onOpen: (l: LaunchInput) => void; onCancel: () => void }) {
  const [kind, setKind] = useState<LaunchKind>(initial?.kind ?? "web");
  const [pinned, setPinned] = useState(!!initial?.kind);
  const [input, setInput] = useState(initial?.input ?? "");
  const [title, setTitle] = useState("");
  const [ws, setWs] = useState(initial?.ws ?? board.active);
  const set = (v: string) => { setInput(v); if (!pinned && v.trim()) setKind(guessKind(v)); };
  return (
    <div className="dk-modal" data-chrome role="dialog" aria-label="Open" onKeyDown={(e) => { if (e.key === "Escape") onCancel(); }}>
      <form className="dk-card dk-launch" data-testid="launcher" onSubmit={(e) => { e.preventDefault(); if (input.trim() || kind === "app") onOpen({ kind, input: input || "counter", title: title || undefined, ws }); }}>
        <h3>Open</h3>
        <div className="dk-kinds" role="group" aria-label="kind">
          {LAUNCH_KINDS.map((k) => <button type="button" key={k} className={k === kind ? "on" : ""} data-testid={`kind-${k}`} onClick={() => { setKind(k); setPinned(true); }}>{k}</button>)}
        </div>
        {kind === "note" || kind === "markdown" || kind === "code"
          ? <textarea autoFocus rows={5} placeholder={HINT[kind]} value={input} onChange={(e) => set(e.target.value)} data-testid="launch-input" />
          : <input autoFocus placeholder={HINT[kind]} value={input} onChange={(e) => set(e.target.value)} data-testid="launch-input" />}
        <input placeholder="title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} />
        <label>into <select value={ws} onChange={(e) => setWs(e.target.value)}>{board.workspaces.map((w) => <option key={w.id} value={w.id}>{w.name} · {w.kind}</option>)}</select></label>
        <div className="dk-row"><button type="button" onClick={onCancel}>Cancel</button><button type="submit" className="on" data-testid="launch-ok">Open</button></div>
      </form>
    </div>
  );
}

/** Type-to-find: windows, workspaces, boards and actions. Arrows preview (the camera glides there live), Enter lands, Esc restores. */
export function Palette({ board, boards, actions, onPreview, onLand, onCancel }: { board: Board; boards: { id: string; name: string }[]; actions: Action[]; onPreview: (h: Hit | null) => void; onLand: (h: Hit) => void; onCancel: () => void }) {
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const hits = useMemo(() => search(board, boards, actions, q), [board, boards, actions, q]);
  const at = Math.min(i, Math.max(0, hits.length - 1));
  const cur = hits[at];
  useEffect(() => { onPreview(q || i ? (cur ?? null) : null); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [cur?.id, cur?.kind]);
  return (
    <div className="dk-modal dk-pal" data-chrome role="dialog" aria-label="Find" data-testid="palette"
      onKeyDown={(e) => {
        if (e.key === "Escape") { e.preventDefault(); onCancel(); }
        else if (e.key === "ArrowDown" || (e.ctrlKey && e.key === "n")) { e.preventDefault(); setI(Math.min(hits.length - 1, at + 1)); }
        else if (e.key === "ArrowUp" || (e.ctrlKey && e.key === "p")) { e.preventDefault(); setI(Math.max(0, at - 1)); }
        else if (e.key === "Enter" && cur) { e.preventDefault(); onLand(cur); }
      }}>
      <div className="dk-card">
        <input autoFocus placeholder="Find a window, workspace, board or action…" value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} data-testid="palette-input" />
        <ul role="listbox">
          {hits.map((h, k) => <li key={`${h.kind}:${h.id}`} role="option" aria-selected={k === at} className={k === at ? "on" : ""} data-testid={`hit-${h.kind}-${h.id}`} onMouseEnter={() => setI(k)} onClick={() => onLand(h)}><b>{h.label}</b><small>{h.hint}</small></li>)}
          {hits.length === 0 && <li className="dk-none">no match</li>}
        </ul>
      </div>
    </div>
  );
}

const MW = 200, MH = 130;

/** Corner overview of the whole board: every workspace, the focused window, and the viewport. Click or drag to jump. */
export function Minimap({ board, cam, vp, placements, onJump }: { board: Board; cam: Camera; vp: { w: number; h: number }; placements: { id: string; ps: Placement[] }[]; onJump: (world: { x: number; y: number }) => void }) {
  const m = useMemo(() => minimap(board, cam, vp, placements, MW, MH), [board, cam, vp, placements]);
  const drag = useRef(false);
  const go = (e: React.PointerEvent<SVGSVGElement>) => { const r = e.currentTarget.getBoundingClientRect(); onJump(miniToWorld(m, e.clientX - r.left, e.clientY - r.top)); };
  return (
    <svg className="dk-mini" data-chrome data-testid="minimap" width={MW} height={MH} role="img" aria-label="board overview"
      onPointerDown={(e) => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); go(e); }}
      onPointerMove={(e) => { if (drag.current) go(e); }}
      onPointerUp={() => { drag.current = false; }}>
      {m.workspaces.map((w) => <rect key={w.id} {...w.rect} className={`mm-ws${w.active ? " on" : ""}`} data-mm={w.id}><title>{w.name}</title></rect>)}
      {m.windows.map((w) => <rect key={w.id} {...w.rect} className={`mm-win${w.focused ? " on" : ""}`} data-focused={w.focused || undefined} />)}
      <rect {...m.view} className="mm-view" data-testid="minimap-view" />
    </svg>
  );
}

export const kindOptions = WORKSPACE_KINDS as readonly WorkspaceKind[];

export interface WsFormValue { name: string; kind: WorkspaceKind; project?: string; newProject?: { name: string; repo?: string } }

/** Add or edit a workspace: its name, its functional kind and the project (repo) it belongs to. */
export function WorkspaceForm({ title, initial, board, canDelete, onSubmit, onDelete, onCancel }: { title: string; initial: { name: string; kind: WorkspaceKind; project?: string }; board: Board; canDelete?: boolean; onSubmit: (v: WsFormValue) => void; onDelete?: () => void; onCancel: () => void }) {
  const [name, setName] = useState(initial.name);
  const [kind, setKind] = useState(initial.kind);
  const [project, setProject] = useState(initial.project ?? "");
  const [pn, setPn] = useState("");
  const [repo, setRepo] = useState("");
  return (
    <div className="dk-modal" data-chrome role="dialog" aria-label={title} onKeyDown={(e) => { if (e.key === "Escape") onCancel(); }}>
      <form className="dk-card" data-testid="ws-form" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; onSubmit({ name: name.trim(), kind, ...(project === "+" ? (pn.trim() ? { newProject: { name: pn.trim(), repo: repo.trim() || undefined } } : {}) : project ? { project } : {}) }); }}>
        <h3>{title}</h3>
        <label>name<input autoFocus value={name} onChange={(e) => setName(e.target.value)} data-testid="ws-name" /></label>
        <label>kind<select value={kind} onChange={(e) => setKind(e.target.value as WorkspaceKind)} data-testid="ws-kind">{kindOptions.map((k) => <option key={k}>{k}</option>)}</select></label>
        <label>project<select value={project} onChange={(e) => setProject(e.target.value)} data-testid="ws-project">
          <option value="">(none)</option>{board.projects.map((p) => <option key={p.id} value={p.id}>{p.name}{p.repo ? ` · ${p.repo}` : ""}</option>)}<option value="+">new project…</option>
        </select></label>
        {project === "+" && <><input placeholder="project name" value={pn} onChange={(e) => setPn(e.target.value)} data-testid="ws-newproject" /><input placeholder="repo (owner/name, optional)" value={repo} onChange={(e) => setRepo(e.target.value)} /></>}
        <div className="dk-row">
          {canDelete && <button type="button" className="dk-danger" data-testid="ws-delete" onClick={onDelete}>Delete workspace</button>}
          <button type="button" onClick={onCancel}>Cancel</button><button type="submit" className="on" data-testid="ws-ok">OK</button>
        </div>
      </form>
    </div>
  );
}

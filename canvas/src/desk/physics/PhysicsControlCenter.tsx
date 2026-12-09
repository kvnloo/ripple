import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import { withT } from "@ripple/web/auth";
import { gateEvent, rippleSequencer } from "../../ripple/events";
import { connectStageVoice, type VoiceCommand } from "../voiceBridge";
import { AtlasPane, type AtlasApi } from "./AtlasPane";
import { liveOf } from "./live";
import { BurnChart, CairnChart, Gauge, LivePleChart, PleChart, SquaresChart, VqccChart } from "./charts";
import {
  DEFAULT_VIEW, atlasInput, climbNode, drawerFacts, gauges, intentOf, isBottleneck, isSnapshot, lanesOf, laneNames, neighbourhood,
  nextView, stagesOf, visibleItems, visibleLinks, type Decision, type Intent, type Item, type Layer, type Snapshot, type Tab, type View,
} from "./model";
import { useRoom } from "../multiplayer";
import { InviteSheet, PresenceBar, RemoteCursors, RoomStrip, useFollow } from "../RoomUI";
import "./physics.css";

const LAYERS: [Layer, string][] = [["crm", "CRM"], ["project", "Project Architecture"], ["all", "All"]];
const TABS: [Tab, string][] = [["atlas", "Atlas"], ["charts", "Hill climbs"], ["control", "Decisions"]];
const CHARTS: { id: string; title: string; sub: string; el: (s: Snapshot) => ReactElement }[] = [
  { id: "vqcc", title: "VQCC convergence", sub: "λ_THC and Frobenius error against rank M, with the resource frontier", el: (s) => <VqccChart t={s.telemetry} /> },
  { id: "squares", title: "Squares in Squares", sub: "L(n) and the gap to the trivial packing", el: (s) => <SquaresChart t={s.telemetry} /> },
  { id: "ple", title: "PLE model Pareto", sub: "accuracy against dollars per task", el: (s) => { const lv = liveOf(s); return lv ? <LivePleChart live={lv} /> : <PleChart t={s.telemetry} />; } },
  { id: "cairn", title: "Cairn AutoKernel waves", sub: "speedup per kernel, wave by wave", el: (s) => <CairnChart t={s.telemetry} /> },
  { id: "burn", title: "Compute burn and runway", sub: "Stage-1 allocation against the cap", el: (s) => <BurnChart t={s.telemetry} /> },
];

declare global { interface Window { __physics?: { run(c: Partial<VoiceCommand> & { verb: string }): string; state(): unknown; atlas(): AtlasApi | null } } }

export function PhysicsControlCenter({ test = false }: { test?: boolean }) {
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [view, setView] = useState<View>(DEFAULT_VIEW);
  const [tab, setTab] = useState<Tab>("atlas");
  const [sel, setSel] = useState<string | null>(null);
  const [chartFocus, setChartFocus] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [said, setSaid] = useState("");
  const atlas = useRef<AtlasApi | null>(null);
  const state = useRef({ view, tab, sel, snap }); state.current = { view, tab, sel, snap };
  const { room, state: rs } = useRoom("physics");
  const [invite, setInvite] = useState(false);

  useEffect(() => {
    let live = true;
    fetch(withT("/api/desk/physics-snapshot")).then(async (r) => { const j = await r.json(); if (!live) return; if (r.ok && isSnapshot(j)) setSnap(j); else setErr(j?.error ?? `HTTP ${r.status}`); }).catch((e) => live && setErr(String(e)));
    return () => { live = false; };
  }, [rs.snapshotSeq]); // snapshot_updated from the room reloads the published snapshot in place

  const all = snap?.atlas.items ?? [];
  const shown = useMemo(() => visibleItems(all, view), [all, view]);
  const links = useMemo(() => visibleLinks(snap?.atlas.links ?? [], shown), [snap, shown]);
  const input = useMemo(() => atlasInput(all, view), [all, view]);
  const byId = useMemo(() => new Map(all.map((i) => [i.id, i])), [all]);
  const item = sel ? byId.get(sel) ?? null : null;
  const lanes = useMemo(() => lanesOf(all), [all]);
  const names = useMemo(() => laneNames(all), [all]);
  const stages = useMemo(() => stagesOf(all), [all]);
  const tone = (m: string) => { setToast(m); window.setTimeout(() => setToast((t) => (t === m ? "" : t)), 3200); };

  // a selection that the filters hid is dropped, so the drawer never describes an invisible node
  useEffect(() => { if (sel && !shown.some((i) => i.id === sel)) setSel(null); }, [shown, sel]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") setSel(null); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);

  const apply = useCallback((i: Intent): string => {
    const { snap: s, view: v } = state.current; const items = s?.atlas.items ?? [];
    switch (i.t) {
      case "self": return "Already on the Physics Control Center.";
      case "layer": setView(nextView(v, i)); setSel(null); setTab("atlas"); return i.layer === "all" ? "Showing every layer." : `Switched to the ${i.layer === "crm" ? "CRM" : "project"} layer.`;
      case "lane": setView(nextView(v, i)); setTab("atlas"); return `Showing Lane ${i.lane}.`;
      case "facet": setView(nextView(v, i)); setTab("atlas"); return "Showing bottlenecks only.";
      case "clear": setView(DEFAULT_VIEW); setSel(null); return "Back to the full atlas.";
      case "tab": setTab(i.tab); return i.tab === "charts" ? "Showing the hill-climb graphs." : i.tab === "control" ? "Showing decisions and how close we are." : "Showing the atlas.";
      case "focus": {
        const node = climbNode(i.id, items);
        if (state.current.tab === "charts") { setChartFocus(i.chart ?? i.id); return `Focused ${i.id.toUpperCase()}.`; }
        if (node) { setView(DEFAULT_VIEW); setTab("atlas"); setSel(node); setChartFocus(i.chart ?? i.id); return `Focused ${i.id.toUpperCase()}.`; }
        setTab("charts"); setChartFocus(i.chart ?? i.id); return `Showing ${i.id.toUpperCase()}.`;
      }
    }
  }, []);

  const runVoice = useCallback((c: VoiceCommand | (Partial<VoiceCommand> & { verb: string })): { ok: boolean; said: string } => {
    const i = intentOf(c);
    if (!i) return { ok: false, said: `I couldn't find ${c.target ?? c.board ?? "that"} on the physics board.` };
    const s = apply(i); setSaid(s); return { ok: true, said: s };
  }, [apply]);
  useEffect(() => connectStageVoice((c) => runVoice(c)), [runVoice]);
  useEffect(() => {
    const on = (ev: Event) => { const d = (ev as CustomEvent).detail; if (d?.verb) runVoice(d); };
    window.addEventListener("ripple:voice-command", on); return () => window.removeEventListener("ripple:voice-command", on);
  }, [runVoice]);
  useEffect(() => {
    window.__physics = { run: (c) => runVoice(c).said, state: () => ({ ...state.current, snap: undefined, shown: shown.length }), atlas: () => atlas.current };
    return () => { delete window.__physics; };
  }, [runVoice, shown.length]);
  useEffect(() => { if (chartFocus && tab === "charts") document.getElementById(`pcc-${chartFocus}`)?.scrollIntoView({ block: "start", behavior: "smooth" }); }, [chartFocus, tab]);

  // share where this human is looking so others can Follow; following mirrors the leader's layer and node
  useEffect(() => { room.where({ layer: view.layer, focusedNodeId: sel }); }, [room, view.layer, sel]);
  const follow = useCallback((w: { layer?: string; focusedNodeId?: string | null }) => {
    const layer = LAYERS.some(([k]) => k === w.layer) ? (w.layer as Layer) : null;
    if (layer && layer !== state.current.view.layer) setView({ ...DEFAULT_VIEW, layer });
    setTab("atlas"); setSel(w.focusedNodeId ?? null);
  }, []);
  const [following, setFollowing] = useFollow(rs, follow);

  const seq = useMemo(() => rippleSequencer("physics", `desk-${Math.random().toString(36).slice(2, 6)}`), []);
  const pick = async (d: Decision, kind: string) => {
    const r = await fetch(withT("/api/events"), { method: "POST", headers: { "content-type": "application/json", "x-ripple": "1" }, body: JSON.stringify(gateEvent(seq, d.id, kind)) }).then((x) => x.json()).catch(() => null);
    if (r && r.inserted) void room.pick(d.id, kind); // everyone in the room sees the pick live
    tone(r && r.inserted ? `Recorded ${kind.replace(/_/g, " ")} for ${d.id.replace("dec:", "")}. Nothing ran; it waits for the owner.` : r?.errors?.length ? `Not recorded: ${r.errors[0]}` : "Could not record that pick.");
  };

  if (err) return <div className="pcc pcc-empty" data-testid="pcc-error"><h1>Physics Control Center</h1><p>No snapshot to show: {err}</p><p>Publish one with <code>python3 atlas/physics_atlas_build.py --publish</code> in sci-fi.</p></div>;
  if (!snap) return <div className="pcc pcc-empty"><h1>Physics Control Center</h1><p>Loading snapshot…</p></div>;

  const gs = gauges(snap.telemetry);
  const blocked = snap.decisions.filter((d) => /block/i.test(d.status));
  return (
    <div className="pcc" data-testid="pcc" data-layer={view.layer} data-tab={tab}>
      <header className="pcc-top">
        <div className="pcc-brand"><b>Physics Control Center</b><small>{all.length} nodes · {snap.decisions.length} open decisions · {blocked.length} blocked</small></div>
        <nav className="pcc-tabs" role="tablist" aria-label="Views">{TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{l}</button>)}</nav>
        {rs.enabled && <PresenceBar room={room} state={rs} following={following} onFollow={setFollowing} onInvite={() => setInvite(true)} />}
        {said && <span className="pcc-said" role="status" aria-live="polite">{said}</span>}
      </header>

      <section className="pcc-gauges" aria-label="How close are we">{gs.map((g) => <Gauge key={g.id} {...g} />)}</section>
      <RoomStrip room={room} state={rs} />

      {tab === "atlas" && (
        <section className="pcc-atlas">
          <div className="pcc-filters" role="group" aria-label="Data layer">
            <div className="pcc-seg" role="radiogroup" aria-label="Data layer">{LAYERS.map(([k, l]) => <button key={k} role="radio" aria-checked={view.layer === k} className={view.layer === k ? "on" : ""} onClick={() => { setView({ ...DEFAULT_VIEW, layer: k }); setSel(null); }}>{l}</button>)}</div>
            <div className="pcc-chips" aria-label="Lane">
              <button className={view.lane === "all" ? "on" : ""} onClick={() => setView({ ...view, lane: "all" })}>All lanes</button>
              {lanes.map((l) => <button key={l} title={names[l]} className={view.lane === l ? "on" : ""} onClick={() => setView({ ...view, lane: view.lane === l ? "all" : l })}>Lane {l}</button>)}
              <button className={`warn${view.facet === "bottlenecks" ? " on" : ""}`} onClick={() => setView({ ...view, facet: view.facet === "bottlenecks" ? "all" : "bottlenecks" })}>Bottlenecks</button>
            </div>
            {view.layer !== "project" && <div className="pcc-chips" aria-label="CRM stage"><span>Stage</span>
              <button className={view.stage === "all" ? "on" : ""} onClick={() => setView({ ...view, stage: "all" })}>Any</button>
              {stages.map((s) => <button key={s} className={view.stage === s ? "on" : ""} onClick={() => setView({ ...view, stage: view.stage === s ? "all" : s, layer: view.layer === "all" ? "crm" : view.layer })}>{s}</button>)}
            </div>}
          </div>
          <div className={`pcc-stage${item ? " has-sel" : ""}`}>
            <AtlasPane input={input} links={links} selected={sel} onSelect={setSel} onReady={(a) => { atlas.current = a; }} />
            <div className="pcc-count">{shown.length} nodes{view.layer !== "all" ? ` · ${view.layer === "crm" ? "CRM" : "Project"}` : ""}</div>
            {item ? <Drawer item={item} snap={snap} onClose={() => setSel(null)} onGo={setSel} /> : <p className="pcc-hint">Tap a node to zoom in on it and its neighbours. Esc or tap empty space to return.</p>}
          </div>
        </section>
      )}

      {tab === "charts" && (
        <section className="pcc-charts" aria-label="Hill climbs">
          {CHARTS.map((c) => <article key={c.id} id={`pcc-${c.id}`} className={`pcc-card${chartFocus === c.id ? " focus" : ""}`} data-testid={`chart-${c.id}`}><h2>{c.title}</h2><p>{c.sub}</p>{c.el(snap)}</article>)}
        </section>
      )}

      {tab === "control" && (
        <section className="pcc-deck" aria-label="Decision deck">
          {snap.decisions.map((d) => { const live = rs.decisions[d.id]; return (
            <article key={d.id} className={`pcc-dec${/block/i.test(d.status) ? " bad" : ""}`} data-testid="decision">
              <header><span className="pcc-badge">{d.status}</span><small>{d.id.replace("dec:", "")} · {d.owner ?? "Kevin"}</small></header>
              <h3>{d.title}</h3><p>{d.why}</p>
              <div className="pcc-acts">{d.actions.map((a) => <button key={a.kind} aria-pressed={live?.pick === a.kind} className={live?.pick === a.kind ? "on" : ""} onClick={() => void pick(d, a.kind)}>{a.kind.replace(/_/g, " ")}</button>)}</div>
              {live && <small className="pcc-pick" data-testid="decision-pick">Picked {live.pick.replace(/_/g, " ")} · {live.by}</small>}
            </article>
          ); })}
        </section>
      )}
      {toast && <div className="pcc-toast" role="status">{toast}</div>}
      {rs.enabled && <RemoteCursors room={room} state={rs} />}
      <InviteSheet room={room} open={invite} onClose={() => setInvite(false)} />
      {test && <i data-testid="pcc-ready" hidden />}
    </div>
  );
}

function Drawer({ item, snap, onClose, onGo }: { item: Item; snap: Snapshot; onClose: () => void; onGo: (id: string) => void }) {
  const facts = drawerFacts(item, snap.atlas.items, snap.atlas.links);
  const near = neighbourhood(item.id, snap.atlas.links).length - 1;
  return (
    <aside className="pcc-drawer" data-testid="drawer" aria-label={`${item.name} details`}>
      <button className="pcc-x" onClick={onClose} aria-label="Close details">×</button>
      <small className="pcc-kind">{item.layer === "crm" ? "CRM" : "Project"} · {item.kind}</small>
      <h2>{item.name}</h2>
      <dl>{facts.map((f, i) => <div key={i} className={f.tone ?? ""}><dt>{f.label}</dt><dd>{f.href ? <a href={f.href} target="_blank" rel="noreferrer">{f.value}</a> : f.gos ? f.gos.map((g, k) => <span key={g.id}>{k ? " · " : ""}<button className="link" data-testid="neighbour-link" onClick={() => onGo(g.id)}>{g.name}</button></span>) : f.go ? <button className="link" onClick={() => onGo(f.go!)}>{f.value}</button> : f.value}</dd></div>)}</dl>
      <small className="pcc-foot">{near} linked node{near === 1 ? "" : "s"} in focus{isBottleneck(item) ? " · bottleneck" : ""}</small>
    </aside>
  );
}

import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from "react";
import { withT } from "@ripple/web/auth";
import { gateEvent, rippleSequencer } from "../../ripple/events";
import { connectStageVoice, type VoiceCommand } from "../voiceBridge";
import { AtlasPane, type AtlasApi } from "./AtlasPane";
import { liveOf } from "./live";
import { BurnChart, CairnChart, LivePleChart, PleChart, SquaresChart, VqccChart } from "./charts";
import { SingularityLens } from "./SingularityLens";
import {
  DEFAULT_VIEW, LENSES, LENS_CHARTS, asZoom, atlasInput, climbNode, drawerFacts, evidenceFor, intentOf, isBottleneck, isLens, isSnapshot, lanesOf, laneNames,
  lensOfChart, lensOfTab, neighbourhood, nextView, nowCard, stagesOf, visibleItems, visibleLinks, vitals,
  type Decision, type Intent, type Item, type Layer, type Lens, type Snapshot, type Tab, type View, type Vital, type Zoom,
} from "./model";
import { useRoom } from "../multiplayer";
import { InviteSheet, PresenceBar, RemoteCursors, RoomStrip, useFollow } from "../RoomUI";
import "./physics.css";

const LAYERS: [Layer, string][] = [["crm", "CRM"], ["project", "Project Architecture"], ["all", "All"]];
const CHARTS: Record<string, { title: string; sub: string; el: (s: Snapshot) => ReactElement }> = {
  vqcc: { title: "VQCC convergence", sub: "λ_THC and Frobenius error against rank M, with the resource frontier", el: (s) => <VqccChart t={s.telemetry} /> },
  squares: { title: "Squares in Squares", sub: "L(n) and the gap to the trivial packing", el: (s) => <SquaresChart t={s.telemetry} /> },
  ple: { title: "PLE model Pareto", sub: "accuracy against dollars per task", el: (s) => { const lv = liveOf(s); return lv ? <LivePleChart live={lv} /> : <PleChart t={s.telemetry} />; } },
  cairn: { title: "Cairn AutoKernel waves", sub: "speedup per kernel, wave by wave", el: (s) => <CairnChart t={s.telemetry} /> },
  burn: { title: "Compute burn and runway", sub: "Stage-1 allocation against the cap", el: (s) => <BurnChart t={s.telemetry} /> },
};
const LENS_TITLE: Record<Lens, string> = { singularity: "3D Singularity Arena", money: "Money", climb: "Climb", compete: "Compete", atlas: "Atlas", decisions: "Decisions" };
/** A lens with no Z1 chart set of its own shows the whole sheet through Z2 only. */
type Where = { layer?: string; focusedNodeId?: string | null; lens?: string; zoom?: number };

declare global { interface Window { __physics?: { run(c: Partial<VoiceCommand> & { verb: string }): string; state(): unknown; atlas(): AtlasApi | null } } }

function VitalStrip({ v, onOpen }: { v: Vital; onOpen: () => void }) {
  const line = v.line && v.line.length > 1 ? v.line : null;
  const lo = line ? Math.min(...line) : 0, hi = line ? Math.max(...line) : 1;
  return (
    <button className={`pcc-vital t-${v.tone}`} data-testid="gauge" data-vital={v.id} onClick={onOpen} aria-label={`${v.label}: ${v.big}. ${v.sub}. Open ${LENS_TITLE[v.lens]}`}>
      <span className="pcc-vl">{v.label}</span>
      <b>{v.big}</b>
      <small>{v.sub}</small>
      <svg viewBox="0 0 120 22" aria-hidden="true" preserveAspectRatio="none">
        {line && <polyline fill="none" strokeWidth="1.6" points={line.map((y, i) => `${(i / (line.length - 1)) * 118 + 1},${20 - ((y - lo) / (hi - lo || 1)) * 17}`).join(" ")} />}
        {!line && v.marks.map((m, i) => { const x = 8 + i * (104 / Math.max(1, v.marks.length - 1 || 1)) * (v.marks.length > 1 ? 1 : 0); return <circle key={i} cx={v.marks.length > 1 ? x : 60} cy="11" r="5" className={`m-${m.mark} t-${m.tone}`} />; })}
      </svg>
    </button>
  );
}

export function PhysicsControlCenter({ test = false }: { test?: boolean }) {
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [view, setView] = useState<View>(DEFAULT_VIEW);
  const [lens, setLens] = useState<Lens | null>(() => {
    try {
      const q = new URLSearchParams(window.location.search).get("lens");
      return isLens(q) ? q : null;
    } catch { return null; }
  }); // null = Z0 Now, or ?lens=singularity
  const theme = useMemo(() => {
    try { return new URLSearchParams(window.location.search).get("theme") || "living-night"; } catch { return "living-night"; }
  }, []);
  const [ev, setEv] = useState(false); // Z2 evidence sheet over a lens
  const [sel, setSel] = useState<string | null>(null);
  const [chartFocus, setChartFocus] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [said, setSaid] = useState("");
  const atlas = useRef<AtlasApi | null>(null);
  const tab: Tab | "now" = lens === null ? "now" : lens === "atlas" ? "atlas" : lens === "decisions" ? "control" : "charts";
  const zoom: Zoom = lens === null ? 0 : ev || (lens === "atlas" && !!sel) ? 2 : 1;
  const state = useRef({ view, tab, lens, zoom, sel, snap }); state.current = { view, tab, lens, zoom, sel, snap };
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
  const now = useMemo(() => (snap ? nowCard(snap) : null), [snap]);
  const vs = useMemo(() => (snap ? vitals(snap) : []), [snap]);
  const tone = (m: string) => { setToast(m); window.setTimeout(() => setToast((t) => (t === m ? "" : t)), 3200); };
  const go = useCallback((l: Lens | null) => { setLens(l); setEv(false); }, []);

  // a selection that the filters hid is dropped, so the drawer never describes an invisible node
  useEffect(() => { if (sel && !shown.some((i) => i.id === sel)) setSel(null); }, [shown, sel]);
  // Esc climbs one zoom level: evidence/drawer -> lens -> Now
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const s = state.current;
      if (s.sel) setSel(null); else if (ev) setEv(false); else if (s.lens) setLens(null);
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [ev]);

  const apply = useCallback((i: Intent): string => {
    const { snap: s, view: v } = state.current; const items = s?.atlas.items ?? [];
    switch (i.t) {
      case "self": return "Already on the Physics Control Center.";
      case "layer": setView(nextView(v, i)); setSel(null); go("atlas"); return i.layer === "all" ? "Showing every layer." : `Switched to the ${i.layer === "crm" ? "CRM" : "project"} layer.`;
      case "lane": setView(nextView(v, i)); go("atlas"); return `Showing Lane ${i.lane}.`;
      case "facet": setView(nextView(v, i)); go("atlas"); return "Showing bottlenecks only.";
      case "clear": setView(DEFAULT_VIEW); setSel(null); return "Back to the full atlas.";
      case "tab": go(lensOfTab(i.tab)); return i.tab === "charts" ? "Showing the hill-climb graphs." : i.tab === "control" ? "Showing decisions and how close we are." : "Showing the atlas.";
      case "focus": {
        const node = climbNode(i.id, items);
        const chart = i.chart ?? i.id;
        if (state.current.lens && state.current.lens !== "atlas" && state.current.lens !== "decisions" && CHARTS[chart]) { go(lensOfChart(chart)); setChartFocus(chart); return `Focused ${i.id.toUpperCase()}.`; }
        if (node) { setView(DEFAULT_VIEW); go("atlas"); setSel(node); setChartFocus(chart); return `Focused ${i.id.toUpperCase()}.`; }
        go(CHARTS[chart] ? lensOfChart(chart) : "climb"); setChartFocus(chart); return `Showing ${i.id.toUpperCase()}.`;
      }
    }
  }, [go]);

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
  useEffect(() => { if (chartFocus && lens && lens !== "atlas") document.getElementById(`pcc-${chartFocus}`)?.scrollIntoView({ block: "start", behavior: "smooth" }); }, [chartFocus, lens]);

  // share where this human is looking (layer, lens, zoom, node) so others can Follow; following mirrors all of it
  useEffect(() => { room.where({ layer: view.layer, focusedNodeId: sel, lens: lens ?? "now", zoom }); }, [room, view.layer, sel, lens, zoom]);
  const follow = useCallback((w: Where) => {
    const layer = LAYERS.some(([k]) => k === w.layer) ? (w.layer as Layer) : null;
    if (layer && layer !== state.current.view.layer) setView({ ...DEFAULT_VIEW, layer });
    const z = asZoom(w.zoom);
    if (w.lens === "now" || (w.lens === undefined && z === 0)) { setLens(null); setEv(false); }
    else { setLens(isLens(w.lens) ? w.lens : "atlas"); setEv(z === 2 && w.lens !== "atlas"); }
    setSel(w.focusedNodeId ?? null);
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

  const blocked = snap.decisions.filter((d) => /block/i.test(d.status));
  const nowDec = now?.decisionId ? snap.decisions.find((d) => d.id === now.decisionId) ?? null : null;
  const charts = lens === "money" || lens === "climb" || lens === "compete" ? LENS_CHARTS[lens] : [];
  return (
    <div className="pcc" data-testid="pcc" data-theme={theme} data-layer={view.layer} data-tab={tab} data-lens={lens ?? "now"} data-zoom={zoom}>
      <header className="pcc-top">
        <div className="pcc-brand"><b>Physics Control Center</b><small>{all.length} nodes · {snap.decisions.length} open decisions · {blocked.length} blocked</small></div>
        {rs.enabled && <PresenceBar room={room} state={rs} following={following} onFollow={setFollowing} onInvite={() => setInvite(true)} />}
        {said && <span className="pcc-said" role="status" aria-live="polite">{said}</span>}
      </header>
      <RoomStrip room={room} state={rs} />

      <main className="pcc-main">
        {lens === null && (
          <section className="pcc-now" aria-label="Now">
            <div className="pcc-nowcard" data-testid="now-card">
              <small className="pcc-eyebrow">Needs you now{now ? ` · ${now.owner}` : ""}</small>
              <h1>{now ? now.sentence : "Nothing is waiting on you."}</h1>
              <div className="pcc-now-actions">
                {now && nowDec && now.kind
                  ? <button className="pcc-primary" data-testid="now-action" onClick={() => void pick(nowDec, now.kind!)}>{now.verb}</button>
                  : <button className="pcc-primary" data-testid="now-action" onClick={() => go("decisions")}>{now ? "Open decisions" : "Review decisions"}</button>}
                <button className="pcc-secondary" data-testid="open-singularity" onClick={() => go("singularity")}>3D Singularity Arena →</button>
              </div>
              {nowDec && <small className="pcc-nowfoot">Records your pick; nothing runs until the owner approves.</small>}
            </div>
            <div className="pcc-vitals" aria-label="Vital signs">{vs.map((v) => <VitalStrip key={v.id} v={v} onOpen={() => go(v.lens)} />)}</div>
          </section>
        )}

        {lens !== null && (
          <div className="pcc-lenshead">
            <button className="pcc-back" onClick={() => go(null)} aria-label="Back to Now">← Now</button>
            <h2>{LENS_TITLE[lens]}</h2>
            {lens !== "atlas" && <button className={`pcc-evbtn${ev ? " on" : ""}`} aria-pressed={ev} data-testid="evidence-toggle" onClick={() => setEv((x) => !x)}>Evidence</button>}
          </div>
        )}

        {lens === "singularity" && <SingularityLens snap={snap} onOpenLens={go} />}

        {lens === "atlas" && (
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

        {charts.length > 0 && (
          <section className="pcc-charts" aria-label={LENS_TITLE[lens!]}>
            {charts.map((id) => { const c = CHARTS[id]!; return <article key={id} id={`pcc-${id}`} className={`pcc-card${chartFocus === id ? " focus" : ""}`} data-testid={`chart-${id}`}><h2>{c.title}</h2><p>{c.sub}</p>{c.el(snap)}</article>; })}
          </section>
        )}

        {lens === "decisions" && (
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

        {lens !== null && ev && lens !== "atlas" && (
          <aside className="pcc-evidence" data-testid="evidence" aria-label={`${LENS_TITLE[lens]} evidence`}>
            <button className="pcc-x" onClick={() => setEv(false)} aria-label="Close evidence">×</button>
            <small className="pcc-kind">Evidence · {LENS_TITLE[lens]}</small>
            <ul>{evidenceFor(lens, snap).map((r, i) => (
              <li key={i} data-prov={r.prov}><span className="pcc-el">{r.label}</span><b>{r.value}</b><span className={`pcc-prov p-${r.prov}`} data-testid="prov">{r.prov}</span><small>{r.as_of ? `${r.as_of} · ` : ""}{r.src}</small></li>
            ))}</ul>
          </aside>
        )}
      </main>

      <nav className="pcc-dock" role="tablist" aria-label="Lenses">
        {LENSES.map(([k, l]) => <button key={k} role="tab" aria-selected={lens === k} className={lens === k ? "on" : ""} onClick={() => go(k)}>{l}</button>)}
      </nav>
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

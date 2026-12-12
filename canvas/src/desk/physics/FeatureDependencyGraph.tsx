import { useMemo, useState } from "react";
import { BADGE, COLUMNS, FOCUS_PILLS, LAYOUT, activeReach, edgePath, layout, rankBars, type FgBar, type FgData, type FocusId } from "./feature-graph";

const Bars = ({ title, rows, testid }: { title: string; rows: FgBar[]; testid: string }) => (
  <section className="fg-panel" data-testid={testid}>
    <h3>{title}</h3>
    {rankBars(rows).map((r) => (
      <div className="fg-bar" key={r.name} title={`${r.name}: ${r.label}`}>
        <span className="fg-bn">{r.name}</span>
        <span className="fg-track"><i className={`s-${r.status}`} style={{ width: `${r.pct}%` }} /></span>
        <b className={`s-${r.status}`}>{r.label}</b>
      </div>
    ))}
  </section>
);

export function FeatureDependencyGraph({ data }: { data: FgData }) {
  const [focus, setFocus] = useState<FocusId>("all");
  const [sel, setSel] = useState<string | null>(null);
  const [hov, setHov] = useState<string | null>(null);
  const { boxes, groupLabels, height } = useMemo(() => layout(data), [data]);
  const byId = useMemo(() => new Map(data.nodes.map((n) => [n.id, n])), [data]);
  const selected = sel && byId.has(sel) ? sel : null;
  const act = useMemo(() => activeReach(data, focus, selected ?? hov), [data, focus, selected, hov]);
  const node = selected ? byId.get(selected)! : null;
  const conn = node ? data.edges.filter((e) => e.s === node.id || e.t === node.id) : [];
  const L = LAYOUT;

  return (
    <div className="fg" data-testid="feature-graph" data-focus={focus} data-selected={selected ?? ""}>
      <div className="fg-bar-top">
        <div className="fg-pills" role="group" aria-label="Outcome focus">
          {FOCUS_PILLS.map(([k, l]) => (
            <button key={k} className={focus === k ? "on" : ""} aria-pressed={focus === k} data-focus={k} onClick={() => { setFocus(k); setSel(null); }}>{l}</button>
          ))}
        </div>
        <div className="fg-legend" aria-label="Legend">
          {(["lift", "bifurcated", "hurt", "pilot"] as const).map((s) => <span key={s}><i className={`s-${s}`} />{BADGE[s]}</span>)}
        </div>
      </div>

      <div className="fg-box">
        <svg className="fg-svg" viewBox={`0 0 ${L.width} ${height}`} role="group" aria-label="Causal feature dependency graph" data-testid="fg-svg" style={{ aspectRatio: `${L.width} / ${height}` }}>
          {COLUMNS.map((c, i) => <text key={c} x={L.colX[i]} y={16} className="fg-col">{`${i + 1} · ${c}`}</text>)}
          {groupLabels.map((g) => <text key={g.label} x={L.colX[0]} y={g.y} className="fg-grp">{g.label}</text>)}
          <g>
            {data.edges.map((e, i) => {
              const a = boxes.get(e.s), b = boxes.get(e.t); if (!a || !b) return null;
              const on = !act || act.edges.has(i);
              return <path key={i} d={edgePath(a, b)} className={`fg-edge s-${e.p}${on ? "" : " dim"}${act && on ? " lit" : ""}`} strokeWidth={(act && on ? e.w * 1.05 : e.w * 0.72)} data-edge={`${e.s}>${e.t}`}><title>{e.note}</title></path>;
            })}
          </g>
          <g>
            {data.nodes.map((n) => {
              const b = boxes.get(n.id)!; const on = !act || act.nodes.has(n.id);
              return (
                <g key={n.id} className={`fg-node s-${n.status}${on ? "" : " dim"}${selected === n.id ? " sel" : ""}`} data-id={n.id} data-dim={on ? "0" : "1"}
                  role="button" tabIndex={0} aria-pressed={selected === n.id} aria-label={`${n.title}. ${BADGE[n.status]}. ${n.sub}`}
                  onClick={() => setSel(selected === n.id ? null : n.id)} onMouseEnter={() => setHov(n.id)} onMouseLeave={() => setHov(null)} onFocus={() => setHov(n.id)} onBlur={() => setHov(null)}
                  onKeyDown={(ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); setSel(selected === n.id ? null : n.id); } }}>
                  <title>{`${n.title}: ${n.sub}`}</title>
                  <rect className="fg-rect" x={b.x} y={b.y} width={b.w} height={b.h} rx={8} />
                  <rect className="fg-stripe" x={b.x} y={b.y + 1} width={4} height={b.h - 2} rx={2} />
                  <text className="fg-t" x={b.x + 12} y={b.y + b.h / 2 - 3}>{n.title}</text>
                  <text className="fg-s" x={b.x + 12} y={b.y + b.h / 2 + 12}>{n.sub}</text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      <aside className={`fg-insp${node ? " open" : ""}`} data-testid="fg-inspector" aria-live="polite">
        {node ? (
          <>
            <div>
              <h3>{node.title} <span className={`fg-badge s-${node.status}`} data-testid="fg-badge">{BADGE[node.status]}</span></h3>
              <p>{node.desc}</p>
              <div className="fg-chips">{node.metrics.map((m) => <span key={m}>{m}</span>)}</div>
            </div>
            <ul className="fg-edges" aria-label="Connected edges">
              {conn.map((e) => { const o = byId.get(e.s === node.id ? e.t : e.s)!; return <li key={`${e.s}>${e.t}`} className={`s-${e.p}`}><b>{e.s === node.id ? "→" : "←"} {o.title}</b> {e.note}</li>; })}
            </ul>
            <button className="fg-clear" onClick={() => setSel(null)} aria-label="Clear selection">Clear</button>
          </>
        ) : <p className="fg-hint">Select any node to light its full upstream and downstream causal path. Pills light every cause of one outcome.</p>}
      </aside>

      <div className="fg-grid">
        <Bars title="Output-quality leverage" rows={data.leverage.quality} testid="fg-bars-quality" />
        <Bars title="Token / spend leverage" rows={data.leverage.spend} testid="fg-bars-spend" />
      </div>

      <section className="fg-panel fg-quar" data-testid="fg-quarantine">
        <h3>Quarantined confounders & silly mistakes · {data.quarantined.length} excluded</h3>
        <p className="fg-hint">Kept off every edge above so the causal paths stay clean.</p>
        <ul>{data.quarantined.map((q, i) => <li key={q.title}><b>{i + 1}. {q.title}</b><span>{q.note}</span></li>)}</ul>
      </section>
    </div>
  );
}

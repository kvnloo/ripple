import { useMemo, useState, type ReactNode } from "react";
import type { Telemetry } from "./model";
import { leaderboardOf, paretoOf, val, runwayOf, budgets, type Live } from "./live";

/** Hand-rolled SVG charts in the atlas's dark type. Every number comes from the snapshot; gaps are named, never filled in. */
const W = 560, H = 260, M = { l: 64, r: 16, t: 14, b: 38 };
/** Living Night: hue = state only (teal measured, coral cliff/waste, amber caution, gold target). Categorical series get an ivory lightness ramp, never a hue. */
export const TONE = { ok: "#6fb8ad", bad: "#d8786b", warn: "#d9a441", target: "#d7b986" };
const COLORS = ["#ece8df", "#c4bfb2", "#9d988c", "#7a766c", "#dcd6c8", "#b0ab9f"];
const INK = "#ece8df", MUTE = "#8d887c", LINE = "#2a2923";

type Sc = (v: number) => number;
const lin = (d0: number, d1: number, r0: number, r1: number): Sc => (v) => r0 + ((v - d0) / (d1 - d0 || 1)) * (r1 - r0);
const lg = (d0: number, d1: number, r0: number, r1: number): Sc => (v) => r0 + ((Math.log(v) - Math.log(d0)) / (Math.log(d1) - Math.log(d0) || 1)) * (r1 - r0);
const ext = (xs: number[], pad = 0.08): [number, number] => { const a = Math.min(...xs), b = Math.max(...xs), p = (b - a || Math.abs(a) || 1) * pad; return [a - p, b + p]; };
const ticks = (a: number, b: number, n = 5) => { const s = (b - a) / n, mag = 10 ** Math.floor(Math.log10(s || 1)), step = [1, 2, 5, 10].map((k) => k * mag).find((k) => k >= s) ?? mag; const out: number[] = []; for (let v = Math.ceil(a / step) * step; v <= b + 1e-9; v += step) out.push(+v.toPrecision(10)); return out; };
const fmt = (v: number) => Math.abs(v) >= 1000 ? v.toLocaleString("en", { maximumFractionDigits: 0 }) : Math.abs(v) >= 10 ? String(+v.toFixed(1)) : String(+v.toPrecision(3));

function Frame({ xs, ys, xl, yl, xt, yt, children }: { xs: Sc; ys: Sc; xl: string; yl: string; xt: number[]; yt: number[]; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" className="pcc-svg">
      {yt.map((v) => <g key={`y${v}`}><line x1={M.l} x2={W - M.r} y1={ys(v)} y2={ys(v)} stroke={LINE} /><text x={M.l - 8} y={ys(v) + 4} textAnchor="end" fill={MUTE} fontSize="12.5">{fmt(v)}</text></g>)}
      {xt.map((v) => <g key={`x${v}`}><line x1={xs(v)} x2={xs(v)} y1={H - M.b} y2={H - M.b + 4} stroke={MUTE} /><text x={xs(v)} y={H - M.b + 17} textAnchor="middle" fill={MUTE} fontSize="12.5">{fmt(v)}</text></g>)}
      <text x={(M.l + W - M.r) / 2} y={H - 6} textAnchor="middle" fill={MUTE} fontSize="13">{xl}</text>
      <text transform={`translate(11 ${(M.t + H - M.b) / 2}) rotate(-90)`} textAnchor="middle" fill={MUTE} fontSize="13">{yl}</text>
      {children}
    </svg>
  );
}
const Legend = ({ items }: { items: [string, string][] }) => <div className="pcc-legend">{items.map(([c, l]) => <span key={l}><i style={{ background: c }} />{l}</span>)}</div>;
export const Note = ({ children }: { children: ReactNode }) => <p className="pcc-note">{children}</p>;

export function VqccChart({ t }: { t: Telemetry }) {
  const v = t.climbs.vqcc; if (!v?.series.length) return <Note>No VQCC series in this snapshot.</Note>;
  const lams = [...new Set(v.series.map((s) => s.lam_w))].sort((a, b) => a - b), ms = [...new Set(v.series.map((s) => s.m_thc))].sort((a, b) => a - b);
  const col = (l: number) => COLORS[lams.indexOf(l) % COLORS.length]!;
  const panel = (key: "lambda_end" | "frobenius_end", label: string) => {
    const [y0, y1] = ext(v.series.map((s) => s[key])), xs = lin(ms[0]! - 8, ms.at(-1)! + 8, M.l, W - M.r), ys = lin(y0, y1, H - M.b, M.t);
    return (
      <Frame xs={xs} ys={ys} xl="THC rank M" yl={label} xt={ms} yt={ticks(y0, y1)}>
        {lams.map((l) => { const pts = v.series.filter((s) => s.lam_w === l).sort((a, b) => a.m_thc - b.m_thc); return <g key={l}><polyline fill="none" stroke={col(l)} strokeWidth="2" points={pts.map((p) => `${xs(p.m_thc)},${ys(p[key])}`).join(" ")} />{pts.map((p) => <circle key={p.m_thc} cx={xs(p.m_thc)} cy={ys(p[key])} r="3.4" fill={col(l)} />)}</g>; })}
      </Frame>
    );
  };
  const [cx0, cx1] = ext(v.series.map((s) => s.cost_proxy)), [ly0, ly1] = ext(v.series.map((s) => s.lambda_end));
  const xs = lin(cx0, cx1, M.l, W - M.r), ys = lin(ly0, ly1, H - M.b, M.t);
  const front = v.series.filter((a) => !v.series.some((b) => b !== a && b.cost_proxy <= a.cost_proxy && b.lambda_end <= a.lambda_end && (b.cost_proxy < a.cost_proxy || b.lambda_end < a.lambda_end))).sort((a, b) => a.cost_proxy - b.cost_proxy);
  return (
    <div className="pcc-grid3">
      <figure><figcaption>λ<sub>THC</sub> vs rank M</figcaption>{panel("lambda_end", "λ_THC (lower is better)")}</figure>
      <figure><figcaption>Frobenius error vs rank M</figcaption>{panel("frobenius_end", "Frobenius error")}</figure>
      <figure><figcaption>Resource frontier</figcaption>
        <Frame xs={xs} ys={ys} xl="cost proxy (Toffoli/qubit counts not in receipts)" yl="λ_THC" xt={ticks(cx0, cx1)} yt={ticks(ly0, ly1)}>
          <polyline fill="none" stroke={INK} strokeOpacity=".5" strokeDasharray="4 4" points={front.map((p) => `${xs(p.cost_proxy)},${ys(p.lambda_end)}`).join(" ")} />
          {v.series.map((p, i) => <circle key={i} cx={xs(p.cost_proxy)} cy={ys(p.lambda_end)} r={front.includes(p) ? 5 : 3.4} fill={col(p.lam_w)} stroke={front.includes(p) ? INK : "none"} />)}
        </Frame>
      </figure>
      <Legend items={lams.map((l) => [col(l), `λ_w ${l}`] as [string, string]).concat([["#ece8df", "outlined = frontier"]])} />
      {v.invsqrt_configs && <Note>{v.invsqrt_configs.passing} of {v.invsqrt_configs.checked} invsqrt configs pass. {v.note}</Note>}
    </div>
  );
}

export function SquaresChart({ t }: { t: Telemetry }) {
  const q = t.climbs.squares; if (!q?.series.length) return <Note>No Squares series in this snapshot.</Note>;
  const s = [...q.series].sort((a, b) => a.n - b.n), n0 = s[0]!.n, n1 = s.at(-1)!.n;
  const xs = lin(n0, n1, M.l, W - M.r);
  const [y0, y1] = ext(s.map((p) => p.L)), ysL = lin(y0, y1, H - M.b, M.t);
  const [e0, e1] = ext(s.flatMap((p) => [p.trivial_term, p.kaggle_term]).concat(0)), ysE = lin(e0, e1, H - M.b, M.t);
  const area = `${s.map((p) => `${xs(p.n)},${ysE(p.trivial_term)}`).join(" ")} ${[...s].reverse().map((p) => `${xs(p.n)},${ysE(p.kaggle_term)}`).join(" ")}`;
  return (
    <div className="pcc-grid2">
      <figure><figcaption>L(n) · side length of the packing square</figcaption>
        <Frame xs={xs} ys={ysL} xl={`n (${n0}–${n1} verified; 101–300 not yet run)`} yl="L(n)" xt={ticks(n0, n1)} yt={ticks(y0, y1)}>
          <polyline fill="none" stroke="#6fb8ad" strokeWidth="2" points={s.map((p) => `${xs(p.n)},${ysL(p.L)}`).join(" ")} />
          {s.map((p) => <circle key={p.n} cx={xs(p.n)} cy={ysL(p.L)} r="2.6" fill={p.iv_valid === false ? "#d8786b" : "#6fb8ad"} />)}
        </Frame>
      </figure>
      <figure><figcaption>Excess term: achieved vs trivial · shaded = gap won</figcaption>
        <Frame xs={xs} ys={ysE} xl="n" yl="excess term (lower is better)" xt={ticks(n0, n1)} yt={ticks(e0, e1)}>
          <polygon points={area} fill="#6fb8ad" fillOpacity=".18" />
          <polyline fill="none" stroke={MUTE} strokeDasharray="4 3" points={s.map((p) => `${xs(p.n)},${ysE(p.trivial_term)}`).join(" ")} />
          <polyline fill="none" stroke="#6fb8ad" strokeWidth="2" points={s.map((p) => `${xs(p.n)},${ysE(p.kaggle_term)}`).join(" ")} />
        </Frame>
      </figure>
      <Legend items={[["#6fb8ad", "L(n)"], ["#8d887c", "trivial baseline"], ["#6fb8ad", "achieved"]]} />
      <Note>{q.n_improved_over_trivial} n beat trivial · {q.n_nagamochi_exact} are Nagamochi-exact · {q.excess_reduction_pct}% of trivial excess removed. {q.note}</Note>
    </div>
  );
}

const SHORT: Record<string, string> = { "gemini-4-neon": "Neon", "gemini-3-flash-preview": "Flash", "gemma-4-26b": "Gemma-4-26B" };
export function PleChart({ t }: { t: Telemetry }) {
  const p = t.climbs.ple?.points; if (!p?.length) return <Note>No PLE points in this snapshot.</Note>;
  const models = [...new Set(p.map((x) => x.model))];
  const [x0, x1] = [Math.min(...p.map((x) => x.usd_per_task)) / 1.6, Math.max(...p.map((x) => x.usd_per_task)) * 1.6];
  const xs = lg(x0, x1, M.l, W - M.r), [y0, y1] = [Math.min(0.9, ...p.map((x) => x.score)) - 0.02, 1.04], ys = lin(y0, y1, H - M.b, M.t);
  const xt = [0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20].filter((v) => v >= x0 && v <= x1);
  const missing = !models.some((m) => /gemma/i.test(m));
  return (
    <div>
      <Frame xs={xs} ys={ys} xl="$ per task (log)" yl="accuracy" xt={xt} yt={ticks(y0, y1, 4).filter((v) => v <= 1.001)}>
        {p.map((x, i) => { const c = COLORS[models.indexOf(x.model) % COLORS.length]!; return (
          <g key={i}>{x.conditional_audit ? <rect x={xs(x.usd_per_task) - 6} y={ys(x.score) - 6} width="12" height="12" fill={c} /> : <circle cx={xs(x.usd_per_task)} cy={ys(x.score)} r="6.5" fill="none" stroke={c} strokeWidth="2.4" />}
            <text x={xs(x.usd_per_task)} y={ys(x.score) - 12} textAnchor="middle" fill={INK} fontSize="12.5">${x.usd_per_task.toFixed(3)}</text></g>); })}
      </Frame>
      <Legend items={models.map((m, i) => [COLORS[i % COLORS.length]!, SHORT[m] ?? m] as [string, string]).concat([["#8d887c", "ring = full audit · square = conditional audit"]])} />
      {missing && <Note>Gemma-4-26B has no run in the committed receipts, so it is not plotted. K7 is the first real-model run.</Note>}
    </div>
  );
}

/**
 * Compete Pareto from the live block: Y = local graded mean, X = $/task on a LOG axis that spans every arm (a $7/task arm is
 * not clipped). Ring radius = calls over the 200k-token price cliff. Unscored arms are listed, never plotted at 0. The Kaggle
 * leaderboard score is on a different scale, so it is a separate rail and never a point on this axis.
 */
export function LivePleChart({ live }: { live: Live }) {
  const P = paretoOf(live), lb = leaderboardOf(live), th = live.ple.threshold;
  const [hov, setHov] = useState<string | null>(null), [selA, setSelA] = useState<string | null>(null);
  const act = hov ?? selA;
  if (!P.points.length) return <Note>No scored arms yet. {P.hollowArms.length} arm(s) are hollow until a graded run lands.</Note>;
  const xs = lg(P.xDomain[0], P.xDomain[1], M.l, W - M.r), ys = lin(0, 1, H - M.b, M.t);
  const sorted = [...P.points].sort((a, b) => a.x - b.x);
  const front = sorted.filter((p) => p.frontier);
  return (
    <div>
      <Frame xs={xs} ys={ys} xl="$ per task (log)" yl="local graded mean" xt={P.xTicks} yt={[0, 0.25, 0.5, 0.75, 1]}>
        <line x1={M.l} x2={W - M.r} y1={ys(th)} y2={ys(th)} stroke="#9be36b" strokeDasharray="4 4" opacity="0.7" />
        <text x={W - M.r - 2} y={ys(th) - 4} textAnchor="end" fill="#9be36b" fontSize="11">target {th.toFixed(2)}</text>
        {front.length > 1 && <polyline fill="none" stroke={MUTE} strokeDasharray="2 3" points={front.map((p) => `${xs(p.x)},${ys(p.y)}`).join(" ")} />}
        {sorted.map((p, i) => { const c = COLORS[i % COLORS.length]!, cx = xs(p.x), cy = ys(p.y), on = act === p.id; return (
          <g key={p.id} data-testid="pareto-point" data-arm={p.id} data-cliff={p.cliff} data-active={on} tabIndex={0} role="button" aria-label={`${p.label}, mean ${p.y.toFixed(3)}, $${p.x.toFixed(2)} per task`} style={{ cursor: "pointer", outline: "none" }}
            onMouseEnter={() => setHov(p.id)} onMouseLeave={() => setHov(null)} onFocus={() => setHov(p.id)} onBlur={() => setHov(null)} onClick={() => setSelA(selA === p.id ? null : p.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelA(selA === p.id ? null : p.id); } }}>
            {on && <circle cx={cx} cy={cy} r={p.ring + 9} fill="none" stroke={INK} strokeWidth="1.4" />}
            {p.ring > 0 && <circle cx={cx} cy={cy} r={p.ring} fill="none" stroke="#ff6b5f" strokeWidth="1.6" opacity="0.8" />}
            <circle cx={cx} cy={cy} r="5" fill={c} fillOpacity={p.form === "solid" ? 1 : 0.45} stroke={c} strokeWidth="1.6" />
            <text x={cx} y={cy - p.ring - 6} textAnchor={cx > W - M.r - 150 ? "end" : cx < M.l + 150 ? "start" : "middle"} fill={INK} fontSize="11.5">{p.label} · n={p.n}</text></g>); })}
      </Frame>
      <Legend items={[["#8f8a80", "x = dollars per task, log scale"], ["#ff6b5f", "ring = calls over 200k tokens (the price cliff)"], ["#9be36b", "dashed = 0.90 target"]]} />
      <div className="pcc-lb" data-testid="pareto-leaderboard" style={{ margin: "8px 0 0", padding: "8px 10px", border: `1px solid ${LINE}`, borderRadius: 8, fontSize: 12.5, color: MUTE }}>
        <b style={{ color: INK }}>Kaggle leaderboard (own scale, not the axis above)</b>
        {" "}leader {lb.leader ?? "unknown"} · ours {lb.oursHollow ? "○ none submitted yet" : lb.ours}{lb.gapPct != null ? ` · gap ${lb.gapPct}%` : ""}
      </div>
      <LbTable live={live} act={act} sel={selA} setHov={setHov} setSel={setSelA} />
      {P.hollowArms.length > 0 && <Note>Hollow rows (○) are not plotted: no graded mean or no cost yet ({P.hollowArms.map((h) => `${h.label} n=${h.n}`).join(", ")}). They are never drawn at $0.</Note>}
    </div>
  );
}

type LbKey = "label" | "n" | "mean" | "cost" | "cliff";
/** Sortable profile table bound to the chart: hover or focus a row and its dot lights up (and the reverse); click pins it. Unmeasured cells read "—". */
function LbTable({ live, act, sel, setHov, setSel }: { live: Live; act: string | null; sel: string | null; setHov: (id: string | null) => void; setSel: (id: string | null) => void }) {
  const [key, setKey] = useState<LbKey>("mean"), [dir, setDir] = useState<1 | -1>(-1);
  const th = live.ple.threshold;
  const rows = useMemo(() => {
    const k = (a: Live["ple"]["arms"][number]): number | string => key === "label" ? a.label : key === "n" ? a.n : key === "mean" ? val(a.mean) ?? -1 : key === "cost" ? val(a.usd_per_task) ?? Infinity : val(a.cliff_calls) ?? -1;
    return [...live.ple.arms].sort((a, b) => { const x = k(a), y = k(b); return (x < y ? -1 : x > y ? 1 : 0) * dir; });
  }, [live, key, dir]);
  const head = (k: LbKey, label: string) => <th scope="col" aria-sort={key === k ? (dir === 1 ? "ascending" : "descending") : "none"}><button data-testid={`lb-sort-${k}`} onClick={() => { if (key === k) setDir((d) => (d === 1 ? -1 : 1)); else { setKey(k); setDir(k === "label" || k === "cost" ? 1 : -1); } }}>{label}{key === k ? (dir === 1 ? " ▲" : " ▼") : ""}</button></th>;
  return (
    <div className="pcc-lbt" data-testid="lb-table">
      <table>
        <thead><tr>{head("label", "Profile")}{head("mean", "Mean")}{head("n", "n")}{head("cost", "$/task")}{head("cliff", ">200k calls")}</tr></thead>
        <tbody>{rows.map((a) => { const m = val(a.mean), c = val(a.usd_per_task), cl = val(a.cliff_calls), plotted = m != null && c != null && c > 0; return (
          <tr key={a.id} data-testid="lb-row" data-arm={a.id} className={`${act === a.id ? "on" : ""}${sel === a.id ? " pinned" : ""}${plotted ? "" : " is-hollow"}`} tabIndex={0} aria-selected={sel === a.id}
            onMouseEnter={() => setHov(a.id)} onMouseLeave={() => setHov(null)} onFocus={() => setHov(a.id)} onBlur={() => setHov(null)} onClick={() => setSel(sel === a.id ? null : a.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSel(sel === a.id ? null : a.id); } }}>
            <th scope="row">{plotted ? "" : "○ "}{a.label}</th>
            <td className={m != null && m >= th ? "is-at" : ""}>{m == null ? "—" : m.toFixed(4)}</td><td>{a.n}</td>
            <td>{c == null ? "—" : `$${c.toFixed(2)}`}</td><td className={cl != null && cl > 0 ? "is-bad" : ""}>{cl == null ? "—" : cl}</td>
          </tr>); })}</tbody>
      </table>
    </div>
  );
}

export function CairnChart({ t }: { t: Telemetry }) {
  const r = t.climbs.cairn?.receipts.filter((x) => x.speedup != null); if (!r?.length) return <Note>No Cairn receipts in this snapshot.</Note>;
  const targets = [...new Set(r.map((x) => x.target))], waves = [...new Set(r.map((x) => x.wave))].sort((a, b) => a - b);
  const [w0, w1] = [Math.min(...waves) - 0.4, Math.max(...waves) + 0.4], xs = lin(w0, w1, M.l, W - M.r);
  const [y0, y1] = ext(r.map((x) => x.speedup!).concat(1), 0.1), ys = lin(Math.max(0, y0), y1, H - M.b, M.t);
  return (
    <div>
      <Frame xs={xs} ys={ys} xl="wave" yl="speedup vs original (×)" xt={waves} yt={ticks(Math.max(0, y0), y1)}>
        <line x1={M.l} x2={W - M.r} y1={ys(1)} y2={ys(1)} stroke={MUTE} strokeDasharray="3 4" />
        {targets.map((tg, i) => {
          const c = COLORS[i % COLORS.length]!, rows = r.filter((x) => x.target === tg).sort((a, b) => a.wave - b.wave);
          let best = 0; const line = rows.filter((x) => x.passed && x.bit_exact).map((x) => { best = Math.max(best, x.speedup!); return [x.wave, best] as [number, number]; });
          return <g key={tg}>{line.length > 1 && <polyline fill="none" stroke={c} strokeWidth="2" points={line.map(([w, v]) => `${xs(w)},${ys(v)}`).join(" ")} />}
            {rows.map((x, j) => <circle key={j} cx={xs(x.wave) + (i - 1.5) * 4} cy={ys(x.speedup!)} r="4" fill={x.passed ? c : "none"} stroke={c} strokeWidth="1.8" />)}</g>;
        })}
      </Frame>
      <Legend items={targets.map((tg, i) => [COLORS[i % COLORS.length]!, tg] as [string, string]).concat([["#8d887c", "filled = passed gate · hollow = failed · line = best bit-exact"]])} />
    </div>
  );
}

/** Live total $/hr from the hourly publisher; cliff (>200k) breaches are rings on the points. Unknown runway stays hollow text, not a line. */
function LiveBurn({ rows }: { rows?: NonNullable<Telemetry["live_roi"]> }) {
  if (!rows?.length) return <Note>No live burn rows yet — the hourly publisher has not written any.</Note>;
  const x = rows.map((_, i) => i), y = rows.map((r) => r.total_burn_hr);
  const [y0, y1] = [0, Math.max(...y) * 1.15], xs = lin(0, Math.max(1, rows.length - 1), M.l, W - M.r), ys = lin(y0, y1, H - M.b, M.t);
  const last = rows.at(-1)!;
  return (
    <div data-testid="live-burn">
      <Frame xs={xs} ys={ys} xl={`last ${rows.length} hourly reads · latest ${last.ts_utc.slice(11, 16)}Z`} yl="$/hr" xt={x.length > 8 ? [] : x} yt={ticks(y0, y1, 4)}>
        <polyline fill="none" stroke={TONE.ok} strokeWidth="2.4" points={rows.map((r, i) => `${xs(i)},${ys(r.total_burn_hr)}`).join(" ")} />
        {rows.map((r, i) => <g key={i}><circle cx={xs(i)} cy={ys(r.total_burn_hr)} r="4.5" fill={TONE.ok} />{i > 0 && r.over_200k_total > rows[i - 1]!.over_200k_total && <circle cx={xs(i)} cy={ys(r.total_burn_hr)} r="9" fill="none" stroke={TONE.bad} strokeWidth="2" />}</g>)}
      </Frame>
      <Legend items={[[TONE.ok, `now $${last.total_burn_hr.toFixed(2)}/hr · cum $${last.est_cum_spend_usd.toFixed(0)}`], [TONE.bad, `ring = new >200k cliff calls (${last.over_200k_total} total, +$${last.cliff_extra_usd_total.toFixed(2)} surcharge)`]]} />
    </div>
  );
}

/** $90k credit runway, kept apart from the $5k Stage-1 cap. Hollow leaves read "—". */
export function RunwayStrip({ live }: { live: Live }) {
  const r = runwayOf(live), rw = live.cost.runway, b = budgets(live), d = (n: number | null) => (n == null ? "—" : `$${n.toLocaleString("en", { maximumFractionDigits: 0 })}`);
  return (
    <div className="pcc-runway" data-testid="runway-strip">
      <div><span>Credit left</span><b>{d(val(rw.credit_remaining))}</b><small>of {d(b.creditBudget)} grant</small></div>
      <div><span>Burn pace</span><b>{r.pacePct == null ? "—" : `${r.pacePct}%`}</b><small>{r.underUse ? "under linear pace" : r.pacePct == null ? "pace unknown" : "on or above pace"}</small></div>
      <div><span>Freeze</span><b>{r.daysToFreeze == null ? "—" : `${r.daysToFreeze.toFixed(1)} d`}</b><small>Dec 20 credit freeze</small></div>
      <div><span>Stage-1 cap</span><b>{d(b.stage1Cap)}</b><small>separate budget, never summed</small></div>
    </div>
  );
}

const usd0 = (n: number) => `$${n.toLocaleString("en", { maximumFractionDigits: 0 })}`;

/** Spent-vs-cap bar. The summary sits on its own left-aligned line so it can never clip off the right edge (360-390px). */
function SpentBar({ spent, remaining, cap }: { spent: number; remaining: number; cap: number }) {
  const w = W - M.l - M.r, sw = Math.max(2, Math.min(1, spent / cap) * w);
  return (
    <svg viewBox={`0 0 ${W} 50`} className="pcc-svg" role="img" data-testid="burn-spent">
      <rect x={M.l} y="6" width={w} height="10" fill={LINE} />
      <rect x={M.l} y="6" width={sw} height="10" fill={TONE.bad} />
      <text x={M.l} y="38" fill={INK} fontSize="13">spent ${spent.toFixed(2)} · remaining {usd0(remaining)} of {usd0(cap)}</text>
    </svg>
  );
}

export function BurnChart({ t, live }: { t: Telemetry; live?: Live | null }) {
  const b = t.burn, actual = (b.actual_by_track ?? []).filter((a) => a.usd > 0);
  const bars = b.allocations.filter((a) => a.usd > 0), cap = b.budget_usd, w = W - M.l - M.r;
  let acc = 0;
  const runway = live ? "The $90k credit runway above is a separate budget from the $5k Stage-1 cap." : "The credit balance and freeze date are not in this snapshot, so no runway is drawn.";
  if (actual.length > 0) {
    const total = actual.reduce((n, a) => n + a.usd, 0) || 1, X = (v: number) => M.l + (v / total) * w;
    return (
      <div>
        <svg viewBox={`0 0 ${W} 74`} className="pcc-svg" role="img" data-testid="burn-actual">
          <text x={M.l} y="18" fill={MUTE} fontSize="13">Actual spend by track · {usd0(total)} total</text>
          {actual.map((a, i) => { const x = X(acc); acc += a.usd; return <g key={a.track}><rect x={x} y="28" width={Math.max(1, X(a.usd) - M.l)} height="34" fill={COLORS[i % COLORS.length]} fillOpacity=".85" stroke="#0c0c0a" /><title>{a.label} {usd0(a.usd)} ({a.share_pct}%){a.source ? ` · ${a.source}` : ""}</title></g>; })}
        </svg>
        <Legend items={actual.map((a, i) => [COLORS[i % COLORS.length]!, `${a.label} ${usd0(a.usd)} (${Math.round(a.share_pct)}%)`] as [string, string])} />
        <SpentBar spent={b.spent_usd} remaining={b.remaining_usd} cap={cap} />
        {live && <RunwayStrip live={live} />}
        <LiveBurn rows={t.live_roi} />
        <Note>Bars are measured spend by track (Vertex proxy probes plus GCP audit logs). {b.allocations_superseded ? "The Dec 8 $5k Stage-1 plan was superseded once PLE Vertex sweeps began. " : ""}{runway}</Note>
      </div>
    );
  }
  const X = (v: number) => M.l + (v / cap) * w;
  return (
    <div>
      <svg viewBox={`0 0 ${W} 90`} className="pcc-svg" role="img" data-testid="burn-planned">
        <text x={M.l} y="18" fill={MUTE} fontSize="13">Planned Stage-1 cap (not actual spend) · ${cap.toLocaleString()}</text>
        {bars.map((a, i) => { const x = X(acc); acc += a.usd; return <g key={a.problem}><rect x={x} y="28" width={Math.max(1, X(a.usd) - M.l)} height="34" fill={COLORS[i % COLORS.length]} fillOpacity=".85" stroke="#0c0c0a" /><title>{a.problem} planned ${a.usd}</title></g>; })}
        <line x1={X(b.llm_hard_cap_usd)} x2={X(b.llm_hard_cap_usd)} y1="22" y2="70" stroke={INK} strokeDasharray="3 3" /><text x={Math.min(X(b.llm_hard_cap_usd) + 4, W - 150)} y="80" fill={INK} fontSize="12.5">LLM hard cap ${b.llm_hard_cap_usd}</text>
      </svg>
      <Legend items={bars.map((a, i) => [COLORS[i % COLORS.length]!, `${a.problem} planned $${a.usd.toFixed(0)}`] as [string, string])} />
      <SpentBar spent={b.spent_usd} remaining={b.remaining_usd} cap={cap} />
      {live && <RunwayStrip live={live} />}
      <LiveBurn rows={t.live_roi} />
      <Note>Allocation bars are the committed Stage-1 plan, not actual spend. {runway}</Note>
    </div>
  );
}

export function Gauge({ label, pct, text, sub, beat }: { label: string; pct: number | null; text: string; sub: string; beat?: boolean }) {
  const R = 44, C = 2 * Math.PI * R, k = pct == null ? (beat ? 1 : 0) : Math.max(0, Math.min(1, pct / 100));
  return (
    <div className="pcc-gauge" data-testid="gauge">
      <svg viewBox="0 0 110 110"><circle cx="55" cy="55" r={R} fill="none" stroke={LINE} strokeWidth="9" /><circle cx="55" cy="55" r={R} fill="none" stroke={beat ? "#6fb8ad" : "#6fb8ad"} strokeWidth="9" strokeLinecap="round" strokeDasharray={`${k * C} ${C}`} transform="rotate(-90 55 55)" opacity={pct == null && !beat ? 0.25 : 1} />
        <text x="55" y="61" textAnchor="middle" fill={INK} fontSize="19" fontWeight="600">{text}</text></svg>
      <b>{label}</b><small>{sub}</small>
    </div>
  );
}

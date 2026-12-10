import { useMemo, useState } from "react";
import type { Lens } from "./model";

/** War Room: suite champions, fleet and spend, the 29-task matrix, Kaggle. Everything is read from `snap.live`; a Leaf with v:null renders hollow ("—"), never 0. */
type L = { v: number | string | null; prov?: string; src?: string } | null | undefined;
const num = (l: L): number | null => (l && typeof l.v === "number" && Number.isFinite(l.v) ? l.v : null);
const f = (l: L, d = 2, pre = "", suf = "") => { const n = num(l); return n == null ? "—" : `${pre}${n.toFixed(d)}${suf}`; };
const usd = (l: L, d = 2) => f(l, d, "$");
const hollow = (l: L) => num(l) == null;
type Row = Record<string, any>;
const rows = (x: unknown): Row[] => (Array.isArray(x) ? (x as Row[]) : []);

const SUITES: [string, string][] = [["dev_29_live", "Dev-29 live"], ["dev_29_complete", "Dev-29 complete"], ["pareto_non_neon", "Pareto, non-neon"], ["fact1_3task", "Fact-1 · 3 tasks"], ["pilot_5task", "Pilot · 5 tasks"], ["union_ceiling", "Union ceiling"]];
const verdictClass = (v: string) => (/keep|ok|good/i.test(v) ? "ok" : /kill|stop|bad|waste/i.test(v) ? "bad" : "mid");

type SortKey = "name" | "uptime" | "llm" | "cache" | "n" | "mean";

export function WarRoomLens({ snap, onOpenLens }: { snap: unknown; onOpenLens: (l: Lens) => void }) {
  const live = ((snap as Row)?.live ?? null) as Row | null;
  const rec = rows(live?.ple?.recommended);
  const vms = rows(live?.cost?.vms);
  const tasks = rows(live?.ple?.tasks);
  const kaggle = rows(live?.cost?.kaggle);
  const waste = rows(live?.cost?.waste);
  const rw = (live?.cost?.runway ?? {}) as Row;
  const th = typeof live?.ple?.threshold === "number" ? live.ple.threshold : 0.9;
  const [sort, setSort] = useState<SortKey>("llm");
  const [dir, setDir] = useState<1 | -1>(-1);
  const [sel, setSel] = useState<string | null>(null);

  const sorted = useMemo(() => {
    const key = (v: Row): number | string => {
      switch (sort) {
        case "name": return String(v.name ?? "");
        case "uptime": return num(v.uptime_min) ?? -1;
        case "llm": return num(v.llm_usd) ?? -1;
        case "cache": return num(v.cache_pct) ?? -1;
        case "n": return num(v.graded_n) ?? -1;
        case "mean": return num(v.mean_reward) ?? -1;
      }
    };
    return [...vms].sort((a, b) => { const x = key(a), y = key(b); return (x < y ? -1 : x > y ? 1 : 0) * dir; });
  }, [vms, sort, dir]);
  const head = (k: SortKey, label: string) => (
    <th scope="col" aria-sort={sort === k ? (dir === 1 ? "ascending" : "descending") : "none"}>
      <button data-testid={`wr-sort-${k}`} onClick={() => { if (sort === k) setDir((d) => (d === 1 ? -1 : 1)); else { setSort(k); setDir(k === "name" ? 1 : -1); } }}>{label}{sort === k ? (dir === 1 ? " ▲" : " ▼") : ""}</button>
    </th>
  );

  if (!live) return <section className="pcc-wr" data-testid="warroom-lens"><p className="pcc-wr-note">No live snapshot yet. Nothing is invented here; the War Room fills in when <code>live</code> arrives.</p></section>;

  const taskAt = tasks.filter((t) => (num(t.current) ?? -1) >= th).length;
  const selVm = sel ? vms.find((v) => v.name === sel) : null;
  const llmTotal = vms.reduce((s, v) => s + (num(v.llm_usd) ?? 0), 0);
  const days = num(rw.days_to_freeze);

  return (
    <section className="pcc-wr" data-testid="warroom-lens" aria-label="War Room">
      <div className="pcc-wr-kpis">
        <div><span>Credit left</span><b>{usd(rw.credit_remaining, 0)}</b><small>of {usd(rw.credit_budget, 0)} · {rw.credit_remaining?.prov ?? "unknown"}</small></div>
        <div><span>Daily burn</span><b>{usd(rw.daily_burn, 0)}</b><small>target {usd(rw.target_daily, 0)}/day · pace {f(rw.pace_pct, 0, "", "%")}</small></div>
        <div><span>Freeze in</span><b>{f(rw.days_to_freeze, 1, "", " d")}</b><small>{days == null ? "date unknown" : "Dec 20 credit freeze"}</small></div>
        <div><span>Active VMs</span><b>{vms.length}</b><small>{usd({ v: llmTotal }, 0)} Vertex across them</small></div>
      </div>

      <article className="pcc-wr-card" data-testid="wr-champions">
        <h2>Best profile by suite</h2>
        {rec.length === 0 ? <p className="pcc-wr-note">No suite champions in this snapshot.</p> : (
          <div className="pcc-wr-champs">
            {SUITES.map(([id, label]) => {
              const r = rec.find((x) => x.suite === id);
              if (!r) return <div key={id} className="pcc-wr-champ is-hollow"><span>{label}</span><b>—</b><small>not reported</small></div>;
              const gap = num(r.mean) != null && num(r.runner_up_mean) != null ? num(r.mean)! - num(r.runner_up_mean)! : null;
              return (
                <button key={id} className="pcc-wr-champ" data-testid={`wr-champ-${id}`} onClick={() => onOpenLens("compete")} title="Open this profile on the Compete chart">
                  <span>{label}</span>
                  <b>{f(r.mean, 4)}</b>
                  <strong>{r.profile ?? "—"}</strong>
                  <small>n={r.n ?? "—"}{hollow(r.usd_per_task) ? " · cost unknown" : ` · ${usd(r.usd_per_task)}/task`}{gap != null ? ` · +${gap.toFixed(3)} over ${r.runner_up}` : ""}</small>
                </button>
              );
            })}
          </div>
        )}
      </article>

      <article className="pcc-wr-card" data-testid="wr-fleet">
        <h2>Fleet and spend <small>{vms.length} VMs · click a row for detail</small></h2>
        {vms.length === 0 ? <p className="pcc-wr-note">No VMs reported.</p> : (
          <div className="pcc-wr-scroll">
            <table>
              <thead><tr>{head("name", "VM")}<th>Arm</th><th>Tier</th>{head("uptime", "Up (min)")}{head("llm", "Vertex $")}<th>$/60m</th>{head("cache", "Cache")}<th>Cliff</th>{head("n", "n")}{head("mean", "Mean")}<th>Verdict</th></tr></thead>
              <tbody>
                {sorted.map((v) => (
                  <tr key={v.name} className={sel === v.name ? "on" : ""} data-testid="wr-vm-row" tabIndex={0} onClick={() => setSel(sel === v.name ? null : v.name)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSel(sel === v.name ? null : v.name); } }} aria-selected={sel === v.name}>
                    <th scope="row">{v.name}</th>
                    <td>{v.arm ?? "—"}</td><td>{v.tier ?? "—"}</td>
                    <td>{f(v.uptime_min, 0)}</td><td>{usd(v.llm_usd, 2)}</td><td>{usd(v.llm_usd_60m, 2)}</td>
                    <td>{f(v.cache_pct, 0, "", "%")}</td>
                    <td className={(num(v.cliff_calls) ?? 0) > 0 ? "is-bad" : ""}>{(num(v.cliff_calls) ?? 0) > 0 ? `${num(v.cliff_calls)} calls` : hollow(v.cliff_calls) ? "—" : "none"}</td>
                    <td>{f(v.graded_n, 0)}</td><td>{f(v.mean_reward, 3)}</td>
                    <td><i className={`pcc-wr-badge ${verdictClass(String(v.action ?? v.verdict_code ?? ""))}`}>{v.action ?? v.verdict_code ?? "—"}</i></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {selVm && (
          <div className="pcc-wr-detail" data-testid="wr-vm-detail" aria-live="polite">
            <b>{selVm.name}</b> · {selVm.machine ?? "machine unknown"} · {selVm.zone ?? "zone unknown"} · {f(selVm.containers, 0)} containers · {usd(selVm.usd_hr, 2)}/hr infra · tool spans {f(selVm.tool_spans, 0)} · LLM spans {f(selVm.llm_spans, 0)} · {f(selVm.sc_per_usd, 4)} score/$
            <button onClick={() => setSel(null)}>Close</button>
          </div>
        )}
        {waste.length > 0 && (
          <ul className="pcc-wr-waste" data-testid="wr-waste">
            {waste.map((w, i) => <li key={i}><i className="pcc-wr-badge bad">{String(w.kind).replace("_", " ")}</i> {w.target} · {usd(w.usd)}{w.usd_hr ? ` · ${usd(w.usd_hr, 3)}/hr` : ""}</li>)}
          </ul>
        )}
      </article>

      <article className="pcc-wr-card" data-testid="wr-tasks">
        <h2>29-task convergence <small>{taskAt} / {tasks.length} at ≥ {th.toFixed(2)}</small></h2>
        <div className="pcc-wr-tasks">
          {tasks.map((t) => {
            const c = num(t.current);
            return (
              <div key={t.id} className={`pcc-wr-task${c == null ? " is-hollow" : c >= th ? " is-at" : ""}`} title={`${t.id} · ${t.status_code}${c == null ? " · unscored" : ` · ${c.toFixed(3)}`}`} data-testid="wr-task">
                <svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true"><circle cx="18" cy="18" r="14" className="bg" />{c != null && <circle cx="18" cy="18" r="14" className="fg" strokeDasharray={`${Math.max(0, Math.min(1, c)) * 87.96} 87.96`} transform="rotate(-90 18 18)" />}</svg>
                <b>{c == null ? "—" : c.toFixed(2)}</b>
                <small>{t.id}</small>
                {t.solver ? <em>$0 solver</em> : <em className="m">{t.status_code}</em>}
              </div>
            );
          })}
        </div>
      </article>

      <article className="pcc-wr-card" data-testid="wr-kaggle">
        <h2>Kaggle competitions <small>off the local-score axis</small></h2>
        <div className="pcc-wr-kg">
          {kaggle.map((k) => (
            <button key={k.slug} className="pcc-wr-k" onClick={() => onOpenLens("compete")} title="Open the Compete lens">
              <b>{k.name}</b>
              <span>{typeof k.prize_usd === "number" ? `$${(k.prize_usd / 1000).toFixed(0)}k prize` : "prize unknown"}</span>
              <span>#1 {f(k.leader, 3)} · ours {hollow(k.ours) ? (num(k.subs) === 0 ? "none submitted" : "unknown") : f(k.ours, 3)}</span>
              <small>subs {f(k.subs, 0)} · gap {f(k.gap_pct, 1, "", "%")}</small>
            </button>
          ))}
        </div>
      </article>
    </section>
  );
}

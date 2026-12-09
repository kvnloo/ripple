import type { CSSProperties } from "react";
import { diffBars, TIER_LABEL, verdict, type AttentionItem } from "./score";

/**
 * Glanceable cards: each leads with a picture of its state (diff shape, CI light, frame, milestone trail),
 * text is a caption. `size` = "hero" (spotlight) | "tile" (grid) | "chip" (overview).
 */
export type CardSize = "hero" | "tile" | "chip";

const age = (m: number) => (m < 1 ? "now" : m < 60 ? `${m}m` : m < 1440 ? `${Math.round(m / 60)}h` : `${Math.round(m / 1440)}d`);
const shortRepo = (r: string) => r.split("/")[1] ?? r;

export function vtName(id: string): string {
  return `at-${id.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
}

export function AttentionCard({ item, size, crystal, onPick }: { item: AttentionItem; size: CardSize; crystal?: "ghost" | "translucent" | "solid"; onPick?: (id: string) => void }) {
  const style = { viewTransitionName: vtName(item.id) } as CSSProperties;
  return (
    <article
      className={`at-card at-${size} at-k-${item.kind}`}
      data-id={item.id}
      data-kind={item.kind}
      data-tier={item.tier}
      data-crystal={crystal}
      style={style}
      onClick={onPick ? () => onPick(item.id) : undefined}
    >
      <Body item={item} size={size} />
      <footer className="at-cap">
        <span className={`at-tier t${item.tier}`}>{TIER_LABEL[item.tier]}</span>
        <b className="at-title">{item.title}</b>
        {size !== "chip" && <span className="at-why">{item.why}</span>}
        <time>{age(item.ageMin)}</time>
      </footer>
    </article>
  );
}

function Body({ item, size }: { item: AttentionItem; size: CardSize }) {
  if (item.pr) return <PrViz item={item} size={size} />;
  if (item.artifact) return <ArtifactViz item={item} />;
  if ((item.thread?.pulse || item.card?.pulse) && item.kind === "agent") return <AgentViz item={item} size={size} />;
  if (item.card) return <TaskViz item={item} size={size} />;
  return <PortalViz item={item} size={size} />;
}

function PrViz({ item, size }: { item: AttentionItem; size: CardSize }) {
  const pr = item.pr!;
  const v = pr.visual;
  const vd = verdict(pr);
  const bars = v ? diffBars(v.files, size === "hero" ? 16 : size === "tile" ? 10 : 6) : [];
  const badges = bars.slice(0, size === "hero" ? 6 : 3);
  return (
    <div className="at-viz at-pr">
      <div className="at-pr-head">
        <span className="at-repo">{shortRepo(pr.repo)}<i>#{pr.number}</i></span>
        <span className={`at-ci ci-${v?.ci ?? "none"}`} aria-label={`CI ${v?.ci ?? "unknown"}`}><i />{v ? (v.ci === "none" ? "no CI" : v.ci) : "…"}</span>
        {!(v?.ci === "fail" && vd.tone === "bad" && vd.text === "CI red") && !(v?.ci === "none" && vd.tone === "dim") && <span className={`at-verdict v-${vd.tone}`}>{vd.glyph} {vd.text}</span>}
      </div>
      {v ? (
        <>
          {size === "hero" ? (
            <ol className="at-files" aria-label={`+${v.additions} −${v.deletions} across ${v.changedFiles} files`}>
              {bars.slice(0, 12).map((b) => (
                <li key={b.path} title={b.path}>
                  <span className="at-fpath"><i>{b.path.slice(0, Math.max(0, b.path.length - b.name.length))}</i><span>{b.name}</span></span>
                  <span className="at-fbar"><i className="at-add" style={{ width: `${Math.max(1.5, b.addH * 100)}%` }} /></span>
                  <span className="at-fbar is-del">{b.del > 0 && <i className="at-del" style={{ width: `${Math.max(3, b.delH * 100)}%` }} />}</span>
                  <span className="at-fnum"><b className="plus">+{b.add}</b>{b.del > 0 && <b className="minus">−{b.del}</b>}</span>
                </li>
              ))}
              {v.changedFiles > 12 && <li className="at-more">+{v.changedFiles - 12} more files</li>}
            </ol>
          ) : (
          <div className="at-spark" role="img" aria-label={`+${v.additions} −${v.deletions} across ${v.changedFiles} files`}>
            {bars.map((b) => (
              <div key={b.path} className="at-bar-col" title={`${b.path}  +${b.add} −${b.del}`}>
                <div className="at-up"><i className="at-add" style={{ height: `${Math.max(2, b.addH * 100)}%` }} /></div>
                <div className="at-dn">{b.del > 0 && <i className="at-del" style={{ height: `${Math.max(4, b.delH * 100)}%` }} />}</div>
              </div>
            ))}
          </div>
          )}
          <div className="at-diffnum"><b className="plus">+{v.additions.toLocaleString()}</b><b className="minus">−{v.deletions.toLocaleString()}</b><span>{v.changedFiles} files</span></div>
          {size === "tile" && (
            <div className="at-badges">{badges.map((b) => <span key={b.path} title={b.path}>{b.name}</span>)}</div>
          )}
        </>
      ) : (
        <div className="at-spark at-shimmer" aria-label="diff loading" />
      )}
    </div>
  );
}

function ArtifactViz({ item }: { item: AttentionItem }) {
  const a = item.artifact!;
  const portrait = a.h > a.w;
  return (
    <div className={`at-viz at-art${portrait ? " is-portrait" : ""}`}>
      <img src={a.thumb} alt={`${a.title}: ${a.source}`} width={a.w || undefined} height={a.h || undefined} decoding="async" draggable={false} />
      <span className={`at-art-kind k-${a.kind}`}>{a.kind === "device" ? "● live" : a.kind}</span>
    </div>
  );
}

function AgentViz({ item, size }: { item: AttentionItem; size: CardSize }) {
  const p = (item.thread?.pulse ?? item.card?.pulse)!;
  const who = item.thread ? item.thread.model : item.card ? `${item.card.assignee} · ${item.card.board}` : "";
  const ms = size === "chip" ? p.milestones.slice(-3) : p.milestones;
  const cur = ms.findIndex((m) => !m.done);
  return (
    <div className="at-viz at-agent">
      <div className="at-pulse"><i className="at-beat" /><code>{p.pulse}</code></div>
      <ol className="at-miles" aria-label="milestones">
        {ms.map((m, i) => (
          <li key={`${i}-${m.label}`} className={m.done ? "done" : i === cur ? "now" : "todo"} title={m.label}><span>{m.label}</span></li>
        ))}
      </ol>
      {size !== "chip" && who && <span className="at-who">{who}</span>}
    </div>
  );
}

/** Kanban task (decision or worker without a pulse yet): a real fact sheet, never a bare glyph in a black box. */
function TaskViz({ item, size }: { item: AttentionItem; size: CardSize }) {
  const c = item.card!;
  const state = c.status === "blocked" ? (c.ownerAction ? "needs you" : "blocked") : c.status;
  const reason = c.reason || (c.status === "blocked" ? c.blockKind : "");
  return (
    <div className={`at-viz at-task s-${c.ownerAction ? "owner" : c.status}`}>
      <div className="at-task-head">
        <code className="at-task-id">{c.id}</code>
        <span className="at-task-state">{state}</span>
        {c.blockKind && size !== "chip" && <span className="at-task-kind">{c.blockKind}</span>}
      </div>
      {size !== "chip" && reason && <p className="at-task-reason">{reason}</p>}
      <div className="at-task-foot">
        <span>{c.board}</span>
        <span>{c.assignee}</span>
        {c.priority > 0 && <span>P{c.priority}</span>}
      </div>
    </div>
  );
}

/** Portal fallback: no extracted component for this item yet, so it shows its live state glyph + opens the app/URL. */
function PortalViz({ item, size }: { item: AttentionItem; size: CardSize }) {
  const glyph = item.kind === "decision" ? "◆" : item.kind === "chat" ? "❝" : item.kind === "service" ? "⏻" : "◎";
  const body = item.chat ? item.chat.lastReply || item.chat.lastAsk : item.card ? item.card.reason || item.card.status : item.thread?.lastPreview ?? item.why;
  return (
    <div className="at-viz at-portal">
      <span className="at-glyph" aria-hidden>{glyph}</span>
      {size !== "chip" && body && <p>{body}</p>}
      {item.url && size === "hero" && <a className="at-portal-open" href={item.url} target="_blank" rel="noreferrer">open window ↗</a>}
    </div>
  );
}

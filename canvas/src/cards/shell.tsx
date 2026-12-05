import { memo, type ReactNode } from "react";
import type { Card, InkStroke } from "@kvnloo/ripple-sync/model";
import { strokePath } from "./ink";

export function AuthorBadge({ card }: { card: Card }) {
  const a = card.author;
  return (
    <span className={`badge ${a.kind}`} title={`${a.kind} ${a.peerId}`}>
      {a.kind === "agent" ? "◆ " : ""}{a.name}
    </span>
  );
}

export const CardShell = memo(function CardShell(props: {
  card: Card; selected?: boolean; className?: string; header?: ReactNode; children: ReactNode; style?: React.CSSProperties;
}) {
  const { card, selected } = props;
  const cls = ["card", `card-${card.type}`, `state-${card.state}`, card.author.kind === "agent" ? "by-agent" : "", selected ? "selected" : "", props.className ?? ""].join(" ");
  return (
    <div className={cls} data-card-id={card.id} data-card-type={card.type} data-state={card.state} style={props.style}>
      {props.header}
      {props.children}
      {Array.isArray(card.data.ink) && card.data.ink.length > 0 && !card.data.patchOf && <InkLayer ink={card.data.ink as InkStroke[]} w={card.w} h={card.h} />}
    </div>
  );
});

/** Ripple annotation ink drawn over a card (`data.ink`, card-relative pixels). */
export function InkLayer({ ink, w, h, fresh }: { ink: InkStroke[]; w: number; h: number; fresh?: Set<string> }) {
  return (
    <svg className="ink-layer" data-testid="ink-layer" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden>
      {ink.map((s) => (
        <path key={s.id} data-ink-id={s.id} className={fresh?.has(s.id) ? "ink-fresh" : undefined}
          d={strokePath(s.points, s.size)} fill={s.color} />
      ))}
    </svg>
  );
}

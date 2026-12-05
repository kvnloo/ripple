/**
 * The `app` card as a React component: the only thing the canvas imports from apps-host.
 *
 *   import { AppCardNode } from "@kvnloo/ripple-apps-host";
 *   nodeTypes.app = (props) => <AppCardNode card={props.data.card} room={appRoom} sandboxOrigin={cfg.sandboxOrigin} />;
 *
 * It renders on whichever device is looking (canvas or dock) and never executes anything: a click inside
 * the View becomes a call in the room for the machine in the header ("runs on: …").
 */
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { requestCall } from "./calls.ts";
import { networkOrigins } from "./csp.ts";
import { AppView } from "./host.ts";
import type { EuiIntent } from "../../src/review/cards.ts";
import type { AppCall, AppCard, AppRoom } from "./types.ts";

export interface AppCardNodeProps {
  card: AppCard;
  room: AppRoom;
  sandboxOrigin: string;
  onIntent?(card: AppCard, intent: EuiIntent): void;
}

function useCalls(room: AppRoom, cardId: string): AppCall[] {
  const cache = useRef<{ key: string; list: AppCall[] }>({ key: "", list: [] });
  return useSyncExternalStore(room.onChange.bind(room), () => {
    const list = room.calls().filter((c) => c.cardId === cardId).sort((a, b) => a.at - b.at).slice(-6);
    const key = list.map((c) => `${c.id}:${c.status}`).join(",");
    if (key !== cache.current.key) cache.current = { key, list };
    return cache.current.list;
  });
}

export function runsOnLabel(card: AppCard): string {
  const r = card.data.runsOn;
  return `runs on: ${r.machine || "unknown machine"}`;
}

export function AppCardNode({ card, room, sandboxOrigin, onIntent }: AppCardNodeProps) {
  const body = useRef<HTMLDivElement>(null);
  const view = useRef<AppView | null>(null);
  const [height, setHeight] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const calls = useCalls(room, card.id);
  const d = card.data;
  const live = card.state !== "ghost";
  const owner = d.runsOn.peerId === room.viewer.ownerPeerId;
  const net = networkOrigins(d.csp);

  useEffect(() => {
    if (!live || !body.current) return;
    let cancelled = false;
    const el = body.current;
    room.getBlob(d.html).then((bytes) => {
      if (cancelled) return;
      view.current = new AppView(el, {
        sandboxOrigin, kind: d.source === "ephemeral-ui" ? "ephemeral-ui" : "mcp",
        html: new TextDecoder().decode(bytes), csp: d.csp, tools: d.tools, toolInput: d.toolInput,
        toolResult: d.toolResult, toolName: d.app.tool, width: card.w,
        platform: room.viewer.role === "dock" ? "mobile" : "web",
        onToolCall: (name, args) => requestCall(room, room.card(card.id) ?? card, name, args),
        onSize: (h) => setHeight(h),
        onReady: () => setReady(true),
        onIntent: (intent) => onIntent?.(card, intent),
      });
    }).catch((e) => setError(String(e?.message ?? e)));
    return () => { cancelled = true; void view.current?.teardown(); view.current = null; };
    // the View is mounted once per card and HTML; results arrive below
  }, [live, card.id, d.html.sha256, sandboxOrigin]);

  useEffect(() => { view.current?.setToolResult(d.toolResult); }, [d.toolResult]);

  const place = () => room.putCard({ ...card, state: "live" });

  return (
    <div className="ripple-app-card" data-card-id={card.id} data-source={d.source} data-state={card.state} data-owner={owner ? "self" : "peer"} data-view={ready ? "ready" : "loading"}>
      <div className="ripple-app-head">
        <span className="ripple-app-title" title={d.title}>{d.title}</span>
        <span className="ripple-app-runs-on" title={`${d.runsOn.name ? d.runsOn.name + "'s machine" : "the owner's machine"}: every tool call runs there, after its owner's approval`}>
          {runsOnLabel(card)}
        </span>
        <span className="ripple-app-net" title="network the app may reach (from its CSP)">{net.length ? `network: ${net.join(", ")}` : "network: none"}</span>
      </div>
      {live ? (
        <div className="ripple-app-body" ref={body} style={{ height: height ?? card.h - 80 }} />
      ) : (
        <div className="ripple-app-ghost">
          <span>{owner ? "Your agent put this app here." : `${d.runsOn.name || "Someone"}'s agent put this app here.`}</span>
          <button type="button" className="ripple-app-place" onClick={place}>Place</button>
        </div>
      )}
      {error && <div className="ripple-app-error">{error}</div>}
      {calls.length > 0 && (
        <ul className="ripple-app-calls">
          {calls.map((c) => (
            <li key={c.id} data-call-id={c.id} data-tool={c.tool} data-status={c.status} className={c.by.kind === "agent" ? "request" : ""}>
              {c.by.kind === "agent" ? "request · " : ""}{c.by.name || "someone"}{c.by.device ? ` (${c.by.device})` : ""}: {c.tool} · <b>{c.status.replace("_", " ")}</b>
              {c.reason ? <span className="why"> — {c.reason}</span> : null}
              {c.error && c.status !== "ok" ? <span className="why"> ({c.error})</span> : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

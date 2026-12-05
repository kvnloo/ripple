/**
 * MCP App cards on the Room canvas (CONTRACT v2 proposal, docs/APPS.md).
 *
 * - `attachApps`: one `LoroAppRoom` per page over the room session. When the page is served by its owner's
 *   `hermes ripple open` (`/ripple-config.json` names a bridge and a sandbox origin), the canvas device also
 *   opens the `OwnerLink`: the owner's agent puts its app cards here, and calls for them go to that bridge.
 * - `AppNode`: `nodeTypes.app`, apps-host's `AppCardNode` with this room.
 * - `useAppCards`, `appLine`: the canvas and the dock list app cards next to the room's own cards.
 */
import type { NodeProps } from "@xyflow/react";
import { useMemo, useRef, useSyncExternalStore } from "react";
import type { AppCard } from "@kvnloo/ripple-sync/model";
import { AppCardNode, runsOnLabel } from "../../../apps-host/src/AppCardNode.tsx";
import { OwnerLink } from "../../../apps-host/src/calls.ts";
import type { AppRoom, Viewer } from "../../../apps-host/src/types.ts";
import { useRoom } from "../app/ctx";
import type { RoomBoot } from "../ripple/boot";
import { LoroAppRoom } from "./appRoom";

export type Apps = { room: AppRoom; sandboxOrigin?: string; link?: OwnerLink };
type Config = { sandboxOrigin?: string; bridge?: string; machine?: string };

async function config(): Promise<Config> {
  try {
    const r = await fetch("/ripple-config.json");
    return r.ok ? ((await r.json()) as Config) : {};
  } catch { return {}; }
}

/** App cards for a P2P room (no session: none). `role` "dock" never forwards calls to a bridge. */
export async function attachApps(boot: RoomBoot, role: Viewer["role"], toast: (why: string) => void = (w) => console.warn("[ripple apps]", w)): Promise<Apps | undefined> {
  const s = boot.session;
  if (!s) return undefined;
  const cfg = await config();
  const viewer: Viewer = { peerId: s.peerId, ownerPeerId: s.peerId, name: boot.me.name, device: role === "dock" ? "phone" : cfg.machine || "canvas", role };
  const room = new LoroAppRoom(s, viewer, (why) => toast(`app: ${why}`));
  if (new URLSearchParams(location.search).get("test")) (window as unknown as Record<string, unknown>).__session = s;
  const apps: Apps = { room, sandboxOrigin: cfg.sandboxOrigin };
  if (cfg.bridge && role === "room") {
    apps.link = new OwnerLink(room, { bridgeUrl: cfg.bridge, roomId: s.roomId, onStatus: (st) => { document.body.dataset.appBridge = st; } });
    apps.link.start();
  }
  return apps;
}

export function useAppCards(apps: AppRoom | undefined): AppCard[] {
  const cache = useRef<{ key: string; list: AppCard[] }>({ key: "", list: [] });
  const sub = useMemo(() => (cb: () => void) => apps?.onChange(cb) ?? (() => {}), [apps]);
  return useSyncExternalStore(sub, () => {
    const list = apps?.cards() ?? [];
    const key = JSON.stringify(list);
    if (key !== cache.current.key) cache.current = { key, list };
    return cache.current.list;
  });
}

/** One line for the dock: what it is and the machine its tools run on. */
export const appLine = (c: AppCard) => `${c.data.title} · ${runsOnLabel(c)}`;

export function AppNode(props: NodeProps) {
  const { apps } = useRoom();
  const card = (props.data as { card: AppCard }).card;
  if (!apps?.sandboxOrigin) {
    // a page without its own sandbox origin (a dock served by ripple-review) shows what and where, not the View
    return (
      <div className="ripple-app-card" data-card-id={card.id} data-view="none">
        <div className="ripple-app-head"><span className="ripple-app-title">{card.data.title}</span> <span className="ripple-app-runs-on">{runsOnLabel(card)}</span></div>
      </div>
    );
  }
  return <AppCardNode card={card} room={apps.room} sandboxOrigin={apps.sandboxOrigin ?? ""} />;
}

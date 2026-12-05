/**
 * Minimal harness page for `hermes ripple open` until R1's canvas (`origin/canvas/room`) is on main: a column
 * of `app` cards rendered with the same `AppCardNode` the canvas registers, over the loopback relay.
 *
 * Query: room (relay room), roomId (22-char Room id for the bridge), peer, owner (default: peer), name,
 * device, role=room|dock, bridge=0 (do not connect to this machine's Hermes; e.g. another person's tab).
 */
import { createRoot } from "react-dom/client";
import { useEffect, useState, useSyncExternalStore } from "react";
import { AppCardNode, OwnerLink, RelayRoom, type AppCard, type Viewer } from "../src/index.ts";

const q = new URLSearchParams(location.search);
const randomId = (n: number) => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(n)))).replace(/\+/g, "-").replace(/\//g, "_").slice(0, n);

async function boot() {
  const cfg = await (await fetch("/ripple-config.json")).json() as { sandboxOrigin: string; bridge: string; relay: string | null };
  const peer = q.get("peer") || randomId(16);
  const viewer: Viewer = {
    peerId: peer, ownerPeerId: q.get("owner") || peer, name: q.get("name") || "me",
    device: q.get("device") || (q.get("role") === "dock" ? "phone" : "laptop"),
    role: q.get("role") === "dock" ? "dock" : "room",
  };
  document.body.dataset.role = viewer.role;
  if (!cfg.relay) throw new Error("no room relay configured");
  const room = new RelayRoom(viewer, cfg.relay, q.get("room") || "ripple");
  await room.connect();
  let link: OwnerLink | null = null;
  if (q.get("bridge") !== "0" && cfg.bridge) {
    link = new OwnerLink(room, { bridgeUrl: cfg.bridge, roomId: q.get("roomId") || "R".repeat(22),
      onStatus: (s) => { document.body.dataset.bridge = s; } });
    link.start();
  }
  (window as unknown as { ripple: unknown }).ripple = { room, link, viewer };
  createRoot(document.getElementById("root")!).render(<Harness room={room} sandboxOrigin={cfg.sandboxOrigin} />);
}

function Harness({ room, sandboxOrigin }: { room: RelayRoom; sandboxOrigin: string }) {
  const cards = useSyncExternalStore(room.onChange.bind(room), () => cardsKey(room)).split("\n").filter(Boolean)
    .map((line) => room.card(line.split("|")[0])).filter((c): c is AppCard => !!c);
  const [intents, setIntents] = useState<string[]>([]);
  useEffect(() => { document.body.dataset.ready = "1"; }, []);
  const v = room.viewer;
  return (
    <main className={`ripple-harness ${v.role}`}>
      <header>
        <b>Ripple</b> <span className="muted">apps-host harness · {v.name} on {v.device} ({v.role}) · peer {v.peerId}</span>
      </header>
      <section className="cards">
        {cards.map((c) => (
          <AppCardNode key={c.id} card={c} room={room} sandboxOrigin={sandboxOrigin}
            onIntent={(card, i) => setIntents((x) => [...x, `${card.data.title}: ${i.action} ${i.label}`].slice(-10))} />
        ))}
      </section>
      {intents.length > 0 && <ul className="intents">{intents.map((t, i) => <li key={i}>{t}</li>)}</ul>}
    </main>
  );
}

/** A string snapshot (stable between changes): card ids, revisions and states. */
function cardsKey(room: RelayRoom): string {
  return room.cards().sort((a, b) => a.createdAt - b.createdAt).map((c) => `${c.id}|${c.rev}|${c.state}`).join("\n");
}

boot().catch((e) => { document.body.dataset.error = String(e?.message ?? e); document.body.textContent = `Ripple: ${e?.message ?? e}`; });

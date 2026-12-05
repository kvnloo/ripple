import "@xyflow/react/dist/style.css";
import "./styles.css";
import { createRoot } from "react-dom/client";
import { openRoom, optionsFromUrl } from "./ripple/boot";
import { Ripple } from "./ripple/Ripple";

/**
 * The Ripple page. Default transport: sync's RoomSession (P2P, host authority).
 *   /?mode=dock|canvas            which size to start at (default canvas)
 *   /#<secret>                    join that room; without a secret a new room is created (this tab hosts)
 *   ?relay=ws://…                 Nostr relay(s) for signalling (default: Trystero's public list)
 *   ?turn=https://…               turn-worker base URL
 *   ?t=bc|mem&room=<id>&peer=<id> local BroadcastChannel / in-memory transports (tests, one machine)
 *   ?bridge=mock                  a stand-in for the owner's Hermes; ?test=1 exposes window.__room/__ripple
 */
const q = new URLSearchParams(location.search);
const o = optionsFromUrl();
const rootEl = document.getElementById("root")!;
const cullParam = q.get("cull");

openRoom(o).then((boot) => {
  // keep the invite secret in the fragment so a reload rejoins (the host stays the host)
  if (boot.session && !location.hash) history.replaceState(history.state, "", `${location.pathname}${location.search}#${boot.session.secret}`);
  createRoot(rootEl).render(
    <Ripple boot={boot} mode={o.mode ?? "canvas"} test={q.has("test")} cull={cullParam === null ? null : cullParam === "1"} />,
  );
}, (e) => {
  rootEl.textContent = `Ripple could not open the room: ${String(e?.message ?? e)}`;
});

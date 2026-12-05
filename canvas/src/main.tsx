import "@xyflow/react/dist/style.css";
import "./styles.css";
import { createRoot } from "react-dom/client";
import { openRoom, optionsFromUrl } from "./ripple/boot";
import { Ripple } from "./ripple/Ripple";
import { ask } from "./host/frame";
import { hermesAuthority, hostedByHermes, linkHermes } from "./ripple/hermes";
import { channelOf, openServed, servedByReview } from "./ripple/served";
import { TalkBar } from "./ripple/TalkBar";

/**
 * The Ripple page. Default transport: sync's RoomSession (P2P, host authority).
 * Served by bin/ripple-review (stage links `/?mode=dock|canvas#t=<token>`): see ./ripple/served.ts
 * (review token, the session's room from /api/room, events to /api/events).
 *   /?mode=dock|canvas            which size to start at (default canvas; docked under ?channel=dash)
 *   ?channel=dash                 opened in Dash's stage (Dash's forDash adds it): starts docked, the dock
 *                                 fills the stage viewport, events are recorded from a `dash-…` device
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

const mode = o.mode ?? "canvas";
const fit = o.channel === "dash";
const cull = cullParam === null ? null : cullParam === "1";

const start = servedByReview()
  ? openServed({ ...o, roomLink: undefined, ...(hostedByHermes() ? { agent: "hermes", authority: hermesAuthority() } : {}) }).then((s) => {
    const link = hostedByHermes() ? linkHermes(s.boot, channelOf(location.search)) : null;
    // A dock answered (declare or gate): an ephemeral Hermes widget closes itself.
    const post = link ? (e: Parameters<typeof s.post>[0]) => {
      s.post(e);
      if (e.event_type === "utterance" || e.event_type === "decision_pick") ask({ ripple: "resolved", kind: e.event_type });
    } : s.post;
    createRoot(rootEl).render(<>
      <Ripple boot={s.boot} mode={mode} fit={fit} focus={o.focus} sequencer={s.sequencer} onRippleEvent={post} test={q.has("test")} cull={cull} />
      {link && mode === "canvas" && <TalkBar link={link} />}
    </>);
  })
  : openRoom(o).then((boot) => {
    // keep the invite secret in the fragment so a reload rejoins (the host stays the host)
    if (boot.session && !location.hash) history.replaceState(history.state, "", `${location.pathname}${location.search}#${boot.session.secret}`);
    createRoot(rootEl).render(<Ripple boot={boot} mode={mode} fit={fit} test={q.has("test")} cull={cull} />);
  });
start.catch((e) => {
  rootEl.setAttribute("role", "alert");
  rootEl.textContent = `Ripple could not open the room: ${String(e?.message ?? e)}`;
});

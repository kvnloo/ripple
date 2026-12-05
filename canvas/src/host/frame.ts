/**
 * The canvas's side of the host protocol (./protocol.ts): ask the framing host, hear its replies.
 * Only the direct parent is trusted, and only through parseHostReply. A canvas opened in a plain
 * tab has no host: `framed()` is false and callers fall back to doing it themselves.
 */
import { parseHostReply, type FrameRequest, type HostReply } from "./protocol";

export const framed = () => typeof window !== "undefined" && window.parent !== window;

/** Post to the host. Target "*" because the host's origin varies (app://, the web shell, a WebView);
 *  nothing secret is ever in a request. */
export function ask(msg: FrameRequest) {
  if (framed()) window.parent.postMessage(msg, "*");
}

export function onHost(fn: (m: HostReply) => void): () => void {
  const on = (ev: MessageEvent) => {
    if (ev.source !== window.parent) return;
    const m = parseHostReply(ev.data);
    if (m) fn(m);
  };
  window.addEventListener("message", on);
  return () => window.removeEventListener("message", on);
}

/** Push-to-talk on the host's mic: `start()`, then `stop()` resolves to what was said. */
export function hostMic() {
  let id = "";
  const answer = () => new Promise<string>((resolve, reject) => {
    const want = id;
    const off = onHost((m) => {
      if (m.ripple !== "heard" || m.id !== want) return;
      off();
      if ("error" in m) reject(new Error(m.error)); else resolve(m.text);
    });
  });
  return {
    start() {
      id = `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      const failed = answer(); // a start the host refuses answers at once with an error
      ask({ ripple: "mic", op: "start", id });
      return failed;
    },
    stop() {
      const said = answer();
      ask({ ripple: "mic", op: "stop", id });
      return said;
    },
  };
}

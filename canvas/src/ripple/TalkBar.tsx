import { useMemo, useState } from "react";
import { framed, hostMic } from "../host/frame";
import type { HermesLink } from "./hermes";

type SpeechRec = { interimResults: boolean; onresult: (e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void; onend: () => void; start(): void };
const Rec = (): (new () => SpeechRec) | undefined => {
  const w = window as unknown as { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

/** "Talk to Hermes": typed or spoken. Fullscreen canvas only; the dock stays a glance.
 *  Framed, the mic is the host's (Hermes Desktop records under the app's grant and transcribes on
 *  the backend; the web shell uses the browser's speech recognition): click to talk, click to send.
 *  In a bare tab, the browser's speech recognition directly. */
export function TalkBar({ link }: { link: HermesLink }) {
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const mic = useMemo(() => (framed() ? hostMic() : null), []);
  const send = (t: string) => {
    if (!t.trim()) return;
    setText("");
    setErr(null);
    link.talk(t.trim()).catch((e) => setErr(String(e?.message ?? e)));
  };
  const fail = (e: unknown) => { setListening(false); setErr(String((e as Error)?.message ?? e)); };
  const R = Rec();
  const speak = () => {
    setErr(null);
    if (mic) {
      if (!listening) { setListening(true); mic.start().catch(fail); return; }
      setListening(false);
      mic.stop().then(send, fail);
      return;
    }
    if (!R) return;
    const r = new R();
    r.interimResults = true;
    r.onresult = (e) => {
      const res = e.results[e.results.length - 1];
      setText(res[0].transcript);
      if (res.isFinal) send(res[0].transcript);
    };
    r.onend = () => setListening(false);
    setListening(true);
    r.start();
  };
  const can = !!mic || !!R;
  return (
    <form className="talk-bar" data-testid="talk-bar" onSubmit={(e) => { e.preventDefault(); send(text); }}>
      <input value={text} placeholder="talk to Hermes…" aria-label="talk to Hermes" onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.stopPropagation()} />
      <button type="button" data-testid="talk-mic" aria-pressed={listening} disabled={!can}
        title={can ? (listening ? "stop and send" : "speak") : "speech recognition unavailable"} onClick={speak}>{listening ? "rec" : "mic"}</button>
      <button type="submit">Send</button>
      {err && <span className="talk-err" role="alert">{err}</span>}
    </form>
  );
}

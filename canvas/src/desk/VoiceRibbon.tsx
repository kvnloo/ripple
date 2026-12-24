import type { VoiceStatus } from "./voiceBridge";
import { visibleTasks } from "./voiceTasks";
import "./voice.css";

const LABEL: Record<VoiceStatus["phase"], string> = { idle: "z0live", listening: "listening", hearing: "hearing", thinking: "thinking", speaking: "speaking", offline: "" };

/**
 * The whisper-thin bottom edge: what z0live hears, says and is working on. It yields to the Attention
 * stage's own voice pill when that stage is mounted (`window.__rippleStage`), so there is only ever one.
 */
export function VoiceRibbon({ s }: { s: VoiceStatus & { connected: boolean } }) {
  if (s.phase === "offline" || (window as Window & { __rippleStage?: unknown }).__rippleStage) return null;
  const tasks = visibleTasks(s);
  const line = s.phase === "speaking" || s.phase === "thinking" ? s.said ?? s.heard : s.heard ?? s.said;
  return (
    <div className="vr" data-phase={s.phase} data-source={s.source ?? "voice"} data-partial={s.partial ? "1" : "0"} data-testid="voice-ribbon" role="status" aria-live="polite" data-chrome>
      <i className="vr-orb" aria-hidden style={{ ["--lvl" as string]: s.level ?? 0 }} />
      <b>{s.source && s.source !== "voice" ? `${s.source} · ` : ""}{LABEL[s.phase]}</b>
      {line && <span className="vr-line">{line}</span>}
      {tasks.length > 0 && <span className="vr-del" title={tasks.map(t => t.title).join(" · ")}>
        ⟶ {tasks.length > 1 && `${tasks.length} · `}{tasks.map(t => t.title + (t.status ? ` · ${t.status}` : "")).join(" / ")}
      </span>}
    </div>
  );
}

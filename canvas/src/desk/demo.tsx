import { useSyncExternalStore } from "react";

/**
 * ripple.demo/v1: one strip drives every live pretotype iframe in lockstep.
 *   parent -> child  { type: "ripple.demo", cmd, value? }          cmd: play | pause | toggle | speed | era | unlock | reset | hello
 *   child  -> parent { type: "ripple.demo.state", p, playing, speed, era, eras, cash?, units?, t? }
 * Windows opt in with `props.demo: true`; the bus finds a sender by its iframe's contentWindow, never by what it claims.
 */
export const ERAS = ["Money", "Dirt", "Ore", "Silicon", "Chips", "Compute", "AI", "Stars"] as const;
export const SPEEDS = [1, 5, 25] as const;

export type DemoCmd = "play" | "pause" | "toggle" | "speed" | "era" | "unlock" | "reset" | "hello";
export interface DemoState { p: string; playing: boolean; speed: number; era: number; eras?: string[]; cash?: number; units?: number; t?: number }

export class DemoBus {
  private frames = new Map<string, HTMLIFrameElement>();
  private states = new Map<string, DemoState>();
  private subs = new Set<() => void>();
  private snap: { frames: number; states: Map<string, DemoState> } = { frames: 0, states: new Map() };

  constructor(win: Window = window) {
    win.addEventListener("message", (e: MessageEvent) => {
      const d = e.data as DemoState & { type?: string };
      if (!d || d.type !== "ripple.demo.state") return;
      for (const [id, f] of this.frames) {
        if (f.contentWindow !== e.source) continue;
        const { type: _t, ...s } = d;
        this.states.set(id, s);
        this.emit();
      }
    });
  }

  private emit() { this.snap = { frames: this.frames.size, states: new Map(this.states) }; this.subs.forEach((f) => f()); }
  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  getSnapshot = () => this.snap;

  register(id: string, el: HTMLIFrameElement | null) {
    if (el) this.frames.set(id, el);
    else { this.frames.delete(id); this.states.delete(id); }
    this.emit();
  }

  /** Broadcast to every registered frame (or just `ids`). Returns how many frames were sent to. */
  send(cmd: DemoCmd, value?: number, ids?: string[]): number {
    let n = 0;
    for (const [id, f] of this.frames) {
      if (ids && !ids.includes(id)) continue;
      f.contentWindow?.postMessage({ type: "ripple.demo", cmd, value }, "*");
      n++;
    }
    return n;
  }
}

export const useDemo = (bus: DemoBus) => useSyncExternalStore(bus.subscribe, bus.getSnapshot);

const fmt = (n?: number) => (n === undefined ? "–" : n >= 1e6 ? n.toExponential(1) : Math.round(n).toLocaleString());

/** The synced Demo Control Strip: review workspaces show it whenever their windows include live demos. */
export function DemoStrip({ bus, ids, titles }: { bus: DemoBus; ids: string[]; titles: Record<string, string> }) {
  const { states } = useDemo(bus);
  const live = ids.filter((i) => states.has(i));
  const playing = live.length > 0 && live.every((i) => states.get(i)!.playing);
  const speed = states.get(live[0] ?? "")?.speed ?? 1;
  const send = (cmd: DemoCmd, value?: number) => { bus.send(cmd, value, ids); };
  return (
    <div className="dk-strip" data-chrome data-testid="demo-strip" role="toolbar" aria-label="Demo controls">
      <button className={playing ? "on" : ""} data-testid="demo-play" onClick={() => send(playing ? "pause" : "play")}>{playing ? "⏸ Pause all" : "▶ Play all"}</button>
      <span className="dk-seg" role="group" aria-label="speed">
        {SPEEDS.map((s) => <button key={s} className={speed === s ? "on" : ""} data-testid={`demo-speed-${s}`} onClick={() => send("speed", s)}>{s}x</button>)}
      </span>
      <label>Jump era
        <select data-testid="demo-era" defaultValue="" onChange={(e) => { if (e.target.value !== "") send("era", Number(e.target.value)); e.target.value = ""; }}>
          <option value="" disabled>…</option>
          {ERAS.map((n, i) => <option key={n} value={i}>{n}</option>)}
        </select>
      </label>
      <button data-testid="demo-unlock" onClick={() => send("unlock")}>Trigger unlock</button>
      <button data-testid="demo-reset" onClick={() => send("reset")}>Reset all</button>
      <span className="dk-telemetry" data-testid="demo-telemetry">
        {ids.map((i) => {
          const s = states.get(i);
          return <span key={i} data-win={i}><b>{titles[i] ?? i}</b> {s ? `${s.playing ? "▶" : "⏸"} ${s.speed}x · ${s.eras?.[s.era] ?? ERAS[s.era]} · $${fmt(s.cash)} · ${fmt(s.units)} units · ${fmt(s.t)}s` : "waiting…"}</span>;
        })}
      </span>
    </div>
  );
}

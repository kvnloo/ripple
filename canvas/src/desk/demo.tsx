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


export const fmt = (n?: number) => (n === undefined ? "–" : n >= 1e6 ? n.toExponential(1) : Math.round(n).toLocaleString());

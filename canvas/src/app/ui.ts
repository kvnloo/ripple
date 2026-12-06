/** Tiny local (per-tab) UI store: not synced. */
import { useSyncExternalStore } from "react";

export type Tool = "select" | "hand" | "pen";
export type AppliedPatch = { targetId: string; prevData: Record<string, unknown>; appliedRev: number };
export type UiState = {
  tool: Tool;
  editingId: string | null;
  /** lasso/selection instruction box: frozen ids+revs */
  instruction: { cardIds: string[]; revs: Record<string, number>; anchor: { x: number; y: number }; draft?: string } | null;
  applied: AppliedPatch[];
  fullId: string | null;
  reelOpen: boolean;
  trayOpen: boolean;
  runRequests: { id: string; summary: string; estSec: number; cardId?: string }[];
  /** Ripple `gate` answers to run requests (this tab, newest last). */
  runOutcomes: { id: string; summary: string; approved: boolean }[];
};

let state: UiState = { tool: "select", editingId: null, instruction: null, applied: [], fullId: null, reelOpen: false, trayOpen: false, runRequests: [], runOutcomes: [] };
const subs = new Set<() => void>();
export const ui = {
  get: () => state,
  set(patch: Partial<UiState> | ((s: UiState) => Partial<UiState>)) {
    state = { ...state, ...(typeof patch === "function" ? patch(state) : patch) };
    for (const s of subs) s();
  },
  subscribe(cb: () => void) { subs.add(cb); return () => subs.delete(cb); },
};
export function useUi<T>(sel: (s: UiState) => T): T {
  return useSyncExternalStore(ui.subscribe, () => sel(state));
}

/**
 * Frame-rate hint a web window's page may honour: `{ ripple: "rate", fps }`. 0 = no cap. Pages that ignore it lose nothing.
 * Only the focused window running still gets full rate; everything else is capped, so the GPU composites fewer live frames.
 */
export const UNFOCUSED_FPS = 10;
export const FOCUSED_MOVING_FPS = 30;
/** how long after the last camera change the desk still counts as moving */
export const MOVING_MS = 250;

export function rateHint(focused: boolean, moving: boolean): number {
  if (!focused) return UNFOCUSED_FPS;
  return moving ? FOCUSED_MOVING_FPS : 0;
}

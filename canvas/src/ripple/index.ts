/** Ripple, the ephemeral canvas: one object, two sizes (dock inside Dash, the infinite multiplayer canvas). */
export { Ripple } from "./Ripple";
export type { RippleHandle, RippleMode, RippleProps } from "./Ripple";
export { Dock, dockCards } from "./Dock";
export { openRoom, optionsFromUrl, hasSecret } from "./boot";
export { openServed, servedByReview, channelOf } from "./served";
export type { Served, Channel } from "./served";
export type { BootOptions, RoomBoot, TransportKind } from "./boot";
export { applyRippleEvent, declareEvent, gateEvent, inkFromStroke, splitFinishLine, FINISH_LINE_CAPTURE } from "./events";
export type { Applied, Envelope } from "./events";
export * from "./zoom";

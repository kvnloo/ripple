/** Ripple icon set: 20px grid, 1.6 stroke, currentColor. One family so the rail reads as a system, not letters. */
const P: Record<string, string> = {
  select: "M5 3l12 6-5 1.6L10 16 5 3z",
  hand: "M7 11V5.5a1.5 1.5 0 013 0V10m0-4.5a1.5 1.5 0 013 0V10m0-3a1.5 1.5 0 013 0v5.5A5 5 0 0111 17a5 5 0 01-4-2l-2.5-3.2a1.4 1.4 0 012.2-1.7L7 11",
  pen: "M4 16l1-4L14 3l3 3-9 9-4 1zM12 5l3 3",
  sticky: "M4 4h12v8l-4 4H4V4zM12 16v-4h4",
  text: "M5 5h10M10 5v10M8 15h4",
  frame: "M6 3v14M14 3v14M3 6h14M3 14h14",
  code: "M8 6l-4 4 4 4M12 6l4 4-4 4",
  link: "M8.5 11.5a3 3 0 004.2 0l2.3-2.3a3 3 0 00-4.2-4.2l-.7.7M11.5 8.5a3 3 0 00-4.2 0L5 10.8a3 3 0 004.2 4.2l.7-.7",
  poll: "M4 16V9m4 7V4m4 12v-5m4 5V7",
  decision: "M4 10.5l4 4 8-9",
  variants: "M3 5h4v10H3zM8 5h4v10H8zM13 5h4v10h-4z",
  upload: "M10 14V4m0 0L6 8m4-4l4 4M4 16h12",
  reel: "M4 5h12v10H4zM8 8.5v3l3-1.5-3-1.5z",
  expand: "M12 4h4v4M8 16H4v-4M16 4l-5 5M4 16l5-5",
  agents: "M10 3l2 4 4 .6-3 3 .8 4.4L10 13l-3.8 2 .8-4.4-3-3L8 7l2-4z",
  drop: "M10 4v9m0 0l-4-4m4 4l4-4M4 16h12",
  invite: "M10 4v12M4 10h12",
  end: "M5 5h10v10H5z",
  dock: "M10 4v9m0 0l-4-4m4 4l4-4M4 16h12",
};
export type IconName = keyof typeof P;
export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg className="ico" width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={P[name]} />
    </svg>
  );
}

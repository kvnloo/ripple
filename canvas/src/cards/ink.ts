import { getStroke } from "perfect-freehand";

/** perfect-freehand outline of `[x, y, pressure]` points as an SVG path. */
export function strokePath(points: [number, number, number][], size: number): string {
  const outline = getStroke(points, { size, thinning: 0.6, smoothing: 0.5, streamline: 0.5, simulatePressure: points.every((p) => p[2] === 0.5) });
  if (!outline.length) return "";
  const d = outline.reduce<(string | number)[]>((acc, [x0, y0], i, arr) => {
    const [x1, y1] = arr[(i + 1) % arr.length];
    acc.push(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
    return acc;
  }, ["M", ...outline[0], "Q"]);
  return d.join(" ") + " Z";
}

import { describe, expect, it } from "vitest";
import { bounds, newBoard, run, type Board, type Command } from "@kvnloo/canvas-wm";
import { fitColumns } from "../src/desk/store";

const three = (): Board => {
  let b = newBoard("t", "T");
  b = run(b, [
    { t: "layout", to: "columns" },
    ...["a", "b", "c"].map((id): Command => ({ t: "open", win: { id, kind: "web", title: id } })),
  ]);
  return b;
};

describe("columns fit the frame", () => {
  it("an unweighted 3-column strip runs past the frame (the bug)", () => {
    const ws = three().workspaces[0]!;
    expect(bounds(ws).w).toBeGreaterThan(ws.frame.w * 1.4);
  });

  it("fitColumns makes the strip exactly the frame wide", () => {
    const ws = fitColumns(three()).workspaces[0]!;
    expect(bounds(ws).w).toBeCloseTo(ws.frame.w, 5);
  });

  it("keeps weights the user set, and is idempotent", () => {
    const b = three();
    const set = { ...b, workspaces: b.workspaces.map((w) => ({ ...w, weights: { a: 2 } })) };
    expect(fitColumns(set)).toBe(set);
    const once = fitColumns(b);
    expect(fitColumns(once)).toBe(once);
  });
});

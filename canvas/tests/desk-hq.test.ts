import { describe, expect, it } from "vitest";
import { restore, serialize } from "@kvnloo/canvas-wm";
import { hq, SEEDS } from "../src/desk/seeds";

describe("Ripple HQ seed board", () => {
  it("builds 5 personalized tiling workspaces and round-trips through canvas-wm", () => {
    expect(SEEDS.hq).toBeTypeOf("function");
    const board = hq();
    expect(board.id).toBe("hq");
    expect(board.workspaces.map((w) => w.name)).toEqual(["Finish Line", "Streams", "Chats", "PRs", "Boards"]);
    const views = Object.values(board.windows).map((w) => w.props?.hqView);
    expect(views).toEqual(["finish-line", "pulse", "streams", "inbox", "reader", "shipyard", "boards"]);

    const rt = restore(serialize(board));
    expect(rt.id).toBe("hq");
    expect(rt.workspaces.length).toBe(5);
    expect(Object.keys(rt.windows).length).toBe(7);
  });
});

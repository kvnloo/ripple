import { describe, expect, it } from "vitest";
import { rateHint, UNFOCUSED_FPS } from "../src/desk/rate";

describe("rateHint", () => {
  it("focused and still runs uncapped", () => expect(rateHint(true, false)).toBe(0));
  it("focused while the camera moves is capped but live", () => expect(rateHint(true, true)).toBeGreaterThan(0));
  it("unfocused is always capped, moving or not", () => {
    expect(rateHint(false, false)).toBe(UNFOCUSED_FPS);
    expect(rateHint(false, true)).toBe(UNFOCUSED_FPS);
  });
});

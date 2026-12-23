import { afterEach, expect, it, vi } from "vitest";
import { copyInvite, copyText } from "../src/app/copyInvite";

it("does not mark a merge command copied if permission is denied", async () => {
  vi.stubGlobal("navigator", { clipboard: undefined });
  const prompt = vi.fn();
  vi.stubGlobal("prompt", prompt);
  expect(await copyText("gh pr merge 1", "Copy command:")).toBe(false);
  expect(prompt).toHaveBeenCalledWith("Copy command:", "gh pr merge 1");
});

it("requests the merge command fallback once when the prompt returns null", async () => {
  vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } });
  vi.stubGlobal("prompt", () => null);
  const onUnavailable = vi.fn();
  expect(await copyText("gh pr merge 1", "Copy command:", onUnavailable)).toBe(false);
  expect(onUnavailable).toHaveBeenCalledTimes(1);
});

it("reports only an invite error when the prompt is suppressed or cancelled", async () => {
  vi.stubGlobal("navigator", { clipboard: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } });
  vi.stubGlobal("prompt", () => null);
  const toast = vi.fn();
  await copyInvite(link, toast);
  expect(toast.mock.calls).toEqual([["Could not copy the invite link", "error"]]);
});

it("handles a blocked manual dialog without claiming success", async () => {
  vi.stubGlobal("navigator", {});
  vi.stubGlobal("prompt", () => { throw new Error("dialogs disabled"); });
  const toast = vi.fn();
  await copyInvite(link, toast);
  expect(toast.mock.calls).toEqual([["Could not copy the invite link", "error"]]);
});

const link = "https://example.org/#invite";
afterEach(() => { vi.unstubAllGlobals(); });

it("reports success only once the clipboard write completes", async () => {
  let finish!: () => void;
  const pending = new Promise<void>((resolve) => { finish = resolve; });
  const writeText = vi.fn(() => pending);
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  const toast = vi.fn();
  const copying = copyInvite(link, toast);
  await Promise.resolve();
  expect(toast).not.toHaveBeenCalled();
  finish();
  await copying;
  expect(writeText).toHaveBeenCalledWith(link);
  expect(toast.mock.calls).toEqual([["invite link copied"]]);
});

it.each([undefined, { writeText: async () => { throw new Error("denied"); } }])(
  "offers manual copying when the clipboard is unavailable or blocked", async (clipboard) => {
    vi.stubGlobal("navigator", { clipboard });
    const prompt = vi.fn();
    vi.stubGlobal("prompt", prompt);
    const toast = vi.fn();
    await copyInvite(link, toast);
    expect(prompt).toHaveBeenCalledWith("Copy this invite link:", link);
    expect(toast).not.toHaveBeenCalled();
  },
);

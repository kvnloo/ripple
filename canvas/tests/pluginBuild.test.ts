// plugin/canvas and plugin/desktop/plugin.js are committed builds (hermes plugins install runs no
// build, and catalog review reads the pinned commit). This fails when they differ from a fresh build.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";

const canvas = fileURLToPath(new URL("..", import.meta.url));

test("the committed plugin build matches a fresh `npm run build:plugin`", () => {
  // vitest's NODE_ENV=test and VITEST* vars change what vite builds, so build as `npm run` would.
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => k !== "NODE_ENV" && !k.startsWith("VITEST")));
  const out = execFileSync(process.execPath, ["build-plugin.mjs", "--check"], { cwd: canvas, encoding: "utf8", env });
  expect(out).toContain("up to date");
}, 180_000);

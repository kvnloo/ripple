import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { BurnChart } from "../src/desk/physics/charts";
import type { Snapshot, Telemetry } from "../src/desk/physics/model";

const snap = JSON.parse(readFileSync(new URL("../e2e/fixtures/physics-snapshot.json", import.meta.url), "utf8")) as Snapshot;
const base = snap.telemetry;
const withBurn = (burn: Partial<Telemetry["burn"]>): Telemetry => ({ ...base, burn: { ...base.burn, ...burn } });
const html = (t: Telemetry) => renderToStaticMarkup(createElement(BurnChart, { t }));

const actual = [
  { track: "ple_llm", label: "PLE (Vertex LLM)", usd: 2691.58, share_pct: 94.8, source: "vertex probes" },
  { track: "infra_and_other", label: "Infra & other", usd: 106.43, share_pct: 3.7 },
  { track: "vqcc", label: "VQCC", usd: 23, share_pct: 0.8 },
  { track: "squares", label: "Squares", usd: 13, share_pct: 0.5 },
];

describe("BurnChart", () => {
  it("renders actual spend by track and never the stale planned numbers", () => {
    const out = html(withBurn({ actual_by_track: actual, allocations_superseded: true, spent_usd: 2834.01 }));
    expect(out).toContain("Actual spend by track");
    expect(out).toContain("PLE (Vertex LLM) $2,692 (95%)");
    expect(out).toContain("VQCC $23 (1%)");
    expect(out).toContain("superseded");
    expect(out).not.toContain("planned");
    expect(out).not.toContain("$1,897");
    expect(out).not.toContain("1897");
    expect(out).not.toContain("burn-planned");
  });

  it("falls back to a clearly labelled planned view without actual_by_track", () => {
    const out = html(withBurn({ actual_by_track: undefined }));
    expect(out).toContain("Planned Stage-1 cap (not actual spend)");
    expect(out).toContain("burn-planned");
    expect(out).not.toContain("burn-actual");
    expect(out.indexOf("planned $")).toBeLessThan(out.indexOf("burn-spent"));
  });

  it("keeps the spent/remaining summary left-anchored inside the viewBox so it cannot clip", () => {
    for (const spent of [100, 2500, 4900]) {
      const out = html(withBurn({ actual_by_track: actual, spent_usd: spent }));
      const svg = out.slice(out.indexOf("burn-spent"));
      expect(svg).toMatch(/<text x="64" /);
      expect(svg).toContain(`spent $${spent.toFixed(2)}`);
      const rect = [...svg.matchAll(/<rect x="(\d+)" y="6" width="([\d.]+)"/g)].map((m) => Number(m[1]) + Number(m[2]));
      for (const right of rect) expect(right).toBeLessThanOrEqual(560 - 16 + 0.01);
    }
  });
});

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildCsp, cleanCsp } from "../../src/csp.ts";

// The same vectors run against plugin/apps/csp.py (plugin/tests/test_units.py): both sides build one policy.
const vectors = JSON.parse(readFileSync(new URL("../csp-vectors.json", import.meta.url), "utf8"));

for (const v of vectors) {
  test(`csp: ${v.name}`, () => {
    assert.equal(buildCsp(v.meta, v.frameAncestors), v.policy);
    assert.deepEqual(cleanCsp(v.meta), v.clean);
  });
}

test("csp: nothing a View declares can add a directive or a keyword", () => {
  for (const v of vectors) for (const bad of ["*;", "'unsafe-eval'", "javascript:", "script-src *", "evil", "notalist"]) {
    assert.ok(!v.policy.includes(bad), `${v.name}: ${bad}`);
  }
});

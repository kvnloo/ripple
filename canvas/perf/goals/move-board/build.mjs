/**
 * Build one candidate: the pinned Ripple source plus a patch, packed as one repeatable tar of the built site.
 *   node build.mjs PATCH OUT.tar BASE_COMMIT
 * The candidate is only the patch. It never touches this checkout, the judge or the boards.
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const [patch, out, base] = process.argv.slice(2);
const canvas = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const work = mkdtempSync(join(tmpdir(), "ripple-build-"));
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { cwd: work, stdio: ["pipe", "pipe", "inherit"], maxBuffer: 1 << 28, ...opts });
try {
  run("tar", ["-xf", "-"], { input: run("git", ["-C", resolve(canvas, ".."), "archive", base, "canvas", "sync", "src", "web", "apps-host"]) });
  const diff = readFileSync(patch, "utf8");
  if (diff.includes("diff --git")) {
    // only the canvas's own source may change: not the build, not the tests, not the packages
    const files = run("git", ["apply", "--numstat", "-"], { input: diff }).toString().trim().split("\n").map((l) => l.split("\t")[2]);
    const outside = files.filter((f) => !/^canvas\/src\/[\w./-]+$/.test(f) || f.includes(".."));
    if (outside.length) throw new Error(`the patch may only change canvas/src, not ${outside.join(", ")}`);
    run("git", ["apply", "-"], { input: diff });
  }
  for (const at of ["canvas/node_modules", "node_modules"]) symlinkSync(join(canvas, "node_modules"), join(work, at));
  run(join(canvas, "node_modules/.bin/tsc"), ["-b"], { cwd: join(work, "canvas"), stdio: ["ignore", "inherit", "inherit"] });
  run(join(canvas, "node_modules/.bin/vite"), ["build", "--logLevel", "error"], { cwd: join(work, "canvas") });
  writeFileSync(out, pack(join(work, "canvas/dist")));
} finally { rmSync(work, { recursive: true, force: true }); }

/** ustar with sorted names and no dates or owners, so the same site is always the same bytes. */
function pack(dir) {
  const files = readdirSync(dir, { recursive: true }).map((f) => join(dir, f)).filter((f) => statSync(f).isFile()).sort();
  const parts = [];
  for (const f of files) {
    const body = readFileSync(f), h = Buffer.alloc(512);
    h.write(relative(dir, f), 0, 100); h.write("0000644\0", 100); h.write("0000000\0", 108); h.write("0000000\0", 116);
    h.write(body.length.toString(8).padStart(11, "0") + "\0", 124); h.write("00000000000\0", 136); h.write("        ", 148);
    h.write("0", 156); h.write("ustar\u000000", 257);
    h.write(h.reduce((a, b) => a + b, 0).toString(8).padStart(6, "0") + "\0 ", 148);
    parts.push(h, body, Buffer.alloc((512 - (body.length % 512)) % 512));
  }
  return Buffer.concat([...parts, Buffer.alloc(1024)]);
}

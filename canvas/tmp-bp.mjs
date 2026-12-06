// The canvas as the Hermes plugin ships it (both committed, so `hermes plugins install` needs no build):
//   plugin/canvas/            the canvas server's pages (index.html: the canvas; app.html: the web app)
//   plugin/desktop/plugin.js  the Hermes Desktop half (src/hosts/desktop.tsx), one ESM file
// Neither is minified, so catalog review reads them as written.
// No compiled binary is committed (Hermes catalog rule 17): each .wasm the build emits is replaced by
// plugin/canvas/wasm.json, naming the npm tarball it came from (from package-lock.json) and its sha256.
// plugin/canvas_server.py fetches and verifies it on the user's machine at first serve.
// --check: rebuild into a temp dir and fail if the committed build differs (CI).
import { build } from "vite";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, relative } from "node:path";

const here = new URL(".", import.meta.url).pathname;
const plugin = join(here, "..", "plugin");
const check = process.argv.includes("--check");
const out = check ? mkdtempSync(join(tmpdir(), "ripple-plugin-")) : plugin;

const canvasOut = join(out, "canvas");
if (!check) rmSync(canvasOut, { recursive: true, force: true });
await build({ configFile: join(here, "vite.config.ts"), logLevel: "warn", resolve: { preserveSymlinks: true }, build: { outDir: canvasOut, emptyOutDir: true, minify: false, reportCompressedSize: false, chunkSizeWarningLimit: 1 << 14 } });
await build({ configFile: join(here, "vite.desktop.config.ts"), logLevel: "warn", resolve: { preserveSymlinks: true }, build: { outDir: join(out, "desktop"), reportCompressedSize: false } });

const files = (d) => readdirSync(d).flatMap((f) => statSync(join(d, f)).isDirectory() ? files(join(d, f)) : [join(d, f)]);
const sha256 = (f) => createHash("sha256").update(readFileSync(f)).digest("hex");

// Every emitted .wasm must be byte-identical to a file in an npm package the lockfile pins.
const lock = JSON.parse(readFileSync(join(here, "package-lock.json"), "utf8")).packages;
const registry = ([p, meta]) => p.startsWith("node_modules/") && !meta.link && meta.resolved?.startsWith("https://registry.npmjs.org/") && meta.integrity;
const sources = Object.entries(lock).filter(registry).flatMap(([p, meta]) => {
  try { return files(join(here, p)).filter((f) => f.endsWith(".wasm")).map((f) => ({ f, p, meta })); } catch { return []; }
});
const wasm = files(canvasOut).filter((f) => f.endsWith(".wasm")).map((f) => {
  const digest = sha256(f);
  const src = sources.find((s) => basename(s.f) === basename(f).replace(/-[\w-]+\.wasm$/, ".wasm") && sha256(s.f) === digest);
  if (!src) throw new Error(`${relative(out, f)} matches no wasm in a package-lock.json package`);
  rmSync(f);
  return { asset: relative(canvasOut, f), sha256: digest, package: src.p.slice("node_modules/".length),
           version: src.meta.version, tarball: src.meta.resolved, integrity: src.meta.integrity,
           member: "package/" + relative(join(here, src.p), src.f) };
});
writeFileSync(join(canvasOut, "wasm.json"), JSON.stringify(wasm, null, 2) + "\n");

const built = [...files(canvasOut), join(out, "desktop", "plugin.js")];
if (check) {
  const committed = new Set(files(join(plugin, "canvas")).map((f) => relative(plugin, f)));
  const stale = built.map((f) => relative(out, f)).filter((f) => {
    committed.delete(f);
    try { return !readFileSync(join(out, f)).equals(readFileSync(join(plugin, f))); } catch { return true; }
  });
  stale.push(...committed); // committed but no longer built
  if (stale.length) { console.error("plugin/canvas or plugin/desktop/plugin.js is stale; run npm run build:plugin in canvas/:", stale); process.exit(1); }
  console.log("plugin/canvas and plugin/desktop/plugin.js are up to date");
} else {
  for (const f of built) console.log(`${relative(join(here, ".."), f)}  ${statSync(f).size} B`);
}

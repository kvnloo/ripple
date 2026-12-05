// The canvas as the Hermes plugin ships it (both committed, so `hermes plugins install` needs no build):
//   plugin/canvas/            the canvas server's pages (index.html: the canvas; app.html: the web app)
//   plugin/desktop/plugin.js  the Hermes Desktop half (src/hosts/desktop.tsx), one ESM file
// Neither is minified, so catalog review reads them as written.
// --check: rebuild into a temp dir and fail if the committed build differs (CI).
import { build } from "vite";
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";

const here = new URL(".", import.meta.url).pathname;
const plugin = join(here, "..", "plugin");
const check = process.argv.includes("--check");
const out = check ? mkdtempSync(join(tmpdir(), "ripple-plugin-")) : plugin;

const canvasOut = join(out, "canvas");
if (!check) rmSync(canvasOut, { recursive: true, force: true });
await build({ configFile: join(here, "vite.config.ts"), logLevel: "warn", build: { outDir: canvasOut, emptyOutDir: true, minify: false, reportCompressedSize: false, chunkSizeWarningLimit: 1 << 14 } });
await build({ configFile: join(here, "vite.desktop.config.ts"), logLevel: "warn", build: { outDir: join(out, "desktop"), reportCompressedSize: false } });

const files = (d) => readdirSync(d).flatMap((f) => statSync(join(d, f)).isDirectory() ? files(join(d, f)) : [join(d, f)]);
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

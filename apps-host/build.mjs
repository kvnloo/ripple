// Build the harness page and the sandbox proxy into plugin/web/ (what `hermes ripple open` serves).
// --check: rebuild into a temp dir and fail if the committed build differs.
import { build } from "esbuild";
import { cpSync, mkdtempSync, readFileSync, readdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";

const here = new URL(".", import.meta.url).pathname;
const committed = join(here, "..", "plugin", "web");
const check = process.argv.includes("--check");
const out = check ? mkdtempSync(join(tmpdir(), "ripple-web-")) : committed;
const common = { bundle: true, format: "iife", target: "es2022", minify: true, legalComments: "none", logLevel: "warning",
  define: { "process.env.NODE_ENV": '"production"' } };
await build({ ...common, entryPoints: [join(here, "harness", "main.tsx")], outfile: join(out, "harness.js"), jsx: "automatic" });
await build({ ...common, entryPoints: [join(here, "src", "sandbox", "proxy.ts")], outfile: join(out, "sandbox", "sandbox.js") });
for (const f of ["index.html", "harness.css"]) cpSync(join(here, "harness", f), join(out, f));
if (check) {
  const files = (d) => readdirSync(d).flatMap((f) => statSync(join(d, f)).isDirectory() ? files(join(d, f)) : [join(d, f)]);
  const stale = files(out).filter((f) => { try { return !readFileSync(f).equals(readFileSync(join(committed, relative(out, f)))); } catch { return true; } });
  if (stale.length) { console.error("plugin/web is stale; run npm run build:", stale.map((f) => relative(out, f))); process.exit(1); }
  console.log("plugin/web is up to date");
} else console.log(`built ${relative(process.cwd(), out) || out}`);

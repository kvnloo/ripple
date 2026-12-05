// ripple is MIT: every installed package (dev included) must be permissive.
import { readFileSync } from "node:fs";
const ALLOWED = /^(MIT|Apache-2\.0|ISC|BSD-2-Clause|BSD-3-Clause|0BSD)$/;
const lock = JSON.parse(readFileSync(new URL("../package-lock.json", import.meta.url)));
const bad = Object.entries(lock.packages).filter(([k, v]) => k && !ALLOWED.test(v.license ?? "")).map(([k, v]) => `${k} ${v.license}`);
if (bad.length) { console.error("non-permissive:", bad); process.exit(1); }
console.log(`licences ok: ${Object.keys(lock.packages).length - 1} packages, all MIT/Apache-2.0/ISC/BSD/0BSD`);

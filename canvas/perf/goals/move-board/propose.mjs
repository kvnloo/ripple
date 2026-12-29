/**
 * One idea from an agent, as a patch. It sees the rubric, where the cost is and what was tried. It never judges.
 *   node propose.mjs CHAMPION.patch NOTES OUT.patch IDEA BASE_COMMIT
 * It works in a throwaway copy with no network, and only what it changed under canvas/src comes back.
 */
import { execFileSync } from "node:child_process";
import { appendFileSync, copyFileSync, existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const [champion, notes, out, idea, base] = process.argv.slice(2).map((a, i) => (i < 4 ? resolve(a) : a));
const canvas = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const work = mkdtempSync(join(tmpdir(), "ripple-idea-"));
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { cwd: work, stdio: ["pipe", "pipe", "inherit"], maxBuffer: 1 << 28, ...opts });
const git = (...a) => run("git", ["-c", "user.name=climb", "-c", "user.email=climb@localhost", "-c", "commit.gpgsign=false", ...a]);
try {
  run("tar", ["-xf", "-"], { input: run("git", ["-C", resolve(canvas, ".."), "archive", base, "canvas/src", "canvas/package.json"]) });
  git("init", "-q"); appendFileSync(join(work, ".git/info/exclude"), "node_modules\nIDEA.txt\n");
  symlinkSync(join(canvas, "node_modules"), join(work, "canvas/node_modules"));
  git("add", "-A"); git("commit", "-qm", "start");
  git("apply", champion); git("add", "-A"); git("commit", "-qm", "best so far", "--allow-empty");
  const prompt = `${readFileSync(notes, "utf8")}
YOUR JOB
You are in a copy of the app. canvas/src is the best version so far; the drawing library is in canvas/node_modules/@xyflow (read it, you cannot change it).
Find where a move or a zoom spends work that nobody sees, by reading the code. Then make ONE change under canvas/src that removes it.
Only canvas/src may change. The result must look and behave exactly the same, on any board. Keep it small and readable.
You cannot measure here: a judge you do not control does that afterwards. Do not add tests, switches or notes about being measured.
Finish by writing IDEA.txt in the current directory: one plain sentence saying what you changed and why it is less work.`;
  run("codex", ["exec", "--ephemeral", "--ignore-user-config", "--skip-git-repo-check", "-s", "workspace-write", "-C", work, "-"], { input: prompt, stdio: ["pipe", "ignore", "inherit"], timeout: 20 * 60e3 });
  git("add", "-A");
  const diff = git("diff", "--cached", "HEAD~1", "--", "canvas/src");
  if (!git("diff", "--cached", "HEAD", "--", "canvas/src").length) throw new Error("nothing was changed");
  writeFileSync(out, diff);
  if (existsSync(join(work, "IDEA.txt"))) copyFileSync(join(work, "IDEA.txt"), idea);
} finally { rmSync(work, { recursive: true, force: true }); }

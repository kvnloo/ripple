import type { FgData, FgEdge, FgNode } from "./feature-graph";

/**
 * Default, sanitized dataset for the Causal Feature Dependency Graph.
 * Only domain-general harness categories, anonymized task classes and aggregate deltas. No task ids, prompts, rubrics or trace excerpts.
 * A publisher can replace all of it by shipping `featureGraph` in physics-snapshot/1 (see parseFeatureGraph).
 */
const A = "A · Prompt & context", B = "B · Execution & breakers", C = "C · Audit & premise guards", D = "D · Substrate & wrappers";

const nodes: FgNode[] = [
  { id: "f_trim", col: 0, group: A, title: "Prompt trim & key-docs-first", sub: "−42.6% Turn-0 tokens", status: "lift",
    desc: "Shorter opening prompt with the key documents first. Cuts the fixed prefix that every later turn re-pays and keeps attention on the task.", metrics: ["−42.6% Turn-0 tokens", "Paired comparison"] },
  { id: "f_prune", col: 0, group: A, title: "Prune bookkeeping tools", sub: "12→9 tools · −459 tok/turn", status: "lift",
    desc: "Removes bookkeeping tools the solver never needed. The saving is paid back on every single turn.", metrics: ["12→9 tools", "−459 tok/turn"] },
  { id: "f_cliff", col: 0, group: A, title: "<200k cliff & 118k compaction", sub: "0 breaches of the 2× tier", status: "lift",
    desc: "Compaction floor at 118k keeps every solver under the 200k tier where input pricing doubles, and avoids late forced compaction.", metrics: ["118k compaction floor", "0 × 2× breaches"] },
  { id: "f_plan", col: 0, group: A, title: "Upfront planning loops", sub: "Cut · locks early assumptions", status: "hurt",
    desc: "Long planning before any tool grounding locks in wrong assumptions on weaker models and burns turns. Removed.", metrics: ["Proven hurt", "Cut from the harness"] },

  { id: "f_salvage", col: 0, group: B, title: "Archive salvage & early-draft ckpt", sub: "+12–93 pts on tail runs", status: "lift",
    desc: "Deterministic archive/packaging salvage plus an early-draft checkpoint and a runaway-length breaker. Turns catastrophic zero-score tails into valid deliverables.", metrics: ["+12–93 pts tail recovery", "Stops empty-output loops"] },
  { id: "f_gate", col: 0, group: B, title: "<1s structural gatecheck on_turn", sub: "Full verify deferred to the end", status: "lift",
    desc: "A sub-second structural gatecheck replaces heavy mid-solve verification; the full verifier runs once at delivery.", metrics: ["<1s per check", "No accuracy loss"] },
  { id: "f_lean", col: 0, group: B, title: "Lean core + verification primitives", sub: "+8.3 pts held-out · 0 zeros", status: "lift",
    desc: "Minimal execution core, code-first primitives and a handful of common-sense checks. Wins on a held-out transfer set and lifts the worst-of-2 floor.", metrics: ["+8.3 pts held-out", "0 zeros", "+15.8 pts worst-of-2 floor"] },
  { id: "f_bundle", col: 0, group: B, title: "Heavy 20-flag scaffolding bundle", sub: "−12 pts mean · +21 on quant", status: "bifurcated",
    desc: "BIFURCATED. Lost 12.0 pts on mean versus the Lean arm, yet beat it by about 21 pts on select quantitative-check tasks. Under dissection to isolate which one or two flags carry the wins.", metrics: ["−12.0 pts mean vs Lean", "+21 pts select quant checks"] },

  { id: "f_verifier", col: 0, group: C, title: "Lean single peer verifier", sub: "467 tok · r≤2 vs 2×15k packets", status: "lift",
    desc: "One 467-token peer verifier with at most two rounds replaces a dual auditor with two 15k cache-cold packets.", metrics: ["467 tok", "r ≤ 2", "≈ −30k cold tok per audit", "+12.0 pts Lean vs Bloated"] },
  { id: "f_drift", col: 0, group: C, title: "Bounded drift guard + monotonic LKG", sub: "≤ min(2, W/5) audits", status: "pilot",
    desc: "Hard audit cap of min(2, W/5), no audit without a reproducible defect, and rollback to the monotonic last-known-good. Mutation-proven offline, awaiting live batch.", metrics: ["≤ min(2, W/5) audits", "Offline mutation-proven"] },
  { id: "f_blind", col: 0, group: C, title: "Blind R1 + judge-targeted format", sub: "Helps some classes, hurts others", status: "bifurcated",
    desc: "BIFURCATED. Blind first-round summaries and judge-targeted formatting lifted two task classes and hurt two others. Being dissected before any default change.", metrics: ["Split by task class", "Premise lock not flipped"] },
  { id: "f_dual", col: 0, group: C, title: "Unbounded / dual auditor", sub: "56-call drift collapse", status: "hurt",
    desc: "PROVEN HURT. Unbounded repair loops with cold dual packets cause objective substitution: a near-perfect solution collapsed to zero over 56 auditor calls.", metrics: ["56-call collapse", "+2.8M input tok", "≈ +800 s waste"] },

  { id: "f_kv", col: 0, group: D, title: "KV prefix cache hygiene", sub: "81–84% hit = 20× input discount", status: "lift",
    desc: "Immutable system prefix and deterministic tool order keep the implicit prefix-cache hit rate at 81–84%, a 20× discount on cached input. The largest single dollar multiplier.", metrics: ["81–84% cache hit", "20× input discount"] },
  { id: "f_code", col: 0, group: D, title: "CodeMode v2 · MCP→Python", sub: "−28.5% USD · 0 >200k", status: "bifurcated",
    desc: "BIFURCATED. On multi-MCP enterprise-ops tasks it cut spend 28.5%, cut output tokens about 30% and removed all >200k cliffs. Most tasks tied on score; two collapsed under audit. Needs typed stubs to stop silent argument guessing.", metrics: ["−28.5% USD", "0 >200k cliffs", "Needs typed stubs"] },
  { id: "f_armor", col: 0, group: D, title: "Weak-model atomic armor", sub: "Atomic ops · checkpoints", status: "pilot",
    desc: "Atomic execution, transactional checkpoints and bounded working memory for weak models. Unit-tested, pilot ready.", metrics: ["Pilot ready", "Targets weak-model error cascades"] },

  { id: "m_kv", col: 1, title: "M1 Token & KV burn", sub: "prompt × turns × (1 − cache)", status: "lift",
    desc: "Spend is roughly (prefix + turn growth) × turns × (uncached + 0.05 × cached rate). Trimming tools, stabilising the prefix and killing cold packets multiply together.", metrics: ["Dominant share of USD variance"] },
  { id: "m_salvage", col: 1, title: "M2 Zero-loss salvage", sub: "no 0.00 tail drops", status: "lift",
    desc: "Converts timeouts and runaway or missing-archive crashes from zero into valid deliverables, lifting the mean and the floor.", metrics: ["High EV · low risk"] },
  { id: "m_drift", col: 1, title: "M3 Anti-drift / scope", sub: "stops over-editing wins", status: "lift",
    desc: "Objective substitution happens when intrusive prompts or ungrounded audit loops rewrite already-correct solutions into broken ones.", metrics: ["Explains collapse and bloat"] },
  { id: "m_premise", col: 1, title: "M4 First-draft premise", sub: "rarely flipped by review", status: "bifurcated",
    desc: "Open bottleneck. A wrong binary framing in draft 1 survives two or more audit rounds. Largest unsolved score variance on Binary Premise Memo tasks.", metrics: ["Unsolved frontier lever"] },
  { id: "m_check", col: 1, title: "M5 Deterministic check", sub: "code-verified units & structure", status: "lift",
    desc: "Reproducible structural and numeric checks catch unit, register and tolerance bugs without prose bloat. Needed to hold the gains on Quantitative Check tasks.", metrics: ["Lifts the upper tail"] },
  { id: "m_cascade", col: 1, title: "M6 Error-cascade containment", sub: "stops 10–18 error spirals", status: "pilot",
    desc: "Cheaper models die from compounding tool and syntax errors more than from reasoning limits. Atomic execution plus rollback contains the cascade.", metrics: ["Key for Hydrogen / Gemma"] },
  { id: "m_tax", col: 1, title: "M7 Cold-packet & turn tax", sub: "latency + cache-cold drag", status: "hurt",
    desc: "Negative mechanism: dual cold packets, heavy mid-solve verification and wrapper overhead burn budget and trigger premature compaction.", metrics: ["Pure dead weight"] },

  { id: "r_nm", col: 2, title: "Neon × Medium", sub: "Primary Pareto", status: "lift",
    desc: "Primary Pareto engine: matches the Neon-high full-set score at roughly 22–45% lower spend, with an 81% cache hit and 0 >200k breaches.", metrics: ["≈ −22…45% spend vs high", "81% KV hit", "0 >200k"] },
  { id: "r_nh", col: 2, title: "Neon × High", sub: "Quality ceiling", status: "lift",
    desc: "Quality-ceiling engine: best complete single-harness score and the strongest hard-task recovery. Sensitive to runaway length loops.", metrics: ["Top quality ceiling", "Needs lean pruning for cost"] },
  { id: "r_hm", col: 2, title: "Hydrogen × Medium", sub: "Cost hedge", status: "pilot",
    desc: "Cost hedge at half Neon's token price, but sensitive to prompt bloat, upfront planning and cascading tool errors.", metrics: ["≈ ½ Neon token price", "Armor pilot target"] },
  { id: "r_hh", col: 2, title: "Hydrogen × High", sub: "Thinking-tax dominated", status: "bifurcated",
    desc: "High effort on Hydrogen costs several times more per graded task than Hydrogen-medium, and more than Neon-medium at lower quality.", metrics: ["Dominated by Neon × Medium", "Long-thinking tax"] },
  { id: "r_gm", col: 2, title: "Gemma-4-26B × High", sub: "2nd-family proof", status: "pilot",
    desc: "Second model family for cross-model proof. Cheap per task but suffers many tool errors and a low endpoint cache rate; needs armor to clear its floor.", metrics: ["Cross-model proof", "Not a primary lane"] },
  { id: "r_cb", col: 2, title: "Carbon × High", sub: "Quarantined · cost-dominated", status: "hurt",
    desc: "Quarantined: highest token rates plus very long wall time lead to ungraded timeouts. Pareto trap, no spend this wave.", metrics: ["Quarantined", "Small-N biased (excluded)"] },

  { id: "o_q", col: 3, title: "O1 Output quality", sub: "mean score", status: "lift",
    desc: "Mean graded score. Driven most by the lean core, deterministic checks and solving the draft-1 premise lock.", metrics: ["Primary target"] },
  { id: "o_s", col: 3, title: "O2 Token & spend reduction", sub: "$ per task", status: "lift",
    desc: "Lower dollars per task at equal score. Cache hygiene, tool pruning and the cliff floor are the biggest levers.", metrics: ["−28.5% USD (MCP-heavy)", "−42.6% Turn-0 tok"] },
  { id: "o_f", col: 3, title: "O3 Floor stability", sub: "0 zeros · worst-of-3", status: "lift",
    desc: "Eliminating zero-score tail crashes lifts the mean and the worst-of-N floor.", metrics: ["0 zeros", "+15.8 pts worst-of-2"] },
  { id: "o_x", col: 3, title: "O4 Cross-model transfer", sub: "generalist proof", status: "pilot",
    desc: "The architecture must hold beyond one model family. Needs the weak-model armor pilot to land.", metrics: ["Neon + Hydrogen + Gemma"] },
];

const e = (s: string, t: string, p: FgEdge["p"], w: number, note: string): FgEdge => ({ s, t, p, w, note });
const edges: FgEdge[] = [
  e("f_trim", "m_kv", "lift", 2.4, "−42.6% Turn-0 tokens"), e("f_trim", "m_drift", "lift", 1.8, "Key docs first reduces distraction"),
  e("f_prune", "m_kv", "lift", 2.6, "−459 tok on every turn"),
  e("f_cliff", "m_kv", "lift", 2.8, "0 breaches of the 2× tier"), e("f_cliff", "m_drift", "lift", 1.6, "118k floor avoids premature compaction"),
  e("f_plan", "m_premise", "hurt", 2.2, "Locks bad assumptions on weak models"), e("f_plan", "m_tax", "hurt", 1.8, "Burns turns before tool grounding"),

  e("f_salvage", "m_salvage", "lift", 3.2, "Zero-score tails become valid deliverables"),
  e("f_gate", "m_tax", "lift", 2.0, "Removes mid-solve verification stalls"), e("f_gate", "m_check", "lift", 1.8, "Fast check now, full check at delivery"),
  e("f_lean", "m_check", "lift", 2.6, "+8.3 pts on a held-out set"), e("f_lean", "m_salvage", "lift", 2.0, "0 zeros, +15.8 pts floor"),
  e("f_bundle", "m_check", "bifurcated", 2.0, "+21 pts on select quant checks"), e("f_bundle", "m_tax", "hurt", 2.4, "−12.0 pts mean vs Lean"),

  e("f_verifier", "m_kv", "lift", 2.6, "Removes 2×15k cold packets"), e("f_verifier", "m_drift", "lift", 2.6, "Single r≤2 verifier"),
  e("f_drift", "m_drift", "pilot", 2.4, "Caps audits, rolls back to LKG"),
  e("f_blind", "m_premise", "bifurcated", 2.0, "Lifts some classes, hurts others"),
  e("f_dual", "m_drift", "hurt", 3.0, "56-call collapse to zero"), e("f_dual", "m_tax", "hurt", 2.8, "+2.8M input tokens, +800 s"),

  e("f_kv", "m_kv", "lift", 3.4, "81–84% hit = 20× input discount"),
  e("f_code", "m_kv", "lift", 2.6, "−28.5% USD, 0 >200k"), e("f_code", "m_cascade", "bifurcated", 2.0, "Most tasks tied; two collapsed under audit"),
  e("f_armor", "m_cascade", "pilot", 2.6, "Atomic ops and checkpoints"), e("f_armor", "m_salvage", "pilot", 1.8, "Transactional rollback"),

  e("m_kv", "r_nm", "lift", 3.2, "81% cache hit keeps medium cheap"), e("m_kv", "r_nh", "lift", 2.4, "Keeps high effort affordable"), e("m_kv", "r_hm", "lift", 2.6, "Cache hit holds at ≈79%"),
  e("m_salvage", "r_nh", "lift", 3.0, "Timeouts become valid wins"), e("m_salvage", "r_nm", "lift", 2.4, "Protects the medium floor"),
  e("m_drift", "r_nh", "lift", 2.8, "+12.0 pts Lean vs Bloated"), e("m_drift", "r_nm", "lift", 2.6, "Stops audit over-editing"),
  e("m_premise", "r_nh", "bifurcated", 2.4, "Main remaining variance"), e("m_premise", "r_hm", "hurt", 2.0, "Weak models never self-correct draft 1"),
  e("m_check", "r_nh", "lift", 2.8, "Carries the quantitative ceiling"), e("m_check", "r_nm", "lift", 2.6, "Lifts medium close to high"),
  e("m_cascade", "r_hm", "pilot", 2.6, "Largest lever for the cost hedge"), e("m_cascade", "r_gm", "pilot", 3.0, "Cuts 10–18 errors per task"),
  e("m_tax", "r_hh", "hurt", 2.4, "Thinking tax exceeds Neon × Medium"), e("m_tax", "r_cb", "hurt", 2.8, "Long wall time → ungraded timeouts"),

  e("r_nm", "o_q", "lift", 2.8, "Matches high at lower spend"), e("r_nm", "o_s", "lift", 3.4, "Best score per dollar"), e("r_nm", "o_f", "lift", 2.4, "Fast, low timeout risk"),
  e("r_nh", "o_q", "lift", 3.4, "Highest ceiling"), e("r_nh", "o_f", "lift", 2.6, "Strongest hard-task recovery"), e("r_nh", "o_s", "bifurcated", 1.8, "Needs lean pruning to stay cheap"),
  e("r_hm", "o_s", "lift", 3.0, "Pareto cost hedge"), e("r_hm", "o_x", "pilot", 2.6, "Tier-2 scaling proof"),
  e("r_hh", "o_s", "hurt", 2.0, "Cost-dominated by Neon × Medium"),
  e("r_gm", "o_x", "pilot", 3.2, "Mandatory second-family proof"),
  e("r_cb", "o_s", "hurt", 2.8, "Pareto trap"), e("r_cb", "o_f", "hurt", 2.4, "Timeout attrition"),
];

export const DEFAULT_FEATURE_GRAPH: FgData = {
  nodes, edges,
  focus: { quality: "o_q", spend: "o_s", floor: "o_f", cross: "o_x" },
  groups: [A, B, C, D],
  leverage: {
    quality: [
      { name: "Archive salvage & breakers", pct: 95, label: "+12–93 pts", status: "lift" },
      { name: "Lean 467-tok verifier", pct: 86, label: "+12.0 pts", status: "lift" },
      { name: "Lean core + primitives", pct: 80, label: "+8.3 pts", status: "lift" },
      { name: "First-draft premise fix (open)", pct: 76, label: "largest gap", status: "bifurcated" },
      { name: "Bounded drift guard + LKG", pct: 72, label: "blocks collapse", status: "pilot" },
      { name: "CodeMode v2 (MCP tasks)", pct: 58, label: "≈ tie", status: "bifurcated" },
      { name: "Unbounded dual auditor", pct: 12, label: "−96.6 pts max", status: "hurt" },
    ],
    spend: [
      { name: "KV prefix cache hygiene", pct: 96, label: "20× input", status: "lift" },
      { name: "Neon × Medium vs high", pct: 88, label: "−22…45%", status: "lift" },
      { name: "Kill 2×15k cold packets", pct: 82, label: "−30k/audit", status: "lift" },
      { name: "<200k cliff floor", pct: 78, label: "0 × 2× tier", status: "lift" },
      { name: "CodeMode v2 (MCP-heavy)", pct: 76, label: "−28.5% USD", status: "lift" },
      { name: "Prune tools 12→9", pct: 70, label: "−459 tok/turn", status: "lift" },
      { name: "Turn-0 prompt trim", pct: 64, label: "−42.6%", status: "lift" },
      { name: "<1s gatecheck on_turn", pct: 55, label: "no mid-solve stall", status: "lift" },
    ],
  },
  quarantined: [
    { title: "Small-N selection bias", note: "Regimes with only a handful of graded runs are excluded from every edge." },
    { title: "K=1 premise variance", note: "Single-sample premise flips are noise, not signal." },
    { title: "Split-brain cap HTTP 500 loops", note: "Infrastructure retry storms that inflated spend and truncated runs." },
    { title: "Missing span-logging gaps", note: "Runs without telemetry cannot attribute cost or cause." },
    { title: "Unbounded audit-drift bug", note: "Harness defect, fixed; collapse runs are not counted as model behaviour." },
    { title: "Zero-filled unrun slices", note: "Unrun tasks are hollow, never scored as zero." },
    { title: "Endpoint-level cache artifacts", note: "Managed-endpoint cache rates differ from prefix-cache hygiene; kept separate." },
  ],
};

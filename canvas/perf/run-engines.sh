#!/bin/bash
# usage: perf/run-engines.sh <engine> <label>   -> perf/results/<label>.jsonl
# Games: round 1 (961576e, particle cap 700) vs round 2 (6c8a4bd, cap 90), served locally on :43401/:43402,
# at demo speed 5 and 25, DPR 1 and 2, desktop viewport; plus a phone-sized arm at DPR 3.
set -u; export PLAYWRIGHT_BROWSERS_PATH=$HOME/Library/Caches/ms-playwright
E=$1; L=$2; cd "$(dirname "$0")/.."; mkdir -p perf/results; O=perf/results/$L.jsonl; : > $O
for rep in 1 2 3; do   # interleave cells across 3 passes so host-load drift hits every cell equally
  for g in r1 r2; do for s in 5 25; do for d in 1 2; do
    timeout 150 node perf/engine-bench.mjs --engine $E --board protos-$g-s$s --dpr $d --reps 1 --label $E-$g-s$s-d$d 2>&1 | grep -v '^{"summary"' >> $O
  done; done; done
done
echo done >> $O

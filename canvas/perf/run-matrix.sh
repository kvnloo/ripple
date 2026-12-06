#!/bin/bash
# usage: perf/run-matrix.sh <label> [url]   -> perf/results/<label>.jsonl (per-rep lines plus one summary line per cell)
# Headed Chromium on the Studio's own GPU (headless paces rAF at ~70-100 ms and cannot judge frame time).
set -u; export PLAYWRIGHT_BROWSERS_PATH=$HOME/Library/Caches/ms-playwright
L=$1; U=${2:-http://127.0.0.1:43391}; cd "$(dirname "$0")/.."
mkdir -p perf/results
O=perf/results/$L.jsonl; : > $O
node perf/desk-bench.mjs --url $U --board dirt-to-ai-protos --vp 1440x900 --reps 5 --label $L >> $O 2>&1
node perf/desk-bench.mjs --url $U --board dirt-to-ai-protos --vp 390x844 --mobile --reps 5 --label $L >> $O 2>&1
node perf/desk-bench.mjs --url $U --board dirt-to-ai-protos --vp 390x844 --mobile --cpu 4 --reps 3 --label $L-cpu4 >> $O 2>&1
node perf/desk-bench.mjs --url $U --board dirt-to-ai-protos --vp 1440x900 --uncapped --reps 3 --label $L-uncapped >> $O 2>&1
for b in dirt-to-ai kinds perf quackles; do node perf/desk-bench.mjs --url $U --board $b --fit overview --vp 1440x900 --reps 3 --label $L >> $O 2>&1; done
echo done >> $O

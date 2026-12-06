#!/bin/bash
# engine x dpr x game build x game speed; one cell at a time (never parallel). Output: perf/results/xbrowser.jsonl
export PLAYWRIGHT_BROWSERS_PATH=$HOME/Library/Caches/ms-playwright
cd "$(dirname "$0")/.."; O=perf/results/${OUT:-xbrowser-chromium.jsonl}; : > $O
for e in ${ENGINES:-chromium}; do for d in 1 2; do for g in r1 r2; do for s in 5 25; do
  node perf/xbrowser.mjs --engine $e --dpr $d --game $g --speed $s --reps 2 2>&1 | grep '^{' >> $O
done; done; done; done
echo '{"done":true}' >> $O

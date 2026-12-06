#!/bin/bash
# usage: perf/abab.sh <name> <base-ref> <rounds> [bench args...]
# Interleaved A/B on one server: builds <base-ref>'s desk files and the working tree into dist-A / dist-B, then swaps
# canvas/dist between rounds so host-load drift hits both arms equally. Output: perf/results/<name>.jsonl
set -eu; export PLAYWRIGHT_BROWSERS_PATH=$HOME/Library/Caches/ms-playwright
N=$1; REF=$2; R=$3; shift 3
cd "$(dirname "$0")/.."
FILES="${FILES:-src/desk/Desk.tsx src/desk/desk.css src/desk/store.ts src/desk/windows.tsx}"
mkdir -p perf/results; O=perf/results/$N.jsonl; : > $O
npx vite build >/dev/null 2>&1; rm -rf /tmp/dist-B; cp -r dist "${TMPDIR:-/tmp}/dist-B"
git stash push -q -- $FILES
npx vite build >/dev/null 2>&1; rm -rf "${TMPDIR:-/tmp}/dist-A"; cp -r dist "${TMPDIR:-/tmp}/dist-A"
git stash pop -q
for i in $(seq 1 $R); do
  for arm in A B; do
    rm -rf dist; cp -r "${TMPDIR:-/tmp}/dist-$arm" dist
    node ${BENCH:-perf/desk-bench.mjs} --label "$N-$arm" --reps 1 "$@" 2>&1 | grep -v '^{"summary"' >> $O
  done
done
rm -rf dist; cp -r "${TMPDIR:-/tmp}/dist-B" dist
echo done >> $O

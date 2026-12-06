#!/bin/bash
# per-arm n / medians / raw pan p95 from an abab jsonl of xbrowser rows: perf/ab.sh file
jq -s -r '(map(select(.label)|.label[-1:])|unique[]) as $a
  | map(select(.label and .label[-1:]==$a)) as $r
  | [$a, "n=\($r|length)",
     "pan p95 med \($r|map(.pan.p95)|sort|.[length/2|floor])",
     "pan p99 med \($r|map(.pan.p99)|sort|.[length/2|floor])",
     "pan fps med \($r|map(.pan.fps)|sort|.[length/2|floor])",
     "zoom p95 med \($r|map(.zoom.p95)|sort|.[length/2|floor])",
     "pan p95 all \($r|map(.pan.p95|tostring)|join(","))"]|@tsv' "$1"

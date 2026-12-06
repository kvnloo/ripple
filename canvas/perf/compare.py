"""Median A vs B from an abab jsonl: python3 -I compare.py file."""
import json, sys, statistics as st
rows = {}
for l in open(sys.argv[1]):
    if not l.startswith('{"label"'):
        continue
    d = json.loads(l)
    arm = d["label"][-1]
    t = d["threads"]["busyMs"] if d.get("threads") else {}
    rows.setdefault(arm, []).append({
        "panP95": d["panRaf"]["p95"], "panFps": d["panFps"], "zoomP95": d["zoomRaf"]["p95"], "zoomFps": d["zoomFps"],
        "rendererMs": t.get("rendererMain(r)"), "gpuMs": t.get("gpuMain"), "compMs": t.get("compositor"),
        "idleMsPerS": d["idle"]["taskMsPerSec"], "layers": d["layers"], "longTaskMs": d["longTasks"]["totalMs"],
    })
keys = list(next(iter(rows.values()))[0])
print(f'{"metric":12} {"A(base) med [min..max]":28} {"B(new) med [min..max]":28} delta')
for k in keys:
    out = []
    for arm in "AB":
        v = [r[k] for r in rows.get(arm, []) if r[k] is not None]
        out.append((st.median(v), min(v), max(v)) if v else None)
    if all(out):
        a, b = out
        pct = (b[0] - a[0]) / a[0] * 100 if a[0] else 0
        print(f'{k:12} {a[0]:8.2f} [{a[1]:.2f}..{a[2]:.2f}]        {b[0]:8.2f} [{b[1]:.2f}..{b[2]:.2f}]        {pct:+.1f}%')
print("n per arm:", {a: len(v) for a, v in rows.items()})

import json,sys
for l in open(sys.argv[1]):
    if l.startswith('{"summary"'):
        d=json.loads(l); print(f'{d["summary"]:16} {d["board"]:18} {d["vp"]:8} unc={int(d["uncapped"])} pan p50/p95/p99={d["panP50"]}/{d["panP95"]}/{d["panP99"]} zoom={d["zoomP50"]}/{d["zoomP95"]}/{d["zoomP99"]} fps={d["panFps"]}/{d["zoomFps"]} LT={d["longTaskMs"]} idle={d["idleTaskMsPerSec"]}ms/s layers={d["layers"]}')

# Desk perf bench (EMULATION, not a real phone)

Harness: `perf/desk-bench.mjs` (Playwright + CDP, **headed** Chromium on the Studio's Apple M5 Max GPU), matrix `perf/run-matrix.sh`,
interleaved A/B `perf/abab.sh` + `perf/compare.py`. Server: this branch's `canvas/dist` on a scratch session, port 43391 (the live desk is untouched).
Raw output: `perf/results/*.jsonl`. Real game iframes load (verified by screenshot: clay, atelier, world render; 66 vercel requests finish).

Why headed: headless Chromium paces rAF at 70-100 ms on this host (measured p50 67-83 ms), so frame time there is meaningless. Headed measures ~8.4 ms = 120 Hz.
The 390x844 arms are a phone-sized viewport with touch emulation, plus one at 4x CPU throttle. A real phone still has to confirm.

## Baseline (origin/desk/spatial-desk @ 7e0567d), 3 live games, pan+zoom frame interval

| board / viewport | pan p50 / p95 / p99 ms | zoom p50 / p95 ms | long tasks | layers |
|---|---|---|---|---|
| dirt-to-ai-protos 1440x900 (5 reps) | 8.4 / 16.8 / 17.0 | 8.3 / 9.8 | 0 | 14 |
| dirt-to-ai-protos 390x844 | 9.1 / 17.1 / 33.6 | 8.4 / 16.9 | 0 | 16 |
| dirt-to-ai-protos 390x844, 4x CPU | 8.9 / 25.3 / 35.0 | 8.5 / 17.0 | 109 ms | 16 |
| dirt-to-ai 1440x900 | 8.4 / 16.9 / 17.1 | 8.4 / 16.9 | 0 | 10 |
| kinds 1440x900 | 8.3 / 16.7 / 17.0 | 8.3 / 16.7 | 0 | 18 |
| perf 1440x900 | 10.1 / 17.8 / 25.1 | 8.4 / 16.8 | 0 | 11 |
| quackles 1440x900 | 8.4 / 16.8 / 17.1 | 8.4 / 16.8 | 0 | 9 |

Layout count and style recalcs during pan/zoom: 0. Main-thread script ~11-14 ms over the whole run. The p95 of 16.8 ms is
the 2-frame boundary of a 120 Hz display (one dropped vsync), i.e. ~60 fps worst case; mean pan 95-105 fps.
**The 16.7 ms p95 target is met at 1440x900 on the Studio; it is not met at 4x-throttled phone size (p95 25 ms, p99 35 ms).**

Where the time goes (thread busy ms over a ~12 s run): GPU process ~6000, renderer main ~2900, compositor ~1400, browser ~150.
GPU-process-bound, not main-thread-bound: the three live iframes are composited layers that repaint every frame (game particles).

## Ledger (one change each, kept only if faster AND identical, 8 interleaved A/B rounds)

| id | change | result | verdict |
|---|---|---|---|
| A1 | `visibility:hidden` on web iframes narrower than 160 px on screen / off-screen (overview zoom) | pan p95 16.80 -> 16.85, renderer -5.6%, **GPU +7.1%**, within run-to-run spread [A 4.7-5.9 s vs B 5.1-5.9 s] | **reverted**: no measurable win |
| C1 | columns layout ignored the frame width: unweighted 3 columns ran 1.5 frames wide, 3rd window off-screen | strip width now exactly the frame (3 unit tests, fail-before/pass-after) | **kept** (correctness, not speed) |

Not tried yet (queued, in order): cap iframe frame rate by only compositing the focused window live and snapshotting others;
reduce DPR for unfocused iframes; `content-visibility`; run 4x-CPU arm A/B on the same candidates. Candidates that cannot help
this board: OffscreenCanvas/workers/WebGPU (the cost is in the cross-origin game iframes, which the desk does not control), tile decode budget (no tiles on this board).

## Limits

Single machine, one run per arm per round, host load varied (load ~5 at times). Differences under ~10% are noise. No phone run.

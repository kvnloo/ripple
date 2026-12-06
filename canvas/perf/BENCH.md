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

## Why Kevin saw "very laggy" while Chromium says fine: Safari at 2x (measured)

Harness: `perf/engine-bench.mjs` + `perf/run-engines.sh` (rAF-interval cadence; works in WebKit, which has no CDP). Games served locally,
round 1 = idle-clicker@961576e (particle cap 700), round 2 = @6c8a4bd (cap 90, what prod serves since ~02:10). 3 live games, 1440x900,
host otherwise idle, 3 launches per cell. Pan p95 in ms (per launch, sorted) / fps. `results/eng-webkit.jsonl`, `eng-chromium.jsonl`.

| engine | DPR | game | speed | pan p95 per launch | pan fps per launch |
|---|---|---|---|---|---|
| WebKit (60 Hz) | 1 | r1 | 5 / 25 | 19-22 / 19-20 | 58-59 / 59-60 |
| WebKit | 1 | r2 | 5 / 25 | 24-117 / 20-56 | 25-58 / 43-59 |
| WebKit | **2** | r1 | 5 | **25 / 110 / 111** | **58 / 11 / 10** |
| WebKit | **2** | r1 | 25 | 20 / 58 / 116 | 59 / 40 / 10 |
| WebKit | **2** | r2 | 5 | **109 / 115 / 146** | **13 / 10 / 9** |
| WebKit | 2 | r2 | 25 | 19 / 20 / 22 | 59 / 59 / 57 |
| Chromium (120 Hz) | 1 and 2 | r1, r2 | 5, 25 | 16.8-18.2 (two outliers 25-33) | 78-98 |

Findings:
- **WebKit at DPR 2 (every retina Mac in Safari) is bimodal: a launch either runs ~60 fps or sticks at ~10 fps (p95 ~110 ms).** At speed 5 it
  is slow in most launches, for both game rounds. **Round 2 did not fix it** (speed 5: 3 of 3 slow). Chromium never shows it.
- It is the combination: one game alone in WebKit at DPR 2 is 60 fps (`perf/solo.mjs`, 6 of 6 launches p95 19 ms), and the `kinds` board at DPR 2 is 60 fps
  (4 of 4). Three game iframes under the desk's transformed world layer trigger it.
- Late control (r2 s5, DPR 2, 3 launches each): overview fit (tiny iframes) 19/19/135 ms, workspace fit 107/19/19 ms. The slow mode also hits the tiny-iframe layout, so it is per-launch, not caused by iframe size or pan target. One-iframe isolation was not completed (the one-window board failed to load).
- Not yet explained. Ruled out by A/B below: per-window layers, the world's `will-change`, the desk-to-game rate hint.
- Caveat: Playwright WebKit is the Safari engine in a test window, not Safari. A real Safari check is still owed.

### Ledger additions (WebKit, DPR 2, interleaved A/B; the effect is bimodal so judge the slow-launch count, not a median)

| id | change | A (base) slow launches | B slow launches | verdict |
|---|---|---|---|---|
| C2 | `will-change: transform` on every `.dk-win` (own layer per window), r1 s5, 4 rounds | 2/4 | 3/4 | **reverted**: no gain |
| C3 | drop `will-change` from `.dk-world`, r2 s5, 6 rounds | 2/6 | 4/6 | **reverted**: no gain |
| D1 | desk posts `{ripple:"rate",fps}` (10 fps unfocused, 30 focused-while-moving) + game shim gating rAF (`perf/candidates/`), r2 s5, 5 rounds | 3/5 | **5/5** | **reverted**: no gain; the slow mode does not come from the games' rAF rate |

D1 note: the games' cost is not their rAF loop, so asking them to slow it down does not help in WebKit. The hint code is kept as a patch under
`perf/candidates/` only; it is not in the desk.

## Not measured (blockers, so the phone target is still open)

- **Real phone: none.** adb works to the S22 (RFCTA1RZAQY) and S25 (tcpip), but a Chrome DevTools session needs a UI step, and every UI step must run on a
  virtual display, never display 0. Stock scrcpy 5.0.1 creates the display on the S22 (Android 16) and then the server dies ("Server connection
  failed"), and the focus-safe display tooling lives on groot, which is offline (ssh times out). No input was sent to any phone.
- **Firefox:** headed Playwright Firefox hangs at launch on this host (180 s timeout); headless paces rAF wrongly. No numbers.
- **WebKit mobile emulation:** Playwright rejects `mouse.wheel` in mobile WebKit, so the phone arm of `run-engines.sh` was removed.
- **GPUI/wgpu spike:** not run (see DECISIONS.md).

## Limits

Single machine, host load varied earlier in the card; the run in the table above was on an idle host (another worker's overlapping runs, `webkit-dpr2`,
`rate-webkit`, `xbrowser*`, `eng-webkit-pass0`, are kept for the record but are contaminated: do not quote them). Differences under ~10% are noise.

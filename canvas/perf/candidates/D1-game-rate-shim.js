// Game-side half of the desk rate hint (candidate D1, not kept): honour {ripple:"rate",fps} by gating requestAnimationFrame.
(() => {
  let minMs = 0, frameT = -1, run = true, lastRun = 0;
  const raf = window.requestAnimationFrame.bind(window);
  addEventListener('message', (e) => { const d = e.data; if (d && d.ripple === 'rate') minMs = d.fps ? 1000 / d.fps : 0; });
  window.requestAnimationFrame = (cb) => raf(function g(t) {
    if (t !== frameT) { frameT = t; run = !minMs || t - lastRun >= minMs - 2; if (run) lastRun = t; }
    if (!run) return raf(g);
    cb(t);
  });
})();

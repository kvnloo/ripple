/* ripple.demo/v1 shim for the "From Dirt to AI" pretotypes (kvnloo/idle-clicker). Injected by scripts/stage_pretotypes.sh
 * into the staged index.html, so the game files stay untouched. A pretotype that implements the protocol itself
 * (window.__rippleDemo set before this runs) wins: this shim steps aside.
 *   URL    ?p=clay|atelier|world  picks the theme and a private save slot (three iframes share one origin)
 *          ?demo=1&speed=N        autoplay at N x
 *   parent {type:"ripple.demo", cmd:"play"|"pause"|"toggle"|"speed"|"era"|"unlock"|"reset"|"hello", value?}
 *   child  {type:"ripple.demo.state", p, playing, speed, era, eras, cash, units, t}  (every 500 ms and on every command)
 */
(() => {
  if (window.__rippleDemo) return;
  const q = new URLSearchParams(location.search);
  const p = q.get("p") || "clay";
  const THEMES = { clay: "A", atelier: "B", world: "C" };
  // one save slot per pretotype: the three iframes are same-origin and would otherwise overwrite each other
  const ls = window.localStorage, ns = `ripple-demo:${p}:`;
  for (const m of ["getItem", "setItem", "removeItem"]) {
    const f = Storage.prototype[m];
    Storage.prototype[m] = function (k, ...r) { return this === ls ? f.call(this, ns + k, ...r) : f.call(this, k, ...r); };
  }
  // the game's analytics beacon targets its own server's /e; on a static host that is a 404 per event
  const beacon = navigator.sendBeacon?.bind(navigator);
  if (beacon) navigator.sendBeacon = (u, d) => (u === "/e" ? true : beacon(u, d));
  if (!q.get("theme") && THEMES[p]) { try { ls.setItem("ux-theme", THEMES[p]); } catch { /* storage off */ } }
  const st = { playing: q.get("demo") === "1", speed: Math.max(1, Number(q.get("speed")) || 1), era: 0 };
  const game = () => window.__game;
  const num = (d) => { try { return d.toNumber(); } catch { return 0; } };

  function spend() {
    const g = game(); if (!g) return;
    const { G, s } = g;
    try { G.buyMaxOffice?.(s); G.buyMaxExpansion?.(s); } catch { /* not unlocked yet */ }
    for (let i = G.NT - 1; i >= 0; i--) for (let k = G.TIERS - 1; k >= 0; k--) { try { G.buy(s, i, k, Infinity); } catch { /* unaffordable */ } }
    try { G.buyAllUpgrades(s); G.buyAllTree?.(s); G.research?.(s); } catch { /* nothing to buy */ }
  }
  function report() {
    const g = game();
    const msg = { type: "ripple.demo.state", p, playing: st.playing, speed: st.speed, era: st.era, eras: g ? g.G.TABS.map((t) => t.cur) : [] };
    if (g) {
      const { s } = g;
      msg.cash = num(s.cur[0]);
      msg.units = s.units.reduce((n, row) => n + row.reduce((m, u) => m + num(u), 0), 0);
      msg.t = Math.round(s.clock || 0);
    }
    parent.postMessage(msg, "*");
  }
  addEventListener("message", (e) => {
    const d = e.data;
    if (!d || d.type !== "ripple.demo") return;
    const g = game();
    switch (d.cmd) {
      case "play": st.playing = true; break;
      case "pause": st.playing = false; break;
      case "toggle": st.playing = !st.playing; break;
      case "speed": st.speed = Math.max(1, Number(d.value) || 1); break;
      case "era": st.era = Math.max(0, Math.min(7, Number(d.value) || 0)); g?.setTab(st.era); break;
      case "unlock": spend(); break;
      case "reset": if (g) { const fresh = g.G.newState(); for (const k of Object.keys(g.s)) delete g.s[k]; Object.assign(g.s, fresh); g.setTab(0); st.era = 0; } break;
    }
    report();
  });
  let last = performance.now(), acc = 0;
  setInterval(() => {
    const n = performance.now(), dt = (n - last) / 1000; last = n;
    const g = game();
    if (!st.playing || !g || document.hidden) return;
    if (st.speed > 1) g.G.tick(g.s, dt * (st.speed - 1)); // time warp: the game's own tick, more of it
    acc += dt;
    if (acc >= 0.5) { acc = 0; spend(); }
  }, 100);
  setInterval(report, 500);
  addEventListener("load", report);
  window.__rippleDemo = { st };
})();

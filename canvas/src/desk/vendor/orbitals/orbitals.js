/*! orbitals 0.3.0 | MIT | Kevin Rajan. Bundles thinking-orbs/engine (MIT, Jakub Antalik), ice-orb (MIT, Kevin Rajan) and the vector build of the jarvis orb (MIT, thestack-ai). */

// node_modules/thinking-orbs/dist/index-B8WsUNf5.js
function lerp(a, b, f) {
  return a + (b - a) * f;
}
function frac(x) {
  return x - Math.floor(x);
}
function vnoise(x, y) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  let fx = x - xi;
  let fy = y - yi;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const a = hashD(xi, yi);
  const b = hashD(xi + 1, yi);
  const c = hashD(xi, yi + 1);
  const d = hashD(xi + 1, yi + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function hashD(a, b) {
  const h = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return h - Math.floor(h);
}
function fibDir(i, n3) {
  const golden = Math.PI * (3 - Math.sqrt(5));
  const y = 1 - 2 * (i + 0.5) / n3;
  const rad = Math.sqrt(1 - y * y);
  const a = i * golden;
  return [rad * Math.cos(a), y, rad * Math.sin(a)];
}
function angleDelta(a, b) {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}
function makeProj(yaw, tilt, cx, cy, scale) {
  const st = Math.sin(tilt);
  const ct = Math.cos(tilt);
  const sy = Math.sin(yaw);
  const cyw = Math.cos(yaw);
  return (x, y, z) => {
    const x1 = x * cyw + z * sy;
    const z1 = -x * sy + z * cyw;
    const y1 = y * ct - z1 * st;
    const z2 = y * st + z1 * ct;
    return [cx + x1 * scale, cy - y1 * scale, z2];
  };
}
function inkColor(w, alpha, dark, tint) {
  if (!tint) {
    const g = Math.round((dark ? 1 - w : w) * 255);
    return `rgba(${g},${g},${g},${alpha})`;
  }
  const ramp = (c) => Math.round(dark ? c * (1 - w) : c + (255 - c) * w);
  return `rgba(${ramp(tint.r)},${ramp(tint.g)},${ramp(tint.b)},${alpha})`;
}
function paint(ctx, dots2, dark, rMin = 0.3, tint) {
  for (const d of dots2) {
    const alpha = d.a ?? 1;
    const w = Math.min(1, Math.max(0, d.white));
    ctx.fillStyle = inkColor(w, alpha, dark, tint);
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
}
function paintLines(ctx, lines, dark, tint) {
  for (const l of lines) {
    const alpha = l.a ?? 1;
    const w = Math.min(1, Math.max(0, l.white));
    ctx.strokeStyle = inkColor(w, alpha, dark, tint);
    ctx.lineWidth = l.w;
    ctx.beginPath();
    ctx.moveTo(l.x1, l.y1);
    ctx.lineTo(l.x2, l.y2);
    ctx.stroke();
  }
}
function finalizeFrame(dots2, lines, rMin = 0.3) {
  const visible = [];
  for (const d of dots2) {
    if ((d.a ?? 1) < 0.02) continue;
    d.r = Math.max(rMin, d.r);
    visible.push(d);
  }
  visible.sort((a, b) => a.z - b.z);
  return { dots: visible, lines: lines.filter((l) => (l.a ?? 1) >= 0.02) };
}
function paintFrame(ctx, frame, dark, tint) {
  if (frame.lines.length) paintLines(ctx, frame.lines, dark, tint);
  paint(ctx, frame.dots, dark, 0.3, tint);
}
function radiusScale(size, pow) {
  return (size / 300) ** pow;
}
var COUNT_PAIRS = [
  ["latRings", "lonDensity"],
  ["rings", "lonDensity"],
  ["lanes", "segs"]
];
var COUNT_KEYS = ["orbitN", "ghostN", "nodeN", "strandN", "signals"];
var ICON_DENSITY_KEYS = ["iconD"];
var RADIUS_KEYS = [
  "rBase",
  "rDepth",
  "rActive",
  "rDot",
  "ghostR",
  "partR",
  "partRDepth",
  "nodeR",
  "nodeRDepth"
];
function scaleCounts(opts, scale) {
  const out = { ...opts };
  const done = /* @__PURE__ */ new Set();
  const rt = Math.sqrt(scale);
  for (const [a, b] of COUNT_PAIRS) {
    const va = out[a];
    const vb = out[b];
    if (va != null && vb != null && !done.has(a) && !done.has(b)) {
      out[a] = Math.max(2, Math.round(va * rt));
      out[b] = Math.max(2, Math.round(vb * rt));
      done.add(a);
      done.add(b);
    }
  }
  for (const k of COUNT_KEYS) {
    const v = out[k];
    if (v != null && v !== 0 && !done.has(k)) out[k] = Math.max(1, Math.round(v * scale));
  }
  for (const k of ICON_DENSITY_KEYS) {
    const v = out[k];
    if (v != null) out[k] = Math.max(0.02, v * scale);
  }
  return out;
}
function scaleRadii(opts, scale) {
  const out = { ...opts };
  for (const k of RADIUS_KEYS) {
    const v = out[k];
    if (v != null) out[k] = v * scale;
  }
  out.rSizeMul = (out.rSizeMul ?? 1) * scale;
  return out;
}
var BASE_PROFILES = {
  globe: {
    latRings: 17,
    lonDensity: 44,
    rBase: 0.6,
    rDepth: 1.7,
    rBoost: 1,
    inkFar: 0.62,
    inkSpan: 0.54,
    rsPow: 0.6,
    rMin: 0.3
  },
  orbits: {
    orbitN: 12,
    ghostN: 40,
    ghostR: 0.9,
    ghostA: 0.5,
    particles: 3,
    partR: 1.2,
    partRDepth: 1.6,
    rsPow: 0.6,
    rMin: 0.3
  },
  rubik: {
    latRings: 15,
    lonDensity: 40,
    moveCount: 14,
    rBase: 0.6,
    rDepth: 1.7,
    rActive: 0.3,
    inkFar: 0.62,
    inkSpan: 0.54,
    rsPow: 0.6,
    rMin: 0.3
  },
  wave: {
    rings: 15,
    lonDensity: 40,
    rBase: 0.6,
    rDepth: 1.7,
    rsPow: 0.6,
    rMin: 0.3
  },
  web: {
    nodeN: 30,
    thr: 0.72,
    signals: 5,
    nodeR: 1.4,
    nodeRDepth: 1.8,
    lineW: 0.8,
    rsPow: 0.6,
    rMin: 0.3
  },
  braid: {
    strandN: 52,
    turns: 3,
    ghostN: 150,
    rBase: 1.2,
    rDepth: 1.8,
    rsPow: 0.6,
    rMin: 0.3
  },
  ribbon: {
    lanes: 5,
    segs: 88,
    ghostN: 150,
    rBase: 1.1,
    rDepth: 1.7,
    rsPow: 0.6,
    rMin: 0.3
  },
  // ring shares ribbon's painter; faceOn cancels the camera tilt and moves
  // the undulation onto the radius, and there is no ghost sphere behind it
  ring: {
    lanes: 5,
    segs: 88,
    ghostN: 0,
    faceOn: 1,
    rBase: 1.1,
    rDepth: 1.7,
    rsPow: 0.6,
    rMin: 0.3
  },
  morph: {
    rDot: 0.021,
    iconD: 1,
    rMin: 0.25
  }
};
var frameBraid = (size, t, o) => {
  const cx = size / 2;
  const cy = size / 2;
  const R2 = size / 2 * 0.76;
  const pt2 = makeProj(t * 0.4, 0.3, cx, cy, 1);
  const rs = radiusScale(size, o.rsPow ?? 0.6);
  const dots2 = [];
  const ghostN = o.ghostN ?? 150;
  for (let i = 0; i < ghostN; i++) {
    const d = fibDir(i, ghostN);
    const [px, py, z] = pt2(d[0] * R2, d[1] * R2, d[2] * R2);
    const depth = (z / R2 + 1) / 2;
    dots2.push({ x: px, y: py, z, r: 0.8 * rs, white: 0.78, a: 0.1 + 0.22 * depth });
  }
  const strandN = o.strandN ?? 52;
  const turns = o.turns ?? 3;
  for (let s = 0; s < 3; s++) {
    const phase2 = s / 3 * 2 * Math.PI;
    for (let i = 0; i < strandN; i++) {
      const u = (frac(i / strandN + t * 0.045) * 2 - 1) * 0.96;
      const surf = Math.sqrt(Math.max(0, 1 - u * u));
      const endFade = Math.min(1, (1 - Math.abs(u)) / 0.1);
      const a = u * Math.PI * turns + phase2;
      const weave = 1 + 0.075 * Math.sin(u * Math.PI * turns * 2 + phase2 * 2 + t * 0.8);
      const rr = surf * R2 * weave;
      const [px, py, zr] = pt2(Math.cos(a) * rr, u * R2 * weave, Math.sin(a) * rr);
      const depth = (zr / R2 + 1) / 2;
      dots2.push({
        x: px,
        y: py,
        z: zr,
        r: ((o.rBase ?? 1.2) + (o.rDepth ?? 1.8) * depth) * rs,
        white: 0.55 - 0.45 * depth,
        a: endFade * (0.45 + 0.55 * depth)
      });
    }
  }
  return finalizeFrame(dots2, [], o.rMin);
};
function solveCycle(time, count, slotDur, rest) {
  const cyc = 2 * count * slotDur + rest;
  const tc = time % cyc;
  const amount = new Array(count).fill(0);
  let active = -1;
  if (tc < 2 * count * slotDur) {
    const slot = Math.floor(tc / slotDur);
    const p = (tc - slot * slotDur) / slotDur;
    const cl = Math.min(1, p / 0.7);
    const ep = 1 - (1 - cl) ** 3;
    if (slot < count) {
      for (let i = 0; i < slot; i++) amount[i] = 1;
      amount[slot] = ep;
      active = slot;
    } else {
      const u = 2 * count - 1 - slot;
      for (let i = 0; i < u; i++) amount[i] = 1;
      amount[u] = 1 - ep;
      active = u;
    }
  }
  return { amount, active };
}
function applyMoves(pt3, moves, sc) {
  let [x, y, z] = pt3;
  let inActive = false;
  for (let i = 0; i < moves.length; i++) {
    if (sc.amount[i] <= 0) continue;
    const mv = moves[i];
    const coord = mv.axis === 0 ? x : mv.axis === 1 ? y : z;
    if (coord < mv.lo || coord >= mv.hi) continue;
    if (i === sc.active) inActive = true;
    const a = mv.ang * sc.amount[i];
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    if (mv.axis === 0) {
      const y2 = y * ca - z * sa;
      z = y * sa + z * ca;
      y = y2;
    } else if (mv.axis === 1) {
      const x2 = x * ca + z * sa;
      z = -x * sa + z * ca;
      x = x2;
    } else {
      const x2 = x * ca - y * sa;
      y = x * sa + y * ca;
      x = x2;
    }
  }
  return [x, y, z, inActive];
}
function makeMoves(count) {
  const moves = [];
  for (let i = 0; i < count; i++) {
    const axis = Math.min(2, Math.floor(hashD(i, 2.3) * 3));
    const lo = -1 + 0.5 * Math.min(3, Math.floor(hashD(i, 5.9) * 4));
    const dir = hashD(i, 7.7) < 0.5 ? 1 : -1;
    moves.push({ axis, lo, hi: lo + 0.5, ang: dir * Math.PI / 2 });
  }
  return moves;
}
var frameGlobe = (size, t, o) => {
  const spin = 0.5;
  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 * 0.82;
  const tilt = 0.4 + 0.06 * Math.sin(t * 0.35);
  const pt2 = makeProj(t * spin, tilt, cx, cy, radius);
  const scan = t * (spin + (1.7 - spin) * (o.scanMul ?? 1));
  const rs = radiusScale(size, o.rsPow ?? 0.6);
  const dimBase = o.dimBase ?? 1;
  const dots2 = [];
  const latRings = o.latRings ?? 17;
  const lonDensity = o.lonDensity ?? 44;
  for (let li = 0; li <= latRings; li++) {
    const lat = -Math.PI / 2 + li / latRings * Math.PI;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    const lonCount = Math.max(1, Math.round(Math.abs(cosLat) * lonDensity));
    for (let lj = 0; lj < lonCount; lj++) {
      const lon = lj / lonCount * 2 * Math.PI;
      const [px, py, z] = pt2(cosLat * Math.cos(lon), sinLat, cosLat * Math.sin(lon));
      const depth = (z + 1) / 2;
      const d = angleDelta(lon + t * spin, scan);
      const boost = Math.exp(-(d * d) / 0.18) * Math.max(0, z);
      dots2.push({
        x: px,
        y: py,
        z,
        r: ((o.rBase ?? 0.6) + (o.rDepth ?? 1.7) * depth + (o.rBoost ?? 1) * boost) * rs,
        white: (o.inkFar ?? 0.62) - (o.inkSpan ?? 0.54) * depth,
        // dimBase < 1 fades un-scanned dots so the meridian reads clearly
        a: dimBase + (1 - dimBase) * Math.min(1, boost)
      });
    }
  }
  return finalizeFrame(dots2, [], o.rMin);
};
var frameRubik = (size, t, o) => {
  const cx = size / 2;
  const cy = size / 2;
  const R2 = size / 2 * 0.82;
  const pt2 = makeProj(t * 0.55, 0.35 + 0.1 * Math.sin(t * 0.9), cx, cy, R2);
  const rs = radiusScale(size, o.rsPow ?? 0.6);
  const moveCount = o.moveCount ?? 14;
  const moves = makeMoves(moveCount);
  const sc = solveCycle(t, moveCount, 0.42, 1.2);
  const dots2 = [];
  const latRings = o.latRings ?? 15;
  const lonDensity = o.lonDensity ?? 40;
  for (let li = 0; li <= latRings; li++) {
    const lat = -Math.PI / 2 + li / latRings * Math.PI;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    const lonCount = Math.max(1, Math.round(Math.abs(cosLat) * lonDensity));
    for (let lj = 0; lj < lonCount; lj++) {
      const lon = lj / lonCount * 2 * Math.PI;
      const [x, y, z, inActive] = applyMoves([cosLat * Math.cos(lon), sinLat, cosLat * Math.sin(lon)], moves, sc);
      const [px, py, zr] = pt2(x, y, z);
      const depth = (zr + 1) / 2;
      dots2.push({
        x: px,
        y: py,
        z: zr,
        r: ((o.rBase ?? 0.6) + (o.rDepth ?? 1.7) * depth + (inActive ? o.rActive ?? 0.3 : 0)) * rs,
        white: (o.inkFar ?? 0.62) - (o.inkSpan ?? 0.54) * depth - (inActive ? 0.14 : 0)
      });
    }
  }
  return finalizeFrame(dots2, [], o.rMin);
};
var frameWave = (size, t, o) => {
  const cx = size / 2;
  const cy = size / 2;
  const R2 = size / 2 * 0.874;
  const pt2 = makeProj(t * 0.18, 0.38, cx, cy, 1);
  const rs = radiusScale(size, o.rsPow ?? 0.6);
  const dots2 = [];
  const rings = o.rings ?? 15;
  const lonDensity = o.lonDensity ?? 40;
  for (let ri = 0; ri <= rings; ri++) {
    const lat = -Math.PI / 2 + ri / rings * Math.PI;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    const w = 0.62 * Math.sin(t * 2.1 - ri * 0.52) + 0.38 * Math.sin(t * 1.27 + ri * 0.83);
    const rr = R2 * (0.88 + 0.105 * w);
    const lonCount = Math.max(1, Math.round(Math.abs(cosLat) * lonDensity));
    for (let lj = 0; lj < lonCount; lj++) {
      const lon = lj / lonCount * 2 * Math.PI;
      const [px, py, z] = pt2(cosLat * Math.cos(lon) * rr, sinLat * rr, cosLat * Math.sin(lon) * rr);
      const depth = (z / R2 + 1) / 2;
      const crest = Math.max(0, w);
      dots2.push({
        x: px,
        y: py,
        z,
        r: ((o.rBase ?? 0.6) + (o.rDepth ?? 1.7) * depth) * (1 + 0.4 * crest) * rs,
        white: 0.66 - 0.56 * depth - 0.1 * crest
      });
    }
  }
  return finalizeFrame(dots2, [], o.rMin);
};
function smoothE(x) {
  return x * x * (3 - 2 * x);
}
function polyPath(verts) {
  const V = verts.length;
  const L2 = [];
  let total = 0;
  for (let i = 0; i < V; i++) {
    const a = verts[i];
    const b = verts[(i + 1) % V];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    L2.push(l);
    total += l;
  }
  return (f) => {
    let target2 = f * total;
    let i = 0;
    while (target2 > L2[i] && i < V - 1) {
      target2 -= L2[i];
      i++;
    }
    const a = verts[i];
    const b = verts[(i + 1) % V];
    const ff = L2[i] ? Math.min(1, target2 / L2[i]) : 0;
    return [a[0] + (b[0] - a[0]) * ff, a[1] + (b[1] - a[1]) * ff];
  };
}
var CIRCLE = (f) => {
  const a = -Math.PI / 2 + f * 2 * Math.PI;
  return [Math.cos(a) * 0.24, Math.sin(a) * 0.24];
};
var TRIANGLE = polyPath([
  [0, -0.26],
  [0.24, 0.16],
  [-0.24, 0.16]
]);
var SQUARE = polyPath([
  [0, -0.2],
  [0.2, -0.2],
  [0.2, 0.2],
  [-0.2, 0.2],
  [-0.2, -0.2]
]);
var CYCLE = [CIRCLE, TRIANGLE, SQUARE];
function morphN(d) {
  return Math.max(6, Math.round(34 * d));
}
var HOLD = 1.4;
var MORPH = 0.9;
var SEG = HOLD + MORPH;
var frameMorph = (size, t, o) => {
  const K = CYCLE.length;
  const tc = t % (SEG * K);
  const held2 = o.shape != null && o.shape >= 0 && o.shape < K ? Math.floor(o.shape) : -1;
  const k = held2 >= 0 ? held2 : Math.floor(tc / SEG);
  const local = held2 >= 0 ? t % SEG : tc - k * SEG;
  const m = held2 >= 0 ? 0 : local > HOLD ? smoothE((local - HOLD) / MORPH) : 0;
  const sprd = o.spread ?? 1;
  const pA = CYCLE[k];
  const pB = held2 >= 0 ? pA : CYCLE[(k + 1) % K];
  const M = 160;
  const pts = [];
  for (let i = 0; i < M; i++) {
    const f = i / M;
    const a = pA(f);
    const b = pB(f);
    pts.push([(a[0] + (b[0] - a[0]) * m) * sprd, (a[1] + (b[1] - a[1]) * m) * sprd]);
  }
  const L2 = [];
  let total = 0;
  for (let i = 0; i < M; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % M];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    L2.push(l);
    total += l;
  }
  const n3 = morphN(o.iconD ?? 1);
  const re = (o.rDot ?? 0.021) * 1.35 * sprd;
  const pulse = 1 + 0.02 * Math.sin(local * 3.1);
  const dots2 = [];
  const c2 = size / 2;
  let seg = 0;
  let acc = 0;
  for (let k2 = 0; k2 < n3; k2++) {
    const target2 = k2 / n3 * total;
    while (acc + L2[seg] < target2 && seg < M - 1) {
      acc += L2[seg];
      seg++;
    }
    const a = pts[seg];
    const b = pts[(seg + 1) % M];
    const f = L2[seg] ? Math.min(1, (target2 - acc) / L2[seg]) : 0;
    const x = (a[0] + (b[0] - a[0]) * f) * pulse;
    const y = (a[1] + (b[1] - a[1]) * f) * pulse;
    dots2.push({
      x: c2 + x * size,
      y: c2 + y * size,
      z: 0,
      r: Math.max(0.35, re * size),
      white: 0.1
    });
  }
  return finalizeFrame(dots2, [], o.rMin);
};
var frameOrbits = (size, t, o) => {
  const cx = size / 2;
  const cy = size / 2;
  const R2 = size / 2 * 0.82;
  const pt2 = makeProj(t * 0.12, 0.3, cx, cy, 1);
  const rs = radiusScale(size, o.rsPow ?? 0.6);
  const dots2 = [];
  const orbitN = o.orbitN ?? 12;
  const ghostN = o.ghostN ?? 40;
  const particles = o.particles ?? 3;
  for (let orb = 0; orb < orbitN; orb++) {
    const h1 = hashD(orb, 1.7);
    const h2 = hashD(orb, 5.2);
    const h3 = hashD(orb, 8.9);
    const ro = R2 * (0.45 + 0.52 * h1);
    const th = h1 * 2 * Math.PI;
    const phi = Math.acos(2 * h2 - 1);
    const nx = Math.sin(phi) * Math.cos(th);
    const ny = Math.cos(phi);
    const nz = Math.sin(phi) * Math.sin(th);
    let ux = -ny;
    let uy = nx;
    const uz = 0;
    const ul = Math.max(1e-6, Math.sqrt(ux * ux + uy * uy));
    ux /= ul;
    uy /= ul;
    const vx = ny * uz - nz * uy;
    const vy = nz * ux - nx * uz;
    const vz = nx * uy - ny * ux;
    const speed = (0.25 + 0.55 * h3) * (h3 > 0.5 ? 1 : -1);
    for (let k = 0; k < ghostN; k++) {
      const a = k / ghostN * 2 * Math.PI;
      const [px, py, z] = pt2(
        (ux * Math.cos(a) + vx * Math.sin(a)) * ro,
        (uy * Math.cos(a) + vy * Math.sin(a)) * ro,
        (uz * Math.cos(a) + vz * Math.sin(a)) * ro
      );
      const depth = (z / ro + 1) / 2;
      dots2.push({
        x: px,
        y: py,
        z,
        r: (o.ghostR ?? 0.9) * rs,
        white: 0.72,
        a: (o.ghostA ?? 0.5) * (0.4 + 0.6 * depth)
      });
    }
    for (let m = 0; m < particles; m++) {
      const a = t * speed + m / particles * 2 * Math.PI + h2 * 6;
      const [px, py, z] = pt2(
        (ux * Math.cos(a) + vx * Math.sin(a)) * ro,
        (uy * Math.cos(a) + vy * Math.sin(a)) * ro,
        (uz * Math.cos(a) + vz * Math.sin(a)) * ro
      );
      const depth = (z / ro + 1) / 2;
      dots2.push({
        x: px,
        y: py,
        z,
        r: ((o.partR ?? 1.2) + (o.partRDepth ?? 1.6) * depth) * rs,
        white: 0.3 - 0.22 * depth
      });
    }
  }
  return finalizeFrame(dots2, [], o.rMin);
};
var frameRibbon = (size, t, o) => {
  const cx = size / 2;
  const cy = size / 2;
  const R2 = size / 2 * 0.78;
  const spin = o.spin ?? 1;
  const camTilt = 0.3;
  const pt2 = makeProj(t * 0.1 * spin, camTilt, cx, cy, 1);
  const rs = radiusScale(size, o.rsPow ?? 0.6);
  const dots2 = [];
  const ghostN = o.ghostN ?? 150;
  for (let i = 0; i < ghostN; i++) {
    const d = fibDir(i, ghostN);
    const [px, py, z] = pt2(d[0] * R2, d[1] * R2, d[2] * R2);
    const depth = (z / R2 + 1) / 2;
    dots2.push({ x: px, y: py, z, r: 0.8 * rs, white: 0.78, a: 0.1 + 0.22 * depth });
  }
  const ya = t * 0.24 * spin;
  const ta = o.faceOn ? -camTilt : 0.55 + 0.3 * Math.sin(t * 0.18) * spin;
  const ux = Math.cos(ya);
  const uy = 0;
  const uz = Math.sin(ya);
  const vx = -uz * Math.sin(ta);
  const vy = Math.cos(ta);
  const vz = ux * Math.sin(ta);
  const nx = uy * vz - uz * vy;
  const ny = uz * vx - ux * vz;
  const nz = ux * vy - uy * vx;
  const wobAmp = 0.23 * (o.wobMul ?? 1);
  const baseR = o.faceOn ? R2 / (1 + 0.85 * wobAmp) : R2;
  const baseLanes = o.lanes ?? 5;
  const segs = o.segs ?? 88;
  const lanes2 = Math.max(1, Math.round(baseLanes * (o.bandMul ?? 1)));
  for (let w = 0; w < lanes2; w++) {
    const laneOff = (w - (lanes2 - 1) / 2) * 0.075;
    const edge = Math.abs(w - (lanes2 - 1) / 2) / Math.max(1, (lanes2 - 1) / 2);
    for (let k = 0; k < segs; k++) {
      const a = k / segs * 2 * Math.PI;
      const wob = (0.16 * Math.sin(a * 3 - t * 1.7 + w * 0.22) + 0.07 * Math.sin(a * 5 + t * 1.1)) * (o.wobMul ?? 1);
      const radial = o.faceOn ? 1 + wob : 1;
      const off = o.faceOn ? laneOff : laneOff + wob;
      const x = ux * Math.cos(a) + vx * Math.sin(a) + nx * off;
      const y = uy * Math.cos(a) + vy * Math.sin(a) + ny * off;
      const z = uz * Math.cos(a) + vz * Math.sin(a) + nz * off;
      const l = Math.sqrt(x * x + y * y + z * z);
      const rr = baseR * radial;
      const [px, py, zr] = pt2(x / l * rr, y / l * rr, z / l * rr);
      const depth = (zr / R2 + 1) / 2;
      dots2.push({
        x: px,
        y: py,
        z: zr,
        r: ((o.rBase ?? 1.1) + (o.rDepth ?? 1.7) * depth) * (1 - 0.25 * edge) * rs,
        white: 0.52 - 0.44 * depth + 0.18 * edge,
        a: 0.4 + 0.6 * depth
      });
    }
  }
  return finalizeFrame(dots2, [], o.rMin);
};
var frameWeb = (size, t, o) => {
  const cx = size / 2;
  const cy = size / 2;
  const R2 = size / 2 * 0.8 * (o.spread ?? 1);
  const pt2 = makeProj(t * 0.12, 0.32, cx, cy, R2);
  const rs = radiusScale(size, o.rsPow ?? 0.6);
  const nodeN = o.nodeN ?? 30;
  const thr = o.thr ?? 0.72;
  const nodeR = o.nodeR ?? 1.4;
  const nodeRDepth = o.nodeRDepth ?? 1.8;
  const nodes = [];
  for (let i = 0; i < nodeN; i++) {
    const d = fibDir(i, nodeN);
    const x = d[0] + 0.3 * (vnoise(i * 0.31 + 9, t * 0.24) - 0.5) * 2;
    const y = d[1] + 0.3 * (vnoise(i * 0.53 + 27, t * 0.21) - 0.5) * 2;
    const z = d[2] + 0.3 * (vnoise(i * 0.77 + 55, t * 0.27) - 0.5) * 2;
    const l = Math.sqrt(x * x + y * y + z * z);
    nodes.push([x / l, y / l, z / l]);
  }
  const lines = [];
  const dots2 = [];
  for (let i = 0; i < nodeN; i++) {
    for (let j = i + 1; j < nodeN; j++) {
      const dx = nodes[i][0] - nodes[j][0];
      const dy = nodes[i][1] - nodes[j][1];
      const dz = nodes[i][2] - nodes[j][2];
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (dist >= thr) continue;
      const [x1, y1, z1] = pt2(nodes[i][0], nodes[i][1], nodes[i][2]);
      const [x2, y2, z2] = pt2(nodes[j][0], nodes[j][1], nodes[j][2]);
      const depth = ((z1 + z2) / 2 + 1) / 2;
      lines.push({
        x1,
        y1,
        x2,
        y2,
        white: 0.42,
        a: (1 - dist / thr) * (0.3 + 0.55 * depth),
        w: Math.max(0.6, (o.lineW ?? 0.8) * rs)
      });
    }
  }
  for (let i = 0; i < nodeN; i++) {
    const [px, py, z] = pt2(nodes[i][0], nodes[i][1], nodes[i][2]);
    const depth = (z + 1) / 2;
    const pulse = 1 + 0.25 * Math.sin(t * 1.4 + i * 2.7);
    dots2.push({
      x: px,
      y: py,
      z,
      r: (nodeR + nodeRDepth * depth) * pulse * rs,
      white: 0.55 - 0.45 * depth
    });
  }
  const signals = o.signals ?? 5;
  for (let s = 0; s < signals; s++) {
    const seg = Math.floor(t * 0.55 + s * 7.31);
    const a = Math.floor(hashD(seg, s * 3.1 + 1.7) * nodeN);
    const b = Math.floor(hashD(seg, s * 5.7 + 4.2) * nodeN);
    if (a === b) continue;
    const f = frac(t * 0.55 + s * 7.31);
    const x = lerp(nodes[a][0], nodes[b][0], f);
    const y = lerp(nodes[a][1], nodes[b][1], f);
    const z = lerp(nodes[a][2], nodes[b][2], f);
    const l = Math.max(1e-6, Math.sqrt(x * x + y * y + z * z));
    const [px, py, zr] = pt2(x / l, y / l, z / l);
    const depth = (zr + 1) / 2;
    dots2.push({
      x: px,
      y: py,
      z: zr,
      r: (nodeR * 1.5 + nodeRDepth * depth) * rs,
      white: 0.05,
      a: 0.5 + 0.5 * depth
    });
  }
  return finalizeFrame(dots2, lines, o.rMin);
};
var MODE_FRAMES = {
  orbits: frameOrbits,
  globe: frameGlobe,
  rubik: frameRubik,
  wave: frameWave,
  web: frameWeb,
  braid: frameBraid,
  ribbon: frameRibbon,
  // ring shares ribbon's geometry — the `faceOn` profile flag switches it
  ring: frameRibbon,
  morph: frameMorph
};
var MODE_DRAWS = Object.fromEntries(
  Object.entries(MODE_FRAMES).map(([key2, frame]) => [
    key2,
    (ctx, size, t, dark, opts) => paintFrame(ctx, frame(size, t, opts), dark)
  ])
);
var STATE_TO_MODE = {
  working: "orbits",
  searching: "globe",
  solving: "rubik",
  listening: "wave",
  connecting: "web",
  weaving: "braid",
  composing: "ribbon",
  breathing: "ring",
  shaping: "morph"
};
var PRESETS = {
  orbits: {
    64: { speed: 1.885, count: 1, size: 1 },
    32: { speed: 2.9072, count: 0.4251, size: 1.6849 },
    20: { speed: 3.9, count: 0.238, size: 2.4 }
  },
  globe: {
    64: { speed: 2.015, count: 0.42, size: 1.15, extra: { scanMul: 4.08, dimBase: 0.45 } },
    32: { speed: 2.3803, count: 0.1839, size: 1.4769, extra: { scanMul: 4.2301, dimBase: 0.45 } },
    20: { speed: 2.665, count: 0.105, size: 1.75, extra: { scanMul: 4.335, dimBase: 0.45 } }
  },
  rubik: {
    64: { speed: 1.82, count: 0.35, size: 1.05 },
    32: { speed: 1.8964, count: 0.1537, size: 1.4951 },
    20: { speed: 1.95, count: 0.088, size: 1.9 }
  },
  wave: {
    64: { speed: 4.388, count: 0.341, size: 1 },
    32: { speed: 4.1512, count: 0.169, size: 1.3232 },
    20: { speed: 3.998, count: 0.105, size: 1.6 }
  },
  web: {
    64: { speed: 3.315, count: 1.35, size: 0.95 },
    32: { speed: 5.0104, count: 0.4942, size: 1.2571 },
    20: { speed: 6.63, count: 0.25, size: 1.52 }
  },
  braid: {
    64: { speed: 1.625, count: 0.5, size: 1 },
    32: { speed: 2.2234, count: 0.2056, size: 1.2011 },
    20: { speed: 2.75, count: 0.1125, size: 1.36 }
  },
  ribbon: {
    64: { speed: 2.34, count: 0.25, size: 0.85, extra: { spin: 0, bandMul: 3.9, wobMul: 1 } },
    32: { speed: 2.7776, count: 0.0969, size: 0.9766, extra: { spin: 0, bandMul: 4.49, wobMul: 1 } },
    20: { speed: 3.12, count: 0.051, size: 1.073, extra: { spin: 0, bandMul: 4.94, wobMul: 1 } }
  },
  ring: {
    64: { speed: 3.24, count: 0.25, size: 0.956, extra: { spin: 0, bandMul: 3.627, wobMul: 0.368 } },
    32: { speed: 3.5517, count: 0.0678, size: 1.31, extra: { spin: 0, bandMul: 3.8265, wobMul: 0.4751 } },
    20: { speed: 3.78, count: 0.028, size: 1.622, extra: { spin: 0, bandMul: 3.968, wobMul: 0.565 } }
  },
  morph: {
    64: { speed: 2.405, count: 0.702, size: 0.395, extra: { spread: 1.45 } },
    32: { speed: 2.2057, count: 0.5937, size: 0.6916, extra: { spread: 1.45 } },
    20: { speed: 2.08, count: 0.53, size: 1.011, extra: { spread: 1.45 } }
  }
};
var cache = /* @__PURE__ */ new Map();
function resolvePreset(state, size) {
  const key2 = `${state}-${size}`;
  const hit = cache.get(key2);
  if (hit) return hit;
  const mode = STATE_TO_MODE[state];
  const preset = PRESETS[mode][size];
  let opts = { ...BASE_PROFILES[mode] };
  if (preset.count !== 1) opts = scaleCounts(opts, preset.count);
  if (preset.size !== 1) opts = scaleRadii(opts, preset.size);
  if (preset.extra) opts = { ...opts, ...preset.extra };
  const resolved = { mode, speed: preset.speed, opts };
  cache.set(key2, resolved);
  return resolved;
}

// src/math.js
var TAU = Math.PI * 2;
var clamp01 = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
var prog = (t, a, b) => clamp01((t - a) / (b - a));
var eo = (x) => {
  x = clamp01(x);
  return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
};
var io = (x) => {
  x = clamp01(x);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
var spring = (x) => {
  x = clamp01(x);
  return x >= 1 ? 1 : 1 - Math.exp(-6.5 * x) * Math.cos(9 * x) * Math.pow(1 - x, 0.3);
};
var springK = (x, decay = 6.5, freq = 9) => {
  x = clamp01(x);
  return x >= 1 ? 1 : 1 - Math.exp(-decay * x) * Math.cos(freq * x) * Math.pow(1 - x, 0.3);
};
var lerp2 = (a, b, k) => a + (b - a) * k;
var win = (t, a, b, f) => prog(t, a, a + f) * (1 - prog(t, b - f, b));
var hash = (i) => {
  const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
};
var n = (v) => {
  const s = (Math.round(v * 10) / 10).toFixed(1);
  return s === "-0.0" ? "0.0" : s;
};
var n2 = (v) => (Math.round(v * 100) / 100).toFixed(2);
var ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
var esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
function mix(a, b, k) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (sh) => Math.round((pa >> sh & 255) * (1 - k) + (pb >> sh & 255) * k);
  return "#" + [16, 8, 0].map((sh) => ch(sh).toString(16).padStart(2, "0")).join("");
}

// src/adapters/thinking-orbs.js
var ORB_MODE = Object.freeze({
  idle: "breathing",
  // the still ring: nothing is happening
  listening: "listening",
  // a waveform rolling through the rings: the user is speaking
  speaking: "composing",
  // an undulating sash: the voice is talking
  thinking: "solving",
  // bands scramble and click back: lanes are reasoning
  working: "working",
  // particles on tilted orbits: tools / a background run
  dispatching: "working",
  // lanes being handed the question
  searching: "searching",
  // a sweep: looking things up, or an escalation hunting a bigger lane
  escalating: "searching",
  answered: "composing",
  // the voice is saying the answer
  verified: "weaving",
  // strands interlock: a slower lane confirmed a draft
  council: "weaving",
  // the seats deliberate
  corrected: "shaping",
  // the form re-shapes: a draft was superseded
  conflict: "shaping",
  // two lanes disagree
  "barge-in": "connecting",
  // the user cut in: links snap to the new turn
  error: "breathing"
  // still, drawn in the error tone
});
var STILL_STATES = /* @__PURE__ */ new Set(["idle", "error"]);
var orbMode = (state) => ORB_MODE[state] ?? ORB_MODE.idle;
var SOURCE = 64;
var STILL = 0.6;
function frameOf(state, t, reduce) {
  const preset = resolvePreset(orbMode(state), SOURCE);
  const animated = !reduce && !STILL_STATES.has(state);
  return MODE_FRAMES[preset.mode](SOURCE, animated ? t * preset.speed : STILL, preset.opts);
}
function vectorMarks(frame, ink) {
  const out = frame.lines.map((l) => `<line x1="${n(l.x1)}" y1="${n(l.y1)}" x2="${n(l.x2)}" y2="${n(l.y2)}" stroke="${ink(l.white)}" stroke-width="${n(l.w)}" stroke-opacity="${n2(l.a ?? 1)}"/>`);
  for (const d of frame.dots) out.push(`<circle cx="${n(d.x)}" cy="${n(d.y)}" r="${n(d.r)}" fill="${ink(d.white)}" fill-opacity="${n2(d.a ?? 1)}"/>`);
  return out.join("");
}
var BR_COLS = 16;
var BR_ROWS = 8;
function brailleMarks(frame, ink) {
  const W2 = BR_COLS * 2;
  const H2 = BR_ROWS * 4;
  const near = new Float32Array(W2 * H2).fill(2);
  const alpha = new Float32Array(W2 * H2);
  const hit = (x, y, w, a) => {
    const ix = Math.floor(x / SOURCE * W2);
    const iy = Math.floor(y / SOURCE * H2);
    if (ix < 0 || iy < 0 || ix >= W2 || iy >= H2) return;
    const k = iy * W2 + ix;
    if (w < near[k]) near[k] = w;
    if (a > alpha[k]) alpha[k] = a;
  };
  for (const d of frame.dots) hit(d.x, d.y, d.white, d.a ?? 1);
  for (const l of frame.lines) {
    const len = Math.hypot(l.x2 - l.x1, l.y2 - l.y1);
    const steps = Math.max(1, Math.ceil(len / 1.2));
    for (let s = 0; s <= steps; s++) hit(l.x1 + (l.x2 - l.x1) * s / steps, l.y1 + (l.y2 - l.y1) * s / steps, l.white, l.a ?? 1);
  }
  const cw = SOURCE / BR_COLS;
  const ch = SOURCE / BR_ROWS;
  const out = [];
  for (let iy = 0; iy < H2; iy++) {
    for (let ix = 0; ix < W2; ix++) {
      const k = iy * W2 + ix;
      if (alpha[k] < 0.22) continue;
      const cx = Math.floor(ix / 2) * cw + (ix % 2 ? 0.68 : 0.32) * cw;
      const cy = Math.floor(iy / 4) * ch + (0.14 + 0.24 * (iy % 4)) * ch;
      out.push(`<rect x="${n(cx - 0.55)}" y="${n(cy - 0.55)}" width="1.1" height="1.1" rx="0.3" fill="${ink(near[k])}" fill-opacity="${n2(Math.min(1, 0.35 + alpha[k]))}"/>`);
    }
  }
  return out.join("");
}
var thinkingOrbsAdapter = {
  name: "thinking-orbs",
  ethos: "Nine discrete library animations at native speed; whole frames swap, modes crossfade, nothing is tweened between frames.",
  modeOf: orbMode,
  pad: (size, th) => th?.glow ? size * 0.5 : 2,
  /**
   * @param {string} state call state
   * @param {number} t seconds
   * @param {{cx:number, cy:number, size:number, theme:object, reduce?:boolean, prev?:string, since?:number}} o
   */
  marks(state, t, o) {
    const th = o.theme;
    const size = o.size;
    const { cx, cy } = o;
    const out = [];
    if (th.glow) {
      const id = `lkg${Math.round(cx)}x${Math.round(cy)}`;
      const breathe = 1 + 0.03 * Math.sin((o.reduce ? 0 : t) * 2.1);
      const a = th.glow.a ?? 0.38;
      out.push(
        `<defs><radialGradient id="${id}o"><stop offset="0" stop-color="${th.glow.outer}" stop-opacity="${n2(a)}"/><stop offset="1" stop-color="${th.glow.outer}" stop-opacity="0"/></radialGradient><radialGradient id="${id}i"><stop offset="0" stop-color="${th.glow.inner}" stop-opacity="${n2(a * 0.58)}"/><stop offset="1" stop-color="${th.glow.inner}" stop-opacity="0"/></radialGradient></defs>`,
        `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(size * 0.95 * breathe)}" fill="url(#${id}o)"/>`,
        `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(size * 0.62 * breathe)}" fill="url(#${id}i)"/>`
      );
    }
    if (state === "listening" && !o.reduce) {
      for (let j = 0; j < 2; j++) {
        const ph = ((t * 0.9 + j * 0.5) % 1 + 1) % 1;
        out.push(`<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(size * 0.5 * (1.05 + 0.6 * ph))}" fill="none" stroke="${th.accent}" stroke-width="1.5" stroke-opacity="${n2(0.55 * (1 - ph))}"/>`);
      }
    }
    const k = size / SOURCE;
    const draw = (st, op) => {
      if (op <= 3e-3) return "";
      const err = st === "error";
      const ink = (w) => err ? th.bad : mix(th.orbNear, th.orbFar, clamp01(w));
      const frame = frameOf(st, t, o.reduce);
      const body2 = th.orbStyle === "braille" ? brailleMarks(frame, ink) : vectorMarks(frame, ink);
      return `<g data-orb="${st}" data-orb-mode="${orbMode(st)}" opacity="${n2(op)}" transform="translate(${n(cx - size / 2)} ${n(cy - size / 2)}) scale(${k.toFixed(4)})">${body2}</g>`;
    };
    const ease = th.motion?.ease ?? 0.44;
    const x = o.reduce || o.prev == null || o.since == null || o.prev === state ? 1 : clamp01((t - o.since) / ease);
    if (x < 1 && orbMode(o.prev) !== orbMode(state)) out.push(draw(o.prev, 1 - x).replace("data-orb=", "data-orb-out="));
    out.push(draw(state, x < 1 && orbMode(o.prev) !== orbMode(state) ? x : 1));
    return out.join("");
  }
};

// node_modules/ice-orb/dist/ice-orb-bare.js
/*! ice-orb 0.1.0 | MIT | Kevin Rajan */
var ICE = {
  core: ["#FFFFFF", "#D6E6FF", "#7FA3D6"],
  // gradient stops at 0 / 0.55 / 1
  glowOuter: "#9FC6FF",
  glowInner: "#F2F7FF",
  speck: "#0A2A3A",
  ring: "#CFE0FF"
};
var resolveTheme = (theme2) => !theme2 || theme2 === "ice" ? ICE : { ...ICE, ...theme2 };
function hash2(i) {
  let x = (Math.imul(i >>> 0, 2654435761) ^ 2654435769) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 2246822519) >>> 0;
  x ^= x >>> 13;
  return (x >>> 0) % 1e4 / 1e4;
}
var r3 = (x) => Math.round(x * 1e3) / 1e3;
var MODE_LEVELS = {
  idle: { listen: 0, talk: 0, think: 0 },
  listening: { listen: 1, talk: 0, think: 0 },
  thinking: { listen: 0, talk: 0, think: 1 },
  talking: { listen: 0, talk: 1, think: 0 }
};
function orbScene(state, t) {
  const { cx = 0, cy = 0, radius = 46, listen = 0, talk: talk2 = 0, think = 0, opacity = 1, theme: theme2 } = state;
  const th = resolveTheme(theme2);
  const o = opacity;
  if (o <= 3e-3) return [];
  const br = 1 + 0.03 * Math.sin(t * 2.1) + 0.08 * talk2 * Math.abs(Math.sin(t * 17));
  const r = radius * br;
  const out = [
    { k: "glow", cx, cy, r: r * 3.4, color: th.glowOuter, opacity: 0.55 * o },
    { k: "glow", cx, cy, r: r * 1.9, color: th.glowInner, opacity: 0.6 * o },
    { k: "core", cx, cy, r, opacity: o, stops: th.core }
  ];
  const spin = 1 + 1.6 * think;
  for (let i = 0; i < 9; i++) {
    const a = t * spin * (0.9 + 0.13 * i) + i * 0.7;
    const rad = r * (0.32 + 0.38 * hash2(i));
    out.push({ k: "dot", cx: cx + rad * Math.cos(a), cy: cy + rad * Math.sin(a) * 0.8, r: r * 0.06, fill: th.speck, opacity: 0.22 * o });
  }
  if (listen > 0.01) {
    for (let j = 0; j < 2; j++) {
      const ph = (t * 0.9 + j * 0.5) % 1;
      out.push({ k: "ring", cx, cy, r: r * (1.15 + 0.9 * ph), stroke: th.ring, width: 2.5, dash: null, opacity: listen * (1 - ph) * 0.7 * o });
    }
  }
  return out;
}
var fmt = (n3) => String(r3(n3));
function sceneToSVG(scene, id = "io") {
  const defs = [];
  const body2 = [];
  let gi = 0;
  let coreDef = false;
  for (const p of scene) {
    if (p.opacity <= 3e-3) continue;
    if (p.k === "glow") {
      const gid = `${id}-g${gi++}`;
      defs.push(`<radialGradient id="${gid}" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${p.color}" stop-opacity="0.85"/><stop offset="0.35" stop-color="${p.color}" stop-opacity="0.32"/><stop offset="1" stop-color="${p.color}" stop-opacity="0"/></radialGradient>`);
      body2.push(`<circle cx="${fmt(p.cx)}" cy="${fmt(p.cy)}" r="${fmt(p.r)}" fill="url(#${gid})" opacity="${fmt(p.opacity)}"/>`);
    } else if (p.k === "core") {
      const gid = `${id}-core`;
      if (!coreDef) {
        coreDef = true;
        defs.push(`<radialGradient id="${gid}" cx="0.4" cy="0.36" r="0.7"><stop offset="0" stop-color="${p.stops[0]}"/><stop offset="0.55" stop-color="${p.stops[1]}"/><stop offset="1" stop-color="${p.stops[2]}"/></radialGradient>`);
      }
      body2.push(`<circle cx="${fmt(p.cx)}" cy="${fmt(p.cy)}" r="${fmt(p.r)}" fill="url(#${gid})" opacity="${fmt(p.opacity)}"/>`);
    } else if (p.k === "dot") {
      body2.push(`<circle cx="${fmt(p.cx)}" cy="${fmt(p.cy)}" r="${fmt(p.r)}" fill="${p.fill}" opacity="${fmt(p.opacity)}"/>`);
    } else if (p.k === "ring") {
      const extra = p.dash ? ` stroke-dasharray="${p.dash}"` : "";
      body2.push(`<circle cx="${fmt(p.cx)}" cy="${fmt(p.cy)}" r="${fmt(p.r)}" fill="none" stroke="${p.stroke}" stroke-width="${p.width}"${extra} opacity="${fmt(p.opacity)}"/>`);
    }
  }
  return `<defs>${defs.join("")}</defs>${body2.join("")}`;
}
var lanes = null;
function needLanes() {
  if (!lanes) throw new Error('IceOrb: lanes requested but the lanes module is not loaded. Import "ice-orb" (full) instead of "ice-orb/bare".');
  return lanes;
}
function levelsFor(state = "idle") {
  return MODE_LEVELS[state] || MODE_LEVELS.idle;
}
function renderIceOrbSVG(state = {}, t = 0) {
  const radius = state.radius ?? 46;
  const lanesOn = state.lanes ? state.lanes === true ? needLanes().DEFAULT_LANES : state.lanes : null;
  const size = state.size ?? Math.ceil((lanesOn ? 2 * 160 / 40 * radius + 2 * 30 * radius / 46 : 7 * radius) * 1) + 8;
  const cx = state.cx ?? size / 2;
  const cy = state.cy ?? size / 2;
  const lv = { ...levelsFor(state.state), ...pick(state, ["listen", "talk", "think"]) };
  const base = { cx, cy, radius, opacity: state.opacity ?? 1, theme: state.theme };
  const scene = [];
  if (lanesOn) scene.push(...needLanes().laneScene({ ...base, lanes: lanesOn, split: state.split ?? 1, busy: state.busy || {} }, t));
  scene.push(...orbScene({ ...base, ...lv }, t));
  const inner = sceneToSVG(scene, state.id || "io");
  if (state.bare) return inner;
  const bg = state.background ? `<rect width="${size}" height="${size}" fill="${state.background}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">${bg}${inner}</svg>`;
}
function pick(o, ks) {
  const r = {};
  for (const k of ks) if (o[k] !== void 0) r[k] = o[k];
  return r;
}

// src/adapters/ice-orb.js
var ICE_INPUT = Object.freeze({
  listening: "listen",
  "barge-in": "listen",
  speaking: "talk",
  answered: "talk",
  thinking: "think",
  dispatching: "think",
  working: "think",
  searching: "think",
  escalating: "think",
  council: "think"
});
var level = (state, which) => ICE_INPUT[state] === which ? 1 : 0;
var iceOrbAdapter = {
  name: "ice-orb",
  ethos: "One ice-white glass sphere: breath, nine drifting specks, listen rings, a talking flutter, a quicker drift while thinking. Continuous levels, no modes.",
  modeOf: (state) => ICE_INPUT[state] ? `ice-${ICE_INPUT[state]}` : "ice-rest",
  pad: (size) => size * 0.9,
  marks(state, t, o) {
    const ease = o.theme?.motion?.ease ?? 0.44;
    const x = o.reduce || o.prev == null || o.since == null ? 1 : io(clamp01((t - o.since) / ease));
    const mixed = (which) => o.reduce ? 0 : level(o.prev, which) * (1 - x) + level(state, which) * x;
    const theme2 = state === "error" ? { glowOuter: o.theme.bad, glowInner: "#ffe8e4" } : void 0;
    const id = `ice${Math.round(o.cx)}x${Math.round(o.cy)}`;
    return `<g data-orb="${state}" data-orb-mode="${this.modeOf(state)}">` + renderIceOrbSVG({ cx: o.cx, cy: o.cy, radius: o.size / 2, listen: mixed("listen"), talk: mixed("talk"), think: mixed("think"), theme: theme2, id, bare: true }, o.reduce ? 0.6 : t) + "</g>";
  }
};

// src/adapters/jarvis-orb/mood.js
/*! Jarvis orb reactions, ported from TheStack-ai/jarvis-orb orb/src/orb.js (https://github.com/TheStack-ai/jarvis-orb,
 *  MIT, Copyright (c) 2026 thestack-ai; the licence notice is in ./LICENSE and is bundled into
 *  dist/adapters/jarvis-orb.js). The uniforms, idle values, per-event targets and timings below are the
 *  original's `targets` / `triggerAnimation` numbers. What is new is only the time model: the original lerps
 *  every uniform 3% per 60 fps frame toward a target that events overwrite, and resets to idle when an
 *  event's timer runs out. That cannot be replayed, so this file writes the same motion in closed form: the
 *  targets form a piecewise signal over (call state, prev, since, fx, lanes), and each uniform is that signal
 *  through the same first-order filter, summed analytically. Any frame can be drawn on its own (seek, film). */
var TAU2 = -1 / (60 * Math.log(1 - 0.03));
var ORIGINAL = Object.freeze({
  idle: { scale: 1, displacement: 0.08, glow: 0.3, alertMix: 0, bloom: 0.12 },
  colors: { color1: 4890303, color2: 7032736, glow: 6011092, alert: 13386854, flash: 54527, violet1: 10182911, violet2: 12288255 },
  breathe: { amp: 0.025, rate: 0.6 },
  spin: { y: 0.06, x: 0.03, xAmp: 0.05 },
  noise: { freq: 1.8, speed: 0.3 },
  iri: { speed: 0.6 }
});
var REACTIONS = Object.freeze({
  // memory_save: particles fly in and the orb swells and glows
  absorb: { dur: 3, set: { glow: 0.8, displacement: 0.22, scale: 1.1, bloom: 0.25 }, burst: true },
  // memory_contradict: the muted red overlay, a rougher surface
  pulse: { dur: 3.5, set: { alertMix: 0.8, displacement: 0.28, glow: 0.7, bloom: 0.3, scale: 1.05 } },
  // entity_update: a bright cyan flash and a scale pulse
  flash: { dur: 2.5, set: { scale: 1.15, displacement: 0.25, glow: 0.7, bloom: 0.2, flash: 1 } },
  // search: the violet shift
  search: { dur: 2.5, set: { violet: 1, scale: 0.9, glow: 0.7, displacement: 0.18, bloom: 0.2 } },
  // context_compact: shrink, brighten, expand (the orb eases back when the hold ends; the hold is shortened
  // from 2.5 s so the expand lands while the new turn starts, not seconds later)
  compact: { dur: 1.1, set: { scale: 0.45, glow: 0.9, displacement: 0.03, bloom: 0.3 } },
  // team_dispatch: the orb shrinks and three sub-orbs bud out (a birth moment here: the lanes' planets take over)
  split: { dur: 2, set: { scale: 0.7 }, subs: true }
});
var REACTION_NAMES = Object.freeze(Object.keys(REACTIONS));
var SUB_ORBS = Object.freeze([[-1, 0.6, 0], [1, 0.6, 0], [0, -0.9, 0]]);
var FX_REACTION = Object.freeze({
  packet: "absorb",
  progress: "absorb",
  conflict: "pulse",
  correct: "pulse",
  verify: "flash",
  verdict: "flash",
  "council-verdict": "flash",
  escalate: "search",
  bump: "compact",
  "council-close": "compact"
});
var ENTRY_REACTION = Object.freeze({
  verified: "flash",
  conflict: "pulse",
  corrected: "pulse",
  "barge-in": "compact"
});
var MOOD_OF = Object.freeze({
  idle: "rest",
  listening: "listen",
  thinking: "search",
  dispatching: "search",
  working: "search",
  searching: "search",
  escalating: "search",
  council: "search",
  corrected: "rest",
  speaking: "speak",
  answered: "speak",
  verified: "rest",
  conflict: "rest",
  "barge-in": "rest",
  error: "error"
});
var MOODS = Object.freeze(["rest", "listen", "search", "speak", "error"]);
var moodOf = (state) => MOOD_OF[state] ?? "rest";
var isSpeaking = (state) => moodOf(state) === "speak";
var HELD = {
  rest: {},
  listen: { displacement: 0.12, glow: 0.4 },
  search: REACTIONS.search.set,
  speak: {},
  error: { alertMix: 0.8, displacement: 0.03, glow: 0.1, bloom: 0.12 }
};
var CHANNELS = Object.freeze(["scale", "displacement", "glow", "alertMix", "bloom", "violet", "flash", "calm"]);
var REST = { ...ORIGINAL.idle, violet: 0, flash: 0, calm: 1 };
var SPEAK = Object.freeze({ displacement: 0.1, scale: 0.035, ease: 0.45 });
var STILL_T = 3.1;
var DISPATCH_GAP = 1.5;
var HORIZON = 9;
var target = (mood, reaction) => {
  const held2 = { ...REST, ...HELD[mood] };
  if (!reaction) return held2;
  return { ...held2, ...REACTIONS[reaction].set, calm: 0 };
};
function voiceLevel(t) {
  const v = 0.5 + 0.22 * Math.sin(t * 2.1 * 1.7) + 0.16 * Math.sin(t * 3.7 * 1.1 + 1.3) + 0.12 * Math.sin(t * 5.3 * 0.9 + 0.4);
  return clamp01(v);
}
function eventsOf(state, t, o = {}) {
  const evs = [];
  for (const f of o.fx ?? []) {
    const r = FX_REACTION[f.kind];
    if (r && f.at <= t && t - f.at < HORIZON + REACTIONS[r].dur) evs.push({ r, at: f.at, n: 1 });
  }
  if (o.prev != null && o.since != null && o.prev !== state && ENTRY_REACTION[state] && o.since <= t) {
    const r = ENTRY_REACTION[state];
    if (!evs.some((e) => e.r === r && Math.abs(e.at - o.since) < 0.6)) evs.push({ r, at: o.since, n: 1 });
  }
  const spawns = (o.lanes ?? []).map((l) => l.since).filter((s) => s != null && s <= t).sort((a, b) => a - b);
  let group = null;
  for (const s of spawns) {
    if (group && s - group.last <= DISPATCH_GAP) {
      group.last = s;
      group.n++;
    } else {
      group = { r: "split", at: s, last: s, n: 1 };
      evs.push(group);
    }
  }
  return evs.filter((e) => t - e.at < HORIZON + REACTIONS[e.r].dur).sort((a, b) => a.at - b.at || REACTION_NAMES.indexOf(a.r) - REACTION_NAMES.indexOf(b.r));
}
function frameOf2(state, t, o = {}) {
  const mood = moodOf(state);
  if (o.reduce) {
    const T = target(mood, null);
    return { ...T, mood, reaction: null, t: STILL_T, rotY: ORIGINAL.spin.y * STILL_T, rotX: Math.sin(STILL_T * ORIGINAL.spin.x) * ORIGINAL.spin.xAmp, breath: 0, speak: 0, level: 0, subs: [], burst: null, settled: true };
  }
  const changing = o.prev != null && o.since != null && o.prev !== state;
  const since = changing ? o.since : -Infinity;
  const moodAt = (u) => u < since ? moodOf(o.prev) : mood;
  const evs = eventsOf(state, t, o);
  const windows = evs.map((e, i) => ({ ...e, end: Math.min(e.at + REACTIONS[e.r].dur, evs[i + 1]?.at ?? Infinity) }));
  const reactionAt = (u) => {
    for (let i = windows.length - 1; i >= 0; i--) if (windows[i].at <= u) return u < windows[i].end ? windows[i].r : null;
    return null;
  };
  const targetAt = (u) => target(moodAt(u), reactionAt(u));
  const bps = [...new Set([since, ...windows.flatMap((w2) => [w2.at, w2.end])].filter((b) => Number.isFinite(b) && b <= t && t - b < HORIZON + 4))].sort((a, b) => a - b);
  const eps = 1e-9;
  const start = targetAt((bps[0] ?? t) - eps);
  const f = { mood, t };
  for (const c of CHANNELS) f[c] = start[c];
  let moving = false;
  for (const b of bps) {
    const before = targetAt(b - eps);
    const after = targetAt(b);
    const k = 1 - Math.exp(-(t - b) / TAU2);
    if (k < 1 - 1e-6) moving = true;
    for (const c of CHANNELS) f[c] += (after[c] - before[c]) * k;
  }
  f.reaction = reactionAt(t);
  const w = ORIGINAL.breathe.rate;
  const gain = 1 / Math.sqrt(1 + (w * TAU2) ** 2);
  f.breath = Math.sin(w * t - Math.atan(w * TAU2)) * gain * f.calm;
  f.scale += ORIGINAL.breathe.amp * f.breath;
  let speak = isSpeaking(state) ? 1 : 0;
  if (changing && t >= since) {
    const from = isSpeaking(o.prev) ? 1 : 0;
    speak = from + (speak - from) * io(clamp01((t - since) / SPEAK.ease));
  } else if (changing) speak = isSpeaking(o.prev) ? 1 : 0;
  f.speak = speak;
  f.level = speak ? o.level ?? voiceLevel(t) : 0;
  f.displacement += SPEAK.displacement * f.level * speak;
  f.scale += SPEAK.scale * f.level * speak;
  f.rotY = t * ORIGINAL.spin.y;
  f.rotX = Math.sin(t * ORIGINAL.spin.x) * ORIGINAL.spin.xAmp;
  const sp = o.planets ? null : [...windows].reverse().find((e) => e.r === "split" && e.at <= t && t - e.at < REACTIONS.split.dur + 0.6);
  f.subs = [];
  if (sp) {
    const age = t - sp.at;
    const out = io(clamp01(age / 0.55));
    const fade = 1 - io(clamp01((age - REACTIONS.split.dur + 0.5) / 1.1));
    const count = Math.min(3, Math.max(sp.n, 3));
    for (let i = 0; i < count; i++) {
      const [x, y, z] = SUB_ORBS[i];
      const s = 0.7 * out * fade;
      if (s > 1e-4) f.subs.push({ x: x * out * (1 + 0.15 * (1 - fade)), y: y * out * (1 + 0.15 * (1 - fade)), z, s, i });
    }
  }
  const ab = [...windows].reverse().find((e) => e.r === "absorb" && e.at <= t);
  f.burst = ab && t - ab.at < 4.5 ? { age: t - ab.at, seed: Math.round(ab.at * 1e3) } : null;
  f.settled = !moving && !f.subs.length && !f.burst;
  return f;
}
var hex3 = (h) => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
var mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
function colorsOf(f, look) {
  const C2 = ORIGINAL.colors;
  const c1 = mix3(mix3(hex3(look.color1), hex3(look.violet1 ?? C2.violet1), f.violet), hex3(look.flash ?? C2.flash), f.flash);
  const c2 = mix3(hex3(look.color2), hex3(look.violet2 ?? C2.violet2), f.violet);
  return { color1: c1, color2: c2, glow: hex3(look.glow), alert: hex3(look.alert ?? C2.alert) };
}
var LOOKS = Object.freeze({
  v3: { pipeline: "composer", size: 1, color1: 4890303, color2: 7032736, glow: 6011092, restDisplacement: 0.08, iriBase: 0.05, iriFresnel: 0.3, iriX: 3, iriFreq: 1, bloom: 1, glowGain: 1, alertCalm: 0, dispGain: 1, burst: 0.05, dust: 0.01, dustOpacity: 0.25, alpha: 0.9 },
  demo: { pipeline: "raw", color1: 4500166, color2: 6060228, glow: 9430015, size: 1, restDisplacement: 0.2, iriBase: 0.19, iriFresnel: 0.1, iriX: 1, iriFreq: 1.5, bloom: 0.5, glowGain: 0.45, alert: 15224892, alertCalm: 0.75, dispGain: 0.6, burst: 0.11, dust: 0.025, dustOpacity: 0.5, alpha: 0.92 }
});
var lookOf = (th) => LOOKS[th?.jarvis?.look] ?? LOOKS.demo;
var glowOf = (f, look) => ORIGINAL.idle.glow + (f.glow - ORIGINAL.idle.glow) * look.glowGain;
var displacementOf = (f, look) => Math.max(0, look.restDisplacement + (f.displacement - ORIGINAL.idle.displacement) * look.dispGain);
var ORB_RADIUS = 0.75;
var NOISE_PEAK = 1.05;
var restBound = (look) => ORB_RADIUS + look.restDisplacement * NOISE_PEAK;
var SIZE_CAP = 1.1;
var knee = (x) => x <= 1 ? x : 1 + (SIZE_CAP - 1) * Math.tanh((x - 1) / (SIZE_CAP - 1));
function drawnOf(f, look) {
  const displacement = displacementOf(f, look);
  const x = f.scale * (ORB_RADIUS + displacement * NOISE_PEAK) / restBound(look);
  return { scale: f.scale * (knee(x) / x) * look.size, displacement };
}
var SUB = Object.freeze({ r: 0.2, segments: 48, scale: 0.55, displacement: 0.06 });
var DISCONNECTED = Object.freeze({ color1: 5592422, color2: 4473941, glow: 5596791 });
var SUB_TINT = Object.freeze({ color1: 0.24, color2: 0.18, glow: 0.4 });
function orbitOrbSize(look, clear) {
  const room = clear - SUB.r * SUB.scale * 1.15 - 0.05;
  return Math.min(1, room / ((SIZE_CAP + 0.03) * restBound(look)));
}
var held = (age, dur = Infinity) => age == null || age < 0 ? 0 : 1 - Math.exp(-age / TAU2) - (age > dur ? 1 - Math.exp(-(age - dur) / TAU2) : 0);
var inState = (p, pred) => {
  const age = p.stateAt == null ? Infinity : p.t - p.stateAt;
  if (pred(p.state)) return held(age);
  return pred(p.prevState) && p.stateAt != null ? Math.exp(-Math.max(0, age) / TAU2) : 0;
};
var isStalled = (s) => s === "timeout" || s === "failed";
function subOrbOf(p, look) {
  const ages = p.ages ?? {};
  const busy = Math.max(inState(p, (s2) => s2 === "thinking"), held(ages.escalate, 1.2));
  const flash = held(ages.verify, 1.2);
  const write = held(ages.write, 0.6);
  const alert = Math.min(1, Math.max(held(ages.correct, 1.6), p.conflict ?? 0));
  let grey = p.parked ? 1 : inState(p, isStalled);
  if (p.blocked) grey = Math.max(grey, 0.8 * inState(p, (s2) => s2 === "blocked"));
  if (p.away) grey = Math.max(grey, 0.6);
  const emerge = (p.born == null ? 1 : io(clamp01(p.born / 0.8))) * (p.retiring ? clamp01(Math.min(1, p.split) * 1.4) : 1);
  const s = SUB.scale * emerge * (1 - 0.1 * busy + 0.1 * write + 0.05 * alert + 0.15 * flash) * (1 - 0.2 * grey);
  const displacement = SUB.displacement * (1 + 0.6 * busy + 0.9 * alert + 0.8 * flash + 0.5 * write) * (1 - 0.6 * grey);
  const glow = 0.3 + 0.4 * Math.max(busy, flash, write, alert) - 0.2 * grey;
  const col = colorsOf({ violet: busy * (1 - flash), flash }, look);
  const tint = hex3(p.tint);
  const lean = (c, k) => mix3(c, tint, k);
  const g3 = (h) => hex3(h);
  const greyed = (c, h) => mix3(c, g3(h), grey);
  const wake = (p.wake ?? []).map((q, j, all) => {
    const k = 1 - j / Math.max(1, all.length);
    return { x: q.x, y: q.y, a: 0.9 * k * clamp01(q.split * 1.6) * p.a * (1 - 0.7 * grey), size: 0.5 + 0.5 * k };
  });
  return {
    x: p.x,
    y: p.y,
    s,
    displacement,
    glow,
    alertMix: 0.8 * alert,
    phase: p.i * 5.3,
    color1: greyed(lean(col.color1, SUB_TINT.color1), DISCONNECTED.color1),
    color2: greyed(lean(col.color2, SUB_TINT.color2), DISCONNECTED.color2),
    glowColor: greyed(lean(col.glow, SUB_TINT.glow), DISCONNECTED.glow),
    alert: col.alert,
    alpha: p.a * (p.blocked ? 1 - 0.5 * inState(p, (st) => st === "blocked") : 1) * (p.away ? 0.5 : 1),
    cue: { busy, flash, write, alert, grey },
    wake
  };
}
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 1831565813 >>> 0;
    let x = a;
    x = Math.imul(x ^ x >>> 15, x | 1);
    x ^= x + Math.imul(x ^ x >>> 7, x | 61);
    return ((x ^ x >>> 14) >>> 0) / 4294967296;
  };
}
var AMBIENT = (() => {
  const r = rng(1443);
  const out = [];
  for (let i = 0; i < 30; i++) {
    const theta = r() * Math.PI * 2;
    const phi = Math.acos(2 * r() - 1);
    const rad = 1.1 + r() * 0.6;
    out.push({ x: rad * Math.sin(phi) * Math.cos(theta), y: rad * Math.sin(phi) * Math.sin(theta), z: rad * Math.cos(phi), speed: 0.1 + r() * 0.3 });
  }
  return out;
})();
function ambientAt(i, t) {
  const m = AMBIENT[i];
  const r = Math.hypot(m.x, m.z);
  const a = Math.atan2(m.z, m.x) + m.speed * 0.15 * t;
  return [Math.cos(a) * r, m.y, Math.sin(a) * r];
}
var DAMP = -60 * Math.log(0.985);
var FADE = -60 * Math.log(0.992);
var ABSORB_R = 0.78;
function burstAt(burst) {
  if (!burst) return [];
  const r = rng(burst.seed);
  const out = [];
  const e = Math.exp(-DAMP * burst.age);
  const k = -1.2 / DAMP + (1 + 1.2 / DAMP) * e;
  const op = 0.8 * Math.exp(-FADE * burst.age);
  for (let i = 0; i < 50; i++) {
    const theta = r() * Math.PI * 2;
    const phi = Math.acos(2 * r() - 1);
    const rad = 1.8 + r() * 0.6;
    const kr = rad * k;
    const a = kr > ABSORB_R ? op * clamp01((kr - ABSORB_R) / 0.25) : 0;
    out.push([kr * Math.sin(phi) * Math.cos(theta), kr * Math.sin(phi) * Math.sin(theta), kr * Math.cos(phi), a]);
  }
  return out;
}

// src/adapters/jarvis-orb/noise.js
/*! 3D simplex noise, a line-for-line JS copy of the GLSL `snoise` in TheStack-ai/jarvis-orb orb/src/orb.js
 *  (itself Ashima Arts / Stefan Gustavson's webgl-noise, MIT). MIT, Copyright (c) 2026 thestack-ai, see ./LICENSE.
 *  The vector build and the tests use it to find the same silhouette the vertex shader displaces. */
var mod289 = (x) => x - Math.floor(x * (1 / 289)) * 289;
var permute = (x) => mod289((x * 34 + 1) * x);
var taylorInvSqrt = (r) => 1.79284291400159 - 0.85373472095314 * r;
function snoise(vx, vy, vz) {
  const C0 = 1 / 6;
  const C1 = 1 / 3;
  const s = (vx + vy + vz) * C1;
  let ix = Math.floor(vx + s);
  let iy = Math.floor(vy + s);
  let iz = Math.floor(vz + s);
  const t = (ix + iy + iz) * C0;
  const x0x = vx - ix + t;
  const x0y = vy - iy + t;
  const x0z = vz - iz + t;
  const gx = x0x >= x0y ? 1 : 0;
  const gy = x0y >= x0z ? 1 : 0;
  const gz = x0z >= x0x ? 1 : 0;
  const lx = 1 - gx;
  const ly = 1 - gy;
  const lz = 1 - gz;
  const i1x = Math.min(gx, lz);
  const i1y = Math.min(gy, lx);
  const i1z = Math.min(gz, ly);
  const i2x = Math.max(gx, lz);
  const i2y = Math.max(gy, lx);
  const i2z = Math.max(gz, ly);
  const x1x = x0x - i1x + C0;
  const x1y = x0y - i1y + C0;
  const x1z = x0z - i1z + C0;
  const x2x = x0x - i2x + C1;
  const x2y = x0y - i2y + C1;
  const x2z = x0z - i2z + C1;
  const x3x = x0x - 0.5;
  const x3y = x0y - 0.5;
  const x3z = x0z - 0.5;
  ix = mod289(ix);
  iy = mod289(iy);
  iz = mod289(iz);
  const pz = [iz, iz + i1z, iz + i2z, iz + 1].map(permute);
  const py = [iy, iy + i1y, iy + i2y, iy + 1].map((v, k) => permute(pz[k] + v));
  const p = [ix, ix + i1x, ix + i2x, ix + 1].map((v, k) => permute(py[k] + v));
  const n_ = Math.fround(0.142857142857);
  const nsx = n_ * 2 - 0;
  const nsy = n_ * 0.5 - 1;
  const nsz = n_ * 1 - 0;
  const g = [];
  for (let k = 0; k < 4; k++) {
    const j = p[k] - 49 * Math.floor(p[k] * nsz * nsz);
    const x_ = Math.floor(j * nsz);
    const y_ = Math.floor(j - 7 * x_);
    const x = x_ * nsx + nsy;
    const y = y_ * nsx + nsy;
    const h = 1 - Math.abs(x) - Math.abs(y);
    const sx = Math.floor(x) * 2 + 1;
    const sy = Math.floor(y) * 2 + 1;
    const sh = h <= 0 ? -1 : 0;
    let gxk = x + sx * sh;
    let gyk = y + sy * sh;
    let gzk = h;
    const norm2 = taylorInvSqrt(gxk * gxk + gyk * gyk + gzk * gzk);
    gxk *= norm2;
    gyk *= norm2;
    gzk *= norm2;
    g.push([gxk, gyk, gzk]);
  }
  const xs = [[x0x, x0y, x0z], [x1x, x1y, x1z], [x2x, x2y, x2z], [x3x, x3y, x3z]];
  let sum = 0;
  for (let k = 0; k < 4; k++) {
    const [a, b, c] = xs[k];
    let m = Math.max(0.6 - (a * a + b * b + c * c), 0);
    m *= m;
    sum += m * m * (g[k][0] * a + g[k][1] * b + g[k][2] * c);
  }
  return 42 * sum;
}

// src/adapters/jarvis-orb/clay.js
/*! Clay births: how a lane's sub-orb is born from the jarvis orb's own surface, and how it goes back.
 *  Original to lanes-kit (MIT, Kevin Rajan). The orb it deforms is TheStack-ai/jarvis-orb (MIT, see ./LICENSE):
 *  the birth is written as extra terms in that orb's own vertex displacement, on top of its simplex noise, so
 *  the lobe, the neck and the newborn are the same material, noise and bloom as the orb.
 *
 *  A birth, in time order (all closed form in t, so any frame can be drawn on its own):
 *   1. pick:   the birth direction and moment come from the orb's own field. The shader's noise is sampled over
 *              the screen-plane rim near the lane's orbit entry angle and over the next ~half second; the birth
 *              goes where (and when) the surface is already extruding most, so it reads as a wave that keeps going.
 *              Lanes that spin up close together take successive pulses (PULSE_GAP apart), never all at once.
 *   2. bulge:  a cosine-cap lobe grows out of that noisy surface (the noise rides on it).
 *   3. neck:   the cap is remapped onto a head + neck surface of revolution: the head moves out, the neck thins.
 *   4. snap:   the head becomes the sub-orb (same place, size, noise field, stretch and colours at that instant);
 *              the main orb's stub snaps back, dents and wobbles, a ripple runs round the surface and a few
 *              motes shed at the neck.
 *   5. clay:   the newborn starts stretched along its velocity, wobbles on a damped spring, and is pulled onto its
 *              ring along a curved, decelerating polar path (its own noise on all along).
 *  A retire is the same played backwards: drawn in along its orbit, it touches at the neck distance, becomes a
 *  head on the surface again, sinks into a bump and smooths out (with the ripple).
 */
var R0 = 0.75;
var FREQ = 1.8;
var SPEED = 0.3;
var CLAY = Object.freeze({
  fast: { grow: 0.45, neck: 0.15, e0: 1.5, v0: 7.5, w: 8.5, z: 5.3, wa: 4.6, za: 3, wob: 17, zw: 5, into: 0.6 },
  small: { grow: 0.53, neck: 0.21, e0: 1.42, v0: 6, w: 7.2, z: 4.5, wa: 3.8, za: 2.6, wob: 15, zw: 4.4, into: 0.7 },
  large: { grow: 0.58, neck: 0.27, e0: 1.3, v0: 4.6, w: 6, z: 3.7, wa: 3.1, za: 2.2, wob: 12, zw: 3.8, into: 0.8 },
  council: { grow: 0.62, neck: 0.3, e0: 1.26, v0: 4.2, w: 5.6, z: 3.5, wa: 2.9, za: 2.1, wob: 11, zw: 3.6, into: 0.85 },
  agent: { grow: 0.64, neck: 0.32, e0: 1.24, v0: 4, w: 5.4, z: 3.4, wa: 2.8, za: 2, wob: 10, zw: 3.4, into: 0.9 }
});
var clayOf = (role) => CLAY[role] ?? CLAY.small;
var PULSE_GAP = 0.42;
var SNAP_GAP = 0.3;
var PULSE_WIN = 0.4;
var SEARCH = 70 * Math.PI / 180;
var CAP = 0.55;
var HEAD_NOISE = 0.45;
var RH_SNAP = 0.78;
var NECK_E = 1.15;
var STUB_TAU = 0.045;
var DENT = 0.065;
var REACH = 0.17;
var LEAD = 0.07;
var DRAW = 2.4;
var RIPPLE = 0.028;
var AFTER = 0.95;
var MERGE_K = 0.72;
var CURL = 0.45;
var MAX_LOBES = 6;
var clamp012 = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
var smooth = (a, b, x) => {
  const k = clamp012((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
var easeIn = (x) => {
  x = clamp012(x);
  return x * x * x;
};
var easeInOut = (x) => {
  x = clamp012(x);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
var wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
var spinAt = (t) => ({ rotY: t * 0.06, rotX: Math.sin(t * 0.03) * 0.05 });
function toObj([x, y, z], rotX, rotY) {
  const cx = Math.cos(rotX), sx = Math.sin(rotX), cy = Math.cos(rotY), sy = Math.sin(rotY);
  const vy = cx * y + sx * z;
  const vz = -sx * y + cx * z;
  return [cy * x - sy * vz, vy, sy * x + cy * vz];
}
function surfaceNoise(d, t, spin = spinAt(t)) {
  const o = toObj(d, spin.rotX, spin.rotY);
  return snoise(o[0] * R0 * FREQ + t * SPEED, o[1] * R0 * FREQ + t * SPEED, o[2] * R0 * FREQ + t * SPEED);
}
var dirOf = (a) => [Math.cos(a), Math.sin(a), 0];
var worldAngle = (theta) => theta - Math.PI / 2;
var memo = /* @__PURE__ */ new Map();
function birthPick(lo, entry) {
  const key2 = `${lo.toFixed(6)}|${entry.toFixed(6)}`;
  const hit = memo.get(key2);
  if (hit) return hit;
  let best = null;
  const NA = 28;
  const NT = 15;
  for (let j = 0; j <= NT; j++) {
    const tb = lo + PULSE_WIN * j / NT;
    const spin = spinAt(tb);
    for (let i = 0; i <= NA; i++) {
      const off = -SEARCH + 2 * SEARCH * i / NA;
      const a = entry + off;
      const n3 = surfaceNoise(dirOf(a), tb, spin);
      const score = n3 - 0.3 * (off / SEARCH) ** 2 - 0.22 * (j / NT);
      if (!best || score > best.score + 1e-12) best = { score, tb, angle: wrap(a), peak: n3 };
    }
  }
  const out = { tb: best.tb, angle: best.angle, peak: best.peak };
  if (memo.size > 512) memo.delete(memo.keys().next().value);
  memo.set(key2, out);
  return out;
}
function birthPlans(lanes2) {
  const order = lanes2.map((l, i) => i).filter((i) => lanes2[i].since != null).sort((a, b) => lanes2[a].since - lanes2[b].since || a - b);
  const out = lanes2.map(() => null);
  let prev = -Infinity;
  let prevSnap = -Infinity;
  for (const i of order) {
    const lo = Math.max(lanes2[i].since, prev + PULSE_GAP, prevSnap + SNAP_GAP - snapAfter(lanes2[i].role));
    out[i] = birthPick(lo, lanes2[i].entry);
    prev = out[i].tb;
    prevSnap = out[i].tb + snapAfter(lanes2[i].role);
  }
  return out;
}
function springTo(tau, w, z, v0 = 0) {
  if (tau <= 0) return 0;
  const wd = Math.sqrt(Math.max(1e-6, w * w - z * z));
  return 1 - Math.exp(-z * tau) * (Math.cos(wd * tau) + (z - v0) / wd * Math.sin(wd * tau));
}
function lobeAt(tau, c, rb, rhS, Dsnap) {
  const G2 = c.grow;
  const N = c.neck;
  if (tau < 0) return null;
  if (tau < G2 + N) {
    const g = clamp012(tau / G2);
    const nn = clamp012((tau - G2) / N);
    const out = 2 * rhS * (0.45 * easeInOut(g) + 0.55 * g);
    const rh = rhS * (0.7 + 0.3 * g);
    const e = 1 + (NECK_E - 1) * easeIn(nn);
    const D = nn > 0 ? rb + rhS + (Dsnap - rb - rhS) * (0.22 * nn + 0.78 * easeIn(nn)) : rb + out - rh;
    const rn = rh * (0.95 - 0.8 * Math.pow(nn, 1.6));
    return { snapped: false, D, rh, rn, e, Ab: out, kN: smooth(0.45, 1, g), cap: CAP * (0.82 + 0.18 * g) };
  }
  return { snapped: true };
}
var snapAfter = (role) => clayOf(role).grow + clayOf(role).neck;
function dsnapOf(rb, rhS, clear) {
  const tipMax = clear - 0.035;
  return Math.max(rb + rhS * 1.5, Math.min(rb + rhS * 2.6, tipMax - rhS * NECK_E));
}
var HIDDEN = Object.freeze({ visible: false, x: 0, y: 0, r: 0, e: 1, axis: [1, 0], hand: 1, motes: [], wakeK: 0, field: null });
function clayPose(q, ctx) {
  const c = clayOf(q.role);
  const t = ctx.t;
  const rhS = q.rFinal * RH_SNAP;
  const S = c.grow + c.neck;
  const bodyAt = (d2, tt, sc, ds) => (R0 + surfaceNoise(d2, tt) * ds) * sc;
  const settled = { visible: true, x: q.ring * Math.cos(q.alpha) + q.tug[0], y: q.ring * Math.sin(q.alpha) + q.tug[1], r: q.rFinal, e: 1, axis: [1, 0], hand: 0, motes: [], wakeK: 1, field: null };
  if (q.retireAge != null && q.retireAge >= 0) {
    const ra = q.retireAge;
    const Tin = c.into;
    const spiral = (x) => Math.PI * easeInOut(clamp012(x / 0.9));
    const lap = q.alpha - spiral(ra);
    const curlIn = (x) => CURL * 0.8 * Math.sign(q.omega || 1) * easeInOut(x);
    const aTouch = lap + q.omega * (Tin - ra) + curlIn(1);
    const d2 = dirOf(aTouch);
    const rb = bodyAt(d2, t, ctx.scale, ctx.disp);
    const Ds2 = dsnapOf(rb, rhS, ctx.clear);
    if (ra < Tin) {
      const x = ra / Tin;
      const rho = q.ring + (Ds2 - q.ring) * Math.pow(x, DRAW);
      const a = lap + curlIn(x);
      const r4 = q.rFinal + (rhS - q.rFinal) * smooth(0.3, 1, x);
      const e2 = 1 + (NECK_E - 1) * smooth(0.4, 1, x) + 0.12 * Math.sin(Math.PI * x);
      const hand2 = smooth(Tin - 0.3, Tin, ra);
      const vr = (Ds2 - q.ring) * DRAW * Math.pow(x, DRAW - 1) / Tin;
      const vx = Math.cos(a) * vr - Math.sin(a) * q.omega * rho;
      const vy = Math.sin(a) * vr + Math.cos(a) * q.omega * rho;
      const vl2 = Math.hypot(vx, vy) || 1;
      const px2 = rho * Math.cos(a), py2 = rho * Math.sin(a);
      let reach = null;
      if (Tin - ra < REACH + LEAD) {
        const rbR = bodyAt(d2, t, ctx.scale, ctx.disp);
        const dReach = dirOf(aTouch + wrap(a - aTouch) * clamp012((Tin - ra) / (REACH + LEAD)));
        const S0 = stubAt(Math.max(0, Tin - ra - LEAD), rbR, Ds2, rhS);
        reach = S0.L ? { ...lobeUniform(dReach, S0.L, ctx, null), m: S0.m } : null;
      }
      return { lobe: reach, sub: { visible: true, x: px2, y: py2, r: r4, e: e2, axis: [vx / vl2, vy / vl2], hand: hand2, motes: [], wakeK: 1 - smooth(0, 0.5, x), field: { c: [px2, py2, 0], rot: { rotX: ctx.rotX, rotY: ctx.rotY }, scale: ctx.scale, rh: r4 } } };
    }
    const after2 = ra - Tin;
    const M = MERGE_K * S;
    if (after2 > M + AFTER) return { lobe: null, sub: HIDDEN };
    const tauB = S * (1 - after2 / M);
    const L2 = tauB > 0 ? lobeAt(Math.min(tauB, S - 1e-6), c, rb, rhS, Ds2) : null;
    const rec = { dentA: -DENT * 0.6 * Math.exp(-5 * after2) * Math.sin(13 * after2), rippleA: RIPPLE * smooth(0, 0.05, after2) * Math.exp(-2.4 * after2), rippleAge: after2 };
    return { lobe: lobeUniform(d2, L2, ctx, rec), sub: { ...HIDDEN, motes: motesAt(d2, rb, Ds2, rhS, after2, q.seed + 7) } };
  }
  if (q.plan == null || q.born == null) return { lobe: null, sub: settled };
  const tau = t - q.plan.tb;
  const d = dirOf(q.plan.angle);
  if (tau < S) {
    if (tau < 0) return { lobe: null, sub: HIDDEN };
    const rb = bodyAt(d, t, ctx.scale, ctx.disp);
    return { lobe: lobeUniform(d, lobeAt(tau, c, rb, rhS, dsnapOf(rb, rhS, ctx.clear)), ctx, null), sub: HIDDEN };
  }
  const ts = q.plan.tb + S;
  const after = t - ts;
  if (after > 4) return { lobe: null, sub: settled };
  const scS = ctx.scaleAt(ts);
  const rbS = bodyAt(d, ts, scS, ctx.dispAt(ts));
  const Ds = dsnapOf(rbS, rhS, ctx.clear);
  const d0 = wrap(q.alpha - q.omega * after - q.plan.angle);
  const path = (u) => {
    const kr = springTo(u, c.w, c.z, c.v0);
    const ka = springTo(u, c.wa, c.za, 0);
    const curl = CURL * Math.sign(q.omega || 1) * clamp012(kr) * Math.exp(-c.za * u);
    const ang = q.plan.angle + (d0 + q.omega * u) * ka + curl;
    const rho = Ds + (q.ring - Ds) * kr;
    return [rho * Math.cos(ang), rho * Math.sin(ang)];
  };
  const arrive = smooth(0.4, 1.4, after);
  const [px, py] = path(after);
  const [qx, qy] = path(after + 1e-3);
  const vl = Math.hypot(qx - px, qy - py);
  const axis = vl > 1e-9 ? [(qx - px) / vl, (qy - py) / vl] : [d[0], d[1]];
  const wobC = Math.cos(c.wob * after);
  const e = 1 + (c.e0 - 1) * Math.exp(-c.zw * after) * (wobC < 0 ? 0.7 * wobC : wobC) + (NECK_E - c.e0) * Math.exp(-after / 0.02);
  const r = rhS + (q.rFinal - rhS) * springTo(after, c.w * 0.9, c.z, 0);
  const hand = 1 - smooth(0, 0.7, after);
  let lobe = null;
  if (after < AFTER) {
    const rb = bodyAt(d, t, ctx.scale, ctx.disp);
    const { L: L2, m } = stubAt(after, rb, Ds, rhS);
    const U = lobeUniform(d, L2, ctx, {
      dentA: -DENT * Math.exp(-c.zw * 0.9 * after) * Math.sin(c.wob * 0.8 * after + 0.6) * smooth(0, 0.03, after),
      rippleA: RIPPLE * Math.exp(-2.4 * after),
      rippleAge: after
    });
    lobe = { ...U, m: L2 ? m : 0 };
  }
  return {
    lobe,
    sub: {
      visible: true,
      x: px + q.tug[0] * arrive,
      y: py + q.tug[1] * arrive,
      r,
      e,
      axis,
      hand,
      wakeK: arrive,
      field: { c: [Ds * d[0], Ds * d[1], 0], rot: spinAt(ts), scale: scS, rh: rhS },
      motes: motesAt(d, rbS, Ds, rhS, after, q.seed)
    }
  };
}
function stubAt(after, rb, Ds, rhS) {
  const rnS = rhS * 0.15;
  const tip = Math.max(rnS * 1.8, rhS * 0.32);
  const junction = Ds - rhS * NECK_E * 0.6;
  const E = Math.exp(-after / STUB_TAU);
  const Dst = rb + (junction - rb) * E - tip * 1.4 * (1 - E);
  const m = clamp012((Dst + tip - rb) / tip);
  const L2 = m > 0 ? { snapped: false, D: Dst, rh: tip, rn: rnS, e: 1, Ab: Math.max(0, Dst + tip - rb), kN: 1, cap: CAP } : null;
  return { L: L2, m };
}
function retireTrack(role, age, ring, clear) {
  const x = clamp012(age / clayOf(role).into);
  const touch = Math.min(1, 0.9 * clear / Math.max(ring, 1e-6));
  return { k: 1 - Math.pow(x, DRAW) * (1 - touch), a: 1 - smooth(0.7, 1, x) };
}
function motesAt(d, rb, Ds, rhS, after, seed) {
  if (after < 0 || after > 1.2) return [];
  const out = [];
  const base = rb + Math.max(0, Ds - rhS * NECK_E - rb) * 0.5;
  let s = Math.floor(Math.abs(seed) * 1e3) + 99991 >>> 0;
  const rnd = () => {
    s = Math.imul(s, 1664525) + 1013904223 >>> 0;
    return s / 4294967296;
  };
  const k = (1 - Math.exp(-4 * after)) / 4;
  for (let j = 0; j < 9; j++) {
    const a = Math.atan2(d[1], d[0]) + (rnd() - 0.5) * 2.4;
    const sp = 0.25 + rnd() * 0.55;
    const side = (rnd() - 0.5) * 0.06;
    out.push({
      x: d[0] * base - d[1] * side + Math.cos(a) * sp * k,
      y: d[1] * base + d[0] * side + Math.sin(a) * sp * k,
      a: 0.85 * Math.exp(-3.2 * after) * smooth(0, 0.04, after),
      size: 0.6 + rnd() * 0.5
    });
  }
  return out;
}
function lobeUniform(dWorld, L2, ctx, rec) {
  const d = toObj(dWorld, ctx.rotX, ctx.rotY);
  const k = 1 / ctx.scale;
  const live = L2 && !L2.snapped;
  return {
    d,
    m: L2 ? 1 : 0,
    D: live ? L2.D * k : 0,
    rh: live ? L2.rh * k : 0,
    rn: live ? L2.rn * k : 0,
    e: live ? L2.e : 1,
    cap: L2 ? L2.cap : CAP,
    kN: live ? L2.kN : 0,
    Ab: L2 ? L2.Ab * k : 0,
    headDisp: ctx.disp * HEAD_NOISE,
    dentA: rec ? rec.dentA * k : 0,
    dentCap: 0.5,
    rippleA: rec ? rec.rippleA * k : 0,
    rippleAge: rec ? rec.rippleAge : 0
  };
}

// src/adapters/jarvis-orb/vector.js
/*! Jarvis orb vector drawing: the same orb as the WebGL scene, posed from the same frame object, drawn as SVG. It is
 *  what renders where there is no WebGL (node, tests, a locked-down browser), and it is pure: (frame, look) ->
 *  markup. The silhouette is the shader's own: the same simplex noise (./noise.js) displaces the rim of the
 *  rotated sphere. The fill approximates the fragment shader (gradient + iridescent bands + fresnel rim) with SVG
 *  gradients; it is not pixel-equal. Based on TheStack-ai/jarvis-orb (MIT, Copyright (c) 2026 thestack-ai, see ./LICENSE). */
var HALF_VIEW = 1.8;
var ORB_R = 0.75;
var RIM_STEPS = 96;
var lin = (v) => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
var enc = (v) => v <= 31308e-7 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
var aces = (v) => {
  const x = v * 0.7 / 0.6;
  return Math.max(0, Math.min(1, x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14)));
};
var raw = true;
var toLin = (rgb2) => raw ? rgb2 : rgb2.map(lin);
var out3 = (rgb2) => raw ? rgb2 : rgb2.map((v) => enc(aces(v)));
var byte = (v) => Math.round(Math.max(0, Math.min(1, v)) * 255);
var css = (rgb2) => "#" + rgb2.map((v) => byte(v).toString(16).padStart(2, "0")).join("");
function rot(v, ax, ay) {
  let [x, y, z] = v;
  const x1 = x * Math.cos(ay) + z * Math.sin(ay);
  const z1 = -x * Math.sin(ay) + z * Math.cos(ay);
  x = x1;
  z = z1;
  const y2 = y * Math.cos(ax) - z * Math.sin(ax);
  const z2 = y * Math.sin(ax) + z * Math.cos(ax);
  return [x, y2, z2];
}
function unrot(v, ax, ay) {
  let [x, y, z] = v;
  const y1 = y * Math.cos(-ax) - z * Math.sin(-ax);
  const z1 = y * Math.sin(-ax) + z * Math.cos(-ax);
  y = y1;
  z = z1;
  return [x * Math.cos(-ay) + z * Math.sin(-ay), y, -x * Math.sin(-ay) + z * Math.cos(-ay)];
}
function rimPath(r, disp, scale, t, ax, ay, map, ox = 0, oy = 0) {
  let d = "";
  for (let i = 0; i <= RIM_STEPS; i++) {
    const a = i / RIM_STEPS * Math.PI * 2;
    const dir = [Math.cos(a), Math.sin(a), 0];
    const o = unrot(dir, ax, ay).map((v) => v * r);
    const k = snoise(o[0] * ORIGINAL.noise.freq + t * ORIGINAL.noise.speed, o[1] * ORIGINAL.noise.freq + t * ORIGINAL.noise.speed, o[2] * ORIGINAL.noise.freq + t * ORIGINAL.noise.speed);
    const rr = (r + k * disp) * scale;
    const [x, y] = map(ox + dir[0] * rr, oy + dir[1] * rr);
    d += `${i ? "L" : "M"}${n(x)} ${n(y)}`;
  }
  return d + "Z";
}
function shade(p, f, col, look) {
  const len = Math.hypot(p[0], p[1], p[2]) || 1;
  const nrm = p.map((v) => v / len);
  const vd = [-p[0], -p[1], 3 - p[2]];
  const vl = Math.hypot(vd[0], vd[1], vd[2]);
  const fresnel = Math.pow(1 - Math.max((vd[0] * nrm[0] + vd[1] * nrm[1] + vd[2] * nrm[2]) / vl, 0), 2);
  const gradient = (p[1] + 1) * 0.5;
  const c1 = toLin(col.color1);
  const c2 = toLin(col.color2);
  const al = toLin(col.alert);
  let base = c1.map((v, i) => v + (c2[i] - v) * gradient);
  base = base.map((v, i) => v + (al[i] - v) * f.alertMix);
  const phase2 = (p[1] * 4 + p[0] * look.iriX) * look.iriFreq + f.t * ORIGINAL.iri.speed;
  const ib = fresnel * look.iriFresnel + look.iriBase;
  const g = toLin(col.glow).map((v) => v * fresnel * glowOf(f, look));
  const calm = 1 - f.alertMix * look.alertCalm;
  return out3([base[0] + (g[0] + Math.sin(phase2) * ib) * calm, base[1] + (g[1] + Math.sin(phase2 + 2.094) * ib) * calm, base[2] + (g[2] + Math.sin(phase2 + 4.189) * ib) * calm]);
}
function vectorMarks2(f, look, o) {
  const { cx, cy, L: L2, id } = o;
  raw = look.pipeline === "raw";
  const k = L2 / 2 / (o.half ?? HALF_VIEW);
  const map = (x, y) => [cx + x * k, cy - y * k];
  const col = colorsOf(f, look);
  const glow = toLin(col.glow);
  const out = [];
  const drawn = drawnOf(f, look);
  const disp = drawn.displacement;
  const size = drawn.scale / f.scale;
  const bloomA = Math.min(0.9, f.bloom * look.bloom * 1.6);
  const dirObj = [3 / 5, 4 / 5, 0];
  const dv = rot(dirObj, f.rotX, f.rotY);
  const len = Math.hypot(dv[0], dv[1]) || 1;
  const ux = dv[0] / len;
  const uy = dv[1] / len;
  const R2 = ORB_R * f.scale * size;
  const stops = [];
  for (let i = 0; i <= 12; i++) {
    const s = -1 + i / 12 * 2;
    const view = [ux * s * R2 / f.scale, uy * s * R2 / f.scale, Math.sqrt(Math.max(0, 1 - s * s)) * ORB_R];
    const p = unrot(view, f.rotX, f.rotY);
    stops.push(`<stop offset="${n2(i / 12)}" stop-color="${css(shade(p, f, col, look))}"/>`);
  }
  const [x1, y1] = map(-ux * R2, -uy * R2);
  const [x2, y2] = map(ux * R2, uy * R2);
  out.push(`<defs><linearGradient id="${id}b" gradientUnits="userSpaceOnUse" x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}">${stops.join("")}</linearGradient><radialGradient id="${id}r" gradientUnits="userSpaceOnUse" cx="${n(cx)}" cy="${n(cy)}" r="${n(R2 * k * 1.12)}"><stop offset="0.55" stop-color="${css(glow)}" stop-opacity="0"/><stop offset="1" stop-color="${css(glow)}" stop-opacity="${n2(Math.min(1, glowOf(f, look) * 0.9))}"/></radialGradient><radialGradient id="${id}h" gradientUnits="userSpaceOnUse" cx="${n(cx)}" cy="${n(cy)}" r="${n(R2 * k * 1.7)}"><stop offset="0.45" stop-color="${css(glow)}" stop-opacity="${n2(bloomA * 0.5)}"/><stop offset="1" stop-color="${css(glow)}" stop-opacity="0"/></radialGradient></defs>`);
  out.push(`<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(R2 * k * 1.7)}" fill="url(#${id}h)"/>`);
  const mote = css(glow);
  for (let i = 0; i < AMBIENT.length; i++) {
    const [x, y, z] = ambientAt(i, f.t);
    const [sx, sy] = map(x * (CAM / (CAM - z)), y * (CAM / (CAM - z)));
    out.push(`<circle cx="${n(sx)}" cy="${n(sy)}" r="${n2(Math.max(0.35, look.dust * k * 0.9))}" fill="${mote}" fill-opacity="${n2(look.dustOpacity)}"/>`);
  }
  const rim = rimPath(ORB_R, disp, drawn.scale, f.t, f.rotX, f.rotY, map);
  out.push(`<path d="${rim}" fill="url(#${id}b)" fill-opacity="${n2(look.alpha)}"/>`, `<path d="${rim}" fill="url(#${id}r)"/>`);
  for (const s of f.subs) {
    const p = rimPath(0.2, 0.06, s.s, f.t, f.rotX, f.rotY, map, s.x, s.y);
    out.push(`<path d="${p}" fill="url(#${id}b)" fill-opacity="${n2(look.alpha)}"/>`);
  }
  ;
  (o.subs ?? []).forEach((s, i) => {
    for (const q of s.wake) {
      if (q.a < 0.01) continue;
      const [wx, wy] = map(q.x, q.y);
      out.push(`<circle cx="${n(wx)}" cy="${n(wy)}" r="${n2(Math.max(0.4, look.dust * k * 0.9 * (0.6 + q.size)))}" fill="${css(toLin(s.glowColor))}" fill-opacity="${n2(Math.min(1, q.a))}"/>`);
    }
    if (s.s <= 1e-4 || s.alpha <= 3e-3) return;
    const [sx, sy] = map(s.x, s.y);
    const sr = 0.2 * s.s * k;
    const sf = { ...f, t: f.t + s.phase, alertMix: s.alertMix, glow: s.glow };
    const sc = { color1: s.color1, color2: s.color2, glow: s.glowColor, alert: s.alert };
    const mid = shade([0, 0, 0.2], sf, sc, look);
    const top = shade([0, 0.2, 0], sf, sc, look);
    out.push(
      `<defs><radialGradient id="${id}s${i}" gradientUnits="userSpaceOnUse" cx="${n(sx)}" cy="${n(sy - sr * 0.2)}" r="${n(sr * 1.15)}"><stop offset="0.3" stop-color="${css(mid)}"/><stop offset="1" stop-color="${css(top)}"/></radialGradient></defs>`,
      `<path d="${rimPath(0.2, s.displacement, s.s, f.t + s.phase, 0, 0, map, s.x, s.y)}" fill="url(#${id}s${i})" fill-opacity="${n2(look.alpha * s.alpha)}"/>`
    );
  });
  const pc = css(toLin([128 / 255, 224 / 255, 1]));
  for (const [x, y, z, a] of burstAt(f.burst)) {
    if (a < 0.02) continue;
    const [sx, sy] = map(x * (CAM / (CAM - z)), y * (CAM / (CAM - z)));
    out.push(`<circle cx="${n(sx)}" cy="${n(sy)}" r="${n2(Math.max(0.5, look.burst * k * 0.6))}" fill="${pc}" fill-opacity="${n2(a)}"/>`);
  }
  return out.join("");
}
var CAM = 3;

// src/adapters/jarvis-orb/adapter.js
var SPREAD = HALF_VIEW / ORB_R;
var unitsPerWorld = (size) => size / 2 / ORB_R;
function subOrbsOf(planets, size, look, ctx = null) {
  const k = unitsPerWorld(size);
  const plans = ctx && !ctx.reduce ? birthPlans(planets.map((p) => ({ since: p.since ?? null, entry: worldAngle(p.entry ?? p.theta ?? 0), role: p.role }))) : planets.map(() => null);
  const lobes = [];
  const subs = planets.map((p, i) => {
    const wake = (p.wake ?? []).map((q) => ({ x: q.x / k, y: -q.y / k, split: q.split }));
    if (!ctx || ctx.reduce || p.ring == null) {
      const fade = ctx?.reduce ? (p.born == null ? 1 : Math.min(1, Math.max(0, p.born / 0.4))) * (p.retireAge == null ? 1 : Math.max(0, 1 - p.retireAge / 0.4)) : null;
      const base2 = subOrbOf({ ...p, x: p.x / k, y: -p.y / k, wake, ...fade != null ? { born: null, retiring: false, a: fade } : {} }, look);
      return fade != null ? { ...base2, wake: [] } : base2;
    }
    const base = subOrbOf({ ...p, x: 0, y: 0, born: null, retiring: false, a: 1, wake }, look);
    const rFinal = SUB.r * base.s;
    const c = clayPose({
      born: p.born,
      retireAge: p.retireAge,
      role: p.role,
      ring: (p.ring ?? 0) / k,
      alpha: worldAngle(p.theta ?? 0),
      omega: p.omega ?? 0,
      tug: [(p.tug?.[0] ?? 0) / k, -(p.tug?.[1] ?? 0) / k],
      rFinal,
      plan: plans[i],
      seed: (p.since ?? 0) + i * 0.013
    }, ctx);
    if (c.lobe) lobes.push({ ...c.lobe, tint: base.glowColor });
    const sub = c.sub;
    return {
      ...base,
      x: sub.visible ? sub.x : 0,
      y: sub.visible ? sub.y : 0,
      s: sub.visible ? sub.r / SUB.r : 0,
      alpha: sub.visible ? base.alpha : 0,
      stretch: sub.e,
      axis: sub.axis,
      hand: sub.hand,
      field: sub.field,
      motes: sub.motes,
      wake: base.wake.map((q) => ({ ...q, a: q.a * sub.wakeK }))
    };
  });
  subs.lobes = lobes.slice(-MAX_LOBES);
  return subs;
}
function createJarvisAdapter({ name = "jarvis-orb", frame = null } = {}) {
  const memo3 = /* @__PURE__ */ new Map();
  return {
    name,
    ethos: "A noise-displaced, morphing iridescent blob (cyan / blue / violet bands, soft fresnel glow, bloom) with faint dust, that shows what the brain is doing: particles absorb when something is saved, a red pulse on a contradiction, a cyan flash when state changes, a violet shift while searching, shrink-and-expand when context compresses, sub-orbs when a team is dispatched. The layer maps lanes-kit events onto those reactions and adds a voice breath; it never restyles the orb. Its lanes are its own sub-orbs.",
    modeOf: (state) => `jarvis-${moodOf(state)}`,
    pad: (size) => size * (SPREAD - 1) * 0.5,
    /** Inside a LaneOrbit the lanes are drawn by marks() as the original's sub-orbs (see orbit.js). */
    drawsPlanets: true,
    /** The dotted track of a retiring lane follows its sub-orb in (orbit.js asks; see clay.js retireTrack). */
    retireTrack,
    clearCache: () => memo3.clear(),
    /**
     * @param {string} state call state
     * @param {number} t seconds
     * @param {{cx:number, cy:number, size:number, theme:object, reduce?:boolean, prev?:string, since?:number, fx?:object[], lanes?:object[], level?:number, planets?:object[], extent?:number}} o
     *   `planets` (from orbit.js) = the lanes to draw as sub-orbs, `extent` = the square they need (user units)
     */
    marks(state, t, o) {
      const orbit = Array.isArray(o.planets);
      const base = lookOf(o.theme);
      const look = orbit ? { ...base, size: base.size * orbitOrbSize(base, (o.clear ?? Infinity) / unitsPerWorld(o.size)) } : base;
      const f = frameOf2(state, t, { prev: o.prev, since: o.since, fx: o.fx, lanes: o.lanes, reduce: o.reduce, level: o.level, planets: orbit });
      const L2 = orbit ? Math.max(o.extent ?? 0, o.size * SPREAD) : o.size * SPREAD;
      const half = L2 / 2 / unitsPerWorld(o.size);
      let subs = [];
      if (orbit) {
        const ev = { prev: o.prev, since: o.since, fx: o.fx, lanes: o.lanes, level: o.level, planets: true };
        const dm = /* @__PURE__ */ new Map();
        const drawnAt = (tt) => {
          if (!dm.has(tt)) dm.set(tt, drawnOf(frameOf2(state, tt, ev), look));
          return dm.get(tt);
        };
        const dr = drawnOf(f, look);
        const ctx = {
          t: f.t,
          scale: dr.scale,
          disp: dr.displacement,
          rotX: f.rotX,
          rotY: f.rotY,
          reduce: Boolean(o.reduce),
          clear: (o.clear ?? Infinity) / unitsPerWorld(o.size),
          scaleAt: (tt) => drawnAt(tt).scale,
          dispAt: (tt) => drawnAt(tt).displacement
        };
        subs = subOrbsOf(o.planets, o.size, look, ctx);
      }
      const lobes = subs.lobes ?? [];
      const key2 = JSON.stringify([f, subs, lobes, L2, o.cx, o.cy, o.theme?.name, o.theme?.jarvis?.look]);
      let body2 = memo3.get(key2);
      if (body2 === void 0) {
        const url = frame ? frame(f, look, L2, half, subs, lobes) : null;
        body2 = url ? `<image href="${url}" x="${n(o.cx - L2 / 2)}" y="${n(o.cy - L2 / 2)}" width="${n(L2)}" height="${n(L2)}" preserveAspectRatio="none"/>` : vectorMarks2(f, look, { cx: o.cx, cy: o.cy, L: L2, half, subs, id: `jv${Math.round(o.cx)}x${Math.round(o.cy)}` });
        if (memo3.size > 6) memo3.delete(memo3.keys().next().value);
        memo3.set(key2, body2);
      }
      return `<g data-orb="${state}" data-orb-mode="${this.modeOf(state)}" data-orb-mood="${f.mood}" data-orb-reaction="${f.reaction ?? "none"}"${orbit ? ` data-planets="sub-orbs" data-sub-orbs="${subs.filter((s) => s.s > 1e-4).length}" data-lobes="${lobes.length}"` : ""}>${body2}</g>`;
    }
  };
}
var jarvisVectorAdapter = createJarvisAdapter({ name: "jarvis-orb" });

// src/themes.js
var MOTION = { split: 1.2, decay: 6.5, freq: 9, trail: 6, trailDt: 0.06, pulse: 6, ease: 0.44 };
var talk = {
  name: "talk",
  label: "Talk",
  blurb: "The hermes-talk panel: dark glass, hairline borders, blue accent.",
  bg: "#101010",
  panel: "#141414",
  fg: "#f5f5f5",
  muted: "#8b8b8b",
  faint: "#2a2a2a",
  border: "#2a2a2a",
  accent: "#3b82f6",
  ok: "#22c55e",
  warn: "#f59e0b",
  bad: "#ef4444",
  info: "#38bdf8",
  lock: "#c084fc",
  orbNear: "#f5f5f5",
  orbFar: "#1c1c1c",
  orbStyle: "lines",
  glow: null,
  roles: { fast: "#f2b24c", small: "#3fc8b4", large: "#a98bf5", council: "#5aa7ff", agent: "#f472b6" },
  providers: { local: "#3fc8b4", anthropic: "#e8a27a", openai: "#9ae6b4", google: "#7aa8ff", groq: "#f2b24c", opencode: "#c4b5fd", multi: "#5aa7ff" },
  planet: "sphere",
  trackDash: "2 5",
  trailStyle: "dots",
  track: 0.55,
  motion: { ...MOTION }
};
var canvas = {
  ...talk,
  name: "canvas",
  label: "Canvas",
  blurb: "The lanes film: navy and ice, rounded cards, and the film's own ice-orb sphere as the voice.",
  // The canvas film's voice was the ice sphere, so this theme pairs with the ice-orb adapter by default.
  orb: "ice-orb",
  bg: "#0a2a3a",
  panel: "#0c2c3c",
  fg: "#f2f7ff",
  muted: "#8fa6ba",
  faint: "#1d4357",
  border: "#24495d",
  accent: "#9fc6ff",
  ok: "#7ccfd8",
  warn: "#e08a5e",
  bad: "#e0675a",
  info: "#cdd9ee",
  lock: "#c6b3ff",
  orbNear: "#ffffff",
  orbFar: "#123649",
  glow: { outer: "#9fc6ff", inner: "#f2f7ff", a: 0.38 },
  roles: { fast: "#7ccfd8", small: "#a9c4f0", large: "#e7c08f", council: "#e0875a", agent: "#c6b3ff" },
  providers: { local: "#7ccfd8", anthropic: "#e7c08f", openai: "#a8e6cf", google: "#a9c4f0", groq: "#f0d58c", opencode: "#c6b3ff", multi: "#e0875a" },
  track: 0.38,
  motion: { ...MOTION, split: 1.3, trail: 7 }
};
var dash = {
  ...talk,
  name: "dash",
  label: "Dash",
  blurb: "Warm night black, champagne gold light and a cool cyan partner; slow and weighty.",
  bg: "#0c0c0a",
  panel: "#13120f",
  fg: "#ece8df",
  muted: "#a49d8f",
  faint: "#2b2820",
  border: "#2f2b22",
  accent: "#e6cd96",
  ok: "#9fdcc0",
  warn: "#f0c27a",
  bad: "#ef8a76",
  info: "#8fdcec",
  lock: "#c9b8ff",
  orbNear: "#fbf1d6",
  orbFar: "#26221a",
  glow: { outer: "#e6cd96", inner: "#fff4d8", a: 0.26 },
  roles: { fast: "#f0dcae", small: "#8fdcec", large: "#e6cd96", council: "#c9d6ff", agent: "#f3b8a0" },
  providers: { local: "#8fdcec", anthropic: "#f0dcae", openai: "#bfe8d4", google: "#a9c8ff", groq: "#f6e3b4", opencode: "#d6c8ff", multi: "#e6cd96" },
  planet: "gem",
  trackDash: "1 4",
  track: 0.42,
  motion: { split: 1.5, decay: 5.2, freq: 7, trail: 9, trailDt: 0.07, pulse: 4, ease: 0.45 }
};
var glass = {
  ...talk,
  name: "glass",
  label: "Glass",
  blurb: "Frosted panel over a blurred wallpaper, bright rim, soft shadow; springy.",
  bg: "#1b2440",
  panel: "#2a3557",
  fg: "#ffffff",
  muted: "#d3dbef",
  faint: "#5c6a92",
  border: "#7d8bb3",
  accent: "#ffffff",
  ok: "#8ef0c6",
  warn: "#ffd38a",
  bad: "#ff9a9a",
  info: "#a8dcff",
  lock: "#e0c8ff",
  orbNear: "#ffffff",
  orbFar: "#56638c",
  glow: { outer: "#ffffff", inner: "#dfe8ff", a: 0.3 },
  roles: { fast: "#ffd98a", small: "#8ef0d6", large: "#d4b8ff", council: "#9fd0ff", agent: "#ffb3d1" },
  providers: { local: "#8ef0d6", anthropic: "#ffcfa8", openai: "#b8f5c8", google: "#a8c8ff", groq: "#ffe08a", opencode: "#e0c8ff", multi: "#9fd0ff" },
  planet: "glass",
  // A smoked lens behind the orb so its white ink holds contrast over a bright wallpaper.
  orbBackdrop: { color: "#141a3a", a: 0.5 },
  trackDash: "0.1 5.5",
  track: 0.6,
  motion: { split: 1.25, decay: 4.2, freq: 11, trail: 6, trailDt: 0.055, pulse: 5, ease: 0.44 }
};
var terminal = {
  ...talk,
  name: "terminal",
  label: "Terminal",
  blurb: "Talk in a TUI: monospace, box-drawing rail, braille orb, glyph planets; crisp, no overshoot.",
  bg: "#0a0d0b",
  panel: "#0d110e",
  fg: "#d7e3d4",
  muted: "#8a9d8d",
  faint: "#1f2a22",
  border: "#33453a",
  accent: "#87d787",
  ok: "#87d787",
  warn: "#ffd75f",
  bad: "#ff5f5f",
  info: "#5fd7ff",
  lock: "#d787ff",
  orbNear: "#d7ffd7",
  orbFar: "#2a4a33",
  orbStyle: "braille",
  roles: { fast: "#ffd75f", small: "#5fd7af", large: "#af87ff", council: "#5fafff", agent: "#ff87af" },
  providers: { local: "#5fd7af", anthropic: "#ffaf87", openai: "#87d787", google: "#5fafff", groq: "#ffd75f", opencode: "#af87ff", multi: "#5fafff" },
  planet: "glyph",
  trackDash: "1 5",
  trailStyle: "pixels",
  track: 0.5,
  motion: { split: 0.9, decay: 9, freq: 1e-4, trail: 5, trailDt: 0.05, pulse: 8, ease: 0.42 }
};
var paper = {
  ...talk,
  name: "paper",
  label: "Paper",
  blurb: "Light and editorial: ink on warm paper, serif titles, hairlines, muted inks; gentle.",
  bg: "#f3eee4",
  panel: "#fbf8f1",
  fg: "#1f1c17",
  muted: "#655e52",
  faint: "#e2dacb",
  border: "#d6ccba",
  accent: "#a8452c",
  ok: "#3f7a52",
  warn: "#9a5f14",
  bad: "#a8392e",
  info: "#2f6283",
  lock: "#6a4a8c",
  orbNear: "#1f1c17",
  orbFar: "#ddd3c1",
  roles: { fast: "#b06f24", small: "#477a68", large: "#4f5a92", council: "#94475a", agent: "#8a5a9c" },
  providers: { local: "#477a68", anthropic: "#a8452c", openai: "#3f7a52", google: "#2f6283", groq: "#b06f24", opencode: "#6a4a8c", multi: "#94475a" },
  planet: "ink",
  trackDash: "",
  trailStyle: "arc",
  track: 0.45,
  motion: { split: 1.4, decay: 7.5, freq: 3, trail: 8, trailDt: 0.07, pulse: 3.5, ease: 0.45 }
};
var synth = {
  ...talk,
  name: "synth",
  label: "Synth",
  blurb: "Neon night: magenta and cyan, glow strokes, light-streak trails; bouncy and quick.",
  bg: "#0d0221",
  panel: "#150530",
  fg: "#fdf6ff",
  muted: "#c2aee3",
  faint: "#2c1252",
  border: "#47237a",
  accent: "#ff3cac",
  ok: "#4dffc3",
  warn: "#ffc857",
  bad: "#ff4d6d",
  info: "#2de2e6",
  lock: "#c49bff",
  orbNear: "#ffffff",
  orbFar: "#5b1a8a",
  glow: { outer: "#ff3cac", inner: "#2de2e6", a: 0.34 },
  roles: { fast: "#ffe066", small: "#2de2e6", large: "#ff3cac", council: "#9d7bff", agent: "#ff9e4d" },
  providers: { local: "#2de2e6", anthropic: "#ff9e4d", openai: "#4dffc3", google: "#6c9bff", groq: "#ffe066", opencode: "#c49bff", multi: "#9d7bff" },
  planet: "neon",
  trackDash: "3 4",
  trailStyle: "streak",
  track: 0.55,
  motion: { split: 1, decay: 4.5, freq: 13, trail: 10, trailDt: 0.045, pulse: 9, ease: 0.42 }
};
var jarvis = {
  ...talk,
  name: "jarvis",
  label: "Jarvis",
  blurb: "Black, with the Jarvis orb's cyan, violet and mint: soft pastel rules, unhurried motion, and the morphing iridescent orb as the voice.",
  orb: "jarvis-orb",
  // native: the Jarvis design language (mote field, wakes, momentum, glass cards); alert is the orb's own contradiction rose
  jarvis: { look: "demo", native: true, loops: true, alert: "#cc4466", alertText: "#ff8aa6" },
  bg: "#000000",
  panel: "#07080c",
  fg: "#eef6fb",
  muted: "#8a97ab",
  faint: "#151a24",
  border: "#1f2633",
  accent: "#4fd4ee",
  ok: "#7fe8c8",
  warn: "#ffb47a",
  bad: "#ff6a5c",
  info: "#5aa8ff",
  lock: "#a48bff",
  orbNear: "#e6f8ff",
  orbFar: "#141a2c",
  glow: { outer: "#4fd4ee", inner: "#a48bff", a: 0.22 },
  roles: { fast: "#7fe8c8", small: "#4fd4ee", large: "#a48bff", council: "#5aa8ff", agent: "#ffb47a" },
  providers: { local: "#7fe8c8", anthropic: "#ffb47a", openai: "#9ef0c6", google: "#6fb2ff", groq: "#ffd68a", opencode: "#c2b0ff", multi: "#4fd4ee" },
  planet: "sphere",
  trackDash: "1 6",
  trailStyle: "dots",
  track: 0.42,
  // mass: lanes carry momentum, ease in like viscous clay and sag under gravity after sagAfter idle seconds
  motion: { split: 1.3, decay: 7, freq: 5, trail: 8, trailDt: 0.055, pulse: 4, ease: 0.45, mass: true, sagAfter: 6 }
};
var THEMES = { talk, canvas, dash, glass, terminal, paper, synth, jarvis };
var THEME_NAMES = Object.freeze(Object.keys(THEMES));
function theme(t) {
  if (!t) return talk;
  if (typeof t === "string") return THEMES[t] ?? talk;
  if (t.name && THEMES[t.name] === t) return t;
  return { ...talk, ...t, roles: { ...talk.roles, ...t.roles ?? {} }, providers: { ...talk.providers, ...t.providers ?? {} }, motion: { ...MOTION, ...t.motion ?? {} } };
}
var roleTint = (th, role) => th.roles[role] ?? th.muted;
var laneHue = (th, lane) => lane?.hue ?? (lane?.provider && th.providers?.[lane.provider]) ?? roleTint(th, lane?.role);
function stateTone(th, state) {
  switch (state) {
    case "thinking":
      return th.accent;
    case "answered":
      return th.info;
    case "verified":
      return th.ok;
    case "corrected":
      return th.warn;
    case "retrying":
      return th.warn;
    case "blocked":
      return th.lock;
    case "timeout":
    case "failed":
    case "dead":
      return th.bad;
    default:
      return th.muted;
  }
}

// src/orb.js
var ORB_STATES = Object.freeze(Object.keys(ORB_MODE));
var orbAdapters = { "thinking-orbs": thinkingOrbsAdapter, "ice-orb": iceOrbAdapter, "jarvis-orb": jarvisVectorAdapter };
function registerOrbAdapter(name, adapter) {
  if (!adapter || typeof adapter.marks !== "function") throw new Error("an orb adapter needs marks(state, t, o)");
  orbAdapters[name] = { name, modeOf: (s) => s, pad: () => 2, ...adapter };
  return orbAdapters[name];
}
var orbAdapter = (name, th) => orbAdapters[name ?? th?.orb ?? "thinking-orbs"] ?? thinkingOrbsAdapter;
function voiceOrbMarks(state, t, o = {}) {
  const th = theme(o.theme);
  const size = o.size ?? 64;
  const a = orbAdapter(o.orb, th);
  return a.marks(state, t, { ...o, theme: th, size, cx: o.cx ?? size / 2, cy: o.cy ?? size / 2 });
}
function renderVoiceOrb(state, t, o = {}) {
  const th = theme(o.theme);
  const size = o.size ?? 64;
  const pad = orbAdapter(o.orb, th).pad(size, th);
  const w = size + pad * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="lk-orb" width="${n(w)}" height="${n(w)}" viewBox="0 0 ${n(w)} ${n(w)}" role="img" aria-label="voice: ${state}">` + voiceOrbMarks(state, t, { ...o, cx: w / 2, cy: w / 2, size }) + "</svg>";
}

// src/model.js
var ROLES = Object.freeze(["fast", "small", "large", "council", "agent"]);
var LANE_STATES = Object.freeze(["idle", "thinking", "answered", "verified", "corrected", "superseded", "failed", "timeout", "retrying", "blocked", "retired"]);
var CATALOG = Object.freeze({
  "qwen3-0.6b-q8": { label: "Qwen3 0.6B Q8", provider: "local", billing: "free", effort: "min" },
  "qwen3-1.7b": { label: "Qwen3 1.7B", provider: "local", billing: "free", effort: "min" },
  "qwen3.5-4b": { label: "Qwen3.5 4B", provider: "local", billing: "free", effort: "standard" },
  "qwen3.5-27b": { label: "Qwen3.5 27B", provider: "local", billing: "free", effort: "high" },
  "llama-3.1-8b-instant": { label: "Llama 3.1 8B", provider: "groq", billing: "free", effort: "min" },
  "claude-haiku-4-5": { label: "Claude Haiku 4.5", provider: "anthropic", billing: "subscription", effort: "min" },
  "claude-sonnet-5": { label: "Claude Sonnet 5", provider: "anthropic", billing: "subscription", effort: "high" },
  "claude-opus-5-5": { label: "Claude Opus 5.5", provider: "anthropic", billing: "subscription", effort: "high" },
  "gpt-5.2": { label: "GPT-5.2", provider: "openai", billing: "subscription", effort: "high" },
  "gpt-5-mini": { label: "GPT-5 mini", provider: "openai", billing: "subscription", effort: "standard" },
  "gemini-3-pro": { label: "Gemini 3 Pro", provider: "google", billing: "subscription", effort: "high" },
  "gemini-3-flash": { label: "Gemini 3 Flash", provider: "google", billing: "free", effort: "min" },
  "deepseek-v4.1-flash-free": { label: "DeepSeek V4.1 Flash", provider: "opencode", billing: "free", effort: "standard" },
  "socratic-council": { label: "Socratic council", provider: "multi", billing: "subscription", effort: "max" },
  "coding-agent": { label: "Coding agent", provider: "anthropic", billing: "subscription", effort: "max" }
});
var EFFORT_PIPS = Object.freeze({ min: 1, standard: 2, high: 3, max: 4 });
function inferRole(name, role) {
  if (role && ROLES.includes(role)) return role;
  const m = /fast|small|large|council|agent/i.exec(String(name ?? ""));
  return m ? m[0].toLowerCase() : "small";
}
var laneStateOf = (s) => s === "dead" ? "failed" : LANE_STATES.includes(s) ? s : "idle";
var PINNED = /* @__PURE__ */ new Set(["thinking", "failed", "timeout", "retrying", "blocked", "retired"]);
var isLaneStatus = (x) => Boolean(x) && Array.isArray(x.lanes) && ("session_id" in x || "open" in x || "revision" in x);
function describe(cfg) {
  const known = CATALOG[cfg.model] ?? {};
  return {
    label: cfg.label ?? known.label ?? cfg.model ?? cfg.id,
    provider: cfg.provider ?? known.provider ?? null,
    billing: cfg.billing ?? known.billing ?? null,
    effort: cfg.effort ?? known.effort ?? null
  };
}
function normalize(input, config = []) {
  const src = input ?? {};
  if (isLaneStatus(src)) return fromLaneStatus(src);
  const entries = Array.isArray(src.entries) ? src.entries : [];
  const states = src.lanes && typeof src.lanes === "object" && !Array.isArray(src.lanes) ? src.lanes : {};
  const models = src.models && typeof src.models === "object" ? src.models : {};
  const blocked = Array.isArray(src.blocked) ? src.blocked : [];
  const cfgs = Array.isArray(config) ? config : [];
  const ids = [...cfgs.map((c) => String(c.id ?? c.author)), ...Object.keys(states), ...entries.map((e) => String(e.author))];
  const seen = /* @__PURE__ */ new Set();
  const lanes2 = [];
  for (const id of ids) {
    if (!id || id === "undefined" || seen.has(id)) continue;
    seen.add(id);
    const base = cfgs.find((c) => String(c.id ?? c.author) === id) ?? { id };
    const cfg = models[id] && models[id] !== base.model ? { id, role: base.role, model: models[id], since: base.since } : base;
    const own = entries.filter((e) => String(e.author) === id);
    const checked = entries.filter((e) => e.verified_by != null && String(e.verified_by) === id);
    const last = own[own.length - 1];
    const lastCheck = checked[checked.length - 1];
    const raw2 = states[id];
    let state = raw2 ? laneStateOf(raw2) : "idle";
    let text = null;
    let entryId = null;
    let kind = null;
    let progress = null;
    let to = null;
    const latest = lastCheck && (!last || (lastCheck.updated ?? 0) > (last.updated ?? 0)) ? lastCheck : last;
    if (latest) {
      text = latest.text;
      entryId = latest.id;
      kind = latest === last ? latest.kind ?? "answer" : "answer";
      if (kind === "meta") to = latest.to ?? null;
      if (!PINNED.has(state)) {
        state = latest === lastCheck && latest !== last ? "verified" : latest.status === "verified" ? "verified" : latest.status === "corrected" ? "corrected" : "answered";
      }
    }
    const prog2 = own.filter((e) => e.kind === "progress").pop();
    if (prog2) progress = Number(prog2.progress ?? 0);
    const block = blocked.filter((b) => String(b.author) === id).pop();
    lanes2.push({
      id,
      role: inferRole(id, cfg.role),
      model: cfg.model ?? null,
      ...describe(cfg),
      state,
      text,
      entryId,
      kind,
      to,
      progress,
      note: block ? block.reason ?? "blocked by the privacy filter" : null,
      since: base.since,
      away: Boolean(base.away)
    });
  }
  return { epoch: Number(src.epoch ?? 0), entries, lanes: lanes2, open: true, council: src.council ?? null };
}
function fromLaneStatus(src) {
  const lanes2 = src.lanes.map((l, i) => {
    const id = l.id ?? `${l.role}:${l.model ?? i}`;
    const cfg = { id, role: l.role, model: l.resolved ?? l.model };
    return {
      id,
      role: inferRole(id, l.role),
      model: cfg.model,
      ...describe(cfg),
      state: laneStateOf(l.state),
      text: l.state === "dead" ? l.error ?? "not answering" : l.entry?.text ?? (l.researching ? `Working on \u201C${l.researching}\u201D` : null),
      entryId: null,
      kind: null,
      to: null,
      progress: null,
      note: null,
      since: void 0,
      away: false
    };
  });
  return { epoch: Number(src.epoch ?? 0), entries: [], lanes: lanes2, open: src.open !== false, council: null };
}

// src/fx.js
var FX_DUR = Object.freeze({
  spawn: 0.6,
  packet: 0.75,
  verify: 1.4,
  correct: 1.2,
  escalate: 1,
  verdict: 1,
  bump: 0.9,
  refused: 1.2,
  error: 0.9,
  retry: 0.9,
  rebind: 0.9,
  retire: 1,
  block: 1.2,
  conflict: 1,
  think: 0.45,
  progress: 0.75,
  "council-start": 0.9,
  "council-round": 1,
  "council-verdict": 1,
  "council-close": 0.6
});
var LANE_FX = { timeout: "error", failed: "error", retrying: "retry", blocked: "block", retired: "retire", thinking: "think" };
function fxFromReads(prev, next, at) {
  const out = [];
  const p = prev ?? { epoch: 0, entries: [], lanes: {}, dropped: [] };
  const n3 = next ?? {};
  const epoch = Number(n3.epoch ?? 0);
  const pe = new Map((p.entries ?? []).map((e) => [e.id, e]));
  const ne = new Map((n3.entries ?? []).map((e) => [e.id, e]));
  if (epoch > Number(p.epoch ?? 0)) out.push({ kind: "bump", at, epoch, from: Number(p.epoch ?? 0) });
  for (const e of n3.entries ?? []) {
    const old = pe.get(e.id);
    if (!old) {
      const author = String(e.author);
      if (e.kind === "progress") out.push({ kind: "progress", at, lane: author, epoch: e.epoch, progress: e.progress ?? 0 });
      else if (e.kind === "verdict") out.push({ kind: "verdict", at, lane: author, epoch: e.epoch, target: e.supersedes != null ? pe.get(e.supersedes)?.author ?? null : null });
      else if (e.supersedes != null) out.push({ kind: "correct", at, lane: author, target: pe.get(e.supersedes)?.author ?? null, epoch: e.epoch, entry: e.kind ?? "answer" });
      else if (e.kind === "meta") out.push({ kind: "escalate", at, lane: author, target: e.to ?? null, epoch: e.epoch });
      else out.push({ kind: "packet", at, lane: author, epoch: e.epoch, entry: e.kind ?? "answer" });
      if (e.disputes != null) {
        const d = pe.get(e.disputes) ?? ne.get(e.disputes);
        out.push({ kind: "conflict", at, lane: author, target: d ? String(d.verified_by ?? d.author) : null, epoch: e.epoch });
      }
    } else if (old.status !== "verified" && e.status === "verified") {
      out.push({ kind: "verify", at, lane: e.verified_by != null ? String(e.verified_by) : null, target: String(e.author), epoch: e.epoch });
    }
  }
  const pd = (p.dropped ?? []).length;
  for (const d of (n3.dropped ?? []).slice(pd)) out.push({ kind: "refused", at, lane: String(d.author), epoch: Number(d.epoch ?? 0), now: epoch });
  const pl = epoch > Number(p.epoch ?? 0) ? {} : p.lanes ?? {};
  for (const [id, s] of Object.entries(n3.lanes ?? {})) {
    if (pl[id] === s) continue;
    const kind = LANE_FX[s];
    if (kind) out.push({ kind, at, lane: id, epoch });
  }
  for (const [id, m] of Object.entries(n3.models ?? {})) {
    const was = (p.models ?? {})[id];
    if (was !== m) out.push({ kind: "rebind", at, lane: id, from: was ?? null, to: m });
  }
  const pc = p.council;
  const nc = n3.council;
  if (nc) {
    if (!pc || pc.id !== nc.id) out.push({ kind: "council-start", at, id: nc.id, seats: nc.seats ?? [], rounds: nc.rounds ?? 3, topic: nc.topic ?? "" });
    if (pc && pc.id === nc.id && nc.round !== pc.round && nc.round > 0) out.push({ kind: "council-round", at, id: nc.id, n: nc.round, of: nc.rounds });
    else if ((!pc || pc.id !== nc.id) && nc.round > 0) out.push({ kind: "council-round", at, id: nc.id, n: nc.round, of: nc.rounds });
    if (nc.status === "verdict" && pc?.status !== "verdict") out.push({ kind: "council-verdict", at, id: nc.id });
    if (nc.status === "closed" && pc?.status !== "closed") out.push({ kind: "council-close", at, id: nc.id });
  }
  return out;
}
function fxFrom(reads) {
  const out = [];
  for (let i = 1; i < reads.length; i++) out.push(...fxFromReads(reads[i - 1].read, reads[i].read, reads[i].at));
  return out;
}
var liveFx = (fx, t, slack = 0) => (fx ?? []).filter((f) => f.at <= t && t - f.at <= (FX_DUR[f.kind] ?? 1) + slack);

// src/jarvisNative.js
var MASS = Object.freeze({ fast: 0.6, small: 1, large: 1.8, council: 3, agent: 3.4 });
var massOf = (role) => MASS[role] ?? 1;
var radFactor = (role) => Math.cbrt(massOf(role));
var tauM = (role) => 0.1 + 0.22 * Math.sqrt(massOf(role));
var tauEase = (role) => 0.18 + 0.07 * massOf(role);
var viscous = (u, tau) => u <= 0 ? 0 : 1 - (1 + u / tau) * Math.exp(-u / tau);
function holdAngle(role, omega, t, holds = []) {
  const tau = tauM(role);
  let a = omega * t;
  const step = (at, d) => {
    if (t > at) {
      const s = t - at;
      a += d * (s - tau * (1 - Math.exp(-s / tau)));
    }
  };
  for (const [h0, h1] of holds) {
    step(h0, -omega);
    if (h1 != null) step(h1, omega);
  }
  return a;
}
var SAG = Object.freeze({ g: 0.035, tau: 2.5, cap: 0.42 * 16, droop: 0.9, after: 6 });
function sag(role, idle, R2, after = SAG.after) {
  const k = 1 - Math.exp(-Math.max(0, idle - after) / SAG.tau);
  const d = Math.min(SAG.cap, R2 * SAG.g * Math.sqrt(massOf(role)));
  return { dr: -d * k, dy: SAG.droop * massOf(role) * k };
}
var breatheDr = (R2, t) => -R2 * 0.4 * 0.025 * Math.sin(0.6 * t - Math.atan(0.6 * 0.547));
var ABSORB = Object.freeze({ a: 0.08, tau: 0.28 });
var absorbDr = (role, R2, age) => age == null || age <= 0 ? 0 : -R2 * ABSORB.a / Math.sqrt(massOf(role)) * (age / ABSORB.tau) * Math.exp(1 - age / ABSORB.tau);
var CONFLICT = Object.freeze({ D: 7, ramp: 0.45, wob: 0.25, hz: 9 });
function conflictPush(mi, mj, age, end) {
  const e = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  const k = e(age / CONFLICT.ramp) * (1 - e((age - end) / CONFLICT.ramp));
  const D = CONFLICT.D * k * (1 + CONFLICT.wob * Math.sin(CONFLICT.hz * age));
  return { di: D * mj / (mi + mj), dj: D * mi / (mi + mj), k };
}
var WAKE = Object.freeze({
  life: { fast: 0.95, small: 1.35, large: 1.9, council: 2.6, agent: 3 },
  n: { fast: 16, small: 14, large: 12, council: 10, agent: 10 },
  size: [3.2, 1.2],
  a0: 0.9,
  fadeP: 1.4,
  inward: 0.05,
  jitter: 1.6
});
var lerp3 = (a, b, k) => a + (b - a) * k;
function wakeMote(role, k, seedU, seedV, stretch = 1) {
  const L2 = (WAKE.life[role] ?? WAKE.life.small) * stretch;
  const N = WAKE.n[role] ?? WAKE.n.small;
  const age = (k + 0.5) / N * L2;
  const u = age / L2;
  return {
    age,
    u,
    size: lerp3(WAKE.size[0], WAKE.size[1], u) * (0.85 + 0.3 * seedU) * (0.8 + 0.2 * radFactor(role)),
    alpha: WAKE.a0 * Math.pow(1 - u, WAKE.fadeP),
    jx: (seedU - 0.5) * 2 * WAKE.jitter * u,
    jy: (seedV - 0.5) * 2 * WAKE.jitter * u,
    pull: 1 - WAKE.inward * (1 - Math.exp(-age / 0.9))
  };
}
var FIELD = Object.freeze({ n: { fast: 60, small: 76, large: 92, council: 108, agent: 124 }, sigmaR: 0.03, size: 1.5, alpha: 0.34, gather: 1.6, gatherSigma: 0.45, drift: 0.15 });
var HOLO = "#8ee4ff";
var GLOW = "#5bb8d4";
var STILL_T2 = 3.1;
function rng2(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 1831565813 >>> 0;
    let x = a;
    x = Math.imul(x ^ x >>> 15, x | 1);
    x ^= x + Math.imul(x ^ x >>> 7, x | 61);
    return ((x ^ x >>> 14) >>> 0) / 4294967296;
  };
}
var gauss = (r) => {
  let s = 0;
  for (let i = 0; i < 6; i++) s += r();
  return (s - 3) / Math.sqrt(0.5) * 0.5;
};
var hashStr = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
var wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
var motesCache = /* @__PURE__ */ new Map();
function ringMotes(key2, count) {
  const id = `${key2}:${count}`;
  let m = motesCache.get(id);
  if (!m) {
    const r = rng2(hashStr(key2) ^ count);
    m = Array.from({ length: count }, () => ({ phi: r() * TAU, g: gauss(r), spd: 0.1 + 0.3 * r(), sz: 0.7 + 0.6 * r(), al: 0.55 + 0.45 * r() }));
    motesCache.set(id, m);
  }
  return m;
}
function dots(bucket, C0) {
  const out = [];
  for (const [key2, pts] of bucket) {
    const [col, a, w] = key2.split("|");
    out.push(`<path d="${pts.join("")}" stroke="${col}" stroke-opacity="${a}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`);
  }
  return out.join("");
}
var put = (bucket, col, alpha, w, x, y) => {
  const key2 = `${col}|${n2(Math.round(alpha * 14) / 14)}|${n2(Math.round(w * 4) / 4)}`;
  let a = bucket.get(key2);
  if (!a) bucket.set(key2, a = []);
  a.push(`M${n(x)} ${n(y)}h0.01`);
};
function ringField(q) {
  const N = FIELD.n[q.role] ?? FIELD.n.small;
  const motes = ringMotes(q.role, N);
  const bucket = /* @__PURE__ */ new Map();
  const axis = 0.06 * q.t;
  const base = mix(q.tint, GLOW, 0.5);
  for (const m of motes) {
    const phi = m.phi + m.spd * FIELD.drift * q.t;
    const rr = q.R * q.k * (1 + FIELD.sigmaR * m.g) * (1 + 0.045 * Math.cos(2 * (phi - axis)));
    let near = 0;
    for (const th of q.thetas) near = Math.max(near, Math.exp(-(wrapA(phi - th) ** 2) / (2 * FIELD.gatherSigma ** 2)));
    const gather = 1 + FIELD.gather * near;
    const alpha = Math.min(0.92, FIELD.alpha * m.al * gather) * q.a;
    if (alpha < 0.02) continue;
    const col = near > 0.5 ? HOLO : near > 0.15 ? mix(base, HOLO, 0.5) : base;
    put(bucket, col, alpha, FIELD.size * m.sz, q.C + rr * Math.sin(phi), q.C + rr * Math.cos(phi));
  }
  return dots(bucket);
}
function epochDust({ C: C2, R: R2, t, flash, muted, warn }) {
  const bucket = /* @__PURE__ */ new Map();
  const motes = ringMotes("epoch", 92);
  const col = mix(muted, warn, flash);
  for (const m of motes) {
    const phi = m.phi + m.spd * FIELD.drift * 0.5 * t;
    const rr = R2 * (1 + 0.012 * m.g);
    put(bucket, col, Math.min(0.9, 0.18 * m.al + 0.55 * flash * m.al), (1.1 + 0.9 * flash) * m.sz, C2 + rr * Math.sin(phi), C2 + rr * Math.cos(phi));
  }
  return dots(bucket);
}
function dipoleLoops({ C: C2, t, reduce }) {
  const bucket = /* @__PURE__ */ new Map();
  const T = reduce ? STILL_T2 : t;
  const rot2 = 0.06 * T;
  const smooth2 = (x) => {
    const k = clamp01(x);
    return k * k * (3 - 2 * k);
  };
  for (const a of [46, 58]) for (const side of [1, -1]) {
    const motes = ringMotes(`loop${a}${side}`, 46);
    motes.forEach((m, i) => {
      const u = (i / 46 + 0.012 * m.spd * T + 0.02 * m.g) * TAU;
      const lx = side * a * (1 + Math.cos(u));
      const ly = a * Math.sin(u);
      const r = Math.hypot(lx, ly);
      const alpha = 0.16 * smooth2((r - 46) / 20) * m.al;
      if (alpha < 0.012) return;
      put(bucket, GLOW, alpha, 1.2 * m.sz, C2 + lx * Math.cos(rot2) - ly * Math.sin(rot2), C2 + lx * Math.sin(rot2) + ly * Math.cos(rot2));
    });
  }
  return dots(bucket);
}
function wakeMarks(q) {
  const N = WAKE.n[q.role] ?? WAKE.n.small;
  const r = rng2(hashStr(`wake${q.seed}`));
  const base = mix(GLOW, q.tint, 0.4);
  const out = [];
  for (let k = 0; k < N; k++) {
    const su = r();
    const sv = r();
    const m = wakeMote(q.role, k, su, sv, q.stretch);
    const age = m.age + q.shift;
    const L2 = (WAKE.life[q.role] ?? WAKE.life.small) * q.stretch;
    const u = age / L2;
    if (u >= 1) continue;
    const alpha = WAKE.a0 * Math.pow(1 - u, WAKE.fadeP) * q.a;
    if (alpha < 0.02) continue;
    const p = q.at(m.age + q.shift);
    const vis = clamp01(p.split * 1.6);
    const pull = 1 - WAKE.inward * (1 - Math.exp(-age / 0.9));
    const size = lerp3(WAKE.size[0], WAKE.size[1], u) * (0.85 + 0.3 * su) * (0.8 + 0.2 * radFactor(q.role));
    const col = mix(base, HOLO, (1 - u) * 0.55);
    out.push(`<circle cx="${n(q.C + p.x * pull + m.jx)}" cy="${n(q.C + p.y * pull + m.jy)}" r="${n2(size * 0.4)}" fill="${col}" fill-opacity="${n2(alpha * vis)}"/>`);
  }
  return out.join("");
}
function streamlines({ C: C2, p, q, t, k, color }) {
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const d = Math.hypot(dx, dy) || 1;
  let nx = -dy / d;
  let ny = dx / d;
  const mx = (p.x + q.x) / 2;
  const my = (p.y + q.y) / 2;
  if (nx * mx + ny * my < 0) {
    nx = -nx;
    ny = -ny;
  }
  const bow = Math.min(18, d * 0.18);
  const out = [];
  for (let j = 0; j < 14; j++) {
    const u = (j / 14 + 0.3 * t) % 1;
    const side = j % 2 ? 1 : 0.55;
    const off = bow * side * Math.sin(Math.PI * u);
    const x = p.x + dx * u + nx * off;
    const y = p.y + dy * u + ny * off;
    out.push(`<circle cx="${n(C2 + x)}" cy="${n(C2 + y)}" r="${n2(0.9 + 0.5 * Math.sin(Math.PI * u))}" fill="${color}" fill-opacity="${n2(0.8 * k * Math.sin(Math.PI * u))}"/>`);
  }
  return out.join("");
}

// src/orbit.js
var ORBIT_R = Object.freeze({ fast: 60, small: 76, large: 92, council: 108, agent: 120 });
var EPOCH_R = 132;
var PERIOD = Object.freeze({ fast: 2.4, small: 4.8, large: 9.6, council: 19.2, agent: 19.2 });
var LOOP = 19.2;
var PHASE = { fast: 0, small: Math.PI / 2, large: Math.PI, council: 3 * Math.PI / 2, agent: Math.PI / 3 };
var PLANET = 6.5;
var VIEW = 2 * (EPOCH_R + 12);
var SLATE_Y = VIEW / 2 + EPOCH_R + 20;
var VIEW_H = SLATE_Y + 14;
var C = VIEW / 2;
var ORB = 84;
var HERO = 1.2;
var SPLIT_S = 1.2;
var SEAT_EASE = 1;
var RETIRE_S = 0.9;
var orbitRadius = (role) => ORBIT_R[role] ?? ORBIT_R.small;
var lanePeriod = (role) => PERIOD[role] ?? PERIOD.small;
var angularSpeed = (role) => TAU / lanePeriod(role);
function laneSplit(lane, t, motion) {
  const m = motion ?? { split: SPLIT_S, decay: 6.5, freq: 9 };
  let s = lane.since == null ? 1 : m.mass ? viscous(t - lane.since, tauEase(lane.role)) : springK(prog(t, lane.since, lane.since + m.split), m.decay, m.freq);
  if (lane.retiredAt != null) s *= 1 - io(prog(t, lane.retiredAt, lane.retiredAt + RETIRE_S));
  return s;
}
function laneClock(lane, t) {
  let lost = 0;
  for (const [a, b] of lane.hold ?? []) {
    if (t <= a) continue;
    lost += Math.min(t, b ?? Infinity) - a;
  }
  return t - lost;
}
function orbitLayout(lanes2, t, reduce = false, splitT = t, motion) {
  const roleLanes = /* @__PURE__ */ new Map();
  for (const l of lanes2) if (!(l.state === "failed" && !(l.hold ?? []).length)) {
    if (!roleLanes.has(l.role)) roleLanes.set(l.role, []);
    roleLanes.get(l.role).push(l);
  }
  const total = [...roleLanes.values()].reduce((a, b) => a + b.length, 0);
  const parked = /* @__PURE__ */ new Map();
  let k = 0;
  return lanes2.map((lane) => {
    const r = orbitRadius(lane.role);
    const split = reduce ? lane.retiredAt != null && splitT >= lane.retiredAt + RETIRE_S ? 0 : 1 : laneSplit(lane, splitT, motion);
    if (lane.state === "failed" && !(lane.hold ?? []).length) {
      const j2 = parked.get(r) ?? 0;
      parked.set(r, j2 + 1);
      const theta2 = Math.PI + j2 * 0.45;
      return { id: lane.id, role: lane.role, r, split, theta: theta2, x: r * split * Math.sin(theta2), y: r * split * Math.cos(theta2), parked: true };
    }
    const peers = roleLanes.get(lane.role);
    const j = peers.indexOf(lane);
    const out = peers.filter((p) => p.since == null || p.since <= splitT);
    const kNow = Math.max(1, out.length);
    let offset = TAU * j / Math.max(kNow, j + 1);
    if (!reduce && kNow >= 2 && j < kNow - 1) {
      const newest = out[kNow - 1].since;
      if (newest != null) offset = lerp2(TAU * j / (kNow - 1), TAU * j / kNow, (1 - Math.cos(Math.PI * prog(splitT, newest, newest + SEAT_EASE))) / 2);
    }
    let theta;
    if (reduce) theta = Math.PI * (k + 0.5) / Math.max(1, total);
    else {
      theta = Math.PI / 4 + (PHASE[lane.role] ?? 0) + offset + (motion?.mass ? holdAngle(lane.role, angularSpeed(lane.role), t, lane.hold) : angularSpeed(lane.role) * laneClock(lane, t));
      if (lane.retiredAt != null) theta += Math.PI * io(prog(splitT, lane.retiredAt, lane.retiredAt + RETIRE_S));
    }
    k++;
    return { id: lane.id, role: lane.role, r, split, theta, x: r * split * Math.sin(theta), y: r * split * Math.cos(theta), parked: false };
  });
}
function trailPoint(lane, lanes2, t, dt, splitT = t, motion) {
  const s = orbitLayout(lanes2, t - dt, false, splitT - dt, motion).find((p) => p.id === lane.id);
  return s ? { x: s.x, y: s.y, split: s.split } : { x: 0, y: 0, split: 0 };
}
var ROLE_SHAPE = { fast: "diamond", small: "circle", large: "square", council: "triangle", agent: "hex" };
function shape(kind, x, y, r, attrs) {
  if (kind === "diamond") return `<path d="M${n(x)} ${n(y - r * 1.25)}L${n(x + r * 1.25)} ${n(y)}L${n(x)} ${n(y + r * 1.25)}L${n(x - r * 1.25)} ${n(y)}Z" ${attrs}/>`;
  if (kind === "square") return `<rect x="${n(x - r)}" y="${n(y - r)}" width="${n(2 * r)}" height="${n(2 * r)}" ${attrs}/>`;
  if (kind === "triangle") return `<path d="M${n(x)} ${n(y - r * 1.3)}L${n(x + r * 1.2)} ${n(y + r * 0.85)}L${n(x - r * 1.2)} ${n(y + r * 0.85)}Z" ${attrs}/>`;
  if (kind === "hex") return `<path d="${[0, 1, 2, 3, 4, 5].map((i) => `${i ? "L" : "M"}${n(x + r * 1.15 * Math.cos(Math.PI / 3 * i))} ${n(y + r * 1.15 * Math.sin(Math.PI / 3 * i))}`).join("")}Z" ${attrs}/>`;
  return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" ${attrs}/>`;
}
function body(th, role, x, y, r, c) {
  switch (th.planet) {
    case "glyph":
      return shape(ROLE_SHAPE[role] ?? "circle", x, y, r * 0.86, `fill="${c}"`);
    case "ink":
      return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r + 1.6)}" fill="${th.panel}" stroke="${c}" stroke-width="0.8"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.78)}" fill="${c}"/>`;
    case "gem":
      return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r + 2.4)}" fill="none" stroke="${c}" stroke-width="0.7" stroke-opacity="0.55"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}" stroke="${th.bg}" stroke-width="0.9"/><circle cx="${n(x - r * 0.32)}" cy="${n(y - r * 0.32)}" r="${n(r * 0.3)}" fill="#fffaf0" fill-opacity="0.6"/>`;
    case "glass":
      return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}" fill-opacity="0.72" stroke="#ffffff" stroke-width="1" stroke-opacity="0.85"/><path d="M${n(x - r * 0.62)} ${n(y - r * 0.12)}A${n(r * 0.66)} ${n(r * 0.66)} 0 0 1 ${n(x + r * 0.2)} ${n(y - r * 0.64)}" fill="none" stroke="#ffffff" stroke-width="1.1" stroke-linecap="round" stroke-opacity="0.9"/>`;
    case "neon":
      return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 2.3)}" fill="${c}" fill-opacity="0.16"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 1.45)}" fill="${c}" fill-opacity="0.28"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#ffffff" stroke="${c}" stroke-width="1.8"/>`;
    default:
      return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}" stroke="${th.bg}" stroke-width="0.9"/><circle cx="${n(x - r * 0.3)}" cy="${n(y - r * 0.3)}" r="${n(r * 0.33)}" fill="#ffffff" fill-opacity="0.45"/>`;
  }
}
function trail(th, pts, c) {
  const out = [];
  const N = pts.length;
  if (!N) return "";
  if (th.trailStyle === "arc" || th.trailStyle === "streak") {
    for (let i = 0; i < N - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const k = 1 - i / N;
      const vis = clamp01(Math.min(a.split, b.split) * 1.6);
      if (th.trailStyle === "streak") {
        out.push(
          `<line x1="${n(C + a.x)}" y1="${n(C + a.y)}" x2="${n(C + b.x)}" y2="${n(C + b.y)}" stroke="${c}" stroke-width="${n(PLANET * 1.6 * k)}" stroke-linecap="round" stroke-opacity="${n2(0.16 * k * vis)}"/>`,
          `<line x1="${n(C + a.x)}" y1="${n(C + a.y)}" x2="${n(C + b.x)}" y2="${n(C + b.y)}" stroke="${c}" stroke-width="${n(1.6 * k + 0.4)}" stroke-linecap="round" stroke-opacity="${n2(0.85 * k * vis)}"/>`
        );
      } else {
        out.push(`<line x1="${n(C + a.x)}" y1="${n(C + a.y)}" x2="${n(C + b.x)}" y2="${n(C + b.y)}" stroke="${c}" stroke-width="${n(0.6 + 2.2 * k)}" stroke-linecap="round" stroke-opacity="${n2(0.7 * k * vis)}"/>`);
      }
    }
    return out.join("");
  }
  for (let i = N - 1; i >= 1; i--) {
    const p = pts[i];
    const vis = clamp01(p.split * 1.6);
    const rr = Math.max(1.1, PLANET * (1 - i / N * 0.75));
    const a = (0.45 - i / N * 0.4) * vis;
    if (th.trailStyle === "pixels") out.push(`<rect x="${n(C + p.x - rr * 0.55)}" y="${n(C + p.y - rr * 0.55)}" width="${n(rr * 1.1)}" height="${n(rr * 1.1)}" fill="${c}" fill-opacity="${n2(a)}"/>`);
    else out.push(`<circle cx="${n(C + p.x)}" cy="${n(C + p.y)}" r="${n(rr)}" fill="${c}" fill-opacity="${n2(a)}"/>`);
  }
  return out.join("");
}
var arc = (x, y, r, k, attrs) => {
  const len = TAU * r;
  return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="none" stroke-dasharray="${n(len * clamp01(k))} ${n(len)}" transform="rotate(-90 ${n(x)} ${n(y)})" ${attrs}/>`;
};
function hueAt(th, lane, t) {
  let c = laneHue(th, lane);
  const ease = th.motion?.ease ?? 0.44;
  if (lane.modelAt != null && t - lane.modelAt < ease) {
    const was = laneHue(th, { ...lane, provider: lane.prevProvider });
    c = mix(was, c, io(clamp01((t - lane.modelAt) / ease)));
  }
  const stalled = lane.state === "timeout" || lane.state === "failed" && (lane.hold ?? []).length;
  if (stalled) c = mix(c, th.bad, io(clamp01((t - (lane.stateAt ?? 0)) / ease)));
  else if ((lane.prevState === "timeout" || lane.prevState === "failed") && lane.stateAt != null && t - lane.stateAt < ease) c = mix(th.bad, c, io(clamp01((t - lane.stateAt) / ease)));
  return c;
}
function planetMarks(lane, s, lanes2, t, th, o, st, tug) {
  const c = hueAt(th, lane, st);
  const a = clamp01(s.split * 1.6);
  if (a <= 3e-3) return "";
  const out = [];
  const title = `<title>${esc(lane.role.toUpperCase())} \xB7 ${esc(lane.label ?? lane.id)} \xB7 ${esc(lane.state ?? "idle")}</title>`;
  const x = C + s.x + (tug?.x ?? 0);
  const y = C + s.y + (tug?.y ?? 0);
  if (s.parked) {
    const r4 = PLANET;
    out.push(
      `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r4)}" fill="none" stroke="${th.bad}" stroke-width="1.3"/>`,
      `<line x1="${n(x - r4 * 0.6)}" y1="${n(y - r4 * 0.6)}" x2="${n(x + r4 * 0.6)}" y2="${n(y + r4 * 0.6)}" stroke="${th.bad}" stroke-width="1.3"/>`
    );
    return `<g class="lk-planet" data-lane="${esc(lane.id)}" data-state="failed" opacity="${n2(a)}">${title}${out.join("")}</g>`;
  }
  if (lane.away) {
    out.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(PLANET)}" fill="none" stroke="${c}" stroke-width="1.3" stroke-dasharray="2 2.4" stroke-opacity="0.8"/>`);
    return `<g class="lk-planet" data-lane="${esc(lane.id)}" data-state="away" opacity="${n2(a)}">${title}${out.join("")}</g>`;
  }
  const m = th.motion;
  const busy = lane.state === "thinking";
  const stalled = (lane.hold ?? []).some(([h0, h1]) => st >= h0 && (h1 == null || st < h1));
  if (!o.reduce && !o.paused && !stalled) {
    const stretch = Math.sqrt(angularSpeed(lane.role) / angularSpeed("fast"));
    const grow = busy ? 1.6 : 1;
    const count = Math.round(m.trail * grow);
    const pts = [{ x: s.x, y: s.y, split: s.split }];
    for (let k = 1; k <= count; k++) pts.push(trailPoint(lane, lanes2, t, k * m.trailDt * stretch, st, m));
    out.push(trail(th, pts, c));
  }
  if (busy) {
    const pulse = o.reduce ? 0.5 : 0.5 + 0.5 * Math.sin(st * m.pulse);
    const grow = io(clamp01((st - (lane.stateAt ?? 0)) / m.ease));
    out.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(PLANET * (1.9 + 0.4 * pulse) * grow)}" fill="${c}" fill-opacity="${n2((0.14 + 0.12 * pulse) * grow)}"/>`);
  }
  if (lane.pulseAt != null && st >= lane.pulseAt && st < lane.pulseAt + 0.9) {
    const ph = (st - lane.pulseAt) / 0.9;
    out.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(PLANET * (1.2 + 2.2 * eo(ph)))}" fill="none" stroke="${c}" stroke-width="1.2" stroke-opacity="${n2(0.8 * (1 - ph))}"/>`);
  }
  const blocked = lane.state === "blocked";
  const r = PLANET * (busy ? 1.1 : 1);
  let bx = x;
  if (blocked && !o.reduce) {
    const k = clamp01((st - (lane.stateAt ?? 0)) / 0.5);
    bx += 2.2 * Math.sin(st * 38) * (1 - k);
  }
  out.push(`<g opacity="${n2(blocked ? lerp2(1, 0.42, io(clamp01((st - (lane.stateAt ?? 0)) / m.ease))) : 1)}">${body(th, lane.role, bx, y, r, c)}</g>`);
  const ease = m.ease;
  if (lane.state === "timeout") {
    const k = io(clamp01((st - (lane.stateAt ?? 0)) / ease));
    out.push(
      `<circle cx="${n(x)}" cy="${n(y)}" r="${n(PLANET + 4)}" fill="none" stroke="${th.bad}" stroke-width="1.3" stroke-dasharray="2.2 2.2" stroke-opacity="${n2(0.9 * k)}"/>`,
      `<path d="M${n(x)} ${n(y - 2.6)}V${n(y)}L${n(x + 2)} ${n(y + 1.4)}" fill="none" stroke="${th.bg}" stroke-width="1.2" stroke-linecap="round" opacity="${n2(k)}"/>`
    );
  }
  if (lane.state === "retrying" && !o.reduce) {
    const k = io(clamp01((st - (lane.stateAt ?? 0)) / ease));
    const rr = PLANET + 4;
    out.push(`<g transform="rotate(${n(st * 300 % 360)} ${n(x)} ${n(y)})">${arc(x, y, rr, 0.3, `stroke="${th.warn}" stroke-width="1.5" stroke-linecap="round" stroke-opacity="${n2(k)}"`)}</g>`);
  }
  if (blocked) {
    const k = io(clamp01((st - (lane.stateAt ?? 0)) / ease));
    const lx = x + PLANET + 5;
    const ly = y - PLANET - 3;
    out.push(`<g opacity="${n2(k)}" transform="translate(${n(lx)} ${n(ly)}) scale(${n2(0.7 + 0.3 * springK(clamp01((st - (lane.stateAt ?? 0)) / 0.6), 6, 10))})"><rect x="-4.2" y="-1" width="8.4" height="6.6" rx="1.2" fill="${th.lock}"/><path d="M-2.6 -1V-3.2A2.6 2.6 0 0 1 2.6 -3.2V-1" fill="none" stroke="${th.lock}" stroke-width="1.4"/><circle cx="0" cy="2.2" r="0.9" fill="${th.bg}"/></g>`);
  }
  if (lane.progress != null && !blocked) {
    const k = clamp01(lane.progress);
    out.push(arc(x, y, PLANET + 4.5, 1, `stroke="${th.faint}" stroke-width="1.6"`), arc(x, y, PLANET + 4.5, k, `stroke="${th.ok}" stroke-width="1.6" stroke-linecap="round"`));
  }
  return `<g class="lk-planet" data-lane="${esc(lane.id)}" data-state="${esc(lane.state ?? "idle")}" opacity="${n2(a)}">${title}${out.join("")}</g>`;
}
function conflictK(fx, id, t) {
  let best = 0;
  for (const f of fx) {
    if (f.kind !== "conflict" || !f.target || f.lane !== id && f.target !== id || f.at > t) continue;
    const endF = fx.find((x) => (x.kind === "council-verdict" || x.kind === "council-close" || x.kind === "bump") && x.at > f.at);
    const end = endF ? endF.at : f.at + 4;
    best = Math.max(best, io(clamp01((t - f.at) / 0.45)) * (1 - io(clamp01((t - end) / 0.45))));
  }
  return best;
}
function lastAge(fx, t, match, win2 = 4) {
  let age = null;
  for (const f of fx) if (f.at <= t && t - f.at < win2 && match(f)) age = age == null ? t - f.at : Math.min(age, t - f.at);
  return age;
}
function entryTheta(lane, lanes2, m) {
  const at = lane.since + ENTRY_DT;
  const before = lanes2.filter((l) => l.since != null && (l.since < lane.since || l === lane));
  return orbitLayout(before, at, false, at, m).find((p) => p.id === lane.id)?.theta ?? 0;
}
var ENTRY_DT = 0.9;
function planetInfo(view, lane, s, lanes2, t, th, o, st, tug, i, raw2 = s.split) {
  const fx = view.fx ?? [];
  const m = th.motion;
  const stalled = (lane.hold ?? []).some(([h0, h1]) => st >= h0 && (h1 == null || st < h1));
  const busy = lane.state === "thinking";
  const wake = [];
  if (!s.parked && !lane.away && !o.reduce && !o.paused && !stalled && !o.nat) {
    const stretch = Math.sqrt(angularSpeed(lane.role) / angularSpeed("fast"));
    const count = Math.round(m.trail * (busy ? 1.6 : 1));
    for (let k = 1; k <= count; k++) wake.push(trailPoint(lane, lanes2, t, k * m.trailDt * stretch, st, m));
  }
  return {
    id: lane.id,
    i,
    role: lane.role,
    tint: parseInt(roleTint(th, lane.role).slice(1), 16),
    x: s.x + (tug?.x ?? 0),
    y: s.y + (tug?.y ?? 0),
    split: s.split,
    a: clamp01(s.split * 1.6),
    t: st,
    state: lane.state ?? "idle",
    prevState: lane.prevState ?? null,
    stateAt: lane.stateAt ?? null,
    born: lane.since != null ? st - lane.since : null,
    retiring: lane.retiredAt != null && st >= lane.retiredAt,
    // for adapters that animate their own births (jarvis-orb's clay): the ring (seat-scaled), the orbit angle now,
    // the lap speed, the spin-up / retire clocks and the orbit angle the lane enters at (fixed once it spins up:
    // only it and the lanes before it count)
    ring: s.r * (raw2 > 1e-9 ? Math.min(1, s.split / raw2) : 1),
    theta: s.theta,
    omega: s.parked || stalled || o.orbitT != null ? 0 : angularSpeed(lane.role),
    since: lane.since ?? null,
    retireAge: lane.retiredAt != null && st >= lane.retiredAt ? st - lane.retiredAt : null,
    entry: lane.since != null ? entryTheta(lane, lanes2, m) : s.theta,
    tug: [tug?.x ?? 0, tug?.y ?? 0],
    parked: Boolean(s.parked),
    away: Boolean(lane.away),
    blocked: lane.state === "blocked",
    stalled,
    conflict: o.reduce ? 0 : conflictK(fx, lane.id, st),
    ages: o.reduce ? {} : laneAges(fx, lane, st),
    wake: wake.map((q) => ({ x: q.x, y: q.y, split: q.split }))
  };
}
function planetHit(lane, s, th, tug) {
  const a = clamp01(s.split * 1.6);
  if (a <= 3e-3) return "";
  const x = C + s.x + (tug?.x ?? 0);
  const y = C + s.y + (tug?.y ?? 0);
  const title = `<title>${esc(lane.role.toUpperCase())} \xB7 ${esc(lane.label ?? lane.id)} \xB7 ${esc(lane.state ?? "idle")}</title>`;
  return `<g class="lk-planet" data-lane="${esc(lane.id)}" data-state="${esc(s.parked ? "failed" : lane.away ? "away" : lane.state ?? "idle")}" data-planet="sub-orb">${title}<circle cx="${n(x)}" cy="${n(y)}" r="${n(PLANET + 2)}" fill="${th.bg}" fill-opacity="0"/></g>`;
}
function fieldTracks(lanes2, layout, th, follow, t, o) {
  const roles = [...new Set(lanes2.map((l) => l.role))];
  return roles.map((role) => {
    const idx = layout.map((p, i) => ({ p, i })).filter(({ p }) => p.role === role);
    const shares = idx.map(({ p, i }) => follow?.(i, p) ?? { k: Math.min(1, p.split), a: Math.min(1, p.split) });
    const k = Math.max(...shares.map((s) => s.k));
    const a = Math.max(...shares.map((s) => s.a));
    if (k <= 3e-3 || a <= 3e-3) return "";
    const thetas = idx.filter(({ p }) => !p.parked && p.split > 0.05).map(({ p }) => p.theta);
    return `<g class="lk-track lk-field" data-ring="${role}">${ringField({ role, tint: roleTint(th, role), k, a, thetas, t: o.reduce ? STILL_T2 : t, C, R: orbitRadius(role) })}</g>`;
  }).join("");
}
function idleOf(view, lane, t) {
  let at = 0;
  const pick2 = (x) => {
    if (x != null && x <= t && x > at) at = x;
  };
  pick2(lane.since);
  pick2(lane.stateAt);
  pick2(lane.pulseAt);
  pick2(lane.textAt);
  pick2(lane.modelAt);
  for (const f of view.fx ?? []) if (f.at <= t && (f.lane === lane.id || f.target === lane.id)) pick2(f.at);
  return t - at;
}
function lifted(view, lane, s, t, th, o) {
  if (o.reduce || s.parked || lane.retiredAt != null) return s;
  const R2 = s.r;
  const idle = idleOf(view, lane, t);
  const g = sag(lane.role, idle, R2, th.motion.sagAfter);
  const wAge = lane.pulseAt != null && t >= lane.pulseAt && t - lane.pulseAt < 4 ? t - lane.pulseAt : null;
  const dr = g.dr + breatheDr(R2, t) + absorbDr(lane.role, R2, wAge);
  const rr = R2 + dr;
  return { ...s, x: rr * s.split * Math.sin(s.theta), y: rr * s.split * Math.cos(s.theta) + g.dy * s.split, r: rr };
}
function laneAges(fx, lane, st) {
  return {
    verify: lastAge(fx, st, (f) => f.kind === "verify" && f.lane === lane.id),
    correct: lastAge(fx, st, (f) => f.kind === "correct" && (f.target ?? f.lane) === lane.id),
    escalate: lastAge(fx, st, (f) => f.kind === "escalate" && f.target === lane.id),
    write: lane.pulseAt != null && st >= lane.pulseAt && st - lane.pulseAt < 4 ? st - lane.pulseAt : null
  };
}
function tracks(lanes2, layout, th, follow) {
  const roles = [...new Set(lanes2.map((l) => l.role))];
  return roles.map((role) => {
    const shares = layout.map((p, i) => ({ p, i })).filter(({ p }) => p.role === role).map(({ p, i }) => follow?.(i, p) ?? { k: Math.min(1, p.split), a: Math.min(1, p.split) });
    const k = Math.max(...shares.map((s) => s.k));
    const a = Math.max(...shares.map((s) => s.a));
    if (k <= 3e-3 || a <= 3e-3) return "";
    const dash2 = th.trackDash ? ` stroke-dasharray="${th.trackDash}" stroke-linecap="round"` : "";
    return `<circle class="lk-track" data-ring="${role}" cx="${C}" cy="${C}" r="${n(orbitRadius(role) * k)}" fill="none" stroke="${roleTint(th, role)}" stroke-width="${th.trackDash ? 1.1 : 0.7}"${dash2} stroke-opacity="${n2(th.track * a)}"/>`;
  }).join("");
}
function toSlate(p0) {
  const end = { x: 0, y: SLATE_Y - C - 7 };
  const ctl = { x: p0.x * 1.35, y: Math.max(p0.y, 0) * 0.6 + 70 };
  return (u) => ({ x: (1 - u) * (1 - u) * p0.x + 2 * (1 - u) * u * ctl.x + u * u * end.x, y: (1 - u) * (1 - u) * p0.y + 2 * (1 - u) * u * ctl.y + u * u * end.y });
}
function between(p0, p1, bend = 0.35) {
  const mx = (p0.x + p1.x) / 2;
  const my = (p0.y + p1.y) / 2;
  const ctl = { x: mx * (1 - bend), y: my * (1 - bend) };
  return (u) => ({ x: (1 - u) * (1 - u) * p0.x + 2 * (1 - u) * u * ctl.x + u * u * p1.x, y: (1 - u) * (1 - u) * p0.y + 2 * (1 - u) * u * ctl.y + u * u * p1.y });
}
function packetDot(th, x, y, c, kind, op) {
  if (op <= 3e-3) return "";
  if (kind === "meta") return `<path d="M${n(x)} ${n(y - 4)}L${n(x + 4)} ${n(y)}L${n(x)} ${n(y + 4)}L${n(x - 4)} ${n(y)}Z" fill="${c}" stroke="${th.bg}" stroke-width="0.8" opacity="${n2(op)}"/>`;
  if (th.planet === "glyph") return `<rect x="${n(x - 2.6)}" y="${n(y - 2.6)}" width="5.2" height="5.2" fill="${c}" opacity="${n2(op)}"/>`;
  return `<circle cx="${n(x)}" cy="${n(y)}" r="3.2" fill="${c}" stroke="${th.bg}" stroke-width="0.8" opacity="${n2(op)}"/>`;
}
function flight(th, path, a, dur, t, c, kind, voidAt) {
  if (t < a) return "";
  const u = clamp01((t - a) / dur);
  if (u >= 1 && (voidAt == null || voidAt > a + dur)) return "";
  let op = 1;
  const out = [];
  if (voidAt != null && t >= voidAt && voidAt < a + dur) {
    const k = clamp01((t - voidAt) / 0.35);
    if (k >= 1) return "";
    op = 1 - k;
    const p2 = path(io(clamp01((voidAt - a) / dur)));
    out.push(`<circle cx="${n(C + p2.x)}" cy="${n(C + p2.y)}" r="${n(3 + 9 * eo(k))}" fill="none" stroke="${th.warn}" stroke-width="1" stroke-dasharray="1.5 2" stroke-opacity="${n2(0.9 * (1 - k))}"/>`);
    out.push(packetDot(th, C + p2.x, C + p2.y, c, kind, op * 0.6));
    return out.join("");
  }
  for (let i = 4; i >= 1; i--) {
    const q = path(io(clamp01(u - i * 0.035)));
    out.push(`<circle cx="${n(C + q.x)}" cy="${n(C + q.y)}" r="${n(2.6 - i * 0.4)}" fill="${c}" fill-opacity="${n2(0.4 - i * 0.08)}"/>`);
  }
  const p = path(io(u));
  out.push(packetDot(th, C + p.x, C + p.y, c, kind, op));
  return out.join("");
}
function laneById(lanes2, id) {
  return lanes2.find((l) => l.id === id);
}
function fxMarks(view, lanes2, layoutAt, t, th, o) {
  const nat = Boolean(o.nat);
  const fx = view.fx ?? [];
  if (!fx.length || o.reduce) return { under: "", over: "", tug: /* @__PURE__ */ new Map(), landed: [] };
  const under = [];
  const over = [];
  const landed = [];
  const tug = /* @__PURE__ */ new Map();
  const posAt = (id, time) => {
    const i = lanes2.findIndex((l) => l.id === id);
    if (i < 0) return null;
    const p = layoutAt(time)[i];
    return { x: p.x, y: p.y };
  };
  const bumps = fx.filter((f) => f.kind === "bump");
  const voidFor = (f) => bumps.find((b) => b.at > f.at && b.epoch > (f.epoch ?? 0))?.at ?? null;
  const flightDur = FX_DUR.packet;
  for (const f of fx) {
    const age = t - f.at;
    const lane = laneById(lanes2, f.lane);
    const c = lane ? hueAt(th, lane, t) : th.accent;
    if (["packet", "correct", "verdict", "progress", "verify"].includes(f.kind) && age <= flightDur + 0.5) {
      const from = f.kind === "verdict" ? { x: 0, y: ORB * 0.5 } : posAt(f.lane, f.at);
      if (from) {
        const col = f.kind === "verify" ? th.ok : f.kind === "correct" ? th.warn : f.kind === "verdict" ? th.ok : c;
        over.push(flight(th, toSlate(from), f.at, flightDur, t, col, f.entry, voidFor(f)));
        const v = voidFor(f);
        if (v == null || v > f.at + flightDur) landed.push({ at: f.at + flightDur, c: col });
      }
    }
    if (f.kind === "verify" && age <= FX_DUR.verify && !o.subOrbs) {
      const p = posAt(f.lane, t);
      const q = posAt(f.target, t);
      if (p) {
        const k = io(clamp01(age / 0.45));
        const fade = 1 - prog(age, 0.9, 1.4);
        over.push(arc(C + p.x, C + p.y, PLANET + 5, k, `stroke="${th.ok}" stroke-width="1.6" stroke-linecap="round" stroke-opacity="${n2(fade)}"`));
        const ck = clamp01((age - 0.3) / 0.3);
        if (ck > 0) over.push(`<path d="M${n(C + p.x - 3)} ${n(C + p.y)}l2.2 2.4l4 -4.6" fill="none" stroke="${th.bg}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="${n(10 * ck)} 10" opacity="${n2(fade)}"/>`);
        if (q) under.push(`<line x1="${n(C + p.x)}" y1="${n(C + p.y)}" x2="${n(C + q.x)}" y2="${n(C + q.y)}" stroke="${th.ok}" stroke-width="1" stroke-dasharray="1.5 3" stroke-opacity="${n2(0.7 * (1 - prog(age, 0.5, 1)) * prog(age, 0, 0.2))}"/>`);
      }
    }
    if (f.kind === "correct" && f.target && f.target !== f.lane && age <= FX_DUR.correct && !o.subOrbs) {
      const q = posAt(f.target, t);
      if (q) {
        const k = io(clamp01(age / 0.45));
        const fade = 1 - prog(age, 0.7, 1.2);
        const r = PLANET + 3;
        over.push(
          `<path d="M${n(C + q.x - r)} ${n(C + q.y - r)}L${n(C + q.x - r + 2 * r * k)} ${n(C + q.y - r + 2 * r * k)}" stroke="${th.warn}" stroke-width="1.8" stroke-linecap="round" opacity="${n2(fade)}"/>`,
          `<circle cx="${n(C + q.x)}" cy="${n(C + q.y)}" r="${n(PLANET + 6 - 4 * k)}" fill="none" stroke="${th.warn}" stroke-width="1" stroke-opacity="${n2(0.8 * fade)}"/>`
        );
      }
    }
    if (f.kind === "escalate" && age <= FX_DUR.escalate + 0.4) {
      const p = posAt(f.lane, f.at);
      const q = f.target ? posAt(f.target, Math.min(t, f.at + 0.75)) : { x: 0, y: 0 };
      if (p && q) {
        over.push(flight(th, between(p, q), f.at, 0.75, t, c, "meta", voidFor(f)));
        const fl = clamp01((age - 0.75) / 0.6);
        if (fl > 0 && fl < 1 && !o.subOrbs) {
          const qq = posAt(f.target, t) ?? q;
          over.push(`<circle cx="${n(C + qq.x)}" cy="${n(C + qq.y)}" r="${n(PLANET * (1.4 + 2.4 * eo(fl)))}" fill="none" stroke="${c}" stroke-width="1.6" stroke-opacity="${n2(0.9 * (1 - fl))}"/>`);
        }
      }
    }
    if (f.kind === "refused" && age <= FX_DUR.refused) {
      const p = posAt(f.lane, f.at);
      if (p) {
        const path = toSlate(p);
        let uHit = 1;
        for (let i = 0; i <= 40; i++) {
          const q = path(i / 40);
          if (Math.hypot(q.x, q.y) >= EPOCH_R - 3) {
            uHit = i / 40;
            break;
          }
        }
        const tHit = 0.55;
        if (age < tHit) {
          const u = uHit * io(age / tHit);
          const q = path(u);
          over.push(packetDot(th, C + q.x, C + q.y, c, "answer", 1));
        } else {
          const b = clamp01((age - tHit) / 0.6);
          const hit = path(uHit);
          const d = Math.hypot(hit.x, hit.y) || 1;
          const q = { x: hit.x - hit.x / d * 22 * eo(b), y: hit.y - hit.y / d * 22 * eo(b) };
          over.push(packetDot(th, C + q.x, C + q.y, mix(c, th.bad, clamp01(b * 2)), "answer", 1 - b));
          const ang = Math.atan2(hit.y, hit.x);
          const fl = 1 - clamp01((age - tHit) / 0.5);
          const a0 = ang - 0.28;
          const a1 = ang + 0.28;
          over.push(`<path d="M${n(C + EPOCH_R * Math.cos(a0))} ${n(C + EPOCH_R * Math.sin(a0))}A${EPOCH_R} ${EPOCH_R} 0 0 1 ${n(C + EPOCH_R * Math.cos(a1))} ${n(C + EPOCH_R * Math.sin(a1))}" fill="none" stroke="${th.bad}" stroke-width="2.4" stroke-linecap="round" stroke-opacity="${n2(fl)}"/>`);
        }
      }
    }
    if (f.kind === "bump" && age <= FX_DUR.bump) {
      const k = io(clamp01(age / 0.65));
      over.push(`<circle cx="${C}" cy="${C}" r="${n(lerp2(ORB * 0.5, EPOCH_R, k))}" fill="none" stroke="${th.warn}" stroke-width="${n(2.6 - 1.6 * k)}" stroke-opacity="${n2(0.9 * (1 - prog(age, 0.45, FX_DUR.bump)))}"/>`);
    }
    if (f.kind === "rebind" && age <= FX_DUR.rebind && !o.subOrbs) {
      const p = posAt(f.lane, t);
      if (p) {
        const k = clamp01(age / FX_DUR.rebind);
        over.push(`<circle cx="${n(C + p.x)}" cy="${n(C + p.y)}" r="${n(PLANET * (1.3 + 1.8 * eo(k)))}" fill="none" stroke="${c}" stroke-width="1.4" stroke-dasharray="3 2" stroke-opacity="${n2(0.9 * (1 - k))}"/>`);
      }
    }
    if (f.kind === "think" && age <= 0.6 && lane && lane.since != null && Math.abs(f.at - lane.since) < 0.6 && !o.subOrbs) {
      const k = clamp01(age / 0.6);
      under.push(`<circle cx="${C}" cy="${C}" r="${n(ORB * 0.5 + 6 * eo(k))}" fill="none" stroke="${c}" stroke-width="1.2" stroke-opacity="${n2(0.6 * (1 - k))}"/>`);
    }
    if (f.kind === "retire" && age <= FX_DUR.retire + 0.4 && !o.subOrbs) {
      const k = clamp01((age - 0.75) / 0.5);
      if (k > 0 && k < 1) under.push(`<circle cx="${C}" cy="${C}" r="${n(ORB * 0.5 + 2 - 4 * eo(k))}" fill="none" stroke="${c}" stroke-width="1.6" stroke-opacity="${n2(0.8 * (1 - k))}"/>`);
    }
  }
  for (const f of fx.filter((x) => x.kind === "conflict" && x.target)) {
    const endF = fx.find((x) => (x.kind === "council-verdict" || x.kind === "council-close" || x.kind === "bump") && x.at > f.at);
    const end = endF ? endF.at : f.at + 4;
    if (t > end + 0.45) continue;
    const k = io(clamp01((t - f.at) / 0.45)) * (1 - io(clamp01((t - end) / 0.45)));
    if (k <= 3e-3) continue;
    const p = posAt(f.lane, t);
    const q = posAt(f.target, t);
    if (!p || !q) continue;
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    if (nat) {
      const mi = massOf(laneById(lanes2, f.lane)?.role);
      const mj = massOf(laneById(lanes2, f.target)?.role);
      const cp = conflictPush(mi, mj, t - f.at, end - f.at);
      tug.set(f.lane, { x: -dx / d * cp.di, y: -dy / d * cp.di });
      tug.set(f.target, { x: dx / d * cp.dj, y: dy / d * cp.dj });
      const pa = { x: p.x - dx / d * cp.di, y: p.y - dy / d * cp.di };
      const qa = { x: q.x + dx / d * cp.dj, y: q.y + dy / d * cp.dj };
      under.push(streamlines({ C, p: pa, q: qa, t, k, color: th.jarvis?.alertText ?? th.bad }));
      continue;
    }
    const pull = 4.5 * k * (0.6 + 0.4 * Math.sin(t * 5));
    tug.set(f.lane, { x: dx / d * pull, y: dy / d * pull });
    tug.set(f.target, { x: -dx / d * pull, y: -dy / d * pull });
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const u = i / 16;
      const w = Math.sin(u * Math.PI * 6 + t * 9) * 2.6 * Math.sin(u * Math.PI);
      pts.push(`${i ? "L" : "M"}${n(C + p.x + dx * u + -dy / d * w + dx / d * pull * (1 - 2 * u))} ${n(C + p.y + dy * u + dx / d * w + dy / d * pull * (1 - 2 * u))}`);
    }
    under.push(`<path d="${pts.join("")}" fill="none" stroke="${th.warn}" stroke-width="1.3" stroke-opacity="${n2(0.85 * k)}"/>`);
  }
  return { under: under.join(""), over: over.join(""), tug, landed };
}
function councilOpen(view, t, o) {
  const fx = view.fx ?? [];
  const starts = fx.filter((f) => f.kind === "council-start" && f.at <= t);
  const s = starts[starts.length - 1];
  if (!s) return 0;
  const close = fx.find((f) => f.kind === "council-close" && f.at >= s.at && f.at <= t);
  return (o.reduce ? 1 : eo(clamp01((t - s.at) / 0.9))) * (close ? 1 - io(clamp01((t - close.at) / 0.6)) : 1);
}
function councilMarks(view, t, th, o) {
  const fx = view.fx ?? [];
  const starts = fx.filter((f) => f.kind === "council-start" && f.at <= t);
  const s = starts[starts.length - 1];
  if (!s) return "";
  const close = fx.find((f) => f.kind === "council-close" && f.at >= s.at && f.at <= t);
  if (close && t > close.at + 0.6) return "";
  const appear = (o.reduce ? 1 : eo(clamp01((t - s.at) / 0.9))) * (close ? 1 - io(clamp01((t - close.at) / 0.6)) : 1);
  if (appear <= 3e-3) return "";
  const seats = s.seats?.length ? s.seats : ["seat-1", "seat-2", "seat-3"];
  const N = seats.length;
  const R2 = ORBIT_R.council;
  const spin = o.reduce ? 0 : (t - s.at) * 0.08;
  const tint = roleTint(th, "council");
  const pos = (i) => {
    const a = -Math.PI / 2 + TAU * i / N + spin;
    return { x: C + R2 * Math.cos(a), y: C + R2 * Math.sin(a) };
  };
  const out = [`<circle cx="${C}" cy="${C}" r="${R2}" fill="none" stroke="${tint}" stroke-width="1.4" stroke-opacity="${n2(0.5 * appear)}"/>`];
  const rounds = fx.filter((f) => f.kind === "council-round" && f.at >= s.at && f.at <= t);
  const verdict = fx.find((f) => f.kind === "council-verdict" && f.at >= s.at && f.at <= t);
  const lastRound = rounds[rounds.length - 1];
  for (let i = 0; i < N; i++) {
    const p = pos(i);
    const prov = CATALOG[seats[i]]?.provider;
    const c = prov && th.providers[prov] || tint;
    const si = o.reduce ? 1 : springK(clamp01((t - s.at - 0.14 * i) / 0.7), th.motion.decay, th.motion.freq);
    const chord = appear * (verdict ? 1 - clamp01((t - verdict.at) / 0.6) : 1);
    out.push(`<line x1="${n(p.x)}" y1="${n(p.y)}" x2="${n(C + (p.x - C) * (ORB * 0.55) / R2)}" y2="${n(C + (p.y - C) * (ORB * 0.55) / R2)}" stroke="${c}" stroke-width="0.9" stroke-dasharray="1.5 3" stroke-opacity="${n2(0.55 * chord * clamp01(si))}"/>`);
    let flash = 0;
    if (lastRound && !o.reduce) {
      const ph = (t - lastRound.at) / 0.9;
      const mine = i / N;
      if (ph >= 0 && ph <= 1.2) flash = Math.max(0, 1 - Math.abs(ph - mine) * 4);
    }
    out.push(
      `<circle cx="${n(p.x)}" cy="${n(p.y)}" r="${n((PLANET + 3.5 + 2.5 * flash) * Math.max(0, si))}" fill="${th.bg}" stroke="${c}" stroke-width="${n(1.4 + flash)}" opacity="${n2(appear)}"/>`,
      `<circle cx="${n(p.x)}" cy="${n(p.y)}" r="${n(3 * Math.max(0, si))}" fill="${c}" opacity="${n2(appear * (0.6 + 0.4 * flash))}"/>`
    );
    if (verdict && !o.reduce) {
      const k = clamp01((t - verdict.at) / 0.55);
      if (k < 1) out.push(packetDot(th, lerp2(p.x, C, io(k)), lerp2(p.y, C, io(k)), c, "answer", 1 - k * 0.4));
    }
  }
  if (lastRound && !o.reduce) {
    const ph = clamp01((t - lastRound.at) / 0.9);
    if (ph < 1) {
      const a = -Math.PI / 2 + spin + TAU * io(ph);
      out.push(`<circle cx="${n(C + R2 * Math.cos(a))}" cy="${n(C + R2 * Math.sin(a))}" r="3" fill="${tint}" opacity="${n2(appear * (1 - ph * 0.5))}"/>`);
    }
  }
  if (verdict && !o.reduce) {
    const k = clamp01((t - verdict.at - 0.5) / 0.6);
    if (k > 0 && k < 1) out.push(`<circle cx="${C}" cy="${C}" r="${n(ORB * 0.5 + 10 * eo(k))}" fill="none" stroke="${th.ok}" stroke-width="2" stroke-opacity="${n2(1 - k)}"/>`);
  }
  const label2 = verdict ? "VERDICT" : lastRound ? `ROUND ${lastRound.n} / ${lastRound.of ?? 3}` : "CONVENING";
  const cfs = o.nat ? 14 * VIEW / (o.px || 240) : 9;
  if (!o.compact) out.push(`<text x="${C}" y="${n(C + R2 + (o.nat ? 8 + cfs : 17))}" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="${o.nat ? n2(cfs) : 9}" letter-spacing="${o.nat ? n2(cfs * 0.06) : 1.2}" fill="${tint}" opacity="${n2(appear)}">COUNCIL \xB7 ${label2}</text>`);
  return `<g class="lk-council">${out.join("")}</g>`;
}
function frameMarks(view, t, th, o, landed) {
  const out = [];
  const fx = view.fx ?? [];
  const bump = [...fx].reverse().find((f) => f.kind === "bump" && f.at <= t);
  const flash = bump && !o.reduce ? 1 - clamp01((t - bump.at) / 0.9) : 0;
  const fs = o.nat ? 14 * VIEW / (o.px || 240) : 9;
  if (o.nat) out.push(`<g class="lk-epoch-ring lk-field">${epochDust({ C, R: EPOCH_R, t: o.reduce ? STILL_T2 : t, flash, muted: th.muted, warn: th.warn })}</g>`);
  else out.push(`<circle class="lk-epoch-ring" cx="${C}" cy="${C}" r="${EPOCH_R}" fill="none" stroke="${mix(th.muted, th.warn, flash)}" stroke-width="${n(0.8 + 1.2 * flash)}" stroke-dasharray="1 3.5" stroke-opacity="${n2(0.4 + 0.5 * flash)}"/>`);
  const epoch = Number(view.epoch ?? 0);
  const lab = (e, op) => `<text x="${C}" y="${n(C - EPOCH_R - 4)}" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="${o.nat ? n2(fs) : 9}" letter-spacing="${o.nat ? n2(fs * 0.06) : 1.4}" fill="${th.muted}" opacity="${n2(op)}">EPOCH ${e}</text>`;
  if (o.compact) {
    for (const l of landed) {
      const k = (t - l.at) / 0.5;
      if (k < 0 || k >= 1) continue;
      const a0 = Math.PI / 2 - 0.34 - 0.2 * eo(k);
      const a1 = Math.PI / 2 + 0.34 + 0.2 * eo(k);
      out.push(`<path d="M${n(C + EPOCH_R * Math.cos(a1))} ${n(C + EPOCH_R * Math.sin(a1))}A${EPOCH_R} ${EPOCH_R} 0 0 0 ${n(C + EPOCH_R * Math.cos(a0))} ${n(C + EPOCH_R * Math.sin(a0))}" fill="none" stroke="${l.c}" stroke-width="2.4" stroke-linecap="round" stroke-opacity="${n2(1 - k)}"/>`);
    }
    return out.join("");
  }
  if (bump && !o.reduce && t - bump.at < th.motion.ease) {
    const k = io((t - bump.at) / th.motion.ease);
    out.push(lab(bump.from, 1 - k), lab(epoch, k));
  } else out.push(lab(epoch, 1));
  let glow = "";
  for (const l of landed) {
    const k = (t - l.at) / 0.45;
    if (k >= 0 && k < 1) glow += `<rect x="${n(C - 26 - 5 * eo(k))}" y="${n(SLATE_Y - 9 - 3 * eo(k))}" width="${n(52 + 10 * eo(k))}" height="${n(18 + 6 * eo(k))}" rx="6" fill="none" stroke="${l.c}" stroke-width="1.5" stroke-opacity="${n2(1 - k)}"/>`;
  }
  if (o.hero) {
    for (const l of landed) {
      const k = (t - l.at) / 0.5;
      if (k < 0 || k >= 1) continue;
      const a0 = Math.PI / 2 - 0.34 - 0.2 * eo(k);
      const a1 = Math.PI / 2 + 0.34 + 0.2 * eo(k);
      out.push(`<path d="M${n(C + EPOCH_R * Math.cos(a1))} ${n(C + EPOCH_R * Math.sin(a1))}A${EPOCH_R} ${EPOCH_R} 0 0 0 ${n(C + EPOCH_R * Math.cos(a0))} ${n(C + EPOCH_R * Math.sin(a0))}" fill="none" stroke="${l.c}" stroke-width="2.4" stroke-linecap="round" stroke-opacity="${n2(1 - k)}"/>`);
    }
    return out.join("");
  }
  if (o.nat) {
    const sw = 26 + fs * 1.2;
    const sh = 9 + fs * 0.4;
    out.push(
      glow,
      `<rect x="${n(C - sw)}" y="${n(SLATE_Y - sh)}" width="${n(2 * sw)}" height="${n(2 * sh)}" rx="4" fill="${th.panel}" stroke="${th.border}" stroke-width="1"/>`,
      `<text x="${C}" y="${n(SLATE_Y + fs * 0.35)}" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="${n2(fs)}" letter-spacing="${n2(fs * 0.06)}" fill="${th.muted}">BOARD</text>`
    );
    return out.join("");
  }
  out.push(
    glow,
    `<rect x="${C - 26}" y="${SLATE_Y - 9}" width="52" height="18" rx="4" fill="${th.panel}" stroke="${th.border}" stroke-width="1"/>`,
    `<text x="${C}" y="${SLATE_Y + 3}" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="8.5" letter-spacing="1.4" fill="${th.muted}">BOARD</text>`
  );
  return out.join("");
}
function nativeWake(view, lane, s, lanes2, ot, t, th) {
  if (s.parked || lane.away || lane.state === "blocked") return "";
  const hold = (lane.hold ?? []).find(([h0, h1]) => t >= h0 && (h1 == null || t < h1));
  const born = lane.since != null ? t - lane.since : null;
  const retire = lane.retiredAt != null && t >= lane.retiredAt ? Math.max(0, 1 - (t - lane.retiredAt) / 0.45) : 1;
  const arrive = born == null ? 1 : io(clamp01((born - 0.4) / 1));
  const a = arrive * retire;
  if (a <= 3e-3) return "";
  return wakeMarks({
    role: lane.role,
    tint: roleTint(th, lane.role),
    seed: `${lane.id}`,
    a,
    C,
    stretch: lane.state === "thinking" ? 1.6 : 1,
    shift: hold ? t - hold[0] : 0,
    at: (age) => trailPoint(lane, lanes2, ot, age, t, th.motion)
  });
}
function renderLaneOrbit(view, t, o = {}) {
  const th = theme(o.theme);
  const lanes2 = view?.lanes ?? [];
  const ot = o.orbitT ?? t;
  const size = o.size ?? 240;
  const m = th.motion;
  const layout = orbitLayout(lanes2, ot, o.reduce, t, m);
  const memo3 = /* @__PURE__ */ new Map();
  const layoutAt = (time) => {
    if (!memo3.has(time)) memo3.set(time, orbitLayout(lanes2, time === t ? ot : time, o.reduce, time, m));
    return memo3.get(time);
  };
  memo3.set(t, layout);
  const call = view?.call ?? {};
  const state = call.state ?? "idle";
  const subOrbs = Boolean(orbAdapter(o.orb, th).drawsPlanets);
  const nat = Boolean(subOrbs && th.jarvis?.native);
  const lo = subOrbs ? { ...o, subOrbs, nat, px: size } : o;
  const retireTrack2 = subOrbs && !o.reduce ? orbAdapter(o.orb, th).retireTrack : null;
  const clearR = Math.min(...Object.values(ORBIT_R));
  const followRetire = retireTrack2 ? (i, p) => lanes2[i].retiredAt != null && ot >= lanes2[i].retiredAt ? retireTrack2(p.role, ot - lanes2[i].retiredAt, orbitRadius(p.role), clearR) : null : null;
  const fx = fxMarks(view ?? {}, lanes2, layoutAt, t, th, lo);
  const seated = councilOpen(view ?? {}, t, o);
  const layoutN = nat ? layout.map((s, i) => lifted(view ?? {}, lanes2[i], s, t, th, o)) : layout;
  const seat = (l, i) => l.role === "council" && seated > 0 ? { ...layoutN[i], split: layoutN[i].split * (1 - seated) } : layoutN[i];
  const planets = lanes2.map((l, i) => subOrbs ? planetHit(l, seat(l, i), th, fx.tug.get(l.id)) : planetMarks(l, seat(l, i), lanes2, ot, th, o, t, fx.tug.get(l.id))).join("");
  const planetData = subOrbs ? lanes2.map((l, i) => planetInfo(view ?? {}, l, seat(l, i), lanes2, ot, th, lo, t, fx.tug.get(l.id), i, layout[i].split)) : void 0;
  const vh = o.compact ? VIEW : VIEW_H;
  const h = Math.round(size * vh / VIEW);
  return `<svg xmlns="http://www.w3.org/2000/svg" class="lk-orbit" width="${size}" height="${h}" viewBox="0 0 ${VIEW} ${vh}" role="img" aria-label="voice ${esc(state)}, ${lanes2.length} lane${lanes2.length === 1 ? "" : "s"}">` + frameMarks(view ?? {}, t, th, lo, fx.landed) + (nat ? fieldTracks(lanes2, layout, th, followRetire, ot, o) : tracks(lanes2, layout, th, followRetire)) + // the orb's own field: sparse dipole loops (desktop only; a phone keeps the mote bands)
  (nat && !o.compact && th.jarvis.loops !== false ? `<g class="lk-loops lk-field">${dipoleLoops({ C, t: ot, reduce: o.reduce })}</g>` : "") + (th.orbBackdrop ? `<defs><radialGradient id="lkob${th.name}"><stop offset="0.55" stop-color="${th.orbBackdrop.color}" stop-opacity="${th.orbBackdrop.a}"/><stop offset="1" stop-color="${th.orbBackdrop.color}" stop-opacity="0"/></radialGradient></defs><circle cx="${C}" cy="${C}" r="${n(ORB * 0.85)}" fill="url(#lkob${th.name})"/>` : "") + voiceOrbMarks(state, t, { cx: C, cy: C, size: o.compact ? ORB * 1.12 : o.hero ? ORB * HERO : ORB, theme: th, reduce: o.reduce, orb: o.orb, prev: call.prev, since: call.at, fx: view?.fx, lanes: lanes2, ...subOrbs ? { planets: planetData, extent: VIEW, clear: Math.min(...Object.values(ORBIT_R)) } : {} }) + (nat && !o.reduce && !o.paused ? `<g class="lk-wakes">${lanes2.map((l, i) => nativeWake(view ?? {}, l, layout[i], lanes2, ot, t, th)).join("")}</g>` : "") + councilMarks(view ?? {}, t, th, lo) + fx.under + planets + fx.over + "</svg>";
}

// src/jarvisDot.js
var rgb = (c) => c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255)).join(" ");
var jarvisNative = (th) => Boolean(th?.jarvis?.native);
function laneDot(lane, fx, t, th, reduce = false) {
  const stalled = (lane.hold ?? []).some(([h0, h1]) => t >= h0 && (h1 == null || t < h1));
  const p = {
    id: lane.id,
    i: 0,
    role: lane.role,
    tint: parseInt(roleTint(th, lane.role).slice(1), 16),
    x: 0,
    y: 0,
    split: 1,
    a: 1,
    t,
    state: lane.state ?? "idle",
    prevState: lane.prevState ?? null,
    stateAt: lane.stateAt ?? null,
    born: null,
    retiring: false,
    parked: lane.state === "failed" && !(lane.hold ?? []).length,
    away: Boolean(lane.away),
    blocked: lane.state === "blocked",
    stalled,
    wake: [],
    conflict: reduce ? 0 : conflictK(fx ?? [], lane.id, t),
    ages: reduce ? {} : laneAges(fx ?? [], lane, t)
  };
  const s = subOrbOf(p, lookOf(th));
  const amp = Math.max(0, Math.min(1.6, s.displacement / 0.06 - 1 + 0.35 * (1 - s.cue.grey)));
  const wob = !reduce && amp > 0.08 && s.cue.grey < 0.5;
  const ph = 2 * Math.PI * t / 6.3;
  const wx = wob ? 0.07 * amp * Math.sin(ph) : 0;
  const wy = wob ? 0.05 * amp * Math.sin(ph + 1.1) : 0;
  const style = [
    `--jd-c1:${rgb(s.color1)}`,
    `--jd-c2:${rgb(s.color2)}`,
    `--jd-gc:${rgb(s.glowColor)}`,
    `--jd-g:${n2(Math.max(0, s.glow - 0.1))}`,
    `--jd-al:${n2(s.alertMix)}`,
    `--jd-a:${n2(s.alpha)}`,
    `--jd-wx:${n2(wx)}`,
    `--jd-wy:${n2(wy)}`
  ].join(";");
  return { style, wob };
}
var laneDotHtml = (lane, fx, t, th, reduce) => {
  const d = laneDot(lane, fx, t, th, reduce);
  return `<span class="lk-jdot" aria-hidden="true"${d.wob ? ' data-wob="1"' : ""} style="${d.style}"></span>`;
};

// src/rail.js
var BILL = { free: "FREE", subscription: "SUB", paid: "PAID" };
var TYPE_CPS = 46;
var WORDS_PER_S = 3.2;
var RETIRE_S2 = 0.9;
function typed(text, textAt, t, reduce) {
  if (!text) return "";
  if (reduce || textAt == null) return text;
  const k = Math.max(0, Math.floor((t - textAt) * TYPE_CPS));
  return text.slice(0, k);
}
function streamWords(text, at, t, reduce, wps = WORDS_PER_S) {
  if (!text) return { html: "", done: true };
  if (reduce || at == null) return { html: esc(text), done: true };
  const words = text.split(/(\s+)/);
  let i = 0;
  const out = [];
  let done = true;
  for (const w of words) {
    if (/^\s+$/.test(w)) {
      out.push(w);
      continue;
    }
    const k = clamp01((t - at - i / wps) / 0.25);
    i++;
    if (k <= 0) {
      done = false;
      break;
    }
    if (k < 1) done = false;
    out.push(k < 1 ? `<span style="opacity:${n2(k)}">${esc(w)}</span>` : esc(w));
  }
  return { html: out.join("").replace(/\s+$/, ""), done };
}
function badges(lane) {
  const out = [];
  if (lane.provider === "local") out.push({ text: "LOCAL", kind: "local" });
  if (lane.billing && BILL[lane.billing]) out.push({ text: BILL[lane.billing], kind: lane.billing });
  if (lane.effort && EFFORT_PIPS[lane.effort]) out.push({ text: lane.effort.toUpperCase(), kind: "effort", pips: EFFORT_PIPS[lane.effort] });
  return out;
}
function badgeHtml(b) {
  if (b.pips) return `<span class="lk-badge" data-badge="effort" title="effort: ${esc(b.text.toLowerCase())}"><span class="lk-pips" aria-label="effort ${esc(b.text.toLowerCase())}">${[0, 1, 2, 3].map((i) => `<i${i < b.pips ? ' class="on"' : ""}></i>`).join("")}</span></span>`;
  return `<span class="lk-badge" data-badge="${b.kind}">${esc(b.text)}</span>`;
}
var PILL_WORD = { superseded: "REPLACED", retrying: "RETRYING", timeout: "TIMED OUT", blocked: "BLOCKED", retired: "DONE" };
var pillWord = (s) => PILL_WORD[s] ?? String(s ?? "idle").toUpperCase();
function pillHtml(lane, t, th, o) {
  const ease = th.motion?.ease ?? 0.44;
  const k = o.reduce || lane.prevState == null || lane.stateAt == null ? 1 : io(clamp01((t - lane.stateAt) / ease));
  const one = (s, op, cls) => `<span class="lk-pill${cls}" data-state="${esc(s)}" style="--lk-tone:${stateTone(th, s)}${op < 1 ? `;opacity:${n2(op)}` : ""}"><i></i>${esc(pillWord(s))}</span>`;
  if (k >= 1) return `<span class="lk-pills">${one(lane.state, 1, "")}</span>`;
  return `<span class="lk-pills">${one(lane.prevState, 1 - Math.min(1, 2 * k), " lk-pill-out")}${one(lane.state, Math.max(0, 2 * k - 1), "")}</span>`;
}
function modelHtml(lane, t, th, o) {
  const ease = th.motion?.ease ?? 0.44;
  const label2 = esc(lane.label ?? lane.id);
  if (o.reduce || lane.modelAt == null || t - lane.modelAt >= ease || !lane.prevLabel) return `<span class="lk-model" title="${esc(lane.model ?? lane.label)}">${label2}</span>`;
  const k = clamp01((t - lane.modelAt) / ease);
  const old = k < 0.5;
  const s = old ? 1 - io(k * 2) : io(k * 2 - 1);
  return `<span class="lk-model lk-flip" style="transform:scaleY(${n2(Math.max(0.02, s))})">${old ? esc(lane.prevLabel) : label2}</span>`;
}
function noteHtml(lane, t, th, o, lanes2) {
  const roleOf = (id) => (lanes2.find((l) => l.id === id)?.role ?? String(id ?? "")).toUpperCase();
  const ease = th.motion?.ease ?? 0.44;
  const fade = (at) => o.reduce || at == null ? 1 : io(clamp01((t - at) / ease));
  if (lane.state === "blocked") return `<p class="lk-note" data-note="blocked" style="opacity:${n2(fade(lane.stateAt))}"><span class="lk-lock" aria-hidden="true"></span>${esc(lane.note ?? "Blocked by the privacy filter.")}</p>`;
  if (lane.state === "timeout") return `<p class="lk-note" data-note="timeout" style="opacity:${n2(fade(lane.stateAt))}">No answer in time. Dropped from this turn.</p>`;
  if (lane.state === "retrying") return `<p class="lk-note" data-note="retry" style="opacity:${n2(fade(lane.stateAt))}">${lane.prevLabel ? `Timed out on ${esc(lane.prevLabel)}. Retrying on ${esc(lane.label)}.` : "Retrying."}</p>`;
  if (lane.kind === "meta" && lane.to) return `<p class="lk-note" data-note="escalated" style="opacity:${n2(fade(lane.textAt))}">Escalated to ${esc(roleOf(lane.to))}.</p>`;
  if (lane.superseded) {
    const old = o.topicAt != null && lane.superseded.at < o.topicAt;
    const op = old ? 1 - fade(o.topicAt) : fade(lane.superseded.at);
    if (!old || op > 3e-3) return `<p class="lk-note" data-note="replaced" style="opacity:${n2(op)}">Replaced by ${esc(roleOf(lane.superseded.by))}.</p>`;
  }
  return "";
}
function laneRow(lane, t, o = {}, lanes2 = []) {
  const th = theme(o.theme);
  const c = laneHue(th, lane);
  const rc = roleTint(th, lane.role);
  let rk = o.reduce ? 1 : eo(clamp01(laneSplit({ ...lane, retiredAt: null }, t, th.motion)));
  let exit = 1;
  if (lane.retiredAt != null) {
    exit = o.reduce ? t >= lane.retiredAt ? 0 : 1 : 1 - io(clamp01((t - lane.retiredAt - 0.5) / RETIRE_S2));
    if (exit <= 3e-3) return "";
    rk = Math.min(rk, exit);
  }
  if (rk <= 3e-3) return "";
  let words = "";
  if (o.noQuotes) {
  } else if (lane.superseded && !lane.text) {
    words = `<p class="lk-words lk-struck">\u201C<s>${esc(lane.superseded.text)}</s>\u201D</p>`;
  } else if (lane.text) {
    const s = streamWords(lane.text, lane.textAt, t, o.reduce);
    words = s.html ? `<p class="lk-words">\u201C${s.html}${s.done ? "\u201D" : '<span class="lk-caret"></span>'}</p>` : "";
  } else if (lane.state === "thinking" || lane.state === "retrying") {
    words = '<p class="lk-words lk-wait"><i></i><i></i><i></i></p>';
  }
  const prog2 = lane.progress != null ? `<div class="lk-progress" role="progressbar" aria-valuenow="${Math.round(lane.progress * 100)}"><i style="width:${(clamp01(lane.progress) * 100).toFixed(1)}%"></i></div>` : "";
  const collapse = exit < 1 ? `;max-height:${(exit * 140).toFixed(1)}px;overflow:hidden` : "";
  const style = `--lk-c:${c};--lk-rc:${rc};opacity:${n2(rk)};transform:translateX(${n2((1 - rk) * (exit < 1 ? -18 : 18))}px)${collapse}`;
  return `<li class="lk-row" data-lane="${esc(lane.id)}" data-role="${lane.role}" data-state="${esc(lane.state)}" style="${style}"><div class="lk-row-head">${jarvisNative(th) ? laneDotHtml(lane, o.fx, t, th, o.reduce) : '<span class="lk-swatch" aria-hidden="true"><i></i></span>'}<span class="lk-role">${lane.role.toUpperCase()}</span>` + modelHtml(lane, t, th, o) + (badges(lane).length ? `<span class="lk-badges">${badges(lane).map(badgeHtml).join("")}</span>` : "") + pillHtml(lane, t, th, o) + "</div>" + words + prog2 + noteHtml(lane, t, th, o, lanes2) + "</li>";
}
function renderLaneRail(view, t, o = {}) {
  const lanes2 = view?.lanes ?? [];
  const ro = jarvisNative(theme(o.theme)) ? { ...o, fx: view?.fx ?? [] } : o;
  const rows = lanes2.map((l) => laneRow(l, t, ro, lanes2)).join("");
  const active = lanes2.filter((l) => l.state !== "retired").length;
  const live = lanes2.filter((l) => l.state === "thinking" || l.state === "retrying").length;
  const count = lanes2.length ? `${active} lane${active === 1 ? "" : "s"}${live ? ` \xB7 ${live} thinking` : ""}` : "no lanes yet";
  return `<section class="lk-rail" aria-label="Helper lanes"><header class="lk-head"><span class="lk-micro">HELPER LANES</span><span class="lk-count">${count}</span><span class="lk-epoch" title="Blackboard epoch: bumps on every barge-in">epoch ${Number(view?.epoch ?? 0)}</span></header><ol class="lk-rows">${rows || '<li class="lk-empty">Helper lanes appear here when the voice hands work off.</li>'}</ol></section>`;
}

// src/feed.js
var feedInit = () => ({ epoch: 0, items: [], bumps: [] });
var key = (e) => String(e.id);
function feedReduce(prev, read, at = 0) {
  const src = read ?? {};
  const epoch = Number(src.epoch ?? prev.epoch ?? 0);
  const entries = Array.isArray(src.entries) ? src.entries : [];
  const byId = new Map(prev.items.map((i) => [i.key, { ...i }]));
  const live = /* @__PURE__ */ new Set();
  for (const e of entries) {
    const k = key(e);
    live.add(k);
    const old = byId.get(k);
    const status = e.status ?? "draft";
    byId.set(k, {
      key: k,
      id: e.id,
      author: String(e.author ?? ""),
      text: String(e.text ?? ""),
      kind: e.kind ?? "answer",
      confidence: e.confidence ?? null,
      epoch: Number(e.epoch ?? epoch),
      status,
      supersedes: e.supersedes ?? null,
      supersededBy: e.superseded_by ?? null,
      verifiedBy: e.verified_by ?? null,
      to: e.to ?? null,
      progress: e.progress ?? null,
      disputes: e.disputes ?? null,
      seats: e.seats ?? null,
      rounds: e.rounds ?? null,
      at: old?.at ?? at,
      statusAt: old && old.status !== status ? at : old?.statusAt ?? at,
      prevStatus: old && old.status !== status ? old.status : old?.prevStatus ?? null,
      view: "current",
      viewAt: old?.view === "current" ? old.viewAt : at
    });
  }
  for (const [k, item] of byId) {
    if (live.has(k) || item.view === "dropped" || item.view === "blocked") continue;
    const by = entries.find((e) => e.supersedes != null && String(e.supersedes) === k);
    if (item.view === "current") {
      if (by || item.supersededBy != null) {
        item.view = "superseded";
        item.supersededBy = by ? by.id : item.supersededBy;
      } else {
        item.view = item.epoch < epoch ? "stale" : "evicted";
      }
      item.viewAt = at;
    }
    if (item.epoch < epoch && !item.staleAt) item.staleAt = at;
  }
  for (const d of Array.isArray(src.dropped) ? src.dropped : []) {
    const k = `dropped:${d.author}:${d.epoch}:${d.text}`;
    if (!byId.has(k)) {
      byId.set(k, {
        key: k,
        id: null,
        author: String(d.author ?? ""),
        text: String(d.text ?? ""),
        kind: "answer",
        confidence: null,
        epoch: Number(d.epoch ?? 0),
        status: "draft",
        supersedes: null,
        supersededBy: null,
        verifiedBy: null,
        at,
        statusAt: at,
        view: "dropped",
        viewAt: at,
        refusedAt: epoch
      });
    }
  }
  for (const b of Array.isArray(src.blocked) ? src.blocked : []) {
    const k = `blocked:${b.author}:${b.epoch ?? epoch}`;
    if (!byId.has(k)) {
      byId.set(k, {
        key: k,
        id: null,
        author: String(b.author ?? ""),
        text: String(b.reason ?? "Blocked by the privacy filter."),
        kind: "blocked",
        confidence: null,
        epoch: Number(b.epoch ?? epoch),
        status: "draft",
        supersedes: null,
        supersededBy: null,
        verifiedBy: null,
        at,
        statusAt: at,
        view: "blocked",
        viewAt: at
      });
    }
  }
  const bumps = epoch > prev.epoch ? [...prev.bumps, { epoch, at, reason: src.reason ?? "barge-in" }] : prev.bumps;
  const items = [...byId.values()].sort((a, b) => a.at - b.at || (a.id ?? 1e9) - (b.id ?? 1e9) || (a.key < b.key ? -1 : 1));
  return { epoch, items, bumps };
}
var feedFrom = (reads, t = Infinity) => reads.filter((r) => r.at <= t).reduce((f, r) => feedReduce(f, r.read, r.at), feedInit());
function chainOf(feed, item) {
  const out = [];
  let cur = item;
  const seen = /* @__PURE__ */ new Set();
  while (cur && cur.supersedes != null && !seen.has(cur.key)) {
    seen.add(cur.key);
    cur = feed.items.find((i) => i.key === String(cur.supersedes));
    if (cur) out.unshift(cur);
  }
  return out;
}
function supersededOf(feed, laneId) {
  const mine = (feed?.items ?? []).filter((i) => i.author === laneId && i.view === "superseded");
  const last = mine[mine.length - 1];
  if (!last) return null;
  const by = feed.items.find((i) => i.id != null && i.id === last.supersededBy);
  return { text: last.text, by: by?.author ?? null, at: last.viewAt };
}

// src/feedView.js
var STATUS_WORD = { draft: "DRAFT", verified: "VERIFIED", corrected: "CORRECTED" };
var LAND = FX_DUR.packet;
function who(author, lanes2) {
  const lane = lanes2.find((l) => l.id === author);
  return { name: lane?.label ?? author, role: lane?.role ?? inferRole(author, lane?.role), lane: lane ?? { role: inferRole(author) } };
}
var CHECK = (k) => `<svg class="lk-check" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.2 6.4l2.4 2.4l5.2-5.6" pathLength="1" stroke-dasharray="${n2(k)} 1"/></svg>`;
function entryHtml(item, feed, lanes2, t, th, o, extraOpacity = 1, collapse = 1) {
  const w = who(item.author, lanes2);
  const c = laneHue(th, w.lane);
  const rc = roleTint(th, w.role);
  const ease = th.motion?.ease ?? 0.44;
  const view = item.view;
  const lands = view === "current" || view === "superseded";
  const at = item.at + (lands ? LAND : 0);
  const morphs = view === "current" && item.supersedes != null && feed.items.some((i) => i.key === String(item.supersedes));
  const inK = o.reduce || morphs && t >= at ? 1 : io(clamp01((t - at) / ease));
  if (inK <= 3e-3) return "";
  let tag = "";
  const sinceStatus = t - (item.statusAt + LAND);
  if (view === "stale") tag = `<span class="lk-tag" data-tag="stale">CANCELLED \xB7 EPOCH ${item.epoch}</span>`;
  else if (view === "dropped") tag = `<span class="lk-tag" data-tag="dropped">LATE \xB7 REFUSED (EPOCH ${item.epoch} &lt; ${item.refusedAt})</span>`;
  else if (view === "blocked") tag = '<span class="lk-tag" data-tag="blocked"><span class="lk-lock" aria-hidden="true"></span>PRIVACY \xB7 NOT SENT</span>';
  else if (item.kind === "meta") tag = `<span class="lk-tag" data-tag="meta">ESCALATED \u2192 ${esc(who(item.to, lanes2).role.toUpperCase())}</span>`;
  else if (item.kind === "verdict") tag = `<span class="lk-status" data-status="verdict">VERDICT${item.seats ? ` \xB7 ${item.seats} SEATS` : ""}${item.rounds ? ` \xB7 ${item.rounds} ROUNDS` : ""}</span>`;
  else if (item.kind === "progress") tag = `<span class="lk-status" data-status="progress">${Math.round((item.progress ?? 0) * 100)}%</span>`;
  else {
    const shown = item.prevStatus && sinceStatus < 0 ? item.prevStatus : item.status;
    const k = o.reduce || !item.prevStatus ? 1 : io(clamp01(sinceStatus / ease));
    const check = shown === "verified" ? CHECK(o.reduce ? 1 : clamp01(sinceStatus / 0.4)) : "";
    const word = (s) => `${STATUS_WORD[s] ?? esc(String(s).toUpperCase())}${s === "verified" && item.verifiedBy ? ` BY ${esc(who(item.verifiedBy, lanes2).role.toUpperCase())}` : ""}`;
    tag = `<span class="lk-status" data-status="${shown}"${k < 1 && shown === item.status ? ` style="opacity:${n2(k)}"` : ""}>${check}${word(shown)}</span>`;
  }
  const dis = item.disputes != null && view === "current" ? `<span class="lk-tag" data-tag="disputes">DISPUTES ${esc(who(feed.items.find((i) => i.id === item.disputes)?.author, lanes2).role.toUpperCase())}</span>` : "";
  const conf = item.confidence != null && view === "current" && item.kind !== "progress" ? `<span class="lk-conf" title="confidence">${Math.round(item.confidence * 100)}%</span>` : "";
  const land = o.reduce ? 0 : 1 - clamp01((t - at) / 0.7);
  const sweep = !o.reduce && item.status === "verified" && sinceStatus >= 0 && sinceStatus < 0.7 ? sinceStatus / 0.7 : -1;
  const chain = chainOf(feed, item);
  let was = "";
  let body2 = `<p class="lk-text">${esc(item.text)}</p>`;
  if (item.kind === "progress") {
    const steps = [...chain, item];
    const prevP = chain.length ? chain[chain.length - 1].progress ?? 0 : 0;
    const pk = o.reduce ? 1 : io(clamp01((t - at) / ease));
    const p = prevP + ((item.progress ?? 0) - prevP) * pk;
    body2 = `<ol class="lk-steps">${steps.map((s, i) => `<li${i === steps.length - 1 ? ` class="lk-step-new" style="opacity:${n2(pk)}"` : ""}>${CHECK(1)}${esc(s.text)}</li>`).join("")}</ol><div class="lk-progress"><i style="width:${(p * 100).toFixed(1)}%"></i></div>`;
  } else if (chain.length && view === "current") {
    const k = o.reduce ? 1 : clamp01((t - at) / ease);
    const strike = Math.round(io(clamp01(k * 1.6)) * 100);
    const slide = io(clamp01((k - 0.3) / 0.7));
    was = chain.map((old) => `<p class="lk-was" style="opacity:${n2(0.4 + 0.6 * slide)};transform:translateY(${n2((1 - slide) * -10)}px)"><span class="lk-was-tag">${esc(who(old.author, lanes2).role.toUpperCase())} ${STATUS_WORD[old.status] ?? ""} \xB7 SUPERSEDED</span><s style="--lk-strike:${strike}%">${esc(old.text)}</s></p>`).join("");
    body2 = `<p class="lk-text" style="opacity:${n2(o.reduce ? 1 : io(clamp01(k * 1.4)))}">${esc(item.text)}</p>`;
  }
  let op = inKOp(view, item, t, ease, o);
  op *= extraOpacity;
  let dx = 0;
  if (view === "dropped" && !o.reduce) {
    const k = clamp01((t - item.at) / 0.6);
    dx = 7 * Math.sin(k * Math.PI * 5) * (1 - k);
  }
  const dy = (1 - inK) * -10;
  const styles = [`--lk-c:${c}`, `--lk-rc:${rc}`, `opacity:${n2(op * inK)}`];
  if (dx || dy) styles.push(`transform:translate(${n2(dx)}px,${n2(dy)}px)`);
  if (land > 0) styles.push(`--lk-land:${n2(land)}`);
  if (sweep >= 0) styles.push(`--lk-sweep:${(sweep * 140 - 20).toFixed(1)}%`);
  if (collapse < 1) styles.push(`max-height:${(collapse * 160).toFixed(1)}px`, "overflow:hidden", `margin-top:${(collapse * 6).toFixed(1)}px`);
  const cls = `lk-entry${land > 0 ? " lk-landing" : ""}${sweep >= 0 ? " lk-sweep" : ""}`;
  return `<li class="${cls}" data-view="${view}" data-kind="${esc(item.kind)}" data-status="${item.status}" data-author="${esc(item.author)}" style="${styles.join(";")}"><div class="lk-entry-head"><i class="lk-dot"></i><span class="lk-role">${w.role.toUpperCase()}</span><span class="lk-author">${esc(w.name)}</span>${dis}${tag}${conf}</div>` + body2 + was + "</li>";
}
function inKOp(view, item, t, ease, o) {
  if (view === "stale") {
    const at = item.viewAt ?? item.staleAt ?? 0;
    return 1 - 0.45 * (o.reduce ? 1 : io(clamp01((t - at) / ease)));
  }
  if (view === "dropped" || view === "blocked") return view === "dropped" ? 0.7 : 1;
  return 1;
}
function sortAt(item, feed) {
  const chain = chainOf(feed, item);
  return chain.length ? chain[0].at : item.at;
}
function renderBlackboardFeed(feed, t, o = {}) {
  const th = theme(o.theme);
  const lanes2 = o.lanes ?? [];
  const ease = th.motion?.ease ?? 0.44;
  const pending = (i) => {
    if (i.view !== "superseded" || o.reduce) return false;
    const by = feed.items.find((x) => x.id != null && x.id === i.supersededBy);
    return by && t < by.at + LAND;
  };
  const shown = (feed?.items ?? []).filter((i) => (i.view !== "superseded" || pending(i)) && i.view !== "evicted").map((i) => pending(i) ? { ...i, view: "current" } : i);
  const rows = [];
  for (const item of shown) {
    const lands = item.view === "current";
    const visibleAt = item.at + (lands ? LAND : 0);
    if (!o.reduce && t < visibleAt) continue;
    rows.push({ at: sortAt(item, feed), key: item.key, appear: visibleAt, item });
  }
  for (const b of feed?.bumps ?? []) rows.push({ at: b.at, bump: b, appear: b.at, key: `bump:${b.epoch}` });
  rows.sort((a, b) => a.at - b.at || (a.bump ? 1 : 0) - (b.bump ? 1 : 0));
  const max = o.max ?? 8;
  const tail = rows.slice(-max);
  const gone = rows.length > max ? rows[rows.length - max - 1] : null;
  const newest = Math.max(...tail.map((r) => r.appear), -Infinity);
  const html = [];
  if (gone && !o.reduce && t - newest < ease) {
    const k = 1 - io(clamp01((t - newest) / ease));
    html.push(gone.bump ? "" : entryHtml(gone.item, feed, lanes2, t, th, o, k, k));
  }
  for (const r of tail) {
    if (r.bump) {
      const k = o.reduce ? 1 : eo(clamp01((t - r.bump.at) / ease));
      html.push(`<li class="lk-bump" style="opacity:${n2(k)};--lk-grow:${n2(k)}"><span>${esc(r.bump.reason ?? "barge-in").toUpperCase()} \xB7 EPOCH ${r.bump.epoch}</span></li>`);
    } else html.push(entryHtml(r.item, feed, lanes2, t, th, o));
  }
  const current = shown.filter((i) => i.view === "current" && (o.reduce || t >= i.at + LAND)).length;
  return `<section class="lk-feed" aria-label="Blackboard"><header class="lk-head"><span class="lk-micro">BLACKBOARD</span><span class="lk-count">${current} current</span></header><ol class="lk-entries">${html.join("") || '<li class="lk-empty">Nothing on the board yet.</li>'}</ol></section>`;
}

// src/context.js
var CONTEXT_CAP = 5;
var CONTEXT_KINDS = Object.freeze(["needs", "conclusion", "open", "changed"]);
var LEAD_ORDER = Object.freeze(["large", "agent", "council", "small", "fast"]);
var LANE_WEIGHT = 0.7;
var VERIFIED_FLOOR = 0.85;
var r2 = (x) => Math.round(x * 100) / 100;
var clone = (s) => typeof structuredClone === "function" ? structuredClone(s) : JSON.parse(JSON.stringify(s));
function contextInit(opts = {}) {
  return {
    cap: Math.max(3, Math.min(5, opts.cap ?? CONTEXT_CAP)),
    fadeAfter: opts.fadeAfter ?? 180,
    epoch: 0,
    at: 0,
    topic: null,
    topics: [],
    question: null,
    questions: [],
    cards: [],
    voided: [],
    interrupts: [],
    reads: [],
    ended: null,
    kept: null
  };
}
function combineConfidence(list, verified = false) {
  let miss = 1;
  for (const c of list) miss *= 1 - LANE_WEIGHT * Math.max(0, Math.min(1, c ?? 0));
  const p = 1 - miss;
  return r2(Math.min(0.99, verified ? Math.max(VERIFIED_FLOOR, p) : p));
}
function cardKind(c) {
  if (c.needs) return c.needs.resolved != null ? "resolved" : "needs";
  if (c.claim == null) return "open";
  if (c.changedAt != null && (c.heardAt == null || c.heardAt < c.changedAt)) return "changed";
  return "conclusion";
}
var isHeard = (c) => c.heardVersion != null && c.heardVersion === c.version;
function editSlot(card, at, state) {
  const refuted = new Set(card.evidence.filter((e) => e.corrects != null).map((e) => e.corrects));
  const groups = /* @__PURE__ */ new Map();
  for (const e of card.evidence) {
    if (card.floor != null && e.at < card.floor) continue;
    if (!groups.has(e.claim)) groups.set(e.claim, { claim: e.claim, text: e.text, detail: e.detail ?? null, lanes: /* @__PURE__ */ new Map(), verified: false, at: e.at, say: null });
    const g = groups.get(e.claim);
    const prev = g.lanes.get(e.lane);
    if (!prev || e.verified && !prev.verified || (e.confidence ?? 0) > (prev.confidence ?? 0)) g.lanes.set(e.lane, { lane: e.lane, role: e.role, label: e.label ?? null, at: prev?.at ?? e.at, confidence: e.confidence ?? 0, verified: Boolean(e.verified) });
    if (e.verified) g.verified = true;
    if (e.say) g.say = e.say;
    g.at = Math.max(g.at, e.at);
  }
  const promotable = [...groups.values()].filter((g) => !refuted.has(g.claim) && (g.verified || g.lanes.size >= 2));
  for (const g of promotable) g.confidence = combineConfidence([...g.lanes.values()].map((l) => l.confidence), g.verified);
  promotable.sort((a, b) => Number(b.verified) - Number(a.verified) || b.confidence - a.confidence || b.at - a.at);
  const win2 = promotable[0];
  if (!win2) {
    if (card.claim != null && refuted.has(card.claim)) {
      card.history.push({ claim: card.claim, text: card.text, detail: card.detail, confidence: card.confidence, support: card.support, until: at, heard: isHeard(card) });
      Object.assign(card, { claim: null, text: null, detail: null, confidence: null, support: [], verified: false, version: card.version + 1, revisedAt: at });
    }
    return card;
  }
  const support = [...win2.lanes.values()].sort((a, b) => a.at - b.at);
  if (card.claim == null) {
    const lost = card.history[card.history.length - 1];
    const regained = lost?.heard && lost.until === card.revisedAt;
    Object.assign(card, { claim: win2.claim, text: win2.text, detail: win2.detail, confidence: win2.confidence, support, verified: win2.verified, promotedAt: at, version: card.version + 1 });
    if (regained) {
      card.changedAt = at;
      state.interrupts.push({ card: card.id, at, from: lost.text, to: win2.text, say: win2.say ?? `Correction: ${win2.text}` });
    }
  } else if (win2.claim !== card.claim) {
    const heardOld = isHeard(card);
    card.history.push({ claim: card.claim, text: card.text, detail: card.detail, confidence: card.confidence, support: card.support, until: at });
    const from = card.text;
    Object.assign(card, { claim: win2.claim, text: win2.text, detail: win2.detail, confidence: win2.confidence, support, verified: win2.verified, version: card.version + 1 });
    if (heardOld) {
      card.changedAt = at;
      state.interrupts.push({ card: card.id, at, from, to: win2.text, say: win2.say ?? `Correction: ${win2.text}` });
    } else {
      card.revisedAt = at;
    }
  } else {
    Object.assign(card, { text: win2.text, detail: win2.detail, confidence: win2.confidence, support, verified: win2.verified });
  }
  return card;
}
function newCard(state, id, at, extra) {
  return {
    id,
    topic: state.topic,
    q: state.question,
    question: null,
    label: null,
    claim: null,
    text: null,
    detail: null,
    confidence: null,
    support: [],
    verified: false,
    evidence: [],
    history: [],
    working: [],
    needs: null,
    version: 0,
    createdAt: at,
    promotedAt: null,
    changedAt: null,
    revisedAt: null,
    speakingAt: null,
    heardAt: null,
    heardVersion: null,
    shelvedAt: null,
    endedAt: null,
    floor: null,
    ...extra
  };
}
function contextReduce(prev, ev) {
  if (!ev || typeof ev !== "object") return prev;
  const s = clone(prev);
  const at = Number(ev.at ?? s.at ?? 0);
  s.at = Math.max(s.at, at);
  const card = (id) => s.cards.find((c) => c.id === id);
  const stale = (e) => e.epoch != null && e.epoch < s.epoch;
  switch (ev.type) {
    case "topic": {
      if (ev.id === s.topic) break;
      for (const c of s.cards) if (c.topic === s.topic && c.shelvedAt == null && !(c.needs && c.needs.resolved == null)) c.shelvedAt = at;
      s.topic = ev.id;
      s.topics.push({ id: ev.id, title: ev.title ?? ev.id, at });
      break;
    }
    case "ask":
      s.question = ev.id;
      s.questions.push({ id: ev.id, text: ev.text ?? "", at });
      break;
    case "slot":
      if (!card(ev.id)) s.cards.push(newCard(s, ev.id, at, { question: ev.question ?? ev.label ?? ev.id, label: ev.label ?? ev.question ?? ev.id, tag: ev.tag ?? ev.label ?? ev.id, q: ev.q ?? s.question }));
      break;
    case "work": {
      if (stale(ev)) {
        s.voided.push({ ...ev, at, why: "stale epoch" });
        break;
      }
      const c = card(ev.slot);
      if (!c) break;
      for (const o of s.cards) o.working = o.working.filter((w) => w.lane !== ev.lane);
      c.working.push({ lane: ev.lane, role: ev.role ?? "small", label: ev.label ?? null, at, epoch: ev.epoch ?? s.epoch });
      break;
    }
    case "evidence": {
      if (stale(ev)) {
        s.voided.push({ ...ev, at, why: "stale epoch" });
        break;
      }
      const c = card(ev.slot);
      if (!c || c.shelvedAt != null || s.ended != null) break;
      c.working = c.working.filter((w) => w.lane !== ev.lane);
      if (ev.corrects != null && ev.corrects === c.claim && isHeard(c)) c.floor = at;
      c.evidence.push({ lane: ev.lane, role: ev.role ?? "small", label: ev.label ?? null, claim: ev.claim ?? ev.text, text: ev.text ?? ev.claim, detail: ev.detail ?? null, confidence: ev.confidence ?? 0, verified: Boolean(ev.verified), corrects: ev.corrects ?? null, say: ev.say ?? null, at, epoch: ev.epoch ?? s.epoch });
      editSlot(c, at, s);
      break;
    }
    case "decision":
      if (!card(ev.id)) s.cards.push(newCard(s, ev.id, at, { question: ev.text, label: "Needs you", claim: ev.id, text: ev.text, version: 1, promotedAt: at, needs: { actions: ev.actions ?? [], resolved: null, resolvedAt: null }, support: ev.lane ? [{ lane: ev.lane, role: ev.role ?? "agent", at, confidence: 1, verified: true }] : [] }));
      break;
    case "resolve": {
      const c = card(ev.id);
      if (c?.needs) Object.assign(c.needs, { resolved: ev.choice ?? "done", resolvedAt: at });
      break;
    }
    case "speak":
      for (const id of ev.ids ?? []) {
        const c = card(id);
        if (c) c.speakingAt = at;
      }
      break;
    case "heard":
      for (const id of ev.ids ?? []) {
        const c = card(id);
        if (c) Object.assign(c, { heardAt: at, heardVersion: c.version, speakingAt: null });
      }
      break;
    case "read":
      s.reads.push(at);
      break;
    case "bump": {
      s.epoch += 1;
      for (const c of s.cards) {
        for (const w of c.working) s.voided.push({ type: "work", slot: c.id, lane: w.lane, role: w.role, at, why: ev.reason ?? "barge-in" });
        c.working = [];
      }
      break;
    }
    case "end":
      s.ended = at;
      for (const c of s.cards) if (c.endedAt == null) c.endedAt = at;
      s.kept = ev.keep ? { at, topics: s.topics.filter((t) => t.id === s.topic).map((t) => ({ ...t, cards: s.cards.filter((c) => c.topic === t.id && c.claim != null && cardKind(c) !== "resolved").map((c) => ({ id: c.id, kind: cardKind(c), slot: c.question, claim: c.text })) })).filter((t) => t.cards.length) } : null;
      break;
    default:
      return prev;
  }
  return s;
}
function rankCards(state) {
  const live = state.cards.filter((c) => (c.topic === state.topic || cardKind(c) === "needs") && c.shelvedAt == null && state.ended == null && cardKind(c) !== "resolved");
  const key2 = (c) => {
    const kind = cardKind(c);
    return [kind === "needs" ? 0 : 1, c.q === state.question ? 0 : 1, kind === "changed" ? 0 : 1, -(c.confidence ?? -1), c.createdAt, state.cards.indexOf(c)];
  };
  return live.sort((a, b) => {
    const ka = key2(a);
    const kb = key2(b);
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i];
    return 0;
  });
}
function contextBoard(state, t = state.at, opts = {}) {
  const ranked = rankCards(state);
  const cap = Math.min(state.cap, opts.cap ?? Infinity);
  const visible = ranked.slice(0, cap);
  const overflow = ranked.slice(cap);
  const shelf = [];
  if (state.ended == null) {
    for (const top of state.topics) {
      const cards = state.cards.filter((c) => c.topic === top.id && c.shelvedAt != null && t - c.shelvedAt < state.fadeAfter && cardKind(c) !== "resolved" && cardKind(c) !== "open");
      if (cards.length) shelf.push({ topic: top.id, title: top.title, at: Math.min(...cards.map((c) => c.shelvedAt)), cards: cards.map((c) => c.id), waiting: cards.filter((c) => cardKind(c) === "needs").length });
    }
    if (overflow.length) shelf.push({ topic: state.topic, title: "More on this", at: state.at, cards: overflow.map((c) => c.id), waiting: overflow.filter((c) => cardKind(c) === "needs").length, overflow: true });
  }
  return { topic: state.topics.find((x) => x.id === state.topic) ?? null, visible, shelf, ended: state.ended, kept: state.kept };
}
var newsAt = (c) => Math.max(c.promotedAt ?? -Infinity, c.changedAt ?? -Infinity, c.revisedAt ?? -Infinity, c.needs ? c.createdAt : -Infinity);
function readContext(state, opts = {}) {
  const t = opts.t ?? state.at;
  const since = opts.since ?? (state.reads.filter((r) => r <= t).pop() ?? -Infinity);
  const { visible, topic } = contextBoard(state, t);
  const cards = visible.filter((c) => c.claim != null).map((c) => {
    const kind = cardKind(c);
    if (c.needs) return { id: c.id, kind, ask: c.text, actions: [...c.needs.actions], from: c.support.map((x) => x.role)[0] ?? null, heard: isHeard(c) };
    const out = { id: c.id, kind, slot: c.question, claim: c.text, confidence: c.confidence, backers: c.support.map((x) => x.role), verified: c.verified, heard: isHeard(c) };
    if (kind === "changed") out.was = c.history[c.history.length - 1]?.text ?? null;
    return out;
  });
  const open = visible.filter((c) => c.claim == null).map((c) => ({ id: c.id, slot: c.question, working: c.working.map((w) => w.role) }));
  const pending = state.interrupts.filter((i) => {
    const c = state.cards.find((x) => x.id === i.card);
    return c && cardKind(c) === "changed" && visible.includes(c);
  }).pop();
  return {
    topic: topic?.title ?? null,
    cards,
    open,
    new_since_last_read: visible.filter((c) => newsAt(c) > since).map((c) => c.id),
    interrupt: pending ? { card: pending.card, say: pending.say } : null
  };
}
function contextTimeline(events = [], opts = {}) {
  const sorted = events.map((e, i) => [e, i]).sort((a, b) => (a[0].at ?? 0) - (b[0].at ?? 0) || a[1] - b[1]).map((x) => x[0]);
  const init = contextInit(opts);
  const snaps = [{ at: -Infinity, state: init }];
  const tl = {
    opts,
    snaps,
    events: [],
    append(ev) {
      const last = snaps[snaps.length - 1];
      const next = contextReduce(last.state, ev);
      const at = Number(ev.at ?? 0);
      if (last.at === at) last.state = next;
      else snaps.push({ at, state: next });
      tl.events.push(ev);
      return tl;
    },
    /** Index of the newest snapshot at or before t. */
    index(t) {
      let lo = 0;
      let hi = snaps.length - 1;
      while (lo < hi) {
        const mid = lo + hi + 1 >> 1;
        if (snaps[mid].at <= t) lo = mid;
        else hi = mid - 1;
      }
      return lo;
    },
    at(t) {
      return snaps[tl.index(t)].state;
    }
  };
  for (const e of sorted) tl.append(e);
  return tl;
}

// src/contextView.js
var CB_LAYOUT = Object.freeze({
  phone: { open: 44, conclusion: 64, changed: 84, needs: 72, gap: 8, fly: [-26, -86], cap: 4 },
  wide: { open: 50, conclusion: 76, changed: 98, needs: 84, gap: 10, fly: [-150, -28], cap: 5 }
});
var FLY_S = 0.62;
var SVG = (body2) => `<svg class="lk-glyph" viewBox="0 0 14 14" aria-hidden="true">${body2}</svg>`;
var CHECK2 = (k) => `<svg class="lk-cb-check" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.2 6.4l2.4 2.4l5.2-5.6" pathLength="1" stroke-dasharray="${n2(k)} 1"/></svg>`;
var CHEV = SVG('<path d="M3.5 5.2L7 8.7l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>');
var NOTE = SVG('<rect x="3" y="2.2" width="8" height="9.6" rx="1.4" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5 5.2h4M5 7.4h4M5 9.4h2.4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>');
function kindStep(c, t) {
  const steps = [["open", c.createdAt]];
  if (c.needs) return { kind: cardKind(c), prev: null, at: c.createdAt };
  if (c.promotedAt != null && c.promotedAt <= t) steps.push(["conclusion", c.promotedAt]);
  if (c.changedAt != null && c.changedAt <= t) steps.push(["changed", c.changedAt]);
  if (c.changedAt != null && c.heardAt != null && c.heardAt > c.changedAt && c.heardAt <= t) steps.push(["conclusion", c.heardAt]);
  const last = steps[steps.length - 1];
  const prev = steps.length > 1 ? steps[steps.length - 2][0] : null;
  return { kind: last[0], prev, at: last[1] };
}
function layoutOf(state, at, L2) {
  const b = contextBoard(state, at, { cap: L2.cap });
  let y = 0;
  const items = /* @__PURE__ */ new Map();
  for (const c of b.visible) {
    const h = L2[cardKind(c)] ?? L2.conclusion;
    items.set(c.id, { y, h, op: 1, s: 1 });
    y += h + L2.gap;
  }
  return { items, total: Math.max(0, y - L2.gap), shelved: new Set(state.cards.filter((c) => c.shelvedAt != null).map((c) => c.id)), ended: state.ended != null };
}
function blend(from, to, dt, ease, reduce) {
  const e = reduce ? 1 : io(clamp01(dt / ease));
  const out = /* @__PURE__ */ new Map();
  for (const [id, p] of to.items) {
    const f = from.get(id);
    if (f) out.set(id, { y: f.y + (p.y - f.y) * e, h: f.h + (p.h - f.h) * e, op: f.op + (1 - f.op) * e, s: f.s + (1 - f.s) * e });
    else out.set(id, { y: p.y, h: p.h * e, op: clamp01((e - 0.3) / 0.7), s: 1, enter: true });
  }
  const leaving = [...from].filter(([id, f]) => !to.items.has(id) && f.op > 3e-3).sort((a, b) => a[1].y - b[1].y);
  leaving.forEach(([id, f], i) => {
    const ei = reduce ? 1 : io(clamp01((dt - 0.06 * i) / ease));
    const drift = to.shelved.has(id) ? 18 : 8;
    out.set(id, { y: f.y + drift * ei, h: f.h, op: f.op * (1 - ei), s: f.s - 0.03 * ei, leave: true });
  });
  return out;
}
var memo2 = /* @__PURE__ */ new WeakMap();
function positions(tl, t, L2, name, ease, reduce) {
  let m = memo2.get(tl);
  if (!m) memo2.set(tl, m = {});
  const key2 = `${name}:${ease}:${reduce ? 1 : 0}`;
  if (!m[key2] || m[key2].n !== tl.snaps.length) m[key2] = { n: tl.snaps.length, starts: [/* @__PURE__ */ new Map()], layouts: [] };
  const c = m[key2];
  const lay = (k2) => {
    var _a;
    return (_a = c.layouts)[k2] ?? (_a[k2] = layoutOf(tl.snaps[k2].state, tl.snaps[k2].at, L2));
  };
  const k = tl.index(t);
  for (let i = c.starts.length; i <= k; i++) {
    const prevAt = tl.snaps[i - 1].at;
    const dt = tl.snaps[i].at - (Number.isFinite(prevAt) ? prevAt : tl.snaps[i].at - 99);
    c.starts[i] = i === 1 ? /* @__PURE__ */ new Map() : blend(c.starts[i - 1], lay(i - 1), dt, ease, reduce);
  }
  if (k === 0) return /* @__PURE__ */ new Map();
  return blend(c.starts[k], lay(k), t - tl.snaps[k].at, ease, reduce);
}
function shownConfidence(c, t, flyAt, reduce) {
  if (c.confidence == null) return null;
  const landed = c.support.filter((s, i) => reduce || t >= flyAt(s, i) + FLY_S);
  if (!landed.length) return null;
  const conf = (list) => list.length === c.support.length ? c.confidence : combineConfidence(list.map((s) => s.confidence), list.some((s) => s.verified));
  const n3 = landed.length;
  const target2 = conf(landed);
  const prev = n3 > 1 ? conf(landed.slice(0, -1)) : target2 * 0.6;
  const lastAt = flyAt(landed[n3 - 1], c.support.indexOf(landed[n3 - 1])) + FLY_S;
  const k = reduce ? 1 : io(clamp01((t - lastAt) / 0.44));
  return prev + (target2 - prev) * k;
}
function dotsHtml(c, t, th, L2, reduce, flyAt) {
  const out = [];
  c.support.forEach((s, i) => {
    const col = roleTint(th, s.role);
    const at = flyAt(s, i);
    const k = reduce ? 1 : clamp01((t - at) / FLY_S);
    if (k <= 0) return;
    const style = [`--lk-dc:${col}`];
    let cls = "lk-cb-dot";
    if (k < 1) {
      const nat = Boolean(th.jarvis?.native);
      const cl = CLAY.small;
      const sp = springTo(k * FLY_S, cl.w, cl.z, cl.v0);
      const e = nat ? sp + (1 - sp) * io(clamp01((k - 0.8) / 0.2)) : io(k);
      const [fx, fy] = L2.fly;
      style.push(`--lk-fx:${fx}px`, `--lk-fy:${fy}px`, `--lk-r:${n2(1 - e)}`, `--lk-arc:${n2((nat ? 18 : 26) * Math.sin(Math.PI * clamp01(e)))}px`, `--lk-s:${n2(1.5 - 0.5 * clamp01(e))}`, `opacity:${n2(0.35 + 0.65 * Math.min(1, k * 3))}`);
      if (nat) style.push(`--lk-sx:${n2(1 + 0.45 * Math.pow(1 - clamp01(k * FLY_S / 0.5), 1.5))}`);
      cls += " lk-cb-fly";
    } else {
      const land = reduce ? 1 : clamp01((t - at - FLY_S) / 0.6);
      if (land < 1) {
        style.push(`--lk-ring:${n2(land)}`);
        cls += " lk-cb-landed";
      }
    }
    out.push(`<i class="${cls}"${k < 1 ? ` data-from="${esc(s.lane)}"` : ""} title="${esc(String(s.role).toUpperCase())}${s.label ? ` \xB7 ${esc(s.label)}` : ""}${s.verified ? " \xB7 verified" : ""}" style="${style.join(";")}"></i>`);
  });
  return out.join("");
}
function workDots(c, t, th, reduce) {
  return c.working.map((w, i) => {
    const op = reduce ? 0.9 : 0.35 + 0.65 * Math.max(0, Math.sin(t * 5.2 - i * 1.1));
    const inK = reduce ? 1 : io(clamp01((t - w.at) / 0.44));
    return `<i class="lk-cb-wdot" style="--lk-dc:${roleTint(th, w.role)};opacity:${n2(op * inK)};transform:scale(${n2(0.4 + 0.6 * inK)})"></i>`;
  }).join("");
}
function openLine(c) {
  const lead = [...c.working].sort((a, b) => LEAD_ORDER.indexOf(a.role) - LEAD_ORDER.indexOf(b.role))[0];
  if (!lead) return `${c.label} \xB7 lanes starting`;
  return `${c.label} \xB7 ${lead.label ?? String(lead.role)} checking`;
}
function cardInner(c, kind, t, th, L2, o, flyAt) {
  const reduce = o.reduce;
  const heard = isHeard(c);
  const hk = c.heardAt != null && heard ? reduce ? 0 : 1 - io(clamp01((t - c.heardAt) / 0.44)) : 1;
  const mark = hk > 0.01 && kind !== "open" ? `<i class="lk-cb-new" title="not heard yet" style="transform:scale(${n2(hk)});opacity:${n2(hk)};width:${n2(6 * hk)}px;margin-right:${n2(7 * hk)}px"></i>` : "";
  if (kind === "open") {
    return `<div class="lk-cb-row lk-cb-open-row"><span class="lk-cb-spin" aria-hidden="true">${workDots(c, t, th, reduce) || '<i class="lk-cb-wdot" style="opacity:0.4"></i>'}</span><span class="lk-cb-line">${esc(openLine(c))}</span></div>`;
  }
  const conf = shownConfidence(c, t, flyAt, reduce);
  const confHtml = conf != null && !c.needs ? `<span class="lk-cb-conf">${Math.round(conf * 100)}%</span>` : "";
  const verified = c.verified && !c.needs;
  const vAt = verified ? Math.min(...c.support.filter((s) => s.verified).map((s) => flyAt(s, c.support.indexOf(s)) + FLY_S)) : null;
  const vk = verified ? reduce ? 1 : clamp01((t - vAt) / 0.4) : 0;
  const check = verified && vk > 0 ? `<span class="lk-cb-verified" title="verified" style="opacity:${n2(Math.min(1, vk * 2))}">${CHECK2(vk)}</span>` : "";
  const tag = kind === "needs" ? "NEEDS YOU" : kind === "changed" ? "CHANGED" : String(c.tag ?? c.label ?? "").toUpperCase();
  const dots2 = c.needs ? "" : `<span class="lk-cb-dots">${dotsHtml(c, t, th, L2, reduce, flyAt)}</span>`;
  const head2 = `<div class="lk-cb-row lk-cb-head">${mark}<span class="lk-cb-tag">${esc(tag)}</span><span class="lk-cb-end">${check}${dots2}${confHtml}</span></div>`;
  if (kind === "needs") {
    const acts = (c.needs.actions ?? []).map((a, i) => `<button type="button" class="lk-cb-act${i === 0 ? " lk-cb-primary" : ""}" data-lk-act="${esc(a)}">${esc(a)}</button>`).join("");
    return head2 + `<div class="lk-cb-row lk-cb-ask"><span class="lk-cb-claim">${esc(c.text)}</span><span class="lk-cb-acts">${acts}</span></div>`;
  }
  const swapAt = c.changedAt ?? c.revisedAt;
  const sk = swapAt != null && !reduce ? io(clamp01((t - swapAt) / 0.44)) : 1;
  const old = c.history[c.history.length - 1];
  let claim = `<span class="lk-cb-claim">${esc(c.text)}</span>`;
  if (sk < 1 && old) claim = `<span class="lk-cb-swap"><span class="lk-cb-claim" style="opacity:${n2(1 - sk)};transform:translateY(${n2(-6 * sk)}px)">${esc(old.text)}</span><span class="lk-cb-claim" style="opacity:${n2(sk)};transform:translateY(${n2(6 * (1 - sk))}px)">${esc(c.text)}</span></span>`;
  let body2 = `<div class="lk-cb-row lk-cb-body">${claim}</div>`;
  if (o.wide && c.detail) body2 += `<div class="lk-cb-row lk-cb-detail">${esc(c.detail)}</div>`;
  if (kind === "changed" && old) {
    const strike = reduce ? 100 : Math.round(io(clamp01((t - c.changedAt - 0.2) / 0.5)) * 100);
    body2 += `<div class="lk-cb-row lk-cb-was"><span class="lk-cb-was-tag">WAS</span><s style="--lk-strike:${strike}%">${esc(old.text)}</s></div>`;
  }
  return head2 + body2;
}
function renderContextBoard(view, t, o = {}) {
  const th = theme(o.theme);
  const tl = view?.context;
  const ease = th.motion?.ease ?? 0.44;
  const name = o.wide ? "wide" : "phone";
  const L2 = CB_LAYOUT[name];
  if (!tl) return `<section class="lk-cb" data-lk-cb="${name}"><header class="lk-head"><span class="lk-micro">CONTEXT</span></header></section>`;
  const state = tl.at(t);
  const board = contextBoard(state, t, { cap: L2.cap });
  const pos = positions(tl, t, L2, name, ease, o.reduce);
  const flyAt = (c) => (s, i) => Math.max(s.at, c.promotedAt ?? s.at) + (c.promotedAt != null && s.at <= c.promotedAt ? i * 0.16 : 0);
  const byId = (id) => state.cards.find((c) => c.id === id);
  const cards = [];
  let bottom = 0;
  for (const [id, p] of pos) {
    const c = byId(id);
    if (!c || p.op <= 3e-3) continue;
    const ks = kindStep(c, t);
    const kr = o.reduce || ks.prev == null ? 1 : clamp01((t - ks.at) / ease);
    const fa = flyAt(c);
    let inner = cardInner(c, ks.kind, t, th, L2, o, fa);
    if (kr < 1) {
      const old = c.history[c.history.length - 1];
      const was = ks.kind === "changed" && old ? { ...c, text: old.text, support: old.support, confidence: old.confidence, changedAt: null, revisedAt: null, history: c.history.slice(0, -1) } : c;
      const outK = 1 - io(clamp01(kr / 0.5));
      const inK = io(clamp01((kr - 0.3) / 0.7));
      inner = `<div class="lk-cb-x" style="opacity:${n2(outK)}">${cardInner(was, ks.prev, t, th, L2, { ...o, reduce: true }, fa)}</div><div class="lk-cb-x lk-cb-x-in" style="opacity:${n2(inK)};transform:translateY(${n2(4 * (1 - inK))}px)">${inner}</div>`;
    }
    const kind = ks.kind;
    const styles = [`top:${n2(p.y)}px`, `height:${n2(p.h)}px`, `opacity:${n2(p.op)}`];
    if (p.s !== 1) styles.push(`transform:scale(${n2(p.s)})`);
    const flash = c.changedAt != null && !o.reduce ? 1 - clamp01((t - c.changedAt) / 1.6) : 0;
    if (flash > 0) styles.push(`--lk-hl:${n2(flash)}`);
    const glow = c.promotedAt != null && !o.reduce && !c.needs ? 1 - clamp01((t - c.promotedAt) / 0.9) : 0;
    if (glow > 0 && flash <= 0) styles.push(`--lk-glow:${n2(glow)}`);
    const pin = c.needs && !o.reduce ? 1 - clamp01((t - c.createdAt) / 0.9) : 0;
    if (pin > 0) styles.push(`--lk-glow:${n2(pin)}`);
    const speaking = c.speakingAt != null && c.speakingAt <= t && !isHeard(c);
    if (speaking) styles.push(`--lk-say:${n2(o.reduce ? 1 : 0.55 + 0.45 * Math.sin((t - c.speakingAt) * 3.4) ** 2)}`);
    if (th.jarvis?.native) {
      const ph = 0.6 * t / (2 * Math.PI);
      styles.push(`--jv-ph:${n2(ph - Math.floor(ph))}`, `--jv-br:${o.reduce ? 0 : n2(Math.sin(0.6 * t))}`);
    }
    cards.push(`<li class="lk-cb-card${flash > 0 ? " lk-cb-hl" : ""}${glow > 0 || pin > 0 ? " lk-cb-glow" : ""}${speaking ? " lk-cb-say" : ""}" data-kind="${kind}" data-card="${esc(c.id)}" data-heard="${isHeard(c)}"${p.leave ? " data-leaving" : ""} style="${styles.join(";")}">${inner}</li>`);
    if (!p.leave) bottom = Math.max(bottom, p.y + p.h);
  }
  const shelf = board.shelf.map((sh) => {
    const age = t - sh.at;
    const inK = o.reduce ? 1 : io(clamp01((age - 0.45) / ease));
    const fade = 1 - 0.55 * clamp01(age / state.fadeAfter);
    const outK = o.reduce ? 1 : 1 - io(clamp01((age - state.fadeAfter + ease) / ease));
    const n3 = sh.cards.length;
    const bits = [`${n3} card${n3 === 1 ? "" : "s"}`, sh.waiting ? `${sh.waiting} waiting on you` : ""].filter(Boolean).join(" \xB7 ");
    return `<li class="lk-cb-shelf-row" style="opacity:${n2(inK * fade * outK)};max-height:${n2(40 * inK)}px;transform:translateY(${n2((1 - inK) * -8)}px)"><span class="lk-cb-tag">EARLIER</span><span class="lk-cb-shelf-title">${esc(sh.title)}</span><span class="lk-cb-shelf-sum">${esc(bits)}</span>${sh.waiting ? '<i class="lk-cb-wait"></i>' : ""}<span class="lk-cb-chev">${CHEV}</span></li>`;
  }).join("");
  const topics = state.topics;
  const cur = topics[topics.length - 1];
  const prevT = topics.length > 1 ? topics[topics.length - 2] : null;
  const tk = cur && prevT && !o.reduce ? io(clamp01((t - cur.at) / ease)) : 1;
  const tOut = 1 - Math.min(1, 2 * tk);
  const tIn = Math.max(0, 2 * tk - 1);
  const title = cur ? tk < 1 ? `<span class="lk-cb-topic lk-xfade"><span style="opacity:${n2(tOut)};transform:translateY(${n2(-5 * (1 - tOut))}px)">${esc(prevT.title)}</span><span style="opacity:${n2(tIn)};transform:translateY(${n2(5 * (1 - tIn))}px)">${esc(cur.title)}</span></span>` : `<span class="lk-cb-topic"><span>${esc(cur.title)}</span></span>` : "";
  const unheard = board.visible.filter((c) => c.claim != null && !isHeard(c) && cardKind(c) !== "open").length;
  const count = state.ended == null && unheard ? `<span class="lk-cb-count"><i class="lk-cb-new"></i>${unheard} new</span>` : '<span class="lk-cb-count"></span>';
  let toast = "";
  if (state.kept?.topics.length) {
    const k = o.reduce ? 1 : io(clamp01((t - state.kept.at - 0.35) / ease));
    const what = state.kept.topics.map((x) => x.title).join(" + ");
    const n3 = state.kept.topics.reduce((a, x) => a + x.cards.length, 0);
    toast = `<div class="lk-cb-toast" role="status" style="opacity:${n2(k)};transform:translate(-50%,${n2(14 * (1 - k))}px)"><span class="lk-cb-toast-ic">${NOTE}</span><span class="lk-cb-toast-main">Kept to notes</span><span class="lk-cb-toast-sum">${esc(what)} \xB7 ${n3} card${n3 === 1 ? "" : "s"}</span></div>`;
  } else if (state.ended != null) {
    const k = o.reduce ? 1 : io(clamp01((t - state.ended - 0.35) / ease));
    toast = `<div class="lk-cb-toast lk-cb-toast-quiet" role="status" style="opacity:${n2(k)};transform:translate(-50%,${n2(14 * (1 - k))}px)"><span class="lk-cb-toast-main">${state.kept ? "Nothing to keep on this topic" : "Board cleared"}</span></div>`;
  }
  const empty = !cards.length && !shelf && !toast ? `<li class="lk-cb-empty">Conclusions land here, one per question.</li>` : "";
  const dev = o.wide && !o.noDev ? renderVoiceSees(state, t, { ...o, tl }) : "";
  return `<section class="lk-cb" data-lk-cb="${name}" aria-label="Context board"><header class="lk-head"><span class="lk-micro">CONTEXT</span>${title}${count}</header><ol class="lk-cb-stack" style="--lk-cb-h:${n2(bottom)}px">${cards.join("")}${empty}</ol><ol class="lk-cb-shelf">${shelf}</ol>${toast}</section>${dev}`;
}
function compactJson(obj) {
  const one = (v) => JSON.stringify(v).replace(/","/g, '", "').replace(/":/g, '": ').replace(/,"/g, ', "');
  const lines = Object.entries(obj).map(([k, v]) => {
    if (Array.isArray(v) && v.length && typeof v[0] === "object") return `  "${k}": [
${v.map((x) => `    ${one(x)}`).join(",\n")}
  ]`;
    return `  "${k}": ${one(v)}`;
  });
  return `{
${lines.join(",\n")}
}`;
}
function tintJson(obj, fresh = /* @__PURE__ */ new Set()) {
  const json = compactJson(obj);
  return esc(json).replace(/(&quot;[a-z_]+&quot;)(: )/g, '<span class="lk-j-k">$1</span>$2').replace(/(&quot;id&quot;<\/span>: )&quot;([a-z0-9-]+)&quot;/g, (m, k, id) => `${k}<span class="lk-j-s${fresh.has(id) ? " lk-j-fresh" : ""}">&quot;${id}&quot;</span>`).replace(/(<\/span>: )(-?\d+(\.\d+)?|true|false|null)(?=[,}\]\n]|$)/g, '$1<span class="lk-j-n">$2</span>');
}
function readoutParts(read) {
  const lines = tintJson(read, new Set(read.new_since_last_read)).split("\n").map((l) => {
    const ind = l.length - l.trimStart().length;
    return `<span class="lk-j-l" style="padding-left:${ind + 2}ch">${l.trimStart()}</span>`;
  }).join("");
  const n3 = read.cards.length;
  return { lines, sum: `${n3} card${n3 === 1 ? "" : "s"} \xB7 ${read.open.length} open` };
}
var vsMemo = /* @__PURE__ */ new WeakMap();
function readoutStep(tl, t) {
  let m = vsMemo.get(tl);
  if (!m || m.n !== tl.snaps.length) vsMemo.set(tl, m = { n: tl.snaps.length, parts: [], start: [] });
  const at = (k2) => Number.isFinite(tl.snaps[k2].at) ? tl.snaps[k2].at : 0;
  const part = (k2) => {
    var _a;
    return (_a = m.parts)[k2] ?? (_a[k2] = readoutParts(readContext(tl.snaps[k2].state, { t: at(k2) })));
  };
  const same = (a, b) => a.lines === b.lines && a.sum === b.sum;
  const k = tl.index(t);
  if (m.start[k] == null) {
    let j2 = k;
    while (j2 > 0 && same(part(j2 - 1), part(k))) j2--;
    m.start[k] = j2;
  }
  const j = m.start[k];
  return { cur: part(k), prev: j > 0 ? part(j - 1) : null, at: at(j) };
}
function renderVoiceSees(state, t, o = {}) {
  const open = o.dev === true;
  const step = o.tl ? readoutStep(o.tl, t) : { cur: readoutParts(readContext(state, { t })), prev: null, at: -Infinity };
  const ease = theme(o.theme).motion?.ease ?? 0.44;
  const k = step.prev && !o.reduce ? io(clamp01((t - step.at) / ease)) : 1;
  const fade = (pick2, wrap2) => k >= 1 || pick2(step.prev) === pick2(step.cur) ? wrap2(pick2(step.cur), "") : wrap2(pick2(step.prev), ` style="opacity:${n2(1 - k)}"`) + wrap2(pick2(step.cur), ` style="opacity:${n2(k)}"`);
  const xf = k < 1 ? " lk-vs-xf" : "";
  const body2 = open ? `<pre class="lk-vs-json${xf}">${fade((p) => p.lines, (s, st) => `<span class="lk-vs-layer"${st}>${s}</span>`)}</pre>` : "";
  const sum = `<span class="lk-vs-sum${xf}">${fade((p) => p.sum, (s, st) => `<span${st}>${esc(s)}</span>`)}</span>`;
  return `<section class="lk-vs" data-open="${open}"><button type="button" class="lk-vs-head" data-lk-dev aria-expanded="${open}"><span class="lk-micro">WHAT THE VOICE SEES</span>${sum}<span class="lk-cb-chev" style="transform:rotate(${open ? 180 : 0}deg)">${CHEV}</span></button>${body2}</section>`;
}

// src/phone.js
var PHONE_MAX = 560;
var WORD = {
  idle: "Ready",
  listening: "Listening",
  speaking: "Speaking",
  thinking: "Thinking",
  working: "Working",
  dispatching: "Handing off",
  searching: "Searching",
  escalating: "Escalating",
  answered: "Speaking",
  verified: "Verified",
  council: "Deliberating",
  corrected: "Corrected",
  conflict: "Lanes disagree",
  "barge-in": "Interrupted",
  error: "Error"
};
var RETIRE_S3 = 0.9;
function shortLabel(lane) {
  let s = String(lane?.label ?? lane?.id ?? "");
  s = s.replace(/^Claude\s+/i, "").replace(/\s+Q\d+(_\w+)?$/i, "").replace(/\s+instant$/i, "");
  s = s.replace(/^(DeepSeek)\s+V[\d.]+\s+/i, "$1 ").replace(/^\w+\s+council$/i, "Council");
  return s;
}
var SVG2 = (body2) => `<svg class="lk-glyph" viewBox="0 0 14 14" aria-hidden="true">${body2}</svg>`;
var G = {
  check: SVG2('<path d="M3 7.4l2.6 2.6L11 4.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'),
  dot: SVG2('<circle cx="7" cy="7" r="3.4" fill="currentColor"/>'),
  draft: SVG2('<circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="7" cy="7" r="1.7" fill="currentColor"/>'),
  ring: SVG2('<circle cx="7" cy="7" r="3.6" fill="none" stroke="currentColor" stroke-width="1.5"/>'),
  redo: SVG2('<path d="M10.6 5.2A4.2 4.2 0 1 0 11.2 8.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M11.4 2.6v3h-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>'),
  cross: SVG2('<path d="M4 4l6 6M10 4l-6 6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'),
  slash: SVG2('<circle cx="7" cy="7" r="4.2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M4.2 9.8l5.6-5.6" stroke="currentColor" stroke-width="1.4"/>'),
  lock: SVG2('<rect x="3.2" y="6.4" width="7.6" height="5.4" rx="1.2" fill="currentColor"/><path d="M4.9 6.4V5a2.1 2.1 0 0 1 4.2 0v1.4" fill="none" stroke="currentColor" stroke-width="1.4"/>'),
  up: SVG2('<path d="M4.6 2.8h6.6v6.6M11 3L3.4 10.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>'),
  scale: SVG2('<path d="M7 2.4v9.2M3.4 11.6h7.2M2.4 4.4h9.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M2.4 4.6L1.2 7.6h2.4zM11.6 4.6l-1.2 3h2.4z" fill="currentColor"/>')
};
function dotsGlyph(t, reduce) {
  const op = (i) => reduce ? 0.8 : 0.3 + 0.7 * Math.max(0, Math.sin(t * 6.2 - i * 0.95));
  return SVG2([3, 7, 11].map((x, i) => `<circle cx="${x}" cy="7" r="1.5" fill="currentColor" opacity="${n2(op(i))}"/>`).join(""));
}
function laneGlyph(lane, t, th, reduce, board, backing) {
  const s = lane.state ?? "idle";
  if (s === "thinking") return { g: dotsGlyph(t, reduce), tone: th.accent, word: "thinking" };
  if (s === "retrying") return { g: G.redo, tone: th.warn, word: "retrying", spin: true };
  if (board === "v2" && ["answered", "verified", "corrected"].includes(s)) {
    return backing?.has(lane.id) ? { g: G.check, tone: th.ok, word: "on the board (backs a card)" } : { g: G.draft, tone: th.info, word: "draft (kept in the lane, not on the board)" };
  }
  if (s === "answered") return { g: G.dot, tone: th.info, word: "answered" };
  if (s === "verified") return { g: G.check, tone: th.ok, word: "verified" };
  if (s === "corrected") return { g: G.redo, tone: th.warn, word: "corrected" };
  if (s === "superseded") return { g: G.slash, tone: th.muted, word: "replaced" };
  if (s === "blocked") return { g: G.lock, tone: th.lock, word: "blocked by the privacy filter" };
  if (s === "timeout" || s === "failed" || s === "dead") return { g: G.cross, tone: th.bad, word: s === "timeout" ? "timed out" : s };
  if (s === "retired") return { g: G.check, tone: th.muted, word: "done" };
  return { g: G.ring, tone: th.muted, word: s };
}
function laneIn(lane, t, th, reduce) {
  let k = reduce ? 1 : eo(clamp01(laneSplit({ ...lane, retiredAt: null }, t, th.motion)));
  if (lane.retiredAt != null) {
    const exit = reduce ? t >= lane.retiredAt ? 0 : 1 : 1 - io(clamp01((t - lane.retiredAt - 0.5) / RETIRE_S3));
    k = Math.min(k, exit);
  }
  return k;
}
function councilStatus(view, t, reduce) {
  const fx = view?.fx ?? [];
  const starts = fx.filter((f) => f.kind === "council-start" && f.at <= t);
  const s = starts[starts.length - 1];
  if (!s) return null;
  const close = fx.find((f) => f.kind === "council-close" && f.at >= s.at && f.at <= t);
  const verdict = fx.find((f) => f.kind === "council-verdict" && f.at >= s.at && f.at <= t);
  const end = verdict ?? close;
  const k = (reduce ? 1 : io(clamp01((t - s.at) / 0.45))) * (end ? 1 - (reduce ? 1 : io(clamp01((t - end.at - 0.6) / 0.45))) : 1);
  if (k <= 3e-3) return null;
  const rounds = fx.filter((f) => f.kind === "council-round" && f.at >= s.at && f.at <= t);
  const last = rounds[rounds.length - 1];
  return { label: last ? `COUNCIL ${last.n}/${last.of ?? s.rounds ?? 3}` : "COUNCIL", k, seats: s.seats?.length ?? 3 };
}
function renderPhoneTop(view, t, o = {}) {
  const th = theme(o.theme);
  const call = view?.call ?? {};
  const state = call.state ?? "idle";
  const ease = th.motion?.ease ?? 0.44;
  const k = o.reduce || call.prev == null || call.at == null ? 1 : io(clamp01((t - call.at) / ease));
  const word = (s) => esc(WORD[s] ?? s);
  const st = k < 1 ? `<span class="lk-call-state lk-xfade"><span class="lk-cs" data-state="${esc(call.prev)}" style="opacity:${n2(1 - Math.min(1, 2 * k))}"><i></i>${word(call.prev)}</span><span class="lk-cs" data-state="${esc(state)}" style="opacity:${n2(Math.max(0, 2 * k - 1))}"><i></i>${word(state)}</span></span>` : `<span class="lk-call-state"><span class="lk-cs" data-state="${esc(state)}"><i></i>${word(state)}</span></span>`;
  const council = councilStatus(view, t, o.reduce);
  const cc = council ? `<span class="lk-council-chip" style="opacity:${n2(council.k)};transform:translateY(${n2((1 - council.k) * -4)}px)">${esc(council.label)}</span>` : "";
  const fx = view?.fx ?? [];
  const bump = [...fx].reverse().find((f) => f.kind === "bump" && f.at <= t);
  const flash = bump && !o.reduce ? 1 - clamp01((t - bump.at) / 0.9) : 0;
  const epoch = Number(view?.epoch ?? 0);
  let num = `${epoch}`;
  if (bump && !o.reduce && t - bump.at < ease) {
    const r = io((t - bump.at) / ease);
    num = `<span class="lk-roll"><span style="opacity:${n2(1 - r)};transform:translateY(${n2(-8 * r)}px)">${bump.from}</span><span style="opacity:${n2(r)};transform:translateY(${n2(8 * (1 - r))}px)">${epoch}</span></span>`;
  }
  const ep = `<span class="lk-epoch" title="Blackboard epoch: bumps on every barge-in"${flash > 0 ? ` style="--lk-flash:${n2(flash)}"` : ""}>EPOCH ${num}</span>`;
  return `<div class="lk-top" data-state="${esc(state)}">${st}<span class="lk-top-end">${cc}${ep}</span></div>`;
}
function renderPhoneCaption(view, t, o = {}) {
  const call = view?.call ?? {};
  const heardWps = (call.cps ?? 15) / 5.5;
  const heard = call.heard ? streamWords(call.heard, call.heardAt, t, o.reduce, heardWps).html : "";
  const saidS = call.said ? streamWords(call.said, call.saidAt, t, o.reduce, 15 / 5.5) : null;
  const said = saidS?.html ?? "";
  const voiceLead = Boolean(said) && (call.heardAt == null || (call.saidAt ?? 0) >= call.heardAt);
  if (!call.heard && !said) return '<div class="lk-caption lk-caption-empty"><p class="lk-cap-hint">Ask something. Helper lanes appear when the voice hands work off.</p></div>';
  const you = call.heard ? `<p class="lk-cap-you${voiceLead ? "" : " lk-cap-lead"}"><span class="lk-micro">YOU</span>${heard || "&nbsp;"}</p>` : "";
  const voice = said ? `<p class="lk-cap-voice${voiceLead ? " lk-cap-lead" : ""}"><span class="lk-micro">VOICE</span>${said}${saidS.done ? "" : '<span class="lk-caret"></span>'}</p>` : "";
  return `<div class="lk-caption" data-lead="${voiceLead ? "voice" : "you"}">${you}${voice}</div>`;
}
function renderLaneChips(view, t, o = {}) {
  const th = theme(o.theme);
  const lanes2 = view?.lanes ?? [];
  const ease = th.motion?.ease ?? 0.44;
  const focus = o.ui?.sheet ? o.ui.focus ?? null : null;
  const chips = [];
  const backing = o.board === "v2" && view?.context ? new Set(contextBoard(view.context.at(t), t, { cap: CB_LAYOUT.phone.cap }).visible.flatMap((c) => c.support.filter((s) => t >= s.at).map((s) => s.lane))) : null;
  for (const lane of lanes2) {
    const k = laneIn(lane, t, th, o.reduce);
    if (k <= 3e-3) continue;
    const c = laneHue(th, lane);
    const rc = roleTint(th, lane.role);
    const g = laneGlyph(lane, t, th, o.reduce, o.board, backing);
    const since = lane.stateAt != null && lane.prevState != null && !o.reduce ? (t - lane.stateAt) / (ease * 1.6) : 1;
    const flash = since >= 0 && since < 1 ? 1 - since : 0;
    const spin = g.spin && !o.reduce ? ` style="transform:rotate(${Math.round(t * 300 % 360)}deg)"` : "";
    const style = [`--lk-c:${c}`, `--lk-rc:${rc}`, `--lk-tone:${g.tone}`, `opacity:${n2(k)}`, `transform:scale(${n2(0.86 + 0.14 * k)})`];
    if (flash > 0) style.push(`--lk-flash:${n2(flash)}`);
    chips.push(`<button type="button" class="lk-chip${flash > 0 ? " lk-chip-flash" : ""}" data-lk-chip="${esc(lane.id)}" data-role="${esc(lane.role)}" data-state="${esc(lane.state ?? "idle")}" aria-pressed="${focus === lane.id}" title="${esc(String(lane.role).toUpperCase())} \xB7 ${esc(lane.label ?? lane.id)} \xB7 ${esc(g.word)}" style="${style.join(";")}">${jarvisNative(th) ? laneDotHtml(lane, view?.fx, t, th, o.reduce) : '<span class="lk-swatch" aria-hidden="true"><i></i></span>'}<span class="lk-chip-name">${esc(shortLabel(lane))}</span><span class="lk-chip-state" role="img" aria-label="${esc(g.word)}"><span class="lk-glyph-wrap"${spin}>${g.g}</span></span></button>`);
  }
  const title = `<header class="lk-dock-head"><span class="lk-micro">HELPER LANES</span>${chips.length ? `<span class="lk-count">${chips.length}</span>` : ""}</header>`;
  if (!chips.length) return `${title}<div class="lk-chips lk-chips-empty"><span class="lk-chips-note">${lanes2.length ? "All lanes done." : "No helper lanes yet."}</span></div>`;
  return `${title}<div class="lk-chips" role="group" aria-label="Helper lanes">${chips.join("")}</div>`;
}
function who2(author, lanes2) {
  const lane = lanes2.find((l) => l.id === author);
  return { lane: lane ?? { id: author, role: inferRole(author) }, role: lane?.role ?? inferRole(author, lane?.role) };
}
function statusGlyph(item, t, th, lanes2) {
  const sinceStatus = t - (item.statusAt + LAND);
  const shown = item.prevStatus && sinceStatus < 0 ? item.prevStatus : item.status;
  if (item.view === "blocked") return { g: G.lock, tone: th.lock, word: "not sent: privacy filter" };
  if (item.kind === "meta") return { g: G.up, tone: th.accent, word: `escalated to ${who2(item.to, lanes2).role}` };
  if (item.kind === "verdict") return { g: G.scale, tone: th.ok, word: "council verdict" };
  if (item.kind === "progress") return { g: G.check, tone: th.ok, word: "progress" };
  if (shown === "verified") return { g: G.check, tone: th.ok, word: `verified${item.verifiedBy ? ` by ${who2(item.verifiedBy, lanes2).role}` : ""}`, fresh: sinceStatus >= 0 && sinceStatus < 0.7 };
  if (shown === "corrected") return { g: G.redo, tone: th.warn, word: "correction" };
  return { g: G.ring, tone: th.muted, word: "draft" };
}
function knowItem(item, feed, lanes2, t, th, o, leave = 0) {
  const w = who2(item.author, lanes2);
  const c = laneHue(th, w.lane);
  const rc = roleTint(th, w.role);
  const ease = th.motion?.ease ?? 0.44;
  const at = item.at + (item.view === "current" ? LAND : 0);
  const hK = (o.reduce ? 1 : io(clamp01((t - at) / (ease * 0.8)))) * (1 - leave);
  const inK = (o.reduce ? 1 : io(clamp01((t - at - ease * 0.15) / (ease * 0.85)))) * (1 - Math.min(1, leave * 1.6));
  if (hK <= 3e-3) return "";
  const s = statusGlyph(item, t, th, lanes2);
  const conf = item.confidence != null && item.kind !== "progress" && item.view === "current" ? `<span class="lk-conf">${Math.round(item.confidence * 100)}%</span>` : "";
  const chain = item.view === "current" ? chainOf(feed, item) : [];
  let body2 = `<p class="lk-text">${esc(item.text)}</p>`;
  if (item.kind === "progress") {
    const steps = [...chainOf(feed, item), item];
    const prevP = steps.length > 1 ? steps[steps.length - 2].progress ?? 0 : 0;
    const pk = o.reduce ? 1 : io(clamp01((t - at) / ease));
    const p = prevP + ((item.progress ?? 0) - prevP) * pk;
    body2 = `<p class="lk-text">${esc(item.text)}</p><div class="lk-progress-row"><div class="lk-progress"><i style="width:${(p * 100).toFixed(1)}%"></i></div><span class="lk-conf">${steps.length} step${steps.length === 1 ? "" : "s"} \xB7 ${Math.round(p * 100)}%</span></div>`;
  }
  let was = "";
  if (chain.length && item.kind !== "progress") {
    const old = chain[chain.length - 1];
    const k = o.reduce ? 1 : clamp01((t - at) / ease);
    const strike = Math.round(io(clamp01(k * 1.6)) * 100);
    was = `<p class="lk-know-was" style="opacity:${n2(0.35 + 0.65 * io(clamp01((k - 0.2) / 0.8)))}"><span class="lk-was-tag">${esc(who2(old.author, lanes2).role.toUpperCase())} DRAFT</span><s style="--lk-strike:${strike}%">${esc(old.text)}</s></p>`;
  }
  const land = o.reduce ? 0 : 1 - clamp01((t - at) / 0.7);
  const styles = [`--lk-c:${c}`, `--lk-rc:${rc}`, `--lk-tone:${s.tone}`, `opacity:${n2(inK)}`];
  if (inK < 1) styles.push(`transform:translateY(${n2((1 - inK) * -10)}px)`);
  if (hK < 1) styles.push(`max-height:${(hK * 170).toFixed(1)}px`, "overflow:hidden", `margin-top:${(hK * 8).toFixed(1)}px`);
  if (land > 0) styles.push(`--lk-land:${n2(land)}`);
  const lab = String(w.lane.label ?? "") && shortLabel(w.lane).toLowerCase() !== String(w.role).toLowerCase() ? w.lane.label : "";
  return `<li class="lk-know-item${land > 0 ? " lk-landing" : ""}${s.fresh ? " lk-fresh" : ""}" data-view="${esc(item.view)}" data-kind="${esc(item.kind)}" data-status="${esc(item.status)}" data-author="${esc(item.author)}" style="${styles.join(";")}"><div class="lk-know-head"><i class="lk-dot"></i><span class="lk-role">${esc(w.role.toUpperCase())}</span>${lab ? `<span class="lk-author">${esc(shortLabel(w.lane))}</span>` : ""}<span class="lk-know-status" role="img" aria-label="${esc(s.word)}" title="${esc(s.word)}">${s.g}</span>${conf}</div>${body2}${was}</li>`;
}
function knowRows(feed, t, o = {}) {
  const items = feed?.items ?? [];
  const pending = (i) => {
    if (i.view !== "superseded" || o.reduce) return false;
    const by = items.find((x) => x.id != null && x.id === i.supersededBy);
    return by && t < by.at + LAND;
  };
  const rows = [];
  const ease = o.ease ?? 0.44;
  for (const i of items) {
    const view = pending(i) ? "current" : i.view;
    if (!o.reduce && (view === "superseded" || view === "stale")) {
      const by = view === "superseded" ? items.find((x) => x.id != null && x.id === i.supersededBy) : null;
      const goneAt = by ? by.at + LAND : i.viewAt ?? i.staleAt;
      if (goneAt != null && t >= goneAt && t - goneAt < ease) rows.push({ at: i.at + LAND, item: { ...i, view: "current" }, leave: io((t - goneAt) / ease) });
      continue;
    }
    if (!(view === "current" || view === "blocked")) continue;
    const visibleAt = i.at + (view === "current" ? LAND : 0);
    if (!o.reduce && t < visibleAt) continue;
    rows.push({ at: visibleAt, item: view === i.view ? i : { ...i, view } });
  }
  for (const b of feed?.bumps ?? []) {
    if (b.at > t && !o.reduce) continue;
    const stale = items.filter((i) => i.view === "stale" && i.epoch === b.epoch - 1).length;
    const refused = items.filter((i) => i.view === "dropped" && i.epoch === b.epoch - 1 && (o.reduce || i.at <= t)).length;
    rows.push({ at: b.at, bump: b, stale, refused });
  }
  return rows.sort((a, b) => b.at - a.at);
}
function renderKnowFeed(feed, t, o = {}) {
  const th = theme(o.theme);
  const lanes2 = o.lanes ?? [];
  const ease = th.motion?.ease ?? 0.44;
  const rows = knowRows(feed, t, { ...o, ease });
  const html = rows.map((r) => {
    if (!r.bump) return knowItem(r.item, feed, lanes2, t, th, o, r.leave ?? 0);
    const k = o.reduce ? 1 : eo(clamp01((t - r.bump.at) / ease));
    const bits = [r.stale ? `${r.stale} cancelled` : "", r.refused ? `${r.refused} refused` : ""].filter(Boolean).join(" \xB7 ");
    const grow = k < 1 ? `;max-height:${(k * 40).toFixed(1)}px;overflow:hidden;margin-top:${(k * 11).toFixed(1)}px` : "";
    const wait = r === rows[0] && !o.reduce ? `<li class="lk-know-wait" style="opacity:${n2(k)}${grow}">${dotsGlyph(t, o.reduce)}<span>Lanes are working on epoch ${r.bump.epoch}.</span></li>` : "";
    const bump = `<li class="lk-know-bump" title="${esc(bits.replace("refused", "late writes refused"))}" style="opacity:${n2(k)};--lk-grow:${n2(k)}${grow}"><span class="lk-bump-word">${esc(String(r.bump.reason ?? "barge-in").toUpperCase())} \u2192 EPOCH ${r.bump.epoch}</span>${bits ? `<span class="lk-bump-sum">${esc(bits)}</span>` : ""}</li>`;
    return wait + bump;
  }).join("");
  const current = rows.filter((r) => r.item && r.item.view === "current").length;
  return `<section class="lk-know" aria-label="What we know"><header class="lk-head"><span class="lk-micro">WHAT WE KNOW</span><span class="lk-count">${current ? `${current} current` : ""}</span></header><ol class="lk-know-list" tabindex="0" aria-label="Findings, newest first">${html || '<li class="lk-empty">Answers land here as lanes write them.</li>'}</ol></section>`;
}
function sheetOpen(ui, uiT, th, reduce) {
  if (!ui) return 0;
  const ease = (th.motion?.ease ?? 0.44) * 0.9;
  const k = reduce || ui.at == null || uiT == null ? 1 : io(clamp01((uiT - ui.at) / ease));
  return ui.sheet ? k : 1 - k;
}
function renderSheetPeek(view, t, o = {}) {
  const th = theme(o.theme);
  const feed = view?.feed ?? { items: [], bumps: [] };
  const items = feed.items.filter((i) => i.view !== "evicted" && (o.reduce || t >= i.at + (i.view === "current" || i.view === "superseded" ? LAND : 0)));
  const replaced = items.filter((i) => i.view === "superseded").length;
  const cancelled = items.filter((i) => i.view === "stale" || i.view === "dropped").length;
  const k = sheetOpen(o.ui, o.uiT, th, o.reduce);
  const focus = o.ui?.focus && k > 3e-3 ? (view?.lanes ?? []).find((l) => l.id === o.ui.focus) : null;
  const title = focus ? `${String(focus.role).toUpperCase()} lane` : "History";
  const extra = [replaced ? `${replaced} replaced` : "", cancelled ? `${cancelled} cancelled` : ""].filter(Boolean);
  const sum = focus ? esc(focus.label ?? focus.id) : extra.length ? extra.join(" \xB7 ") : `${items.length} write${items.length === 1 ? "" : "s"}`;
  return `<span class="lk-sheet-title">${esc(title)}</span><span class="lk-sheet-sum">${sum}</span><span class="lk-chev" aria-hidden="true" style="transform:rotate(${Math.round(180 * k)}deg)">${SVG2('<path d="M3.5 8.8L7 5.3l3.5 3.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>')}</span>`;
}
function renderSheetBody(view, t, o = {}) {
  const lanes2 = view?.lanes ?? [];
  const focus = o.ui?.focus ? lanes2.find((l) => l.id === o.ui.focus) : null;
  const opts = { ...o, lanes: lanes2 };
  if (focus) {
    const mine = { ...view.feed, items: (view.feed?.items ?? []).filter((i) => i.author === focus.id), bumps: [] };
    return `<section class="lk-sheet-lane"><ol class="lk-rows">${laneRow(focus, t, o, lanes2) || ""}</ol></section>` + renderBlackboardFeed(mine, t, { ...opts, max: 20 }).replace("BLACKBOARD", "WRITES");
  }
  return renderBlackboardFeed(view?.feed ?? { items: [], bumps: [] }, t, { ...opts, max: 40 }).replace("BLACKBOARD", "BOARD HISTORY") + renderLaneRail(view, t, o);
}
function phoneParts(view, t, o = {}) {
  const th = theme(o.theme);
  const opts = { ...o, theme: th };
  const k = sheetOpen(o.ui, o.uiT, th, o.reduce);
  return {
    top: renderPhoneTop(view, t, opts),
    orbit: renderLaneOrbit(view, t, { ...opts, compact: true, size: o.phoneSize ?? 216 }),
    caption: renderPhoneCaption(view, t, opts),
    chips: renderLaneChips(view, t, opts),
    know: o.board === "v2" && view?.context ? renderContextBoard(view, t, opts) : view?.feed ? renderKnowFeed(view.feed, t, { ...opts, lanes: view.lanes }) : "",
    peek: renderSheetPeek(view, t, opts),
    body: k > 3e-3 ? renderSheetBody(view, t, opts) : "",
    sheet: k
  };
}
var PHONE_SKELETON = '<div class="lk-phone"><div class="lk-top-host"></div><div class="lk-orbit-host"></div><div class="lk-caption-host"></div><div class="lk-know-host"></div><div class="lk-chips-host"></div></div><div class="lk-scrim" data-lk-scrim></div><section class="lk-sheet" aria-label="Details"><button type="button" class="lk-sheet-peek" data-lk-sheet aria-expanded="false"></button><div class="lk-sheet-body"></div></section>';
function renderPhonePanel(view, t, o = {}) {
  const th = theme(o.theme);
  const p = phoneParts(view, t, o);
  return `<div class="lk-root lk-panel" data-lk-theme="${th.name}" data-lk-layout="phone" style="--lk-sheet:${n2(p.sheet)}"><div class="lk-phone"><div class="lk-top-host">${p.top}</div><div class="lk-orbit-host">${p.orbit}</div><div class="lk-caption-host">${p.caption}</div><div class="lk-know-host">${p.know}</div><div class="lk-chips-host">${p.chips}</div></div><div class="lk-scrim" data-lk-scrim></div><section class="lk-sheet" aria-label="Details"${p.sheet > 0.5 ? " data-open" : ""}><button type="button" class="lk-sheet-peek" data-lk-sheet aria-expanded="${p.sheet > 0.5}">${p.peek}</button><div class="lk-sheet-body">${p.body}</div></section></div>`;
}

// src/panel.js
var CALL_WORD = {
  idle: "Ready",
  listening: "Listening",
  speaking: "Speaking",
  thinking: "Thinking",
  working: "Working",
  dispatching: "Handing off",
  searching: "Searching",
  escalating: "Escalating",
  answered: "Answering",
  verified: "Verified",
  council: "Council in session",
  corrected: "Corrected",
  conflict: "Lanes disagree",
  "barge-in": "Interrupted",
  error: "Error"
};
var SPEECH_CPS = 15;
function renderCallLine(view, t, o = {}) {
  const th = theme(o.theme);
  const call = view?.call ?? {};
  const state = call.state ?? "idle";
  const ease = th.motion?.ease ?? 0.44;
  const k = o.reduce || call.prev == null || call.at == null ? 1 : io(clamp01((t - call.at) / ease));
  const word = (s) => esc(CALL_WORD[s] ?? s);
  const stateHtml = k < 1 ? `<span class="lk-call-state lk-xfade"><span class="lk-cs" data-state="${esc(call.prev)}" style="opacity:${n2(1 - Math.min(1, 2 * k))}"><i></i>${word(call.prev)}</span><span class="lk-cs" data-state="${esc(state)}" style="opacity:${n2(Math.max(0, 2 * k - 1))}"><i></i>${word(state)}</span></span>` : `<span class="lk-call-state"><span class="lk-cs" data-state="${esc(state)}"><i></i>${word(state)}</span></span>`;
  const heardWps = (call.cps ?? SPEECH_CPS) / 5.5;
  const heard = call.heard ? streamWords(call.heard, call.heardAt, t, o.reduce, heardWps).html : "";
  const said = call.said ? streamWords(call.said, call.saidAt, t, o.reduce, SPEECH_CPS / 5.5).html : "";
  return `<div class="lk-call" data-state="${esc(state)}">${stateHtml}` + (heard ? `<p class="lk-heard"><span class="lk-micro">YOU</span>${heard}</p>` : "") + (said ? `<p class="lk-said"><span class="lk-micro">VOICE</span>${said}</p>` : "") + "</div>";
}
function panelParts(view, t, o = {}) {
  const th = theme(o.theme);
  const opts = { ...o, theme: th };
  const v2 = o.board === "v2" && view?.context;
  const railOpts = v2 ? { ...opts, noQuotes: true, topicAt: view.context.at(t).topics.at(-1)?.at ?? null } : opts;
  return {
    // v2 (wide): the orb is the hero (a larger sphere inside its rings, no unlabelled slate: the board is right there)
    orbit: renderLaneOrbit(view, t, v2 ? { ...opts, hero: true } : opts),
    call: renderCallLine(view, t, opts),
    rail: renderLaneRail(view, t, railOpts),
    // v2: the board sits under the lane rail (right column) with the 'What the voice sees' panel under it, so the
    // orb column and the board column are about as tall as each other.
    feed: v2 ? renderContextBoard(view, t, { ...opts, wide: true }) : view?.feed ? renderBlackboardFeed(view.feed, t, { ...opts, lanes: view.lanes }) : ""
  };
}
function renderLanesPanel(view, t, o = {}) {
  if (o.layout === "phone") return renderPhonePanel(view, t, o);
  const p = panelParts(view, t, o);
  const v2 = o.board === "v2" && view?.context ? ' data-lk-board="v2" data-lk-layout="wide"' : "";
  return `<div class="lk-root lk-panel" data-lk-theme="${theme(o.theme).name}"${v2}><div class="lk-grid"><div class="lk-stage"><div class="lk-orbit-host">${p.orbit}</div><div class="lk-call-host">${p.call}</div></div><div class="lk-rail-host">${p.rail}</div><div class="lk-feed-host">${p.feed}</div></div></div>`;
}

// src/board.js
var StaleEpoch = class extends Error {
};
function createBlackboard({ now = () => 0, limit = 8 } = {}) {
  let epoch = 0;
  let reason = null;
  let seq = 0;
  const entries = /* @__PURE__ */ new Map();
  let lanes2 = {};
  const models = {};
  const blocked = [];
  const dropped = [];
  let council = null;
  function write({ author, text, epoch: at, confidence = null, status = "draft", kind = "answer", supersedes = null, ...extra }) {
    if (!["draft", "verified", "corrected"].includes(status)) throw new Error(`unknown status: ${status}`);
    const body2 = String(text ?? "").trim();
    if (!body2) throw new Error("entry text must be non-empty");
    if (at < epoch) {
      dropped.push({ author, text: body2, epoch: at });
      throw new StaleEpoch(`epoch ${at} was cancelled (now ${epoch})`);
    }
    if (supersedes != null) {
      const old = entries.get(supersedes);
      if (!old || old.superseded_by != null) throw new Error("no current entry to supersede");
    }
    const id = ++seq;
    const t = now();
    const more = {};
    for (const k of ["to", "progress", "disputes", "seats", "rounds"]) if (extra[k] != null) more[k] = extra[k];
    entries.set(id, { id, epoch: at, author, kind, text: body2, confidence: confidence == null ? null : Math.max(0, Math.min(1, confidence)), status, supersedes, superseded_by: null, created: t, updated: t, ...more });
    if (supersedes != null) Object.assign(entries.get(supersedes), { superseded_by: id, updated: t });
    return id;
  }
  return {
    get epoch() {
      return epoch;
    },
    bump(why = "barge-in") {
      epoch += 1;
      reason = why;
      lanes2 = {};
      if (council && council.status !== "closed") council = { ...council, status: "closed" };
      return epoch;
    },
    write,
    /** write() that records a refused late write instead of throwing (Talk's note_result does this). */
    tryWrite(args) {
      try {
        return write(args);
      } catch (e) {
        if (e instanceof StaleEpoch) return null;
        throw e;
      }
    },
    verify(id, { author }) {
      const e = entries.get(id);
      if (!e || e.status !== "draft" || e.superseded_by != null || e.epoch < epoch) return false;
      Object.assign(e, { status: "verified", verified_by: author, updated: now() });
      return true;
    },
    correct(id, { author, text, confidence = null, kind, ...extra }) {
      const old = entries.get(id);
      if (!old || old.superseded_by != null) throw new Error("no current entry to correct");
      return write({ author, text, epoch: old.epoch, confidence, status: "corrected", kind: kind ?? old.kind, supersedes: id, ...extra });
    },
    setLane(author, state, { epoch: at }) {
      if (at < epoch) return false;
      lanes2 = { ...lanes2, [author]: state };
      return true;
    },
    /** Swap a lane's model (a retry on another provider). */
    rebind(author, model) {
      models[author] = model;
    },
    /** The privacy filter refused to send this lane the question. */
    block(author, reason2, { epoch: at }) {
      if (at < epoch) return false;
      blocked.push({ author, reason: reason2, epoch: at });
      lanes2 = { ...lanes2, [author]: "blocked" };
      return true;
    },
    /** Convene / advance / close a council. */
    convene({ id = "c1", topic, seats, rounds = 3 }) {
      council = { id, topic, seats, round: 0, rounds, status: "convening" };
    },
    round(n3) {
      if (council) council = { ...council, round: n3, status: "debating" };
    },
    verdict() {
      if (council) council = { ...council, status: "verdict" };
    },
    closeCouncil() {
      if (council) council = { ...council, status: "closed" };
    },
    /** Talk's read() shape, plus the optional extensions lanes-kit understands. */
    read() {
      const current = [...entries.values()].filter((e) => e.epoch === epoch && e.superseded_by == null).map((e) => ({ ...e }));
      const out = { epoch, entries: current.slice(-limit), lanes: { ...lanes2 }, ...reason ? { reason } : {}, dropped: dropped.map((d) => ({ ...d })) };
      if (Object.keys(models).length) out.models = { ...models };
      const bl = blocked.filter((b) => b.epoch === epoch);
      if (bl.length) out.blocked = bl.map((b) => ({ ...b }));
      if (council) out.council = { ...council, seats: council.seats ? [...council.seats] : [] };
      return out;
    },
    history(id) {
      const chain = [];
      let cur = id;
      while (cur != null && entries.has(cur)) {
        chain.push({ ...entries.get(cur) });
        cur = entries.get(cur).supersedes;
      }
      return chain.reverse();
    }
  };
}

// src/script.js
var cache2 = /* @__PURE__ */ new WeakMap();
function norm(read, cfg) {
  let m = cache2.get(read);
  if (!m) cache2.set(read, m = /* @__PURE__ */ new Map());
  if (!m.has(cfg)) m.set(cfg, normalize(read, cfg));
  return m.get(cfg);
}
var HOLD2 = /* @__PURE__ */ new Set(["timeout", "failed"]);
function deriveLanes(rs, cfg, t, feed) {
  if (!rs.length) return [];
  const norms = rs.map((r) => norm(r.read, cfg));
  const last = norms[norms.length - 1];
  const epoch = last.epoch;
  return last.lanes.filter((l) => l.since == null || l.since <= t).map((l) => {
    let firstSeen = null;
    let textAt = null;
    let state = null;
    let stateAt = null;
    let prevState = null;
    let label2 = null;
    let provider = null;
    let modelAt = null;
    let prevLabel = null;
    let prevProvider = null;
    let retiredAt = null;
    let holdFrom = null;
    const hold = [];
    for (let i = 0; i < rs.length; i++) {
      const x = norms[i].lanes.find((y) => y.id === l.id);
      if (!x) continue;
      const at = rs[i].at;
      if (firstSeen == null) firstSeen = at;
      if (x.text === l.text && l.text) {
        if (textAt == null) textAt = at;
      } else textAt = null;
      if (x.state !== state) {
        if (state != null) {
          prevState = state;
          stateAt = at;
        }
        if (HOLD2.has(x.state) && holdFrom == null) holdFrom = at;
        if (!HOLD2.has(x.state) && holdFrom != null) {
          hold.push([holdFrom, at]);
          holdFrom = null;
        }
        if (x.state === "retired" && retiredAt == null) retiredAt = at;
        state = x.state;
      }
      if (x.label !== label2) {
        if (label2 != null) {
          prevLabel = label2;
          prevProvider = provider;
          modelAt = at;
        }
        label2 = x.label;
        provider = x.provider;
      }
    }
    if (holdFrom != null) hold.push([holdFrom, null]);
    const since = l.since ?? firstSeen ?? 0;
    const out = { ...l, since, textAt, pulseAt: textAt, stateAt: stateAt ?? since, prevState, modelAt, prevLabel, prevProvider, hold, retiredAt };
    if (!l.text && feed) {
      const sup = supersededOf(feed, l.id);
      const supItem = sup && feed.items.find((i) => i.author === l.id && i.view === "superseded" && i.text === sup.text);
      if (sup && supItem && supItem.epoch === epoch) {
        out.superseded = sup;
        if (!["thinking", "failed", "timeout", "retrying", "blocked", "retired"].includes(l.state)) {
          out.prevState = out.state;
          out.state = "superseded";
          out.stateAt = sup.at;
        }
      }
    }
    return out;
  });
}
function callAt(track, t) {
  let call = { state: "idle", at: 0, prev: null };
  for (const [at, state, extra = {}] of track ?? []) {
    if (t < at) break;
    call = { ...call, ...extra, prev: call.state === state ? call.prev : call.state, at: call.state === state ? call.at : at, state };
  }
  return call;
}
function buildView(reads, cfg, t, extra = {}) {
  let k = reads.length;
  while (k > 0 && reads[k - 1].at > t) k--;
  const rs = reads.slice(0, k);
  const last = rs.length ? rs[rs.length - 1].read : { epoch: 0, entries: [], lanes: {} };
  const feed = feedFrom(rs, t);
  const fx = (extra.fx ?? fxFrom(rs)).filter((f) => f.at <= t);
  return {
    call: extra.call ?? { state: "idle", at: 0 },
    lanes: deriveLanes(rs, cfg, t, feed),
    epoch: Number(last.epoch ?? 0),
    feed,
    fx,
    council: last.council ?? null
  };
}
function createScenario(spec) {
  const cfg = spec.lanes;
  const ops = [...spec.ops].map((o, i) => [o[0], o[1], i]).sort((a, b) => a[0] - b[0] || a[2] - b[2]);
  let clock = 0;
  const board = createBlackboard({ now: () => clock, limit: spec.limit ?? 8 });
  const ids = {};
  const reads = [{ at: 0, read: board.read() }];
  for (const [at, op] of ops) {
    clock = at;
    op(board, ids);
    reads.push({ at, read: board.read() });
  }
  const fx = fxFrom(reads);
  const captions = spec.captions ?? [];
  return {
    id: spec.id,
    title: spec.title,
    blurb: spec.blurb ?? "",
    duration: spec.duration,
    theme: spec.theme ?? "talk",
    zoom: spec.zoom ?? null,
    lanes: cfg,
    moments: spec.moments ?? {},
    captions,
    reads,
    fx,
    viewAt(t) {
      const call = callAt(spec.call, t);
      return buildView(reads, cfg, t, { call, fx });
    },
    /** The beat caption at t, with the previous one for a crossfade: {text, at, prev}. */
    captionAt(t) {
      let cur = { text: "", at: 0, prev: "" };
      for (const [at, text] of captions) if (t >= at) cur = { text, at, prev: cur.text };
      return cur;
    }
  };
}

// src/aodl-data.js
var freeze = (o) => {
  if (o && typeof o === "object" && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) freeze(v);
  }
  return o;
};
var AODL_SOURCE = freeze({
  "repo": "kvnloo/aodl",
  "commit": "636f3883add07aa450f1ce37c0c749caf1fc32d8",
  "visualEncodingVersion": "2026-09-10.0",
  "irMapEncodingVersion": "2026-09-10.1",
  "hotlSpecVersion": "0.2",
  "files": [
    "encodings/visual.json",
    "encodings/ir-map.json",
    "encodings/topology-graphs.json"
  ]
});
var AODL_VISUAL = freeze({
  "schemaVersion": 2,
  "encodingVersion": "2026-09-10.0",
  "semantics": {
    "provider": "base hue family",
    "model": "core geometry and secondary spectral shift",
    "effort": "orbit count and energy amplitude",
    "topology": "declared coordination silhouette; IR mapping is required and never inferred from the drawing",
    "operatingMode": "temporal organization rune",
    "state": "motion cadence and explicit text",
    "economics": "bounded value-score perimeter; dashed when unmeasured"
  },
  "providers": {
    "openai": {
      "label": "OpenAI",
      "hue": "#54d7c2"
    },
    "anthropic": {
      "label": "Anthropic",
      "hue": "#e6b86f"
    },
    "xai": {
      "label": "xAI",
      "hue": "#d875ef"
    },
    "moonshot": {
      "label": "Moonshot",
      "hue": "#7f91ff"
    },
    "cursor": {
      "label": "Cursor",
      "hue": "#5ea9ff"
    },
    "fable": {
      "label": "Fable",
      "hue": "#ef7d63"
    },
    "multi": {
      "label": "Multi-provider",
      "hue": "#d9bd7a"
    },
    "unknown": {
      "label": "Unspecified",
      "hue": "#9ca39a"
    }
  },
  "models": {
    "codex": {
      "label": "Codex",
      "core": "lattice",
      "accent": "#54d7c2"
    },
    "codex-sol": {
      "label": "Codex Sol",
      "core": "lattice",
      "accent": "#f2c75f"
    },
    "claude-haiku": {
      "label": "Claude Haiku",
      "core": "facet",
      "accent": "#e6b86f"
    },
    "grok": {
      "label": "Grok",
      "core": "flare",
      "accent": "#ef5b45"
    },
    "grok-lite": {
      "label": "Grok Lite",
      "core": "flare",
      "accent": "#d875ef"
    },
    "kimi": {
      "label": "Kimi",
      "core": "crescent",
      "accent": "#7f91ff"
    },
    "fable": {
      "label": "Fable",
      "core": "prism",
      "accent": "#c56fe8"
    },
    "cursor": {
      "label": "Cursor",
      "core": "bracket",
      "accent": "#5ea9ff"
    },
    "multi": {
      "label": "Mixed models",
      "core": "linked",
      "accent": "#d9bd7a"
    },
    "unknown": {
      "label": "Unspecified",
      "core": "plain",
      "accent": "#9ca39a"
    }
  },
  "efforts": {
    "min": {
      "label": "Min",
      "orbits": 1,
      "energy": 0.35,
      "accent": "#92a198"
    },
    "standard": {
      "label": "Standard",
      "orbits": 2,
      "energy": 0.55,
      "accent": "#7ee3a0"
    },
    "high": {
      "label": "High",
      "orbits": 3,
      "energy": 0.78,
      "accent": "#68dfff"
    },
    "max": {
      "label": "Max",
      "orbits": 4,
      "energy": 1,
      "accent": "#ffd34c"
    },
    "unknown": {
      "label": "Unspecified",
      "orbits": 1,
      "energy": 0.2,
      "accent": "#9ca39a"
    }
  },
  "topologies": {
    "solo": {
      "label": "Solo",
      "description": "One agent owns the bounded task.",
      "pattern": "solo",
      "satellites": 0,
      "power": 0.16,
      "nodeAccent": "#7ee3a0"
    },
    "paired": {
      "label": "Paired",
      "description": "Two agents work in direct partnership.",
      "pattern": "paired",
      "satellites": 1,
      "power": 0.38,
      "nodeAccent": "#68dfff"
    },
    "council": {
      "label": "Council",
      "description": "Specialists advise a central synthesis decision.",
      "pattern": "council",
      "satellites": 4,
      "power": 0.72,
      "nodeAccent": "#cf78ef"
    },
    "hierarchy": {
      "label": "Hierarchy",
      "description": "A manager delegates down a branching tree.",
      "pattern": "hierarchy",
      "satellites": 6,
      "power": 0.64,
      "nodeAccent": "#68dfff"
    },
    "mesh": {
      "label": "Mesh",
      "description": "Peers exchange work directly with one another.",
      "pattern": "mesh",
      "satellites": 6,
      "power": 0.82,
      "nodeAccent": "#ef8a43"
    },
    "ring": {
      "label": "Ring",
      "description": "Information circulates through a closed peer loop.",
      "pattern": "ring",
      "satellites": 7,
      "power": 0.58,
      "nodeAccent": "#ef5b45"
    },
    "star": {
      "label": "Star",
      "description": "A central hub distributes tasks to independent spokes.",
      "pattern": "star",
      "satellites": 6,
      "power": 0.62,
      "nodeAccent": "#68dfff"
    },
    "swarm": {
      "label": "Swarm",
      "description": "A decentralized group coordinates through local signals.",
      "pattern": "swarm",
      "satellites": 7,
      "power": 1,
      "nodeAccent": "#ff4b2f"
    },
    "cluster": {
      "label": "Cluster",
      "description": "Semi-independent agent groups coordinate at their edges.",
      "pattern": "cluster",
      "satellites": 7,
      "power": 0.76,
      "nodeAccent": "#68dfff"
    },
    "parallel": {
      "label": "Parallel",
      "description": "A task fans out across simultaneous independent lanes.",
      "pattern": "parallel",
      "satellites": 4,
      "power": 0.7,
      "nodeAccent": "#68dfff"
    },
    "pipeline": {
      "label": "Pipeline",
      "description": "Specialists hand work forward in a fixed sequence.",
      "pattern": "pipeline",
      "satellites": 4,
      "power": 0.55,
      "nodeAccent": "#cf78ef"
    },
    "supervisor": {
      "label": "Supervisor",
      "description": "A supervisor observes peers and intervenes on exceptions.",
      "pattern": "supervisor",
      "satellites": 5,
      "power": 0.74,
      "nodeAccent": "#ef5b45"
    },
    "blackboard": {
      "label": "Blackboard",
      "description": "Agents coordinate by reading and writing shared memory.",
      "pattern": "blackboard",
      "satellites": 6,
      "power": 0.7,
      "nodeAccent": "#7ee3a0"
    },
    "marketplace": {
      "label": "Marketplace",
      "description": "Agents claim or bid for work around a shared queue.",
      "pattern": "marketplace",
      "satellites": 6,
      "power": 0.72,
      "nodeAccent": "#ef8a43"
    },
    "hybrid": {
      "label": "Hybrid",
      "description": "Multiple coordination patterns coexist in one system.",
      "pattern": "hybrid",
      "satellites": 7,
      "power": 0.88,
      "nodeAccent": "#7f91ff"
    },
    "unknown": {
      "label": "Unspecified",
      "description": "Coordination topology has not been declared.",
      "pattern": "unknown",
      "satellites": 0,
      "power": 0,
      "nodeAccent": "#9ca39a"
    }
  },
  "operatingModes": {
    "copilot": {
      "label": "Copilot",
      "marker": "link",
      "accent": "#7ee3a0",
      "motion": "paired_sync",
      "description": "Live paired work"
    },
    "overnight": {
      "label": "Overnight",
      "marker": "crescent",
      "accent": "#7f91ff",
      "motion": "slow_nocturne",
      "description": "Autonomous long-running harness"
    },
    "continuous": {
      "label": "Continuous",
      "marker": "cycle",
      "accent": "#54d7c2",
      "motion": "closed_cycle",
      "description": "Closed steady improvement cycle"
    },
    "tournament": {
      "label": "Tournament",
      "marker": "fork",
      "accent": "#cf78ef",
      "motion": "fork_alternation",
      "description": "Forked competitive variants"
    },
    "batch": {
      "label": "Batch",
      "marker": "stack",
      "accent": "#d9bd7a",
      "motion": "finite_scan",
      "description": "Bounded queued run"
    },
    "unknown": {
      "label": "Unspecified",
      "marker": "unknown",
      "accent": "#9ca39a",
      "motion": "none",
      "description": "Mode not declared"
    }
  },
  "runtimeStates": {
    "claimed": {
      "label": "Claimed",
      "marker": "hollow",
      "accent": "#d9bd7a"
    },
    "running": {
      "label": "Running",
      "marker": "flow",
      "accent": "#7ee3a0"
    },
    "paused": {
      "label": "Paused",
      "marker": "pause",
      "accent": "#9ca39a"
    },
    "stale": {
      "label": "Stale evidence",
      "marker": "expired",
      "accent": "#777e78"
    },
    "blocked": {
      "label": "Blocked",
      "marker": "contain",
      "accent": "#e8513a"
    },
    "unknown": {
      "label": "Unspecified",
      "marker": "unknown",
      "accent": "#9ca39a"
    }
  },
  "economics": {
    "valueScore": {
      "label": "Value score",
      "unit": "points",
      "minimum": 0,
      "maximum": 100
    },
    "tokenCost": {
      "label": "Token cost",
      "unit": "tokens",
      "minimum": 0
    }
  },
  "ownerRules": [
    {
      "prefix": "codex-sol",
      "provider": "openai",
      "model": "codex-sol",
      "effort": "unknown"
    },
    {
      "prefix": "codex",
      "provider": "openai",
      "model": "codex",
      "effort": "unknown"
    },
    {
      "prefix": "haiku",
      "provider": "anthropic",
      "model": "claude-haiku",
      "effort": "unknown"
    },
    {
      "prefix": "grok-lite",
      "provider": "xai",
      "model": "grok-lite",
      "effort": "unknown"
    },
    {
      "prefix": "grok",
      "provider": "xai",
      "model": "grok",
      "effort": "unknown"
    },
    {
      "prefix": "kimi",
      "provider": "moonshot",
      "model": "kimi",
      "effort": "unknown"
    },
    {
      "prefix": "fable",
      "provider": "fable",
      "model": "fable",
      "effort": "unknown"
    },
    {
      "prefix": "cursor",
      "provider": "cursor",
      "model": "cursor",
      "effort": "unknown"
    }
  ],
  "ownedBy": "kvnloo/aodl"
});
var AODL_IR_MAP = freeze({
  "schemaVersion": 1,
  "hotlSpecVersion": "0.2",
  "encodingVersion": "2026-09-10.1",
  "rule": "tau is partial. A visual channel or silhouette compiles only through this map. Unknown ids and not-inferred statuses are bot (fail closed).",
  "channels": {
    "provider": {
      "layer": "visual",
      "visual": "outer hue family",
      "hotl": null,
      "object": null,
      "compile": "none",
      "job": "Hue is not a node kind. Executor identity may be a label on V_t; it does not compile from color."
    },
    "model": {
      "layer": "visual",
      "visual": "core geometry",
      "hotl": null,
      "object": null,
      "compile": "none",
      "job": "Geometry is not a node kind. Model identity may be a label on V_t; it does not compile from shape."
    },
    "effort": {
      "layer": "visual",
      "visual": "orbit count + energy amplitude",
      "hotl": "constraints.budgets (declared)",
      "object": "Gamma_t",
      "compile": "declared-only",
      "job": "Orbits are not spend evidence. Effort is declared budget, never a receipt."
    },
    "topology": {
      "layer": "visual+ir",
      "visual": "coordination silhouette",
      "hotl": "policies.kinds + declared edges",
      "object": "Pi_t + E_t",
      "compile": "ir-map",
      "job": "Shape is a declared coordination class. Compile only through topologies[id]. Density of a drawing is not connectivity."
    },
    "operatingMode": {
      "layer": "visual",
      "visual": "temporal organization rune",
      "hotl": null,
      "object": null,
      "compile": "none",
      "job": "Not in HOTL 0.2. Copilot/overnight/tournament are visual runes, not policies.kinds."
    },
    "state": {
      "layer": "visual",
      "visual": "runtime cadence + marker",
      "hotl": null,
      "object": "S_t (observed)",
      "compile": "none",
      "job": "Cadence is not intent. Observed O_t is a different object from the document."
    },
    "economics": {
      "layer": "visual",
      "visual": "value-score perimeter; dashed when unmeasured",
      "hotl": "constraints.budgets (declared)",
      "object": "Gamma_t",
      "compile": "declared-only",
      "job": "Dashed = unmeasured. Never evidence of spend. Payment execution stays unsupported."
    }
  },
  "fromHotl": {
    "sequence": "pipeline",
    "fanout": "parallel",
    "reducer": "cluster",
    "recursion": "hierarchy",
    "auction": "marketplace",
    "human_gate": "supervisor",
    "retry": null,
    "blackboard": "blackboard"
  },
  "topologies": {
    "solo": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "sequence"
        ],
        "fanIn": "all"
      },
      "typicalNodes": [
        "executor"
      ],
      "typicalEdges": [],
      "example": null,
      "note": "One declared executor. No fan-out."
    },
    "paired": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "sequence"
        ],
        "fanIn": "all"
      },
      "typicalNodes": [
        "executor",
        "verifier"
      ],
      "typicalEdges": [
        "dependency",
        "critique",
        "verification"
      ],
      "example": null,
      "note": "Two agents in direct partnership. Verification is an edge, not implied by the second dot."
    },
    "council": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "fanout",
          "reducer"
        ],
        "fanIn": "quorum"
      },
      "typicalNodes": [
        "executor",
        "verifier"
      ],
      "typicalEdges": [
        "dependency",
        "critique"
      ],
      "example": null,
      "note": "Quorum fan-in must be declared. The ring is not consensus."
    },
    "hierarchy": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "recursion"
        ],
        "fanIn": "all",
        "dynamic": {
          "allowed": true,
          "maxChildren": "finite",
          "maxDepth": "finite"
        }
      },
      "typicalEdges": [
        "delegation"
      ],
      "example": "examples/valid/bounded-recursion.json",
      "note": "Delegation depth is finite. Unbounded spawn fails closed."
    },
    "mesh": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "fanout"
        ],
        "fanIn": "all"
      },
      "typicalEdges": [
        "message",
        "data"
      ],
      "example": null,
      "note": "Every peer edge must be declared. There is no HOTL kind named mesh."
    },
    "ring": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "sequence"
        ],
        "fanIn": "all"
      },
      "typicalEdges": [
        "message"
      ],
      "forbidden": [
        "dependency cycle"
      ],
      "example": null,
      "note": "Ring is a directed message circuit. Dependency cycles fail closed."
    },
    "star": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "fanout"
        ],
        "fanIn": "all"
      },
      "typicalEdges": [
        "allocation",
        "delegation"
      ],
      "example": null,
      "note": "Hub-and-spoke is declared allocation/delegation, not implied centrality."
    },
    "swarm": {
      "status": "not-inferred",
      "requires": [
        "policies.dynamic.allowed",
        "finite maxChildren",
        "finite maxDepth",
        "reserved budget"
      ],
      "doesNotImply": [
        "consensus",
        "intelligence",
        "mesh",
        "marketplace"
      ],
      "typicalEdges": [
        "message"
      ],
      "example": null,
      "note": "Swarm is a visual silhouette. IR is bounded dynamic spawn, not a node kind."
    },
    "cluster": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "fanout",
          "reducer"
        ],
        "fanIn": "reducer"
      },
      "typicalEdges": [
        "dependency",
        "message"
      ],
      "example": "examples/valid/fanout-fanin.json",
      "note": "Subgraphs coordinate only at declared edges."
    },
    "parallel": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "fanout"
        ],
        "fanIn": "all"
      },
      "typicalEdges": [
        "dependency"
      ],
      "example": "examples/valid/fanout-fanin.json"
    },
    "pipeline": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "sequence",
          "retry"
        ],
        "fanIn": "all"
      },
      "typicalEdges": [
        "dependency",
        "verification"
      ],
      "example": "examples/valid/pipeline.json"
    },
    "supervisor": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "human_gate"
        ],
        "fanIn": "all"
      },
      "typicalNodes": [
        "verifier",
        "humanGate"
      ],
      "typicalEdges": [
        "control",
        "observation"
      ],
      "example": null,
      "note": "Supervisor is control/observation + an explicit humanGate, not a health color."
    },
    "blackboard": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "sequence"
        ],
        "fanIn": "all"
      },
      "typicalNodes": [
        "memory",
        "stateStore"
      ],
      "typicalEdges": [
        "data"
      ],
      "example": null,
      "note": "Shared memory is a node kind (memory/stateStore), not a topology kind."
    },
    "marketplace": {
      "status": "expressible",
      "policies": {
        "kinds": [
          "auction"
        ],
        "fanIn": "any",
        "auction": {
          "phases": [
            "announce",
            "bid",
            "award",
            "execute",
            "verify",
            "settle"
          ],
          "payment": "unsupported"
        }
      },
      "typicalEdges": [
        "allocation",
        "verification",
        "control"
      ],
      "example": "examples/valid/market.json",
      "note": "Marketplace is allocation policy \u03A0_t, not a product. Payment execution is unsupported."
    },
    "hybrid": {
      "status": "not-inferred",
      "requires": [
        "explicit policies.kinds listing every active pattern"
      ],
      "doesNotImply": [
        "union of all silhouettes",
        "craid",
        "swarm"
      ],
      "example": "examples/valid/craid.json",
      "note": "Unlabeled hybrid is invalid. The named program is C(RAID): Continuous Research, Analysis, Integration, Deployment. kinds must list sequence, fanout, reducer, human_gate. D to R is observation, never dependency. See spec/craid.md."
    },
    "unknown": {
      "status": "unspecified",
      "example": null,
      "note": "Topology unreported. Decoder stays dashed; validator does not invent a class."
    }
  },
  "translation": {
    "symbol": "tau",
    "partial": true,
    "failClosed": "bot",
    "latex": "\\tau : \\mathsf{Visual} \\rightharpoonup \\mathsf{HOTL}_{0.2} \\cup \\{\\bot\\}",
    "inverseLatex": "\\tau^{-1} : \\Pi_t.\\mathsf{kinds} \\rightharpoonup \\mathsf{silhouette} \\cup \\{\\bot\\}",
    "domain": "visual channels + topology silhouettes",
    "codomain": "HOTL 0.2 (V_t, E_t, S_t, Pi_t, Gamma_t)",
    "threeObjects": [
      "intent",
      "plan",
      "observed"
    ],
    "note": "Cores decode declared metadata. They are not O_t. Solarpunk/HomeForge consumes visual.json; it does not own ids."
  }
});
var AODL_GRAPHS = freeze({
  "solo": {
    "nodes": [
      [
        36,
        22,
        7
      ]
    ],
    "edges": []
  },
  "paired": {
    "nodes": [
      [
        21,
        22,
        4.8
      ],
      [
        51,
        22,
        4.8
      ]
    ],
    "edges": [
      [
        0,
        1
      ]
    ]
  },
  "council": {
    "nodes": [
      [
        36,
        22,
        6
      ],
      [
        36,
        6,
        3.3
      ],
      [
        53,
        22,
        3.3
      ],
      [
        36,
        38,
        3.3
      ],
      [
        19,
        22,
        3.3
      ]
    ],
    "edges": [
      [
        0,
        1
      ],
      [
        0,
        2
      ],
      [
        0,
        3
      ],
      [
        0,
        4
      ],
      [
        1,
        2
      ],
      [
        2,
        3
      ],
      [
        3,
        4
      ],
      [
        4,
        1
      ]
    ],
    "envelope": "council"
  },
  "hierarchy": {
    "nodes": [
      [
        36,
        5,
        3.8
      ],
      [
        23,
        19,
        3.3
      ],
      [
        49,
        19,
        3.3
      ],
      [
        14,
        36,
        3
      ],
      [
        29,
        36,
        3
      ],
      [
        43,
        36,
        3
      ],
      [
        58,
        36,
        3
      ]
    ],
    "edges": [
      [
        0,
        1
      ],
      [
        0,
        2
      ],
      [
        1,
        3
      ],
      [
        1,
        4
      ],
      [
        2,
        5
      ],
      [
        2,
        6
      ]
    ]
  },
  "mesh": {
    "nodes": [
      [
        36,
        5,
        3.2
      ],
      [
        54,
        13,
        3.2
      ],
      [
        54,
        32,
        3.2
      ],
      [
        36,
        39,
        3.2
      ],
      [
        18,
        32,
        3.2
      ],
      [
        18,
        13,
        3.2
      ]
    ],
    "edges": [
      [
        0,
        1
      ],
      [
        1,
        2
      ],
      [
        2,
        3
      ],
      [
        3,
        4
      ],
      [
        4,
        5
      ],
      [
        5,
        0
      ],
      [
        0,
        2
      ],
      [
        0,
        3
      ],
      [
        1,
        3
      ],
      [
        1,
        4
      ],
      [
        2,
        4
      ],
      [
        2,
        5
      ],
      [
        3,
        5
      ]
    ]
  },
  "ring": {
    "nodes": [
      [
        36,
        5,
        3.2
      ],
      [
        51,
        11,
        3.2
      ],
      [
        57,
        26,
        3.2
      ],
      [
        46,
        38,
        3.2
      ],
      [
        26,
        38,
        3.2
      ],
      [
        15,
        26,
        3.2
      ],
      [
        21,
        11,
        3.2
      ]
    ],
    "edges": [
      [
        0,
        1
      ],
      [
        1,
        2
      ],
      [
        2,
        3
      ],
      [
        3,
        4
      ],
      [
        4,
        5
      ],
      [
        5,
        6
      ],
      [
        6,
        0
      ]
    ],
    "directed": true
  },
  "star": {
    "nodes": [
      [
        36,
        22,
        5.5
      ],
      [
        36,
        5,
        3
      ],
      [
        54,
        12,
        3
      ],
      [
        56,
        31,
        3
      ],
      [
        36,
        39,
        3
      ],
      [
        16,
        31,
        3
      ],
      [
        18,
        12,
        3
      ]
    ],
    "edges": [
      [
        0,
        1
      ],
      [
        0,
        2
      ],
      [
        0,
        3
      ],
      [
        0,
        4
      ],
      [
        0,
        5
      ],
      [
        0,
        6
      ]
    ]
  },
  "swarm": {
    "nodes": [
      [
        10,
        15,
        3
      ],
      [
        24,
        7,
        3
      ],
      [
        40,
        11,
        3
      ],
      [
        59,
        7,
        3
      ],
      [
        64,
        24,
        3
      ],
      [
        49,
        36,
        3
      ],
      [
        30,
        31,
        3
      ],
      [
        13,
        38,
        3
      ]
    ],
    "edges": [
      [
        0,
        1
      ],
      [
        0,
        6
      ],
      [
        1,
        2
      ],
      [
        1,
        6
      ],
      [
        2,
        3
      ],
      [
        2,
        4
      ],
      [
        2,
        6
      ],
      [
        3,
        4
      ],
      [
        4,
        5
      ],
      [
        5,
        6
      ],
      [
        6,
        7
      ],
      [
        7,
        0
      ]
    ],
    "soft": true
  },
  "cluster": {
    "nodes": [
      [
        16,
        10,
        2.8
      ],
      [
        9,
        21,
        2.8
      ],
      [
        23,
        21,
        2.8
      ],
      [
        50,
        9,
        2.8
      ],
      [
        43,
        20,
        2.8
      ],
      [
        57,
        20,
        2.8
      ],
      [
        34,
        29,
        2.8
      ],
      [
        27,
        39,
        2.8
      ],
      [
        41,
        39,
        2.8
      ]
    ],
    "edges": [
      [
        0,
        1
      ],
      [
        1,
        2
      ],
      [
        2,
        0
      ],
      [
        3,
        4
      ],
      [
        4,
        5
      ],
      [
        5,
        3
      ],
      [
        6,
        7
      ],
      [
        7,
        8
      ],
      [
        8,
        6
      ],
      [
        2,
        6
      ],
      [
        4,
        6
      ]
    ],
    "envelope": "cluster"
  },
  "parallel": {
    "nodes": [
      [
        12,
        22,
        4
      ],
      [
        52,
        7,
        3.2
      ],
      [
        60,
        22,
        3.2
      ],
      [
        52,
        37,
        3.2
      ]
    ],
    "edges": [
      [
        0,
        1
      ],
      [
        0,
        2
      ],
      [
        0,
        3
      ]
    ],
    "directed": true
  },
  "pipeline": {
    "nodes": [
      [
        9,
        22,
        3.5
      ],
      [
        22,
        22,
        3.5
      ],
      [
        36,
        22,
        3.5
      ],
      [
        50,
        22,
        3.5
      ],
      [
        63,
        22,
        3.5
      ]
    ],
    "edges": [
      [
        0,
        1
      ],
      [
        1,
        2
      ],
      [
        2,
        3
      ],
      [
        3,
        4
      ]
    ],
    "directed": true
  },
  "supervisor": {
    "nodes": [
      [
        36,
        22,
        6
      ],
      [
        36,
        5,
        3.2
      ],
      [
        53,
        16,
        3.2
      ],
      [
        47,
        36,
        3.2
      ],
      [
        25,
        36,
        3.2
      ],
      [
        19,
        16,
        3.2
      ]
    ],
    "edges": [
      [
        0,
        1
      ],
      [
        0,
        2
      ],
      [
        0,
        3
      ],
      [
        0,
        4
      ],
      [
        0,
        5
      ],
      [
        1,
        2
      ],
      [
        2,
        3
      ],
      [
        3,
        4
      ],
      [
        4,
        5
      ],
      [
        5,
        1
      ]
    ],
    "envelope": "supervisor"
  },
  "blackboard": {
    "nodes": [
      [
        36,
        5,
        3
      ],
      [
        55,
        12,
        3
      ],
      [
        57,
        33,
        3
      ],
      [
        36,
        39,
        3
      ],
      [
        15,
        33,
        3
      ],
      [
        17,
        12,
        3
      ]
    ],
    "edges": [
      [
        0,
        6
      ],
      [
        1,
        6
      ],
      [
        2,
        6
      ],
      [
        3,
        6
      ],
      [
        4,
        6
      ],
      [
        5,
        6
      ]
    ],
    "center": "blackboard"
  },
  "marketplace": {
    "nodes": [
      [
        36,
        5,
        3
      ],
      [
        55,
        12,
        3
      ],
      [
        57,
        33,
        3
      ],
      [
        36,
        39,
        3
      ],
      [
        15,
        33,
        3
      ],
      [
        17,
        12,
        3
      ]
    ],
    "edges": [
      [
        0,
        6
      ],
      [
        1,
        6
      ],
      [
        2,
        6
      ],
      [
        3,
        6
      ],
      [
        4,
        6
      ],
      [
        5,
        6
      ]
    ],
    "center": "marketplace",
    "envelope": "marketplace"
  },
  "hybrid": {
    "nodes": [
      [
        11,
        12,
        3.2
      ],
      [
        21,
        6,
        3
      ],
      [
        21,
        19,
        3
      ],
      [
        34,
        22,
        3.4
      ],
      [
        49,
        8,
        3
      ],
      [
        60,
        22,
        3
      ],
      [
        49,
        36,
        3
      ]
    ],
    "edges": [
      [
        0,
        1
      ],
      [
        0,
        2
      ],
      [
        1,
        2
      ],
      [
        2,
        3
      ],
      [
        3,
        4
      ],
      [
        4,
        5
      ],
      [
        5,
        6
      ],
      [
        6,
        4
      ],
      [
        3,
        6
      ]
    ],
    "soft": true
  },
  "unknown": {
    "nodes": [],
    "edges": [],
    "center": "unknown"
  }
});

// src/elements.js
var freeze2 = (o) => {
  if (o && typeof o === "object" && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) freeze2(v);
  }
  return o;
};
var ELEMENT_FAMILIES = freeze2([
  { id: "chain", label: "Linear & Bounded", blurb: "One owner or a fixed order of hand-offs.", ids: ["solo", "paired", "pipeline", "ring"] },
  { id: "radial", label: "Fan-out & Hub", blurb: "One source spreads work out and gathers it back.", ids: ["parallel", "star", "hierarchy", "council"] },
  { id: "field", label: "Shared State & Governance", blurb: "Coordination through a shared surface or a rule-keeper.", ids: ["supervisor", "blackboard", "marketplace", "cluster"] },
  { id: "swarm", label: "Peer & Emergent", blurb: "Peers, local signals and declared compositions.", ids: ["mesh", "swarm", "hybrid", "craid"] }
]);
var TABLE = {
  unknown: { z: 0, symbol: "??", family: "unknown", roles: [] },
  solo: { z: 1, symbol: "So", roles: ["agent"] },
  paired: { z: 2, symbol: "Pr", roles: ["maker", "checker"] },
  pipeline: { z: 3, symbol: "Pi", roles: ["intake", "plan", "build", "verify", "ship"] },
  ring: { z: 4, symbol: "Rg", roles: ["A", "B", "C", "D", "E", "F", "G"] },
  parallel: { z: 5, symbol: "Pa", roles: ["source", "lane A", "lane B", "lane C"], hub: 0 },
  star: { z: 6, symbol: "St", roles: ["hub", "spoke 1", "spoke 2", "spoke 3", "spoke 4", "spoke 5", "spoke 6"], hub: 0 },
  hierarchy: { z: 7, symbol: "Hi", roles: ["manager", "lead A", "lead B", "w1", "w2", "w3", "w4"], hub: 0, directed: true },
  council: { z: 8, symbol: "Cn", roles: ["chair", "critic", "scout", "analyst", "verifier"], hub: 0 },
  supervisor: { z: 9, symbol: "Sv", roles: ["supervisor", "peer 1", "peer 2", "peer 3", "peer 4", "peer 5"], hub: 0, kinds: ["humanGate"] },
  blackboard: { z: 10, symbol: "Bb", roles: ["agent 1", "agent 2", "agent 3", "agent 4", "agent 5", "agent 6", "board"], hub: 6 },
  marketplace: { z: 11, symbol: "Mk", roles: ["bidder 1", "bidder 2", "bidder 3", "bidder 4", "bidder 5", "bidder 6", "auction"], hub: 6 },
  cluster: { z: 12, symbol: "Cl", roles: ["a1", "a2", "a3", "b1", "b2", "b3", "reducer", "c2", "c3"], hub: 6 },
  mesh: { z: 13, symbol: "Ms", roles: ["peer A", "peer B", "peer C", "peer D", "peer E", "peer F"] },
  swarm: { z: 14, symbol: "Sw", roles: [] },
  hybrid: { z: 15, symbol: "Hy", roles: [] },
  craid: { z: 16, symbol: "Cr", roles: ["product", "research", "scout A", "scout B", "analysis", "critic", "integrate", "memory", "deploy", "captain"], hub: 1, directed: true }
};
var FAMILY_OF = Object.fromEntries(ELEMENT_FAMILIES.flatMap((f) => f.ids.map((id) => [id, f.id])));
var CRAID_KINDS = freeze2(["sequence", "retry", "fanout", "reducer", "human_gate"]);
var CRAID = {
  label: "C(RAID)",
  description: "Research, Analysis, Integration, Deployment, observed back into research.",
  status: "expressible",
  hotl: {
    status: "expressible",
    policies: { kinds: [...CRAID_KINDS], fanIn: "reducer" },
    typicalNodes: ["task", "executor", "verifier", "memory", "humanGate"],
    typicalEdges: ["dependency", "verification", "data", "control", "observation"],
    forbidden: ["dependency from D back to R (feedback cycle)"],
    requires: ["policies.kinds lists sequence, retry, fanout, reducer, human_gate", "an explicit humanGate on D", "D to R declared as observation"],
    doesNotImply: ["swarm", "an unlabeled hybrid"],
    example: "examples/valid/craid.json",
    note: "Named hybrid program, not a silhouette. D to R is observation, never dependency. Missing humanGate makes it a pipeline. See spec/craid.md."
  },
  // Bespoke 160x108 stage: R, A, I, D left to right, scouts fanned out of R, memory under I, and the dashed
  // observation arc from the captain gate back to research along the floor.
  graph: {
    nodes: [[10, 48, 4.4], [30, 48, 7.4], [50, 30, 5], [50, 66, 5], [72, 48, 7.4], [90, 31, 5], [108, 48, 7.4], [108, 76, 5.4], [130, 48, 7.4], [150, 48, 5.6]],
    edges: [[0, 1], [1, 2], [1, 3], [2, 4], [3, 4], [4, 5], [5, 6], [6, 7], [6, 8], [8, 9], [9, 1]],
    relations: ["dependency", "dependency", "dependency", "dependency", "dependency", "verification", "dependency", "data", "dependency", "control", "observation"],
    kinds: ["task", "task", "executor", "executor", "task", "verifier", "task", "memory", "task", "humanGate"],
    phases: [{ key: "R", label: "Research", node: 1 }, { key: "A", label: "Analysis", node: 4 }, { key: "I", label: "Integrate", node: 6 }, { key: "D", label: "Deploy", node: 8 }],
    directed: true,
    native: true
  },
  accent: "#d9bd7a",
  satellites: 9,
  power: 0.9
};
var GX = 2.2;
var OX = (160 - 72 * GX) / 2;
var OY = (108 - 44 * GX) / 2;
var RX = 1.95;
function stageGraph(id, g, extra) {
  const nodes = g.nodes.map(([x, y, r]) => [+(OX + x * GX).toFixed(2), +(OY + y * GX).toFixed(2), +(r * RX).toFixed(2)]);
  if (g.center && g.center !== "unknown") nodes.push([80, 54, g.center === "blackboard" ? 9.5 : 8.6]);
  const kinds = nodes.map((_, i) => g.center && i === nodes.length - 1 ? g.center === "blackboard" ? "memory" : "auction" : "executor");
  if (extra.kinds) extra.kinds.forEach((k, i) => {
    kinds[i] = k;
  });
  return {
    nodes,
    edges: g.edges.map((e) => [...e]),
    kinds,
    directed: Boolean(g.directed || extra.directed),
    envelope: g.envelope ?? null,
    center: g.center ?? null,
    soft: Boolean(g.soft)
  };
}
function build() {
  const out = {};
  const order = ["unknown", ...ELEMENT_FAMILIES.flatMap((f) => f.ids)];
  for (const id of order) {
    const row = TABLE[id];
    const isCraid = id === "craid";
    const vis = isCraid ? CRAID : AODL_VISUAL.topologies[id];
    const ir = isCraid ? CRAID.hotl : AODL_IR_MAP.topologies[id];
    const graph = isCraid ? CRAID.graph : stageGraph(id, AODL_GRAPHS[id], row);
    const status = ir.status;
    const tier = isCraid ? "named-hybrid" : status;
    const policies = ir.policies ?? null;
    out[id] = {
      id,
      z: row.z,
      number: String(row.z).padStart(2, "0"),
      symbol: row.symbol,
      label: vis.label,
      name: vis.label,
      description: vis.description,
      family: row.family ?? FAMILY_OF[id],
      status,
      tier,
      named: isCraid,
      parent: isCraid ? "hybrid" : null,
      notInferred: status === "not-inferred",
      expressible: status === "expressible",
      accent: isCraid ? CRAID.accent : vis.nodeAccent,
      satellites: isCraid ? CRAID.satellites : vis.satellites,
      power: isCraid ? CRAID.power : vis.power,
      roles: row.roles,
      hub: row.hub ?? null,
      hotl: {
        status,
        kinds: policies?.kinds ?? [],
        fanIn: policies?.fanIn ?? null,
        dynamic: policies?.dynamic ?? null,
        auction: policies?.auction ?? null,
        typicalNodes: ir.typicalNodes ?? [],
        typicalEdges: ir.typicalEdges ?? [],
        forbidden: ir.forbidden ?? [],
        requires: ir.requires ?? [],
        doesNotImply: ir.doesNotImply ?? [],
        example: ir.example ?? null,
        note: ir.note ?? null
      },
      payment: policies?.auction?.payment ?? null,
      graph: { ...graph, nodes: graph.nodes.map((n3) => [...n3]), edges: graph.edges.map((e) => [...e]) },
      decoder: status === "expressible" ? "solid" : "dashed"
    };
  }
  return freeze2(out);
}
var ELEMENTS = build();
var ELEMENT_IDS = Object.freeze(Object.keys(ELEMENTS));
var ELEMENT_STATES = Object.freeze(["running", "claimed", "paused", "stale", "blocked"]);
var STATE_SET = /* @__PURE__ */ new Set([...ELEMENT_STATES, "unknown"]);
var EFFORTS = Object.keys(AODL_VISUAL.efforts);
var PROVIDERS = Object.keys(AODL_VISUAL.providers);
var elementMeta = (id) => ELEMENTS[id] ?? ELEMENTS.unknown;
function normalizeElement(input) {
  const spec = typeof input === "string" ? { id: input } : input && typeof input === "object" ? input : {};
  const meta = elementMeta(spec.id ?? spec.topology);
  const state = meta.id === "unknown" ? "unknown" : spec.state == null ? "running" : STATE_SET.has(spec.state) ? spec.state : "unknown";
  const provider = spec.provider == null ? "multi" : PROVIDERS.includes(spec.provider) ? spec.provider : "unknown";
  const effort = spec.effort == null ? "standard" : EFFORTS.includes(spec.effort) ? spec.effort : "unknown";
  const count = meta.graph.nodes.length;
  const nodes = [];
  for (let i = 0; i < count; i++) {
    const given = Array.isArray(spec.nodes) ? spec.nodes[i] : null;
    const g = typeof given === "string" ? { label: given } : given ?? {};
    const p = g.provider != null && PROVIDERS.includes(g.provider) ? g.provider : null;
    nodes.push({ label: String(g.label ?? meta.roles[i] ?? ""), provider: p, kind: meta.graph.kinds?.[i] ?? "executor" });
  }
  const ints = (a, max) => Array.isArray(a) ? [...new Set(a.map(Number).filter((i) => Number.isInteger(i) && i >= 0 && i < max))].sort((x, y) => x - y) : [];
  return {
    id: meta.id,
    meta,
    state,
    provider,
    effort,
    nodes,
    activeNodes: ints(spec.activeNodes, count),
    activeEdges: ints(spec.activeEdges, meta.graph.edges.length),
    label: spec.label != null ? String(spec.label) : meta.label,
    orb: typeof spec.orb === "string" ? spec.orb : null,
    source: spec.source ?? null
  };
}
var has = (list, k) => Array.isArray(list) && list.includes(k);
var finite = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0;
function ownerOf(label2) {
  const s = String(label2 ?? "").toLowerCase();
  for (const r of AODL_VISUAL.ownerRules) if (s.startsWith(r.prefix)) return { provider: r.provider, model: r.model };
  return null;
}
var sameKinds = (kinds, want) => kinds.length === want.length && want.every((k) => kinds.includes(k));
function elementFromAodl(doc) {
  const fail = (reason) => ({ ...base, id: "unknown", status: "unspecified", notInferred: false, reason });
  const ok = (id, reason, extra = {}) => ({ ...base, id, status: elementMeta(id).status, notInferred: elementMeta(id).notInferred, reason, ...extra });
  const graph = doc && typeof doc === "object" ? doc.intentGraph : null;
  const rawNodes = Array.isArray(graph?.nodes) ? graph.nodes : [];
  const rawEdges = Array.isArray(graph?.edges) ? graph.edges : [];
  const policies = doc?.policies && typeof doc.policies === "object" ? doc.policies : {};
  const kinds = Array.isArray(policies.kinds) ? policies.kinds.filter((k) => typeof k === "string") : [];
  const nodes = rawNodes.map((nd) => {
    const label2 = String(nd?.label ?? nd?.id ?? "");
    const owner = ownerOf(nd?.harness) ?? ownerOf(nd?.owner) ?? ownerOf(nd?.id) ?? ownerOf(nd?.label);
    return { id: String(nd?.id ?? ""), label: label2, kind: String(nd?.kind ?? "unknown"), provider: owner?.provider ?? null };
  });
  const edges = rawEdges.map((e) => ({ from: String(e?.from ?? ""), to: String(e?.to ?? ""), relation: String(e?.relation ?? e?.kind ?? "unknown") }));
  const provs = [...new Set(nodes.map((nd) => nd.provider).filter(Boolean))];
  const relations = {};
  for (const e of edges) relations[e.relation] = (relations[e.relation] ?? 0) + 1;
  const base = {
    nodes,
    edges,
    kinds,
    fanIn: typeof policies.fanIn === "string" ? policies.fanIn : null,
    provider: provs.length === 1 ? provs[0] : provs.length > 1 ? "multi" : "unknown",
    counts: { nodes: nodes.length, edges: edges.length, relations },
    graphId: typeof doc?.graphId === "string" ? doc.graphId : null,
    specVersion: typeof doc?.specVersion === "string" ? doc.specVersion : null
  };
  if (!doc || typeof doc !== "object") return fail("not a HOTL document");
  if (base.specVersion !== AODL_IR_MAP.hotlSpecVersion) return fail(`specVersion ${base.specVersion ?? "missing"} is not HOTL ${AODL_IR_MAP.hotlSpecVersion}`);
  if (dependencyCycle(edges)) return fail("dependency cycle (HOTL fails closed)");
  const dyn = policies.dynamic ?? {};
  const bounded = dyn.allowed === true && finite(dyn.maxChildren) && finite(dyn.maxDepth);
  const reserved = finite(doc.constraints?.budgets?.tokens) && doc.constraints.budgets.tokens > 0;
  const declared = typeof doc.topology === "string" ? doc.topology : null;
  if (declared) {
    if (declared === "craid") {
      if (CRAID_KINDS.every((k) => has(kinds, k)) && edges.some((e) => e.relation === "observation")) return ok("craid", "declared craid with its kinds and the observation loop");
      return fail("craid declared without every CRAID kind and an observation edge");
    }
    const ir = AODL_IR_MAP.topologies[declared];
    if (!ir) return fail(`topology ${declared} is not an AODL id`);
    if (declared === "swarm") {
      if (bounded && reserved) return ok("swarm", "declared swarm with bounded dynamic spawn and a reserved budget (still not inferred)");
      return fail("swarm declared without finite maxChildren, maxDepth and a reserved budget");
    }
    if (declared === "hybrid") {
      if (kinds.length >= 2) return ok("hybrid", "declared hybrid with explicit policies.kinds (still not inferred)");
      return fail("hybrid declared without explicit policies.kinds");
    }
    if (ir.status === "expressible") {
      const need = ir.policies?.kinds ?? [];
      if (need.every((k) => has(kinds, k))) return ok(declared, `declared ${declared}; policies.kinds carries ${need.join(", ")}`);
      return fail(`declared ${declared} but policies.kinds lacks ${need.filter((k) => !has(kinds, k)).join(", ")}`);
    }
    return fail(`topology ${declared} is ${ir.status}`);
  }
  if (CRAID_KINDS.every((k) => has(kinds, k))) {
    if (!edges.some((e) => e.relation === "observation")) return fail("every CRAID kind but no observation loop: an unlabeled hybrid is not inferred");
    if (!nodes.some((nd) => nd.kind === "humanGate")) return fail("CRAID kinds without a humanGate on D");
    return ok("craid", "policies.kinds lists every CRAID kind and D to R is observation");
  }
  if (!kinds.length) return fail("no policies.kinds declared");
  const exact = Object.entries(AODL_IR_MAP.topologies).filter(([, ir]) => ir.status === "expressible" && ir.policies && sameKinds(kinds, ir.policies.kinds) && ir.policies.fanIn === base.fanIn);
  const lead = LEAD2.find((k) => has(kinds, k));
  const viaTable = lead ? AODL_IR_MAP.fromHotl[lead] : null;
  if (exact.length === 1) return guard(exact[0][0], `policies match ${exact[0][0]} (${kinds.join(", ")}; fanIn ${base.fanIn})`);
  if (exact.length > 1 && viaTable && exact.some(([id]) => id === viaTable)) return guard(viaTable, `policies match ${viaTable} via fromHotl.${lead}`);
  if (!viaTable) return fail(lead ? `fromHotl.${lead} has no silhouette` : `no kind in fromHotl (${kinds.join(", ")})`);
  return guard(viaTable, `fromHotl.${lead} -> ${viaTable}`);
  function guard(id, reason) {
    const el = elementMeta(id);
    if (el.status !== "expressible") return fail(`${id} is ${el.status}`);
    if (id === "hierarchy" && !(dyn.allowed === true ? bounded : true)) return fail("recursion without finite maxChildren / maxDepth (unbounded spawn)");
    if (id === "supervisor" && !nodes.some((nd) => nd.kind === "humanGate")) return fail("human_gate without an explicit humanGate node");
    if (id === "marketplace" && policies.auction?.payment && policies.auction.payment !== "unsupported") return fail("auction payment execution is unsupported");
    return ok(id, reason);
  }
}
function dependencyCycle(edges) {
  const next = /* @__PURE__ */ new Map();
  for (const e of edges) if (e.relation === "dependency") next.set(e.from, [...next.get(e.from) ?? [], e.to]);
  const mark = /* @__PURE__ */ new Map();
  const visit = (v) => {
    if (mark.get(v) === 1) return true;
    if (mark.get(v) === 2) return false;
    mark.set(v, 1);
    for (const w of next.get(v) ?? []) if (visit(w)) return true;
    mark.set(v, 2);
    return false;
  };
  return [...next.keys()].some(visit);
}
var LEAD2 = ["auction", "recursion", "blackboard", "reducer", "fanout", "human_gate", "sequence", "retry"];
function elementSpecFromAodl(doc, extra = {}) {
  const m = elementFromAodl(doc);
  const meta = elementMeta(m.id);
  const labels = m.nodes.slice(0, meta.graph.nodes.length).map((nd) => ({ label: nd.label, provider: nd.provider }));
  return { id: m.id, provider: m.provider === "unknown" ? "multi" : m.provider, nodes: labels.length ? labels : void 0, source: m, ...extra };
}

// src/elementView.js
var ELEMENT_VIEW = Object.freeze({ w: 160, h: 108 });
var ELEMENT_LOOP = 9.6;
var CLAIMED_SLOW = 2.2;
var W = ELEMENT_VIEW.w;
var H = ELEMENT_VIEW.h;
var L = ELEMENT_LOOP;
var CX = 80;
var CY = 54;
var STILL2 = /* @__PURE__ */ new Set(["paused", "stale", "blocked", "unknown"]);
var mod = (x, m) => (x % m + m) % m;
var lum = (hex) => {
  const p = parseInt(hex.slice(1), 16);
  return (0.2126 * (p >> 16 & 255) + 0.7152 * (p >> 8 & 255) + 0.0722 * (p & 255)) / 255;
};
var isHex = (c) => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c);
var hx = (c, fb) => isHex(c) ? c : fb;
function skin(th) {
  const bg = hx(th.bg, "#101010");
  const fg = hx(th.fg, "#f5f5f5");
  const light = lum(bg) > 0.5;
  const base = {
    light,
    bg,
    fg,
    muted: hx(th.muted, mix(fg, bg, 0.45)),
    edge: mix(fg, bg, light ? 0.5 : 0.62),
    edgeW: 0.7,
    edgeOp: 0.85,
    glow: false,
    font: "system-ui,-apple-system,Segoe UI,sans-serif",
    label: 4.6
  };
  switch (th.name) {
    case "canvas":
      return { ...base, edge: mix(hx(th.info, fg), bg, 0.5), edgeW: 0.8 };
    case "dash":
      return { ...base, edge: mix(hx(th.accent, fg), bg, 0.52), edgeW: 0.6 };
    case "glass":
      return { ...base, edge: "#ffffff", edgeW: 0.9, edgeOp: 0.42 };
    case "terminal":
      return { ...base, edge: mix(hx(th.accent, fg), bg, 0.55), edgeW: 0.8, edgeOp: 0.9, font: "ui-monospace,SFMono-Regular,Menlo,monospace", label: 4.3 };
    case "paper":
      return { ...base, edge: mix(fg, bg, 0.55), edgeW: 0.55, edgeOp: 0.9, font: "Georgia,Iowan Old Style,serif", label: 4.8 };
    case "synth":
      return { ...base, edge: mix(hx(th.lock, fg), bg, 0.45), edgeW: 0.8, glow: true };
    case "jarvis":
      return { ...base, edge: mix(hx(th.accent, fg), bg, 0.6), edgeW: 0.55 };
    default:
      return base;
  }
}
function providerHue(th, sk, provider, i) {
  if (provider === "multi") {
    const pal = [th.providers?.anthropic, th.providers?.openai, th.info, th.lock, th.roles?.fast, th.roles?.small, th.providers?.google].filter(isHex);
    return pal.length ? pal[i % pal.length] : sk.fg;
  }
  if (provider === "unknown") return sk.muted;
  if (isHex(th.providers?.[provider])) return th.providers[provider];
  const h = AODL_VISUAL.providers[provider]?.hue ?? AODL_VISUAL.providers.unknown.hue;
  return sk.light ? mix(h, sk.fg, 0.38) : h;
}
var STATE_TONE = { running: "ok", claimed: "warn", paused: "muted", stale: "muted", blocked: "bad", unknown: "muted" };
function tones(th, sk, meta) {
  const acc = sk.light ? mix(meta.accent, sk.fg, 0.35) : mix(meta.accent, hx(th.accent, meta.accent), 0.3);
  return {
    acc,
    ok: hx(th.ok, "#22c55e"),
    warn: hx(th.warn, "#f59e0b"),
    bad: hx(th.bad, "#ef4444"),
    info: hx(th.info, "#38bdf8"),
    lock: hx(th.lock, "#c084fc"),
    muted: sk.muted,
    fg: sk.fg,
    bg: sk.bg,
    accent: hx(th.accent, acc)
  };
}
var BENDS = { craid: { 10: "floor" } };
function pt(F, a) {
  if (typeof a === "number") {
    const p = F.pos[a];
    return { x: p[0], y: p[1], r: p[2] };
  }
  return { x: a.x, y: a.y, r: a.r ?? 0 };
}
function route(F, a, b, bend = 0) {
  const A = pt(F, a);
  const B = pt(F, b);
  let dx = B.x - A.x;
  let dy = B.y - A.y;
  const len = Math.hypot(dx, dy) || 1;
  dx /= len;
  dy /= len;
  if (bend === "floor") {
    const p02 = { x: A.x, y: A.y + A.r + 1 };
    const p12 = { x: B.x, y: B.y + B.r + 1.2 };
    const c2 = { x: (A.x + B.x) / 2, y: 126 };
    return quad(p02, c2, p12);
  }
  const p0 = { x: A.x + dx * (A.r + 1.3), y: A.y + dy * (A.r + 1.3) };
  const p1 = { x: B.x - dx * (B.r + 1.3), y: B.y - dy * (B.r + 1.3) };
  if (!bend) return quad(p0, { x: (p0.x + p1.x) / 2, y: (p0.y + p1.y) / 2 }, p1, true);
  const c = { x: (p0.x + p1.x) / 2 - dy * bend * len, y: (p0.y + p1.y) / 2 + dx * bend * len };
  return quad(p0, c, p1);
}
function quad(p0, c, p1, straight = false) {
  const at = (u) => ({ x: (1 - u) * (1 - u) * p0.x + 2 * (1 - u) * u * c.x + u * u * p1.x, y: (1 - u) * (1 - u) * p0.y + 2 * (1 - u) * u * c.y + u * u * p1.y });
  const d = straight ? `M${n(p0.x)} ${n(p0.y)}L${n(p1.x)} ${n(p1.y)}` : `M${n(p0.x)} ${n(p0.y)}Q${n(c.x)} ${n(c.y)} ${n(p1.x)} ${n(p1.y)}`;
  let tx = p1.x - c.x;
  let ty = p1.y - c.y;
  if (Math.hypot(tx, ty) < 1e-6) {
    tx = p1.x - p0.x;
    ty = p1.y - p0.y;
  }
  const tl = Math.hypot(tx, ty) || 1;
  return { at, d, end: p1, tan: { x: tx / tl, y: ty / tl } };
}
var arrow = (r, c, w, op) => {
  const { end: e, tan: d } = r;
  const b = { x: e.x - d.x * 3.4, y: e.y - d.y * 3.4 };
  return `<path d="M${n(b.x - d.y * 1.9)} ${n(b.y + d.x * 1.9)}L${n(e.x)} ${n(e.y)}L${n(b.x + d.y * 1.9)} ${n(b.y - d.x * 1.9)}" fill="none" stroke="${c}" stroke-width="${n2(w)}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="${n2(op)}"/>`;
};
var P = (a, b, s, d, tone = "acc", x = {}) => ({ type: "packet", a, b, s, d, tone, arrive: true, ...x });
var R = (node, s, tone = "acc", x = {}) => ({ type: "ring", node, s, d: x.d ?? 0.9, tone, ...x });
var Wk = (node, s, d, tone = "acc") => ({ type: "work", node, s, d, tone });
var SCRIPTS = {
  unknown: () => [],
  solo: () => [
    P({ x: 20, y: 54 }, 0, 0.2, 1.1, "acc"),
    { type: "spin", node: 0, s: 1.4, d: 5.9, revs: 2, tone: "acc" },
    R(0, 7.25, "ok", { d: 1 }),
    P(0, { x: 140, y: 54 }, 7.6, 1.2, "ok", { arrive: false })
  ],
  paired: () => [
    P(0, 1, 0.2, 1.2, "acc", { bend: 0.16 }),
    P(1, 0, 2.6, 1.2, "warn", { bend: 0.16 }),
    P(0, 1, 5, 1.2, "acc", { bend: 0.16 }),
    R(1, 6.4, "ok", { d: 1.1 }),
    P(1, 0, 7.4, 1.2, "ok", { bend: 0.16 })
  ],
  pipeline: () => [
    P(0, 1, 0, 1, "acc"),
    P(1, 2, 1.2, 1, "acc"),
    P(2, 3, 2.4, 1, "acc"),
    R(3, 3.45, "warn"),
    P(3, 2, 3.6, 1, "warn", { bend: -0.55 }),
    P(2, 3, 4.8, 1, "acc"),
    P(3, 4, 6, 1, "ok"),
    P(0, 1, 4.8, 1, "info"),
    P(1, 2, 6, 1, "info"),
    P(2, 3, 7.2, 1, "info"),
    P(3, 4, 8.4, 1, "ok")
  ],
  ring: () => {
    const step = L / 7;
    const out = [];
    for (let i = 0; i < 7; i++) {
      out.push(P(i, (i + 1) % 7, i * step, 1.05, "acc"));
      out.push(P(i, (i + 1) % 7, 4.8 + i * step, 1.05, "info"));
    }
    return out;
  },
  parallel: () => {
    const out = [];
    for (const [s, tone] of [[0.3, "acc"], [5.1, "info"]]) {
      for (let i = 1; i <= 3; i++) {
        out.push(P(0, i, s + (i - 1) * 0.06, 1.2, tone));
        const d = 1.5 + 0.9 * hash(i * 7 + s);
        out.push(Wk(i, s + 1.4, d, tone));
        out.push(R(i, s + 1.4 + d, "ok", { d: 0.8 }));
      }
    }
    return out;
  },
  star: () => {
    const out = [];
    for (let i = 1; i <= 6; i++) {
      const s = 0.2 + (i - 1) * 0.75;
      out.push(P(0, i, s, 0.9, "acc"));
      out.push(P(i, 0, s + 2.9 + 0.35 * hash(i), 0.9, "info", { bend: 0.12 }));
    }
    return out;
  },
  hierarchy: () => {
    const out = [P(0, 1, 0.2, 1, "acc"), P(0, 2, 0.2, 1, "acc")];
    for (const [a, b] of [[1, 3], [1, 4], [2, 5], [2, 6]]) {
      out.push(P(a, b, 1.5, 1, "acc"));
      const d = 1.3 + 0.5 * hash(b * 3);
      out.push(Wk(b, 2.6, d, "acc"));
      out.push(P(b, a, 4.8, 0.9, "ok", { bend: 0.14 }));
    }
    out.push(P(1, 0, 6, 1, "ok", { bend: 0.14 }), P(2, 0, 6, 1, "ok", { bend: 0.14 }), R(0, 7.1, "ok", { d: 1.2, big: true }));
    return out;
  },
  council: () => [
    ...[1, 2, 3, 4].map((i) => P(0, i, 0.2, 1, "acc")),
    P(1, 2, 1.6, 0.9, "lock"),
    P(2, 3, 2.1, 0.9, "lock"),
    P(3, 4, 2.6, 0.9, "lock"),
    P(4, 1, 3.1, 0.9, "lock"),
    P(1, 0, 3.9, 0.9, "ok"),
    P(3, 0, 4.2, 0.9, "ok"),
    P(2, 0, 4.5, 0.9, "ok"),
    P(4, 0, 5.7, 0.9, "muted", { arrive: false }),
    R(0, 5.4, "ok", { d: 1.4, big: true }),
    { type: "lock", s: 5.4, end: 9 }
  ],
  supervisor: (F) => {
    const out = [];
    const ring = [[1, 2], [2, 3], [3, 4], [4, 5], [5, 1]];
    const step = L / 5;
    ring.forEach(([a, b], i) => out.push(P(a, b, i * step, 1.25, "acc")));
    const te = sweepHit(F, 4);
    out.push({ type: "alarm", node: 4, s: te - 1.2, d: 2.1 });
    out.push(P(0, 4, te + 0.15, 0.55, "bad", { beam: true }));
    out.push(R(4, te + 0.75, "ok", { d: 1 }));
    out.push({ type: "sweep", hit: te });
    return out;
  },
  blackboard: () => {
    const out = [];
    for (const [w, readers, s] of [[0, [1, 5], 0.2], [2, [3, 1], 3.4], [4, [5, 3], 6.6]]) {
      out.push(P(w, 6, s, 1, "acc"));
      out.push(R(6, s + 1, "acc", { d: 0.8, slate: true }));
      for (const r of readers) out.push(P(6, r, s + 1.3, 1, "info", { read: true }));
    }
    out.push({ type: "slate", writes: [1.2, 4.4, 7.6], wipe: 9.15 });
    return out;
  },
  marketplace: () => [
    { type: "wave", node: 6, s: 0, d: 1.4 },
    ...[0, 1, 2, 4].map((b, i) => P(b, 6, 1.5 + i * 0.3, 1, "acc")),
    P(6, 2, 3.5, 0.6, "warn", { beam: true }),
    R(2, 4.1, "warn", { d: 0.8 }),
    Wk(2, 4.3, 2, "warn"),
    P(2, 6, 6.6, 0.9, "ok"),
    { type: "settle", node: 6, s: 7.7, d: 1.4 },
    { type: "phases", at: [0, 1.5, 3.5, 4.3, 6.6, 7.7] }
  ],
  cluster: () => {
    const out = [];
    const groups = [[[0, 1, 2], 0.8, 0], [[3, 4, 5], 0.8, 0.4], [[6, 7, 8], 1.2, 0.2]];
    for (const [g, step, off] of groups) {
      const hops = Math.round(L / step);
      for (let k = 0; k < hops; k++) out.push(P(g[k % 3], g[(k + 1) % 3], off + k * step, step * 0.85, "hue", { arrive: false, small: true }));
    }
    out.push(P(2, 6, 2.8, 1.1, "acc", { bridge: true }), R(6, 3.9, "ok", { d: 0.9 }));
    out.push(P(4, 6, 6.4, 1.1, "acc", { bridge: true }), R(6, 7.5, "ok", { d: 0.9, big: true }));
    return out;
  },
  mesh: () => {
    const out = [];
    const paths = [[[0, 2, 4], 0.2, "acc"], [[1, 3, 5], 2.6, "info"], [[5, 0, 3], 5, "lock"], [[4, 1, 2], 7.2, "ok"]];
    for (const [p, s, tone] of paths) for (let i = 0; i < p.length - 1; i++) out.push(P(p[i], p[i + 1], s + i * 1.05, 0.95, tone, { small: i < p.length - 2 }));
    return out;
  },
  swarm: (F) => {
    const out = [];
    const N = F.meta.graph.nodes.length;
    for (let i = 0; i < N; i++) {
      const s = i * (L / N);
      out.push(R(i, s, "acc", { d: 1.1, soft: true }));
      for (const e of F.meta.graph.edges) {
        const j = e[0] === i ? e[1] : e[1] === i ? e[0] : -1;
        if (j < 0) continue;
        out.push(P(i, j, s + 0.1, 0.8, "acc", { half: true, arrive: false, small: true }));
        out.push(R(j, s + 0.85, "acc", { d: 0.7, soft: true, faint: true }));
      }
    }
    return out;
  },
  hybrid: () => [
    P(0, 1, 0.2, 0.75, "lock", { small: true }),
    P(1, 2, 1, 0.75, "lock", { small: true }),
    P(2, 0, 1.8, 0.75, "lock", { small: true }),
    P(2, 3, 2.8, 0.95, "acc"),
    P(3, 4, 3.9, 0.95, "info"),
    P(3, 6, 3.9, 0.95, "info"),
    P(4, 5, 5.1, 0.9, "acc"),
    P(5, 6, 6.1, 0.9, "acc"),
    P(6, 4, 7.1, 0.9, "acc")
  ],
  craid: () => [
    P(0, 1, 0.1, 0.9, "acc"),
    P(1, 2, 1.1, 0.9, "acc"),
    P(1, 3, 1.1, 0.9, "acc"),
    P(2, 4, 2.2, 0.9, "acc"),
    P(3, 4, 2.2, 0.9, "acc"),
    R(4, 3.1, "ok", { d: 0.8 }),
    P(4, 5, 3.3, 0.8, "lock"),
    P(5, 6, 4.2, 0.8, "acc"),
    P(6, 7, 5.1, 0.7, "info", { slate: true }),
    P(6, 8, 5.1, 0.9, "acc"),
    P(8, 9, 6.1, 0.8, "warn"),
    R(9, 6.9, "ok", { d: 1, big: true }),
    P(9, 1, 7.3, 2, "info", { edge: 10, observe: true }),
    { type: "phases", at: [0, 2.2, 4.2, 6, 7.3] }
  ]
};
function sweepHit(F, i) {
  const [x, y] = F.meta.graph.nodes[i];
  const hub = F.meta.graph.nodes[0];
  const a = mod(Math.atan2(y - hub[1], x - hub[0]) + Math.PI / 2, TAU);
  return a / TAU * L;
}
var scriptCache = /* @__PURE__ */ new Map();
function script(F) {
  if (!scriptCache.has(F.meta.id)) scriptCache.set(F.meta.id, Object.freeze((SCRIPTS[F.meta.id] ?? SCRIPTS.unknown)(F).map((e) => Object.freeze({ ...e, s: e.s == null ? e.s : mod(e.s, L) }))));
  return scriptCache.get(F.meta.id);
}
function phase(ev, T, d = ev.d) {
  for (const base of [T, T + L]) {
    const k = (base - ev.s) / d;
    if (k >= 0 && k <= 1) return k;
  }
  return null;
}
var ROLE_GLYPH = { memory: "slate", auction: "diamond", humanGate: "hex", verifier: "tri" };
function glyphShape(kind, x, y, r, attrs) {
  if (kind === "diamond") return `<path d="M${n(x)} ${n(y - r * 1.2)}L${n(x + r * 1.2)} ${n(y)}L${n(x)} ${n(y + r * 1.2)}L${n(x - r * 1.2)} ${n(y)}Z" ${attrs}/>`;
  if (kind === "square") return `<rect x="${n(x - r * 0.88)}" y="${n(y - r * 0.88)}" width="${n(r * 1.76)}" height="${n(r * 1.76)}" ${attrs}/>`;
  if (kind === "slate") return `<rect x="${n(x - r * 1.25)}" y="${n(y - r * 0.9)}" width="${n(r * 2.5)}" height="${n(r * 1.8)}" rx="${n(r * 0.22)}" ${attrs}/>`;
  if (kind === "tri") return `<path d="M${n(x)} ${n(y - r * 1.2)}L${n(x + r * 1.1)} ${n(y + r * 0.8)}L${n(x - r * 1.1)} ${n(y + r * 0.8)}Z" ${attrs}/>`;
  if (kind === "hex") return `<path d="${[0, 1, 2, 3, 4, 5].map((i) => `${i ? "L" : "M"}${n(x + r * 1.08 * Math.cos(Math.PI / 3 * i + Math.PI / 6))} ${n(y + r * 1.08 * Math.sin(Math.PI / 3 * i + Math.PI / 6))}`).join("")}Z" ${attrs}/>`;
  return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" ${attrs}/>`;
}
function nodeBody(F, i, x, y, r, c) {
  const { th, sk } = F;
  const kind = F.meta.graph.kinds?.[i] ?? "executor";
  const special = ROLE_GLYPH[kind] && kind !== "verifier" ? ROLE_GLYPH[kind] : null;
  const hollow = F.state === "claimed" && i === F.hubIdx;
  if (hollow) {
    return glyphShape(special ?? (th.planet === "glyph" ? "square" : "circle"), x, y, r, `fill="${sk.bg}" stroke="${c}" stroke-width="1.3"`) + glyphShape(special ?? "circle", x, y, r * 0.5, `fill="none" stroke="${c}" stroke-width="0.7" stroke-dasharray="1.4 1.6" stroke-opacity="0.8"`);
  }
  if (special) {
    const fillOp = kind === "memory" ? 0.22 : 0.85;
    const ring = th.planet === "neon" ? glyphShape(special, x, y, r * 1.35, `fill="${c}" fill-opacity="0.16"`) : "";
    return ring + glyphShape(special, x, y, r, `fill="${c}" fill-opacity="${fillOp}" stroke="${kind === "memory" ? c : sk.bg}" stroke-width="${kind === "memory" ? 0.9 : 0.8}"`);
  }
  switch (th.planet) {
    case "glyph":
      return glyphShape(i === F.hubIdx ? "hex" : kind === "verifier" ? "tri" : "square", x, y, r * 0.9, `fill="${c}"`);
    case "ink":
      return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r + 1.2)}" fill="${hx(th.panel, sk.bg)}" stroke="${c}" stroke-width="0.7"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.74)}" fill="${c}"/>`;
    case "gem":
      return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r + 1.8)}" fill="none" stroke="${c}" stroke-width="0.6" stroke-opacity="0.55"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}" stroke="${sk.bg}" stroke-width="0.8"/><circle cx="${n(x - r * 0.32)}" cy="${n(y - r * 0.32)}" r="${n(r * 0.3)}" fill="#fffaf0" fill-opacity="0.6"/>`;
    case "glass":
      return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}" fill-opacity="0.72" stroke="#ffffff" stroke-width="0.9" stroke-opacity="0.85"/><path d="M${n(x - r * 0.62)} ${n(y - r * 0.12)}A${n(r * 0.66)} ${n(r * 0.66)} 0 0 1 ${n(x + r * 0.2)} ${n(y - r * 0.64)}" fill="none" stroke="#ffffff" stroke-width="0.9" stroke-linecap="round" stroke-opacity="0.9"/>`;
    case "neon":
      return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 1.9)}" fill="${c}" fill-opacity="0.12"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 1.35)}" fill="${c}" fill-opacity="0.22"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.92)}" fill="#ffffff" stroke="${c}" stroke-width="1.5"/>`;
    default:
      return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}" stroke="${sk.bg}" stroke-width="0.8"/><circle cx="${n(x - r * 0.3)}" cy="${n(y - r * 0.3)}" r="${n(r * 0.33)}" fill="#ffffff" fill-opacity="0.42"/>`;
  }
}
function head(F, x, y, c, op, small) {
  const { th, sk } = F;
  const r = small ? 1.5 : 2.1;
  if (op <= 4e-3) return "";
  if (th.planet === "glyph") return `<rect x="${n(x - r)}" y="${n(y - r)}" width="${n(2 * r)}" height="${n(2 * r)}" fill="${c}" opacity="${n2(op)}"/>`;
  if (th.planet === "neon") return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 2.2)}" fill="${c}" fill-opacity="${n2(0.22 * op)}"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r * 0.9)}" fill="#ffffff" stroke="${c}" stroke-width="1" opacity="${n2(op)}"/>`;
  if (th.planet === "gem") return `<path d="M${n(x)} ${n(y - r * 1.3)}L${n(x + r * 1.1)} ${n(y)}L${n(x)} ${n(y + r * 1.3)}L${n(x - r * 1.1)} ${n(y)}Z" fill="${c}" stroke="${sk.bg}" stroke-width="0.5" opacity="${n2(op)}"/>`;
  if (th.planet === "glass") return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}" fill-opacity="0.9" stroke="#ffffff" stroke-width="0.7" opacity="${n2(op)}"/>`;
  return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}" stroke="${sk.bg}" stroke-width="0.6" opacity="${n2(op)}"/>`;
}
var easeFor = (th) => th.name === "terminal" ? (x) => clamp01(x) : th.name === "paper" ? (x) => eo(x) * 0.35 + io(x) * 0.65 : io;
function packet(F, r, u, dur, c, small, op = 1) {
  const { th } = F;
  const ease = easeFor(th);
  const m = th.motion ?? {};
  const N = Math.max(2, Math.round((m.trail ?? 6) * (0.55 + 0.55 * F.energy)));
  const step = (m.trailDt ?? 0.06) / Math.max(0.2, dur);
  const pts = [];
  for (let i = 0; i <= N; i++) {
    const k = u - i * step;
    if (k < 0) break;
    pts.push(r.at(ease(k)));
  }
  const out = [];
  const style = th.trailStyle ?? "dots";
  if (style === "arc" || style === "streak") {
    for (let i = pts.length - 2; i >= 0; i--) {
      const a = pts[i + 1];
      const b = pts[i];
      const k = 1 - i / (N + 1);
      if (style === "streak") out.push(`<line x1="${n(a.x)}" y1="${n(a.y)}" x2="${n(b.x)}" y2="${n(b.y)}" stroke="${c}" stroke-width="${n2(3.2 * k)}" stroke-linecap="round" stroke-opacity="${n2(0.16 * k * op)}"/>`);
      out.push(`<line x1="${n(a.x)}" y1="${n(a.y)}" x2="${n(b.x)}" y2="${n(b.y)}" stroke="${c}" stroke-width="${n2((style === "streak" ? 1.2 : 1.6) * k + 0.3)}" stroke-linecap="round" stroke-opacity="${n2(0.75 * k * op)}"/>`);
    }
  } else {
    for (let i = pts.length - 1; i >= 1; i--) {
      const p = pts[i];
      const k = 1 - i / (N + 1);
      const rr = (small ? 1.2 : 1.7) * (0.35 + 0.6 * k);
      const a = 0.5 * k * op;
      if (style === "pixels") out.push(`<rect x="${n(p.x - rr)}" y="${n(p.y - rr)}" width="${n(rr * 2)}" height="${n(rr * 2)}" fill="${c}" fill-opacity="${n2(a)}"/>`);
      else out.push(`<circle cx="${n(p.x)}" cy="${n(p.y)}" r="${n(rr)}" fill="${c}" fill-opacity="${n2(a)}"/>`);
    }
  }
  const h = pts[0] ?? r.at(ease(u));
  out.push(head(F, h.x, h.y, c, op, small));
  return out.join("");
}
function ripple(F, x, y, r, k, c, x2 = {}) {
  const m = F.th.motion ?? {};
  const grow = springK(k, m.decay ?? 6.5, Math.min(m.freq ?? 9, 10));
  const R2 = r + (x2.big ? 9 : x2.faint ? 3.5 : 6) * (0.6 + 0.5 * F.energy) * grow;
  const op = (x2.faint ? 0.35 : x2.soft ? 0.55 : 0.85) * (1 - eo(k));
  const w = F.th.planet === "neon" ? 1.4 : F.th.name === "paper" ? 0.6 : 0.9;
  const shape2 = x2.slate ? "slate" : "circle";
  return glyphShape(shape2, x, y, R2, `fill="none" stroke="${c}" stroke-width="${n2(w * (1 - 0.5 * k))}" stroke-opacity="${n2(op)}"`);
}
function label(F, x, y, text, c, size = F.sk.label, anchor = "middle", weight = 500) {
  return `<text x="${n(x)}" y="${n(y)}" font-size="${n(size)}" font-family="${F.sk.font}" font-weight="${weight}" text-anchor="${anchor}" fill="${c}" stroke="${F.sk.bg}" stroke-width="1.4" stroke-opacity="0.85" paint-order="stroke">${esc(text)}</text>`;
}
var toneOf = (F, tone, nodeIdx) => tone === "hue" ? F.cols[nodeIdx] ?? F.T0.acc : F.T0[tone] ?? F.T0.acc;
function renderElement(specOrId, t = 0, o = {}) {
  const spec = normalizeElement(specOrId);
  const th = theme(o.theme);
  const sk = skin(th);
  const meta = spec.meta;
  const g = meta.graph;
  const T0 = tones(th, sk, meta);
  const reduce = Boolean(o.reduce);
  const still = reduce || STILL2.has(spec.state) || meta.id === "unknown";
  const speed = spec.state === "claimed" ? 1 / CLAIMED_SLOW : 1;
  const tt = Number.isFinite(t) ? t : 0;
  const T = still ? null : mod(Math.round(mod(tt * speed, L) * 1e6) / 1e6, L);
  const eff = AODL_VISUAL.efforts[spec.effort] ?? AODL_VISUAL.efforts.standard;
  const F = {
    th,
    sk,
    meta,
    spec,
    T0,
    T,
    still,
    reduce,
    state: spec.state,
    energy: eff.energy,
    hubIdx: meta.hub ?? (meta.id === "unknown" ? -1 : 0),
    hasHub: meta.hub != null,
    pos: g.nodes.map((p) => [...p]),
    cols: []
  };
  if (meta.id === "swarm" && T != null) F.pos = F.pos.map(([x, y, r], i) => [x + 1.3 * Math.sin(TAU * (T / L) * (1 + i % 2) + i * 1.7), y + 1.1 * Math.cos(TAU * (T / L) * (2 - i % 2) + i * 2.3), r]);
  F.cols = spec.nodes.map((nd, i) => {
    const c = providerHue(th, sk, nd.provider ?? spec.provider, i);
    return spec.state === "stale" ? mix(c, sk.muted, 0.55) : c;
  });
  const evs = script(F);
  const size = o.size === void 0 ? W : o.size;
  const fluid = size == null || size === "fluid";
  const px = fluid ? 0 : Math.max(16, Number(size) || W);
  const stage = !fluid && px >= 320;
  const labels = Boolean(o.labels);
  const back = [];
  const edges = [];
  const fx = [];
  const bodies = [];
  const top = [];
  envelopes(F, evs, back, top, labels);
  const lit = /* @__PURE__ */ new Map();
  if (T != null) {
    for (const ev of evs) {
      if (ev.type !== "packet") continue;
      const k = phase(ev, T);
      if (k == null) continue;
      const ei = ev.edge ?? edgeIndex(g, ev.a, ev.b);
      if (ei >= 0) lit.set(ei, Math.max(lit.get(ei) ?? 0, Math.sin(Math.PI * k) * (ev.bridge ? 1 : 0.6)));
    }
  }
  const dashedAll = spec.state === "stale" || meta.notInferred || meta.id === "unknown";
  g.edges.forEach(([a, b], ei) => {
    const rel = g.relations?.[ei];
    const r = route(F, a, b, BENDS[meta.id]?.[ei] ?? 0);
    const active = spec.activeEdges.includes(ei);
    const observe = rel === "observation";
    const dash2 = observe ? "3 2.4" : dashedAll ? "2 2.2" : meta.id === "supervisor" && ei < 5 ? "1.2 2" : "";
    const c = observe ? T0.info : active ? T0.acc : sk.edge;
    const w2 = sk.edgeW * (active ? 1.6 : observe ? 1.1 : 1);
    const op = sk.edgeOp * (meta.graph.soft ? 0.6 : 1) * (active ? 1.1 : 1);
    if (sk.glow) edges.push(`<path d="${r.d}" fill="none" stroke="${c}" stroke-width="${n2(w2 * 4)}" stroke-opacity="0.1" stroke-linecap="round"/>`);
    edges.push(`<path d="${r.d}" fill="none" stroke="${c}" stroke-width="${n2(w2)}" stroke-opacity="${n2(Math.min(1, op))}" stroke-linecap="round"${dash2 ? ` stroke-dasharray="${dash2}"` : ""}/>`);
    if (g.directed) edges.push(arrow(r, c, w2, Math.min(1, op)));
    const l = lit.get(ei);
    if (l > 0.01) edges.push(`<path d="${r.d}" fill="none" stroke="${T0.acc}" stroke-width="${n2(w2 + 0.9)}" stroke-opacity="${n2(0.45 * l)}" stroke-linecap="round"${dash2 ? ` stroke-dasharray="${dash2}"` : ""}/>`);
  });
  if (T != null) choreography(F, evs, fx, bodies);
  const halos = [];
  F.pos.forEach(([x, y, r], i) => {
    const c = F.cols[i];
    if (spec.activeNodes.includes(i)) halos.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r + 3.2)}" fill="none" stroke="${T0.acc}" stroke-width="0.9" stroke-opacity="0.85"/>`);
    if (F.hasHub && i === F.hubIdx && T != null && spec.state === "running") {
      const k = Math.max(1, Math.round((th.motion?.pulse ?? 6) / 2));
      const b = 0.5 + 0.5 * Math.sin(TAU * k * (T / L));
      halos.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r + 1.5 + 1.6 * b * F.energy)}" fill="${c}" fill-opacity="${n2(0.08 + 0.1 * b * F.energy)}"/>`);
    }
    bodies.push(`<g class="lk-el-node" data-node="${i}">${nodeBody(F, i, x, y, r, c)}</g>`);
  });
  const orbs = [];
  if (o.showOrbits && meta.id !== "unknown") orbits(F, eff, orbs);
  if (stage && spec.orb && meta.hub != null && o.orbAdapter && typeof o.orbAdapter.marks === "function") {
    const [x, y, r] = F.pos[meta.hub];
    try {
      bodies.push(o.orbAdapter.marks(spec.state === "running" ? "thinking" : "idle", still ? 0 : tt, { cx: x, cy: y, size: r * 2.1, theme: th, reduce: still }));
    } catch {
    }
  }
  if (labels) {
    F.pos.forEach(([x, y, r], i) => {
      const text = spec.nodes[i]?.label;
      if (!text) return;
      const below = meta.id === "craid" && (i === 2 || i === 5) ? -1 : 1;
      const ly = below > 0 ? y + r + sk.label + 1.4 : y - r - 2.4;
      top.push(label(F, x, Math.min(H - 2, ly), text, sk.muted));
    });
  }
  const marks = stateMarks(F, tt, labels && !o.showStatusBadge);
  if (o.showStatusBadge) top.push(badge(F));
  const dim = spec.state === "stale" ? 0.55 : spec.state === "blocked" ? 0.72 : spec.state === "paused" ? 0.9 : 1;
  const w = fluid ? "" : ` width="${px}" height="${Math.round(px * H / W)}"`;
  const title = `${spec.label} (${meta.symbol} ${meta.number}): ${stateLabel(spec.state)}`;
  return `<svg class="lk-el-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"${w} role="img" aria-label="${esc(title)}" data-element="${meta.id}" data-state="${spec.state}" data-family="${meta.family}" data-status="${meta.tier}" data-provider="${spec.provider}" data-effort="${spec.effort}"${reduce ? ' data-reduced="true"' : ""}><title>${esc(title)}</title><g class="lk-el-back">${back.join("")}</g><g class="lk-el-graph" opacity="${n2(dim)}"><g class="lk-el-edges">${edges.join("")}</g><g class="lk-el-orbits">${orbs.join("")}</g><g class="lk-el-fx">${fx.join("")}</g>${halos.join("")}<g class="lk-el-nodes">${bodies.join("")}</g></g><g class="lk-el-top">${top.join("")}</g>${marks}</svg>`;
}
function edgeIndex(g, a, b) {
  if (typeof a !== "number" || typeof b !== "number") return -1;
  return g.edges.findIndex(([x, y]) => x === a && y === b || x === b && y === a);
}
var stateLabel = (s) => AODL_VISUAL.runtimeStates[s]?.label ?? "Unspecified";
function choreography(F, evs, fx, bodies) {
  const { T, T0, meta } = F;
  for (const ev of evs) {
    if (ev.type === "packet") {
      const k = phase(ev, T);
      const c = toneOf(F, ev.tone, typeof ev.a === "number" ? ev.a : 0);
      if (k != null) {
        const bend = ev.edge != null ? BENDS[meta.id]?.[ev.edge] ?? 0 : ev.bend ?? 0;
        const r = route(F, ev.a, ev.b, bend);
        if (ev.beam) {
          const e = r.at(eo(k));
          const s = r.at(0);
          fx.push(`<line x1="${n(s.x)}" y1="${n(s.y)}" x2="${n(e.x)}" y2="${n(e.y)}" stroke="${c}" stroke-width="${n2(2.6 * (1 - 0.4 * k))}" stroke-linecap="round" stroke-opacity="${n2(0.18)}"/><line x1="${n(s.x)}" y1="${n(s.y)}" x2="${n(e.x)}" y2="${n(e.y)}" stroke="${c}" stroke-width="1.1" stroke-linecap="round" stroke-opacity="${n2(0.95 - 0.3 * k)}"/>`);
          fx.push(head(F, e.x, e.y, c, 1, false));
        } else if (ev.half) {
          const u = k * 0.55;
          const p = r.at(u);
          fx.push(`<circle cx="${n(p.x)}" cy="${n(p.y)}" r="1.1" fill="${c}" fill-opacity="${n2(0.75 * (1 - k))}"/>`);
        } else {
          if (ev.read) fx.push(`<path d="${r.d}" fill="none" stroke="${c}" stroke-width="0.7" stroke-dasharray="1.2 1.8" stroke-opacity="${n2(0.6 * Math.sin(Math.PI * k))}"/>`);
          fx.push(packet(F, r, k, ev.d, c, ev.small, ev.tone === "muted" ? 0.6 : 1));
        }
      }
      if (ev.arrive !== false && typeof ev.b === "number") {
        const rk = phase({ s: mod(ev.s + ev.d, L) }, T, 0.5 + (F.th.motion?.ease ?? 0.44));
        if (rk != null) {
          const [x, y, r] = F.pos[ev.b];
          const kind = meta.graph.kinds?.[ev.b];
          fx.push(ripple(F, x, y, r, rk, c, { slate: kind === "memory" || ev.slate, soft: ev.small }));
        }
      }
      continue;
    }
    if (ev.type === "ring") {
      const k = phase(ev, T);
      if (k == null) continue;
      const [x, y, r] = F.pos[ev.node];
      fx.push(ripple(F, x, y, r, k, toneOf(F, ev.tone, ev.node), ev));
      continue;
    }
    if (ev.type === "work") {
      const k = phase(ev, T);
      if (k == null) continue;
      const [x, y, r] = F.pos[ev.node];
      const rr = r + 2.6;
      const len = TAU * rr;
      fx.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(rr)}" fill="none" stroke="${toneOf(F, ev.tone, ev.node)}" stroke-width="1" stroke-linecap="round" stroke-dasharray="${n2(len * k)} ${n2(len)}" transform="rotate(-90 ${n(x)} ${n(y)})" stroke-opacity="0.9"/>`);
      continue;
    }
    if (ev.type === "spin") {
      const k = phase(ev, T);
      if (k == null) continue;
      const [x, y, r] = F.pos[ev.node];
      const rr = r + 4.2;
      const c = toneOf(F, ev.tone, ev.node);
      const env = Math.min(1, k * 6, (1 - k) * 6);
      const at = (u) => ({ x: x + rr * Math.cos(-Math.PI / 2 + TAU * ev.revs * u), y: y + rr * Math.sin(-Math.PI / 2 + TAU * ev.revs * u) });
      fx.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(rr)}" fill="none" stroke="${c}" stroke-width="0.5" stroke-opacity="${n2(0.3 * env)}" stroke-dasharray="1 2.2"/>`);
      fx.push(packet(F, { at }, k, ev.d / ev.revs, c, true, env));
      continue;
    }
    if (ev.type === "alarm") {
      const k = phase(ev, T);
      if (k == null) continue;
      const [x, y, r] = F.pos[ev.node];
      const blink = 0.5 + 0.5 * Math.cos(TAU * 3 * k);
      fx.push(`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r + 2.4)}" fill="${T0.warn}" fill-opacity="${n2(0.12 + 0.18 * blink)}" stroke="${T0.warn}" stroke-width="0.9" stroke-opacity="${n2(0.5 + 0.4 * blink)}"/>`);
      continue;
    }
  }
}
function orbits(F, eff, out) {
  const { spec, meta, T, sk } = F;
  const targets = spec.activeNodes.length ? spec.activeNodes : [meta.hub ?? 0];
  const c = sk.light ? mix(eff.accent, sk.fg, 0.4) : eff.accent;
  for (const i of targets) {
    const [x, y, r] = F.pos[i];
    for (let j = 0; j < eff.orbits; j++) {
      const rx = r + 3.4 + j * 2.4;
      const ry = rx * 0.42;
      const rot2 = 18 + j * 47;
      out.push(`<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" transform="rotate(${rot2} ${n(x)} ${n(y)})" fill="none" stroke="${c}" stroke-width="0.5" stroke-opacity="${n2(0.28 + 0.2 * eff.energy)}"/>`);
      const a = T == null ? 0.6 + j * 1.9 : (j % 2 ? -1 : 1) * TAU * (j + 1) * (T / L) + j * 1.9;
      const ex = rx * Math.cos(a);
      const ey = ry * Math.sin(a);
      const rr = rot2 * Math.PI / 180;
      out.push(`<circle cx="${n(x + ex * Math.cos(rr) - ey * Math.sin(rr))}" cy="${n(y + ex * Math.sin(rr) + ey * Math.cos(rr))}" r="${n(0.8 + 0.7 * eff.energy)}" fill="${c}"/>`);
    }
  }
}
function envelopes(F, evs, back, top, labels) {
  const { meta, T, T0, sk, spec } = F;
  const g = meta.graph;
  const id = meta.id;
  if (id === "unknown") {
    const r = 24;
    const hex = [0, 1, 2, 3, 4, 5].map((i) => `${i ? "L" : "M"}${n(CX + r * Math.cos(Math.PI / 3 * i + Math.PI / 6))} ${n(CY + r * Math.sin(Math.PI / 3 * i + Math.PI / 6))}`).join("") + "Z";
    back.push(`<path d="${hex}" fill="${T0.muted}" fill-opacity="0.05" stroke="${T0.muted}" stroke-width="0.9" stroke-dasharray="2.4 2.4"/>`);
    top.push(label(F, CX, CY + 5, "?", T0.muted, 15, "middle", 600));
    if (labels) top.push(label(F, CX, CY + r + 10, "topology not declared", T0.muted));
    return;
  }
  if (id === "council") {
    const [hx0, hy0] = g.nodes[0];
    const rr = Math.hypot(g.nodes[1][0] - hx0, g.nodes[1][1] - hy0);
    const lock = evs.find((e) => e.type === "lock");
    let k = 0;
    if (T != null && lock) {
      const inLock = T >= lock.s && T < lock.end;
      k = inLock ? Math.min(1, (T - lock.s) / 0.5, (lock.end - T) / 0.6 + 0) : 0;
      if (inLock) {
        const pk = clamp01((T - lock.s) / 1.2);
        back.push(`<circle cx="${n(hx0)}" cy="${n(hy0)}" r="${n(rr + 3 + 7 * eo(pk))}" fill="none" stroke="${T0.ok}" stroke-width="${n2(1.6 * (1 - pk))}" stroke-opacity="${n2(0.8 * (1 - pk))}"/>`);
      }
    }
    back.push(`<circle cx="${n(hx0)}" cy="${n(hy0)}" r="${n(rr)}" fill="none" stroke="${k > 0 ? T0.ok : T0.acc}" stroke-width="${n2(0.8 + 0.6 * k)}" stroke-opacity="${n2(0.32 + 0.5 * k)}"${k > 0.5 ? "" : ' stroke-dasharray="2.2 2.6"'}/>`);
    if (labels) top.push(label(F, hx0 + rr + 2, hy0 - rr + 4, k > 0 ? "quorum locked" : "fan-in: quorum", k > 0 ? T0.ok : T0.muted, F.sk.label, "start"));
    return;
  }
  if (id === "supervisor") {
    const [hx0, hy0] = g.nodes[0];
    const rr = Math.max(...g.nodes.slice(1).map(([x, y]) => Math.hypot(x - hx0, y - hy0))) + 6;
    back.push(`<circle cx="${n(hx0)}" cy="${n(hy0)}" r="${n(rr)}" fill="none" stroke="${T0.info}" stroke-width="0.6" stroke-opacity="0.35" stroke-dasharray="1.2 2.4"/>`);
    if (T != null) {
      const a = -Math.PI / 2 + TAU * (T / L);
      for (let i = 6; i >= 0; i--) {
        const ai = a - i * 0.07;
        back.push(`<line x1="${n(hx0)}" y1="${n(hy0)}" x2="${n(hx0 + rr * Math.cos(ai))}" y2="${n(hy0 + rr * Math.sin(ai))}" stroke="${T0.info}" stroke-width="${i ? 1.6 : 0.8}" stroke-opacity="${n2(i ? 0.06 * (1 - i / 7) : 0.6)}" stroke-linecap="round"/>`);
      }
    }
    if (labels) top.push(label(F, hx0, hy0 + rr + 6 > H - 2 ? H - 2 : hy0 + rr + 6, "observe \xB7 intervene on exception", T0.muted));
    return;
  }
  if (id === "blackboard") {
    const slate = evs.find((e) => e.type === "slate");
    const [x, y, r] = g.nodes[6];
    const lines = T == null ? 2 : slate.writes.filter((w) => T >= w).length;
    const fade = T == null ? 1 : T >= slate.wipe ? 1 - clamp01((T - slate.wipe) / 0.4) : 1;
    for (let i = 0; i < 3; i++) {
      const on = i < lines;
      const ly = y - r * 0.5 + i * r * 0.5;
      const lw = r * (1.4 + 0.6 * hash(i + 3));
      top.push(`<line x1="${n(x - r * 0.95)}" y1="${n(ly)}" x2="${n(x - r * 0.95 + lw)}" y2="${n(ly)}" stroke="${on ? T0.fg : T0.muted}" stroke-width="0.8" stroke-linecap="round" stroke-opacity="${n2(on ? 0.85 * fade : 0.25)}"/>`);
    }
    return;
  }
  if (id === "marketplace") {
    const [x, y, r] = g.nodes[6];
    const ex = Math.max(...g.nodes.slice(0, 6).map(([a]) => Math.abs(a - x))) + 9;
    const ey = Math.max(...g.nodes.slice(0, 6).map(([, b]) => Math.abs(b - y))) + 8;
    back.push(`<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(ex)}" ry="${n(ey)}" fill="none" stroke="${T0.acc}" stroke-width="0.6" stroke-opacity="0.3" stroke-dasharray="3 3"/>`);
    if (T != null) {
      for (const ev of evs) {
        if (ev.type === "wave") {
          const k = phase(ev, T);
          if (k != null) back.push(`<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(r + (ex - r) * eo(k))}" ry="${n(r + (ey - r) * eo(k))}" fill="none" stroke="${T0.acc}" stroke-width="${n2(1.4 * (1 - k) + 0.3)}" stroke-opacity="${n2(0.75 * (1 - k))}"/>`);
        }
        if (ev.type === "settle") {
          const k = phase(ev, T);
          if (k != null) top.push(glyphShape("diamond", x, y, r + 2 + 5 * eo(k), `fill="none" stroke="${T0.muted}" stroke-width="0.9" stroke-dasharray="1.6 1.8" stroke-opacity="${n2(0.9 * (1 - k))}"`));
        }
      }
    }
    if (labels) {
      const ph = evs.find((e) => e.type === "phases");
      const names = meta.hotl.auction?.phases ?? [];
      let i = 0;
      if (T != null) {
        for (let j = 0; j < ph.at.length; j++) if (T >= ph.at[j]) i = j;
      }
      const word = T == null ? "auction" : names[i] ?? "";
      top.push(label(F, 5, 8.6, T == null ? "auction phases" : `phase: ${word}${word === "settle" ? " (payment unsupported)" : ""}`, word === "settle" ? T0.muted : T0.acc, F.sk.label, "start", 600));
    }
    return;
  }
  if (id === "cluster") {
    for (const [gi, grp] of [[0, [0, 1, 2]], [1, [3, 4, 5]], [2, [6, 7, 8]]]) {
      const pts = grp.map((i) => g.nodes[i]);
      const cx = pts.reduce((s, p) => s + p[0], 0) / 3;
      const cy = pts.reduce((s, p) => s + p[1], 0) / 3;
      const pad = Math.max(...pts.map((p) => p[2])) + 4.2;
      const c = F.cols[grp[0]];
      const tri = `M${pts.map((p) => `${n(p[0])} ${n(p[1])}`).join("L")}Z`;
      back.push(`<path d="${tri}" fill="${c}" fill-opacity="0.1" stroke="${c}" stroke-opacity="0.1" stroke-width="${n2(pad * 2)}" stroke-linejoin="round"/>`);
      if (labels) top.push(gi === 2 ? label(F, cx + 31, cy + 1.5, "group C", sk.muted) : label(F, cx, Math.min(...pts.map((p) => p[1])) - pad - 1.2, `group ${"ABC"[gi]}`, sk.muted));
    }
    return;
  }
  if (id === "craid") {
    const ph = evs.find((e) => e.type === "phases");
    let cur = -1;
    if (T != null) {
      for (let j = 0; j < ph.at.length; j++) if (T >= ph.at[j]) cur = j;
    }
    g.phases.forEach((p, j) => {
      const [x] = g.nodes[p.node];
      const on2 = cur === j;
      top.push(label(F, x, 11, p.key, on2 ? T0.acc : T0.muted, on2 ? 7.4 : 6.4, "middle", 700));
      if (labels) top.push(label(F, x, 17.5, p.label, on2 ? T0.acc : T0.muted, 4));
    });
    const on = cur === 4;
    if (labels) top.push(label(F, 90, 101, "C \xB7 observation (never dependency)", on ? T0.info : T0.muted, 4.2));
    else top.push(label(F, 90, 99, "C", on ? T0.info : T0.muted, 5.6, "middle", 700));
    return;
  }
  if (id === "swarm" || id === "hybrid") {
    back.push(`<rect x="5" y="5" width="${W - 10}" height="${H - 10}" rx="9" fill="none" stroke="${T0.warn}" stroke-width="0.7" stroke-opacity="0.45" stroke-dasharray="3 3"/>`);
    if (labels) top.push(label(F, W - 9, H - 8, id === "swarm" ? "not inferred \xB7 needs bounded spawn" : "not inferred \xB7 needs explicit kinds", T0.warn, 4.2, "end"));
    return;
  }
  if (id === "solo" && labels) {
    top.push(label(F, 20, 64, "task", T0.muted), label(F, 140, 64, "result", T0.muted));
  }
  if (id === "solo") {
    back.push(`<circle cx="20" cy="54" r="1.6" fill="none" stroke="${T0.muted}" stroke-width="0.6" stroke-opacity="0.6"/><circle cx="140" cy="54" r="1.6" fill="none" stroke="${T0.muted}" stroke-width="0.6" stroke-opacity="0.6"/>`);
    back.push(`<path d="M24 54H${n(80 - g.nodes[0][2] - 2)}M${n(80 + g.nodes[0][2] + 2)} 54H136" stroke="${sk.edge}" stroke-width="${n2(sk.edgeW)}" stroke-opacity="0.45" stroke-dasharray="1.4 2.4"/>`);
  }
  if (id === "pipeline" && labels) top.push(label(F, CX, 92, "retry loops back on a failed check", T0.muted));
  if (id === "hierarchy" && labels) top.push(label(F, CX, 104, "delegate down \xB7 roll up", T0.muted));
}
function stateMarks(F, t, words) {
  const { state, T0, sk } = F;
  const x = W - 10;
  const y = 9;
  if (state === "paused") return `<g class="lk-el-mark" data-mark="pause"><rect x="${n(x - 2.6)}" y="${n(y - 3)}" width="1.7" height="6" rx="0.5" fill="${T0.muted}"/><rect x="${n(x + 0.9)}" y="${n(y - 3)}" width="1.7" height="6" rx="0.5" fill="${T0.muted}"/></g>`;
  if (state === "stale") return `<g class="lk-el-mark" data-mark="expired"><circle cx="${x}" cy="${y}" r="3.4" fill="none" stroke="${T0.muted}" stroke-width="0.8" stroke-dasharray="1.2 1.2"/><path d="M${x} ${n(y - 1.8)}V${y}H${n(x + 1.6)}" fill="none" stroke="${T0.muted}" stroke-width="0.7"/></g>`;
  if (state === "claimed") return `<g class="lk-el-mark" data-mark="hollow"><circle cx="${x}" cy="${y}" r="3" fill="none" stroke="${T0.warn}" stroke-width="1"/></g>`;
  if (state === "blocked") {
    const p = F.reduce ? 0.5 : 0.5 - 0.5 * Math.cos(TAU * t / (L / 2));
    return `<g class="lk-el-mark" data-mark="contain"><rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="10" fill="${T0.bad}" fill-opacity="${n2(0.03 + 0.04 * p)}" stroke="${T0.bad}" stroke-width="${n2(0.8 + 0.8 * p)}" stroke-opacity="${n2(0.35 + 0.45 * p)}"/><path d="M${n(x)} ${n(y - 3.4)}L${n(x + 3.4)} ${n(y + 2.6)}H${n(x - 3.4)}Z" fill="${T0.bad}"/><path d="M${n(x)} ${n(y - 1)}V${n(y + 0.9)}" stroke="${sk.bg}" stroke-width="0.8"/>` + (words ? label(F, x - 6, y + 2, "blocked", T0.bad, 4.6, "end", 600) : "") + "</g>";
  }
  if (state === "unknown") return `<g class="lk-el-mark" data-mark="unknown"><circle cx="${x}" cy="${y}" r="3" fill="none" stroke="${T0.muted}" stroke-width="0.7" stroke-dasharray="1 1.2"/></g>`;
  return "";
}
function badge(F) {
  const { state, T0 } = F;
  const c = T0[STATE_TONE[state] ?? "muted"];
  return `<g class="lk-el-badge"><circle cx="8" cy="${H - 7.4}" r="1.8" fill="${c}"/>${label(F, 12, H - 5.6, stateLabel(state).toLowerCase(), c, 4.8, "start", 600)}</g>`;
}
var TIER_WORD = { expressible: "expressible", "named-hybrid": "named hybrid", "not-inferred": "not inferred", unspecified: "unspecified" };
var NEEDS = {
  "policies.dynamic.allowed": "dynamic spawn",
  "finite maxChildren": "bounded spawn",
  "finite maxDepth": "bounded spawn",
  "reserved budget": "reserved budget",
  "explicit policies.kinds listing every active pattern": "explicit kinds"
};
function tierTone(th, sk, tier) {
  if (tier === "expressible") return hx(th.ok, sk.fg);
  if (tier === "named-hybrid") return hx(th.lock, sk.fg);
  if (tier === "not-inferred") return hx(th.warn, sk.fg);
  return sk.muted;
}
function elementPills(meta) {
  const out = [];
  if (meta.notInferred) {
    for (const need of [...new Set(meta.hotl.requires.map((r) => NEEDS[r] ?? r))]) out.push({ kind: "needs", text: `needs ${need}` });
    return out;
  }
  if (meta.id === "unknown") return [{ kind: "needs", text: "no class invented" }];
  for (const k of meta.hotl.kinds) out.push({ kind: "kind", text: k });
  if (meta.hotl.fanIn) out.push({ kind: "fanin", text: `fan-in ${meta.hotl.fanIn}` });
  if (meta.payment === "unsupported") out.push({ kind: "needs", text: "payment unsupported" });
  return out;
}
function renderElementCard(specOrId, t = 0, o = {}) {
  const spec = normalizeElement(specOrId);
  const meta = spec.meta;
  const th = theme(o.theme);
  const sk = skin(th);
  const T0 = tones(th, sk, meta);
  const tier = meta.tier;
  const stTone = T0[STATE_TONE[spec.state] ?? "muted"];
  const root = o.root !== false;
  const cls = `${root ? "lk-root " : ""}lk-el-card`;
  const attrs = [
    `class="${cls}"`,
    root ? `data-lk-theme="${esc(th.name)}"` : "",
    `data-element="${meta.id}"`,
    `data-family="${meta.family}"`,
    `data-status="${tier}"`,
    `data-state="${spec.state}"`,
    o.selected ? 'data-selected="true"' : "",
    o.interactive ? `role="button" tabindex="0" aria-pressed="${o.selected ? "true" : "false"}"` : "",
    `style="--lk-el-accent:${T0.acc};--lk-el-status:${tierTone(th, sk, tier)};--lk-el-state:${stTone}"`
  ].filter(Boolean).join(" ");
  const svg = renderElement(spec, t, { ...o, size: o.stageSize ?? null, showStatusBadge: false, labels: Boolean(o.labels) });
  const pills = elementPills(meta).map((p) => `<span class="lk-el-pill" data-kind="${p.kind}">${esc(p.text)}</span>`).join("");
  return `<article ${attrs}><header class="lk-el-head"><span class="lk-el-z">${meta.number}</span><span class="lk-el-sym">${esc(meta.symbol)}</span><span class="lk-el-status" data-status="${tier}"><i></i>${TIER_WORD[tier] ?? tier}</span></header><div class="lk-el-stage">${svg}</div><footer class="lk-el-foot"><h3 class="lk-el-name">${esc(spec.label)}</h3><p class="lk-el-desc">${esc(meta.description)}</p><div class="lk-el-pills">${pills}</div><span class="lk-el-state" data-state="${spec.state}"><i></i>${esc(stateLabel(spec.state))}</span></footer></article>`;
}
function renderElementsTable(listOrOpts, t = 0, opts = {}) {
  const list = Array.isArray(listOrOpts) ? listOrOpts : null;
  const o = list ? opts : { ...listOrOpts ?? {}, ...opts };
  const th = theme(o.theme);
  const defaults = {};
  for (const k of ["state", "provider", "effort"]) if (o[k] != null) defaults[k] = o[k];
  const specs = (list ?? ELEMENT_FAMILIES.flatMap((f) => f.ids)).map((x) => ({ ...defaults, ...typeof x === "string" ? { id: x } : x }));
  if (!list && o.includeUnknown) specs.push({ ...defaults, id: "unknown" });
  const byFam = /* @__PURE__ */ new Map();
  for (const s of specs) {
    const fam = elementMeta(s.id).family;
    if (!byFam.has(fam)) byFam.set(fam, []);
    byFam.get(fam).push(s);
  }
  const fams = [...ELEMENT_FAMILIES, { id: "unknown", label: "Fail closed", blurb: "Undeclared topology: the decoder stays dashed." }];
  const cardOpts = { ...o, theme: th, root: false };
  const blocks = fams.filter((f) => byFam.has(f.id)).map((f) => `<section class="lk-el-family" data-family="${f.id}"><header class="lk-el-fam-head"><h2>${esc(f.label)}</h2><p>${esc(f.blurb)}</p></header><div class="lk-el-grid">${byFam.get(f.id).map((s) => renderElementCard(s, t, { ...cardOpts, selected: o.selected != null && elementMeta(s.id).id === o.selected })).join("")}</div></section>`);
  return `<div class="lk-root lk-el-table" data-lk-theme="${esc(th.name)}">${blocks.join("")}</div>`;
}

// src/mount.js
var KEEP = 400;
function createLanesStore({ config = [], clock = () => 0 } = {}) {
  let cfg = config;
  let call = { state: "idle", at: 0, prev: null };
  let explicit = false;
  let reads = [];
  let fx = [];
  let view = { call, lanes: [], epoch: 0, feed: { epoch: 0, items: [], bumps: [] }, fx: [] };
  function derive() {
    const now = clock();
    const v = buildView(reads, cfg, now, { call, fx });
    const autoState = v.lanes.some((l) => l.state === "thinking") ? "thinking" : "idle";
    if (!explicit && call.state !== autoState) call = { ...call, prev: call.state, at: now, state: autoState };
    v.call = call;
    return v;
  }
  return {
    /** Feed one Blackboard.read() JSON (or z0live lane status). `config` optionally replaces the lane list. */
    update(json, nextConfig) {
      if (nextConfig) cfg = nextConfig;
      if (json) {
        const at = clock();
        const prev = reads.length ? reads[reads.length - 1].read : null;
        fx.push(...fxFromReads(prev, json, at));
        reads.push({ at, read: json });
        if (reads.length > KEEP) reads = reads.slice(-KEEP);
        if (fx.length > KEEP) fx = fx.slice(-KEEP);
      }
      view = derive();
      return view;
    },
    /** Set the voice's state (idle / listening / thinking / answered / verified / corrected / barge-in / council ...). */
    setCall(state, extra = {}) {
      explicit = state != null;
      const now = clock();
      const next = state ?? "idle";
      call = { ...call, ...extra, ...next !== call.state ? { prev: call.state, at: now } : {}, state: next };
      if (extra.said !== void 0) call.saidAt = extra.saidAt ?? now;
      if (extra.heard !== void 0) call.heardAt = extra.heardAt ?? now;
      view = derive();
      return view;
    },
    get view() {
      return view;
    }
  };
}
var reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
function createLoop(draw, { fps = 30, reduce = "auto", now = () => performance.now() / 1e3 } = {}) {
  const t0 = now();
  let raf = 0;
  let lastDraw = -1;
  let seekT = null;
  let pauseAt = null;
  let pausedFor = 0;
  const isReduced = () => reduce === "auto" ? reducedMotion() : Boolean(reduce);
  const clock = () => seekT ?? now() - t0;
  const orbitClock = () => pauseAt != null ? pauseAt : clock() - pausedFor;
  const frame = () => draw(clock(), orbitClock(), isReduced());
  const tick = () => {
    raf = 0;
    if (typeof document !== "undefined" && document.hidden) return;
    const t = clock();
    if (t - lastDraw >= 1 / fps - 2e-3) {
      lastDraw = t;
      frame();
    }
    if (!isReduced() && seekT == null) raf = requestAnimationFrame(tick);
  };
  const start = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };
  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };
  const onVis = () => {
    if (!document.hidden) start();
  };
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVis);
  const cleanups = [];
  return {
    start,
    stop,
    frame,
    clock,
    /** Freeze at t (frame-exact capture); seek(null) resumes the live clock. */
    seek(t) {
      seekT = t;
      pauseAt = null;
      pausedFor = 0;
      if (t == null) start();
      else {
        stop();
        frame();
      }
    },
    /** Pause the planets while the pointer is over `el` (the voice orb keeps moving). */
    hover(el) {
      const enter = () => {
        if (pauseAt == null) pauseAt = orbitClock();
      };
      const leave = () => {
        if (pauseAt != null) {
          pausedFor = clock() - pauseAt;
          pauseAt = null;
        }
      };
      el.addEventListener("pointerenter", enter);
      el.addEventListener("pointerleave", leave);
      cleanups.push(() => {
        el.removeEventListener("pointerenter", enter);
        el.removeEventListener("pointerleave", leave);
      });
    },
    paused: () => pauseAt != null,
    kick() {
      isReduced() || seekT != null ? frame() : start();
    },
    destroy() {
      stop();
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVis);
      cleanups.forEach((f) => f());
    }
  };
}
var setHtml = (el, html, cache3, k) => {
  if (cache3[k] === html) return;
  cache3[k] = html;
  el.innerHTML = html;
};
function placeFlights(el) {
  const sc = el.getBoundingClientRect().width / el.offsetWidth || 1;
  for (const dot of el.querySelectorAll(".lk-cb-fly[data-from]")) {
    const id = CSS.escape(dot.dataset.from);
    const src = el.querySelector(`.lk-chips-host [data-lk-chip="${id}"] .lk-swatch, .lk-rail-host .lk-row[data-lane="${id}"] .lk-swatch`);
    if (!src) continue;
    dot.style.transform = "none";
    const d = dot.getBoundingClientRect();
    dot.style.transform = "";
    const s = src.getBoundingClientRect();
    dot.style.setProperty("--lk-fx", `${n2((s.left + s.width / 2 - (d.left + d.width / 2)) / sc)}px`);
    dot.style.setProperty("--lk-fy", `${n2((s.top + s.height / 2 - (d.top + d.height / 2)) / sc)}px`);
  }
}
var WIDE_SKELETON = '<div class="lk-grid"><div class="lk-stage"><div class="lk-orbit-host"></div><div class="lk-call-host"></div></div><div class="lk-rail-host"></div><div class="lk-feed-host"></div></div>';
function mountLanesPanel(el, opts = {}) {
  const th = theme(opts.theme);
  el.classList.add("lk-root", "lk-panel");
  el.dataset.lkTheme = th.name;
  const board = opts.board === "v2" ? "v2" : "v1";
  el.dataset.lkBoard = board;
  let devOpen = opts.dev === true;
  const want = opts.layout ?? "auto";
  const pick2 = () => want === "auto" ? (el.clientWidth || el.getBoundingClientRect?.().width || 1e4) < PHONE_MAX ? "phone" : "wide" : want;
  let layout = null;
  let cache3 = {};
  const host = (k) => el.querySelector(`.lk-${k}-host`);
  const ui = { sheet: false, at: null, focus: null };
  const uiNow = () => performance.now() / 1e3;
  let uiRaf = 0;
  let fixed = null;
  let loop;
  let dims = { w: 390, h: 844 };
  const measure = () => {
    dims = { w: el.clientWidth || dims.w, h: el.clientHeight || dims.h };
  };
  const orbFit = () => Math.round(Math.max(164, Math.min(232, dims.w * 0.56, dims.h * 0.25)));
  function build2() {
    measure();
    layout = pick2();
    el.dataset.lkLayout = layout;
    el.innerHTML = layout === "phone" ? PHONE_SKELETON : WIDE_SKELETON;
    cache3 = {};
    loop.hover(host("orbit"));
  }
  const store = createLanesStore({ config: opts.config, clock: () => loop.clock() });
  loop = createLoop((t, orbitT, reduce) => {
    const view = fixed ?? store.view;
    const o = { theme: th, size: opts.size, reduce, orbitT, paused: loop.paused(), max: opts.max, orb: opts.orb, board, dev: devOpen };
    if (layout === "phone") {
      const scripted = view?.ui;
      const p = phoneParts(view, t, { ...o, phoneSize: opts.phoneSize ?? orbFit(), ui: scripted ?? ui, uiT: scripted ? t : uiNow() });
      setHtml(host("top"), p.top, cache3, "top");
      host("orbit").innerHTML = p.orbit;
      setHtml(host("caption"), p.caption, cache3, "caption");
      setHtml(host("chips"), p.chips, cache3, "chips");
      const know = host("know");
      if (cache3.know !== p.know) {
        const list = know.querySelector(".lk-know-list");
        if (list && p.know.startsWith('<section class="lk-know"')) {
          const next = document.createElement("template");
          next.innerHTML = p.know;
          know.querySelector(".lk-count").textContent = next.content.querySelector(".lk-count").textContent;
          list.replaceChildren(...next.content.querySelector(".lk-know-list").childNodes);
          cache3.know = p.know;
        } else setHtml(know, p.know, cache3, "know");
      }
      const peek = el.querySelector(".lk-sheet-peek");
      setHtml(peek, p.peek, cache3, "peek");
      peek.setAttribute("aria-expanded", String(p.sheet > 0.5));
      setHtml(el.querySelector(".lk-sheet-body"), p.body, cache3, "body");
      el.style.setProperty("--lk-sheet", n2(p.sheet));
      el.querySelector(".lk-sheet").toggleAttribute("data-open", p.sheet > 0.5);
      if (board === "v2") placeFlights(el);
      return;
    }
    const parts = panelParts(view, t, o);
    host("orbit").innerHTML = parts.orbit;
    setHtml(host("call"), parts.call, cache3, "call");
    setHtml(host("rail"), parts.rail, cache3, "rail");
    setHtml(host("feed"), parts.feed, cache3, "feed");
    if (board === "v2") placeFlights(el);
  }, { fps: opts.fps, reduce: opts.reduce });
  build2();
  const animateUi = () => {
    if (uiRaf) cancelAnimationFrame(uiRaf);
    const until = uiNow() + (th.motion?.ease ?? 0.44) + 0.08;
    const step = () => {
      loop.frame();
      uiRaf = uiNow() < until ? requestAnimationFrame(step) : 0;
    };
    uiRaf = requestAnimationFrame(step);
  };
  function sheet(open, focus = null) {
    if (open !== ui.sheet) {
      ui.sheet = open;
      ui.at = uiNow();
    }
    if (open) ui.focus = focus ?? null;
    animateUi();
  }
  const onClick = (e) => {
    if (e.target.closest?.("[data-lk-dev]")) {
      devOpen = !devOpen;
      loop.frame();
      return;
    }
    if (layout !== "phone") return;
    const chip = e.target.closest?.("[data-lk-chip]");
    if (chip) {
      const id = chip.dataset.lkChip;
      ui.sheet && ui.focus === id ? sheet(false) : sheet(true, id);
      return;
    }
    if (e.target.closest?.("[data-lk-sheet]")) {
      sheet(!ui.sheet);
      return;
    }
    if (e.target.closest?.("[data-lk-scrim]")) sheet(false);
  };
  el.addEventListener("click", onClick);
  let ro = null;
  if (typeof ResizeObserver === "function") {
    ro = new ResizeObserver(() => {
      if (pick2() !== layout) build2();
      else measure();
      loop.frame();
    });
    ro.observe(el);
  }
  loop.start();
  return {
    update(json, config) {
      fixed = null;
      store.update(json, config);
      loop.kick();
    },
    setCall(state, extra) {
      fixed = null;
      store.setCall(state, extra);
      loop.kick();
    },
    /** Draw an explicit view at t (scripted timelines, films). */
    render(view, t) {
      fixed = view;
      loop.seek(t);
    },
    seek: (t) => loop.seek(t),
    /** Phone layout: open or close the bottom sheet, optionally on one lane's detail. */
    sheet,
    get layout() {
      return layout;
    },
    get view() {
      return fixed ?? store.view;
    },
    destroy() {
      loop.destroy();
      ro?.disconnect();
      el.removeEventListener("click", onClick);
      if (uiRaf) cancelAnimationFrame(uiRaf);
      el.innerHTML = "";
    }
  };
}
function mountVoiceOrb(el, opts = {}) {
  const th = theme(opts.theme);
  const adapter = orbAdapter(opts.orb, th);
  el.classList.add("lk-root");
  el.dataset.lkTheme = th.name;
  if (typeof adapter.mount === "function") return adapter.mount(el, { ...opts, theme: th });
  let state = opts.state ?? "idle";
  let level2 = opts.level;
  let prev = null;
  let since = null;
  let loop;
  loop = createLoop((t, _o, reduce) => {
    el.innerHTML = renderVoiceOrb(state, t, { theme: th, size: opts.size, reduce, orb: opts.orb, prev, since, level: level2 });
  }, opts);
  loop.start();
  return {
    setState(s) {
      if (s !== state) {
        prev = state;
        since = loop.clock();
        state = s;
      }
      loop.kick();
    },
    /** A host's smoothed 0..1 voice level (mic or playback); orbs that take one (jarvis-orb) liven with it. */
    setLevel(v) {
      level2 = Math.max(0, Math.min(1, Number(v) || 0));
      loop.kick();
    },
    seek: (t) => loop.seek(t),
    destroy() {
      loop.destroy();
      el.innerHTML = "";
    }
  };
}
function mountLaneOrbit(el, opts = {}) {
  let loop;
  const store = createLanesStore({ config: opts.config, clock: () => loop.clock() });
  el.classList.add("lk-root");
  el.dataset.lkTheme = theme(opts.theme).name;
  loop = createLoop((t, orbitT, reduce) => {
    el.innerHTML = renderLaneOrbit(store.view, t, { theme: opts.theme, size: opts.size, reduce, orbitT, paused: loop.paused() });
  }, opts);
  loop.hover(el);
  loop.start();
  return { update(json, config) {
    store.update(json, config);
    loop.kick();
  }, setCall(s, x) {
    store.setCall(s, x);
    loop.kick();
  }, seek: (t) => loop.seek(t), destroy() {
    loop.destroy();
    el.innerHTML = "";
  } };
}
function mountLaneRail(el, opts = {}) {
  let loop;
  const store = createLanesStore({ config: opts.config, clock: () => loop.clock() });
  const cache3 = {};
  el.classList.add("lk-root");
  el.dataset.lkTheme = theme(opts.theme).name;
  loop = createLoop((t, _o, reduce) => setHtml(el, renderLaneRail(store.view, t, { theme: opts.theme, reduce }), cache3, "r"), { ...opts, fps: opts.fps ?? 20 });
  loop.start();
  return { update(json, config) {
    store.update(json, config);
    loop.kick();
  }, seek: (t) => loop.seek(t), destroy() {
    loop.destroy();
    el.innerHTML = "";
  } };
}
function mountBlackboardFeed(el, opts = {}) {
  let loop;
  const store = createLanesStore({ config: opts.config, clock: () => loop.clock() });
  const cache3 = {};
  el.classList.add("lk-root");
  el.dataset.lkTheme = theme(opts.theme).name;
  loop = createLoop((t, _o, reduce) => setHtml(el, renderBlackboardFeed(store.view.feed, t, { theme: opts.theme, reduce, lanes: store.view.lanes, max: opts.max }), cache3, "f"), { ...opts, fps: opts.fps ?? 20 });
  loop.start();
  return { update(json, config) {
    store.update(json, config);
    loop.kick();
  }, seek: (t) => loop.seek(t), destroy() {
    loop.destroy();
    el.innerHTML = "";
  } };
}
function mountElementWith(render, el, opts) {
  let th = theme(opts.theme);
  let spec = opts.spec ?? opts.element ?? opts.id ?? "unknown";
  let state = opts.state ?? null;
  const cache3 = {};
  const asObj = (s) => typeof s === "string" ? { id: s } : s && typeof s === "object" ? s : { id: "unknown" };
  const current = () => state ? { ...asObj(spec), state } : spec;
  el.classList.add("lk-root");
  el.dataset.lkTheme = th.name;
  let loop;
  loop = createLoop((t, orbitT, reduce) => {
    setHtml(el, render(current(), orbitT, { ...opts, theme: th, reduce, root: false, size: opts.size ?? null }), cache3, "el");
  }, opts);
  if (opts.hover !== false && typeof el.addEventListener === "function") loop.hover(el);
  loop.start();
  return {
    /** Replace the element spec (an id or `{ id, state, provider, effort, nodes, ... }`). */
    update(next) {
      if (next != null) {
        spec = next;
        if (typeof next === "object" && next.state) state = next.state;
      }
      loop.kick();
    },
    /** Set the observed runtime state: running / claimed / paused / stale / blocked. */
    setState(s) {
      state = s ?? null;
      loop.kick();
    },
    setTheme(name) {
      th = theme(name);
      el.dataset.lkTheme = th.name;
      loop.kick();
    },
    seek: (t) => loop.seek(t),
    get spec() {
      return current();
    },
    destroy() {
      loop.destroy();
      el.innerHTML = "";
    }
  };
}
function mountElement(el, opts = {}) {
  return mountElementWith(renderElement, el, opts);
}
function mountElementCard(el, opts = {}) {
  return mountElementWith(renderElementCard, el, opts);
}
export {
  AODL_GRAPHS,
  AODL_IR_MAP,
  AODL_SOURCE,
  AODL_VISUAL,
  CALL_WORD,
  CATALOG,
  CB_LAYOUT,
  CLAIMED_SLOW,
  CONTEXT_CAP,
  CONTEXT_KINDS,
  CRAID_KINDS,
  EFFORT_PIPS,
  ELEMENTS,
  ELEMENT_FAMILIES,
  ELEMENT_IDS,
  ELEMENT_LOOP,
  ELEMENT_STATES,
  ELEMENT_VIEW,
  EPOCH_R,
  FX_DUR,
  ICE_INPUT,
  MOOD_OF as JARVIS_MOOD,
  LAND,
  LANE_STATES,
  LANE_WEIGHT,
  LEAD_ORDER,
  LOOP,
  ORB,
  ORBIT_R,
  ORB_MODE,
  ORB_STATES,
  PERIOD,
  PHONE_MAX,
  PLANET,
  ROLES,
  SLATE_Y,
  SPEECH_CPS,
  SPLIT_S,
  STILL_STATES,
  StaleEpoch,
  THEMES,
  THEME_NAMES,
  TYPE_CPS,
  VERIFIED_FLOOR,
  VIEW,
  VIEW_H,
  WORDS_PER_S,
  angularSpeed,
  badges,
  buildView,
  callAt,
  cardKind,
  chainOf,
  combineConfidence,
  compactJson,
  contextBoard,
  contextInit,
  contextReduce,
  contextTimeline,
  councilStatus,
  createBlackboard,
  createLanesStore,
  createLoop,
  createScenario,
  deriveLanes,
  editSlot,
  elementFromAodl,
  elementMeta,
  elementPills,
  elementSpecFromAodl,
  eo,
  feedFrom,
  feedInit,
  feedReduce,
  fxFrom,
  fxFromReads,
  iceOrbAdapter,
  inferRole,
  io,
  isHeard,
  isLaneStatus,
  jarvisVectorAdapter,
  knowRows,
  laneHue,
  lanePeriod,
  laneRow,
  laneSplit,
  lerp2 as lerp,
  liveFx,
  mountBlackboardFeed,
  mountElement,
  mountElementCard,
  mountLaneOrbit,
  mountLaneRail,
  mountLanesPanel,
  mountVoiceOrb,
  normalize,
  normalizeElement,
  orbAdapter,
  orbAdapters,
  orbMode,
  orbitLayout,
  orbitRadius,
  ownerOf,
  panelParts,
  phoneParts,
  prog,
  rankCards,
  readContext,
  registerOrbAdapter,
  renderBlackboardFeed,
  renderCallLine,
  renderContextBoard,
  renderElement,
  renderElementCard,
  renderElementsTable,
  renderKnowFeed,
  renderLaneChips,
  renderLaneOrbit,
  renderLaneRail,
  renderLanesPanel,
  renderPhoneCaption,
  renderPhonePanel,
  renderPhoneTop,
  renderSheetBody,
  renderSheetPeek,
  renderVoiceOrb,
  renderVoiceSees,
  roleTint,
  sheetOpen,
  shortLabel,
  spring,
  springK,
  stateTone,
  streamWords,
  supersededOf,
  theme,
  thinkingOrbsAdapter,
  trailPoint,
  typed,
  voiceOrbMarks,
  win
};

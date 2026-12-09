import { d as __toESM, l as require_react, o as require_jsx_runtime } from "./protocol-CxI9IX4R.js";
import { c as rippleSequencer, o as withT, s as gateEvent } from "./index-CY1qxdtK.js";
import { a as useFollow, i as RoomStrip, n as PresenceBar, o as useRoom, r as RemoteCursors, s as connectStageVoice, t as InviteSheet } from "./boot-CiiwrYOM.js";
// node_modules/atlas-engine/src/core/layout.js
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var TAU$2 = Math.PI * 2;
var LAYOUT = Object.freeze({
	rows: 7,
	spacing: 15,
	gapTop: 5,
	gapMid: 1.4,
	minR: 240,
	share: "count",
	squeeze: .62
});
var nameOf = (t) => t.name ?? t.title ?? t.id;
var byRank = (x, y) => (x[2] ?? 0) - (y[2] ?? 0) || String(x[0]).localeCompare(String(y[0]));
var defaultOrder = (a, b) => (a.sort ?? 999) - (b.sort ?? 999) || String(nameOf(a)).localeCompare(String(nameOf(b)));
function buildHierarchy(items, { pathOf, leafOrder = defaultOrder, title = "Atlas" } = {}) {
	const root = {
		id: "root",
		level: 0,
		name: title,
		children: [],
		a: 0,
		x: 0,
		y: 0
	};
	const byId = /* @__PURE__ */ new Map([["root", root]]);
	const node = (id, level, name, parent, extra) => {
		let n = byId.get(id);
		if (!n) {
			n = {
				id,
				level,
				name,
				parent,
				children: [],
				...extra
			};
			byId.set(id, n);
			parent.children.push(n);
		}
		return n;
	};
	const groups = /* @__PURE__ */ new Map();
	for (const t of items) {
		const p = pathOf(t), k = p.map((s) => s[0]).join("|");
		if (!groups.has(k)) groups.set(k, {
			p,
			list: []
		});
		groups.get(k).list.push(t);
	}
	const ordered = [...groups.values()].sort((x, y) => byRank(x.p[0], y.p[0]) || byRank(x.p[1], y.p[1]) || byRank(x.p[2], y.p[2]));
	const wedges = [];
	for (const { p: [a, b, c], list } of ordered) {
		const top = a[0], tint = b[3];
		const fn = node("f:" + top, 1, a[1], root, { top });
		const fa = node(`a:${top}:${b[0]}`, 2, b[1], fn, {
			top,
			mid: b[0],
			tint
		});
		const st = node(`s:${top}:${b[0]}:${c[0]}`, 3, c[1], fa, {
			top,
			mid: b[0],
			group: c[0],
			tint
		});
		list.sort(leafOrder);
		st.items = list;
		wedges.push(st);
	}
	return {
		root,
		byId,
		wedges
	};
}
function spread1D(xs, gap) {
	const n = xs.length;
	if (n <= 1) return xs.slice();
	const out = xs.slice();
	for (let pass = 0; pass < 8; pass++) for (let i = 1; i < n; i++) if (out[i] - out[i - 1] < gap) {
		const m = (out[i] + out[i - 1]) / 2;
		out[i - 1] = m - gap / 2;
		out[i] = m + gap / 2;
	}
	const mean0 = xs.reduce((a, b) => a + b, 0) / n, mean1 = out.reduce((a, b) => a + b, 0) / n;
	return out.map((v) => v + (mean0 - mean1));
}
function radialLayout(items, { pathOf, leafOrder = defaultOrder, title = "Atlas", ...o } = {}) {
	const { rows: ROWS, spacing: SPACING, gapTop, gapMid, minR, share, squeeze } = {
		...LAYOUT,
		...o
	};
	if (![
		"count",
		"sqrt",
		"equal"
	].includes(share)) throw new Error(`layout.share must be count, sqrt or equal, not ${share}`);
	const { root, byId, wedges } = buildHierarchy(items, {
		pathOf,
		leafOrder,
		title
	});
	const per = /* @__PURE__ */ new Map();
	let last = null;
	for (const st of wedges) {
		st.cols = Math.max(1, Math.ceil(st.items.length / ROWS));
		per.set(st.top, (per.get(st.top) ?? 0) + st.cols + (st.top !== last ? gapTop : gapMid));
		last = st.top;
	}
	const slots = [...per.values()].reduce((a, b) => a + b, 0);
	const weight = (n) => share === "equal" ? 1 : share === "sqrt" ? Math.sqrt(n) : n, W = [...per.values()].reduce((a, n) => a + weight(n), 0) || 1;
	const stepOf = new Map([...per].map(([k, n]) => [k, TAU$2 * weight(n) / W / n]));
	const step = TAU$2 / Math.max(slots, 1), tight = Math.min(step, ...stepOf.values());
	const R4 = Math.max(minR, slots * SPACING / TAU$2, SPACING * squeeze / (tight || step));
	const radii = [
		0,
		R4 * .3,
		R4 * .55,
		R4 * .8,
		R4
	];
	const leaves = [];
	let at = -Math.PI / 2;
	last = null;
	for (const st of wedges) {
		const sp = stepOf.get(st.top) ?? step;
		at += (st.top !== last ? gapTop : gapMid) * sp;
		last = st.top;
		st.step = sp;
		st.a0 = at;
		st.a1 = st.a0 + (st.cols - 1) * sp;
		st.items.forEach((t, k) => {
			const row = Math.floor(k / st.cols), col = k % st.cols, a = st.a0 + col * sp, r = R4 + 14 + row * SPACING * .92;
			const leaf = {
				id: t.id,
				level: 4,
				name: nameOf(t),
				t,
				parent: st,
				children: [],
				top: st.top,
				tint: st.tint,
				a,
				r,
				x: Math.cos(a) * r,
				y: Math.sin(a) * r
			};
			byId.set(t.id, leaf);
			st.children.push(leaf);
			leaves.push(leaf);
		});
		st.rm = R4 + 14 + (Math.ceil(st.items.length / st.cols) - 1) * SPACING * .46;
		at += st.cols * sp;
	}
	const angle = (n) => n.level === 4 ? n.a : n.level === 3 ? (n.a0 + n.a1) / 2 : (angle(n.children[0]) + angle(n.children[n.children.length - 1])) / 2;
	for (const n of byId.values()) if (n.level > 0 && n.level < 4) {
		n.a = angle(n);
		n.x = Math.cos(n.a) * radii[n.level];
		n.y = Math.sin(n.a) * radii[n.level];
	}
	const outer = R4 + 14 + ROWS * SPACING;
	return {
		mode: "radial",
		root,
		byId,
		leaves,
		wedges,
		R4,
		radii,
		step,
		share,
		outer,
		bounds: {
			x0: -outer,
			y0: -outer,
			x1: outer,
			y1: outer
		}
	};
}
function treeLayout(items, { pathOf, leafOrder = defaultOrder, title = "Atlas", cardW = 64, cardH = 80, cardGap = 12 } = {}) {
	const { root, byId, wedges } = buildHierarchy(items, {
		pathOf,
		leafOrder,
		title
	});
	const leaves = [];
	for (const st of wedges) for (const t of st.items) {
		const leaf = {
			id: t.id,
			level: 4,
			name: nameOf(t),
			t,
			parent: st,
			children: [],
			top: st.top,
			tint: st.tint,
			a: Math.PI / 2,
			r: 0,
			x: 0,
			y: 0,
			cardW,
			cardH
		};
		byId.set(t.id, leaf);
		st.children.push(leaf);
		leaves.push(leaf);
	}
	const N = leaves.length;
	const cols = Math.max(4, Math.min(18, Math.ceil(Math.sqrt(Math.max(1, N) * 2.1))));
	const rows = Math.max(1, Math.ceil(N / cols));
	const cellX = cardW + cardGap, cellY = cardH + cardGap;
	const wallW = Math.max(760, (Math.min(N, cols) - 1) * cellX + cardW);
	const staggerWedges = wedges.length > 12;
	const y1 = -300, y2 = -130, y3a = 55, y3b = staggerWedges ? 165 : 55, y4 = staggerWedges ? 330 : 225;
	root.x = 0;
	root.y = -420;
	root.a = -Math.PI / 2;
	leaves.forEach((leaf, i) => {
		const col = Math.floor(i / rows), row = i % rows;
		leaf.x = -((Math.max(1, Math.ceil(N / rows)) - 1) * cellX) / 2 + col * cellX;
		leaf.y = y4 + row * cellY + (col % 2 ? cellY * .14 : 0);
		leaf.r = Math.hypot(leaf.x, leaf.y);
		leaf.a = Math.atan2(leaf.y, leaf.x);
	});
	const wSpan = Math.max(wallW, wedges.length * (staggerWedges ? 64 : 112));
	const wXs = spread1D(wedges.map((st, i) => {
		const avg = st.children.length ? st.children.reduce((s, c) => s + c.x, 0) / st.children.length : 0;
		const even = wedges.length > 1 ? -wSpan / 2 + i / (wedges.length - 1) * wSpan : 0;
		return .45 * avg + .55 * even;
	}), staggerWedges ? 62 : 106);
	wedges.forEach((st, i) => {
		st.x = wXs[i];
		st.y = staggerWedges && i % 2 ? y3b : y3a;
		st.a = Math.PI / 2;
		st.a0 = 0;
		st.a1 = 0;
		st.step = .05;
		st.rm = st.y;
	});
	const doms = root.children.flatMap((op) => op.children);
	const dXs = spread1D(doms.map((d) => d.children.reduce((s, c) => s + c.x, 0) / Math.max(1, d.children.length)), 114);
	doms.forEach((d, i) => {
		d.x = dXs[i];
		d.y = y2;
		d.a = Math.PI / 2;
	});
	const ops = root.children;
	const oXs = spread1D(ops.map((op) => op.children.reduce((s, c) => s + c.x, 0) / Math.max(1, op.children.length)), Math.max(210, wSpan / Math.max(1, ops.length + .5)));
	ops.forEach((op, i) => {
		op.x = oXs[i];
		op.y = y1;
		op.a = -Math.PI / 2;
	});
	let x0 = 1e400, y0 = 1e400, x1 = -1e400, y1b = -1e400;
	for (const n of byId.values()) {
		if (n.level === 0) continue;
		const hw = n.level === 4 ? cardW / 2 + 12 : 64, hh = n.level === 4 ? cardH / 2 + 16 : 44;
		x0 = Math.min(x0, n.x - hw);
		x1 = Math.max(x1, n.x + hw);
		y0 = Math.min(y0, n.y - hh);
		y1b = Math.max(y1b, n.y + hh);
	}
	if (!isFinite(x0)) {
		x0 = -400;
		x1 = 400;
		y0 = -300;
		y1b = 400;
	}
	const outer = Math.max(Math.abs(x0), Math.abs(x1), Math.abs(y0), Math.abs(y1b), 420);
	const bands = [
		{
			level: 1,
			y: y1
		},
		{
			level: 2,
			y: y2
		},
		{
			level: 3,
			y: y3a
		},
		{
			level: 4,
			y: y4 - cardH / 2 - 22
		}
	];
	return {
		mode: "tree",
		root,
		byId,
		leaves,
		wedges,
		R4: outer * .72,
		radii: [
			0,
			200,
			400,
			600,
			outer
		],
		step: .05,
		share: "count",
		outer,
		cardW,
		cardH,
		bands,
		bounds: {
			x0,
			y0,
			x1,
			y1: y1b
		}
	};
}
function wallLayout(items, { pathOf, leafOrder = defaultOrder, title = "Atlas", cardW = 86, cardH = 108, cardGap = 16 } = {}) {
	const { root, byId, wedges } = buildHierarchy(items, {
		pathOf,
		leafOrder,
		title
	});
	const leaves = [];
	for (const st of wedges) for (const t of st.items) {
		const leaf = {
			id: t.id,
			level: 4,
			name: nameOf(t),
			t,
			parent: st,
			children: [],
			top: st.top,
			tint: st.tint,
			a: 0,
			r: 0,
			x: 0,
			y: 0,
			cardW,
			cardH
		};
		byId.set(t.id, leaf);
		st.children.push(leaf);
		leaves.push(leaf);
	}
	const N = leaves.length;
	const cols = Math.max(3, Math.min(12, Math.round(Math.sqrt(Math.max(1, N) * 1.45))));
	const rows = Math.max(1, Math.ceil(N / cols));
	const cellX = cardW + cardGap, cellY = cardH + cardGap;
	const gridW = (Math.min(Math.max(1, N), cols) - 1) * cellX;
	const gridH = (rows - 1) * cellY;
	leaves.forEach((leaf, i) => {
		const col = i % cols, row = Math.floor(i / cols);
		leaf.x = -gridW / 2 + col * cellX + 120;
		leaf.y = -gridH / 2 + row * cellY + (col % 2 ? 18 : 0);
		leaf.r = Math.hypot(leaf.x, leaf.y);
		leaf.a = Math.atan2(leaf.y, leaf.x);
	});
	const wallLeft = leaves.length ? Math.min(...leaves.map((l) => l.x)) - cardW / 2 : -300;
	const x3 = wallLeft - 115, x2 = wallLeft - 245, x1 = wallLeft - 385;
	const railH = Math.max(gridH, wedges.length * 42, 480);
	root.x = x1 - 110;
	root.y = 0;
	root.a = Math.PI;
	wedges.forEach((st, i) => {
		st.x = x3;
		st.y = wedges.length > 1 ? -railH / 2 + i / (wedges.length - 1) * railH : 0;
		st.a = Math.PI;
		st.a0 = 0;
		st.a1 = 0;
		st.step = .05;
		st.rm = st.y;
	});
	const doms = root.children.flatMap((op) => op.children);
	const dYs = spread1D(doms.map((d) => d.children.reduce((s, c) => s + c.y, 0) / Math.max(1, d.children.length)), 48);
	doms.forEach((d, i) => {
		d.x = x2;
		d.y = dYs[i];
		d.a = Math.PI;
	});
	const ops = root.children;
	const oYs = spread1D(ops.map((op) => op.children.reduce((s, c) => s + c.y, 0) / Math.max(1, op.children.length)), 96);
	ops.forEach((op, i) => {
		op.x = x1;
		op.y = oYs[i];
		op.a = Math.PI;
	});
	let x0 = 1e400, y0 = 1e400, x1b = -1e400, y1b = -1e400;
	for (const n of byId.values()) {
		if (n.level === 0) continue;
		const hw = n.level === 4 ? cardW / 2 + 12 : n.level === 1 ? 160 : 88, hh = n.level === 4 ? cardH / 2 + 16 : 36;
		x0 = Math.min(x0, n.x - hw);
		x1b = Math.max(x1b, n.x + hw);
		y0 = Math.min(y0, n.y - hh);
		y1b = Math.max(y1b, n.y + hh);
	}
	if (!isFinite(x0)) {
		x0 = -400;
		x1b = 400;
		y0 = -300;
		y1b = 300;
	}
	const outer = Math.max(Math.abs(x0), Math.abs(x1b), Math.abs(y0), Math.abs(y1b), 420);
	return {
		mode: "wall",
		root,
		byId,
		leaves,
		wedges,
		R4: outer * .72,
		radii: [
			0,
			200,
			400,
			600,
			outer
		],
		step: .05,
		share: "count",
		outer,
		cardW,
		cardH,
		bounds: {
			x0,
			y0,
			x1: x1b,
			y1: y1b
		}
	};
}
function atlasLayout(items, { mode = "radial", ...opts } = {}) {
	if (mode === "tree") return treeLayout(items, opts);
	if (mode === "wall") return wallLayout(items, opts);
	return radialLayout(items, opts);
}
// node_modules/atlas-engine/src/core/color.js
var clamp$1 = (x, a, b) => Math.max(a, Math.min(b, x));
var parse = (c) => {
	let m = /^#([0-9a-f]{6})$/i.exec(c);
	if (m) {
		const v = parseInt(m[1], 16);
		return [
			v >> 16,
			v >> 8 & 255,
			v & 255
		];
	}
	m = /^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/.exec(c);
	if (m) return m.slice(1).map(Number);
	m = /^hsl\(([\d.]+),\s*([\d.]+)%,\s*([\d.]+)%\)$/.exec(c);
	if (m) return {
		h: +m[1],
		s: +m[2],
		l: +m[3]
	};
	return null;
};
function shade(c, [dh, dl] = [0, 0]) {
	let v = parse(c);
	if (!v) return c;
	if (Array.isArray(v)) {
		const [r, g, b] = v.map((x) => x / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
		const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
		v = {
			h: (!d ? 0 : mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60,
			s: s * 100,
			l: l * 100
		};
	}
	return `hsl(${Math.round((v.h + dh + 360) % 360)},${Math.round(v.s)}%,${Math.round(clamp$1(v.l + dl, 18, 88))}%)`;
}
Object.freeze({
	coolWarm: [
		[
			64,
			120,
			220
		],
		[
			95,
			211,
			220
		],
		[
			236,
			232,
			223
		],
		[
			244,
			178,
			90
		],
		[
			234,
			92,
			84
		]
	],
	darkLight: [
		[
			110,
			70,
			40
		],
		[
			196,
			132,
			60
		],
		[
			240,
			214,
			150
		],
		[
			220,
			246,
			255
		]
	],
	quietLoud: [
		[
			70,
			92,
			110
		],
		[
			95,
			211,
			220
		],
		[
			255,
			214,
			102
		],
		[
			255,
			110,
			150
		]
	]
});
var ramp = (stops, x) => {
	x = clamp$1(x, 0, 1) * (stops.length - 1);
	const i = Math.min(stops.length - 2, Math.floor(x)), k = x - i, a = stops[i], b = stops[i + 1];
	return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * k)).join(",")})`;
};
var quant = (x) => Math.round(clamp$1(x, 0, 1) * 10) / 10;
// node_modules/atlas-engine/src/core/motion.js
var TAU$1 = Math.PI * 2;
var frac$1 = (x) => x - Math.floor(x);
var smooth = (x) => x * x * (3 - 2 * x);
var att = (ph, A, d) => {
	const p = frac$1(ph + A);
	return p < A ? smooth(p / A) : Math.exp(-(p - A) * d);
};
var TUFT = Object.freeze({
	hz: 2.2,
	zeta: .32,
	gain: 14
});
function tuft(s, k, da, dt, hz = TUFT.hz, zeta = TUFT.zeta) {
	if (!s) return {
		y: k,
		v: 0,
		a: da,
		va: 0,
		spread: 0
	};
	const w = TAU$1 * hz, c = 2 * zeta * w, t = Math.min(Math.max(dt, 0), .1), n = Math.ceil(t / .004), h = n ? t / n : 0;
	for (let j = 0; j < n; j++) {
		s.v += (w * w * (k - s.y) - c * s.v) * h;
		s.y += s.v * h;
		s.va += (w * w * (da - s.a) - c * s.va) * h;
		s.a += s.va * h;
	}
	const e = TUFT.gain * (s.y - k);
	s.spread = Math.max(-.3, Math.min(1, (e < 0 ? e / 2 : e) + 6 * Math.abs(s.a - da)));
	return s;
}
var zoomDamp = (s, fit = .12) => {
	if (s <= fit) return 1;
	const fade = s <= .95 ? 1 : Math.max(0, 1 - Math.log(s / .95) / Math.log(2.6 / .95));
	return (fit / s) ** 1.5 * fade;
};
function seedOf(id) {
	let h = 0x811c9dc5;
	for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
	return (h >>> 0) / 4294967296;
}
// node_modules/atlas-engine/src/render/dance.js
var REST = Object.freeze({
	k: 1,
	da: 0,
	spread: 0,
	hop: 0,
	jit: 0,
	tw: 0,
	open: 0
});
var frac = (x) => x - Math.floor(x);
var attOf = (tune) => .045 * (tune.bpm > 0 ? Math.min(tune.bpm, 400) : 100) / 60;
function pose(lens, gid, gi, pos, tune = {}) {
	if (gid === "none" || !Number.isFinite(pos)) return REST;
	const e = Math.max(0, Math.min(1, tune.e ?? 1)), acc = tune.acc ?? .65, kick = att(frac(pos), attOf(tune), 6) * acc;
	return {
		...REST,
		k: 1 + (.015 + .05 * e) * kick,
		tw: .3 * e * kick
	};
}
function tuftOf(lens, gid, gi, bpm) {
	return {
		hz: Math.min(3.6, Math.max(1.2, 1.32 * (bpm > 0 ? Math.min(bpm, 200) : 100) / 60)),
		zeta: TUFT.zeta + .1
	};
}
// node_modules/atlas-engine/src/render/atlas.js
var DOT = 4.4;
var LOOK_R = 1560;
var TAU = Math.PI * 2;
var C2D = globalThis.CanvasRenderingContext2D?.prototype;
if (C2D && !C2D.roundRect) C2D.roundRect = function(x, y, w, h, r) {
	r = Math.min(+r || 0, w / 2, h / 2);
	this.moveTo(x + r, y);
	this.arcTo(x + w, y, x + w, y + h, r);
	this.arcTo(x + w, y + h, x, y + h, r);
	this.arcTo(x, y + h, x, y, r);
	this.arcTo(x, y, x + w, y, r);
	this.closePath();
};
var easeIO = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
var easeOutBack = (x) => {
	return 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2);
};
var clamp = (x, a, b) => Math.max(a, Math.min(b, x));
var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
function layout(items, org = null, leafOrder, title = "Atlas", opts = {}, mode = "radial") {
	if (!org) {
		const g = atlasLayout([], {
			pathOf: () => [],
			title,
			mode,
			...opts
		});
		g.styles = g.wedges;
		g.colors = null;
		return g;
	}
	const g = atlasLayout(items, {
		pathOf: org.path,
		leafOrder,
		title,
		mode,
		...opts
	});
	g.styles = g.wedges;
	g.colors = org.byId;
	return g;
}
var GROUPS = 16;
var rowOff = (n) => n.parent?.rm && n.r ? (n.r - n.parent.rm) * ((n.pr ?? Math.hypot(n.px ?? n.x, n.py ?? n.y)) / n.r) : 0;
function glDance(gl) {
	const sh = (type, src) => {
		const s = gl.createShader(type);
		gl.shaderSource(s, src);
		gl.compileShader(s);
		return s;
	};
	const pr = gl.createProgram();
	gl.attachShader(pr, sh(gl.VERTEX_SHADER, `precision highp float;
attribute vec4 p; attribute vec4 c; attribute vec4 q; // q: undanced parent x, y; group index; offset from the tuft's middle row
uniform vec4 m; uniform vec2 u; uniform vec4 A[${GROUPS}]; uniform vec4 B[${GROUPS}]; uniform vec4 C[${GROUPS}]; uniform float dpos;
varying float r; varying vec4 col;
const float TAU = 6.2831853;
float rnd(float s, float n) { return fract(sin(s * 9301.17 + n * 49.297) * 43758.5453); }
float wrp(float d) { return d - TAU * floor(d / TAU + 0.5); }
void main() {
  int i = int(q.z); vec4 P = A[i], Q = B[i], T = C[i]; // P: k, da, spread, ac; Q: hop, jit, tw, step; T: the tuft's k, da, stretch
  // dance.js tufts: rows spread about the tuft's middle row, columns about the stalk's angle (as atlas.js place())
  float a0 = atan(p.y, p.x), ap = atan(q.y, q.x), st = T.z * (0.8 + 0.4 * p.w);
  float a = ap + wrp(a0 - ap) * (1.0 + 0.35 * st) + T.y + wrp(a0 - P.w) * P.z;
  float rr = (length(p.xy) - q.w) * T.x + q.w * (1.0 + st) + Q.x * (p.w < 0.5 ? 1.0 : -0.6);
  vec2 w = vec2(cos(a), sin(a)) * rr + (vec2(rnd(p.w, Q.w), rnd(p.w + 0.37, Q.w)) - 0.5) * 2.0 * Q.y;
  vec2 v = w * m.xy + m.zw;
  gl_Position = vec4(v.x / u.x * 2.0 - 1.0, 1.0 - v.y / u.y * 2.0, 0.0, 1.0);
  r = p.z * (1.0 + 0.6 * Q.z * (0.5 + 0.5 * sin(TAU * (dpos / 4.0 + p.w)))) * m.x;
  gl_PointSize = 2.0 * r + 1.0; col = c;
}`));
	gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, "precision mediump float; varying float r; varying vec4 col;void main() { float q = length((gl_PointCoord - 0.5) * (2.0 * r + 1.0)); gl_FragColor = col * clamp(r + 0.5 - q, 0.0, 1.0); }"));
	gl.linkProgram(pr);
	if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
	gl.useProgram(pr);
	const U = (k) => gl.getUniformLocation(pr, k), uM = U("m"), uU = U("u"), uA = U("A"), uB = U("B"), uC = U("C"), uD = U("dpos");
	const aP = gl.getAttribLocation(pr, "p"), aC = gl.getAttribLocation(pr, "c"), aQ = gl.getAttribLocation(pr, "q");
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	for (const k of [
		aP,
		aC,
		aQ
	]) gl.enableVertexAttribArray(k);
	gl.vertexAttribPointer(aP, 4, gl.FLOAT, false, 48, 0);
	gl.vertexAttribPointer(aC, 4, gl.FLOAT, false, 48, 16);
	gl.vertexAttribPointer(aQ, 4, gl.FLOAT, false, 48, 32);
	gl.enable(gl.BLEND);
	gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
	gl.clearColor(0, 0, 0, 0);
	const rgb = /* @__PURE__ */ new Map(), probe = document.createElement("canvas").getContext("2d");
	const parse = (c) => {
		let v = rgb.get(c);
		if (v) return v;
		probe.fillStyle = "#000";
		probe.fillStyle = c;
		const s = probe.fillStyle;
		v = s[0] === "#" ? [
			1,
			3,
			5
		].map((i) => parseInt(s.slice(i, i + 2), 16) / 255).concat(1) : s.match(/[\d.]+/g).map(Number).map((x, i) => i < 3 ? x / 255 : x);
		if (v.length < 4) v.push(1);
		rgb.set(c, v);
		return v;
	};
	const pa = /* @__PURE__ */ new Float32Array(64), pb = /* @__PURE__ */ new Float32Array(64), pc = /* @__PURE__ */ new Float32Array(64);
	let count = 0, groups = [], src = null;
	return {
		get src() {
			return src;
		},
		clear() {
			gl.clear(gl.COLOR_BUFFER_BIT);
		},
		load(set, seedOf) {
			src = set;
			groups = [];
			let n = 0;
			for (const ns of set.b.values()) n += ns.length;
			const f = new Float32Array(n * 12);
			let o = 0;
			for (const [k, ns] of set.b) {
				const i = k.lastIndexOf("|"), al = +k.slice(i + 1);
				if (al < .02) continue;
				const c = parse(k.slice(0, i)), a = al * c[3];
				for (const d of ns) {
					let gi = groups.indexOf(d.top);
					if (gi < 0) {
						gi = groups.length;
						groups.push(d.top);
					}
					f.set([
						d.px,
						d.py,
						d.br,
						d.seed ??= seedOf(d.id),
						c[0] * a,
						c[1] * a,
						c[2] * a,
						a,
						d.parent?.vx ?? 0,
						d.parent?.vy ?? 0,
						Math.min(gi, 15),
						rowOff(d)
					], o);
					o += 12;
				}
			}
			count = o / 12;
			gl.bufferData(gl.ARRAY_BUFFER, f.subarray(0, o), gl.STATIC_DRAW);
		},
		dance(t, w, h, poses, dpos) {
			pa.fill(0);
			pb.fill(0);
			pc.fill(0);
			for (let i = 0; i < groups.length && i < GROUPS; i++) {
				const P = poses?.get(groups[i]);
				if (!P) {
					pc[i * 4] = 1;
					continue;
				}
				const T = P.T;
				pa.set([
					P.k,
					P.da,
					P.spread,
					P.ac
				], i * 4);
				pb.set([
					P.hop,
					P.jit,
					P.tw,
					P.step
				], i * 4);
				pc.set(T ? [
					T.y,
					T.a,
					(T.spread || 0) + (P.open || 0)
				] : [
					P.k,
					P.da,
					0
				], i * 4);
			}
			gl.viewport(0, 0, w, h);
			gl.clear(gl.COLOR_BUFFER_BIT);
			gl.uniform4f(uM, t.a, t.d, t.e, t.f);
			gl.uniform2f(uU, w, h);
			gl.uniform4fv(uA, pa);
			gl.uniform4fv(uB, pb);
			gl.uniform4fv(uC, pc);
			gl.uniform1f(uD, dpos);
			gl.drawArrays(gl.POINTS, 0, count);
		}
	};
}
function createAtlas({ canvas, region, onTap, onSecondaryTap, onHover, onDown, onCamera, onHold, onDetent, onGroup, onLayer, lite = false, leafOrder, title = "Atlas", caps = true, levels = null, pose: pose$1 = pose, tuftOf: tuftOf$1 = tuftOf, decay = () => 5, ringed = () => false, big = () => false, activity = null, layoutOpts = {}, layoutMode: initMode = "radial", leafImage = null, leafCard = null, drawIcon = null, animatedItem = null, guardLabels = false, keepEdgeTag = null }) {
	const cap = (s) => caps ? String(s).toUpperCase() : String(s);
	const LV = levels ?? [
		"Group",
		"Sub-group",
		"Technique",
		"Item"
	];
	const CARD_CFG = {
		radialW: 13.5,
		radialH: 17,
		...leafCard ?? {}
	};
	const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
	const sig = ac ? { signal: ac.signal } : void 0;
	let destroyed = false;
	let edgeTagKeep = typeof keepEdgeTag === "function" ? keepEdgeTag : () => keepEdgeTag;
	const labelStats = guardLabels ? canvas.__labels = {
		drawn: 0,
		moved: 0,
		cut: 0,
		dropped: 0,
		outside: 0
	} : null;
	const screen = canvas.getContext("2d"), layer = document.createElement("canvas"), lctx = layer.getContext("2d");
	let ctx = screen, layerKey = "", gen = 0;
	const fly = lite ? document.createElement("canvas") : null, fctx = fly?.getContext("2d");
	if (fly) {
		fly.className = "atlas-fly";
		fly.setAttribute("aria-hidden", "true");
		canvas.after(fly);
	}
	const glc = fly ? document.createElement("canvas") : null;
	const gl = glc && glc.getContext("webgl", {
		antialias: false,
		depth: false,
		stencil: false,
		preserveDrawingBuffer: false
	});
	const gp = gl && glDance(gl);
	if (gp) {
		glc.className = "atlas-fly";
		glc.setAttribute("aria-hidden", "true");
		canvas.after(glc);
	}
	let flyOn = false, step = false, layoutMode = initMode, lastItems = [];
	let dots = null, g = layout([], null, leafOrder, title, layoutOpts, layoutMode), dpr = 1, W = 0, H = 0, theme = "dark";
	const cam = {
		x: 0,
		y: 0,
		s: .3
	};
	let lens = null, links = null, linkK = 1, crossLinks = null, crossK = 1;
	let dissectIds = /* @__PURE__ */ new Set(), dissectShared = /* @__PURE__ */ new Set();
	const wedge = {
		id: null,
		g: null,
		a0: 0,
		a1: 0
	};
	let tween = null, vel = null, lit = null, focusId = "root", featured = [], playing = null, bloom0 = performance.now(), raf = 0, last = performance.now();
	const pal = () => theme === "dark" ? {
		bg: "#0d1112",
		ink: "#ece8df",
		mute: "#8f8a80",
		dim: "#39403f",
		line: "#2a3033",
		panel: "rgba(16,21,22,.88)",
		gold: "#d7b986"
	} : {
		bg: "#f4f2ed",
		ink: "#1b1a17",
		mute: "#787368",
		dim: "#cfcbc1",
		line: "#dcd7cd",
		panel: "rgba(250,249,246,.92)",
		gold: "#9e7322"
	};
	const tints = /* @__PURE__ */ new Map();
	let dk = 0, poses = null, tufts = /* @__PURE__ */ new Map(), dpos = 0, motion = true, lblK = 1, danceK = 0;
	let form = null, fe = 0;
	const colN = (n) => {
		if (n.cT === theme) return n.cC;
		n.cT = theme;
		return n.cC = colRaw(n);
	};
	const colRaw = (n) => {
		if (!n.tint) return col(n.top);
		const k = theme + n.top + n.tint;
		let c = tints.get(k);
		if (!c) tints.set(k, c = shade(col(n.top), n.tint));
		return c;
	};
	const col = (top) => {
		const F = top && g.colors?.[top];
		return F ? theme === "dark" ? F.night : F.color : pal().mute;
	};
	function resize() {
		if (destroyed) return;
		const r = canvas.getBoundingClientRect();
		if (r.width < 1 || r.height < 1) return;
		dpr = Math.min(devicePixelRatio || 1, 3);
		W = r.width;
		H = r.height;
		canvas.width = layer.width = Math.round(W * dpr);
		canvas.height = layer.height = Math.round(H * dpr);
		if (fly) {
			fly.width = canvas.width;
			fly.height = canvas.height;
			flyOn = false;
			layerKey = "";
		}
		if (gp) {
			glc.width = canvas.width;
			glc.height = canvas.height;
		}
		gen++;
		kick();
	}
	const ro = new ResizeObserver(resize);
	ro.observe(canvas);
	let org = null;
	function setTracks(items, o = org) {
		org = o;
		lastItems = items;
		tints.clear();
		const old = g.byId, first = old.size <= 1;
		g = layout(items, org, leafOrder, title, layoutOpts, layoutMode);
		for (const n of g.byId.values()) {
			const o = old.get(n.id);
			if (first) {
				n.dx = n.x;
				n.dy = n.y;
				n.al = 0;
				continue;
			}
			const from = o ?? (n.parent && old.get(n.parent.id)) ?? n.parent ?? n;
			n.dx = from.dx ?? from.x ?? 0;
			n.dy = from.dy ?? from.y ?? 0;
			n.al = o ? o.al : 0;
		}
		if (form && !assignForm()) form = null;
		if (glow) glow.f = g.byId.get("f:" + glow.gid) ?? null;
		gen++;
		applyLit();
		kick();
	}
	function setLayoutMode(mode, refit = true) {
		if (![
			"radial",
			"tree",
			"wall"
		].includes(mode) || mode === layoutMode) return;
		layoutMode = mode;
		if (org) setTracks(lastItems, org);
		if (refit) fitAll(700);
	}
	function applyLit() {
		const on = lit ? /* @__PURE__ */ new Set() : null;
		if (lit) for (const id of lit) for (let n = g.byId.get(id); n; n = n.parent) on.add(n.id);
		const dxOn = dissectIds.size > 0;
		const dxKeep = dxOn ? /* @__PURE__ */ new Set() : null;
		if (dxOn) {
			for (const id of dissectIds) for (let n = g.byId.get(id); n; n = n.parent) dxKeep.add(n.id);
			for (const id of dissectShared) for (let n = g.byId.get(id); n; n = n.parent) dxKeep.add(n.id);
		}
		for (const n of g.byId.values()) {
			if (dxOn) {
				n.target = dxKeep.has(n.id) ? 1 : n.level === 4 ? .14 : .2;
				continue;
			}
			n.target = !on || on.has(n.id) ? 1 : n.level === 4 ? .12 : .24;
		}
	}
	function setLit(ids) {
		lit = ids ? new Set(ids) : null;
		applyLit();
		kick();
	}
	function setDissect(ids, shared = []) {
		dissectIds = new Set(ids ?? []);
		dissectShared = new Set(shared ?? []);
		gen++;
		applyLit();
		kick();
	}
	function setCrossLinks(list) {
		crossLinks = list?.length ? {
			list,
			t0: performance.now()
		} : null;
		gen++;
		kick();
	}
	let backdrop = false;
	function setBackdrop(v) {
		backdrop = !!v;
		layerKey = "";
		kick();
	}
	function setFeatured(ids) {
		featured = ids.slice(0, 8);
		kick();
	}
	let landT = -1e9;
	function setPlaying(p) {
		if (playing?.loading && p && !p.loading && !p.paused && p.id === playing.id) landT = performance.now();
		playing = p;
		kick();
	}
	let layersOf = null, rings = null;
	const LAYER_S = 5.2, RING0 = 30, RING_W = 13;
	function setLayers(fn) {
		layersOf = fn;
		kick();
	}
	const layerK = () => clamp((cam.s - LAYER_S) / 2.8, 0, 1);
	function zoomOn(id, s = 9, ms) {
		const n = g.byId.get(id);
		if (!n) return;
		focusId = id;
		flyTo({
			x: n.x,
			y: n.y,
			s
		}, ms);
	}
	function ringAt(x, y) {
		if (!rings) return null;
		const d = Math.hypot(x - rings.x, y - rings.y), i = Math.floor((d - RING0 + RING_W / 2) / RING_W);
		return i >= 0 && i < rings.lanes.length ? rings.lanes[i].k : null;
	}
	function setTheme(t) {
		theme = t;
		if (form) form.eyes = null;
		gen++;
		kick();
	}
	function assignForm() {
		for (const n of g.leaves) n.fm = null;
		form.eyes = null;
		const { cells, N } = form, K = cells.length, L = g.leaves.length;
		if (L < K) return false;
		const ang = (c) => Math.atan2(c[1] - N / 2 + .5, c[0] - N / 2 + .5);
		const cs = cells.slice().sort((a, b) => ang(a) - ang(b)), ls = g.leaves.slice().sort((a, b) => Math.atan2(Math.sin(a.a), Math.cos(a.a)) - Math.atan2(Math.sin(b.a), Math.cos(b.a)));
		cs.forEach((c, i) => {
			ls[Math.floor(i * L / K)].fm = c;
		});
		return true;
	}
	function setFormation(cells, N) {
		if (!cells) {
			if (form) form.on = false;
			kick();
			return true;
		}
		const fz = (v) => v < 7 || v >= N - 7;
		cells = cells.map(([x, y]) => [
			x,
			y,
			(x < 7 || y < 7) && fz(x) && fz(y) ? 1 + (x >= 7 ? 1 : 0) + (y >= 7 ? 2 : 0) : 0
		]);
		form = {
			cells,
			N,
			on: true,
			k: form?.k ?? 0
		};
		if (!assignForm()) {
			form = null;
			return false;
		}
		gen++;
		kick();
		return true;
	}
	function formGeom() {
		const r = R(), { cx, cy } = centre(), S = Math.min(r.w, r.h) * .62, m = S / form.N, s = cam.s;
		return {
			m,
			S,
			sx0: cx - S / 2,
			sy0: cy - S / 2,
			wx: (sx) => cam.x + (sx - cx) / s,
			wy: (sy) => cam.y + (sy - cy) / s,
			r: m * .42 / s,
			c: form.N / 2 - .5,
			t: reduced ? 0 : performance.now() / 2600 * TAU
		};
	}
	function eyeHue(x, y) {
		const hit = (form.eyes ??= {})[x + "," + y];
		if (hit) return hit;
		let best = null, bd = 1e9;
		for (const n of g.leaves) {
			const c = n.fm;
			if (!c || c[2]) continue;
			const d = (c[0] - x) ** 2 + (c[1] - y) ** 2;
			if (d < bd) {
				bd = d;
				best = n;
			}
		}
		return form.eyes[x + "," + y] = best ? colN(best) : pal().ink;
	}
	function drawFinders(F) {
		const a = clamp(fe * 1.6 - .6, 0, 1);
		if (!a) return;
		const m = F.m, z = .75 + .25 * easeOutBack(a), { cx: ox, cy: oy } = centre();
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.globalAlpha = a;
		[
			[0, 0],
			[form.N - 7, 0],
			[0, form.N - 7]
		].forEach(([x, y], i) => {
			const cx = F.sx0 + (x + 3.5) * m, cy = F.sy0 + (y + 3.5) * m, h = 3 * m * z;
			ctx.strokeStyle = ctx.fillStyle = eyeHue(x + 3, y + 3);
			ctx.lineWidth = m * z;
			ctx.beginPath();
			ctx.roundRect(cx - h, cy - h, 2 * h, 2 * h, m * 1.6 * z);
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(cx, cy, 1.5 * m * z, 0, TAU);
			ctx.fill();
		});
		ctx.setTransform(dpr * cam.s, 0, 0, dpr * cam.s, dpr * (ox - cam.x * cam.s), dpr * (oy - cam.y * cam.s));
	}
	function setLens(fn) {
		lens = fn;
		gen++;
		kick();
	}
	function setLinks(from, list) {
		links = from && list?.length ? {
			from,
			list,
			t0: performance.now()
		} : null;
		gen++;
		kick();
	}
	const R = () => region?.() ?? {
		x: 0,
		y: 0,
		w: W,
		h: H
	};
	function boxOf(ids, pad = .86, max = 5) {
		let x0 = 1e400, y0 = 1e400, x1 = -1e400, y1 = -1e400;
		for (const id of ids) {
			const n = g.byId.get(id);
			if (!n) continue;
			const rx = n.level === 4 ? n.cardW ? n.cardW / 2 + 12 : 18 : 52;
			const ry = n.level === 4 ? n.cardH ? n.cardH / 2 + 14 : 18 : 44;
			x0 = Math.min(x0, n.x - rx);
			y0 = Math.min(y0, n.y - ry);
			x1 = Math.max(x1, n.x + rx);
			y1 = Math.max(y1, n.y + ry);
		}
		if (!isFinite(x0)) {
			if (g.bounds) {
				x0 = g.bounds.x0 - 28;
				y0 = g.bounds.y0 - 28;
				x1 = g.bounds.x1 + 28;
				y1 = g.bounds.y1 + 28;
			} else {
				const o = g.outer + 30;
				x0 = y0 = -o;
				x1 = y1 = o;
			}
		}
		const r = R(), s = clamp(Math.min(r.w * pad / Math.max(1, x1 - x0), r.h * pad / Math.max(1, y1 - y0)), .05, max);
		return {
			x: (x0 + x1) / 2,
			y: (y0 + y1) / 2,
			s
		};
	}
	const subtree = (n, out = []) => {
		out.push(n.id);
		n.children.forEach((c) => subtree(c, out));
		return out;
	};
	const centre = () => {
		const r = R();
		return {
			cx: r.x + r.w / 2,
			cy: r.y + r.h / 2
		};
	};
	function flyTo(to, ms = 820) {
		vel = null;
		if (reduced) ms = 1;
		const from = { ...cam }, dist = Math.hypot(to.x - from.x, to.y - from.y) * Math.min(from.s, to.s);
		tween = {
			t0: performance.now(),
			ms,
			from,
			to,
			dip: clamp(dist / 900, 0, 1) * .28
		};
		kick();
	}
	function focus(id, ms) {
		const n = g.byId.get(id) ?? g.root;
		focusId = n.id;
		if (n.level === 4) {
			const targetS = layoutMode === "radial" ? leafImage ? 3.2 : 2.6 : 1.55;
			const s = Math.max(cam.s, targetS);
			return flyTo({
				x: n.x,
				y: n.y,
				s
			}, ms);
		}
		flyTo(boxOf(n.level === 0 ? [] : subtree(n), .9, n.level === 3 ? 3.4 : 2.2), ms);
	}
	const flyToIds = (ids, ms) => {
		focusId = "root";
		flyTo(boxOf(ids, .84, 3.2), ms);
	};
	const fitAll = (ms = 1) => {
		focusId = "root";
		flyTo(boxOf([], layoutMode === "radial" ? .95 : .92), ms);
	};
	const pts = /* @__PURE__ */ new Map();
	let pan = null, pinch = null, moved = false, lastTap = 0, samples = [];
	let hold = null;
	const HOLD_MS = 420, FORCE = .22;
	const dropHold = () => {
		if (!hold) return;
		clearTimeout(hold.t);
		clearTimeout(hold.a);
		if (hold.armed && !hold.on) onHold?.("cancel");
		hold = null;
	};
	const fireHold = () => {
		if (!hold || hold.on) return;
		hold.on = true;
		pan = null;
		vel = null;
		const n0 = hit(hold.lx, hold.ly);
		loupe = n0?.level === 4 ? openLoupe({
			x: hold.lx,
			y: hold.ly
		}) : null;
		if (loupe) loupe.n = n0;
		kick();
		onHold?.("fire", n0, hold.cx, hold.cy);
	};
	const LENS_R = leafImage ? 62 : 54, LENS_UP = leafImage ? 108 : 100;
	let loupe = null;
	const leafNear = (w, rad) => {
		let best = null, bd = rad;
		for (const n of g.byId.values()) if (n.level === 4 && (n.al ?? 1) > .5) {
			const d = Math.hypot(n.x - w.x, n.y - w.y);
			if (d < bd) {
				bd = d;
				best = n;
			}
		}
		return best;
	};
	const openLoupe = (p) => {
		const w = toWorld(p.x, p.y), near = [];
		for (const n of g.byId.values()) if (n.level === 4 && Math.abs(n.x - w.x) < 90 / cam.s && Math.abs(n.y - w.y) < 90 / cam.s) near.push(n);
		let nn = 1e400;
		for (const a of near) for (const b of near) if (a !== b) nn = Math.min(nn, Math.hypot(a.x - b.x, a.y - b.y));
		const m = clamp((leafImage ? 28 : 12) / ((Number.isFinite(nn) ? nn : 99) * cam.s), 1, 10);
		if (m < (leafImage ? 1.25 : 1.5)) return null;
		return {
			m,
			p0: p,
			w0: w,
			w,
			p
		};
	};
	const loupeAt = () => {
		const r = R();
		return {
			x: clamp(loupe.p.x, r.x + LENS_R + 6, r.x + r.w - LENS_R - 6),
			y: Math.max(r.y + LENS_R + 6, loupe.p.y - LENS_UP)
		};
	};
	function drawLoupe(now) {
		if (!loupe) return;
		const L = loupeAt(), k = cam.s * loupe.m, c = ctx, P = pal();
		c.save();
		c.setTransform(dpr, 0, 0, dpr, 0, 0);
		c.globalAlpha = 1;
		c.beginPath();
		c.arc(L.x, L.y, LENS_R, 0, TAU);
		c.fillStyle = P.bg;
		c.shadowColor = "rgba(0,0,0,.52)";
		c.shadowBlur = 22;
		c.fill();
		c.shadowBlur = 0;
		c.save();
		c.clip();
		const reach = (LENS_R + 24) / k, cur = loupe.n;
		for (const n of g.byId.values()) {
			if (n.level !== 4 || Math.abs(n.x - loupe.w.x) > reach || Math.abs(n.y - loupe.w.y) > reach) continue;
			const x = L.x + (n.x - loupe.w.x) * k, y = L.y + (n.y - loupe.w.y) * k;
			const img = leafImage?.(n.t, 96, now);
			if (img) {
				const cw = n === cur ? 36 : 22, ch = cw * 1.25, rad = 4;
				c.globalAlpha = (n.al ?? 1) > .5 ? n === cur ? 1 : .78 : .22;
				c.save();
				c.beginPath();
				c.roundRect(x - cw / 2, y - ch / 2, cw, ch, rad);
				c.clip();
				c.drawImage(img, x - cw / 2, y - ch / 2, cw, ch);
				c.restore();
				c.strokeStyle = n === cur ? colN(n) : P.line;
				c.lineWidth = n === cur ? 2 : .8;
				c.beginPath();
				c.roundRect(x - cw / 2, y - ch / 2, cw, ch, rad);
				c.stroke();
			} else {
				c.globalAlpha = (n.al ?? 1) > .5 ? 1 : .25;
				c.fillStyle = col(n.top);
				c.beginPath();
				c.arc(x, y, n === cur ? 6 : 4, 0, TAU);
				c.fill();
				if (n === cur) {
					c.globalAlpha = 1;
					c.strokeStyle = P.ink;
					c.lineWidth = 1.6;
					c.beginPath();
					c.arc(x, y, 9.5, 0, TAU);
					c.stroke();
				}
			}
		}
		c.restore();
		c.globalAlpha = .5;
		c.strokeStyle = P.ink;
		c.lineWidth = 1;
		c.beginPath();
		c.moveTo(L.x - 5, L.y);
		c.lineTo(L.x + 5, L.y);
		c.moveTo(L.x, L.y - 5);
		c.lineTo(L.x, L.y + 5);
		c.stroke();
		c.globalAlpha = .92;
		c.lineWidth = 1.8;
		c.strokeStyle = cur ? colN(cur) : P.mute;
		c.beginPath();
		c.arc(L.x, L.y, LENS_R, 0, TAU);
		c.stroke();
		if (cur && leafImage) {
			const cap1 = cur.name.length > 24 ? cur.name.slice(0, 23) + "…" : cur.name;
			c.font = "italic 13px 'Instrument Serif', serif";
			const tw = c.measureText(cap1).width + 16, th = 22, px = clamp(L.x - tw / 2, 8, W - tw - 8), py = L.y + LENS_R + 6;
			c.globalAlpha = .96;
			c.fillStyle = P.panel;
			c.strokeStyle = colN(cur);
			c.lineWidth = 1;
			c.beginPath();
			c.roundRect(px, py, tw, th, 11);
			c.fill();
			c.stroke();
			c.fillStyle = P.ink;
			c.textAlign = "center";
			c.textBaseline = "middle";
			c.fillText(cap1, px + tw / 2, py + th / 2 + .5);
		}
		c.restore();
	}
	const DET = [
		.42,
		.95,
		2.6,
		5
	];
	let det = -1;
	let feelHere = null;
	const feelEdge = () => {
		if (!onGroup) return;
		let best = null, bd = 24 / cam.s;
		for (const n of g.byId.values()) if (n.level === 4 && (n.al ?? 1) > .5) {
			const d = Math.abs(n.x - cam.x) + Math.abs(n.y - cam.y);
			if (d < bd) {
				bd = d;
				best = n;
			}
		}
		if (best && best.top !== feelHere) {
			if (feelHere) onGroup(best.top);
			feelHere = best.top;
		}
	};
	const detent = () => {
		const d = DET.filter((x) => cam.s >= x).length;
		if (det >= 0 && d !== det) onDetent?.(d);
		det = d;
	};
	const toWorld = (sx, sy) => {
		const { cx, cy } = centre();
		return {
			x: (sx - cx) / cam.s + cam.x,
			y: (sy - cy) / cam.s + cam.y
		};
	};
	const local = (e) => {
		const r = canvas.getBoundingClientRect();
		return {
			x: e.clientX - r.left,
			y: e.clientY - r.top
		};
	};
	canvas.addEventListener("pointerdown", (e) => {
		try {
			canvas.setPointerCapture(e.pointerId);
		} catch {}
		pts.set(e.pointerId, local(e));
		tween = null;
		vel = null;
		if (pts.size === 1) {
			const p = local(e);
			pan = {
				p,
				cam: { ...cam }
			};
			moved = false;
			samples = [{
				t: performance.now(),
				...p
			}];
			if (onDown && pts.size === 1) onDown(hit(p.x, p.y));
			if (onHold) {
				hold = {
					lx: p.x,
					ly: p.y,
					cx: e.clientX,
					cy: e.clientY,
					p0: e.pressure,
					on: false,
					armed: false
				};
				hold.a = setTimeout(() => {
					if (hold && !hold.on) {
						hold.armed = true;
						onHold("arm", hit(hold.lx, hold.ly), hold.cx, hold.cy);
					}
				}, 110);
				hold.t = setTimeout(fireHold, HOLD_MS);
			}
		}
		if (pts.size === 2) {
			dropHold();
			det = DET.filter((x) => cam.s >= x).length;
			const [a, b] = [...pts.values()];
			const m = {
				x: (a.x + b.x) / 2,
				y: (a.y + b.y) / 2
			};
			pinch = {
				d: Math.hypot(a.x - b.x, a.y - b.y),
				s: cam.s,
				w: toWorld(m.x, m.y)
			};
			pan = null;
			moved = true;
		}
	}, sig);
	canvas.addEventListener("pointermove", (e) => {
		if (!pts.has(e.pointerId)) return;
		pts.set(e.pointerId, local(e));
		if (hold?.on) {
			const p = local(e);
			if (loupe) {
				loupe.p = p;
				loupe.w = {
					x: loupe.w0.x + (p.x - loupe.p0.x) / (cam.s * loupe.m),
					y: loupe.w0.y + (p.y - loupe.p0.y) / (cam.s * loupe.m)
				};
				const n = leafNear(loupe.w, LENS_R * .8 / (cam.s * loupe.m));
				loupe.n = n;
				kick();
				onHold("move", n, e.clientX, e.clientY);
				return;
			}
			onHold("move", hit(p.x, p.y), e.clientX, e.clientY);
			return;
		}
		if (hold) {
			const p = local(e);
			if (Math.hypot(p.x - hold.lx, p.y - hold.ly) > 6) dropHold();
			else if (e.pointerType !== "mouse" && hold.p0 > 0 && e.pressure - hold.p0 > FORCE) {
				clearTimeout(hold.t);
				fireHold();
				return;
			}
		}
		if (pinch && pts.size >= 2) {
			const [a, b] = [...pts.values()], m = {
				x: (a.x + b.x) / 2,
				y: (a.y + b.y) / 2
			}, { cx, cy } = centre();
			cam.s = clamp(pinch.s * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, .05, 12);
			cam.x = pinch.w.x - (m.x - cx) / cam.s;
			cam.y = pinch.w.y - (m.y - cy) / cam.s;
			detent();
			feelEdge();
			kick();
			onCamera?.();
			return;
		}
		if (!pan) return;
		const p = local(e), dx = p.x - pan.p.x, dy = p.y - pan.p.y;
		if (!moved && Math.hypot(dx, dy) > 6) moved = true;
		if (moved) {
			cam.x = pan.cam.x - dx / cam.s;
			cam.y = pan.cam.y - dy / cam.s;
			if (moved) feelEdge();
			samples.push({
				t: performance.now(),
				...p
			});
			if (samples.length > 6) samples.shift();
			kick();
			onCamera?.();
		}
	}, sig);
	const end = (e) => {
		if (!pts.has(e.pointerId)) return;
		const p = local(e);
		pts.delete(e.pointerId);
		if (hold?.on) {
			const h = hold, lp = loupe;
			hold = null;
			loupe = null;
			kick();
			clearTimeout(h.t);
			onHold("end", e.type === "pointercancel" ? null : lp ? lp.n : hit(p.x, p.y), e.clientX, e.clientY);
			pan = null;
			return;
		}
		dropHold();
		if (pinch) {
			if (pts.size < 2) {
				pinch = null;
				pan = null;
			}
			return;
		}
		if (pan && moved && samples.length > 1) {
			const a = samples[0], b = samples[samples.length - 1], dt = Math.max(16, b.t - a.t);
			if (performance.now() - b.t < 80) vel = {
				x: -(b.x - a.x) / dt / cam.s,
				y: -(b.y - a.y) / dt / cam.s
			};
			kick();
		} else if (pan && !moved && e.type === "pointerup") {
			const now = performance.now();
			if (now - lastTap < 280) {
				const w = toWorld(p.x, p.y);
				lastTap = 0;
				const s = clamp(cam.s * 2.2, .05, 12), { cx, cy } = centre();
				flyTo({
					x: w.x - (p.x - cx) / s,
					y: w.y - (p.y - cy) / s,
					s
				}, 420);
			} else {
				lastTap = now;
				const k = onLayer && ringAt(p.x, p.y);
				if (k) onLayer(k);
				else {
					const h = hit(p.x, p.y);
					if (e.shiftKey && onSecondaryTap && h) onSecondaryTap(h, e);
					else onTap?.(h);
				}
			}
		}
		pan = null;
	};
	canvas.addEventListener("pointerup", end, sig);
	canvas.addEventListener("pointercancel", end, sig);
	canvas.addEventListener("wheel", (e) => {
		e.preventDefault();
		tween = null;
		vel = null;
		const p = local(e), w = toWorld(p.x, p.y), { cx, cy } = centre();
		cam.s = clamp(cam.s * Math.exp(-e.deltaY * .0016), .05, 12);
		cam.x = w.x - (p.x - cx) / cam.s;
		cam.y = w.y - (p.y - cy) / cam.s;
		detent();
		kick();
		onCamera?.();
	}, {
		passive: false,
		...sig ?? {}
	});
	canvas.addEventListener("contextmenu", (e) => e.preventDefault(), sig);
	function hit(sx, sy) {
		for (const g of tags) if (!g.edge && sx >= g.l && sx <= g.r && sy >= g.t && sy <= g.b) return g.n;
		const w = toWorld(sx, sy);
		let best = null, bd = 1e400;
		for (const n of g.byId.values()) {
			if (n.level === 0 || (n.al ?? 1) < .2) continue;
			if (n.level === 4 && n.cardW && n.cardH) {
				const hw = Math.max(n.cardW / 2, 12 / cam.s), hh = Math.max(n.cardH / 2, 12 / cam.s);
				if (Math.abs(w.x - n.x) <= hw && Math.abs(w.y - n.y) <= hh) {
					const d = Math.hypot((w.x - n.x) / hw, (w.y - n.y) / hh);
					if (d < bd) {
						bd = d;
						best = n;
					}
				}
				continue;
			}
			const rad = n.level === 4 ? Math.max((leafImage ? CARD_CFG.radialW * .65 : DOT) + 4, 14 / cam.s) : (leafImage ? n.level === 1 ? 34 : n.level === 2 ? 22 : 16 : n.level === 1 ? 30 : n.level === 2 ? 18 : 14) / Math.min(cam.s, 1.4);
			const d = Math.hypot(n.x - w.x, n.y - w.y);
			if (d < rad && d / rad < bd) {
				bd = d / rad;
				best = n;
			}
		}
		if (best) return best;
		for (const g of tags) if (g.edge && sx >= g.l && sx <= g.r && sy >= g.t && sy <= g.b) return g.n;
		return null;
	}
	let lastFit = 0;
	const tags = [];
	function kick() {
		if (!destroyed && !raf) raf = requestAnimationFrame(frame);
	}
	function redraw() {
		if (destroyed) return;
		gen++;
		kick();
	}
	function destroy() {
		if (destroyed) return;
		destroyed = true;
		dropHold();
		if (raf) {
			cancelAnimationFrame(raf);
			raf = 0;
		}
		ro.disconnect();
		ac?.abort();
		pts.clear();
		glow = null;
		lit = null;
		tween = null;
		vel = null;
		motion = false;
		fly?.remove();
		glc?.remove();
	}
	function frame(now) {
		raf = 0;
		const dt = clamp(now - last, 0, 64);
		last = now;
		let busy = false;
		if (tween) {
			const k = clamp((now - tween.t0) / tween.ms, 0, 1), e = easeIO(k), { from, to, dip } = tween;
			cam.s = Math.exp(Math.log(from.s) + (Math.log(to.s) - Math.log(from.s)) * e) * (1 - dip * Math.sin(Math.PI * e));
			cam.x = from.x + (to.x - from.x) * e;
			cam.y = from.y + (to.y - from.y) * e;
			if (k >= 1) tween = null;
			busy = true;
			onCamera?.();
		} else if (vel) {
			cam.x += vel.x * dt;
			cam.y += vel.y * dt;
			const decay = Math.exp(-dt / 260);
			vel.x *= decay;
			vel.y *= decay;
			if (Math.hypot(vel.x, vel.y) * cam.s < .01) vel = null;
			busy = true;
			onCamera?.();
			feelEdge();
		}
		{
			const r = R(), fit = Math.min(r.w, r.h);
			if (lastFit && Math.abs(fit - lastFit) > .5 && !tween && !pinch) {
				cam.s = clamp(cam.s * fit / lastFit, .015, 12);
				busy = true;
				onCamera?.();
			}
			lastFit = fit;
		}
		const kA = 1 - Math.exp(-dt / 110), kP = 1 - Math.exp(-dt / 150);
		for (const n of g.byId.values()) {
			const t = n.target ?? 1;
			if (Math.abs((n.al ?? 0) - t) > .004) {
				n.al = (n.al ?? 0) + (t - (n.al ?? 0)) * kA;
				busy = true;
			} else n.al = t;
			if (Math.abs(n.dx - n.x) + Math.abs(n.dy - n.y) > .05) {
				n.dx += (n.x - n.dx) * kP;
				n.dy += (n.y - n.dy) * kP;
				busy = true;
			} else {
				n.dx = n.x;
				n.dy = n.y;
			}
		}
		const bt = reduced ? 1 : (now - bloom0) / 1e3;
		if (bt < 1.4) busy = true;
		const lk = links ? clamp((now - links.t0) / (reduced ? 1 : 650), 0, 1) : 1;
		if (lk < 1) busy = true;
		linkK = easeIO(lk);
		const ck = crossLinks ? clamp((now - crossLinks.t0) / (reduced ? 1 : 520), 0, 1) : 1;
		if (ck < 1) busy = true;
		crossK = easeIO(ck);
		if (form) {
			const t = form.on ? 1 : 0;
			form.k += (t - form.k) * (reduced ? 1 : 1 - Math.exp(-dt / 420));
			if (Math.abs(t - form.k) < .002) form.k = t;
			else busy = true;
			if (!form.on && form.k === 0) {
				for (const n of g.leaves) n.fm = null;
				form = null;
				gen++;
				busy = true;
			}
		}
		fe = form ? easeIO(form.k) : 0;
		const live = !!(motion && playing && !playing.paused && !reduced);
		dk += ((live ? 1 : 0) - dk) * (1 - Math.exp(-dt / 260));
		if (!live && dk < .003) dk = 0;
		const dm = (1 - fe) * dk * zoomDamp(cam.s, Math.min(W, H) * .95 / (2 * (g.outer + 30)));
		lblK = lite ? 1 - fe : (1 - clamp(dm * 4, 0, 1)) * (1 - fe);
		const settled = !busy;
		danceK = clamp(dm * 4, 0, 1);
		if (dm < .003) {
			poses = null;
			tufts.clear();
		} else {
			poses = dancePoses(dm, dt / 1e3);
			busy = true;
		}
		if (fly && !gp && poses && settled && flyOn && (step = !step)) {
			kick();
			return;
		}
		place(bt);
		draw(now, bt, busy, settled);
		if (busy || glow || restLive() || playing && (!playing.paused || playing.loading) || performance.now() - landT < 460 || hasLiveAnim()) kick();
	}
	const hasLiveAnim = () => {
		if (!animatedItem || !motion || reduced || !leafImage) return false;
		const f = g.byId.get(focusId), h = g.byId.get(hoverId);
		return f?.level === 4 && animatedItem(f.t) || h?.level === 4 && animatedItem(h.t);
	};
	function dancePoses(dm, dts) {
		const b = playing?.beat?.();
		if (!b) return null;
		const pn = g.byId.get(playing.id), lensId = org?.id ?? "path";
		const tune = {
			bpm: 60 / b.len,
			key: playing.key ?? null,
			e: b.e ?? 1,
			acc: b.acc
		};
		dpos = b.i + b.ph;
		const out = /* @__PURE__ */ new Map();
		for (const f of g.root.children) {
			const gi = org?.byId?.[f.top]?.i ?? 0, p = pose$1(lensId, f.top, gi, dpos, tune), m = dm * (!pn || pn.top === f.top ? 1 : .4);
			const k = 1 + (p.k - 1) * m, da = p.da * m, T = tufts.get(f.top) ?? tufts.set(f.top, tuft(null, k, da)).get(f.top), sp = tuftOf$1(lensId, f.top, gi, tune.bpm);
			tuft(T, k, da, dts, sp.hz, sp.zeta);
			out.set(f.top, {
				k,
				da,
				spread: p.spread * m,
				hop: p.hop * m / cam.s,
				jit: p.jit * m / cam.s,
				tw: p.tw * m,
				open: p.open * m,
				ac: f.a,
				step: Math.floor(dpos * 4),
				T
			});
		}
		return out;
	}
	const wrap = (d) => d - TAU * Math.round(d / TAU);
	const angOf = (gid, a) => {
		const P = poses?.get(gid);
		return P ? a + P.da + wrap(a - P.ac) * P.spread : a;
	};
	const kOf = (gid) => poses?.get(gid)?.k ?? 1;
	const rnd = (s, n) => {
		const x = Math.sin(s * 9301.17 + n * 49.297) * 43758.5453;
		return x - Math.floor(x);
	};
	function place(bt) {
		const gl = [
			0,
			1,
			2,
			3,
			4
		].map((l) => grow(bt, l));
		const lean = gp && dots && gp.src === dots && flyOn && poses;
		for (const n of g.byId.values()) {
			if (lean && n.level === 4 && !ringed(n.t) && n.id !== playing?.id && n.id !== focusId) continue;
			const x = n.dx * gl[n.level], y = n.dy * gl[n.level], P = poses && (lite ? n.level === 4 : n.level > 0) ? poses.get(n.top) : null;
			if (!P) {
				n.vx = x;
				n.vy = y;
				n.va = n.a;
				n.vr = 1;
				continue;
			}
			if (n.px !== x || n.py !== y) {
				n.px = x;
				n.py = y;
				n.pr = Math.hypot(x, y);
				n.pa = Math.atan2(y, x);
				if (n.level === 4) {
					n.ap = Math.atan2(n.parent.dy, n.parent.dx);
					n.ro = rowOff(n);
				}
			}
			const T = n.level === 4 ? P.T : null;
			let r = n.pr * P.k, a = n.pa + P.da + wrap(n.pa - P.ac) * P.spread;
			if (T) {
				const st = ((T.spread || 0) + (P.open || 0)) * (.8 + .4 * (n.seed ??= seedOf(n.id)));
				r = (n.pr - n.ro) * T.y + n.ro * (1 + st);
				a = n.ap + wrap(n.pa - n.ap) * (1 + .35 * st) + T.a + wrap(n.pa - P.ac) * P.spread;
			}
			n.va = n.a == null ? a : n.a + P.da + wrap(n.a - P.ac) * P.spread;
			n.vr = 1;
			let jx = 0, jy = 0;
			if (n.level === 4) {
				const s = n.seed ??= seedOf(n.id);
				if (P.hop) r += P.hop * (s < .5 ? 1 : -.6);
				if (P.jit) {
					jx = (rnd(s, P.step) - .5) * 2 * P.jit;
					jy = (rnd(s + .37, P.step) - .5) * 2 * P.jit;
				}
				if (P.tw) n.vr = 1 + .6 * P.tw * (.5 + .5 * Math.sin(TAU * (dpos / 4 + s)));
			}
			n.vx = Math.cos(a) * r + jx;
			n.vy = Math.sin(a) * r + jy;
		}
		if (!fe) return;
		const F = formGeom();
		for (const n of g.leaves) {
			const c = n.fm;
			if (!c) continue;
			const s = n.seed ??= seedOf(n.id), k = easeIO(clamp(form.k * 1.5 - s * .5, 0, 1));
			n.vx += (F.wx(F.sx0 + (c[0] + .5) * F.m) - n.vx) * k;
			n.vy += (F.wy(F.sy0 + (c[1] + .5) * F.m) - n.vy) * k;
		}
	}
	function draw(now, bt, busy, settled) {
		const animTick = hasLiveAnim() ? Math.floor(now / 64) : 0;
		const key = [
			cam.x,
			cam.y,
			cam.s,
			W,
			H,
			dpr,
			gen,
			focusId,
			hoverId,
			layoutMode,
			animTick
		].join("|");
		if (fly && poses && settled && layoutMode === "radial") {
			if (key + "|base" !== layerKey) {
				const pz = poses;
				poses = null;
				ctx = screen;
				drawStatic(bt, "base", now);
				poses = pz;
				layerKey = key + "|base";
			}
			ctx = fctx;
			fctx.setTransform(1, 0, 0, 1, 0, 0);
			fctx.clearRect(0, 0, fly.width, fly.height);
			flyOn = true;
			drawStatic(bt, "dots", now);
			if (fe < .05) drawOverlay(bt, now);
			drawLoupe(now);
			ctx = screen;
			return;
		}
		if (flyOn) {
			fctx.setTransform(1, 0, 0, 1, 0, 0);
			fctx.clearRect(0, 0, fly.width, fly.height);
			flyOn = false;
			gp?.clear();
		}
		if (busy || animTick) {
			ctx = screen;
			drawStatic(bt, "all", now);
			layerKey = "";
		} else {
			if (key !== layerKey) {
				ctx = lctx;
				drawStatic(bt, "all", now);
				ctx = screen;
				layerKey = key;
			}
			screen.setTransform(1, 0, 0, 1, 0, 0);
			screen.globalAlpha = 1;
			if (backdrop) screen.clearRect(0, 0, canvas.width, canvas.height);
			screen.drawImage(layer, 0, 0);
		}
		if (fe < .05) drawOverlay(bt, now);
		drawLoupe(now);
	}
	const grow = (bt, lvl) => layoutMode === "radial" ? clamp(easeOutBack(clamp((bt - lvl * .11) / .75, 0, 1)), 0, 1.2) : 1;
	function strokeEdge(p, n, X, Y) {
		const px = X(p), py = Y(p), nx = X(n), ny = Y(n);
		ctx.beginPath();
		if (layoutMode === "tree") {
			const my = (py + ny) / 2;
			ctx.moveTo(px, py);
			ctx.bezierCurveTo(px, my, nx, my, nx, ny);
		} else if (layoutMode === "wall") {
			const mx = (px + nx) / 2;
			ctx.moveTo(px, py);
			ctx.bezierCurveTo(mx, py, mx, ny, nx, ny);
		} else if (p.level === 0) {
			ctx.moveTo(0, 0);
			ctx.lineTo(nx, ny);
		} else {
			const rm = (Math.hypot(px, py) + Math.hypot(nx, ny)) / 2;
			ctx.moveTo(px, py);
			ctx.bezierCurveTo(Math.cos(p.va) * rm, Math.sin(p.va) * rm, Math.cos(n.va) * rm, Math.sin(n.va) * rm, nx, ny);
		}
		ctx.stroke();
	}
	function drawStatic(bt, part = "all", now = performance.now()) {
		const P = pal(), { cx, cy } = centre(), s = cam.s;
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.globalAlpha = 1;
		if (part !== "dots") {
			if (backdrop) {
				ctx.clearRect(0, 0, W, H);
				ctx.globalAlpha = .62;
			}
			ctx.fillStyle = P.bg;
			ctx.fillRect(0, 0, W, H);
			ctx.globalAlpha = 1;
			const gx = cx - cam.x * s, gy = cy - cam.y * s, gr = Math.max(60, g.outer * s * 1.05);
			const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
			grad.addColorStop(0, theme === "dark" ? "rgba(95,211,220,.055)" : "rgba(47,111,214,.045)");
			grad.addColorStop(1, "rgba(0,0,0,0)");
			ctx.fillStyle = grad;
			ctx.fillRect(0, 0, W, H);
		}
		const F = fe ? formGeom() : null, fo = 1 - fe;
		ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (cx - cam.x * s), dpr * (cy - cam.y * s));
		const gr4 = (lvl) => grow(bt, lvl);
		const se = layoutMode === "radial" ? s * g.R4 / LOOK_R : s * .95, ws = se / s;
		const X = (n) => n.vx, Y = (n) => n.vy;
		const vx0 = cam.x - cx / s - 90, vx1 = cam.x + (W - cx) / s + 90, vy0 = cam.y - cy / s - 90, vy1 = cam.y + (H - cy) / s + 90;
		const focusLin = /* @__PURE__ */ new Set();
		for (let n = g.byId.get(focusId); n && n.level > 0; n = n.parent) focusLin.add(n.id);
		const hoverLin = /* @__PURE__ */ new Set();
		for (let n = g.byId.get(hoverId); n && n.level > 0; n = n.parent) hoverLin.add(n.id);
		const wallFocus = layoutMode === "wall" && (hoverId || focusId && focusId !== "root" || dissectIds.size > 0);
		if (part !== "dots") {
			if (layoutMode === "radial") {
				const inner = g.R4 + 6, outer = g.outer + 2;
				for (const st of g.styles) {
					const a = (st.al ?? 1) * gr4(3) * fo;
					if (a < .02) continue;
					ctx.globalAlpha = a * (st.id === focusId || st.id === hoverId ? .22 : .09);
					ctx.fillStyle = colN(st);
					const sp = st.step ?? g.step, b0 = angOf(st.top, st.a0 - sp * .6), b1 = angOf(st.top, st.a1 + sp * .6), bk = kOf(st.top) * gr4(4);
					ctx.beginPath();
					ctx.arc(0, 0, outer * bk, b0, b1);
					ctx.arc(0, 0, inner * bk, b1, b0, true);
					ctx.closePath();
					ctx.fill();
				}
			} else if (layoutMode === "tree" && g.bands) {
				ctx.lineWidth = 1 / Math.max(s, .3);
				ctx.strokeStyle = P.line;
				for (const b of g.bands) {
					ctx.globalAlpha = .45 * fo;
					ctx.beginPath();
					ctx.moveTo(g.bounds.x0 - 20, b.y);
					ctx.lineTo(g.bounds.x1 + 20, b.y);
					ctx.stroke();
				}
			}
			ctx.lineCap = "round";
			for (const n of g.byId.values()) {
				if (n.level === 0) continue;
				if (n.level === 4 && layoutMode === "radial") continue;
				const p = n.parent;
				if (layoutMode !== "radial" && p.level === 0) continue;
				const a = Math.min(n.al ?? 1, p.al ?? 1) * fo;
				if (a < .02) continue;
				const hot = focusLin.has(n.id) || hoverLin.has(n.id) || dissectIds.has(n.id);
				if (n.level === 4) {
					const baseA = layoutMode === "wall" ? hot ? .85 : wallFocus ? .03 : .09 : hot ? .88 : lit || dissectIds.size ? .14 : .28;
					ctx.globalAlpha = a * baseA;
					ctx.strokeStyle = colN(n);
					ctx.lineWidth = (hot ? 2.1 : 1) / Math.max(s, .4);
					strokeEdge(p, n, X, Y);
					continue;
				}
				const baseA = layoutMode === "wall" ? hot ? .85 : .16 : p.level === 0 ? .28 : hot ? .9 : .55;
				ctx.globalAlpha = a * baseA;
				ctx.strokeStyle = colN(n);
				ctx.lineWidth = (hot || a > .5 && lit ? 2.2 : 1.2) / Math.max(se, .35) * ws;
				strokeEdge(p, n, X, Y);
			}
			if (crossLinks?.list?.length) {
				ctx.save();
				ctx.lineCap = "round";
				for (const e of crossLinks.list) {
					const aNode = g.byId.get(e.from), bNode = g.byId.get(e.to);
					if (!aNode || !bNode) continue;
					const x0 = X(aNode), y0 = Y(aNode), x1 = X(bNode), y1 = Y(bNode);
					let bx, by;
					if (layoutMode === "radial") {
						bx = (x0 + x1) * .28;
						by = (y0 + y1) * .28;
					} else if (layoutMode === "tree") {
						bx = (x0 + x1) / 2;
						by = Math.min(y0, y1) + Math.abs(y1 - y0) * .45;
					} else {
						bx = (x0 + x1) / 2;
						by = (y0 + y1) / 2 - 28;
					}
					const k = crossK, ax = x0 + (bx - x0) * k, ay = y0 + (by - y0) * k, cx2 = bx + (x1 - bx) * k, cy2 = by + (y1 - by) * k;
					ctx.globalAlpha = (e.alpha ?? .72) * fo;
					ctx.strokeStyle = e.color ?? (e.shared ? P.gold : colN(bNode));
					ctx.lineWidth = (e.w ?? 1.5) / Math.max(s, .35);
					ctx.setLineDash(e.dashed ? [5 / Math.max(s, .35), 4 / Math.max(s, .35)] : []);
					ctx.beginPath();
					ctx.moveTo(x0, y0);
					ctx.quadraticCurveTo(ax, ay, ax + (cx2 - ax) * k, ay + (cy2 - ay) * k);
					ctx.stroke();
				}
				ctx.restore();
			}
			const ln = links && g.byId.get(links.from);
			if (ln) {
				const x0 = X(ln), y0 = Y(ln);
				for (const { id, w } of links.list) {
					const m = g.byId.get(id);
					if (!m) continue;
					const x1 = poses && m.px != null ? m.px : X(m), y1 = poses && m.py != null ? m.py : Y(m);
					const bx = layoutMode === "radial" ? (x0 + x1) * .22 : (x0 + x1) * .5, by = layoutMode === "radial" ? (y0 + y1) * .22 : (y0 + y1) * .5 - 40;
					const k = linkK, ax = x0 + (bx - x0) * k, ay = y0 + (by - y0) * k, cx2 = bx + (x1 - bx) * k, cy2 = by + (y1 - by) * k;
					ctx.globalAlpha = (.25 + .6 * w) * fo * (1 - .6 * danceK);
					ctx.strokeStyle = lens && lens(m.t) || colN(m);
					ctx.lineWidth = (1 + 1.6 * w) / Math.max(s, .35);
					ctx.beginPath();
					ctx.moveTo(x0, y0);
					ctx.quadraticCurveTo(ax, ay, ax + (cx2 - ax) * k, ay + (cy2 - ay) * k);
					ctx.stroke();
				}
			}
		}
		if (part !== "base") {
			if (!!leafImage && !F && (layoutMode !== "radial" || CARD_CFG.radialW * s >= 7.5)) {
				const draws = [];
				for (const n of g.leaves) {
					const x = n.vx, y = n.vy;
					if (x < vx0 || x > vx1 || y < vy0 || y > vy1) continue;
					const a0 = n.al ?? 1;
					if (a0 < .02) continue;
					const isSel = n.id === focusId, isHov = n.id === hoverId, isDx = dissectIds.has(n.id);
					const a = wallFocus && !isSel && !isHov && !isDx && !focusLin.has(n.parent?.id) ? Math.min(a0, .22) : a0;
					const cw = n.cardW ?? CARD_CFG.radialW, ch = n.cardH ?? CARD_CFG.radialH;
					const lift = isSel || isHov || isDx ? 1.12 : 1;
					draws.push({
						n,
						x,
						y,
						a,
						cw: cw * lift,
						ch: ch * lift,
						prio: isSel ? 3 : isDx ? 2 : isHov ? 2 : 0
					});
				}
				draws.sort((a, b) => a.prio - b.prio);
				const px = 1 / Math.max(s, .35);
				for (const { n, x, y, a, cw, ch, prio } of draws) {
					const isSel = n.id === focusId, isHov = n.id === hoverId, isDx = dissectIds.has(n.id), c = lens && lens(n.t) || colN(n);
					const img = leafImage(n.t, Math.round(cw * s * dpr), now);
					const rad = Math.min(cw, ch) * .09;
					ctx.globalAlpha = a;
					if (prio > 0) {
						ctx.save();
						ctx.shadowColor = "rgba(0,0,0,.45)";
						ctx.shadowBlur = 16;
					}
					if (img) {
						ctx.save();
						ctx.beginPath();
						ctx.roundRect(x - cw / 2, y - ch / 2, cw, ch, rad);
						ctx.clip();
						ctx.drawImage(img, x - cw / 2, y - ch / 2, cw, ch);
						ctx.restore();
					} else {
						ctx.fillStyle = c;
						ctx.beginPath();
						ctx.roundRect(x - cw / 2, y - ch / 2, cw, ch, rad);
						ctx.fill();
					}
					if (prio > 0) ctx.restore();
					ctx.globalAlpha = isSel || isDx || isHov ? 1 : a * .72;
					ctx.strokeStyle = isDx ? P.gold : isSel || isHov ? c : big(n.t) ? P.gold : P.line;
					ctx.lineWidth = (isSel || isDx ? 2.4 : isHov ? 1.8 : big(n.t) ? 1.4 : .8) * px;
					ctx.beginPath();
					ctx.roundRect(x - cw / 2, y - ch / 2, cw, ch, rad);
					ctx.stroke();
					if (isDx) {
						const idx = [...dissectIds].indexOf(n.id) + 1, br = 7.5 * px, bx = x + cw / 2 - br * .4, by = y - ch / 2 + br * .4;
						ctx.globalAlpha = 1;
						ctx.fillStyle = P.gold;
						ctx.beginPath();
						ctx.arc(bx, by, br, 0, TAU);
						ctx.fill();
						ctx.fillStyle = "#0d1112";
						ctx.font = `700 ${(9 * px).toFixed(1)}px 'IBM Plex Mono', monospace`;
						ctx.textAlign = "center";
						ctx.textBaseline = "middle";
						ctx.fillText(String(idx), bx, by + .5 * px);
					}
				}
				ctx.globalAlpha = 1;
			} else {
				gr4(4);
				let buckets = /* @__PURE__ */ new Map(), rings = [];
				const keep = part === "dots" ? dots && dots.key === layerKey && dots : null, rec = part === "dots" && !keep ? dots = {
					key: layerKey,
					b: /* @__PURE__ */ new Map(),
					rings: []
				} : null;
				const onGpu = gp && ctx === fctx;
				if (keep && onGpu) for (const n of keep.rings) rings.push(n.vx, n.vy, n.br * n.vr);
				else if (keep) {
					for (const [k, ns] of keep.b) {
						const b = [];
						for (const n of ns) b.push(n.vx, n.vy, n.br * n.vr);
						buckets.set(k, b);
					}
					for (const n of keep.rings) rings.push(n.vx, n.vy, n.br * n.vr);
				} else for (const n of g.leaves) {
					const x = n.vx, y = n.vy;
					if (x < vx0 || x > vx1 || y < vy0 || y > vy1) continue;
					const a0 = n.al ?? 1, fm = F && n.fm, a = !F ? a0 : fm ? a0 + (1 - a0) * fe : a0 * fo;
					if (a < .02) continue;
					const on = a > .5;
					let r = (on && (big(n.t) || dissectIds.has(n.id)) ? DOT * 1.35 : DOT) * (.6 + .4 * a) * n.vr;
					if (fm) {
						if (fm[2]) r *= 1 - fe;
						else r += (F.r * (.8 + .2 * Math.sin(F.t - Math.hypot(fm[0] - F.c, fm[1] - F.c) * .55)) - r) * fe;
					}
					const k = (on || fm ? dissectIds.has(n.id) ? P.gold : lens ? lens(n.t) ?? P.mute : colN(n) : P.dim) + "|" + (fm ? fm[2] ? Math.round((1 - fe) * 8) / 8 : 1 : on ? Math.round(a * 8) / 8 : .55);
					let b = buckets.get(k);
					if (!b) buckets.set(k, b = []);
					b.push(x, y, r);
					if (on && !fm && ringed(n.t)) rings.push(x, y, r);
					if (rec) {
						n.br = r / n.vr;
						let ns = rec.b.get(k);
						if (!ns) rec.b.set(k, ns = []);
						ns.push(n);
						if (on && !fm && ringed(n.t)) rec.rings.push(n);
					}
				}
				const tiny = 2.5 / (s * dpr);
				if (onGpu) {
					if (gp.src !== dots) gp.load(dots, seedOf);
					gp.dance(ctx.getTransform(), glc.width, glc.height, poses, dpos);
				} else for (const [k, b] of buckets) {
					const [c, a] = k.split("|");
					if (+a < .02) continue;
					ctx.beginPath();
					for (let i = 0; i < b.length; i += 3) {
						const r = b[i + 2];
						if (r < tiny) {
							const h = r * .886;
							ctx.rect(b[i] - h, b[i + 1] - h, h * 2, h * 2);
						} else {
							ctx.moveTo(b[i] + r, b[i + 1]);
							ctx.arc(b[i], b[i + 1], r, 0, TAU);
						}
					}
					ctx.globalAlpha = +a;
					ctx.fillStyle = c;
					ctx.fill();
				}
				if (F) drawFinders(F);
				if (rings.length) {
					ctx.globalAlpha = .9;
					ctx.strokeStyle = P.ink;
					ctx.lineWidth = 1 / Math.max(s, .5);
					ctx.beginPath();
					for (let i = 0; i < rings.length; i += 3) {
						ctx.moveTo(rings[i] + rings[i + 2], rings[i + 1]);
						ctx.arc(rings[i], rings[i + 1], rings[i + 2], 0, TAU);
					}
					ctx.stroke();
				}
			}
		}
		if (part !== "dots") {
			for (const n of g.byId.values()) {
				if (n.level === 4) continue;
				if (n.level === 0 && layoutMode !== "radial") continue;
				const a = (n.al ?? 1) * clamp(gr4(n.level), 0, 1) * fo;
				if (a < .02) continue;
				const x = X(n), y = Y(n), c = colN(n), k = Math.max(se, .45), sel = n.id === focusId || n.id === hoverId || dissectShared.has(n.id);
				ctx.globalAlpha = a;
				if (n.level === 0) {
					ctx.fillStyle = P.ink;
					ctx.beginPath();
					ctx.arc(0, 0, 7 / Math.max(se, .6) * ws, 0, TAU);
					ctx.fill();
					continue;
				}
				const baseR = layoutMode === "radial" ? n.level === 1 ? 26 : n.level === 2 ? 12 : 9.5 : n.level === 1 ? 28 : n.level === 2 ? 14 : 13;
				const r = layoutMode === "radial" ? baseR / Math.min(k, 1.6) * Math.min(1, .55 + se) * ws : baseR;
				const strokeC = dissectShared.has(n.id) ? P.gold : c;
				ctx.fillStyle = P.bg;
				ctx.strokeStyle = strokeC;
				ctx.lineWidth = layoutMode === "radial" ? (sel ? 3 : 1.8) / Math.min(k, 1.6) * ws : (sel ? 2.6 : 1.5) / Math.max(s, .5);
				ctx.beginPath();
				if (n.level === 2) ctx.roundRect(x - r * 1.15, y - r * .88, r * 2.3, r * 1.76, r * .48);
				else ctx.arc(x, y, r, 0, TAU);
				ctx.fill();
				ctx.stroke();
				if (dissectShared.has(n.id)) {
					ctx.globalAlpha = a * .24;
					ctx.fillStyle = P.gold;
					ctx.beginPath();
					ctx.arc(x, y, r * 1.45, 0, TAU);
					ctx.fill();
					ctx.globalAlpha = a;
				}
				if (drawIcon && r * s >= 6) {
					ctx.save();
					ctx.translate(x, y);
					const drawn = drawIcon(ctx, n, r * .6, strokeC, P.ink);
					ctx.restore();
					if (!drawn && n.level === 1) {
						ctx.globalAlpha = a * .22;
						ctx.fillStyle = c;
						ctx.beginPath();
						ctx.arc(x, y, r * .58, 0, TAU);
						ctx.fill();
					}
				} else if (n.level === 1) {
					ctx.globalAlpha = a * .22;
					ctx.fillStyle = c;
					ctx.beginPath();
					ctx.arc(x, y, r * .62, 0, TAU);
					ctx.fill();
				}
			}
			tags.length = 0;
			const away = [];
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.globalAlpha = 1;
			const sx = (n) => cx + (X(n) - cam.x) * s, sy = (n) => cy + (Y(n) - cam.y) * s;
			ctx.lineJoin = "round";
			ctx.textBaseline = "middle";
			if (layoutMode === "tree" && g.bands) {
				ctx.font = "500 9px 'IBM Plex Mono', monospace";
				ctx.textAlign = "left";
				for (const b of g.bands) {
					const by = cy + (b.y - cam.y) * s;
					if (by < 48 || by > H - 40) continue;
					ctx.globalAlpha = .48 * fo;
					ctx.fillStyle = P.mute;
					const dy = b.level === 1 ? -34 : -10;
					ctx.fillText(`0${b.level} ${String(LV[b.level - 1] ?? "").toUpperCase()}`, 12, by + dy);
				}
				ctx.globalAlpha = 1;
			}
			const placed = [], lineageIds = /* @__PURE__ */ new Set();
			for (let f = g.byId.get(focusId); f; f = f.parent) lineageIds.add(f.id);
			const order = [...g.byId.values()].filter((n) => n.level > 0 && n.level < 4).sort((a, b) => a.level - b.level || (lineageIds.has(b.id) ? 1 : 0) - (lineageIds.has(a.id) ? 1 : 0));
			const room = (str, x, y, ux, h) => {
				const w = ctx.measureText(str).width, al = Math.abs(ux) < .3 ? "center" : ux > 0 ? "left" : "right", l = al === "center" ? x - w / 2 : al === "left" ? x : x - w;
				const box = {
					l: l - 3,
					r: l + w + 3,
					t: y - h / 2 - 1,
					b: y + h / 2 + 1
				};
				if (placed.some((p) => box.l < p.r && box.r > p.l && box.t < p.b && box.b > p.t)) return false;
				placed.push(box);
				return true;
			};
			const settle = (str, x, y, ux, uy) => {
				const dir = uy < 0 ? -1 : 1;
				for (let i = 0; i < 4; i++) {
					const yy = y + dir * i * 16;
					if (room(str, x, yy, ux, 15)) return yy;
				}
				room(str, x, y, ux, 15);
				return y;
			};
			const inView = (str, x, ux) => {
				const w = ctx.measureText(str).width, al = Math.abs(ux) < .3 ? "center" : ux > 0 ? "left" : "right", l = al === "center" ? x - w / 2 : al === "left" ? x : x - w, m = 8;
				return l < m ? x + (m - l) : l + w > W - m ? x - (l + w - (W - m)) : x;
			};
			for (const n of order) {
				const a = (n.al ?? 1) * clamp(gr4(n.level) * 1.2 - .2, 0, 1) * fo;
				const minS = layoutMode === "radial" ? [
					0,
					0,
					.42,
					.95
				][n.level] : [
					0,
					0,
					.24,
					.34
				][n.level];
				const fade = clamp((se - minS) / (minS * .35 + .05), 0, 1);
				const k = n.level === 1 ? Math.max(lblK, .9) : lblK;
				if (a * fade * k < .05) continue;
				let x = sx(n), y = sy(n);
				if (x < -120 || x > W + 120 || y < -40 || y > H + 40) {
					if (n.level === 1 && s >= 1.2 && layoutMode === "radial") away.push(n);
					continue;
				}
				ctx.globalAlpha = a * fade * k;
				if (layoutMode === "tree") {
					if (n.level === 1) {
						ctx.font = W < 600 ? "10.5px 'Archivo Black', sans-serif" : "13px 'Archivo Black', sans-serif";
						let lx = inView(cap(n.name), x, 0), ly = y - 28 * s - 12;
						ly = settle(cap(n.name), lx, ly, 0, -1);
						text(cap(n.name), lx, ly, 0, col(n.top), P.bg, n);
					} else if (n.level === 2) {
						ctx.font = "600 11.5px 'Instrument Sans', sans-serif";
						const ly = y + 14 * s + 11;
						if (room(n.name, x, ly, 0, 14)) text(n.name, x, ly, 0, P.ink, P.bg, n);
					} else {
						ctx.font = "10.5px 'IBM Plex Mono', monospace";
						const ly = y + 13 * s + 11;
						if (room(n.name, x, ly, 0, 13)) text(n.name, x, ly, 0, P.mute, P.bg, n);
					}
					continue;
				}
				if (layoutMode === "wall") {
					if (n.level === 1) {
						ctx.font = "12px 'Archivo Black', sans-serif";
						if (room(cap(n.name), x - 24 * s - 8, y, -1, 14)) text(cap(n.name), x - 24 * s - 8, y, -1, col(n.top), P.bg, n);
					} else if (n.level === 2) {
						ctx.font = "600 11px 'Instrument Sans', sans-serif";
						if (room(n.name, x - 14 * s - 6, y, -1, 13)) text(n.name, x - 14 * s - 6, y, -1, P.ink, P.bg, n);
					} else {
						ctx.font = "10px 'IBM Plex Mono', monospace";
						if (room(n.name, x - 12 * s - 6, y, -1, 12)) text(n.name, x - 12 * s - 6, y, -1, P.mute, P.bg, n);
					}
					continue;
				}
				const ux = Math.cos(n.va), uy = Math.sin(n.va);
				if (n.level === 1) {
					ctx.font = "13px 'Archivo Black', sans-serif";
					let lx = x + ux * 38 * Math.min(1, .55 + se), ly = y + uy * 30 * Math.min(1, .55 + se);
					lx = inView(cap(n.name), lx, ux);
					ly = settle(cap(n.name), lx, ly, ux, uy);
					text(cap(n.name), lx, ly, ux, col(n.top), P.bg, n);
				} else if (n.level === 2) {
					ctx.font = "600 12px 'Instrument Sans', sans-serif";
					if (room(n.name, x + ux * 18, y + uy * 18, ux, 14)) text(n.name, x + ux * 18, y + uy * 18, ux, P.ink, P.bg, n);
				} else {
					ctx.font = "11px 'IBM Plex Mono', monospace";
					if (room(n.name, x + ux * 14, y + uy * 14, ux, 13)) text(n.name, x + ux * 14, y + uy * 14, ux, P.mute, P.bg, n);
				}
			}
			if (away.length) {
				const r = R(), mx = r.x + r.w / 2, my = r.y + r.h / 2, near = /* @__PURE__ */ new Map();
				for (const L of g.leaves) {
					const d = (X(L) - cam.x) ** 2 + (Y(L) - cam.y) ** 2, b = near.get(L.top);
					if (!b || d < b.d) near.set(L.top, {
						L,
						d
					});
				}
				ctx.font = "10px 'Archivo Black', sans-serif";
				const put = [];
				for (const n of away.map((n) => ({
					n,
					b: near.get(n.top)
				})).filter((o) => o.b).sort((a, b) => a.b.d - b.b.d)) {
					const qx = sx(n.b.L), qy = sy(n.b.L);
					if (qx > r.x && qx < r.x + r.w && qy > r.y && qy < r.y + r.h) continue;
					const dx = qx - mx, dy = qy - my, k = Math.min((r.w / 2 - 44) / Math.abs(dx || 1e-6), (r.h / 2 - 14) / Math.abs(dy || 1e-6));
					const px = mx + dx * k, py = my + dy * k, lab = (dx < 0 ? "‹ " : "") + cap(n.n.name) + (dx >= 0 ? " ›" : ""), w2 = ctx.measureText(lab).width / 2 + 6;
					const keep = edgeTagKeep?.();
					if (keep != null && cap(n.n.name) !== cap(keep)) {
						if (labelStats) labelStats.dropped++;
						continue;
					}
					if (put.some((o) => Math.abs(o.x - px) < o.w + w2 && Math.abs(o.y - py) < 18)) continue;
					put.push({
						x: px,
						y: py,
						w: w2
					});
					ctx.globalAlpha = .8;
					text(lab, px, py, 0, col(n.n.top), P.bg, n.n, true);
				}
			}
		}
	}
	let glow = null;
	function setGlow(gid) {
		const now = performance.now();
		if (gid) glow = {
			gid,
			f: g.byId.get("f:" + gid),
			t0: now,
			out: 0,
			k: 0,
			k0: 0
		};
		else if (glow) glow.out = glow.out || now;
		kick();
	}
	function drawGlow(P) {
		const now = performance.now(), G = glow, f = g.byId.get("f:" + G.gid) ?? G.f, sm = (x) => x * x * (3 - 2 * x);
		G.k = G.out ? Math.max(0, G.k0 * (1 - (now - G.out) / 480)) : Math.min(1, (now - G.t0) / 320);
		if (G.out && G.k <= 0) {
			glow = null;
			return;
		}
		if (!G.out) G.k0 = G.k;
		const ox = layoutMode === "radial" || !f ? 0 : f.vx, oy = layoutMode === "radial" || !f ? 0 : f.vy;
		const k = sm(G.k), reach = (layoutMode === "radial" ? g.outer : g.outer * 2.1) + 40, run = reduced ? 1 : clamp((now - G.t0) / 1100, 0, 1), R = reach * (1 - Math.pow(1 - run, 4)) + 1;
		const px = 1 / cam.s, c = f ? colN(f) : P.ink, FE = 90;
		ctx.save();
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.globalAlpha = .34 * k;
		ctx.fillStyle = P.bg;
		ctx.fillRect(0, 0, W, H);
		ctx.restore();
		ctx.save();
		if (theme === "dark") ctx.globalCompositeOperation = "lighter";
		const hr = 34 * px, hub = ctx.createRadialGradient(ox, oy, 0, ox, oy, hr);
		hub.addColorStop(0, c);
		hub.addColorStop(1, "rgba(0,0,0,0)");
		ctx.globalAlpha = k * .45;
		ctx.fillStyle = hub;
		ctx.beginPath();
		ctx.arc(ox, oy, hr, 0, TAU);
		ctx.fill();
		if (f) {
			const nodes = subtree(f).map((id) => g.byId.get(id)), arms = nodes.filter((n) => layoutMode === "radial" ? n.level < 4 : n.level > 1), leaves = nodes.filter((n) => n.level === 4 && (n.al ?? 1) > .5);
			const fr = ctx.createRadialGradient(ox, oy, Math.max(0, R - FE), ox, oy, R + 1);
			fr.addColorStop(0, c);
			fr.addColorStop(1, "rgba(0,0,0,0)");
			ctx.lineCap = "round";
			ctx.strokeStyle = R > FE ? fr : c;
			const X = (n) => n.vx, Y = (n) => n.vy;
			for (const [w, a] of [[4.5, .14], [1.6, .68]]) {
				ctx.globalAlpha = a * k;
				ctx.lineWidth = w * px;
				for (const n of arms) {
					const p = n.parent;
					if (!p) continue;
					strokeEdge(p, n, X, Y);
				}
			}
			const steps = [
				[],
				[],
				[],
				[]
			];
			for (const n of leaves) {
				const d = (R - Math.hypot(n.vx - ox, n.vy - oy)) / FE;
				if (d > 0) steps[Math.min(3, Math.floor(sm(Math.min(1, d)) * 4))].push(n);
			}
			ctx.fillStyle = c;
			steps.forEach((list, i) => {
				if (!list.length) return;
				const a = k * (i + 1) / 4;
				if (layoutMode !== "radial" && list[0]?.cardW) {
					ctx.strokeStyle = c;
					ctx.lineWidth = 2.4 * px;
					ctx.globalAlpha = .78 * a;
					for (const n of list) {
						ctx.beginPath();
						ctx.roundRect(n.vx - n.cardW / 2 - 2 * px, n.vy - n.cardH / 2 - 2 * px, n.cardW + 4 * px, n.cardH + 4 * px, 6 * px);
						ctx.stroke();
					}
				} else {
					ctx.globalAlpha = .14 * a;
					ctx.beginPath();
					for (const n of list) {
						const r = DOT * 2.2 * n.vr;
						ctx.moveTo(n.vx + r, n.vy);
						ctx.arc(n.vx, n.vy, r, 0, TAU);
					}
					ctx.fill();
					ctx.globalAlpha = .74 * a;
					ctx.beginPath();
					for (const n of list) {
						const r = DOT * 1.1 * n.vr;
						ctx.moveTo(n.vx + r, n.vy);
						ctx.arc(n.vx, n.vy, r, 0, TAU);
					}
					ctx.fill();
				}
			});
		}
		ctx.restore();
	}
	const restLive = () => !!activity && motion && !reduced && !(playing && !playing.paused) && fe < .05;
	function drawRest(P, s) {
		const now = performance.now(), px = 1 / s;
		ctx.lineWidth = 1.4 * px;
		for (const n of g.leaves) {
			if ((n.al ?? 1) < .5) continue;
			const a = n.act ??= +activity(n.t) || 0;
			if (a < .05) continue;
			const ph = (now / 2800 + (n.seed ??= seedOf(n.id))) % 1, k = 1 - ph;
			ctx.globalAlpha = .55 * a * k * k;
			ctx.strokeStyle = colN(n);
			ctx.beginPath();
			ctx.arc(n.vx, n.vy, Math.max(DOT, 2 * px) + ph * (5 + 7 * a) * px, 0, TAU);
			ctx.stroke();
		}
		ctx.globalAlpha = 1;
	}
	function drawOverlay(bt) {
		const P = pal(), { cx, cy } = centre(), s = cam.s, g4 = grow(bt, 4);
		const X = (n) => n.vx, Y = (n) => n.vy;
		const sx = (n) => cx + (X(n) - cam.x) * s, sy = (n) => cy + (Y(n) - cam.y) * s;
		ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (cx - cam.x * s), dpr * (cy - cam.y * s));
		if (glow) {
			drawGlow(P);
			ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (cx - cam.x * s), dpr * (cy - cam.y * s));
		}
		if (restLive()) drawRest(P, s);
		const pn = playing && g.byId.get(playing.id);
		if (pn) {
			const x = pn.vx, y = pn.vy, c = colN(pn), px = 1 / s;
			const b = playing.paused || reduced ? null : playing.beat?.(), env = b ? Math.exp(-b.ph * (decay(pn.top) ?? 5)) * (.35 + .65 * (b.e ?? 1)) : 0;
			if (b) {
				ctx.globalAlpha = env * (.25 + .45 * b.acc);
				ctx.strokeStyle = c;
				ctx.lineWidth = 2 * px;
				ctx.beginPath();
				ctx.arc(x, y, 7.4 + (1 - Math.exp(-b.ph * 3)) * (10 + 10 * b.acc) * Math.max(px * 2, .6), 0, TAU);
				ctx.stroke();
				if (b.acc >= .7) {
					ctx.lineCap = "round";
					for (let n = pn.parent; n && n.level > 0; n = n.parent) {
						const p = n.parent, nx = n.vx, ny = n.vy, qx = p.vx || 0, qy = p.vy || 0;
						ctx.globalAlpha = env * (.35 + .4 * b.acc);
						ctx.strokeStyle = colN(n);
						ctx.lineWidth = (1.4 + 1.8 * b.acc) * px;
						ctx.beginPath();
						ctx.moveTo(qx, qy);
						if (p.level === 0) ctx.lineTo(nx, ny);
						else {
							const rm = (Math.hypot(qx, qy) + Math.hypot(nx, ny)) / 2;
							ctx.bezierCurveTo(Math.cos(p.va) * rm, Math.sin(p.va) * rm, Math.cos(n.va) * rm, Math.sin(n.va) * rm, nx, ny);
						}
						ctx.stroke();
					}
				}
				if (b.acc === 1) {
					if (wedge.id !== pn.top || wedge.g !== g) {
						let a0 = 1e400, a1 = -1e400;
						for (const st of g.styles) if (st.top === pn.top) {
							a0 = Math.min(a0, st.a0);
							a1 = Math.max(a1, st.a1);
						}
						Object.assign(wedge, {
							id: pn.top,
							g,
							a0,
							a1,
							sp: g.styles.find((st) => st.top === pn.top)?.step ?? g.step
						});
					}
					ctx.globalAlpha = env * .6;
					ctx.strokeStyle = col(pn.top);
					ctx.lineWidth = 3 * px;
					ctx.beginPath();
					ctx.arc(0, 0, (g.outer + 8) * g4 * kOf(pn.top), angOf(pn.top, wedge.a0 - wedge.sp * .6), angOf(pn.top, wedge.a1 + wedge.sp * .6));
					ctx.stroke();
					ctx.globalAlpha = env * .18;
					ctx.lineWidth = 1.5 * px;
					ctx.beginPath();
					ctx.arc(0, 0, g.R4 * (.98 + .04 * (1 - env)) * g4, 0, TAU);
					ctx.stroke();
				}
			}
			const rr = 8.9, ago = performance.now() - landT;
			if (playing.loading && !reduced) {
				const k = performance.now() % 700 / 700;
				ctx.globalAlpha = .25 + .6 * k;
				ctx.strokeStyle = c;
				ctx.lineWidth = 2 * px;
				ctx.beginPath();
				ctx.arc(x, y, rr + (1 - k) * (1 - k) * 22 * px, 0, TAU);
				ctx.stroke();
			}
			if (ago < 460 && !reduced) {
				const k = ago / 460;
				ctx.globalAlpha = .85 * (1 - k);
				ctx.strokeStyle = c;
				ctx.lineWidth = (2.6 - 1.6 * k) * px;
				ctx.beginPath();
				ctx.arc(x, y, rr + (1 - (1 - k) ** 3) * 30 * px, 0, TAU);
				ctx.stroke();
			}
			ctx.globalAlpha = 1;
			ctx.lineWidth = 2.6 * px;
			ctx.strokeStyle = P.line;
			ctx.beginPath();
			ctx.arc(x, y, rr, 0, TAU);
			ctx.stroke();
			ctx.strokeStyle = c;
			ctx.beginPath();
			ctx.arc(x, y, rr, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(playing.progress?.() ?? 0, 0, 1));
			ctx.stroke();
			ctx.fillStyle = P.ink;
			ctx.beginPath();
			ctx.arc(x, y, DOT * .55, 0, TAU);
			ctx.fill();
		}
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.globalAlpha = 1;
		ctx.textBaseline = "middle";
		drawRings(P, sx, sy);
		const pills = lblK < .05 ? [] : [.../* @__PURE__ */ new Set([
			rings ? null : playing?.id,
			rings ? null : focusId,
			...links && linkK > .9 ? links.list.slice(0, 5).map((l) => l.id) : [],
			...s > .7 ? featured : []
		])].map((id) => g.byId.get(id)).filter((n) => n?.level === 4);
		ctx.font = "italic 14px 'Instrument Serif', serif";
		const placed = [];
		for (const n of pills) {
			const x = sx(n), y = sy(n), rg = R();
			if (x < -20 || x > W + 20 || y < rg.y || y > rg.y + rg.h) continue;
			const label = n.name.length > 30 ? n.name.slice(0, 29) + "…" : n.name, w = ctx.measureText(label).width + 16, h = 22;
			let bx = x + 10, by = y - h - 6;
			if (bx + w > W - 6) bx = x - w - 10;
			if (by < rg.y + 4) by = y + 8;
			if (placed.some((p) => bx < p.x + p.w && bx + w > p.x && by < p.y + p.h && by + h > p.y)) continue;
			placed.push({
				x: bx,
				y: by,
				w,
				h
			});
			ctx.globalAlpha = Math.max(.35, n.al ?? 1) * lblK;
			ctx.fillStyle = P.panel;
			ctx.strokeStyle = colN(n);
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.roundRect(bx, by, w, h, 11);
			ctx.fill();
			ctx.stroke();
			ctx.fillStyle = P.ink;
			ctx.textAlign = "left";
			ctx.fillText(label, bx + 8, by + h / 2 + .5);
		}
	}
	const ranges = /* @__PURE__ */ new Map();
	const envRange = (env) => {
		let r = ranges.get(env);
		if (!r) {
			const xs = [...env].map(Number), lo = Math.min(...xs);
			ranges.set(env, r = [lo, Math.max(lo + 1, ...xs)]);
		}
		return r;
	};
	function drawRings(P, sx, sy) {
		rings = null;
		const k = layerK(), pn = playing && g.byId.get(playing.id), L = k > 0 && pn && layersOf?.(pn.id);
		if (!L?.lanes?.length) return;
		const x = sx(pn), y = sy(pn), prog = clamp(playing.progress?.() ?? 0, 0, 1), now = -Math.PI / 2 + TAU * prog;
		rings = {
			x,
			y,
			lanes: L.lanes
		};
		ctx.lineCap = "butt";
		L.lanes.forEach((ln, i) => {
			const r = RING0 + i * RING_W, env = ln.env, [lo, hi] = envRange(env), N = Math.min(env.length, Math.max(48, Math.round(r * 2.2))), step = env.length / N;
			ctx.globalAlpha = k * .12;
			ctx.strokeStyle = ln.color;
			ctx.lineWidth = 1;
			ctx.beginPath();
			ctx.arc(x, y, r, 0, TAU);
			ctx.stroke();
			ctx.lineWidth = Math.max(1.2, TAU * r / N * .62);
			for (const played of [true, false]) {
				ctx.globalAlpha = k * (ln.on ? played ? 1 : .3 : .08);
				ctx.beginPath();
				for (let j = 0; j < N; j++) {
					const f = j / N;
					if (f < prog !== played) continue;
					let v = 0;
					for (let q = Math.floor(j * step); q < Math.min(env.length, Math.floor((j + 1) * step) || 1); q++) v = Math.max(v, +env[q]);
					if (v <= lo && lo === 0) continue;
					const a = -Math.PI / 2 + TAU * (f + .5 / N), h = 10 * (.12 + .88 * (v - lo) / (hi - lo)) / 2, c = Math.cos(a), s2 = Math.sin(a);
					ctx.moveTo(x + c * (r - h), y + s2 * (r - h));
					ctx.lineTo(x + c * (r + h), y + s2 * (r + h));
				}
				ctx.stroke();
			}
		});
		const rOut = RING0 + L.lanes.length * RING_W;
		ctx.globalAlpha = k;
		ctx.strokeStyle = P.ink;
		ctx.lineWidth = 1.5;
		ctx.lineCap = "round";
		ctx.beginPath();
		ctx.moveTo(x + Math.cos(now) * 24, y + Math.sin(now) * 24);
		ctx.lineTo(x + Math.cos(now) * (rOut - 2), y + Math.sin(now) * (rOut - 2));
		ctx.stroke();
		ctx.font = "10px 'IBM Plex Mono', monospace";
		ctx.textBaseline = "middle";
		const lx = x - rOut - 10, n = L.lanes.length;
		L.lanes.forEach((ln, i) => {
			const ly = y + ((n - 1) / 2 - i) * 14;
			ctx.globalAlpha = k * (ln.on ? 1 : .35);
			text(ln.name.split(" ")[0].toLowerCase(), lx - 10, ly, -1, ln.color, P.bg);
			ctx.fillStyle = ln.color;
			ctx.beginPath();
			ctx.arc(lx - 3, ly, 3, 0, TAU);
			ctx.fill();
		});
	}
	function text(str, x, y, ux, fill, halo, node, edge = false) {
		ctx.textAlign = Math.abs(ux) < .3 ? "center" : ux > 0 ? "left" : "right";
		let s = String(str), tx = x;
		const tm = guardLabels ? ctx.getTransform?.() : null;
		const screenSpace = !tm || Math.abs(tm.b) < 1e-4 && Math.abs(tm.c) < 1e-4;
		if (guardLabels && screenSpace && W > 24) {
			const PAD = 8, room = Math.max(24, W - 16);
			let w = ctx.measureText(s).width;
			if (w > room) {
				const chars = [...s];
				while (chars.length > 1 && ctx.measureText(chars.join("") + "…").width > room) chars.pop();
				s = chars.join("").trimEnd() + "…";
				w = ctx.measureText(s).width;
				if (labelStats) labelStats.cut++;
			}
			const l = ctx.textAlign === "center" ? tx - w / 2 : ctx.textAlign === "right" ? tx - w : tx;
			if (l < PAD) tx += PAD - l;
			else if (l + w > W - PAD) tx -= l + w - (W - PAD);
			if (labelStats) {
				labelStats.drawn++;
				if (tx !== x) labelStats.moved++;
				const nl = ctx.textAlign === "center" ? tx - w / 2 : ctx.textAlign === "right" ? tx - w : tx;
				if (nl < 0 || nl + w > W) labelStats.outside++;
			}
		}
		if (node) {
			const w = ctx.measureText(s).width, l = ctx.textAlign === "center" ? tx - w / 2 : ctx.textAlign === "left" ? tx : tx - w;
			tags.push({
				n: node,
				l: l - 8,
				r: l + w + 8,
				t: y - 16,
				b: y + 16,
				edge
			});
		}
		ctx.strokeStyle = halo;
		ctx.lineWidth = 6;
		ctx.lineJoin = "round";
		ctx.strokeText(s, tx, y);
		ctx.fillStyle = fill;
		ctx.fillText(s, tx, y);
	}
	let hoverId = null;
	canvas.addEventListener("pointermove", (e) => {
		if (e.pointerType !== "mouse" || pan) return;
		const p = local(e), h = hit(p.x, p.y);
		const id = h?.id ?? null;
		canvas.style.cursor = h ? "pointer" : "grab";
		if (id !== hoverId) {
			hoverId = id;
			onHover?.(h ?? null);
			kick();
		}
	}, sig);
	canvas.addEventListener("pointerleave", () => {
		if (hoverId) {
			hoverId = null;
			onHover?.(null);
			kick();
		}
	}, sig);
	resize();
	return {
		get graph() {
			return g;
		},
		get cam() {
			return cam;
		},
		get layoutMode() {
			return layoutMode;
		},
		setLayoutMode,
		get theme() {
			return theme;
		},
		setMotion(v) {
			motion = !!v;
			kick();
		},
		get motion() {
			return motion;
		},
		get labels() {
			return lblK;
		},
		get tags() {
			return tags.map((g) => ({
				id: g.n.id,
				top: g.n.top,
				x: (g.l + g.r) / 2,
				y: (g.t + g.b) / 2
			}));
		},
		setFormation,
		get formation() {
			return !!form?.on;
		},
		setTracks,
		setGlow,
		get glow() {
			return glow && {
				gid: glow.gid,
				k: glow.k
			};
		},
		setLit,
		setDissect,
		setCrossLinks,
		setFeatured,
		setPlaying,
		setTheme,
		setLens,
		setLinks,
		setLayers,
		zoomOn,
		focus,
		flyToIds,
		fitAll,
		kick,
		redraw,
		resize,
		destroy,
		setKeepEdgeTag(fn) {
			edgeTagKeep = typeof fn === "function" ? fn : () => fn;
			kick();
		},
		toScreen(x, y) {
			const r = R();
			return {
				x: r.x + r.w / 2 + (x - cam.x) * cam.s,
				y: r.y + r.h / 2 + (y - cam.y) * cam.s
			};
		},
		setItems: setTracks,
		get org() {
			return org;
		},
		flyCam(c, ms) {
			flyTo({ ...c }, ms);
		},
		get layerK() {
			return layerK();
		},
		get region() {
			return R();
		},
		setBackdrop,
		get loupe() {
			return loupe && {
				...loupeAt(),
				m: loupe.m,
				id: loupe.n?.id ?? null,
				cross: loupe.w
			};
		},
		hitAt(sx, sy) {
			return hit(sx, sy);
		},
		screenOf(id) {
			const n = g.byId.get(id);
			if (!n) return null;
			const { cx, cy } = centre();
			return {
				x: cx + ((n.vx ?? n.x) - cam.x) * cam.s,
				y: cy + ((n.vy ?? n.y) - cam.y) * cam.s
			};
		},
		inView(id, m = 0) {
			const p = this.screenOf(id), r = R();
			return !!p && p.x >= r.x + m && p.x <= r.x + r.w - m && p.y >= r.y + m && p.y <= r.y + r.h - m;
		},
		get focusId() {
			return focusId;
		},
		set focusId(v) {
			focusId = v;
			kick();
		},
		get hoverId() {
			return hoverId;
		}
	};
}
// node_modules/atlas-engine/src/core/measure.js
var UNMEASURED = Object.freeze({
	id: "none",
	name: "Unmeasured",
	color: "#8a857a",
	night: "#8f8a80",
	ask: "no measurement"
});
function lens(groups, top, inner) {
	const all = [...groups, UNMEASURED], byId = Object.fromEntries(all.map((G, i) => [G.id, {
		...G,
		i
	}]));
	const of = (t) => top(t) ?? "none";
	const path = (t) => {
		const G = byId[of(t)];
		return [[
			G.id,
			G.name,
			G.i
		], ...inner(t)];
	};
	return {
		groups: all,
		byId,
		of,
		path
	};
}
function bandLens(key, names, stops, inner) {
	const n = names.length;
	const groups = names.map((name, i) => {
		const c = ramp(stops, (i + .5) / n);
		return {
			id: name.toLowerCase(),
			name,
			color: c,
			night: c,
			ask: `${Math.round(i * 100 / n)}–${Math.round((i + 1) * 100 / n)}th pct`
		};
	});
	return lens(groups, (t) => t.p?.[key] == null ? null : groups[Math.min(n - 1, Math.floor(t.p[key] * n))].id, inner);
}
// node_modules/atlas-engine/src/core/adapter.js
function tintTable(items, A) {
	const fixed = A.tints ?? {}, by = /* @__PURE__ */ new Map();
	for (const t of items) {
		const g = t.path[0][0], s = t.path[1][0];
		if (!by.has(g)) by.set(g, /* @__PURE__ */ new Set());
		by.get(g).add(s);
	}
	const out = {};
	for (const [g, set] of by) {
		const subs = [...set].sort(), n = subs.length;
		subs.forEach((s, i) => {
			const k = n > 1 ? i / (n - 1) : .5;
			out[g + "|" + s] = fixed[s] ?? [Math.round(-16 + 32 * k), Math.round(10 - 20 * k)];
		});
	}
	return out;
}
function organise(A, lensId, items) {
	const L = (A.lenses ?? [{
		id: "path",
		name: A.levels?.[0] ?? "Group"
	}]).find((x) => x.id === lensId) ?? { id: "path" };
	const tints = tintTable(items, A), gIx = Object.fromEntries(A.groups.map((G, i) => [G.id, i])), n = A.groups.length;
	const light = (i) => Math.round(12 - 26 * (i ?? 0) / Math.max(1, n - 1));
	const rank2 = (t) => t.path[1][2] ?? 0, rank3 = (t) => t.path[2][2] ?? 0;
	if (L.id === "path") {
		const byId = Object.fromEntries(A.groups.map((G, i) => [G.id, {
			...G,
			i
		}]));
		return {
			id: "path",
			lens: L,
			groups: A.groups.map((G, i) => ({
				...G,
				i
			})),
			byId,
			of: (t) => t.path[0][0],
			path: (t) => [
				[
					t.path[0][0],
					byId[t.path[0][0]]?.name ?? t.path[0][1],
					gIx[t.path[0][0]] ?? 99
				],
				[
					t.path[1][0],
					t.path[1][1],
					rank2(t),
					tints[t.path[0][0] + "|" + t.path[1][0]]
				],
				[
					t.path[2][0],
					t.path[2][1],
					rank3(t)
				]
			],
			color: null
		};
	}
	const inner = (t) => [[
		t.path[0][0],
		A.groups[gIx[t.path[0][0]]]?.name ?? t.path[0][1],
		gIx[t.path[0][0]] ?? 99,
		[0, light(gIx[t.path[0][0]])]
	], [
		t.path[1][0],
		t.path[1][1],
		rank2(t)
	]];
	let o;
	if (L.groups) o = lens(L.groups, (t) => L.of(t) ?? null, inner);
	else {
		o = bandLens(L.key, L.bands, L.stops, inner);
		o.groups.forEach((G, i) => {
			if (L.asks?.[i]) G.ask = L.asks[i];
		});
		for (const G of o.groups) if (L.asks) o.byId[G.id].ask = G.ask;
	}
	if (L.none) {
		o.groups = o.groups.map((G) => G.id === "none" ? {
			...G,
			name: L.none,
			ask: L.noneAsk ?? G.ask
		} : G);
		o.byId.none.name = L.none;
		if (L.noneAsk) o.byId.none.ask = L.noneAsk;
	}
	const color = L.key && L.color ? (t) => t.p?.[L.key] == null ? null : ramp(L.stops, quant(t.p[L.key])) : null;
	return {
		id: L.id,
		lens: L,
		groups: o.groups,
		byId: o.byId,
		of: o.of,
		path: o.path,
		color
	};
}
var leafOrder = (A) => {
	const r = A.radius ?? (() => null);
	return (a, b) => {
		const x = r(a), y = r(b);
		return (x == null ? -1 : 0) - (y == null ? -1 : 0) || (x ?? 0) - (y ?? 0) || String(a.name).localeCompare(String(b.name));
	};
};
// src/desk/physics/model.ts
var isSnapshot = (v) => {
	const s = v;
	return !!s && s.schema === "physics-snapshot/1" && Array.isArray(s.atlas?.items) && Array.isArray(s.atlas?.links) && !!s.telemetry?.climbs && Array.isArray(s.decisions);
};
var DEFAULT_VIEW = {
	layer: "all",
	lane: "all",
	stage: "all",
	facet: "all"
};
var BLOCKED = /block|quota|stuck|fail|retire/i;
var isBottleneck = (i) => BLOCKED.test(i.status ?? "") && !/^DONE/i.test(i.status ?? "");
function laneNames(items) {
	const out = {};
	for (const i of items) if (i.kind === "lane" && i.lane) out[i.lane] = i.name.replace(/^Lane\s+\S+?:\s*/i, "");
	return out;
}
var lanesOf = (items) => [...new Set(items.map((i) => i.lane).filter((l) => !!l))].sort();
/** CRM outreach stages are the CRM items' statuses (target, open, READY TO SEND ...). Dates are activity stamps, not stages. */
var stagesOf = (items) => [...new Set(items.filter((i) => i.layer === "crm" && i.kind !== "activity").map((i) => i.status).filter((s) => !!s))].sort();
function visibleItems(items, v) {
	return items.filter((i) => {
		if (v.layer !== "all" && i.layer !== v.layer && i.layer !== "cross") return false;
		if (v.lane !== "all" && (i.lane ?? "") !== v.lane) return false;
		if (v.stage !== "all" && !(i.layer === "crm" && i.status === v.stage)) return false;
		if (v.facet === "bottlenecks" && !isBottleneck(i)) return false;
		return true;
	});
}
var visibleLinks = (links, shown) => {
	const ids = new Set(shown.map((i) => i.id));
	return links.filter((l) => ids.has(l.from) && ids.has(l.to));
};
/** One hop around `id`, plus itself. */
function neighbourhood(id, links) {
	const out = /* @__PURE__ */ new Set([id]);
	for (const l of links) if (l.from === id) out.add(l.to);
	else if (l.to === id) out.add(l.from);
	return [...out];
}
var PALETTE = [
	["#c27c0e", "#ffbf4d"],
	["#2b8a93", "#5fd3dc"],
	["#c2457a", "#ff86b8"],
	["#2f6fd6", "#6ea8ff"],
	["#d6453d", "#ff6b5f"],
	["#5a9a3a", "#9be36b"],
	["#7a5ad6", "#b79cff"],
	["#8a8a8a", "#c8c8c8"]
];
var KIND_NAME = {
	account: "Accounts",
	contact: "Contacts",
	opportunity: "Opportunities",
	activity: "Activity",
	lane: "Lanes",
	climb: "Hill climbs",
	compute: "Compute",
	falsifier: "Falsifiers",
	antibody: "Antibodies",
	task: "Tasks"
};
var RANK = {
	lane: 0,
	climb: 1,
	compute: 2,
	task: 3,
	falsifier: 4,
	antibody: 5,
	account: 6,
	opportunity: 7,
	contact: 8,
	activity: 9
};
/** Radial-atlas input. One layer: ring 1 = lane, ring 2 = kind, ring 3 = status. All: ring 1 = layer, ring 2 = lane, ring 3 = kind. */
function atlasInput(all, v) {
	const shown = visibleItems(all, v), names = laneNames(all);
	const single = v.layer !== "all";
	const laneName = (l) => l ? `Lane ${l}${names[l] ? ` · ${names[l]}` : ""}` : "Cross-lane";
	const top = (i) => single ? [i.lane || "x", laneName(i.lane || void 0)] : [i.layer, i.layer === "crm" ? "CRM" : i.layer === "project" ? "Project architecture" : "Cross"];
	const items = shown.map((i) => {
		const [t, tn] = top(i);
		const kind = [
			i.kind,
			KIND_NAME[i.kind] ?? i.kind,
			RANK[i.kind] ?? 20
		];
		const status = [(i.status ?? "none").toLowerCase().replace(/\W+/g, "-"), i.status ?? "—"];
		const path = single ? [
			[t, tn],
			kind,
			status
		] : [
			[t, tn],
			[i.lane || "x", laneName(i.lane || void 0)],
			kind
		];
		return {
			...i,
			path,
			sort: RANK[i.kind] ?? 20
		};
	});
	const seen = /* @__PURE__ */ new Map();
	for (const i of items) seen.set(i.path[0][0], i.path[0][1]);
	return {
		items,
		groups: [...seen].sort(([a], [b]) => a.localeCompare(b)).map(([id, name], n) => ({
			id,
			name,
			color: PALETTE[n % PALETTE.length][0],
			night: PALETTE[n % PALETTE.length][1],
			ask: name
		}))
	};
}
var REPO = "https://github.com/kvnloo/sci-fi/blob/main/";
var isPath = (s) => !!s && /[/.]/.test(s) && !/\s/.test(s);
function drawerFacts(item, all, links) {
	const by = new Map(all.map((i) => [i.id, i]));
	const near = neighbourhood(item.id, links).filter((x) => x !== item.id).map((x) => by.get(x)).filter((x) => !!x);
	const of = (k) => near.filter((n) => n.kind === k);
	const src = item.src ? [{
		label: "Receipt / source",
		value: item.src,
		href: isPath(item.src.split(" ")[0]) ? REPO + item.src.split(" ")[0] : void 0
	}] : [];
	const lane = item.lane ? [{
		label: "Lane",
		value: `Lane ${item.lane}${laneNames(all)[item.lane] ? ` · ${laneNames(all)[item.lane]}` : ""}`
	}] : [];
	const nearFacts = (label, xs) => xs.length ? [{
		label,
		value: xs.map((x) => x.name).join(" · "),
		go: xs[0].id,
		gos: xs.map((x) => ({
			id: x.id,
			name: x.name
		}))
	}] : [];
	if (item.layer === "crm") {
		const act = of("activity")[0];
		return [
			{
				label: "Stage",
				value: item.status ?? "—",
				tone: isBottleneck(item) ? "bad" : void 0
			},
			...nearFacts("Organization", item.kind === "account" ? [item] : of("account")),
			...item.role ? [{
				label: "Role",
				value: item.role
			}] : [],
			{
				label: "Last activity",
				value: act ? `${act.name} (${act.status})` : item.kind === "activity" ? `${item.name} (${item.status})` : "None logged"
			},
			{
				label: "Next action",
				value: item.next ?? act?.next ?? item.desc ?? "Not set"
			},
			...item.score != null ? [{
				label: "Score",
				value: String(item.score)
			}] : [],
			...lane,
			...nearFacts("Linked", of("opportunity").concat(of("contact"))),
			...src
		];
	}
	return [
		{
			label: "Status",
			value: item.status ?? "—",
			tone: isBottleneck(item) ? "bad" : /live|done|active/i.test(item.status ?? "") ? "ok" : void 0
		},
		...item.desc ? [{
			label: "What",
			value: item.desc
		}] : [],
		...lane,
		...item.kind === "falsifier" ? [{
			label: "Verdict",
			value: item.status ?? "—"
		}] : [],
		...item.kind === "antibody" ? [{
			label: "Category",
			value: item.category ?? "—"
		}] : [],
		...nearFacts("Compute node", of("compute")),
		...nearFacts("Falsifiers", of("falsifier")),
		...nearFacts("Antibodies", of("antibody")),
		...nearFacts("Hill climbs", of("climb")),
		...nearFacts("Tasks", of("task")),
		...item.owner ? [{
			label: "Owner",
			value: item.owner
		}] : [],
		...src
	];
}
var CLIMBS = [
	[/\bvqcc\b|\bthc\b|\bconvergence\b/, "vqcc"],
	[/\bsquares?\b/, "squares"],
	[/\bple\b|\bpareto\b/, "ple"],
	[/\bcairn\b|\bautokernel\b|\bkernel\b/, "cairn"],
	[/\bburn\b|\brunway\b|\bcompute\b|\bspend\b/, "burn"],
	[/\btao\s?3\b/, "tao3"],
	[/\btao\s?6\b/, "tao6"]
];
/** Maps a z0live voice verb (switch_board / focus_card / zoom ...) to what the control center should do, or null. */
function intentOf(c) {
	const t = ` ${[
		c.board,
		c.target,
		c.utterance
	].filter(Boolean).join(" ").toLowerCase().replace(/[^a-z0-9# ]+/g, " ")} `;
	if (c.verb === "switch_board" && /\bphysics\b/.test(t) && !/\b(crm|project|layer)\b/.test(t)) return { t: "self" };
	if (/\bcrm\b|\bcustomers?\b|\boutreach\b/.test(t)) return {
		t: "layer",
		layer: "crm"
	};
	if (/\bproject\b|\barchitecture\b/.test(t)) return {
		t: "layer",
		layer: "project"
	};
	if (/\ball (layers?|nodes?)\b|\beverything\b|\bboth layers\b/.test(t)) return {
		t: "layer",
		layer: "all"
	};
	if (/\bbottlenecks?\b|\bblockers?\b|\bblocked\b/.test(t)) return {
		t: "facet",
		facet: "bottlenecks"
	};
	const lane = /\blane\s*(1a|1b|2|3|4|5)\b/.exec(t);
	if (lane) return {
		t: "lane",
		lane: lane[1].toUpperCase()
	};
	for (const [re, id] of CLIMBS) if (re.test(t)) return {
		t: "focus",
		id,
		chart: id
	};
	if (/\b(graphs?|charts?|hill ?climbs?|dashboards?)\b/.test(t)) return {
		t: "tab",
		tab: "charts"
	};
	if (/\b(decisions?|how close|control|actions?|deck)\b/.test(t)) return {
		t: "tab",
		tab: "control"
	};
	if (/\b(atlas|map|architecture)\b/.test(t)) return {
		t: "tab",
		tab: "atlas"
	};
	if (/\b(clear|reset|back|zoom out|overview|show all)\b/.test(t)) return { t: "clear" };
	return null;
}
/** Which atlas node a climb id names. */
var climbNode = (id, items) => items.find((i) => i.id === `climb:${id}` || i.id === id)?.id ?? null;
function nextView(v, i) {
	switch (i.t) {
		case "layer": return {
			...DEFAULT_VIEW,
			layer: i.layer
		};
		case "lane": return {
			...v,
			lane: i.lane
		};
		case "facet": return {
			...v,
			facet: i.facet
		};
		case "clear": return DEFAULT_VIEW;
		default: return v;
	}
}
var LENSES = [
	["money", "Money"],
	["climb", "Climb"],
	["compete", "Compete"],
	["atlas", "Atlas"],
	["decisions", "Decisions"]
];
var lensOfTab = (t) => t === "charts" ? "climb" : t === "control" ? "decisions" : "atlas";
var isLens = (v) => LENSES.some(([k]) => k === v);
var asZoom = (v) => v === 0 || v === 1 || v === 2 ? v : null;
/** Which chart ids belong to which lens (Z2 opens a chart from its row; existing chart-* testids are kept). */
var LENS_CHARTS = {
	money: ["burn"],
	climb: [
		"vqcc",
		"squares",
		"cairn"
	],
	compete: ["ple"]
};
var lensOfChart = (id) => id === "burn" ? "money" : id === "ple" ? "compete" : "climb";
var liveOf = (s) => {
	const l = s.live;
	return l && typeof l === "object" ? l : null;
};
var words = (s, n) => {
	const w = s.trim().split(/\s+/);
	return w.length <= n ? s.trim() : `${w.slice(0, n - 1).join(" ")}…`;
};
/** Z0 action: the publisher's `live.now` when present, else the first blocked decision (then the first with an action). */
function nowCard(s) {
	const l = liveOf(s)?.now;
	if (l?.sentence && l.verb) return {
		sentence: words(l.sentence, 18),
		verb: words(l.verb, 4),
		owner: l.owner ?? "Kevin",
		decisionId: l.decision_id ?? null,
		kind: s.decisions.find((d) => d.id === l.decision_id)?.actions[0]?.kind ?? null,
		prov: "projected"
	};
	const d = s.decisions.find((x) => /block/i.test(x.status) && x.actions.length) ?? s.decisions.find((x) => x.actions.length);
	if (!d) return null;
	const kind = d.actions[0].kind;
	return {
		sentence: words(d.title, 18),
		verb: words(kind.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()), 4),
		owner: d.owner ?? "Kevin",
		decisionId: d.id,
		kind,
		prov: "unknown"
	};
}
/** Four vital strips. Every one renders from real fields; what the snapshot cannot say is a hollow mark and the word "unknown". */
function vitals(s) {
	const live = liveOf(s), roi = s.telemetry.live_roi ?? [], th = live?.ple?.threshold ?? .9;
	const hr = roi.at(-1)?.total_burn_hr, run = live?.cost?.runway;
	const runway = run?.live_usd_hr?.v != null && run.target_daily_pace_usd?.v != null ? (() => {
		const pace = run.live_usd_hr.v * 24 / run.target_daily_pace_usd.v;
		return {
			id: "runway",
			label: "Runway",
			lens: "money",
			big: `${Math.round(pace * 100)}%`,
			sub: `of linear pace${run.days_to_freeze?.v != null ? ` · ${Math.round(run.days_to_freeze.v)}d to freeze` : ""}`,
			tone: pace < .9 ? "warn" : "ok",
			marks: [],
			line: roi.map((r) => r.total_burn_hr)
		};
	})() : {
		id: "runway",
		label: "Runway",
		lens: "money",
		big: hr != null ? `$${hr.toFixed(0)}/hr` : "unknown",
		sub: hr != null ? "live burn · credit balance unknown" : "no live burn published",
		tone: hr != null ? "ok" : "warn",
		marks: [],
		line: roi.map((r) => r.total_burn_hr)
	};
	const pts = s.telemetry.climbs.ple?.points ?? [], tasks = live?.ple?.tasks;
	const dots = tasks ? tasks.map((t) => t.current == null ? {
		v: null,
		mark: "hollow",
		tone: "warn"
	} : {
		v: t.current,
		mark: "solid",
		tone: t.current >= th ? "ok" : "bad"
	}) : pts.map((p) => ({
		v: p.score,
		mark: "solid",
		tone: p.score >= th ? "ok" : "bad"
	}));
	const hit = dots.filter((d) => d.v != null && d.v >= th).length;
	const quality = {
		id: "quality",
		label: "Quality",
		lens: "climb",
		big: dots.length ? `${hit}/${dots.length}` : "unknown",
		sub: dots.length ? `${tasks ? "tasks" : "model runs"} ≥ ${th.toFixed(2)}` : "no scored tasks published",
		tone: dots.length && hit === dots.length ? "ok" : "bad",
		marks: dots
	};
	const solved = (tasks ?? []).filter((t) => t.solver);
	const zero = tasks ? {
		id: "zero",
		label: "Zero-LLM",
		lens: "climb",
		big: String(solved.length),
		sub: solved.length ? `solvers · ${solved[0].solver.s}s / $${solved[0].solver.usd.toFixed(2)}` : "no deterministic solver yet",
		tone: solved.length ? "ok" : "warn",
		marks: tasks.map((t) => t.solver ? {
			v: 1,
			mark: "solid",
			tone: "ok"
		} : {
			v: null,
			mark: "hollow",
			tone: "warn"
		})
	} : {
		id: "zero",
		label: "Zero-LLM",
		lens: "climb",
		big: "unknown",
		sub: "no solver data published",
		tone: "warn",
		marks: [
			0,
			1,
			2,
			3
		].map(() => ({
			v: null,
			mark: "hollow",
			tone: "warn"
		}))
	};
	const lb = live?.ple?.leaderboard;
	return [
		runway,
		quality,
		zero,
		lb?.leader?.v != null ? {
			id: "compete",
			label: "Compete",
			lens: "compete",
			big: lb.ours?.v != null ? lb.ours.v.toFixed(3) : `${lb.subs?.v ?? 0} subs`,
			sub: `ours vs #1 ${lb.leader.v.toFixed(3)}`,
			tone: "target",
			marks: [{
				v: lb.ours?.v ?? null,
				mark: lb.ours?.v != null ? "solid" : "hollow",
				tone: "ok"
			}, {
				v: lb.leader.v,
				mark: "solid",
				tone: "target"
			}]
		} : {
			id: "compete",
			label: "Compete",
			lens: "compete",
			big: "unknown",
			sub: "leaderboard not published",
			tone: "warn",
			marks: [{
				v: null,
				mark: "hollow",
				tone: "warn"
			}, {
				v: null,
				mark: "hollow",
				tone: "target"
			}]
		}
	];
}
/** Z2 rows: every figure carries its provenance tag, timestamp and origin. Tags live only here, never on Z0/Z1. */
function evidenceFor(lens, s) {
	const t = s.telemetry, live = liveOf(s), asOf = live?.as_of ?? t.live_roi?.at(-1)?.ts_utc;
	const unk = (label, src) => ({
		label,
		value: "unknown",
		prov: "unknown",
		src
	});
	if (lens === "money") {
		const r = t.live_roi?.at(-1), b = t.burn, run = live?.cost?.runway;
		return [
			r ? {
				label: "Live burn",
				value: `$${r.total_burn_hr.toFixed(2)}/hr`,
				prov: "measured",
				as_of: r.ts_utc,
				src: "hourly_roi_history.jsonl"
			} : unk("Live burn", "hourly_roi_history.jsonl"),
			r ? {
				label: ">200k cliff surcharge",
				value: `${r.over_200k_total} calls · $${r.cliff_extra_usd_total.toFixed(2)}`,
				prov: "measured",
				as_of: r.ts_utc,
				src: "hourly_roi_history.jsonl"
			} : unk(">200k cliff surcharge", "hourly_roi_history.jsonl"),
			run?.credit_remaining_usd?.v != null ? {
				label: "Credit remaining",
				value: `$${run.credit_remaining_usd.v.toLocaleString()}`,
				prov: run.credit_remaining_usd.prov,
				as_of: asOf,
				src: run.credit_remaining_usd.src ?? "live.cost.runway"
			} : unk("Credit remaining", "not in snapshot"),
			{
				label: "Stage-1 spent",
				value: `$${b.spent_usd.toFixed(2)} of $${b.budget_usd.toLocaleString()} cap`,
				prov: "measured",
				src: b.src?.[0] ?? "telemetry.burn"
			},
			{
				label: "Stage-1 allocation",
				value: `${b.allocations.length} planned lanes`,
				prov: "estimated",
				src: b.src?.[0] ?? "telemetry.burn"
			}
		];
	}
	if (lens === "climb") {
		const rows = t.distance_to_target.map((d) => ({
			label: d.climb,
			value: typeof d.current === "number" ? `${d.current}${d.target != null ? ` of ${d.target}` : ""} ${d.unit ?? ""}`.trim() : `${Object.keys(d.current).length} kernels`,
			prov: "measured",
			src: d.src ?? "telemetry.distance_to_target"
		}));
		for (const x of live?.ple?.tasks ?? []) rows.push({
			label: x.id,
			value: x.current == null ? "unknown" : x.current.toFixed(2),
			prov: x.current == null ? "unknown" : "measured",
			as_of: asOf,
			src: "live.ple.tasks"
		});
		return rows;
	}
	if (lens === "compete") {
		const rows = (t.climbs.ple?.points ?? []).map((p) => ({
			label: `${p.model}${p.conditional_audit ? " + audit" : ""}`,
			value: `${p.score.toFixed(2)} @ $${p.usd_per_task}/task`,
			prov: "measured",
			src: t.climbs.ple.src ?? "telemetry.climbs.ple"
		}));
		const lb = live?.ple?.leaderboard;
		rows.push(lb?.leader?.v != null ? {
			label: "Leaderboard #1",
			value: lb.leader.v.toFixed(3),
			prov: lb.leader.prov,
			as_of: asOf,
			src: lb.leader.src ?? "live.ple.leaderboard"
		} : unk("Leaderboard #1", "not in snapshot"));
		return rows;
	}
	if (lens === "decisions") return s.decisions.map((d) => ({
		label: d.id.replace("dec:", ""),
		value: d.status,
		prov: "measured",
		src: d.src ?? "decisions"
	}));
	return [{
		label: "Atlas nodes",
		value: String(s.atlas.items.length),
		prov: "measured",
		src: "atlas.items"
	}, {
		label: "Cross-links",
		value: String(s.atlas.links.length),
		prov: "measured",
		src: "atlas.links"
	}];
}
// src/desk/physics/atlas-helpers.ts
/** Engine node ids under a hub (lane / layer / group), leaves only. */
var subtreeIds = (n, out = []) => {
	if (!n.children?.length) out.push(n.id);
	else n.children.forEach((c) => subtreeIds(c, out));
	return out;
};
/** Free canvas region once a drawer is open: right 380px on desktop, bottom 52% on phones (mirrors physics.css). */
var freeRegion = (w, h, drawer) => !drawer ? {
	x: 0,
	y: 0,
	w,
	h
} : w <= 760 ? {
	x: 0,
	y: 0,
	w,
	h: Math.round(h * .48)
} : {
	x: 0,
	y: 0,
	w: Math.max(200, w - 380),
	h
};
/** One colour per relation kind so a thread's meaning is readable before any leaf is tapped (the engine draws threads unlabelled). */
var RELATION_COLOR = (r) => {
	return [
		"#d7b986",
		"#9fc5b8",
		"#c98f86",
		"#a8a3d6",
		"#d9c27a",
		"#86b3d1"
	][[...r].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7) % 6];
};
// src/desk/physics/AtlasPane.tsx
var import_jsx_runtime = require_jsx_runtime();
function AtlasPane({ input, links, selected, onSelect, onReady }) {
	const cv = (0, import_react.useRef)(null), api = (0, import_react.useRef)(null);
	const cb = (0, import_react.useRef)({ onSelect });
	cb.current = { onSelect };
	const drawer = (0, import_react.useRef)(false);
	drawer.current = !!selected;
	const AD = (0, import_react.useRef)({
		groups: input.groups,
		levels: [
			"Group",
			"Sub-group",
			"Group",
			"Node"
		],
		title: "Physics"
	});
	(0, import_react.useEffect)(() => {
		const canvas = cv.current;
		const A = createAtlas({
			canvas,
			title: "Physics",
			caps: false,
			levels: AD.current.levels,
			guardLabels: true,
			leafOrder: leafOrder({ radius: () => null }),
			region: () => freeRegion(canvas.clientWidth, canvas.clientHeight, drawer.current),
			onTap: (n) => {
				if (n && n.level >= 1 && n.level <= 3 && n.children?.length) {
					api.current?.setLit(subtreeIds(n));
					api.current?.flyToIds(subtreeIds(n), 650);
					return;
				}
				cb.current.onSelect(n && n.level === 4 && n.t ? n.t.id : null);
			}
		});
		api.current = A;
		onReady?.(A);
		return () => {
			A.destroy();
			api.current = null;
		};
	}, []);
	(0, import_react.useEffect)(() => {
		const A = api.current;
		if (!A) return;
		AD.current.groups = input.groups;
		const org = organise(AD.current, "path", input.items);
		A.setTracks(input.items, org);
		A.fitAll(1);
	}, [input]);
	(0, import_react.useEffect)(() => {
		const A = api.current;
		if (!A) return;
		if (!selected || !input.items.some((i) => i.id === selected)) {
			A.setLit(null);
			A.setCrossLinks(null);
			A.fitAll(650);
			return;
		}
		const near = neighbourhood(selected, links);
		A.setLit(near);
		A.setCrossLinks(links.filter((l) => l.from === selected || l.to === selected).map((l) => ({
			from: l.from,
			to: l.to,
			alpha: .85,
			w: 1.8,
			color: RELATION_COLOR(l.relation),
			relation: l.relation
		})));
		A.flyToIds(near, 750);
	}, [
		selected,
		input,
		links
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
		ref: cv,
		className: "pcc-canvas",
		"data-testid": "atlas-canvas",
		"aria-label": "Physics experiment radial atlas"
	});
}
// src/desk/physics/charts.tsx
/** Hand-rolled SVG charts in the atlas's dark type. Every number comes from the snapshot; gaps are named, never filled in. */
var W = 560;
var H = 260;
var M = {
	l: 64,
	r: 16,
	t: 14,
	b: 38
};
/** Living Night: hue = state only (teal measured, coral cliff/waste, amber caution, gold target). Categorical series get an ivory lightness ramp, never a hue. */
var TONE = {
	ok: "#6fb8ad",
	bad: "#d8786b",
	warn: "#d9a441",
	target: "#d7b986"
};
var COLORS = [
	"#ece8df",
	"#c4bfb2",
	"#9d988c",
	"#7a766c",
	"#dcd6c8",
	"#b0ab9f"
];
var INK = "#ece8df";
var MUTE = "#8d887c";
var LINE = "#2a2923";
var lin = (d0, d1, r0, r1) => (v) => r0 + (v - d0) / (d1 - d0 || 1) * (r1 - r0);
var lg = (d0, d1, r0, r1) => (v) => r0 + (Math.log(v) - Math.log(d0)) / (Math.log(d1) - Math.log(d0) || 1) * (r1 - r0);
var ext = (xs, pad = .08) => {
	const a = Math.min(...xs), b = Math.max(...xs), p = (b - a || Math.abs(a) || 1) * pad;
	return [a - p, b + p];
};
var ticks = (a, b, n = 5) => {
	const s = (b - a) / n, mag = 10 ** Math.floor(Math.log10(s || 1)), step = [
		1,
		2,
		5,
		10
	].map((k) => k * mag).find((k) => k >= s) ?? mag;
	const out = [];
	for (let v = Math.ceil(a / step) * step; v <= b + 1e-9; v += step) out.push(+v.toPrecision(10));
	return out;
};
var fmt = (v) => Math.abs(v) >= 1e3 ? v.toLocaleString("en", { maximumFractionDigits: 0 }) : Math.abs(v) >= 10 ? String(+v.toFixed(1)) : String(+v.toPrecision(3));
function Frame({ xs, ys, xl, yl, xt, yt, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		viewBox: `0 0 ${W} ${H}`,
		role: "img",
		className: "pcc-svg",
		children: [
			yt.map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
				x1: M.l,
				x2: W - M.r,
				y1: ys(v),
				y2: ys(v),
				stroke: LINE
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
				x: M.l - 8,
				y: ys(v) + 4,
				textAnchor: "end",
				fill: MUTE,
				fontSize: "12.5",
				children: fmt(v)
			})] }, `y${v}`)),
			xt.map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
				x1: xs(v),
				x2: xs(v),
				y1: H - M.b,
				y2: H - M.b + 4,
				stroke: MUTE
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
				x: xs(v),
				y: H - M.b + 17,
				textAnchor: "middle",
				fill: MUTE,
				fontSize: "12.5",
				children: fmt(v)
			})] }, `x${v}`)),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
				x: (M.l + W - M.r) / 2,
				y: 254,
				textAnchor: "middle",
				fill: MUTE,
				fontSize: "13",
				children: xl
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
				transform: `translate(11 ${(M.t + H - M.b) / 2}) rotate(-90)`,
				textAnchor: "middle",
				fill: MUTE,
				fontSize: "13",
				children: yl
			}),
			children
		]
	});
}
var Legend = ({ items }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	className: "pcc-legend",
	children: items.map(([c, l]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { style: { background: c } }), l] }, l))
});
var Note = ({ children }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
	className: "pcc-note",
	children
});
function VqccChart({ t }) {
	const v = t.climbs.vqcc;
	if (!v?.series.length) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Note, { children: "No VQCC series in this snapshot." });
	const lams = [...new Set(v.series.map((s) => s.lam_w))].sort((a, b) => a - b), ms = [...new Set(v.series.map((s) => s.m_thc))].sort((a, b) => a - b);
	const col = (l) => COLORS[lams.indexOf(l) % COLORS.length];
	const panel = (key, label) => {
		const [y0, y1] = ext(v.series.map((s) => s[key])), xs = lin(ms[0] - 8, ms.at(-1) + 8, M.l, W - M.r), ys = lin(y0, y1, H - M.b, M.t);
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Frame, {
			xs,
			ys,
			xl: "THC rank M",
			yl: label,
			xt: ms,
			yt: ticks(y0, y1),
			children: lams.map((l) => {
				const pts = v.series.filter((s) => s.lam_w === l).sort((a, b) => a.m_thc - b.m_thc);
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polyline", {
					fill: "none",
					stroke: col(l),
					strokeWidth: "2",
					points: pts.map((p) => `${xs(p.m_thc)},${ys(p[key])}`).join(" ")
				}), pts.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: xs(p.m_thc),
					cy: ys(p[key]),
					r: "3.4",
					fill: col(l)
				}, p.m_thc))] }, l);
			})
		});
	};
	const [cx0, cx1] = ext(v.series.map((s) => s.cost_proxy)), [ly0, ly1] = ext(v.series.map((s) => s.lambda_end));
	const xs = lin(cx0, cx1, M.l, W - M.r), ys = lin(ly0, ly1, H - M.b, M.t);
	const front = v.series.filter((a) => !v.series.some((b) => b !== a && b.cost_proxy <= a.cost_proxy && b.lambda_end <= a.lambda_end && (b.cost_proxy < a.cost_proxy || b.lambda_end < a.lambda_end))).sort((a, b) => a.cost_proxy - b.cost_proxy);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "pcc-grid3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("figure", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("figcaption", { children: [
				"λ",
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("sub", { children: "THC" }),
				" vs rank M"
			] }), panel("lambda_end", "λ_THC (lower is better)")] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("figure", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("figcaption", { children: "Frobenius error vs rank M" }), panel("frobenius_end", "Frobenius error")] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("figure", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("figcaption", { children: "Resource frontier" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Frame, {
				xs,
				ys,
				xl: "cost proxy (Toffoli/qubit counts not in receipts)",
				yl: "λ_THC",
				xt: ticks(cx0, cx1),
				yt: ticks(ly0, ly1),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polyline", {
					fill: "none",
					stroke: INK,
					strokeOpacity: ".5",
					strokeDasharray: "4 4",
					points: front.map((p) => `${xs(p.cost_proxy)},${ys(p.lambda_end)}`).join(" ")
				}), v.series.map((p, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: xs(p.cost_proxy),
					cy: ys(p.lambda_end),
					r: front.includes(p) ? 5 : 3.4,
					fill: col(p.lam_w),
					stroke: front.includes(p) ? INK : "none"
				}, i))]
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, { items: lams.map((l) => [col(l), `λ_w ${l}`]).concat([["#ece8df", "outlined = frontier"]]) }),
			v.invsqrt_configs && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Note, { children: [
				v.invsqrt_configs.passing,
				" of ",
				v.invsqrt_configs.checked,
				" invsqrt configs pass. ",
				v.note
			] })
		]
	});
}
function SquaresChart({ t }) {
	const q = t.climbs.squares;
	if (!q?.series.length) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Note, { children: "No Squares series in this snapshot." });
	const s = [...q.series].sort((a, b) => a.n - b.n), n0 = s[0].n, n1 = s.at(-1).n;
	const xs = lin(n0, n1, M.l, W - M.r);
	const [y0, y1] = ext(s.map((p) => p.L)), ysL = lin(y0, y1, H - M.b, M.t);
	const [e0, e1] = ext(s.flatMap((p) => [p.trivial_term, p.kaggle_term]).concat(0)), ysE = lin(e0, e1, H - M.b, M.t);
	const area = `${s.map((p) => `${xs(p.n)},${ysE(p.trivial_term)}`).join(" ")} ${[...s].reverse().map((p) => `${xs(p.n)},${ysE(p.kaggle_term)}`).join(" ")}`;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "pcc-grid2",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("figure", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("figcaption", { children: "L(n) · side length of the packing square" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Frame, {
				xs,
				ys: ysL,
				xl: `n (${n0}–${n1} verified; 101–300 not yet run)`,
				yl: "L(n)",
				xt: ticks(n0, n1),
				yt: ticks(y0, y1),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polyline", {
					fill: "none",
					stroke: "#6fb8ad",
					strokeWidth: "2",
					points: s.map((p) => `${xs(p.n)},${ysL(p.L)}`).join(" ")
				}), s.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: xs(p.n),
					cy: ysL(p.L),
					r: "2.6",
					fill: p.iv_valid === false ? "#d8786b" : "#6fb8ad"
				}, p.n))]
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("figure", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("figcaption", { children: "Excess term: achieved vs trivial · shaded = gap won" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Frame, {
				xs,
				ys: ysE,
				xl: "n",
				yl: "excess term (lower is better)",
				xt: ticks(n0, n1),
				yt: ticks(e0, e1),
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polygon", {
						points: area,
						fill: "#6fb8ad",
						fillOpacity: ".18"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polyline", {
						fill: "none",
						stroke: MUTE,
						strokeDasharray: "4 3",
						points: s.map((p) => `${xs(p.n)},${ysE(p.trivial_term)}`).join(" ")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polyline", {
						fill: "none",
						stroke: "#6fb8ad",
						strokeWidth: "2",
						points: s.map((p) => `${xs(p.n)},${ysE(p.kaggle_term)}`).join(" ")
					})
				]
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, { items: [
				["#6fb8ad", "L(n)"],
				["#8d887c", "trivial baseline"],
				["#6fb8ad", "achieved"]
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Note, { children: [
				q.n_improved_over_trivial,
				" n beat trivial · ",
				q.n_nagamochi_exact,
				" are Nagamochi-exact · ",
				q.excess_reduction_pct,
				"% of trivial excess removed. ",
				q.note
			] })
		]
	});
}
var SHORT = {
	"gemini-4-neon": "Neon",
	"gemini-3-flash-preview": "Flash",
	"gemma-4-26b": "Gemma-4-26B"
};
function PleChart({ t }) {
	const p = t.climbs.ple?.points;
	if (!p?.length) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Note, { children: "No PLE points in this snapshot." });
	const models = [...new Set(p.map((x) => x.model))];
	const [x0, x1] = [Math.min(...p.map((x) => x.usd_per_task)) / 1.6, Math.max(...p.map((x) => x.usd_per_task)) * 1.6];
	const xs = lg(x0, x1, M.l, W - M.r), [y0, y1] = [Math.min(.9, ...p.map((x) => x.score)) - .02, 1.04], ys = lin(y0, y1, H - M.b, M.t);
	const xt = [
		.005,
		.01,
		.02,
		.05,
		.1,
		.2,
		.5,
		1,
		2,
		5,
		10,
		20
	].filter((v) => v >= x0 && v <= x1);
	const missing = !models.some((m) => /gemma/i.test(m));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Frame, {
			xs,
			ys,
			xl: "$ per task (log)",
			yl: "accuracy",
			xt,
			yt: ticks(y0, y1, 4).filter((v) => v <= 1.001),
			children: p.map((x, i) => {
				const c = COLORS[models.indexOf(x.model) % COLORS.length];
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [x.conditional_audit ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: xs(x.usd_per_task) - 6,
					y: ys(x.score) - 6,
					width: "12",
					height: "12",
					fill: c
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: xs(x.usd_per_task),
					cy: ys(x.score),
					r: "6.5",
					fill: "none",
					stroke: c,
					strokeWidth: "2.4"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("text", {
					x: xs(x.usd_per_task),
					y: ys(x.score) - 12,
					textAnchor: "middle",
					fill: INK,
					fontSize: "12.5",
					children: ["$", x.usd_per_task.toFixed(3)]
				})] }, i);
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, { items: models.map((m, i) => [COLORS[i % COLORS.length], SHORT[m] ?? m]).concat([["#8d887c", "ring = full audit · square = conditional audit"]]) }),
		missing && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Note, { children: "Gemma-4-26B has no run in the committed receipts, so it is not plotted. K7 is the first real-model run." })
	] });
}
function CairnChart({ t }) {
	const r = t.climbs.cairn?.receipts.filter((x) => x.speedup != null);
	if (!r?.length) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Note, { children: "No Cairn receipts in this snapshot." });
	const targets = [...new Set(r.map((x) => x.target))], waves = [...new Set(r.map((x) => x.wave))].sort((a, b) => a - b);
	const [w0, w1] = [Math.min(...waves) - .4, Math.max(...waves) + .4], xs = lin(w0, w1, M.l, W - M.r);
	const [y0, y1] = ext(r.map((x) => x.speedup).concat(1), .1), ys = lin(Math.max(0, y0), y1, H - M.b, M.t);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Frame, {
		xs,
		ys,
		xl: "wave",
		yl: "speedup vs original (×)",
		xt: waves,
		yt: ticks(Math.max(0, y0), y1),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
			x1: M.l,
			x2: W - M.r,
			y1: ys(1),
			y2: ys(1),
			stroke: MUTE,
			strokeDasharray: "3 4"
		}), targets.map((tg, i) => {
			const c = COLORS[i % COLORS.length], rows = r.filter((x) => x.target === tg).sort((a, b) => a.wave - b.wave);
			let best = 0;
			const line = rows.filter((x) => x.passed && x.bit_exact).map((x) => {
				best = Math.max(best, x.speedup);
				return [x.wave, best];
			});
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [line.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("polyline", {
				fill: "none",
				stroke: c,
				strokeWidth: "2",
				points: line.map(([w, v]) => `${xs(w)},${ys(v)}`).join(" ")
			}), rows.map((x, j) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				cx: xs(x.wave) + (i - 1.5) * 4,
				cy: ys(x.speedup),
				r: "4",
				fill: x.passed ? c : "none",
				stroke: c,
				strokeWidth: "1.8"
			}, j))] }, tg);
		})]
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, { items: targets.map((tg, i) => [COLORS[i % COLORS.length], tg]).concat([["#8d887c", "filled = passed gate · hollow = failed · line = best bit-exact"]]) })] });
}
/** Live total $/hr from the hourly publisher; cliff (>200k) breaches are rings on the points. Unknown runway stays hollow text, not a line. */
function LiveBurn({ rows }) {
	if (!rows?.length) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Note, { children: "No live burn rows yet — the hourly publisher has not written any." });
	const x = rows.map((_, i) => i), y = rows.map((r) => r.total_burn_hr);
	const [y0, y1] = [0, Math.max(...y) * 1.15], xs = lin(0, Math.max(1, rows.length - 1), M.l, W - M.r), ys = lin(y0, y1, H - M.b, M.t);
	const last = rows.at(-1);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"data-testid": "live-burn",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Frame, {
			xs,
			ys,
			xl: `last ${rows.length} hourly reads · latest ${last.ts_utc.slice(11, 16)}Z`,
			yl: "$/hr",
			xt: x.length > 8 ? [] : x,
			yt: ticks(y0, y1, 4),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("polyline", {
				fill: "none",
				stroke: TONE.ok,
				strokeWidth: "2.4",
				points: rows.map((r, i) => `${xs(i)},${ys(r.total_burn_hr)}`).join(" ")
			}), rows.map((r, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				cx: xs(i),
				cy: ys(r.total_burn_hr),
				r: "4.5",
				fill: TONE.ok
			}), i > 0 && r.over_200k_total > rows[i - 1].over_200k_total && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				cx: xs(i),
				cy: ys(r.total_burn_hr),
				r: "9",
				fill: "none",
				stroke: TONE.bad,
				strokeWidth: "2"
			})] }, i))]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, { items: [[TONE.ok, `now $${last.total_burn_hr.toFixed(2)}/hr · cum $${last.est_cum_spend_usd.toFixed(0)}`], [TONE.bad, `ring = new >200k cliff calls (${last.over_200k_total} total, +$${last.cliff_extra_usd_total.toFixed(2)} surcharge)`]] })]
	});
}
function BurnChart({ t }) {
	const b = t.burn, bars = b.allocations.filter((a) => a.usd > 0);
	const cap = b.budget_usd, X = (v) => M.l + v / cap * (W - M.l - M.r);
	let acc = 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: `0 0 ${W} 120`,
			className: "pcc-svg",
			role: "img",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("text", {
					x: M.l,
					y: "18",
					fill: MUTE,
					fontSize: "13",
					children: [
						"planned allocation of the $",
						cap.toLocaleString(),
						" Stage-1 cap"
					]
				}),
				bars.map((a, i) => {
					const x = X(acc);
					acc += a.usd;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
						x,
						y: "28",
						width: Math.max(1, X(a.usd) - M.l),
						height: "34",
						fill: COLORS[i % COLORS.length],
						fillOpacity: ".85",
						stroke: "#0c0c0a"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("title", { children: [
						a.problem,
						" $",
						a.usd
					] })] }, a.problem);
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: X(b.llm_hard_cap_usd),
					x2: X(b.llm_hard_cap_usd),
					y1: "22",
					y2: "70",
					stroke: INK,
					strokeDasharray: "3 3"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("text", {
					x: X(b.llm_hard_cap_usd) + 4,
					y: "80",
					fill: INK,
					fontSize: "12.5",
					children: ["LLM hard cap $", b.llm_hard_cap_usd]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
					x: M.l,
					y: "94",
					width: Math.max(2, X(b.spent_usd) - M.l),
					height: "10",
					fill: "#d8786b"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("text", {
					x: M.l + Math.max(2, X(b.spent_usd) - M.l) + 8,
					y: "103",
					fill: INK,
					fontSize: "13",
					children: [
						"spent $",
						b.spent_usd.toFixed(2),
						" · remaining $",
						b.remaining_usd.toLocaleString()
					]
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, { items: bars.map((a, i) => [COLORS[i % COLORS.length], `${a.problem} $${a.usd.toFixed(0)}`]) }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveBurn, { rows: t.live_roi }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Note, { children: "Allocation bars are the committed Stage-1 plan. The live line is the hourly publisher; the credit balance and freeze date are not in the snapshot, so no runway is drawn." })
	] });
}
// src/desk/physics/PhysicsControlCenter.tsx
var LAYERS = [
	["crm", "CRM"],
	["project", "Project Architecture"],
	["all", "All"]
];
var CHARTS = {
	vqcc: {
		title: "VQCC convergence",
		sub: "λ_THC and Frobenius error against rank M, with the resource frontier",
		el: (s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VqccChart, { t: s.telemetry })
	},
	squares: {
		title: "Squares in Squares",
		sub: "L(n) and the gap to the trivial packing",
		el: (s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SquaresChart, { t: s.telemetry })
	},
	ple: {
		title: "PLE model Pareto",
		sub: "accuracy against dollars per task",
		el: (s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PleChart, { t: s.telemetry })
	},
	cairn: {
		title: "Cairn AutoKernel waves",
		sub: "speedup per kernel, wave by wave",
		el: (s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CairnChart, { t: s.telemetry })
	},
	burn: {
		title: "Compute burn and runway",
		sub: "Stage-1 allocation against the cap",
		el: (s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BurnChart, { t: s.telemetry })
	}
};
var LENS_TITLE = {
	money: "Money",
	climb: "Climb",
	compete: "Compete",
	atlas: "Atlas",
	decisions: "Decisions"
};
function VitalStrip({ v, onOpen }) {
	const line = v.line && v.line.length > 1 ? v.line : null;
	const lo = line ? Math.min(...line) : 0, hi = line ? Math.max(...line) : 1;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		className: `pcc-vital t-${v.tone}`,
		"data-testid": "gauge",
		"data-vital": v.id,
		onClick: onOpen,
		"aria-label": `${v.label}: ${v.big}. ${v.sub}. Open ${LENS_TITLE[v.lens]}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "pcc-vl",
				children: v.label
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: v.big }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: v.sub }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
				viewBox: "0 0 120 22",
				"aria-hidden": "true",
				preserveAspectRatio: "none",
				children: [line && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("polyline", {
					fill: "none",
					strokeWidth: "1.6",
					points: line.map((y, i) => `${i / (line.length - 1) * 118 + 1},${20 - (y - lo) / (hi - lo || 1) * 17}`).join(" ")
				}), !line && v.marks.map((m, i) => {
					const x = 8 + i * (104 / Math.max(1, v.marks.length - 1 || 1)) * (v.marks.length > 1 ? 1 : 0);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
						cx: v.marks.length > 1 ? x : 60,
						cy: "11",
						r: "5",
						className: `m-${m.mark} t-${m.tone}`
					}, i);
				})]
			})
		]
	});
}
function PhysicsControlCenter({ test = false }) {
	const [snap, setSnap] = (0, import_react.useState)(null);
	const [err, setErr] = (0, import_react.useState)(null);
	const [view, setView] = (0, import_react.useState)(DEFAULT_VIEW);
	const [lens, setLens] = (0, import_react.useState)(null);
	const [ev, setEv] = (0, import_react.useState)(false);
	const [sel, setSel] = (0, import_react.useState)(null);
	const [chartFocus, setChartFocus] = (0, import_react.useState)(null);
	const [toast, setToast] = (0, import_react.useState)("");
	const [said, setSaid] = (0, import_react.useState)("");
	const atlas = (0, import_react.useRef)(null);
	const tab = lens === null ? "now" : lens === "atlas" ? "atlas" : lens === "decisions" ? "control" : "charts";
	const zoom = lens === null ? 0 : ev || lens === "atlas" && !!sel ? 2 : 1;
	const state = (0, import_react.useRef)({
		view,
		tab,
		lens,
		zoom,
		sel,
		snap
	});
	state.current = {
		view,
		tab,
		lens,
		zoom,
		sel,
		snap
	};
	const { room, state: rs } = useRoom("physics");
	const [invite, setInvite] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		let live = true;
		fetch(withT("/api/desk/physics-snapshot")).then(async (r) => {
			const j = await r.json();
			if (!live) return;
			if (r.ok && isSnapshot(j)) setSnap(j);
			else setErr(j?.error ?? `HTTP ${r.status}`);
		}).catch((e) => live && setErr(String(e)));
		return () => {
			live = false;
		};
	}, [rs.snapshotSeq]);
	const all = snap?.atlas.items ?? [];
	const shown = (0, import_react.useMemo)(() => visibleItems(all, view), [all, view]);
	const links = (0, import_react.useMemo)(() => visibleLinks(snap?.atlas.links ?? [], shown), [snap, shown]);
	const input = (0, import_react.useMemo)(() => atlasInput(all, view), [all, view]);
	const byId = (0, import_react.useMemo)(() => new Map(all.map((i) => [i.id, i])), [all]);
	const item = sel ? byId.get(sel) ?? null : null;
	const lanes = (0, import_react.useMemo)(() => lanesOf(all), [all]);
	const names = (0, import_react.useMemo)(() => laneNames(all), [all]);
	const stages = (0, import_react.useMemo)(() => stagesOf(all), [all]);
	const now = (0, import_react.useMemo)(() => snap ? nowCard(snap) : null, [snap]);
	const vs = (0, import_react.useMemo)(() => snap ? vitals(snap) : [], [snap]);
	const tone = (m) => {
		setToast(m);
		window.setTimeout(() => setToast((t) => t === m ? "" : t), 3200);
	};
	const go = (0, import_react.useCallback)((l) => {
		setLens(l);
		setEv(false);
	}, []);
	(0, import_react.useEffect)(() => {
		if (sel && !shown.some((i) => i.id === sel)) setSel(null);
	}, [shown, sel]);
	(0, import_react.useEffect)(() => {
		const k = (e) => {
			if (e.key !== "Escape") return;
			const s = state.current;
			if (s.sel) setSel(null);
			else if (ev) setEv(false);
			else if (s.lens) setLens(null);
		};
		window.addEventListener("keydown", k);
		return () => window.removeEventListener("keydown", k);
	}, [ev]);
	const apply = (0, import_react.useCallback)((i) => {
		const { snap: s, view: v } = state.current;
		const items = s?.atlas.items ?? [];
		switch (i.t) {
			case "self": return "Already on the Physics Control Center.";
			case "layer":
				setView(nextView(v, i));
				setSel(null);
				go("atlas");
				return i.layer === "all" ? "Showing every layer." : `Switched to the ${i.layer === "crm" ? "CRM" : "project"} layer.`;
			case "lane":
				setView(nextView(v, i));
				go("atlas");
				return `Showing Lane ${i.lane}.`;
			case "facet":
				setView(nextView(v, i));
				go("atlas");
				return "Showing bottlenecks only.";
			case "clear":
				setView(DEFAULT_VIEW);
				setSel(null);
				return "Back to the full atlas.";
			case "tab":
				go(lensOfTab(i.tab));
				return i.tab === "charts" ? "Showing the hill-climb graphs." : i.tab === "control" ? "Showing decisions and how close we are." : "Showing the atlas.";
			case "focus": {
				const node = climbNode(i.id, items);
				const chart = i.chart ?? i.id;
				if (state.current.lens && state.current.lens !== "atlas" && state.current.lens !== "decisions" && CHARTS[chart]) {
					go(lensOfChart(chart));
					setChartFocus(chart);
					return `Focused ${i.id.toUpperCase()}.`;
				}
				if (node) {
					setView(DEFAULT_VIEW);
					go("atlas");
					setSel(node);
					setChartFocus(chart);
					return `Focused ${i.id.toUpperCase()}.`;
				}
				go(CHARTS[chart] ? lensOfChart(chart) : "climb");
				setChartFocus(chart);
				return `Showing ${i.id.toUpperCase()}.`;
			}
		}
	}, [go]);
	const runVoice = (0, import_react.useCallback)((c) => {
		const i = intentOf(c);
		if (!i) return {
			ok: false,
			said: `I couldn't find ${c.target ?? c.board ?? "that"} on the physics board.`
		};
		const s = apply(i);
		setSaid(s);
		return {
			ok: true,
			said: s
		};
	}, [apply]);
	(0, import_react.useEffect)(() => connectStageVoice((c) => runVoice(c)), [runVoice]);
	(0, import_react.useEffect)(() => {
		const on = (ev) => {
			const d = ev.detail;
			if (d?.verb) runVoice(d);
		};
		window.addEventListener("ripple:voice-command", on);
		return () => window.removeEventListener("ripple:voice-command", on);
	}, [runVoice]);
	(0, import_react.useEffect)(() => {
		window.__physics = {
			run: (c) => runVoice(c).said,
			state: () => ({
				...state.current,
				snap: void 0,
				shown: shown.length
			}),
			atlas: () => atlas.current
		};
		return () => {
			delete window.__physics;
		};
	}, [runVoice, shown.length]);
	(0, import_react.useEffect)(() => {
		if (chartFocus && lens && lens !== "atlas") document.getElementById(`pcc-${chartFocus}`)?.scrollIntoView({
			block: "start",
			behavior: "smooth"
		});
	}, [chartFocus, lens]);
	(0, import_react.useEffect)(() => {
		room.where({
			layer: view.layer,
			focusedNodeId: sel,
			lens: lens ?? "now",
			zoom
		});
	}, [
		room,
		view.layer,
		sel,
		lens,
		zoom
	]);
	const follow = (0, import_react.useCallback)((w) => {
		const layer = LAYERS.some(([k]) => k === w.layer) ? w.layer : null;
		if (layer && layer !== state.current.view.layer) setView({
			...DEFAULT_VIEW,
			layer
		});
		const z = asZoom(w.zoom);
		if (w.lens === "now" || w.lens === void 0 && z === 0) {
			setLens(null);
			setEv(false);
		} else {
			setLens(isLens(w.lens) ? w.lens : "atlas");
			setEv(z === 2 && w.lens !== "atlas");
		}
		setSel(w.focusedNodeId ?? null);
	}, []);
	const [following, setFollowing] = useFollow(rs, follow);
	const seq = (0, import_react.useMemo)(() => rippleSequencer("physics", `desk-${Math.random().toString(36).slice(2, 6)}`), []);
	const pick = async (d, kind) => {
		const r = await fetch(withT("/api/events"), {
			method: "POST",
			headers: {
				"content-type": "application/json",
				"x-ripple": "1"
			},
			body: JSON.stringify(gateEvent(seq, d.id, kind))
		}).then((x) => x.json()).catch(() => null);
		if (r && r.inserted) room.pick(d.id, kind);
		tone(r && r.inserted ? `Recorded ${kind.replace(/_/g, " ")} for ${d.id.replace("dec:", "")}. Nothing ran; it waits for the owner.` : r?.errors?.length ? `Not recorded: ${r.errors[0]}` : "Could not record that pick.");
	};
	if (err) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "pcc pcc-empty",
		"data-testid": "pcc-error",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "Physics Control Center" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: ["No snapshot to show: ", err] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
				"Publish one with ",
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: "python3 atlas/physics_atlas_build.py --publish" }),
				" in sci-fi."
			] })
		]
	});
	if (!snap) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "pcc pcc-empty",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: "Physics Control Center" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Loading snapshot…" })]
	});
	const blocked = snap.decisions.filter((d) => /block/i.test(d.status));
	const nowDec = now?.decisionId ? snap.decisions.find((d) => d.id === now.decisionId) ?? null : null;
	const charts = lens === "money" || lens === "climb" || lens === "compete" ? LENS_CHARTS[lens] : [];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "pcc",
		"data-testid": "pcc",
		"data-layer": view.layer,
		"data-tab": tab,
		"data-lens": lens ?? "now",
		"data-zoom": zoom,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "pcc-top",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pcc-brand",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "Physics Control Center" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", { children: [
							all.length,
							" nodes · ",
							snap.decisions.length,
							" open decisions · ",
							blocked.length,
							" blocked"
						] })]
					}),
					rs.enabled && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PresenceBar, {
						room,
						state: rs,
						following,
						onFollow: setFollowing,
						onInvite: () => setInvite(true)
					}),
					said && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "pcc-said",
						role: "status",
						"aria-live": "polite",
						children: said
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RoomStrip, {
				room,
				state: rs
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
				className: "pcc-main",
				children: [
					lens === null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "pcc-now",
						"aria-label": "Now",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pcc-nowcard",
							"data-testid": "now-card",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", {
									className: "pcc-eyebrow",
									children: ["Needs you now", now ? ` · ${now.owner}` : ""]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: now ? now.sentence : "Nothing is waiting on you." }),
								now && nowDec && now.kind ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									className: "pcc-primary",
									"data-testid": "now-action",
									onClick: () => void pick(nowDec, now.kind),
									children: now.verb
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									className: "pcc-primary",
									"data-testid": "now-action",
									onClick: () => go("decisions"),
									children: now ? "Open decisions" : "Review decisions"
								}),
								nowDec && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", {
									className: "pcc-nowfoot",
									children: "Records your pick; nothing runs until the owner approves."
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "pcc-vitals",
							"aria-label": "Vital signs",
							children: vs.map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VitalStrip, {
								v,
								onOpen: () => go(v.lens)
							}, v.id))
						})]
					}),
					lens !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pcc-lenshead",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: "pcc-back",
								onClick: () => go(null),
								"aria-label": "Back to Now",
								children: "← Now"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: LENS_TITLE[lens] }),
							lens !== "atlas" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: `pcc-evbtn${ev ? " on" : ""}`,
								"aria-pressed": ev,
								"data-testid": "evidence-toggle",
								onClick: () => setEv((x) => !x),
								children: "Evidence"
							})
						]
					}),
					lens === "atlas" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "pcc-atlas",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pcc-filters",
							role: "group",
							"aria-label": "Data layer",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "pcc-seg",
									role: "radiogroup",
									"aria-label": "Data layer",
									children: LAYERS.map(([k, l]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										role: "radio",
										"aria-checked": view.layer === k,
										className: view.layer === k ? "on" : "",
										onClick: () => {
											setView({
												...DEFAULT_VIEW,
												layer: k
											});
											setSel(null);
										},
										children: l
									}, k))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pcc-chips",
									"aria-label": "Lane",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											className: view.lane === "all" ? "on" : "",
											onClick: () => setView({
												...view,
												lane: "all"
											}),
											children: "All lanes"
										}),
										lanes.map((l) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											title: names[l],
											className: view.lane === l ? "on" : "",
											onClick: () => setView({
												...view,
												lane: view.lane === l ? "all" : l
											}),
											children: ["Lane ", l]
										}, l)),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											className: `warn${view.facet === "bottlenecks" ? " on" : ""}`,
											onClick: () => setView({
												...view,
												facet: view.facet === "bottlenecks" ? "all" : "bottlenecks"
											}),
											children: "Bottlenecks"
										})
									]
								}),
								view.layer !== "project" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pcc-chips",
									"aria-label": "CRM stage",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Stage" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											className: view.stage === "all" ? "on" : "",
											onClick: () => setView({
												...view,
												stage: "all"
											}),
											children: "Any"
										}),
										stages.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											className: view.stage === s ? "on" : "",
											onClick: () => setView({
												...view,
												stage: view.stage === s ? "all" : s,
												layer: view.layer === "all" ? "crm" : view.layer
											}),
											children: s
										}, s))
									]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `pcc-stage${item ? " has-sel" : ""}`,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AtlasPane, {
									input,
									links,
									selected: sel,
									onSelect: setSel,
									onReady: (a) => {
										atlas.current = a;
									}
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pcc-count",
									children: [
										shown.length,
										" nodes",
										view.layer !== "all" ? ` · ${view.layer === "crm" ? "CRM" : "Project"}` : ""
									]
								}),
								item ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Drawer, {
									item,
									snap,
									onClose: () => setSel(null),
									onGo: setSel
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "pcc-hint",
									children: "Tap a node to zoom in on it and its neighbours. Esc or tap empty space to return."
								})
							]
						})]
					}),
					charts.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
						className: "pcc-charts",
						"aria-label": LENS_TITLE[lens],
						children: charts.map((id) => {
							const c = CHARTS[id];
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
								id: `pcc-${id}`,
								className: `pcc-card${chartFocus === id ? " focus" : ""}`,
								"data-testid": `chart-${id}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: c.title }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: c.sub }),
									c.el(snap)
								]
							}, id);
						})
					}),
					lens === "decisions" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
						className: "pcc-deck",
						"aria-label": "Decision deck",
						children: snap.decisions.map((d) => {
							const live = rs.decisions[d.id];
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
								className: `pcc-dec${/block/i.test(d.status) ? " bad" : ""}`,
								"data-testid": "decision",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "pcc-badge",
										children: d.status
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", { children: [
										d.id.replace("dec:", ""),
										" · ",
										d.owner ?? "Kevin"
									] })] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: d.title }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: d.why }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "pcc-acts",
										children: d.actions.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											"aria-pressed": live?.pick === a.kind,
											className: live?.pick === a.kind ? "on" : "",
											onClick: () => void pick(d, a.kind),
											children: a.kind.replace(/_/g, " ")
										}, a.kind))
									}),
									live && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", {
										className: "pcc-pick",
										"data-testid": "decision-pick",
										children: [
											"Picked ",
											live.pick.replace(/_/g, " "),
											" · ",
											live.by
										]
									})
								]
							}, d.id);
						})
					}),
					lens !== null && ev && lens !== "atlas" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
						className: "pcc-evidence",
						"data-testid": "evidence",
						"aria-label": `${LENS_TITLE[lens]} evidence`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: "pcc-x",
								onClick: () => setEv(false),
								"aria-label": "Close evidence",
								children: "×"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", {
								className: "pcc-kind",
								children: ["Evidence · ", LENS_TITLE[lens]]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", { children: evidenceFor(lens, snap).map((r, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								"data-prov": r.prov,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "pcc-el",
										children: r.label
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: r.value }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `pcc-prov p-${r.prov}`,
										"data-testid": "prov",
										children: r.prov
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", { children: [r.as_of ? `${r.as_of} · ` : "", r.src] })
								]
							}, i)) })
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
				className: "pcc-dock",
				role: "tablist",
				"aria-label": "Lenses",
				children: LENSES.map(([k, l]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					role: "tab",
					"aria-selected": lens === k,
					className: lens === k ? "on" : "",
					onClick: () => go(k),
					children: l
				}, k))
			}),
			toast && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "pcc-toast",
				role: "status",
				children: toast
			}),
			rs.enabled && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RemoteCursors, {
				room,
				state: rs
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(InviteSheet, {
				room,
				open: invite,
				onClose: () => setInvite(false)
			}),
			test && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {
				"data-testid": "pcc-ready",
				hidden: true
			})
		]
	});
}
function Drawer({ item, snap, onClose, onGo }) {
	const facts = drawerFacts(item, snap.atlas.items, snap.atlas.links);
	const near = neighbourhood(item.id, snap.atlas.links).length - 1;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		className: "pcc-drawer",
		"data-testid": "drawer",
		"aria-label": `${item.name} details`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: "pcc-x",
				onClick: onClose,
				"aria-label": "Close details",
				children: "×"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", {
				className: "pcc-kind",
				children: [
					item.layer === "crm" ? "CRM" : "Project",
					" · ",
					item.kind
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: item.name }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dl", { children: facts.map((f, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: f.tone ?? "",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: f.label }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: f.href ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
					href: f.href,
					target: "_blank",
					rel: "noreferrer",
					children: f.value
				}) : f.gos ? f.gos.map((g, k) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [k ? " · " : "", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: "link",
					"data-testid": "neighbour-link",
					onClick: () => onGo(g.id),
					children: g.name
				})] }, g.id)) : f.go ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: "link",
					onClick: () => onGo(f.go),
					children: f.value
				}) : f.value })]
			}, i)) }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", {
				className: "pcc-foot",
				children: [
					near,
					" linked node",
					near === 1 ? "" : "s",
					" in focus",
					isBottleneck(item) ? " · bottleneck" : ""
				]
			})
		]
	});
}
export { PhysicsControlCenter };

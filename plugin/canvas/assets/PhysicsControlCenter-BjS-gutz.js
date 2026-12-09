import { d as __toESM, l as require_react, o as require_jsx_runtime } from "./protocol-C2_szUIM.js";
import { c as rippleSequencer, o as withT, s as gateEvent } from "./index-9ivdP6wy.js";
import { a as useFollow, i as RoomStrip, n as PresenceBar, o as useRoom, r as RemoteCursors, s as connectStageVoice, t as InviteSheet } from "./boot-DW6lR6HC.js";
import { a as atlasInput, c as intentOf, d as lanesOf, f as nextView, h as visibleLinks, i as DEFAULT_VIEW, l as isSnapshot, m as visibleItems, o as climbNode, p as stagesOf, r as sharedNeighbours, s as gauges, u as laneNames } from "./lens-adapter-wmC5ddmd.js";
// src/desk/physics/AtlasPane.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var lensOf = (f) => (f?.contentWindow)?.__pccLens ?? null;
function AtlasPane({ input, all, links, layer, askEndpoint, selected, onSelect, onReady }) {
	const frame = (0, import_react.useRef)(null);
	const [loaded, setLoaded] = (0, import_react.useState)(false);
	const cb = (0, import_react.useRef)({
		onSelect,
		selected
	});
	cb.current = {
		onSelect,
		selected
	};
	(0, import_react.useEffect)(() => {
		if (!loaded) return;
		const lens = lensOf(frame.current);
		if (!lens) return;
		lens.mount({
			input,
			all,
			links,
			layer,
			askEndpoint,
			sel: cb.current.selected,
			onSelect: (id) => cb.current.onSelect(id)
		});
	}, [
		loaded,
		input,
		all,
		links,
		layer,
		askEndpoint
	]);
	(0, import_react.useEffect)(() => {
		if (loaded) lensOf(frame.current)?.select(selected);
	}, [loaded, selected]);
	(0, import_react.useEffect)(() => {
		if (!loaded || !onReady) return;
		const eng = () => lensOf(frame.current)?.api() ?? null;
		onReady({
			setLit: (i) => eng()?.A.setLit(i),
			setCrossLinks: (l) => eng()?.A.setCrossLinks(l),
			flyToIds: (i, ms) => eng()?.A.flyToIds(i, ms),
			fitAll: (ms) => eng()?.A.fitAll(ms),
			destroy: () => lensOf(frame.current)?.destroy(),
			layout: () => eng()?.state.layout ?? "radial",
			setLayout: (m) => eng()?.setLayout(m),
			shared: (ids) => sharedNeighbours(ids, links)
		});
	}, [
		loaded,
		onReady,
		links
	]);
	(0, import_react.useEffect)(() => () => lensOf(frame.current)?.destroy(), []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
		ref: frame,
		className: "pcc-canvas pcc-lens",
		"data-testid": "atlas-lens",
		title: "Physics experiment radial atlas",
		src: `/atlas-lens.html`,
		onLoad: () => {
			const ready = () => setLoaded(true);
			if (lensOf(frame.current)) ready();
			else frame.current?.contentWindow?.addEventListener("pcc-lens-ready", ready, { once: true });
		}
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
var COLORS = [
	"#5fd3dc",
	"#ffbf4d",
	"#ff86b8",
	"#9be36b",
	"#b79cff",
	"#ff6b5f"
];
var INK = "#ece8df";
var MUTE = "#8f8a80";
var LINE = "#252c2e";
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
					stroke: "#5fd3dc",
					strokeWidth: "2",
					points: s.map((p) => `${xs(p.n)},${ysL(p.L)}`).join(" ")
				}), s.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
					cx: xs(p.n),
					cy: ysL(p.L),
					r: "2.6",
					fill: p.iv_valid === false ? "#ff6b5f" : "#5fd3dc"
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
						fill: "#9be36b",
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
						stroke: "#9be36b",
						strokeWidth: "2",
						points: s.map((p) => `${xs(p.n)},${ysE(p.kaggle_term)}`).join(" ")
					})
				]
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, { items: [
				["#5fd3dc", "L(n)"],
				["#8f8a80", "trivial baseline"],
				["#9be36b", "achieved"]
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
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, { items: models.map((m, i) => [COLORS[i % COLORS.length], SHORT[m] ?? m]).concat([["#8f8a80", "ring = full audit · square = conditional audit"]]) }),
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
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, { items: targets.map((tg, i) => [COLORS[i % COLORS.length], tg]).concat([["#8f8a80", "filled = passed gate · hollow = failed · line = best bit-exact"]]) })] });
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
				stroke: COLORS[1],
				strokeWidth: "2.4",
				points: rows.map((r, i) => `${xs(i)},${ys(r.total_burn_hr)}`).join(" ")
			}), rows.map((r, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				cx: xs(i),
				cy: ys(r.total_burn_hr),
				r: "4.5",
				fill: COLORS[1]
			}), i > 0 && r.over_200k_total > rows[i - 1].over_200k_total && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
				cx: xs(i),
				cy: ys(r.total_burn_hr),
				r: "9",
				fill: "none",
				stroke: COLORS[5],
				strokeWidth: "2"
			})] }, i))]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, { items: [[COLORS[1], `now $${last.total_burn_hr.toFixed(2)}/hr · cum $${last.est_cum_spend_usd.toFixed(0)}`], [COLORS[5], `ring = new >200k cliff calls (${last.over_200k_total} total, +$${last.cliff_extra_usd_total.toFixed(2)} surcharge)`]] })]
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
						stroke: "#0d1112"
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
					fill: "#ff6b5f"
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
function Gauge({ label, pct, text, sub, beat }) {
	const R = 44, C = 2 * Math.PI * R, k = pct == null ? beat ? 1 : 0 : Math.max(0, Math.min(1, pct / 100));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "pcc-gauge",
		"data-testid": "gauge",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
				viewBox: "0 0 110 110",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
						cx: "55",
						cy: "55",
						r: R,
						fill: "none",
						stroke: LINE,
						strokeWidth: "9"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
						cx: "55",
						cy: "55",
						r: R,
						fill: "none",
						stroke: beat ? "#9be36b" : "#5fd3dc",
						strokeWidth: "9",
						strokeLinecap: "round",
						strokeDasharray: `${k * C} ${C}`,
						transform: "rotate(-90 55 55)",
						opacity: pct == null && !beat ? .25 : 1
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
						x: "55",
						y: "61",
						textAnchor: "middle",
						fill: INK,
						fontSize: "19",
						fontWeight: "600",
						children: text
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: label }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: sub })
		]
	});
}
// src/desk/physics/PhysicsControlCenter.tsx
var LAYERS = [
	["crm", "CRM"],
	["project", "Project Architecture"],
	["all", "All"]
];
var TABS = [
	["atlas", "Atlas"],
	["charts", "Hill climbs"],
	["control", "Decisions"]
];
var CHARTS = [
	{
		id: "vqcc",
		title: "VQCC convergence",
		sub: "λ_THC and Frobenius error against rank M, with the resource frontier",
		el: (s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VqccChart, { t: s.telemetry })
	},
	{
		id: "squares",
		title: "Squares in Squares",
		sub: "L(n) and the gap to the trivial packing",
		el: (s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SquaresChart, { t: s.telemetry })
	},
	{
		id: "ple",
		title: "PLE model Pareto",
		sub: "accuracy against dollars per task",
		el: (s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PleChart, { t: s.telemetry })
	},
	{
		id: "cairn",
		title: "Cairn AutoKernel waves",
		sub: "speedup per kernel, wave by wave",
		el: (s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CairnChart, { t: s.telemetry })
	},
	{
		id: "burn",
		title: "Compute burn and runway",
		sub: "Stage-1 allocation against the cap",
		el: (s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BurnChart, { t: s.telemetry })
	}
];
function PhysicsControlCenter({ test = false }) {
	const [snap, setSnap] = (0, import_react.useState)(null);
	const [err, setErr] = (0, import_react.useState)(null);
	const [view, setView] = (0, import_react.useState)(DEFAULT_VIEW);
	const [tab, setTab] = (0, import_react.useState)("atlas");
	const [sel, setSel] = (0, import_react.useState)(null);
	const [chartFocus, setChartFocus] = (0, import_react.useState)(null);
	const [toast, setToast] = (0, import_react.useState)("");
	const [said, setSaid] = (0, import_react.useState)("");
	const atlas = (0, import_react.useRef)(null);
	const state = (0, import_react.useRef)({
		view,
		tab,
		sel,
		snap
	});
	state.current = {
		view,
		tab,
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
	const onAtlas = (0, import_react.useCallback)((a) => {
		atlas.current = a;
	}, []);
	const tone = (m) => {
		setToast(m);
		window.setTimeout(() => setToast((t) => t === m ? "" : t), 3200);
	};
	(0, import_react.useEffect)(() => {
		if (sel && !shown.some((i) => i.id === sel)) setSel(null);
	}, [shown, sel]);
	(0, import_react.useEffect)(() => {
		const k = (e) => {
			if (e.key === "Escape") setSel(null);
		};
		window.addEventListener("keydown", k);
		return () => window.removeEventListener("keydown", k);
	}, []);
	const apply = (0, import_react.useCallback)((i) => {
		const { snap: s, view: v } = state.current;
		const items = s?.atlas.items ?? [];
		switch (i.t) {
			case "self": return "Already on the Physics Control Center.";
			case "layer":
				setView(nextView(v, i));
				setSel(null);
				setTab("atlas");
				return i.layer === "all" ? "Showing every layer." : `Switched to the ${i.layer === "crm" ? "CRM" : "project"} layer.`;
			case "lane":
				setView(nextView(v, i));
				setTab("atlas");
				return `Showing Lane ${i.lane}.`;
			case "facet":
				setView(nextView(v, i));
				setTab("atlas");
				return "Showing bottlenecks only.";
			case "clear":
				setView(DEFAULT_VIEW);
				setSel(null);
				return "Back to the full atlas.";
			case "tab":
				setTab(i.tab);
				return i.tab === "charts" ? "Showing the hill-climb graphs." : i.tab === "control" ? "Showing decisions and how close we are." : "Showing the atlas.";
			case "focus": {
				const node = climbNode(i.id, items);
				if (state.current.tab === "charts") {
					setChartFocus(i.chart ?? i.id);
					return `Focused ${i.id.toUpperCase()}.`;
				}
				if (node) {
					setView(DEFAULT_VIEW);
					setTab("atlas");
					setSel(node);
					setChartFocus(i.chart ?? i.id);
					return `Focused ${i.id.toUpperCase()}.`;
				}
				setTab("charts");
				setChartFocus(i.chart ?? i.id);
				return `Showing ${i.id.toUpperCase()}.`;
			}
		}
	}, []);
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
		if (chartFocus && tab === "charts") document.getElementById(`pcc-${chartFocus}`)?.scrollIntoView({
			block: "start",
			behavior: "smooth"
		});
	}, [chartFocus, tab]);
	(0, import_react.useEffect)(() => {
		room.where({
			layer: view.layer,
			focusedNodeId: sel
		});
	}, [
		room,
		view.layer,
		sel
	]);
	const follow = (0, import_react.useCallback)((w) => {
		const layer = LAYERS.some(([k]) => k === w.layer) ? w.layer : null;
		if (layer && layer !== state.current.view.layer) setView({
			...DEFAULT_VIEW,
			layer
		});
		setTab("atlas");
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
	const gs = gauges(snap.telemetry);
	const blocked = snap.decisions.filter((d) => /block/i.test(d.status));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "pcc",
		"data-testid": "pcc",
		"data-layer": view.layer,
		"data-tab": tab,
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
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
						className: "pcc-tabs",
						role: "tablist",
						"aria-label": "Views",
						children: TABS.map(([k, l]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							role: "tab",
							"aria-selected": tab === k,
							className: tab === k ? "on" : "",
							onClick: () => setTab(k),
							children: l
						}, k))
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
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				className: "pcc-gauges",
				"aria-label": "How close are we",
				children: gs.map((g) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gauge, { ...g }, g.id))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RoomStrip, {
				room,
				state: rs
			}),
			tab === "atlas" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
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
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AtlasPane, {
						input,
						all: shown,
						links,
						layer: view.layer,
						selected: sel,
						onSelect: setSel,
						onReady: onAtlas
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pcc-count",
						children: [
							shown.length,
							" nodes",
							view.layer !== "all" ? ` · ${view.layer === "crm" ? "CRM" : "Project"}` : ""
						]
					})]
				})]
			}),
			tab === "charts" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				className: "pcc-charts",
				"aria-label": "Hill climbs",
				children: CHARTS.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
					id: `pcc-${c.id}`,
					className: `pcc-card${chartFocus === c.id ? " focus" : ""}`,
					"data-testid": `chart-${c.id}`,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: c.title }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: c.sub }),
						c.el(snap)
					]
				}, c.id))
			}),
			tab === "control" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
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
export { PhysicsControlCenter };

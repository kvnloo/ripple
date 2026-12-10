import { d as __toESM, l as require_react, o as require_jsx_runtime } from "./protocol-C2_szUIM.js";
import { c as rippleSequencer, o as withT, s as gateEvent } from "./index-XRmCktHw.js";
import { a as useFollow, i as RoomStrip, n as PresenceBar, o as useRoom, r as RemoteCursors, s as connectStageVoice, t as InviteSheet } from "./boot-CfztgK27.js";
import { C as vitals, E as paretoOf, S as visibleLinks, T as liveOf, _ as lensOfTab, a as LENSES, b as stagesOf, c as atlasInput, d as intentOf, f as isLens, g as lensOfChart, h as lanesOf, i as DEFAULT_VIEW, l as climbNode, m as laneNames, o as LENS_CHARTS, p as isSnapshot, r as sharedNeighbours, s as asZoom, u as evidenceFor, v as nextView, w as leaderboardOf, x as visibleItems, y as nowCard } from "./lens-adapter-CTxLoU_t.js";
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
/**
* Compete Pareto from the live block: Y = local graded mean, X = $/task on a LOG axis that spans every arm (a $7/task arm is
* not clipped). Ring radius = calls over the 200k-token price cliff. Unscored arms are listed, never plotted at 0. The Kaggle
* leaderboard score is on a different scale, so it is a separate rail and never a point on this axis.
*/
function LivePleChart({ live }) {
	const P = paretoOf(live), lb = leaderboardOf(live), th = live.ple.threshold;
	if (!P.points.length) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Note, { children: [
		"No scored arms yet. ",
		P.hollowArms.length,
		" arm(s) are hollow until a graded run lands."
	] });
	const xs = lg(P.xDomain[0], P.xDomain[1], M.l, W - M.r), ys = lin(0, 1, H - M.b, M.t);
	const sorted = [...P.points].sort((a, b) => a.x - b.x);
	const front = sorted.filter((p) => p.frontier);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Frame, {
			xs,
			ys,
			xl: "$ per task (log)",
			yl: "local graded mean",
			xt: P.xTicks,
			yt: [
				0,
				.25,
				.5,
				.75,
				1
			],
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
					x1: M.l,
					x2: W - M.r,
					y1: ys(th),
					y2: ys(th),
					stroke: "#9be36b",
					strokeDasharray: "4 4",
					opacity: "0.7"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("text", {
					x: W - M.r - 2,
					y: ys(th) - 4,
					textAnchor: "end",
					fill: "#9be36b",
					fontSize: "11",
					children: ["target ", th.toFixed(2)]
				}),
				front.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("polyline", {
					fill: "none",
					stroke: MUTE,
					strokeDasharray: "2 3",
					points: front.map((p) => `${xs(p.x)},${ys(p.y)}`).join(" ")
				}),
				sorted.map((p, i) => {
					const c = COLORS[i % COLORS.length], cx = xs(p.x), cy = ys(p.y);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
						"data-testid": "pareto-point",
						"data-arm": p.id,
						"data-cliff": p.cliff,
						children: [
							p.ring > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
								cx,
								cy,
								r: p.ring,
								fill: "none",
								stroke: "#ff6b5f",
								strokeWidth: "1.6",
								opacity: "0.8"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
								cx,
								cy,
								r: "5",
								fill: c,
								fillOpacity: p.form === "solid" ? 1 : .45,
								stroke: c,
								strokeWidth: "1.6"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("text", {
								x: cx,
								y: cy - p.ring - 6,
								textAnchor: "middle",
								fill: INK,
								fontSize: "11.5",
								children: [
									p.label,
									" · n=",
									p.n
								]
							})
						]
					}, p.id);
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, { items: [
			["#8f8a80", "x = dollars per task, log scale"],
			["#ff6b5f", "ring = calls over 200k tokens (the price cliff)"],
			["#9be36b", "dashed = 0.90 target"]
		] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "pcc-lb",
			"data-testid": "pareto-leaderboard",
			style: {
				margin: "8px 0 0",
				padding: "8px 10px",
				border: `1px solid ${LINE}`,
				borderRadius: 8,
				fontSize: 12.5,
				color: MUTE
			},
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", {
					style: { color: INK },
					children: "Kaggle leaderboard (own scale, not the axis above)"
				}),
				" ",
				"leader ",
				lb.leader ?? "unknown",
				" · ours ",
				lb.oursHollow ? "○ none submitted yet" : lb.ours,
				lb.gapPct != null ? ` · gap ${lb.gapPct}%` : ""
			]
		}),
		P.hollowArms.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Note, { children: [
			"Not plotted, no graded mean or no cost yet: ",
			P.hollowArms.map((h) => `${h.label} (n=${h.n})`).join(", "),
			"."
		] })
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
		el: (s) => {
			const lv = liveOf(s);
			return lv ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LivePleChart, { live: lv }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PleChart, { t: s.telemetry });
		}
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
	const onAtlas = (0, import_react.useCallback)((a) => {
		atlas.current = a;
	}, []);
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
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: `pcc-stage${item ? " has-sel" : ""}`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AtlasPane, {
								input,
								all: shown,
								links,
								layer: view.layer,
								selected: sel,
								onSelect: setSel,
								onReady: onAtlas
							})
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
export { PhysicsControlCenter };

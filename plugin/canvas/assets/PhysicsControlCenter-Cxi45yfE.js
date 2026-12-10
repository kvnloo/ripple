import { f as __toESM, l as require_react, o as require_jsx_runtime } from "./protocol-CKXZisPQ.js";
import { c as rippleSequencer, o as withT, s as gateEvent } from "./index-yvBDQD9K.js";
import { a as useFollow, i as RoomStrip, n as PresenceBar, o as useRoom, r as RemoteCursors, s as connectStageVoice, t as InviteSheet } from "./boot-hfDi6LkQ.js";
import { C as vitals, D as paretoOf, E as liveOf, O as runwayOf, S as visibleLinks, T as leaderboardOf, _ as lensOfTab, a as LENSES, b as stagesOf, c as atlasInput, d as intentOf, f as isLens, g as lensOfChart, h as lanesOf, i as DEFAULT_VIEW, k as val, l as climbNode, m as laneNames, o as LENS_CHARTS, p as isSnapshot, r as sharedNeighbours, s as asZoom, u as evidenceFor, v as nextView, w as budgets, x as visibleItems, y as nowCard } from "./lens-adapter-GzWSBefU.js";
import { At as Vector2, D as Line, G as MeshStandardMaterial, H as Mesh, Nt as WebGLRenderer, O as LineBasicMaterial, Tt as TorusGeometry, U as MeshBasicMaterial, c as CatmullRomCurve3, et as PerspectiveCamera, ft as RingGeometry, g as Float32BufferAttribute, ht as ShaderMaterial, it as Points, j as LineSegments, jt as Vector3, k as LineDashedMaterial, kt as TubeGeometry, mt as Scene, n as AmbientLight, nt as PlaneGeometry, o as BufferAttribute, p as DirectionalLight, s as BufferGeometry, u as Color, ut as Raycaster, v as Group, yt as SphereGeometry } from "./three.module-DGZggTmd.js";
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
	const [hov, setHov] = (0, import_react.useState)(null), [selA, setSelA] = (0, import_react.useState)(null);
	const act = hov ?? selA;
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
					const c = COLORS[i % COLORS.length], cx = xs(p.x), cy = ys(p.y), on = act === p.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", {
						"data-testid": "pareto-point",
						"data-arm": p.id,
						"data-cliff": p.cliff,
						"data-active": on,
						tabIndex: 0,
						role: "button",
						"aria-label": `${p.label}, mean ${p.y.toFixed(3)}, $${p.x.toFixed(2)} per task`,
						style: {
							cursor: "pointer",
							outline: "none"
						},
						onMouseEnter: () => setHov(p.id),
						onMouseLeave: () => setHov(null),
						onFocus: () => setHov(p.id),
						onBlur: () => setHov(null),
						onClick: () => setSelA(selA === p.id ? null : p.id),
						onKeyDown: (e) => {
							if (e.key === "Enter" || e.key === " ") {
								e.preventDefault();
								setSelA(selA === p.id ? null : p.id);
							}
						},
						children: [
							on && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
								cx,
								cy,
								r: p.ring + 9,
								fill: "none",
								stroke: INK,
								strokeWidth: "1.4"
							}),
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
								textAnchor: cx > W - M.r - 150 ? "end" : cx < M.l + 150 ? "start" : "middle",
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
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LbTable, {
			live,
			act,
			sel: selA,
			setHov,
			setSel: setSelA
		}),
		P.hollowArms.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Note, { children: [
			"Hollow rows (○) are not plotted: no graded mean or no cost yet (",
			P.hollowArms.map((h) => `${h.label} n=${h.n}`).join(", "),
			"). They are never drawn at $0."
		] })
	] });
}
/** Sortable profile table bound to the chart: hover or focus a row and its dot lights up (and the reverse); click pins it. Unmeasured cells read "—". */
function LbTable({ live, act, sel, setHov, setSel }) {
	const [key, setKey] = (0, import_react.useState)("mean"), [dir, setDir] = (0, import_react.useState)(-1);
	const th = live.ple.threshold;
	const rows = (0, import_react.useMemo)(() => {
		const k = (a) => key === "label" ? a.label : key === "n" ? a.n : key === "mean" ? val(a.mean) ?? -1 : key === "cost" ? val(a.usd_per_task) ?? 1e400 : val(a.cliff_calls) ?? -1;
		return [...live.ple.arms].sort((a, b) => {
			const x = k(a), y = k(b);
			return (x < y ? -1 : x > y ? 1 : 0) * dir;
		});
	}, [
		live,
		key,
		dir
	]);
	const head = (k, label) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
		scope: "col",
		"aria-sort": key === k ? dir === 1 ? "ascending" : "descending" : "none",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			"data-testid": `lb-sort-${k}`,
			onClick: () => {
				if (key === k) setDir((d) => d === 1 ? -1 : 1);
				else {
					setKey(k);
					setDir(k === "label" || k === "cost" ? 1 : -1);
				}
			},
			children: [label, key === k ? dir === 1 ? " ▲" : " ▼" : ""]
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "pcc-lbt",
		"data-testid": "lb-table",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
			head("label", "Profile"),
			head("mean", "Mean"),
			head("n", "n"),
			head("cost", "$/task"),
			head("cliff", ">200k calls")
		] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: rows.map((a) => {
			const m = val(a.mean), c = val(a.usd_per_task), cl = val(a.cliff_calls), plotted = m != null && c != null && c > 0;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
				"data-testid": "lb-row",
				"data-arm": a.id,
				className: `${act === a.id ? "on" : ""}${sel === a.id ? " pinned" : ""}${plotted ? "" : " is-hollow"}`,
				tabIndex: 0,
				"aria-selected": sel === a.id,
				onMouseEnter: () => setHov(a.id),
				onMouseLeave: () => setHov(null),
				onFocus: () => setHov(a.id),
				onBlur: () => setHov(null),
				onClick: () => setSel(sel === a.id ? null : a.id),
				onKeyDown: (e) => {
					if (e.key === "Enter" || e.key === " ") {
						e.preventDefault();
						setSel(sel === a.id ? null : a.id);
					}
				},
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("th", {
						scope: "row",
						children: [plotted ? "" : "○ ", a.label]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						className: m != null && m >= th ? "is-at" : "",
						children: m == null ? "—" : m.toFixed(4)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: a.n }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: c == null ? "—" : `$${c.toFixed(2)}` }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						className: cl != null && cl > 0 ? "is-bad" : "",
						children: cl == null ? "—" : cl
					})
				]
			}, a.id);
		}) })] })
	});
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
/** $90k credit runway, kept apart from the $5k Stage-1 cap. Hollow leaves read "—". */
function RunwayStrip({ live }) {
	const r = runwayOf(live), rw = live.cost.runway, b = budgets(live), d = (n) => n == null ? "—" : `$${n.toLocaleString("en", { maximumFractionDigits: 0 })}`;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "pcc-runway",
		"data-testid": "runway-strip",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Credit left" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: d(val(rw.credit_remaining)) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", { children: [
					"of ",
					d(b.creditBudget),
					" grant"
				] })
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Burn pace" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: r.pacePct == null ? "—" : `${r.pacePct}%` }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: r.underUse ? "under linear pace" : r.pacePct == null ? "pace unknown" : "on or above pace" })
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Freeze" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: r.daysToFreeze == null ? "—" : `${r.daysToFreeze.toFixed(1)} d` }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "Dec 20 credit freeze" })
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Stage-1 cap" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: d(b.stage1Cap) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "separate budget, never summed" })
			] })
		]
	});
}
var usd0 = (n) => `$${n.toLocaleString("en", { maximumFractionDigits: 0 })}`;
/** Spent-vs-cap bar. The summary sits on its own left-aligned line so it can never clip off the right edge (360-390px). */
function SpentBar({ spent, remaining, cap }) {
	const w = W - M.l - M.r, sw = Math.max(2, Math.min(1, spent / cap) * w);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		viewBox: `0 0 ${W} 50`,
		className: "pcc-svg",
		role: "img",
		"data-testid": "burn-spent",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: M.l,
				y: "6",
				width: w,
				height: "10",
				fill: LINE
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				x: M.l,
				y: "6",
				width: sw,
				height: "10",
				fill: TONE.bad
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("text", {
				x: M.l,
				y: "38",
				fill: INK,
				fontSize: "13",
				children: [
					"spent $",
					spent.toFixed(2),
					" · remaining ",
					usd0(remaining),
					" of ",
					usd0(cap)
				]
			})
		]
	});
}
function BurnChart({ t, live }) {
	const b = t.burn, actual = (b.actual_by_track ?? []).filter((a) => a.usd > 0);
	const bars = b.allocations.filter((a) => a.usd > 0), cap = b.budget_usd, w = W - M.l - M.r;
	let acc = 0;
	const runway = live ? "The $90k credit runway above is a separate budget from the $5k Stage-1 cap." : "The credit balance and freeze date are not in this snapshot, so no runway is drawn.";
	if (actual.length > 0) {
		const total = actual.reduce((n, a) => n + a.usd, 0) || 1, X = (v) => M.l + v / total * w;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
				viewBox: `0 0 ${W} 74`,
				className: "pcc-svg",
				role: "img",
				"data-testid": "burn-actual",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("text", {
					x: M.l,
					y: "18",
					fill: MUTE,
					fontSize: "13",
					children: [
						"Actual spend by track · ",
						usd0(total),
						" total"
					]
				}), actual.map((a, i) => {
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
						a.label,
						" ",
						usd0(a.usd),
						" (",
						a.share_pct,
						"%)",
						a.source ? ` · ${a.source}` : ""
					] })] }, a.track);
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, { items: actual.map((a, i) => [COLORS[i % COLORS.length], `${a.label} ${usd0(a.usd)} (${Math.round(a.share_pct)}%)`]) }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SpentBar, {
				spent: b.spent_usd,
				remaining: b.remaining_usd,
				cap
			}),
			live && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RunwayStrip, { live }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveBurn, { rows: t.live_roi }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Note, { children: [
				"Bars are measured spend by track (Vertex proxy probes plus GCP audit logs). ",
				b.allocations_superseded ? "The Dec 8 $5k Stage-1 plan was superseded once PLE Vertex sweeps began. " : "",
				runway
			] })
		] });
	}
	const X = (v) => M.l + v / cap * w;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
			viewBox: `0 0 ${W} 90`,
			className: "pcc-svg",
			role: "img",
			"data-testid": "burn-planned",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("text", {
					x: M.l,
					y: "18",
					fill: MUTE,
					fontSize: "13",
					children: ["Planned Stage-1 cap (not actual spend) · $", cap.toLocaleString()]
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
						" planned $",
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
					x: Math.min(X(b.llm_hard_cap_usd) + 4, 410),
					y: "80",
					fill: INK,
					fontSize: "12.5",
					children: ["LLM hard cap $", b.llm_hard_cap_usd]
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, { items: bars.map((a, i) => [COLORS[i % COLORS.length], `${a.problem} planned $${a.usd.toFixed(0)}`]) }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SpentBar, {
			spent: b.spent_usd,
			remaining: b.remaining_usd,
			cap
		}),
		live && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RunwayStrip, { live }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiveBurn, { rows: t.live_roi }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Note, { children: ["Allocation bars are the committed Stage-1 plan, not actual spend. ", runway] })
	] });
}
// src/desk/physics/singularity-theme.ts
var THEMES = {
	a: {
		id: "a",
		name: "Warm Observatory Brass",
		surfLo: 2375740,
		surfMid: 7321773,
		surfHi: 0xd7b986,
		iso: 0xe6cd96,
		isoAlpha: .78,
		surfAlpha: .36,
		cube: 4867642,
		cubeAlpha: 1,
		grid: 3420458,
		crown: 0xd7b986,
		crownGlow: 0xf0d9a4,
		glow: 1,
		haze: .55,
		rings: .4,
		streams: 28,
		quality: 7252223,
		cheap: 7321773,
		ref: 0x9be36b,
		comp: 0xd8786b,
		stageBg: "radial-gradient(90% 80% at 62% 30%, rgba(215,185,134,.13), rgba(12,12,10,0) 60%), #0c0c0a"
	},
	b: {
		id: "b",
		name: "Crisp Architectural Glass",
		surfLo: 1779766,
		surfMid: 9417942,
		surfHi: 0xc9dcec,
		iso: 0xd6e4f1,
		isoAlpha: .95,
		surfAlpha: .46,
		cube: 0xa9bccd,
		cubeAlpha: .55,
		grid: 3885658,
		crown: 0xdbe7f2,
		crownGlow: 0xcfe3f6,
		glow: .38,
		haze: .12,
		rings: .18,
		streams: 16,
		quality: 8368383,
		cheap: 8378054,
		ref: 0xb7e07a,
		comp: 0xe08a7e,
		stageBg: "linear-gradient(180deg, #121a22 0%, #0b1016 100%)"
	},
	c: {
		id: "c",
		name: "Deep Volumetric Gravitational Field",
		surfLo: 1379640,
		surfMid: 5980113,
		surfHi: 0xf3b6ff,
		iso: 0xc7a8ff,
		isoAlpha: .7,
		surfAlpha: .3,
		cube: 3813226,
		cubeAlpha: .6,
		grid: 2563410,
		crown: 0xd9b67c,
		crownGlow: 0xe6a35c,
		glow: .8,
		haze: .5,
		rings: .9,
		streams: 40,
		quality: 9086207,
		cheap: 6480080,
		ref: 0xb5f08a,
		comp: 0xff8a7a,
		stageBg: "radial-gradient(70% 70% at 55% 42%, rgba(120,70,255,.28), rgba(10,6,28,0) 70%), #07051a"
	}
};
function themeFromSearch(search) {
	const raw = new URLSearchParams(search).get("theme")?.toLowerCase();
	return THEMES[raw === "b" || raw === "c" ? raw : "a"];
}
var makeDepthUniforms = () => ({
	uNear: { value: 2 },
	uFar: { value: 6 },
	uTime: { value: 0 }
});
var DEPTH_VERT = `
attribute vec3 aCol;
varying vec3 vC; varying float vD;
void main(){ vC = aCol; vec4 mv = modelViewMatrix * vec4(position,1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }`;
var DEPTH_FRAG = `
uniform float uNear; uniform float uFar; uniform float uAlpha;
varying vec3 vC; varying float vD;
void main(){ float t = clamp((vD-uNear)/(uFar-uNear),0.0,1.0); gl_FragColor = vec4(vC, uAlpha*mix(1.0,0.34,t)); }`;
function depthMaterial(u, alpha, additive = false) {
	return new ShaderMaterial({
		uniforms: {
			uNear: u.uNear,
			uFar: u.uFar,
			uAlpha: { value: alpha }
		},
		vertexShader: DEPTH_VERT,
		fragmentShader: DEPTH_FRAG,
		transparent: true,
		depthWrite: false,
		side: 2,
		blending: additive ? 2 : 1
	});
}
/** Line segments with a per-vertex colour and the depth cue. */
function depthLines(points, color, u, alpha) {
	const g = new BufferGeometry();
	g.setAttribute("position", new Float32BufferAttribute(points, 3));
	const cols = [];
	for (let i = 0; i < points.length / 3; i++) cols.push(color.r, color.g, color.b);
	g.setAttribute("aCol", new Float32BufferAttribute(cols, 3));
	return new LineSegments(g, depthMaterial(u, alpha));
}
/** Marching squares: contour polylines of f on an n×n grid at one level, as flat segment coordinates [x,y,z,…]. */
function isoSegments(f, n, level, place, y) {
	const out = [];
	const val = [];
	for (let i = 0; i <= n; i++) {
		val[i] = [];
		for (let j = 0; j <= n; j++) val[i][j] = f(i / n, j / n);
	}
	const cross = (a, b) => (level - a) / (b - a);
	for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
		const v00 = val[i][j], v10 = val[i + 1][j], v11 = val[i + 1][j + 1], v01 = val[i][j + 1];
		const pts = [];
		const edge = (a, b, p) => {
			if (a < level !== b < level) pts.push(p());
		};
		edge(v00, v10, () => [(i + cross(v00, v10)) / n, j / n]);
		edge(v10, v11, () => [(i + 1) / n, (j + cross(v10, v11)) / n]);
		edge(v01, v11, () => [(i + cross(v01, v11)) / n, (j + 1) / n]);
		edge(v00, v01, () => [i / n, (j + cross(v00, v01)) / n]);
		if (pts.length === 2 || pts.length === 4) for (let k = 0; k + 1 < pts.length; k += 2) {
			const [ax, az] = place(pts[k][0], pts[k][1]);
			const [bx, bz] = place(pts[k + 1][0], pts[k + 1][1]);
			out.push(ax, y, az, bx, y, bz);
		}
	}
	return out;
}
var GLOW_VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
var GLOW_FRAG = `
uniform vec3 uColor; uniform vec3 uColor2; uniform float uStrength; uniform float uTime; uniform float uRays;
varying vec2 vUv;
void main(){
  vec2 p = vUv - 0.5; float d = length(p) * 2.0;
  float core = exp(-d*d*9.0);
  float halo = exp(-d*d*2.6) * 0.55;
  float ang = atan(p.y, p.x);
  float rays = pow(abs(cos(ang*2.0 + uTime*0.25)), 26.0) * exp(-d*3.2) * uRays;
  float ring = exp(-pow((d-0.62)*9.0, 2.0)) * 0.35 * (0.75+0.25*sin(uTime*1.6));
  vec3 c = uColor*core + uColor2*(halo+ring) + uColor*rays;
  float a = (core + halo + ring + rays) * uStrength * (1.0 - smoothstep(0.82, 1.0, d));
  gl_FragColor = vec4(min(c * uStrength, vec3(0.62)), min(a, 0.8));
}`;
/** Camera-facing additive glow: soft core, wide halo, a breathing ring and faint cross rays. */
function makeGlow(color, color2, size, strength, rays) {
	const mat = new ShaderMaterial({
		uniforms: {
			uColor: { value: new Color(color) },
			uColor2: { value: new Color(color2) },
			uStrength: { value: strength },
			uTime: { value: 0 },
			uRays: { value: rays }
		},
		vertexShader: GLOW_VERT,
		fragmentShader: GLOW_FRAG,
		transparent: true,
		depthWrite: false,
		depthTest: false,
		blending: 2
	});
	const m = new Mesh(new PlaneGeometry(size, size), mat);
	m.renderOrder = 10;
	return m;
}
/** Fresnel shell: the volumetric rim around the crown (additive, back faces). */
function makeFresnelShell(color, radius, strength) {
	const mat = new ShaderMaterial({
		uniforms: {
			uColor: { value: new Color(color) },
			uStrength: { value: strength }
		},
		vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
		fragmentShader: `uniform vec3 uColor; uniform float uStrength; varying vec3 vN; varying vec3 vV;
      void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4); gl_FragColor = vec4(uColor*f*uStrength, f*uStrength); }`,
		transparent: true,
		depthWrite: false,
		blending: 2,
		side: 0
	});
	return new Mesh(new SphereGeometry(radius, 32, 24), mat);
}
var POINTS_VERT = `
attribute vec3 aCol; attribute float aPhase; uniform float uSize; uniform float uScale;
varying vec3 vC; varying float vA;
void main(){ vC = aCol; vA = smoothstep(0.0,0.12,aPhase) * (1.0 - smoothstep(0.86,1.0,aPhase));
  vec4 mv = modelViewMatrix*vec4(position,1.0); gl_PointSize = uSize * uScale / max(0.2,-mv.z) * (0.6 + 0.8*aPhase); gl_Position = projectionMatrix*mv; }`;
var POINTS_FRAG = `
varying vec3 vC; varying float vA;
void main(){ vec2 p = gl_PointCoord-0.5; float d = length(p)*2.0; float a = 1.0 - smoothstep(0.0,1.0,d); a *= a; gl_FragColor = vec4(vC*(0.6+0.8*a), a*vA); }`;
// src/desk/physics/SingularityLens.tsx
var costToX = (usd) => {
	return -1 + (Math.log10(22) - Math.log10(Math.max(.1, Math.min(22, usd)))) / (Math.log10(22) - Math.log10(.1)) * 2;
};
var scoreToY = (s) => -1 + Math.max(0, Math.min(1, s)) * 2;
var offloadToZ = (o) => -1 + Math.max(0, Math.min(1, o)) * 2;
/** No baked-in field. Every node below comes from the live snapshot (`live.ple.arms`); hollow arms are never plotted. */
var lerp = (a, b, t) => a + (b - a) * t;
var slug = (s) => s.replace(/^profile:/, "").replace(/^vm:/, "vm·");
function deriveArenaMetrics(live) {
	const arms = live?.ple.arms ?? [];
	const th = live?.ple.threshold ?? .9;
	const tasks = live?.ple.tasks ?? [];
	const measured = arms.filter((a) => val(a.mean) != null && val(a.usd_per_task) != null);
	const maxN = Math.max(1, tasks.length, ...arms.map((a) => a.n));
	const mk = (a, group, color) => {
		const m = val(a.mean), u = val(a.usd_per_task);
		return {
			id: a.id,
			name: slug(a.label || a.id),
			short: `${slug(a.label || a.id)} ${m.toFixed(2)}`,
			score: m,
			usd: u,
			offload: Math.min(1, a.n / maxN),
			detail: `Measured ${m.toFixed(3)} @ $${u.toFixed(2)}/task · n=${a.n}/${maxN}${(val(a.cliff_calls) ?? 0) > 0 ? ` · ${val(a.cliff_calls)} cliff calls` : ""}`,
			group,
			color
		};
	};
	const frontier = measured.filter((a) => !measured.some((b) => b !== a && val(b.usd_per_task) <= val(a.usd_per_task) && val(b.mean) >= val(a.mean) && (val(b.usd_per_task) < val(a.usd_per_task) || val(b.mean) > val(a.mean)))).sort((a, b) => val(b.usd_per_task) - val(a.usd_per_task));
	const fIds = new Set(frontier.map((a) => a.id));
	const best = measured.reduce((p, a) => p == null || val(a.mean) > val(p.mean) ? a : p, null);
	const cheapest = measured.reduce((p, a) => p == null || val(a.usd_per_task) < val(p.usd_per_task) ? a : p, null);
	const qualityPath = frontier.map((a, i) => ({
		...mk(a, "quality", "#6ea8ff"),
		isTip: i === frontier.length - 1
	}));
	const cheapPath = [];
	const refPath = [];
	const others = measured.filter((a) => !fIds.has(a.id)).map((a) => mk(a, "comp", "#8d887c"));
	const hollowArms = arms.filter((a) => !measured.includes(a));
	const crown = {
		id: "crown",
		name: "★ TARGET",
		short: `★ TARGET ≥${th.toFixed(2)}`,
		score: Math.max(th, .9),
		usd: cheapest ? val(cheapest.usd_per_task) : 1,
		offload: 1,
		detail: `Goal, not a measurement: graded mean ≥ ${th.toFixed(2)} at or below the cheapest measured arm's $/task, across all ${maxN} tasks.`,
		group: "crown",
		color: "#d7b986",
		isTip: true
	};
	const atTarget = tasks.filter((t) => (val(t.current) ?? -1) >= th).length;
	const scored = tasks.map((t) => val(t.current)).filter((x) => x != null);
	const hardest = scored.length ? Math.min(...scored) : null;
	const burnHr = val(live?.cost.burn_hr);
	const pacePct = val(live?.cost.runway.pace_pct);
	const kaggle = live?.cost.kaggle ?? [];
	const solvers = val(live?.ple.solvers) ?? tasks.filter((t) => t.solver).length;
	const bestMean = best ? val(best.mean) : null;
	const bestUsd = best ? val(best.usd_per_task) : null;
	const cheapUsd = cheapest ? val(cheapest.usd_per_task) : null;
	return {
		qualityPath,
		cheapPath,
		refPath,
		others,
		crown,
		th,
		hollowArms,
		armsTotal: arms.length,
		measuredTotal: measured.length,
		taskTotal: tasks.length,
		atTarget,
		hardest,
		solvers,
		burnHr,
		pacePct,
		kaggle,
		bestMean,
		bestUsd,
		bestLabel: best ? slug(best.label || best.id) : null,
		cheapUsd,
		cheapLabel: cheapest ? slug(cheapest.label || cheapest.id) : null,
		fullArms: arms.filter((a) => a.n >= maxN && maxN > 1).length,
		frontierN: frontier.length
	};
}
var MAX_PRI = 99;
var GATE_RING = 2 * Math.PI * 15;
function Ring({ pct, color }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		className: "pcc-gate-ring",
		viewBox: "0 0 36 36",
		"aria-hidden": "true",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
			cx: "18",
			cy: "18",
			r: "15",
			fill: "none",
			stroke: "var(--line2)",
			strokeWidth: "3"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
			cx: "18",
			cy: "18",
			r: "15",
			fill: "none",
			stroke: color,
			strokeWidth: "3",
			strokeLinecap: "round",
			strokeDasharray: GATE_RING,
			strokeDashoffset: GATE_RING * (1 - Math.max(0, Math.min(1, pct))),
			transform: "rotate(-90 18 18)"
		})]
	});
}
function SingularityLens({ snap, onOpenLens }) {
	const live = (0, import_react.useMemo)(() => liveOf(snap), [snap]);
	const theme = (0, import_react.useMemo)(() => themeFromSearch(typeof window === "undefined" ? "" : window.location.search), []);
	const [cam, setCam] = (0, import_react.useState)("iso");
	const [spinning, setSpinning] = (0, import_react.useState)(true);
	const [hovered, setHovered] = (0, import_react.useState)(null);
	const [picked, setPicked] = (0, import_react.useState)(null);
	const [rendererKind, setRendererKind] = (0, import_react.useState)("webgl");
	const simT = 0;
	const data = (0, import_react.useMemo)(() => deriveArenaMetrics(live), [live]);
	const mountRef = (0, import_react.useRef)(null);
	const labelLayerRef = (0, import_react.useRef)(null);
	const stateRef = (0, import_react.useRef)({
		data,
		simT,
		cam,
		spinning
	});
	stateRef.current = {
		data,
		simT,
		cam,
		spinning
	};
	const targetRef = (0, import_react.useRef)({
		yaw: .68,
		pitch: .5,
		zoom: 1,
		fit: "sphere"
	});
	const nodeIds = (0, import_react.useRef)(/* @__PURE__ */ new Map());
	(0, import_react.useEffect)(() => {
		if (cam === "iso") {
			targetRef.current = {
				yaw: .68,
				pitch: .5,
				zoom: 1,
				fit: "sphere"
			};
			setSpinning(true);
		}
		if (cam === "xy") {
			targetRef.current = {
				yaw: 0,
				pitch: 0,
				zoom: 1,
				fit: "tight"
			};
			setSpinning(false);
		}
		if (cam === "yz") {
			targetRef.current = {
				yaw: -Math.PI / 2,
				pitch: 0,
				zoom: 1,
				fit: "tight"
			};
			setSpinning(false);
		}
		if (cam === "xz") {
			targetRef.current = {
				yaw: 0,
				pitch: 1.4,
				zoom: 1,
				fit: "tight"
			};
			setSpinning(false);
		}
	}, [cam]);
	(0, import_react.useEffect)(() => {
		const mount = mountRef.current;
		if (!mount) return;
		const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
		let renderer = null;
		try {
			renderer = new WebGLRenderer({
				antialias: true,
				alpha: true,
				powerPreference: "high-performance"
			});
			renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
			setRendererKind("webgl");
		} catch {
			setRendererKind("canvas2d");
			return;
		}
		const T = theme;
		const du = makeDepthUniforms();
		const scene = new Scene();
		const VFOV = 42;
		const camera = new PerspectiveCamera(VFOV, Math.max(1, mount.clientWidth) / Math.max(1, mount.clientHeight), .1, 100);
		mount.innerHTML = "";
		renderer.domElement.className = "pcc-sing-gl";
		mount.appendChild(renderer.domElement);
		scene.add(new AmbientLight(0xeee8df, .8));
		const keyLight = new DirectionalLight(0xffefc8, 1.1);
		keyLight.position.set(4, 6, 5);
		scene.add(keyLight);
		const rimLight = new DirectionalLight(T.cheap, .6);
		rimLight.position.set(-5, -2, -4);
		scene.add(rimLight);
		const C = 1.02;
		const edgeIdx = [
			[0, 1],
			[1, 3],
			[3, 2],
			[2, 0],
			[4, 5],
			[5, 7],
			[7, 6],
			[6, 4],
			[0, 4],
			[1, 5],
			[2, 6],
			[3, 7]
		];
		const corners = [];
		for (let i = 0; i < 8; i++) corners.push(new Vector3(i & 1 ? C : -1.02, i & 2 ? C : -1.02, i & 4 ? C : -1.02));
		const cubePts = [];
		for (const [a, b] of edgeIdx) cubePts.push(corners[a].x, corners[a].y, corners[a].z, corners[b].x, corners[b].y, corners[b].z);
		scene.add(depthLines(cubePts, new Color(T.cube), du, T.cubeAlpha));
		const gridPts = [];
		for (let k = -4; k <= 4; k++) {
			const g = k / 4 * 1;
			gridPts.push(-1, -1.02, g, 1, -1.02, g, g, -1.02, -1, g, -1.02, 1);
		}
		scene.add(depthLines(gridPts, new Color(T.grid), du, .9));
		const wallPts = [];
		for (let k = -4; k <= 4; k++) {
			const g = k / 4;
			wallPts.push(-1, g, -1.02, 1, g, -1.02, g, -1, -1.02, g, 1, -1.02);
			wallPts.push(-1.02, g, -1, -1.02, g, 1, -1.02, -1, g, -1.02, 1, g);
		}
		scene.add(depthLines(wallPts, new Color(T.grid), du, .55));
		const dynGroup = new Group();
		scene.add(dynGroup);
		let hitMeshes = [];
		let streams = [];
		let glows = [];
		let crownGlow = null;
		let crownShell = null;
		let crownRing = null;
		let rings = [];
		let crownWorld = new Vector3();
		const surf = (u, v, t) => {
			const lift = lerp(.62, .95, t);
			return Math.min(.97, (.37 + .42 * Math.pow(u, .65) + .25 * Math.pow(v, .75)) * (lift / .95));
		};
		const place = (u, v) => [-.98 + u * 1.96, -.98 + v * 1.96];
		const disposeGroup = (g) => {
			g.traverse((o) => {
				const m = o;
				m.geometry?.dispose?.();
				const mat = m.material;
				if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
				else mat?.dispose?.();
			});
			g.clear();
		};
		const rebuildDynamic = () => {
			disposeGroup(dynGroup);
			hitMeshes = [];
			streams = [];
			glows = [];
			rings = [];
			nodeIds.current.clear();
			const { data: d, simT: t } = stateRef.current;
			const segs = 24;
			const sv = [];
			const sc = [];
			const si = [];
			const cLow = new Color(T.surfLo), cMid = new Color(T.surfMid), cHi = new Color(T.surfHi);
			const tmp = new Color();
			for (let i = 0; i <= segs; i++) for (let j = 0; j <= segs; j++) {
				const u = i / segs, v = j / segs;
				const s = surf(u, v, t);
				const [x, z] = place(u, v);
				sv.push(x, scoreToY(s), z);
				const h = Math.max(0, Math.min(1, (s - .37) / .6));
				tmp.copy(h < .55 ? cLow.clone().lerp(cMid, h / .55) : cMid.clone().lerp(cHi, (h - .55) / .45));
				sc.push(tmp.r, tmp.g, tmp.b);
			}
			for (let i = 0; i < segs; i++) for (let j = 0; j < segs; j++) {
				const a = i * 25 + j, b = a + 1, c = a + 25, e = c + 1;
				si.push(a, b, e, a, e, c);
			}
			const sg = new BufferGeometry();
			sg.setAttribute("position", new Float32BufferAttribute(sv, 3));
			sg.setAttribute("aCol", new Float32BufferAttribute(sc, 3));
			sg.setIndex(si);
			dynGroup.add(new Mesh(sg, depthMaterial(du, T.surfAlpha + .06 * t)));
			const isoCol = new Color(T.iso);
			for (let lv = .45; lv <= .951; lv += .05) {
				const pts = isoSegments((u, v) => surf(u, v, t), 56, lv, place, scoreToY(lv));
				if (pts.length) {
					const major = Math.abs(lv * 10 - Math.round(lv * 10)) < .01;
					dynGroup.add(depthLines(pts, isoCol, du, T.isoAlpha * (major ? 1 : .5)));
				}
			}
			const crownPos = new Vector3(costToX(d.crown.usd), scoreToY(d.crown.score), offloadToZ(d.crown.offload));
			crownWorld = crownPos.clone();
			for (let r = 0; r < 5; r++) {
				const ring = new Mesh(new RingGeometry(.1 + r * .16, .1 + r * .16 + .006, 64), new MeshBasicMaterial({
					color: T.crown,
					transparent: true,
					opacity: T.rings * (.5 - r * .07),
					side: 2,
					depthWrite: false
				}));
				ring.rotation.x = -Math.PI / 2;
				ring.position.set(crownPos.x, -1.016, crownPos.z);
				dynGroup.add(ring);
				rings.push(ring);
			}
			const pillar = new Line(new BufferGeometry().setFromPoints([crownPos, new Vector3(crownPos.x, -1.01, crownPos.z)]), new LineDashedMaterial({
				color: T.crown,
				dashSize: .06,
				gapSize: .05,
				transparent: true,
				opacity: .55
			}));
			pillar.computeLineDistances();
			dynGroup.add(pillar);
			const crownMesh = new Mesh(new SphereGeometry(.07, 28, 28), new MeshStandardMaterial({
				color: T.crown,
				emissive: T.crown,
				emissiveIntensity: .3,
				roughness: .35,
				metalness: 0
			}));
			crownMesh.position.copy(crownPos);
			dynGroup.add(crownMesh);
			const hitPad = (pos, node, r) => {
				const h = new Mesh(new SphereGeometry(r, 8, 8), new MeshBasicMaterial({ visible: false }));
				h.position.copy(pos);
				dynGroup.add(h);
				hitMeshes.push({
					mesh: h,
					node,
					pos
				});
				nodeIds.current.set(node.id, node);
			};
			hitPad(crownPos, d.crown, .16);
			crownShell = makeFresnelShell(T.crownGlow, .2, 1.1 * T.haze);
			crownShell.position.copy(crownPos);
			dynGroup.add(crownShell);
			const shell2 = makeFresnelShell(T.crownGlow, .34, .5 * T.haze);
			shell2.position.copy(crownPos);
			dynGroup.add(shell2);
			crownGlow = makeGlow(T.crown, T.crownGlow, 1.05, T.glow, T.id === "b" ? .25 : .7);
			crownGlow.position.copy(crownPos);
			dynGroup.add(crownGlow);
			crownRing = new Mesh(new TorusGeometry(.16, .004, 8, 64), new MeshBasicMaterial({
				color: T.crown,
				transparent: true,
				opacity: .85
			}));
			crownRing.position.copy(crownPos);
			crownRing.rotation.x = Math.PI * .42;
			dynGroup.add(crownRing);
			const compGeo = new SphereGeometry(.04, 16, 16);
			const compMat = new MeshStandardMaterial({
				color: T.comp,
				emissive: 4856340,
				emissiveIntensity: .35,
				roughness: .4
			});
			for (const c of d.others) {
				const node = c;
				const pos = new Vector3(costToX(c.usd), scoreToY(c.score), offloadToZ(c.offload));
				const m = new Mesh(compGeo, compMat);
				m.position.copy(pos);
				dynGroup.add(m);
				hitPad(pos, node, .1);
			}
			[
				{
					pts: d.qualityPath,
					hex: T.quality
				},
				{
					pts: d.cheapPath,
					hex: T.cheap
				},
				{
					pts: d.refPath,
					hex: T.ref
				}
			].forEach((tr, ti) => {
				const vecs = tr.pts.map((p) => new Vector3(costToX(p.usd), scoreToY(p.score), offloadToZ(p.offload)));
				if (vecs.length >= 2) {
					const curve = new CatmullRomCurve3(vecs);
					dynGroup.add(new Mesh(new TubeGeometry(curve, 40, .012, 8, false), new MeshStandardMaterial({
						color: tr.hex,
						emissive: tr.hex,
						emissiveIntensity: .4,
						roughness: .3
					})));
				}
				tr.pts.forEach((p, idx) => {
					const pos = vecs[idx];
					const isTip = idx === tr.pts.length - 1;
					const m = new Mesh(new SphereGeometry(isTip ? .056 : .036, 18, 18), new MeshStandardMaterial({
						color: tr.hex,
						emissive: tr.hex,
						emissiveIntensity: isTip ? .6 : .25,
						roughness: .25
					}));
					m.position.copy(pos);
					dynGroup.add(m);
					hitPad(pos, p, isTip ? .12 : .09);
					if (isTip) {
						const gl = makeGlow(tr.hex, tr.hex, .4, .55 * Math.min(1.3, T.glow + .3), 0);
						gl.position.copy(pos);
						dynGroup.add(gl);
						glows.push(gl);
						dynGroup.add(new Line(new BufferGeometry().setFromPoints([pos, new Vector3(pos.x, -1.01, pos.z)]), new LineBasicMaterial({
							color: tr.hex,
							transparent: true,
							opacity: .2
						})));
						const n = T.streams;
						const posArr = new Float32Array(n * 3), colArr = new Float32Array(n * 3), phArr = new Float32Array(n);
						const col = new Color(tr.hex);
						for (let k = 0; k < n; k++) {
							colArr[k * 3] = col.r;
							colArr[k * 3 + 1] = col.g;
							colArr[k * 3 + 2] = col.b;
						}
						const pg = new BufferGeometry();
						pg.setAttribute("position", new BufferAttribute(posArr, 3));
						pg.setAttribute("aCol", new BufferAttribute(colArr, 3));
						pg.setAttribute("aPhase", new BufferAttribute(phArr, 1));
						const pm = new ShaderMaterial({
							uniforms: {
								uSize: { value: T.id === "c" ? .07 : .055 },
								uScale: { value: 300 }
							},
							vertexShader: POINTS_VERT,
							fragmentShader: POINTS_FRAG,
							transparent: true,
							depthWrite: false,
							blending: 2
						});
						const pts = new Points(pg, pm);
						pts.frustumCulled = false;
						dynGroup.add(pts);
						streams.push({
							pts,
							from: pos.clone(),
							to: crownPos.clone(),
							n,
							seed: ti * .31,
							speed: .16 + ti * .02,
							swirl: .05 + ti * .012
						});
					}
				});
			});
		};
		rebuildDynamic();
		let yaw = targetRef.current.yaw, pitch = targetRef.current.pitch, zoom = 1;
		const fitDist = (yawA, pitchA, mode) => {
			const aspect = camera.aspect;
			if (mode === "sphere") {
				let m = 0;
				for (let k = 0; k < 8; k++) m = Math.max(m, fitDist(k * Math.PI / 4, pitchA, "tight"));
				return m;
			}
			const probe = new PerspectiveCamera(VFOV, aspect, .1, 100);
			const pts = [...corners, crownWorld];
			const fits = (dist) => {
				probe.position.set(Math.sin(yawA) * Math.cos(pitchA) * dist, Math.sin(pitchA) * dist, Math.cos(yawA) * Math.cos(pitchA) * dist);
				probe.lookAt(0, 0, 0);
				probe.updateMatrixWorld(true);
				probe.updateProjectionMatrix();
				const q = new Vector3();
				return pts.every((p) => {
					q.copy(p).project(probe);
					return Math.abs(q.x) < .93 && Math.abs(q.y) < .9;
				});
			};
			let lo = 2.2, hi = 12;
			for (let k = 0; k < 18; k++) {
				const mid = (lo + hi) / 2;
				if (fits(mid)) hi = mid;
				else lo = mid;
			}
			return hi;
		};
		let fit = 0, fitT = 5;
		let fitKey = "";
		const raycaster = new Raycaster();
		const ndc = new Vector2();
		const pointers = /* @__PURE__ */ new Map();
		let pinch0 = 0, zoom0 = 1, moved = 0, downAt = {
			x: 0,
			y: 0
		};
		const pick = (clientX, clientY) => {
			const rect = mount.getBoundingClientRect();
			ndc.x = (clientX - rect.left) / rect.width * 2 - 1;
			ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
			raycaster.setFromCamera(ndc, camera);
			const hits = raycaster.intersectObjects(hitMeshes.map((h) => h.mesh), false);
			if (!hits.length) return null;
			return hitMeshes.find((h) => h.mesh === hits[0].object)?.node ?? null;
		};
		const onDown = (e) => {
			pointers.set(e.pointerId, {
				x: e.clientX,
				y: e.clientY
			});
			mount.setPointerCapture(e.pointerId);
			moved = 0;
			downAt = {
				x: e.clientX,
				y: e.clientY
			};
			if (pointers.size === 2) {
				const [a, b] = [...pointers.values()];
				pinch0 = Math.hypot(a.x - b.x, a.y - b.y);
				zoom0 = targetRef.current.zoom;
			}
		};
		const onMove = (e) => {
			const prev = pointers.get(e.pointerId);
			if (prev) {
				if (pointers.size === 1) {
					const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
					moved += Math.abs(dx) + Math.abs(dy);
					if (moved > 6) setSpinning(false);
					targetRef.current.yaw += dx * .009;
					targetRef.current.pitch = Math.max(-1.4, Math.min(1.45, targetRef.current.pitch + dy * .009));
				}
				pointers.set(e.pointerId, {
					x: e.clientX,
					y: e.clientY
				});
				if (pointers.size === 2 && pinch0 > 0) {
					const [a, b] = [...pointers.values()];
					const dNow = Math.hypot(a.x - b.x, a.y - b.y);
					targetRef.current.zoom = Math.max(.42, Math.min(1.3, zoom0 * (pinch0 / Math.max(10, dNow))));
					moved = 99;
				}
			} else if (e.pointerType === "mouse") setHovered(pick(e.clientX, e.clientY));
		};
		const onUp = (e) => {
			const wasTap = pointers.size === 1 && moved < 8 && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) < 8;
			pointers.delete(e.pointerId);
			if (pointers.size < 2) pinch0 = 0;
			if (wasTap) setPicked(pick(e.clientX, e.clientY));
		};
		const onWheel = (e) => {
			e.preventDefault();
			targetRef.current.zoom = Math.max(.42, Math.min(1.3, targetRef.current.zoom * Math.exp(e.deltaY * .0012)));
		};
		mount.addEventListener("pointerdown", onDown);
		mount.addEventListener("pointermove", onMove);
		mount.addEventListener("pointerup", onUp);
		mount.addEventListener("pointercancel", onUp);
		mount.addEventListener("wheel", onWheel, { passive: false });
		const resize = () => {
			const w = Math.max(1, mount.clientWidth), h = Math.max(1, mount.clientHeight);
			renderer.setSize(w, h, false);
			camera.aspect = w / h;
			camera.updateProjectionMatrix();
			fitKey = "";
		};
		resize();
		const ro = new ResizeObserver(resize);
		ro.observe(mount);
		const axisAnchors = [
			{
				id: "ax-x",
				text: "X · $ PER TASK (log)",
				pos: new Vector3(0, -1.06, 1.06),
				color: "#8d887c",
				pri: 1,
				kind: "axis"
			},
			{
				id: "ax-y",
				text: "Y · SCORE",
				pos: new Vector3(-1.06, 1, 1.06),
				color: "#8d887c",
				pri: 1,
				kind: "axis"
			},
			{
				id: "ax-z",
				text: "Z · EVIDENCE n",
				pos: new Vector3(1.06, -1.06, 0),
				color: "#8d887c",
				pri: 1,
				kind: "axis"
			}
		];
		const sizes = /* @__PURE__ */ new Map();
		const lastChoice = /* @__PURE__ */ new Map();
		const hit = (a, b, pad = 3) => a.l < b.r + pad && b.l < a.r + pad && a.t < b.b + pad && b.t < a.b + pad;
		const placeLabels = () => {
			const layer = labelLayerRef.current;
			if (!layer) return;
			const w = mount.clientWidth, h = mount.clientHeight;
			const { data: d } = stateRef.current;
			const specs = [...axisAnchors];
			for (const hm of hitMeshes) {
				const n = hm.node;
				if (n.group === "crown") specs.push({
					id: n.id,
					text: n.short,
					pos: hm.pos,
					color: n.color,
					pri: MAX_PRI,
					kind: "crown"
				});
				else if (n.isTip) specs.push({
					id: n.id,
					text: n.short,
					pos: hm.pos,
					color: n.color,
					pri: n.group === "quality" ? 50 : n.group === "cheap" ? 49 : 48,
					kind: "node"
				});
			}
			specs.sort((a, b) => b.pri - a.pri);
			const existing = /* @__PURE__ */ new Map();
			for (const el of Array.from(layer.children)) existing.set(el.dataset.lid ?? "", el);
			const keep = /* @__PURE__ */ new Set();
			const v = new Vector3();
			const anchors = [];
			for (const s of specs) {
				v.copy(s.pos).project(camera);
				const x = (v.x * .5 + .5) * w, y = (-v.y * .5 + .5) * h;
				anchors.push({
					s,
					x,
					y,
					ok: v.z < 1 && x > 2 && x < w - 2 && y > 2 && y < h - 2
				});
			}
			const placed = anchors.filter((a) => a.s.kind !== "axis" && a.ok).map((a) => ({
				l: a.x - 9,
				r: a.x + 9,
				t: a.y - 9,
				b: a.y + 9
			}));
			for (const a of anchors) {
				const s = a.s;
				keep.add(s.id);
				let el = existing.get(s.id);
				if (!el) {
					el = document.createElement("span");
					el.dataset.lid = s.id;
					el.className = s.kind === "crown" ? "pcc-sing-lbl is-crown" : s.kind === "axis" ? "pcc-sing-lbl is-axis" : "pcc-sing-lbl";
					layer.appendChild(el);
				}
				if (el.textContent !== s.text) el.textContent = s.text;
				el.style.color = s.color;
				let sz = sizes.get(s.id);
				if (!sz || sz.text !== s.text) {
					sz = {
						w: el.offsetWidth || 80,
						h: el.offsetHeight || 20,
						text: s.text
					};
					sizes.set(s.id, sz);
				}
				if (!a.ok) {
					el.style.opacity = "0";
					continue;
				}
				const hw = sz.w / 2, hh = sz.h / 2;
				const g = s.kind === "axis" ? 6 : 14;
				const cands = [
					[0, -(hh + g)],
					[0, hh + g],
					[hw + g, 0],
					[-(hw + g), 0],
					[hw + g * .6, -(hh + g)],
					[-(hw + g * .6), -(hh + g)],
					[hw + g * .6, hh + g],
					[-(hw + g * .6), hh + g],
					[0, -(hh + g + 26)],
					[0, hh + g + 26],
					[hw + g + 22, -(hh + g + 12)],
					[-(hw + g + 22), -(hh + g + 12)],
					[hw + g + 22, hh + g + 12],
					[-(hw + g + 22), hh + g + 12],
					[0, -(hh + g + 52)],
					[0, hh + g + 52]
				];
				const order = cands.map((_, i) => i);
				const last = lastChoice.get(s.id);
				if (last != null) {
					order.splice(order.indexOf(last), 1);
					order.unshift(last);
				}
				let chosen = null;
				for (const i of order) {
					const [ox, oy] = cands[i];
					const cx = a.x + ox, cy = a.y + oy;
					const r = {
						l: cx - hw,
						r: cx + hw,
						t: cy - hh,
						b: cy + hh
					};
					if (r.l < 3 || r.r > w - 3 || r.t < 3 || r.b > h - 3) continue;
					if (placed.some((p) => hit(r, p))) continue;
					chosen = {
						i,
						r,
						cx,
						cy
					};
					break;
				}
				if (!chosen) {
					el.style.opacity = "0";
					continue;
				}
				lastChoice.set(s.id, chosen.i);
				placed.push(chosen.r);
				el.style.opacity = "1";
				el.style.transform = `translate(${chosen.cx.toFixed(1)}px, ${chosen.cy.toFixed(1)}px) translate(-50%, -50%)`;
			}
			for (const [k, el] of existing) if (!keep.has(k)) el.remove();
		};
		let rafId = 0;
		let lastSig = `${simT}|${data.bestMean}|${data.atTarget}`;
		let clock = 0;
		let lastT = performance.now();
		const camDir = new Vector3();
		const tmpV = new Vector3();
		const animate = () => {
			const now = performance.now();
			const dt = Math.min(.05, (now - lastT) / 1e3);
			lastT = now;
			clock += dt;
			du.uTime.value = clock;
			const st = stateRef.current;
			const curSig = `${st.simT}|${st.data.bestMean}|${st.data.atTarget}`;
			if (curSig !== lastSig) {
				lastSig = curSig;
				rebuildDynamic();
				fitKey = "";
			}
			const tg = targetRef.current;
			if (st.spinning && pointers.size === 0 && !reduced) tg.yaw += dt * .18;
			const k = 1 - Math.pow(9e-4, dt);
			yaw += (tg.yaw - yaw) * k;
			pitch += (tg.pitch - pitch) * k;
			zoom += (tg.zoom - zoom) * k;
			const key = `${tg.fit}|${camera.aspect.toFixed(3)}|${tg.fit === "tight" ? tg.yaw.toFixed(2) + tg.pitch.toFixed(2) : tg.pitch.toFixed(1)}|${st.simT}`;
			if (key !== fitKey) {
				fitKey = key;
				fitT = fitDist(tg.yaw, tg.pitch, tg.fit);
				if (fit === 0) fit = fitT;
			}
			fit += (fitT - fit) * k;
			const dist = fit * zoom;
			camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
			camera.lookAt(0, 0, 0);
			du.uNear.value = Math.max(.1, dist - 1.9);
			du.uFar.value = dist + 1.9;
			for (const gl of [crownGlow, ...glows]) {
				if (!gl) continue;
				gl.quaternion.copy(camera.quaternion);
				gl.material.uniforms.uTime.value = clock;
			}
			camera.getWorldDirection(camDir);
			if (crownShell) crownShell.scale.setScalar(1 + (reduced ? 0 : .05 * Math.sin(clock * 1.8)));
			if (crownRing && !reduced) {
				crownRing.rotation.z += dt * .9;
				crownRing.rotation.y += dt * .4;
			}
			rings.forEach((r, i) => {
				const s = reduced ? 1 : 1 + .06 * Math.sin(clock * 1.4 - i * .7);
				r.scale.setScalar(s);
			});
			for (const s of streams) {
				const pos = s.pts.geometry.getAttribute("position");
				const ph = s.pts.geometry.getAttribute("aPhase");
				const axis = tmpV.copy(s.to).sub(s.from);
				const len = axis.length();
				axis.normalize();
				const side = new Vector3().crossVectors(axis, new Vector3(0, 1, 0)).normalize();
				const up = new Vector3().crossVectors(axis, side).normalize();
				for (let i = 0; i < s.n; i++) {
					const raw = reduced ? i / s.n : (clock * s.speed + i / s.n + s.seed) % 1;
					const e = Math.pow(raw, 2.1);
					const spiral = s.swirl * (1 - e) * Math.sin(raw * Math.PI);
					const a = raw * 9 + i * 2.399;
					pos.setXYZ(i, s.from.x + axis.x * len * e + (side.x * Math.cos(a) + up.x * Math.sin(a)) * spiral, s.from.y + axis.y * len * e + (side.y * Math.cos(a) + up.y * Math.sin(a)) * spiral, s.from.z + axis.z * len * e + (side.z * Math.cos(a) + up.z * Math.sin(a)) * spiral);
					ph.setX(i, raw);
				}
				pos.needsUpdate = true;
				ph.needsUpdate = true;
				s.pts.material.uniforms.uScale.value = renderer.domElement.height / .768;
			}
			renderer.render(scene, camera);
			placeLabels();
			rafId = requestAnimationFrame(animate);
		};
		rafId = requestAnimationFrame(animate);
		return () => {
			cancelAnimationFrame(rafId);
			ro.disconnect();
			mount.removeEventListener("pointerdown", onDown);
			mount.removeEventListener("pointermove", onMove);
			mount.removeEventListener("pointerup", onUp);
			mount.removeEventListener("pointercancel", onUp);
			mount.removeEventListener("wheel", onWheel);
			disposeGroup(dynGroup);
			renderer?.dispose();
		};
	}, []);
	const f2 = (n, d = 3) => n == null ? "—" : n.toFixed(d);
	const th = data.th;
	const gates = [
		{
			n: 1,
			title: "Best measured arm vs target",
			val: data.bestMean != null ? `${data.bestLabel} ${f2(data.bestMean)} of ${th.toFixed(2)}` : "no measured arm yet",
			pct: data.bestMean != null ? Math.min(1, data.bestMean / th) : 0,
			done: data.bestMean != null && data.bestMean >= th,
			color: "var(--cy)"
		},
		{
			n: 2,
			title: "Dev tasks at target",
			val: data.taskTotal ? `${data.atTarget} / ${data.taskTotal} ≥ ${th.toFixed(2)}` : "no tasks in snapshot",
			pct: data.taskTotal ? data.atTarget / data.taskTotal : 0,
			done: data.taskTotal > 0 && data.atTarget >= data.taskTotal,
			color: "#9be36b"
		},
		{
			n: 3,
			title: "Hardest task so far",
			val: data.hardest != null ? `${f2(data.hardest)} of ${th.toFixed(2)}` : "no scored task yet",
			pct: data.hardest != null ? Math.min(1, data.hardest / th) : 0,
			done: data.hardest != null && data.hardest >= th,
			color: "var(--gold)"
		},
		{
			n: 4,
			title: "Cheapest measured arm",
			val: data.cheapUsd != null ? `${data.cheapLabel} $${data.cheapUsd.toFixed(2)}/task` : "no measured cost yet",
			pct: data.cheapUsd != null ? Math.max(0, Math.min(1, 1 - Math.log10(Math.max(1, data.cheapUsd)) / 1.3)) : 0,
			done: data.cheapUsd != null && data.cheapUsd < 1,
			color: "#6ea8ff"
		},
		{
			n: 5,
			title: "Kaggle submission",
			val: (() => {
				const k = data.kaggle.find((x) => /ple/i.test(x.slug + x.name));
				const s = val(k?.subs);
				return s == null ? "unknown" : s === 0 ? "none submitted yet" : `${s} submitted`;
			})(),
			pct: 0,
			done: false,
			color: "#b79cff"
		}
	];
	const clearedCount = gates.filter((g) => g.done).length;
	const activeGate = gates.find((g) => !g.done)?.n ?? 0;
	const inspect = hovered ?? picked;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "pcc-sing",
		"data-testid": "singularity-lens",
		"data-theme": theme.id,
		"aria-label": "3D Pareto Singularity Arena",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pcc-sing-hud",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pcc-sing-kpi",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Arms measured" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("b", {
								className: "is-gold",
								children: [
									data.measuredTotal,
									" / ",
									data.armsTotal
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: data.hollowArms.length ? `${data.hollowArms.length} hollow, not plotted` : "all arms plotted" })
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pcc-sing-kpi",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Best quality · Y" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", {
								className: "is-cy",
								children: f2(data.bestMean)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", { children: [data.bestLabel ?? "no measured arm", data.bestUsd != null ? ` · $${data.bestUsd.toFixed(2)}/task` : ""] })
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pcc-sing-kpi",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Cheapest measured · X" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: data.cheapUsd != null ? `$${data.cheapUsd.toFixed(2)}` : "—" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: data.cheapLabel ?? "no measured cost" })
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pcc-sing-kpi",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Live GCP burn" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: data.burnHr != null ? `$${data.burnHr.toFixed(0)}/hr` : "—" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: data.pacePct != null ? `${data.pacePct.toFixed(0)}% Dec 20 pace` : "no live burn in snapshot" })
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pcc-sing-stagecard",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pcc-sing-bar",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pcc-sing-title",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "3D Pareto Singularity Arena" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "pcc-sing-pill",
									children: "MEASURED NOW"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "pcc-sing-pill is-mute",
									children: rendererKind === "webgl" ? `Look ${theme.id.toUpperCase()} · ${theme.name}` : "2D fallback"
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pcc-sing-ctrls",
							role: "group",
							"aria-label": "3D camera presets",
							children: [[
								["iso", "3D Orbit"],
								["xy", "XY"],
								["yz", "YZ"],
								["xz", "XZ"]
							].map(([k, lbl]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: cam === k ? "on" : "",
								"aria-pressed": cam === k,
								onClick: () => setCam(k),
								children: lbl
							}, k)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: spinning ? "on" : "",
								"aria-pressed": spinning,
								onClick: () => setSpinning((s) => !s),
								children: spinning ? "Spin on" : "Spin off"
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pcc-sing-viewport",
						style: { background: theme.stageBg },
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							ref: mountRef,
							className: "pcc-sing-canvas"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							ref: labelLayerRef,
							className: "pcc-sing-labels",
							"aria-hidden": "true"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "pcc-sing-inspect",
						"data-testid": "sing-inspect",
						"aria-live": "polite",
						children: inspect ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { style: { background: inspect.color } }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "pcc-sing-inspect-main",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [inspect.name, inspect.simulated ? " · simulated" : ""] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: inspect.detail })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "Score" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: inspect.score.toFixed(3) })] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "$ / task" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", { children: ["$", inspect.usd.toFixed(2)] })] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: "Evidence" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", { children: [Math.round(inspect.offload * 100), "% of tasks"] })] })
							] })
						] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pcc-sing-inspect-main",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Drag to orbit · pinch or scroll to zoom" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Hover or tap any node to read its score, $/task and how many tasks it was graded on." })]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pcc-sing-legend",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { style: { background: "#" + theme.crown.toString(16).padStart(6, "0") } }), "★ Target (goal, not measured)"] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { style: { background: "#" + theme.quality.toString(16).padStart(6, "0") } }), "Pareto frontier (measured)"] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { style: { background: "#" + theme.comp.toString(16).padStart(6, "0") } }), "Other measured arms"] })
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
				className: "pcc-card pcc-gates",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "pcc-sing-sechead",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Gates" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						clearedCount,
						" / 5 CLEARED",
						activeGate ? ` · NOW GATE ${activeGate}` : ""
					] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
					className: "pcc-gate-rail",
					children: gates.map((g) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: `pcc-gate${g.done ? " is-done" : g.n === activeGate ? " is-active" : ""}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "pcc-gate-top",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ring, {
									pct: g.pct,
									color: g.color
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", { children: g.done ? "✓" : g.n })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: g.title }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: g.val }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "pcc-gate-state",
								children: g.done ? "CLEARED" : g.n === activeGate ? "ACTIVE" : "OPEN"
							})
						]
					}, g.n))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pcc-sing-grid",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
					className: "pcc-card",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pcc-sing-sechead",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Deterministic solvers" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "LIVE TASKS" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pcc-side",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pcc-side-big",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("b", { children: [data.solvers, /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", { children: [" / ", data.taskTotal] })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "tasks with a $0 solver" })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Tasks where a deterministic solver already exists. Source: live.ple.solvers / live.ple.tasks." })]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
					className: "pcc-card",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pcc-sing-sechead",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Convergence funnel" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "FROM THE LIVE LEADERBOARD" })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
						className: "pcc-funnel",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								style: { width: "100%" },
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", { children: "1" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("b", { children: [data.armsTotal, " arms"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "profiles and live VM probes on the shared board" })] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: data.armsTotal })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								style: { width: "78%" },
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", { children: "2" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("b", { children: [data.measuredTotal, " with cost and score"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "hollow arms are never plotted at $0" })] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: data.measuredTotal })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								style: { width: "58%" },
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", { children: "3" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("b", { children: [data.fullArms, " graded on all tasks"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "n equals the dev set" })] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: data.fullArms })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								style: { width: "40%" },
								className: "is-crown",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", { children: "★" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("b", { children: [data.frontierN, " on the frontier"] }) }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: data.bestMean != null && data.bestMean >= th ? "at target" : "target" })
								]
							})
						]
					})]
				})]
			}),
			data.kaggle.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
				className: "pcc-card pcc-sing-lb",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "pcc-sing-sechead",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Live Kaggle scoreboard" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						className: "pcc-sing-link",
						onClick: () => onOpenLens("compete"),
						children: "Full Compete →"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "pcc-sing-lbg",
					children: data.kaggle.map((k) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pcc-sing-lbi",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: k.name }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							val(k.ours) != null ? val(k.ours).toLocaleString() : "—",
							" / #",
							val(k.leader) != null ? val(k.leader).toLocaleString() : "—"
						] })]
					}, k.slug))
				})]
			})
		]
	});
}
// src/desk/physics/WarRoomLens.tsx
var num = (l) => l && typeof l.v === "number" && Number.isFinite(l.v) ? l.v : null;
var f = (l, d = 2, pre = "", suf = "") => {
	const n = num(l);
	return n == null ? "—" : `${pre}${n.toFixed(d)}${suf}`;
};
var usd = (l, d = 2) => f(l, d, "$");
var hollow = (l) => num(l) == null;
var rows = (x) => Array.isArray(x) ? x : [];
var SUITES = [
	["dev_29_live", "Dev-29 live"],
	["dev_29_complete", "Dev-29 complete"],
	["pareto_non_neon", "Pareto, non-neon"],
	["fact1_3task", "Fact-1 · 3 tasks"],
	["pilot_5task", "Pilot · 5 tasks"],
	["union_ceiling", "Union ceiling"]
];
var verdictClass = (v) => /keep|ok|good/i.test(v) ? "ok" : /kill|stop|bad|waste/i.test(v) ? "bad" : "mid";
function WarRoomLens({ snap, onOpenLens }) {
	const live = snap?.live ?? null;
	const rec = rows(live?.ple?.recommended);
	const vms = rows(live?.cost?.vms);
	const tasks = rows(live?.ple?.tasks);
	const kaggle = rows(live?.cost?.kaggle);
	const waste = rows(live?.cost?.waste);
	const rw = live?.cost?.runway ?? {};
	const th = typeof live?.ple?.threshold === "number" ? live.ple.threshold : .9;
	const [sort, setSort] = (0, import_react.useState)("llm");
	const [dir, setDir] = (0, import_react.useState)(-1);
	const [sel, setSel] = (0, import_react.useState)(null);
	const sorted = (0, import_react.useMemo)(() => {
		const key = (v) => {
			switch (sort) {
				case "name": return String(v.name ?? "");
				case "uptime": return num(v.uptime_min) ?? -1;
				case "llm": return num(v.llm_usd) ?? -1;
				case "cache": return num(v.cache_pct) ?? -1;
				case "n": return num(v.graded_n) ?? -1;
				case "mean": return num(v.mean_reward) ?? -1;
			}
		};
		return [...vms].sort((a, b) => {
			const x = key(a), y = key(b);
			return (x < y ? -1 : x > y ? 1 : 0) * dir;
		});
	}, [
		vms,
		sort,
		dir
	]);
	const head = (k, label) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
		scope: "col",
		"aria-sort": sort === k ? dir === 1 ? "ascending" : "descending" : "none",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			"data-testid": `wr-sort-${k}`,
			onClick: () => {
				if (sort === k) setDir((d) => d === 1 ? -1 : 1);
				else {
					setSort(k);
					setDir(k === "name" ? 1 : -1);
				}
			},
			children: [label, sort === k ? dir === 1 ? " ▲" : " ▼" : ""]
		})
	});
	if (!live) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
		className: "pcc-wr",
		"data-testid": "warroom-lens",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "pcc-wr-note",
			children: [
				"No live snapshot yet. Nothing is invented here; the War Room fills in when ",
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: "live" }),
				" arrives."
			]
		})
	});
	const taskAt = tasks.filter((t) => (num(t.current) ?? -1) >= th).length;
	const selVm = sel ? vms.find((v) => v.name === sel) : null;
	const llmTotal = vms.reduce((s, v) => s + (num(v.llm_usd) ?? 0), 0);
	const days = num(rw.days_to_freeze);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "pcc-wr",
		"data-testid": "warroom-lens",
		"aria-label": "War Room",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pcc-wr-kpis",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Credit left" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: usd(rw.credit_remaining, 0) }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", { children: [
							"of ",
							usd(rw.credit_budget, 0),
							" · ",
							rw.credit_remaining?.prov ?? "unknown"
						] })
					] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Daily burn" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: usd(rw.daily_burn, 0) }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", { children: [
							"target ",
							usd(rw.target_daily, 0),
							"/day · pace ",
							f(rw.pace_pct, 0, "", "%")
						] })
					] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Freeze in" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: f(rw.days_to_freeze, 1, "", " d") }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: days == null ? "date unknown" : "Dec 20 credit freeze" })
					] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Active VMs" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: vms.length }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", { children: [usd({ v: llmTotal }, 0), " Vertex across them"] })
					] })
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
				className: "pcc-wr-card",
				"data-testid": "wr-champions",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: "Best profile by suite" }), rec.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "pcc-wr-note",
					children: "No suite champions in this snapshot."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "pcc-wr-champs",
					children: SUITES.map(([id, label]) => {
						const r = rec.find((x) => x.suite === id);
						if (!r) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pcc-wr-champ is-hollow",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: label }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "—" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "not reported" })
							]
						}, id);
						const gap = num(r.mean) != null && num(r.runner_up_mean) != null ? num(r.mean) - num(r.runner_up_mean) : null;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							className: "pcc-wr-champ",
							"data-testid": `wr-champ-${id}`,
							onClick: () => onOpenLens("compete"),
							title: "Open this profile on the Compete chart",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: label }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: f(r.mean, 4) }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: r.profile ?? "—" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", { children: [
									"n=",
									r.n ?? "—",
									hollow(r.usd_per_task) ? " · cost unknown" : ` · ${usd(r.usd_per_task)}/task`,
									gap != null ? ` · +${gap.toFixed(3)} over ${r.runner_up}` : ""
								] })
							]
						}, id);
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
				className: "pcc-wr-card",
				"data-testid": "wr-fleet",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", { children: ["Fleet and spend ", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", { children: [vms.length, " VMs · click a row for detail"] })] }),
					vms.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "pcc-wr-note",
						children: "No VMs reported."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "pcc-wr-scroll",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
							head("name", "VM"),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Arm" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Tier" }),
							head("uptime", "Up (min)"),
							head("llm", "Vertex $"),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "$/60m" }),
							head("cache", "Cache"),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Cliff" }),
							head("n", "n"),
							head("mean", "Mean"),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", { children: "Verdict" })
						] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: sorted.map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: sel === v.name ? "on" : "",
							"data-testid": "wr-vm-row",
							tabIndex: 0,
							onClick: () => setSel(sel === v.name ? null : v.name),
							onKeyDown: (e) => {
								if (e.key === "Enter" || e.key === " ") {
									e.preventDefault();
									setSel(sel === v.name ? null : v.name);
								}
							},
							"aria-selected": sel === v.name,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
									scope: "row",
									children: v.name
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: v.arm ?? "—" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: v.tier ?? "—" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: f(v.uptime_min, 0) }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: usd(v.llm_usd, 2) }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: usd(v.llm_usd_60m, 2) }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: f(v.cache_pct, 0, "", "%") }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: (num(v.cliff_calls) ?? 0) > 0 ? "is-bad" : "",
									children: (num(v.cliff_calls) ?? 0) > 0 ? `${num(v.cliff_calls)} calls` : hollow(v.cliff_calls) ? "—" : "none"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: f(v.graded_n, 0) }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: f(v.mean_reward, 3) }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {
									className: `pcc-wr-badge ${verdictClass(String(v.action ?? v.verdict_code ?? ""))}`,
									children: v.action ?? v.verdict_code ?? "—"
								}) })
							]
						}, v.name)) })] })
					}),
					selVm && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pcc-wr-detail",
						"data-testid": "wr-vm-detail",
						"aria-live": "polite",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: selVm.name }),
							" · ",
							selVm.machine ?? "machine unknown",
							" · ",
							selVm.zone ?? "zone unknown",
							" · ",
							f(selVm.containers, 0),
							" containers · ",
							usd(selVm.usd_hr, 2),
							"/hr infra · tool spans ",
							f(selVm.tool_spans, 0),
							" · LLM spans ",
							f(selVm.llm_spans, 0),
							" · ",
							f(selVm.sc_per_usd, 4),
							" score/$",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => setSel(null),
								children: "Close"
							})
						]
					}),
					waste.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "pcc-wr-waste",
						"data-testid": "wr-waste",
						children: waste.map((w, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {
								className: "pcc-wr-badge bad",
								children: String(w.kind).replace("_", " ")
							}),
							" ",
							w.target,
							" · ",
							usd(w.usd),
							w.usd_hr ? ` · ${usd(w.usd_hr, 3)}/hr` : ""
						] }, i))
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
				className: "pcc-wr-card",
				"data-testid": "wr-tasks",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", { children: ["29-task convergence ", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", { children: [
					taskAt,
					" / ",
					tasks.length,
					" at ≥ ",
					th.toFixed(2)
				] })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "pcc-wr-tasks",
					children: tasks.map((t) => {
						const c = num(t.current);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `pcc-wr-task${c == null ? " is-hollow" : c >= th ? " is-at" : ""}`,
							title: `${t.id} · ${t.status_code}${c == null ? " · unscored" : ` · ${c.toFixed(3)}`}`,
							"data-testid": "wr-task",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
									viewBox: "0 0 36 36",
									width: "36",
									height: "36",
									"aria-hidden": "true",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
										cx: "18",
										cy: "18",
										r: "14",
										className: "bg"
									}), c != null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
										cx: "18",
										cy: "18",
										r: "14",
										className: "fg",
										strokeDasharray: `${Math.max(0, Math.min(1, c)) * 87.96} 87.96`,
										transform: "rotate(-90 18 18)"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: c == null ? "—" : c.toFixed(2) }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: t.id }),
								t.solver ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", { children: "$0 solver" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", {
									className: "m",
									children: t.status_code
								})
							]
						}, t.id);
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
				className: "pcc-wr-card",
				"data-testid": "wr-kaggle",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", { children: ["Kaggle competitions ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "off the local-score axis" })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "pcc-wr-kg",
					children: kaggle.map((k) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						className: "pcc-wr-k",
						onClick: () => onOpenLens("compete"),
						title: "Open the Compete lens",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: k.name }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: typeof k.prize_usd === "number" ? `$${(k.prize_usd / 1e3).toFixed(0)}k prize` : "prize unknown" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"#1 ",
								f(k.leader, 3),
								" · ours ",
								hollow(k.ours) ? num(k.subs) === 0 ? "none submitted" : "unknown" : f(k.ours, 3)
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", { children: [
								"subs ",
								f(k.subs, 0),
								" · gap ",
								f(k.gap_pct, 1, "", "%")
							] })
						]
					}, k.slug))
				})]
			})
		]
	});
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
		sub: "Actual spend by track and credit runway",
		el: (s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BurnChart, {
			t: s.telemetry,
			live: liveOf(s)
		})
	}
};
var LENS_TITLE = {
	warroom: "War Room",
	singularity: "3D Singularity Arena",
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
	const [lens, setLens] = (0, import_react.useState)(() => {
		try {
			const q = new URLSearchParams(window.location.search).get("lens");
			return isLens(q) ? q : null;
		} catch {
			return null;
		}
	});
	const theme = (0, import_react.useMemo)(() => {
		try {
			return new URLSearchParams(window.location.search).get("theme") || "living-night";
		} catch {
			return "living-night";
		}
	}, []);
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
		"data-theme": theme,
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
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pcc-now-actions",
									children: [now && nowDec && now.kind ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										className: "pcc-primary",
										"data-testid": "now-action",
										onClick: () => void pick(nowDec, now.kind),
										children: now.verb
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										className: "pcc-primary",
										"data-testid": "now-action",
										onClick: () => go("decisions"),
										children: now ? "Open decisions" : "Review decisions"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										className: "pcc-secondary",
										"data-testid": "open-singularity",
										onClick: () => go("singularity"),
										children: "3D Singularity Arena →"
									})]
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
					lens === "singularity" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SingularityLens, {
						snap,
						onOpenLens: go
					}),
					lens === "warroom" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WarRoomLens, {
						snap,
						onOpenLens: go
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

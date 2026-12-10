const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/gestures-vLfyYed8.js","assets/rolldown-runtime-nwr4M8im.js"])))=>i.map(i=>d[i]);
import { r as __toESM } from "./rolldown-runtime-nwr4M8im.js";
import { l as require_react, o as require_jsx_runtime } from "./protocol-CG0BT5HN.js";
import { c as rippleSequencer, o as withT, s as gateEvent, t as __vitePreload } from "./index-BKrbVGY0.js";
import { a as provOf, c as srcOf, d as RemoteCursors, f as RoomStrip, h as connectStageVoice, i as numOf, l as InviteSheet, m as useRoom, n as evidenceOf, o as raw, p as useFollow, r as fmtCell, s as sortRows, t as toBoard, u as PresenceBar } from "./boot-CiUp1tV4.js";
import { a as visible, i as lensInput, o as visibleLinks, t as ALL } from "./adapter-Dp7LpBPQ.js";
// src/desk/board/AtlasControls.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
/** Light buzz on press; atlas-engine's own haptic vocabulary when it loads, navigator.vibrate otherwise. */
function buzz(kind = "touch") {
	try {
		__vitePreload(() => import("./gestures-vLfyYed8.js").then((n) => n.n).then((m) => m.haptic?.(kind)), __vite__mapDeps([0,1])).catch(() => navigator.vibrate?.(8));
	} catch {
		navigator.vibrate?.(8);
	}
}
var useNarrow = (px = 900) => {
	const [n, setN] = (0, import_react.useState)(() => typeof window === "undefined" ? false : window.innerWidth < px);
	(0, import_react.useEffect)(() => {
		const f = () => setN(window.innerWidth < px);
		window.addEventListener("resize", f);
		return () => window.removeEventListener("resize", f);
	}, [px]);
	return n;
};
var Chev = () => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
	viewBox: "0 0 10 10",
	"aria-hidden": "true",
	children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
		d: "M1.5 3.5 5 7l3.5-3.5",
		fill: "none",
		stroke: "currentColor",
		strokeWidth: "1.6",
		strokeLinecap: "round",
		strokeLinejoin: "round"
	})
});
/** `.sortbtn` trigger (mono kicker + active value + chevron) that owns an anchored `.sortmenu` popup. Tap outside / Esc dismiss. */
function SortBtn({ kicker, value, options, active, onPick, testid, dim }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	const box = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		const away = (e) => {
			if (!box.current?.contains(e.target)) setOpen(false);
		};
		const esc = (e) => {
			if (e.key === "Escape") {
				e.stopPropagation();
				setOpen(false);
			}
		};
		document.addEventListener("pointerdown", away, true);
		window.addEventListener("keydown", esc, true);
		return () => {
			document.removeEventListener("pointerdown", away, true);
			window.removeEventListener("keydown", esc, true);
		};
	}, [open]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: "bd-anchor",
		ref: box,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			className: `sortbtn${open ? " open" : ""}${dim ? " dim" : ""}`,
			"data-testid": testid,
			"aria-haspopup": "menu",
			"aria-expanded": open,
			onClick: () => {
				buzz("touch");
				setOpen((o) => !o);
			},
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "sk",
					children: kicker
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: value }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chev, {})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: `sortmenu${open ? " on" : ""}`,
			role: "menu",
			"aria-hidden": !open,
			"data-testid": `${testid}-menu`,
			children: options.map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				role: "menuitemradio",
				"aria-checked": o.id === active,
				tabIndex: open ? 0 : -1,
				className: o.id === active ? "on" : "",
				"data-opt": o.id,
				onClick: () => {
					buzz("select");
					onPick(o.id);
					setOpen(false);
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: o.label }), o.count != null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: o.count })]
			}, o.id))
		})]
	});
}
function Chip({ children, onClick, testid, accent }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		className: `chip bd-chip${accent ? " x" : ""}`,
		"data-testid": testid,
		onClick: () => {
			buzz("touch");
			onClick();
		},
		children
	});
}
/** Rising bottom sheet on phones (`.shm`), floating card on desktop (`.shc`). Esc / scrim / x close. */
function Sheet({ open, title, kicker, onClose, children, testid }) {
	const narrow = useNarrow();
	const [shown, setShown] = (0, import_react.useState)(false);
	(0, import_react.useLayoutEffect)(() => {
		if (open) {
			const r = requestAnimationFrame(() => setShown(true));
			return () => cancelAnimationFrame(r);
		}
		setShown(false);
	}, [open]);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		const esc = (e) => {
			if (e.key === "Escape") onClose();
		};
		window.addEventListener("keydown", esc);
		return () => window.removeEventListener("keydown", esc);
	}, [open, onClose]);
	if (!open) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [narrow && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: `bd-scrim${shown ? " on" : ""}`,
		onClick: onClose
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		className: `${narrow ? "shm" : "shc"} bd-sheet${shown ? " on" : ""}`,
		role: "dialog",
		"aria-label": title,
		"data-testid": testid,
		children: [
			narrow && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {
				className: "bd-grab",
				"aria-hidden": "true"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [kicker && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", {
				className: "sk",
				children: kicker
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: title })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				className: "bd-x",
				"aria-label": "Close",
				"data-testid": `${testid}-close`,
				onClick: onClose,
				children: "×"
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "bd-sheet-body",
				children
			})
		]
	})] });
}
// src/desk/board/blocks.tsx
function Kpis({ b, onGoto }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "bd-kpis",
		"aria-label": "Key figures",
		children: b.items.map((k) => {
			const hollow = raw(k.value) == null;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				className: `bd-kpi${k.tone ? ` t-${k.tone}` : ""}${hollow ? " hollow" : ""}`,
				"data-testid": "kpi",
				"data-kpi": k.id,
				disabled: !k.goto,
				onClick: () => k.goto && onGoto(k.goto),
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "sk",
						children: k.label
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: fmtCell(k.value, k.fmt) }),
					k.sub && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: k.sub })
				]
			}, k.id);
		})
	});
}
var dot = (t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {
	className: `bd-dot${t ? ` t-${t}` : ""}`,
	"aria-hidden": "true"
});
function RowSheet({ b, row, onClose }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
		open: !!row,
		title: row ? fmtCell(row.cells[b.columns[0].id]) : "",
		kicker: b.title,
		onClose,
		testid: "row-sheet",
		children: row && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
			className: "bd-facts",
			children: [b.columns.slice(1).map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bd-fact",
				"data-prov": provOf(row.cells[c.id]),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: c.label }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dd", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "mono",
					children: fmtCell(row.cells[c.id], c.fmt)
				}), raw(row.cells[c.id]) == null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", { children: " unknown" }) : srcOf(row.cells[c.id]) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", { children: [
					" ",
					provOf(row.cells[c.id]),
					" · ",
					srcOf(row.cells[c.id])
				] }) : null] })]
			}, c.id)), row.detail?.map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "bd-fact",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: d.label }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: d.value })]
			}, d.label))]
		})
	});
}
/** Desktop (>=900): full sortable dense table. Phone: two-line tap-to-inspect rows, tap -> bottom sheet with every figure. */
function DataTable({ b, sort, onSort }) {
	const narrow = useNarrow(760);
	const [open, setOpen] = (0, import_react.useState)(null);
	const rows = (0, import_react.useMemo)(() => sortRows(b.rows, sort.col, sort.dir), [b.rows, sort]);
	const row = open ? b.rows.find((r) => r.id === open) ?? null : null;
	const first = b.columns[0];
	const phoneCols = b.columns.filter((c) => c.phone && c.id !== first.id).slice(0, 3);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "bd-card",
		"data-testid": `table-${b.id}`,
		"aria-label": b.title ?? b.id,
		children: [
			b.title && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", { children: [b.title, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", {
				className: "mono",
				children: b.rows.length
			})] }),
			rows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "bd-none",
				children: "Nothing here yet."
			}) : narrow ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "bd-rows",
				children: rows.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					"data-testid": "data-row",
					onClick: () => {
						buzz("touch");
						setOpen(r.id);
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "l1",
						children: [dot(r.tone), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: fmtCell(r.cells[first.id]) })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "l2",
						children: phoneCols.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: c.label }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `mono${raw(r.cells[c.id]) == null ? " hollow" : ""}`,
							children: fmtCell(r.cells[c.id], c.fmt)
						})] }, c.id))
					})]
				}) }, r.id))
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "bd-scroll",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "bd-tbl",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: b.columns.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
						className: c.num ? "num" : "",
						"aria-sort": sort.col === c.id ? sort.dir === "asc" ? "ascending" : "descending" : "none",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => onSort(c.id),
							children: [c.label, sort.col === c.id ? sort.dir === "asc" ? " ↑" : " ↓" : ""]
						})
					}, c.id)) }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: rows.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", {
						"data-testid": "data-row",
						className: r.tone ? `t-${r.tone}` : "",
						onClick: () => setOpen(r.id),
						children: b.columns.map((c, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
							className: `${c.num ? "num mono" : ""}${raw(r.cells[c.id]) == null ? " hollow" : ""}`,
							"data-prov": provOf(r.cells[c.id]),
							children: [i === 0 && dot(r.tone), fmtCell(r.cells[c.id], c.fmt)]
						}, c.id))
					}, r.id)) })]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RowSheet, {
				b,
				row,
				onClose: () => setOpen(null)
			})
		]
	});
}
function Chart({ b }) {
	const W = 360, H = 200, P = {
		l: 38,
		r: 10,
		t: 10,
		b: 28
	};
	const pts = b.series.flatMap((s, si) => s.points.map((p) => ({
		...p,
		si
	})));
	const ok = pts.filter((p) => p.x != null && p.y != null && (!b.x.log || p.x > 0));
	const hollow = pts.filter((p) => !ok.includes(p)).map((p) => p.label ?? "?");
	if (ok.length === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "bd-card",
		"data-testid": `chart-${b.id}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: b.title }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "bd-none",
			children: [
				"No measured points yet",
				hollow.length ? ` (${hollow.length} unknown)` : "",
				"."
			]
		})]
	});
	const T = (v) => b.x.log ? Math.log10(v) : v;
	const xs = ok.map((p) => T(p.x)), x0 = Math.min(...xs) - (b.x.log ? .25 : 0), x1 = Math.max(...xs) + (b.x.log ? .25 : 0) || x0 + 1;
	const ys = ok.map((p) => p.y), y0 = b.y.min ?? Math.min(...ys), y1 = b.y.max ?? Math.max(...ys);
	const X = (v) => P.l + (T(v) - x0) / (x1 - x0 || 1) * (W - P.l - P.r), Y = (v) => H - P.b - (v - y0) / (y1 - y0 || 1) * (H - P.t - P.b);
	const xt = b.x.log ? Array.from({ length: Math.floor(x1) - Math.ceil(x0) + 1 }, (_, i) => 10 ** (Math.ceil(x0) + i)) : [
		x0,
		(x0 + x1) / 2,
		x1
	];
	const maxR = Math.max(0, ...ok.map((p) => p.r ?? 0));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "bd-card",
		"data-testid": `chart-${b.id}`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: b.title }),
			b.sub && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "bd-sub",
				children: b.sub
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
				viewBox: `0 0 ${W} ${H}`,
				className: "bd-chart",
				role: "img",
				"aria-label": b.title,
				children: [
					[
						0,
						.5,
						1
					].map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
						x1: P.l,
						x2: W - P.r,
						y1: Y(y0 + f * (y1 - y0)),
						y2: Y(y0 + f * (y1 - y0)),
						className: "grid"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
						x: P.l - 5,
						y: Y(y0 + f * (y1 - y0)) + 3,
						textAnchor: "end",
						children: +(y0 + f * (y1 - y0)).toFixed(2)
					})] }, f)),
					xt.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
						x: X(b.x.log ? t : t),
						y: 188,
						textAnchor: "middle",
						children: b.x.log ? `$${t}` : +t.toFixed(2)
					}, t)),
					b.kind === "line" && b.series.map((_, si) => {
						const sp = ok.filter((p) => p.si === si).sort((a, c) => a.x - c.x);
						return sp.length > 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("polyline", {
							className: "ln",
							points: sp.map((p) => `${X(p.x)},${Y(p.y)}`).join(" ")
						}, si) : null;
					}),
					ok.map((p, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [p.r ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
						cx: X(p.x),
						cy: Y(p.y),
						r: 4 + 8 * Math.sqrt(p.r / (maxR || 1)),
						className: "halo"
					}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", {
						cx: X(p.x),
						cy: Y(p.y),
						r: "3.4",
						className: "pt",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("title", { children: `${p.label ?? ""} · ${b.x.label} ${numOf(p.x)} · ${b.y.label} ${numOf(p.y)}` })
					})] }, i)),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
						x: W / 2,
						y: 199,
						textAnchor: "middle",
						className: "ax",
						children: b.x.label
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
						x: "9",
						y: H / 2,
						textAnchor: "middle",
						transform: `rotate(-90 9 ${H / 2})`,
						className: "ax",
						children: b.y.label
					})
				]
			}),
			hollow.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "bd-sub",
				children: ["Not plotted (unknown): ", hollow.join(", ")]
			})
		]
	});
}
function Decisions({ b, picks, onPick }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
		className: "bd-deck",
		"aria-label": "Decisions",
		children: b.items.map((d) => {
			const live = picks[d.id];
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
				className: `bd-dec${d.tone ? ` t-${d.tone}` : ""}`,
				"data-testid": "decision",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "bd-badge",
						children: d.status
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", {
						className: "mono",
						children: [
							d.id.replace(/^dec:/, ""),
							" · ",
							d.owner ?? "owner"
						]
					})] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: d.title }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: d.why }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "bd-acts",
						children: d.actions.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: `chip${live?.pick === a.kind ? " on" : ""}`,
							"aria-pressed": live?.pick === a.kind,
							onClick: () => onPick(d.id, a.kind),
							children: a.kind.replace(/_/g, " ")
						}, a.kind))
					}),
					live && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", {
						className: "bd-pick mono",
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
	});
}
// src/desk/board/atlas/AtlasPane.tsx
/**
* The atlas block: radial-atlas's createAtlasApp (command menu, Radial/Tree/Wall, metro card, Search, Similar with why,
* Portfolio, Dissect) runs in a same-origin frame (atlas-lens.html) because the engine shell owns html/body. The frame
* is lazy: nothing of the engine loads until an atlas view is opened.
*/
var lensOf = (f) => (f?.contentWindow)?.__boardLens ?? null;
function AtlasPane({ input, all, links, groups, title, selected, onSelect }) {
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
			groups,
			title,
			sel: cb.current.selected,
			onSelect: (id) => cb.current.onSelect(id)
		});
	}, [
		loaded,
		input,
		all,
		links,
		groups,
		title
	]);
	(0, import_react.useEffect)(() => {
		if (loaded) lensOf(frame.current)?.select(selected);
	}, [loaded, selected]);
	(0, import_react.useEffect)(() => () => lensOf(frame.current)?.destroy(), []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
		ref: frame,
		className: "bd-lens",
		"data-testid": "atlas-lens",
		title: `${title} radial atlas`,
		src: `/atlas-lens.html`,
		onLoad: () => {
			const ready = () => setLoaded(true);
			if (lensOf(frame.current)) ready();
			else frame.current?.contentWindow?.addEventListener("board-lens-ready", ready, { once: true });
		}
	});
}
// src/desk/board/BoardApp.tsx
var countOf = (v) => v.blocks.reduce((n, b) => n + (b.t === "table" ? b.rows.length : b.t === "atlas" ? b.items.length : b.t === "decisions" ? b.items.length : b.t === "kpis" ? b.items.length : b.series.reduce((m, s) => m + s.points.length, 0)), 0);
var words = (s) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w.length > 2);
async function loadBoard(id) {
	const r = await fetch(withT(`/api/boards/${encodeURIComponent(id)}`), { cache: "no-store" });
	const j = await r.json().catch(() => null);
	if (!r.ok) return {
		board: null,
		err: j?.error ?? `HTTP ${r.status}`
	};
	const board = toBoard(j?.snapshot ?? j, id, typeof j?.name === "string" ? j.name : void 0);
	return board ? {
		board,
		err: null
	} : {
		board: null,
		err: "This board holds data the viewer does not know how to draw."
	};
}
function BoardApp({ boardId, test = false }) {
	const [board, setBoard] = (0, import_react.useState)(null);
	const [err, setErr] = (0, import_react.useState)(null);
	const [viewId, setViewId] = (0, import_react.useState)(() => {
		try {
			return new URLSearchParams(location.search).get("view");
		} catch {
			return null;
		}
	});
	const [sorts, setSorts] = (0, import_react.useState)({});
	const [sel, setSel] = (0, import_react.useState)(null);
	const [atlasSel, setAtlasSel] = (0, import_react.useState)(ALL);
	const [ev, setEv] = (0, import_react.useState)(false);
	const [toast, setToast] = (0, import_react.useState)("");
	const [said, setSaid] = (0, import_react.useState)("");
	const [invite, setInvite] = (0, import_react.useState)(false);
	const [fetchedAt, setFetchedAt] = (0, import_react.useState)(() => Date.now());
	const [now, setNow] = (0, import_react.useState)(() => Date.now());
	const [pending, setPending] = (0, import_react.useState)(false);
	const { room, state: rs } = useRoom(boardId);
	const seqAtTap = (0, import_react.useRef)(0);
	(0, import_react.useEffect)(() => {
		let live = true;
		loadBoard(boardId).then((r) => {
			if (!live) return;
			if (r.board) {
				setBoard(r.board);
				setErr(null);
				setFetchedAt(Date.now());
			} else setErr(r.err);
			setPending(false);
		}).catch((e) => live && setErr(String(e)));
		return () => {
			live = false;
		};
	}, [boardId, rs.snapshotSeq]);
	(0, import_react.useEffect)(() => {
		const t = window.setInterval(() => setNow(Date.now()), 1e3);
		return () => window.clearInterval(t);
	}, []);
	(0, import_react.useEffect)(() => {
		if (pending && rs.snapshotSeq > seqAtTap.current) setPending(false);
	}, [pending, rs.snapshotSeq]);
	(0, import_react.useEffect)(() => {
		if (!pending) return;
		const t = window.setTimeout(() => setPending(false), 2e4);
		return () => window.clearTimeout(t);
	}, [pending]);
	const view = board ? board.views.find((v) => v.id === viewId) ?? board.views[0] : null;
	const atlas = view?.blocks.find((b) => b.t === "atlas") ?? null;
	const tables = view?.blocks.filter((b) => b.t === "table") ?? [];
	const sortOf = (t) => sorts[t.id] ?? t.sort ?? {
		col: t.columns[0].id,
		dir: "asc"
	};
	const tone = (m) => {
		setToast(m);
		window.setTimeout(() => setToast((t) => t === m ? "" : t), 3200);
	};
	const shown = (0, import_react.useMemo)(() => atlas ? visible(atlas.items, atlasSel) : [], [atlas, atlasSel]);
	const links = (0, import_react.useMemo)(() => atlas ? visibleLinks(atlas.links, shown) : [], [atlas, shown]);
	const groupNames = (0, import_react.useMemo)(() => Object.fromEntries((atlas?.groups ?? []).map((g) => [g.id, g.name])), [atlas]);
	const input = (0, import_react.useMemo)(() => lensInput(shown, groupNames, atlasSel.group !== "all"), [
		shown,
		groupNames,
		atlasSel.group
	]);
	(0, import_react.useEffect)(() => {
		if (sel && atlas && !shown.some((i) => i.id === sel)) setSel(null);
	}, [
		shown,
		sel,
		atlas
	]);
	const go = (0, import_react.useCallback)((id) => {
		setViewId(id);
		setEv(false);
		setSel(null);
	}, []);
	const reset = (0, import_react.useCallback)(() => {
		setAtlasSel(ALL);
		setSel(null);
	}, []);
	const state = (0, import_react.useRef)({
		viewId: view?.id,
		sel,
		atlasSel,
		board
	});
	state.current = {
		viewId: view?.id,
		sel,
		atlasSel,
		board
	};
	(0, import_react.useEffect)(() => {
		const k = (e) => {
			if (e.key === "Escape" && ev) setEv(false);
		};
		window.addEventListener("keydown", k);
		return () => window.removeEventListener("keydown", k);
	}, [ev]);
	const run = (0, import_react.useCallback)((c) => {
		const b = state.current.board;
		if (!b) return {
			ok: false,
			said: "The board is still loading."
		};
		const text = [
			c.board,
			c.target,
			c.utterance
		].filter(Boolean).join(" ").toLowerCase();
		const ws = words(text);
		if (c.verb === "switch_board" && ws.includes(boardId.toLowerCase())) {
			setSaid("Already on this board.");
			return {
				ok: true,
				said: "Already on this board."
			};
		}
		if (/\b(clear|reset|back|overview|show all)\b/.test(text)) {
			reset();
			go(b.views[0].id);
			const s = "Back to the overview.";
			setSaid(s);
			return {
				ok: true,
				said: s
			};
		}
		const v = b.views.find((x) => words(x.title).some((w) => ws.includes(w)) || ws.includes(x.id.toLowerCase()));
		if (v) {
			go(v.id);
			const s = `Showing ${v.title}.`;
			setSaid(s);
			return {
				ok: true,
				said: s
			};
		}
		for (const x of b.views) for (const blk of x.blocks) if (blk.t === "atlas") {
			const it = blk.items.find((i) => i.name.length > 2 && text.includes(i.name.toLowerCase()) || ws.includes(i.id.toLowerCase()));
			if (it) {
				setAtlasSel(ALL);
				setViewId(x.id);
				setSel(it.id);
				const s = `Focused ${it.name}.`;
				setSaid(s);
				return {
					ok: true,
					said: s
				};
			}
		}
		return {
			ok: false,
			said: `I couldn't find ${c.target ?? c.board ?? "that"} on this board.`
		};
	}, [
		boardId,
		go,
		reset
	]);
	(0, import_react.useEffect)(() => connectStageVoice((c) => run(c)), [run]);
	(0, import_react.useEffect)(() => {
		const on = (e) => {
			const d = e.detail;
			if (d?.verb) run(d);
		};
		window.addEventListener("ripple:voice-command", on);
		return () => window.removeEventListener("ripple:voice-command", on);
	}, [run]);
	(0, import_react.useEffect)(() => {
		window.__board = {
			run: (c) => run(c).said,
			state: () => ({
				view: state.current.viewId,
				sel: state.current.sel,
				atlasSel: state.current.atlasSel
			})
		};
		return () => {
			delete window.__board;
		};
	}, [run]);
	(0, import_react.useEffect)(() => {
		room.where({
			layer: atlasSel.group,
			focusedNodeId: sel,
			lens: view?.id,
			zoom: sel ? 2 : 1
		});
	}, [
		room,
		atlasSel.group,
		sel,
		view?.id
	]);
	const follow = (0, import_react.useCallback)((w) => {
		const b = state.current.board;
		if (!b) return;
		if (w.lens && b.views.some((v) => v.id === w.lens)) setViewId(w.lens);
		if (w.layer) setAtlasSel((s) => s.group === w.layer ? s : {
			group: w.layer,
			filter: "all"
		});
		setSel(w.focusedNodeId ?? null);
	}, []);
	const [following, setFollowing] = useFollow(rs, follow);
	const seq = (0, import_react.useMemo)(() => rippleSequencer(boardId, `desk-${Math.random().toString(36).slice(2, 6)}`), [boardId]);
	const pick = async (id, kind) => {
		const r = await fetch(withT("/api/events"), {
			method: "POST",
			headers: {
				"content-type": "application/json",
				"x-ripple": "1"
			},
			body: JSON.stringify(gateEvent(seq, id, kind))
		}).then((x) => x.json()).catch(() => null);
		if (r && r.inserted) room.pick(id, kind);
		tone(r && r.inserted ? `Recorded ${kind.replace(/_/g, " ")} for ${id.replace("dec:", "")}. Nothing ran; it waits for the owner.` : r?.errors?.length ? `Not recorded: ${r.errors[0]}` : "Could not record that pick.");
	};
	const refresh = async () => {
		buzz("press");
		seqAtTap.current = rs.snapshotSeq;
		setPending(true);
		const r = await fetch(withT(`/api/boards/${encodeURIComponent(boardId)}/refresh`), {
			method: "POST",
			headers: { "x-ripple": "1" }
		}).catch(() => null);
		if (!r || !r.ok) {
			setPending(false);
			tone("Could not ask for a refresh.");
		}
	};
	if (err && !board) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "bd bd-empty",
		"data-testid": "board-error",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: boardId }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: err })]
	});
	if (!board || !view) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "bd bd-empty",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", { children: boardId }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Loading…" })]
	});
	const asOf = board.as_of ? Date.parse(board.as_of) : NaN;
	const age = Math.max(0, Math.round((now - (Number.isFinite(asOf) ? Math.min(asOf, now) : fetchedAt)) / 1e3));
	const ageText = age < 90 ? `${age}s` : age < 5400 ? `${Math.round(age / 60)}m` : `${Math.round(age / 3600)}h`;
	const viewOpts = board.views.map((v) => ({
		id: v.id,
		label: v.title,
		count: countOf(v)
	}));
	const filtered = atlasSel.group !== "all" || atlasSel.filter !== "all";
	const clusters = atlas ? [...new Set(atlas.items.map((i) => i.cluster).filter((c) => !!c))].sort() : [];
	const layerOpts = atlas ? [{
		id: "all",
		label: "All",
		count: atlas.items.length
	}, ...atlas.groups.map((g) => ({
		id: g.id,
		label: g.name,
		count: atlas.items.filter((i) => i.group === g.id).length
	}))] : [];
	const filterOpts = atlas ? [
		{
			id: "all",
			label: "Everything",
			count: atlas.items.length
		},
		{
			id: "flagged",
			label: "Flagged only",
			count: atlas.items.filter((i) => i.tone === "bad").length
		},
		...clusters.map((c) => ({
			id: c,
			label: c,
			count: atlas.items.filter((i) => i.cluster === c).length
		}))
	] : [];
	const t0 = tables[0];
	const sortOpts = t0 ? t0.columns.map((c) => ({
		id: c.id,
		label: c.label
	})) : [];
	const evidence = evidenceOf(view);
	const full = !!atlas && view.blocks.length === 1;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "bd",
		"data-testid": "board",
		"data-board": boardId,
		"data-view": view.id,
		"data-testmode": test ? "1" : void 0,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "bd-top",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "bd-title",
						"data-testid": "board-title",
						children: board.title
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						className: `bd-live${pending ? " pulse" : ""}`,
						"data-testid": "live-pill",
						onClick: () => void refresh(),
						"aria-label": `Live, updated ${ageText} ago. Tap to refresh`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {}),
							"LIVE · ",
							ageText,
							" ago"
						]
					}),
					rs.enabled && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PresenceBar, {
						room,
						state: rs,
						following,
						onFollow: setFollowing,
						onInvite: () => setInvite(true)
					}),
					said && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "bd-said",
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
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
				className: `bd-main${full ? " full" : ""}`,
				children: view.blocks.map((b, i) => {
					switch (b.t) {
						case "kpis": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Kpis, {
							b,
							onGoto: go
						}, i);
						case "table": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTable, {
							b,
							sort: sortOf(b),
							onSort: (col) => setSorts((s) => {
								const cur = sortOf(b);
								return {
									...s,
									[b.id]: {
										col,
										dir: cur.col === col && cur.dir === "desc" ? "asc" : cur.col === col ? "desc" : b.columns.find((c) => c.id === col)?.num ? "desc" : "asc"
									}
								};
							})
						}, b.id);
						case "chart": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chart, { b }, b.id);
						case "decisions": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Decisions, {
							b,
							picks: rs.decisions,
							onPick: (id, k) => void pick(id, k)
						}, b.id);
						case "atlas": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "bd-stage",
							"data-testid": "atlas-stage",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AtlasPane, {
								input,
								all: shown,
								links,
								groups: b.groups,
								title: board.title,
								selected: sel,
								onSelect: setSel
							})
						}, b.id);
					}
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
				className: "bd-rail",
				"aria-label": "Board controls",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SortBtn, {
						testid: "view-btn",
						kicker: "View",
						value: view.title,
						options: viewOpts,
						active: view.id,
						onPick: go
					}),
					atlas && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SortBtn, {
							testid: "layers-btn",
							kicker: "Layers",
							value: layerOpts.find((o) => o.id === atlasSel.group)?.label ?? "All",
							options: layerOpts,
							active: atlasSel.group,
							onPick: (g) => {
								setAtlasSel({
									group: g,
									filter: "all"
								});
								setSel(null);
							}
						}),
						(clusters.length > 0 || atlas.items.some((i) => i.tone === "bad")) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SortBtn, {
							testid: "filter-btn",
							kicker: "Filter",
							value: filterOpts.find((o) => o.id === atlasSel.filter)?.label ?? "Everything",
							options: filterOpts,
							active: atlasSel.filter,
							onPick: (f) => setAtlasSel((s) => ({
								...s,
								filter: f
							}))
						}),
						filtered && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
							accent: true,
							testid: "reset-chip",
							onClick: reset,
							children: "Reset"
						})
					] }),
					t0 && sortOpts.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SortBtn, {
						testid: "sort-btn",
						kicker: "Sort",
						value: `${t0.columns.find((c) => c.id === sortOf(t0).col)?.label ?? ""} ${sortOf(t0).dir === "asc" ? "↑" : "↓"}`,
						options: sortOpts,
						active: sortOf(t0).col,
						onPick: (col) => setSorts((s) => {
							const cur = sortOf(t0);
							return {
								...s,
								[t0.id]: {
									col,
									dir: cur.col === col ? cur.dir === "asc" ? "desc" : "asc" : t0.columns.find((c) => c.id === col)?.num ? "desc" : "asc"
								}
							};
						})
					}),
					evidence.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
						testid: "evidence-btn",
						onClick: () => setEv(true),
						children: "Evidence"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
				open: ev,
				title: "Evidence",
				kicker: view.title,
				onClose: () => setEv(false),
				testid: "evidence",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "bd-ev",
					children: evidence.map((r, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						"data-prov": r.prov,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: r.label }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", {
								className: "mono",
								children: r.value
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", {
								className: "mono",
								children: [r.prov, r.src ? ` · ${r.src}` : ""]
							})
						]
					}, i))
				})
			}),
			toast && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "bd-toast",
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
				"data-testid": "board-ready",
				hidden: true
			})
		]
	});
}
export { BoardApp };

<<<<<<<< HEAD:plugin/canvas/assets/boot-DoMyMk5Y.js
const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/glb-BqheJKnn.js","assets/protocol-CxI9IX4R.js","assets/index-DeOl-55z.js","assets/index-BR4qiAL9.css"])))=>i.map(i=>d[i]);
|||||||| 137d137:plugin/canvas/assets/boot-ZPdH8pGW.js
const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/glb-B0d9Xr3_.js","assets/protocol-CxI9IX4R.js","assets/index-BYBFifc_.js","assets/index-BR4qiAL9.css"])))=>i.map(i=>d[i]);
========
const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/glb-BjqTS1KM.js","assets/protocol-CxI9IX4R.js","assets/index-DKliKeCJ.js","assets/index-BR4qiAL9.css","assets/Stage-BTJyQNqz.js","assets/Stage-CypMgpyH.css"])))=>i.map(i=>d[i]);
>>>>>>>> origin/desk/attention-hq-t_9ef2a912:plugin/canvas/assets/boot-xCdAWohR.js
import { d as __toESM, l as require_react, o as require_jsx_runtime, s as require_client } from "./protocol-CxI9IX4R.js";
<<<<<<<< HEAD:plugin/canvas/assets/boot-DoMyMk5Y.js
import { n as initToken, r as withT, t as __vitePreload } from "./index-DeOl-55z.js";
|||||||| 137d137:plugin/canvas/assets/boot-ZPdH8pGW.js
import { n as initToken, r as withT, t as __vitePreload } from "./index-BYBFifc_.js";
========
import { n as initToken, r as withT, t as __vitePreload } from "./index-DKliKeCJ.js";
// src/desk/ui/tokens.css
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_client = require_client();
var import_jsx_runtime = require_jsx_runtime();
>>>>>>>> origin/desk/attention-hq-t_9ef2a912:plugin/canvas/assets/boot-xCdAWohR.js
// node_modules/@kvnloo/canvas-wm/src/types.ts
/** What a window shows. The renderer owns the mapping from kind to component. */
var WINDOW_KINDS = [
	"dzi",
	"video",
	"image",
	"pdf",
	"glb",
	"code",
	"markdown",
	"audio",
	"web",
	"repo",
	"note"
];
var LAYOUTS = [
	"master-stack",
	"dwindle",
	"columns",
	"grid",
	"floating",
	"tabbed",
	"stacked"
];
/** The functional aspect of a workspace. It sets defaults, not rules. */
var WORKSPACE_KINDS = [
	"review",
	"build",
	"media",
	"research",
	"free"
];
var LAYOUT_DEFAULTS_BY_KIND = {
	review: "columns",
	build: "master-stack",
	media: "grid",
	research: "dwindle",
	free: "floating"
};
var inset = (r, g) => ({
	x: r.x + g / 2,
	y: r.y + g / 2,
	w: Math.max(1, r.w - g),
	h: Math.max(1, r.h - g)
});
var weight = (ws, id) => Math.max(.1, ws.weights[id] ?? 1);
/** Split `total` among ids by weight; returns [offset,size] pairs. */
function share(ids, total, ws) {
	const sum = ids.reduce((a, id) => a + weight(ws, id), 0);
	let at = 0;
	return ids.map((id) => {
		const s = weight(ws, id) / sum * total;
		const out = [at, s];
		at += s;
		return out;
	});
}
function masterStack(ids, r, ws) {
	const m = Math.min(Math.max(1, ws.masters), ids.length);
	const masters = ids.slice(0, m);
	const stack = ids.slice(m);
	const out = {};
	const mw = stack.length ? r.w * ws.ratio : r.w;
	share(masters, r.h, ws).forEach(([o, s], i) => out[masters[i]] = {
		x: r.x,
		y: r.y + o,
		w: mw,
		h: s
	});
	share(stack, r.h, ws).forEach(([o, s], i) => out[stack[i]] = {
		x: r.x + mw,
		y: r.y + o,
		w: r.w - mw,
		h: s
	});
	return out;
}
/** Hyprland dwindle: each window takes half of what is left, alternating the split axis along the longer side. */
function dwindle(ids, r) {
	const out = {};
	let rest = r;
	ids.forEach((id, i) => {
		if (i === ids.length - 1) return void (out[id] = rest);
		if (rest.w >= rest.h) {
			out[id] = {
				x: rest.x,
				y: rest.y,
				w: rest.w / 2,
				h: rest.h
			};
			rest = {
				x: rest.x + rest.w / 2,
				y: rest.y,
				w: rest.w / 2,
				h: rest.h
			};
		} else {
			out[id] = {
				x: rest.x,
				y: rest.y,
				w: rest.w,
				h: rest.h / 2
			};
			rest = {
				x: rest.x,
				y: rest.y + rest.h / 2,
				w: rest.w,
				h: rest.h / 2
			};
		}
	});
	return out;
}
/** niri / PaperWM strip: full-height columns, each `weight` × half the frame wide. The strip may run past the frame. */
function columns(ids, r, ws) {
	const out = {};
	let x = r.x;
	for (const id of ids) {
		const w = r.w / 2 * weight(ws, id);
		out[id] = {
			x,
			y: r.y,
			w,
			h: r.h
		};
		x += w;
	}
	return out;
}
function grid$1(ids, r) {
	const cols = Math.ceil(Math.sqrt(ids.length * (r.w / r.h)));
	const c = Math.max(1, Math.min(cols, ids.length));
	const rows = Math.ceil(ids.length / c);
	const out = {};
	ids.forEach((id, i) => {
		out[id] = {
			x: r.x + i % c * (r.w / c),
			y: r.y + Math.floor(i / c) * (r.h / rows),
			w: r.w / c,
			h: r.h / rows
		};
	});
	return out;
}
/** Default rect for a floating window that has none: a cascade inside the frame. */
function floatDefault(r, n) {
	const w = r.w * .5, h = r.h * .55;
	const o = n % 6 * 36;
	return {
		x: r.x + r.w * .1 + o,
		y: r.y + r.h * .1 + o,
		w,
		h
	};
}
function tiledIds(ws) {
	return ws.order.filter((id) => !ws.floating[id]);
}
var groupOf = (ws, id) => ws.groups.find((g) => g.members.includes(id));
var hiddenInGroups = (ws) => new Set(ws.groups.flatMap((g) => g.members.filter((m) => m !== g.active)));
/**
* Resolve a workspace to window rects in world coordinates. Pure: same workspace in, same placements out.
* Floating windows come last so they draw above the tiles.
*/
function place(ws, layoutOverride) {
	const covered = hiddenInGroups(ws);
	const ids = ws.layout === "floating" && !layoutOverride ? [] : tiledIds(ws).filter((id) => !covered.has(id));
	const layout = layoutOverride ?? ws.layout;
	const frame = ws.frame;
	const body = {
		x: frame.x,
		y: frame.y + 28,
		w: frame.w,
		h: frame.h - 28
	};
	const out = [];
	if (layout === "tabbed" || layout === "stacked") {
		const focus = ws.focus && ids.includes(ws.focus) ? ws.focus : ids[0];
		const n = ids.length;
		let y = body.y;
		ids.forEach((id, index) => {
			const active = id === focus;
			if (layout === "tabbed") out.push({
				id,
				rect: inset({
					x: body.x,
					y: body.y + 28,
					w: body.w,
					h: body.h - 28
				}, 12),
				visible: active,
				tab: {
					index,
					count: n
				}
			});
			else {
				const h = active ? body.h - (n - 1) * 28 : 28;
				out.push({
					id,
					rect: inset({
						x: body.x,
						y,
						w: body.w,
						h
					}, active ? 12 : 2),
					visible: true,
					tab: {
						index,
						count: n
					},
					titlebarOnly: !active
				});
				y += h;
			}
		});
	} else if (ids.length) {
		const rects = layout === "master-stack" ? masterStack(ids, body, ws) : layout === "dwindle" ? dwindle(ids, body) : layout === "columns" ? columns(ids, body, ws) : layout === "grid" ? grid$1(ids, body) : {};
		for (const id of ids) out.push({
			id,
			rect: inset(rects[id] ?? body, 12),
			visible: true
		});
	}
	for (const g of ws.groups) {
		const head = out.find((p) => p.id === g.active);
		if (!head) continue;
		head.group = {
			index: g.members.indexOf(g.active),
			count: g.members.length
		};
		g.members.forEach((m, index) => {
			if (m !== g.active) out.push({
				id: m,
				rect: head.rect,
				visible: false,
				group: {
					index,
					count: g.members.length
				}
			});
		});
	}
	let n = 0;
	for (const id of ws.order) {
		const explicit = ws.floating[id];
		if (explicit) out.push({
			id,
			rect: explicit,
			visible: true
		});
		else if (ws.layout === "floating" && !layoutOverride) out.push({
			id,
			rect: floatDefault(body, n++),
			visible: true
		});
	}
	return out;
}
/** Bounds of everything a workspace draws, including a columns strip that runs past its frame. */
function bounds(ws) {
	let { x, y, w, h } = ws.frame;
	let r = x + w, b = y + h;
	for (const p of place(ws)) {
		x = Math.min(x, p.rect.x);
		y = Math.min(y, p.rect.y);
		r = Math.max(r, p.rect.x + p.rect.w);
		b = Math.max(b, p.rect.y + p.rect.h);
	}
	return {
		x,
		y,
		w: r - x,
		h: b - y
	};
}
// node_modules/@kvnloo/canvas-wm/src/board.ts
var FRAME_W = 1600;
var FRAME_H = 1e3;
/** Slot `i` in the grid workspaces are laid out in on the canvas. */
function frameAt(i) {
	return {
		x: i % 3 * 1760,
		y: Math.floor(i / 3) * 1160,
		w: FRAME_W,
		h: FRAME_H
	};
}
function newWorkspace(id, name, kind, index, layout) {
	return {
		id,
		name,
		kind,
		layout: layout ?? LAYOUT_DEFAULTS_BY_KIND[kind],
		order: [],
		floating: {},
		focus: null,
		ratio: .55,
		masters: 1,
		weights: {},
		frame: frameAt(index),
		groups: []
	};
}
function newBoard(id, name) {
	const ws = newWorkspace("ws1", "1", "free", 0);
	return {
		v: 1,
		id,
		name,
		projects: [],
		windows: {},
		workspaces: [ws],
		active: ws.id,
		camera: {
			x: 0,
			y: 0,
			zoom: 1
		}
	};
}
var activeWorkspace = (b) => b.workspaces.find((w) => w.id === b.active) ?? b.workspaces[0];
var workspaceOf = (b, winId) => b.workspaces.find((w) => w.order.includes(winId));
/** Every placement on the board, by workspace, in world coordinates. */
function resolve(b) {
	return b.workspaces.map((ws) => ({
		ws,
		placements: place(ws)
	}));
}
/** The world rect of everything on the board (for the overview zoom). */
function boardBounds(b) {
	const rs = b.workspaces.map(bounds);
	const x = Math.min(...rs.map((r) => r.x)), y = Math.min(...rs.map((r) => r.y));
	return {
		x,
		y,
		w: Math.max(...rs.map((r) => r.x + r.w)) - x,
		h: Math.max(...rs.map((r) => r.y + r.h)) - y
	};
}
var ZOOM_MIN = .02;
var clampZoom = (z) => Math.min(64, Math.max(ZOOM_MIN, z));
/** Camera that centres `r` in the viewport with `pad` (fraction) of margin. `x,y` is the world point at the viewport's top-left. */
function fitRect(r, vp, pad = .06) {
	const zoom = clampZoom(Math.min(vp.w / (r.w * (1 + pad * 2)), vp.h / (r.h * (1 + pad * 2))));
	return {
		zoom,
		x: r.x + r.w / 2 - vp.w / zoom / 2,
		y: r.y + r.h / 2 - vp.h / zoom / 2
	};
}
/** Zoom by `factor` keeping the world point under screen point (sx, sy) fixed. */
function zoomAt(c, factor, sx, sy) {
	const zoom = clampZoom(c.zoom * factor);
	const wx = c.x + sx / c.zoom, wy = c.y + sy / c.zoom;
	return {
		zoom,
		x: wx - sx / zoom,
		y: wy - sy / zoom
	};
}
var worldToScreen = (c, x, y) => ({
	x: (x - c.x) * c.zoom,
	y: (y - c.y) * c.zoom
});
var screenToWorld = (c, x, y) => ({
	x: c.x + x / c.zoom,
	y: c.y + y / c.zoom
});
/** True when any part of world rect `r` is on screen. */
function onScreen(c, vp, r, margin = 0) {
	const l = (r.x - c.x) * c.zoom, t = (r.y - c.y) * c.zoom;
	return l < vp.w + margin && t < vp.h + margin && l + r.w * c.zoom > -margin && t + r.h * c.zoom > -margin;
}
// node_modules/@kvnloo/canvas-wm/src/commands.ts
var DEFAULT_CTX = { viewport: {
	w: 1440,
	h: 900
} };
var cx = (r) => r.x + r.w / 2;
var cy = (r) => r.y + r.h / 2;
/** The visible window nearest to the focused one in direction `dir`, by geometry. Tabs and stacks step through their members. */
function neighbor(ws, dir) {
	const ps = place(ws).filter((p) => p.visible || p.tab);
	const from = ps.find((p) => p.id === ws.focus);
	if (!from) return ps[0]?.id ?? null;
	if (ws.layout === "tabbed" || ws.layout === "stacked") {
		if (!(ws.layout === "tabbed" ? ["left", "right"] : ["up", "down"]).includes(dir)) return null;
		const ids = ps.map((p) => p.id);
		return ids[ids.indexOf(from.id) + (dir === "left" || dir === "up" ? -1 : 1)] ?? null;
	}
	let best = null, bestScore = 1e400;
	for (const p of ps) {
		if (p.id === from.id) continue;
		const dx = cx(p.rect) - cx(from.rect), dy = cy(p.rect) - cy(from.rect);
		const [main, cross] = dir === "left" ? [-dx, dy] : dir === "right" ? [dx, dy] : dir === "up" ? [-dy, dx] : [dy, dx];
		if (main <= 0) continue;
		const score = main + 2 * Math.abs(cross);
		if (score < bestScore) bestScore = score, best = p.id;
	}
	return best;
}
function wsIndex$1(b, ref) {
	const cur = b.workspaces.findIndex((w) => w.id === b.active);
	const n = b.workspaces.length;
	if (ref === "next") return (cur + 1) % n;
	if (ref === "prev") return (cur - 1 + n) % n;
	if (typeof ref === "number") return Math.min(n, Math.max(1, ref)) - 1;
	return b.workspaces.findIndex((w) => w.id === ref);
}
/** Take `id` out of its group; a group left with one member dissolves. */
function ungroup(w, id) {
	const groups = w.groups.map((g) => g.members.includes(id) ? {
		...g,
		members: g.members.filter((m) => m !== id),
		active: g.active === id ? g.members.find((m) => m !== id) : g.active
	} : g).filter((g) => g.members.length > 1);
	return {
		...w,
		groups
	};
}
var mapWs = (b, id, f) => ({
	...b,
	workspaces: b.workspaces.map((w) => w.id === id ? f(w) : w)
});
function reduce(b, c, ctx = DEFAULT_CTX) {
	const ws = activeWorkspace(b);
	switch (c.t) {
		case "focus": {
			const next = typeof c.to === "object" ? c.to.id : c.to === "next" || c.to === "prev" ? (() => {
				const t = ws.order;
				return t[(t.indexOf(ws.focus ?? "") + (c.to === "next" ? 1 : -1) + t.length) % t.length] ?? null;
			})() : neighbor(ws, c.to);
			if (!next) return b;
			const owner = workspaceOf(b, next);
			if (!owner) return b;
			return {
				...mapWs(b, owner.id, (w) => ({
					...w,
					focus: next,
					groups: w.groups.map((g) => g.members.includes(next) ? {
						...g,
						active: next
					} : g)
				})),
				active: owner.id
			};
		}
		case "move": {
			const to = neighbor(ws, c.dir);
			if (!ws.focus || !to) return b;
			const order = [...ws.order];
			const i = order.indexOf(ws.focus), j = order.indexOf(to);
			[order[i], order[j]] = [order[j], order[i]];
			return mapWs(b, ws.id, (w) => ({
				...w,
				order
			}));
		}
		case "promote":
			if (!ws.focus) return b;
			return mapWs(b, ws.id, (w) => ({
				...w,
				order: [ws.focus, ...w.order.filter((id) => id !== ws.focus)]
			}));
		case "resize": {
			if (!ws.focus) return b;
			const by = c.by ?? .05;
			const sign = c.dir === "left" || c.dir === "up" ? -1 : 1;
			const f = ws.focus;
			const float = ws.floating[f];
			if (float) {
				const px = 40 * sign;
				const r = c.dir === "left" || c.dir === "right" ? {
					...float,
					w: Math.max(120, float.w + px)
				} : {
					...float,
					h: Math.max(80, float.h + px)
				};
				return mapWs(b, ws.id, (w) => ({
					...w,
					floating: {
						...w.floating,
						[f]: r
					}
				}));
			}
			const horizontal = c.dir === "left" || c.dir === "right";
			if (ws.layout === "master-stack" && horizontal) return mapWs(b, ws.id, (w) => ({
				...w,
				ratio: Math.min(.85, Math.max(.15, w.ratio + by * sign))
			}));
			const cur = ws.weights[f] ?? 1;
			return mapWs(b, ws.id, (w) => ({
				...w,
				weights: {
					...w.weights,
					[f]: Math.min(4, Math.max(.25, cur + by * 4 * sign))
				}
			}));
		}
		case "open": {
			const target = c.ws ?? b.active;
			if (!b.workspaces.some((w) => w.id === target) || b.windows[c.win.id]) return b;
			return {
				...mapWs(b, target, (w) => ({
					...w,
					order: [...w.order, c.win.id],
					focus: c.win.id
				})),
				windows: {
					...b.windows,
					[c.win.id]: c.win
				},
				active: target
			};
		}
		case "close": {
			const id = c.id ?? ws.focus;
			const owner = id ? workspaceOf(b, id) : void 0;
			if (!id || !owner) return b;
			const { [id]: _w, ...windows } = b.windows;
			return {
				...mapWs(b, owner.id, (w0) => {
					const w = ungroup(w0, id);
					const order = w.order.filter((x) => x !== id);
					const { [id]: _f, ...floating } = w.floating;
					const { [id]: _g, ...weights } = w.weights;
					const i = w.order.indexOf(id);
					return {
						...w,
						order,
						floating,
						weights,
						focus: w.focus === id ? order[Math.min(i, order.length - 1)] ?? null : w.focus
					};
				}),
				windows
			};
		}
		case "toWorkspace": {
			const dest = b.workspaces[wsIndex$1(b, c.ws)];
			const id = ws.focus;
			if (!dest || !id || dest.id === ws.id) return b;
			let n = mapWs(b, ws.id, (w0) => {
				const w = ungroup(w0, id);
				const order = w.order.filter((x) => x !== id);
				const { [id]: _f, ...floating } = w.floating;
				return {
					...w,
					order,
					floating,
					focus: order[0] ?? null
				};
			});
			n = mapWs(n, dest.id, (w) => ({
				...w,
				order: [...w.order, id],
				focus: id
			}));
			return c.follow ? {
				...n,
				active: dest.id
			} : n;
		}
		case "goto": {
			const dest = b.workspaces[wsIndex$1(b, c.ws)];
			return dest && dest.id !== b.active ? {
				...b,
				active: dest.id
			} : b;
		}
		case "newWorkspace": {
			if (b.workspaces.some((w) => w.id === c.id)) return b;
			const w = {
				...newWorkspace(c.id, c.name, c.kind, b.workspaces.length, c.layout),
				project: c.project
			};
			return {
				...b,
				workspaces: [...b.workspaces, w],
				active: w.id
			};
		}
		case "closeWorkspace": {
			const id = c.id ?? b.active;
			const w = b.workspaces.find((x) => x.id === id);
			if (!w || b.workspaces.length === 1 || w.order.length) return b;
			const workspaces = b.workspaces.filter((x) => x.id !== id).map((x, i) => ({
				...x,
				frame: {
					...frameAt(i),
					w: x.frame.w,
					h: x.frame.h
				}
			}));
			return {
				...b,
				workspaces,
				active: b.active === id ? workspaces[0].id : b.active
			};
		}
		case "renameWorkspace": return mapWs(b, c.id ?? b.active, (w) => {
			const { project: _p, ...rest } = w;
			const project = c.project === void 0 ? w.project : c.project ?? void 0;
			return {
				...rest,
				name: c.name,
				kind: c.kind ?? w.kind,
				...project ? { project } : {}
			};
		});
		case "layout": {
			const to = c.to === "next" ? LAYOUTS[(LAYOUTS.indexOf(ws.layout) + 1) % LAYOUTS.length] : c.to;
			return to === ws.layout ? b : mapWs(b, ws.id, (w) => ({
				...w,
				layout: to
			}));
		}
		case "toggleFloat": {
			const f = ws.focus;
			if (!f) return b;
			if (groupOf(ws, f)) return mapWs(b, ws.id, (w) => ungroup(w, f));
			if (ws.floating[f]) return mapWs(b, ws.id, (w) => {
				const { [f]: _r, ...floating } = w.floating;
				return {
					...w,
					floating
				};
			});
			const p = place(ws).find((x) => x.id === f);
			const r = p ? { ...p.rect } : floatDefault(ws.frame, 0);
			r.y = Math.max(r.y, ws.frame.y + 28);
			return mapWs(b, ws.id, (w) => ({
				...w,
				floating: {
					...w.floating,
					[f]: r
				}
			}));
		}
		case "toggleGroup": {
			const f = ws.focus;
			if (!f || ws.floating[f]) return b;
			const g = groupOf(ws, f);
			if (g) return mapWs(b, ws.id, (w) => ({
				...w,
				groups: w.groups.filter((x) => x.id !== g.id)
			}));
			const tiled = ws.order.filter((id) => !ws.floating[id]);
			const i = tiled.indexOf(f);
			const other = tiled.slice(i + 1).concat(tiled.slice(0, i)).find((id) => id !== f);
			if (!other) return b;
			const og = groupOf(ws, other);
			if (og) return mapWs(b, ws.id, (w) => ({
				...w,
				groups: w.groups.map((x) => x.id === og.id ? {
					...x,
					members: [...x.members, f],
					active: f
				} : x)
			}));
			const ng = {
				id: `g-${f}`,
				members: [f, other],
				active: f
			};
			return mapWs(b, ws.id, (w) => ({
				...w,
				groups: [...w.groups, ng]
			}));
		}
		case "cycleGroup": {
			const g = ws.focus ? groupOf(ws, ws.focus) : void 0;
			if (!g) return b;
			const n = g.members.length;
			const next = g.members[(g.members.indexOf(g.active) + (c.by ?? 1) + n) % n];
			return mapWs(b, ws.id, (w) => ({
				...w,
				focus: next,
				groups: w.groups.map((x) => x.id === g.id ? {
					...x,
					active: next
				} : x)
			}));
		}
		case "swap": {
			const owner = workspaceOf(b, c.a);
			if (!owner || c.a === c.b || !owner.order.includes(c.b)) return b;
			const order = [...owner.order];
			const i = order.indexOf(c.a), j = order.indexOf(c.b);
			[order[i], order[j]] = [order[j], order[i]];
			return mapWs(b, owner.id, (w) => ({
				...w,
				order
			}));
		}
		case "floatRect": {
			const owner = workspaceOf(b, c.id);
			if (!owner || !owner.floating[c.id]) return b;
			const rect = {
				x: c.rect.x,
				y: c.rect.y,
				w: Math.max(160, c.rect.w),
				h: Math.max(100, c.rect.h)
			};
			return mapWs(b, owner.id, (w) => ({
				...w,
				floating: {
					...w.floating,
					[c.id]: rect
				}
			}));
		}
		case "project": {
			const rest = b.projects.filter((p) => p.id !== c.id);
			return {
				...b,
				projects: [...rest, {
					id: c.id,
					name: c.name,
					...c.repo ? { repo: c.repo } : {}
				}]
			};
		}
		case "camera": return {
			...b,
			camera: c.cam
		};
		case "pan": return {
			...b,
			camera: {
				...b.camera,
				x: b.camera.x + c.dx / b.camera.zoom,
				y: b.camera.y + c.dy / b.camera.zoom
			}
		};
		case "zoom": {
			const at = c.at ?? {
				x: ctx.viewport.w / 2,
				y: ctx.viewport.h / 2
			};
			return {
				...b,
				camera: zoomAt(b.camera, c.factor, at.x, at.y)
			};
		}
		case "view": {
			if (c.to === "overview") return {
				...b,
				camera: fitRect(boardBounds(b), ctx.viewport, .04)
			};
			if (c.to === "workspace") return {
				...b,
				camera: fitRect(bounds(ws), ctx.viewport)
			};
			const p = place(ws).find((x) => x.id === ws.focus);
			return p ? {
				...b,
				camera: fitRect(p.rect, ctx.viewport, .03)
			} : b;
		}
	}
}
/** Apply several commands in order. */
var run = (b, cs, ctx) => cs.reduce((acc, c) => reduce(acc, c, ctx), b);
// node_modules/@kvnloo/canvas-wm/src/keys.ts
var NAMED = {
	ArrowLeft: "left",
	ArrowRight: "right",
	ArrowUp: "up",
	ArrowDown: "down",
	Enter: "enter",
	Space: "space",
	Tab: "tab",
	Minus: "-",
	Equal: "=",
	BracketLeft: "[",
	BracketRight: "]",
	Escape: "esc",
	Backquote: "`"
};
/** `Alt+Shift+KeyH` → `alt+shift+h`. Uses the physical key (`code`), so Alt on macOS (which rewrites `key`) works. */
function chord(e) {
	const k = NAMED[e.code] ?? (/^Key[A-Z]$/.test(e.code) ? e.code.slice(3).toLowerCase() : /^Digit\d$/.test(e.code) ? e.code.slice(5) : null);
	if (!k) return null;
	return [
		e.meta && "meta",
		e.ctrl && "ctrl",
		e.alt && "alt",
		e.shift && "shift",
		k
	].filter(Boolean).join("+");
}
/** Normalise a spec like `Shift+Alt+H` into the form `chord` produces. Throws on a spec with no key. */
function parseChord(spec) {
	const parts = spec.toLowerCase().split("+").map((s) => s.trim()).filter(Boolean);
	const key = parts.filter((p) => ![
		"meta",
		"ctrl",
		"alt",
		"shift"
	].includes(p));
	if (key.length !== 1) throw new Error(`bad chord: ${spec}`);
	return [
		"meta",
		"ctrl",
		"alt",
		"shift"
	].filter((m) => parts.includes(m)).concat(key).join("+");
}
var VIM = [
	["h", "left"],
	["j", "down"],
	["k", "up"],
	["l", "right"]
];
var ARROWS = [
	"left",
	"right",
	"up",
	"down"
];
/** i3 / Hyprland muscle memory with Alt as the mod key (the browser keeps Super). */
function defaultKeymap() {
	const m = {};
	for (const [k, d] of [...VIM, ...ARROWS.map((a) => [a, a])]) {
		m[`alt+${k}`] = {
			t: "focus",
			to: d
		};
		m[`alt+shift+${k}`] = {
			t: "move",
			dir: d
		};
		m[`alt+ctrl+${k}`] = {
			t: "resize",
			dir: d
		};
	}
	for (let i = 1; i <= 9; i++) {
		m[`alt+${i}`] = {
			t: "goto",
			ws: i
		};
		m[`alt+shift+${i}`] = {
			t: "toWorkspace",
			ws: i
		};
	}
	Object.assign(m, {
		"alt+tab": {
			t: "focus",
			to: "next"
		},
		"alt+shift+tab": {
			t: "focus",
			to: "prev"
		},
		"alt+enter": { t: "promote" },
		"alt+t": {
			t: "layout",
			to: "next"
		},
		"alt+shift+space": { t: "toggleFloat" },
		"alt+shift+q": { t: "close" },
		"alt+]": {
			t: "goto",
			ws: "next"
		},
		"alt+[": {
			t: "goto",
			ws: "prev"
		},
		"alt+f": {
			t: "view",
			to: "window"
		},
		"alt+w": {
			t: "view",
			to: "workspace"
		},
		"alt+g": { t: "toggleGroup" },
		"alt+shift+]": {
			t: "cycleGroup",
			by: 1
		},
		"alt+shift+[": {
			t: "cycleGroup",
			by: -1
		},
		"alt+o": {
			t: "view",
			to: "overview"
		},
		"alt+=": {
			t: "zoom",
			factor: 1.25
		},
		"alt+-": {
			t: "zoom",
			factor: .8
		}
	});
	return m;
}
/** Merge user overrides over the defaults. A `null` removes a default. Specs are normalised. */
function keymap(overrides = {}) {
	const m = defaultKeymap();
	for (const [spec, cmd] of Object.entries(overrides)) {
		const k = parseChord(spec);
		if (cmd === null) delete m[k];
		else m[k] = cmd;
	}
	return m;
}
var bind = (km, e) => {
	const c = chord(e);
	return c ? km[c] ?? null : null;
};
// node_modules/@kvnloo/canvas-wm/src/serialize.ts
/** Canonical JSON: keys sorted, so equal boards give equal bytes and "identical state" is a string compare. */
function serialize(b) {
	const sort = (v) => Array.isArray(v) ? v.map(sort) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sort(v[k])])) : v;
	return JSON.stringify(sort(b));
}
var fail = (m) => {
	throw new Error(`board: ${m}`);
};
var isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
var str = (v, w) => typeof v === "string" && v ? v : fail(`${w} must be a non-empty string`);
var num = (v, w) => typeof v === "number" && Number.isFinite(v) ? v : fail(`${w} must be a finite number`);
var oneOf = (v, set, w) => set.includes(v) ? v : fail(`${w} must be one of ${set.join("|")}`);
function rect(v, w) {
	if (!isObj(v)) return fail(`${w} must be a rect`);
	return {
		x: num(v.x, `${w}.x`),
		y: num(v.y, `${w}.y`),
		w: num(v.w, `${w}.w`),
		h: num(v.h, `${w}.h`)
	};
}
function win(v, id) {
	if (!isObj(v)) return fail(`window ${id} must be an object`);
	const out = {
		id: str(v.id, "window.id"),
		kind: oneOf(v.kind, WINDOW_KINDS, "window.kind"),
		title: typeof v.title === "string" ? v.title : ""
	};
	if (out.id !== id) fail(`window key ${id} != id ${out.id}`);
	if (typeof v.src === "string") out.src = v.src;
	if (isObj(v.props)) out.props = Object.fromEntries(Object.entries(v.props).filter(([, x]) => [
		"string",
		"number",
		"boolean"
	].includes(typeof x)));
	return out;
}
function workspace(v, windows) {
	if (!isObj(v)) return fail("workspace must be an object");
	const id = str(v.id, "workspace.id");
	const order = Array.isArray(v.order) ? v.order.map((x) => str(x, "order[]")) : fail(`${id}.order must be an array`);
	for (const w of order) if (!windows[w]) fail(`workspace ${id} lists unknown window ${w}`);
	const floating = {};
	if (isObj(v.floating)) {
		for (const [k, r] of Object.entries(v.floating)) if (order.includes(k)) floating[k] = rect(r, `${id}.floating.${k}`);
	}
	const weights = {};
	if (isObj(v.weights)) {
		for (const [k, n] of Object.entries(v.weights)) if (order.includes(k)) weights[k] = num(n, `${id}.weights.${k}`);
	}
	const focus = typeof v.focus === "string" && order.includes(v.focus) ? v.focus : order[0] ?? null;
	return {
		id,
		groups: Array.isArray(v.groups) ? v.groups.filter(isObj).map((g) => {
			const members = Array.isArray(g.members) ? g.members.filter((m) => typeof m === "string" && order.includes(m) && !floating[m]) : [];
			return {
				id: str(g.id, `${id}.groups.id`),
				members,
				active: typeof g.active === "string" && members.includes(g.active) ? g.active : members[0]
			};
		}).filter((g) => g.members.length > 1) : [],
		name: typeof v.name === "string" ? v.name : id,
		kind: oneOf(v.kind, WORKSPACE_KINDS, `${id}.kind`),
		...typeof v.project === "string" ? { project: v.project } : {},
		layout: oneOf(v.layout, LAYOUTS, `${id}.layout`),
		order,
		floating,
		focus,
		weights,
		ratio: Math.min(.85, Math.max(.15, num(v.ratio, `${id}.ratio`))),
		masters: Math.max(1, Math.floor(num(v.masters, `${id}.masters`))),
		frame: rect(v.frame, `${id}.frame`)
	};
}
/** Parse and validate untrusted JSON into a Board. Throws a readable error on bad input. */
function restore(text) {
	let raw;
	try {
		raw = JSON.parse(text);
	} catch {
		return fail("not JSON");
	}
	if (!isObj(raw) || raw.v !== 1) return fail("unsupported version");
	if (!isObj(raw.windows)) return fail("windows must be an object");
	const windows = Object.fromEntries(Object.entries(raw.windows).map(([id, w]) => [id, win(w, id)]));
	const workspaces = Array.isArray(raw.workspaces) ? raw.workspaces.map((w) => workspace(w, windows)) : fail("workspaces must be an array");
	if (!workspaces.length) fail("a board needs at least one workspace");
	const owned = new Set(workspaces.flatMap((w) => w.order));
	for (const id of Object.keys(windows)) if (!owned.has(id)) fail(`window ${id} is in no workspace`);
	const cam = isObj(raw.camera) ? raw.camera : fail("camera missing");
	const active = workspaces.some((w) => w.id === raw.active) ? raw.active : workspaces[0].id;
	const projects = Array.isArray(raw.projects) ? raw.projects.filter(isObj).map((p) => ({
		id: str(p.id, "project.id"),
		name: str(p.name, "project.name"),
		...typeof p.repo === "string" ? { repo: p.repo } : {}
	})) : [];
	return {
		v: 1,
		id: str(raw.id, "id"),
		name: typeof raw.name === "string" ? raw.name : "board",
		projects,
		windows,
		workspaces,
		active,
		camera: {
			x: num(cam.x, "camera.x"),
			y: num(cam.y, "camera.y"),
			zoom: num(cam.zoom, "camera.zoom")
		}
	};
}
// src/desk/pyramid.ts
var grid = (w, h, ts) => ({
	cols: Math.ceil(w / ts),
	rows: Math.ceil(h / ts)
});
/** Standard DZI. `xml` is the .dzi file; `base` is the tile directory (`…/sheet_files/`). */
function parseDzi(xml, base) {
	const attr = (tag, name) => new RegExp(`<${tag}\\b[^>]*\\b${name}="([^"]+)"`).exec(xml)?.[1];
	const tileSize = Number(attr("Image", "TileSize"));
	const overlap = Number(attr("Image", "Overlap") ?? 0);
	const format = attr("Image", "Format") ?? "jpg";
	const width = Number(attr("Size", "Width"));
	const height = Number(attr("Size", "Height"));
	if (![
		tileSize,
		width,
		height
	].every((n) => Number.isFinite(n) && n > 0)) throw new Error("not a DZI document");
	const max = Math.ceil(Math.log2(Math.max(width, height)));
	const levels = [];
	for (let n = 0; n <= max; n++) {
		const s = 2 ** (n - max);
		const w = Math.max(1, Math.ceil(width * s)), h = Math.max(1, Math.ceil(height * s));
		levels.push({
			i: n,
			n,
			w,
			h,
			...grid(w, h, tileSize)
		});
	}
	return {
		width,
		height,
		tileSize,
		overlap,
		format,
		levels,
		base: base.endsWith("/") ? base : base + "/"
	};
}
/** quackles-assets `source.dzi` (JSON despite the name). */
function parseQuackles(json, base) {
	const j = JSON.parse(json);
	if (!j.tileSize || !j.size || !Array.isArray(j.levels)) throw new Error("not a quackles pyramid");
	const levels = [...j.levels].sort((a, b) => b.level - a.level).map((l, i) => ({
		i,
		n: l.level,
		w: l.size[0],
		h: l.size[1],
		...grid(l.size[0], l.size[1], j.tileSize)
	}));
	return {
		width: j.size[0],
		height: j.size[1],
		tileSize: j.tileSize,
		overlap: j.overlap ?? 0,
		format: j.format,
		levels,
		base: base.endsWith("/") ? base : base + "/"
	};
}
/** Either format, by sniffing. `base` is the tile directory. */
function parsePyramid(text, base) {
	return text.trimStart().startsWith("{") ? parseQuackles(text, base) : parseDzi(text, base);
}
var tileUrl = (p, l, col, row) => `${p.base}${l.n}/${col}_${row}.${p.format}`;
/** The image box inside a window rect (screen px): contain-fit, centred. */
function fitImage(p, win) {
	const s = Math.min(win.w / p.width, win.h / p.height);
	const w = p.width * s, h = p.height * s;
	return {
		x: win.x + (win.w - w) / 2,
		y: win.y + (win.h - h) / 2,
		w,
		h
	};
}
/** Coarsest level that still has at least one level pixel per device pixel; the finest if none does. */
function levelFor(p, onScreenW, dpr = 1) {
	const need = onScreenW * dpr;
	return p.levels.find((l) => l.w >= need) ?? p.levels[p.levels.length - 1];
}
/**
* Tiles of `level` that intersect `clip` (screen px), with their draw rectangles.
* `img` is where the whole image sits on screen. With overlap, a tile bitmap carries `overlap` extra px on its
* inner edges; the source rect skips them so adjacent tiles butt exactly.
*/
function visibleTiles(p, level, img, clip) {
	const k = img.w / level.w;
	const ts = p.tileSize, ov = p.overlap;
	const c0 = Math.max(0, Math.floor((clip.x - img.x) / k / ts));
	const c1 = Math.min(level.cols - 1, Math.floor((clip.x + clip.w - img.x) / k / ts));
	const r0 = Math.max(0, Math.floor((clip.y - img.y) / k / ts));
	const r1 = Math.min(level.rows - 1, Math.floor((clip.y + clip.h - img.y) / k / ts));
	const out = [];
	for (let row = r0; row <= r1; row++) for (let col = c0; col <= c1; col++) {
		const x0 = col * ts, y0 = row * ts;
		const x1 = Math.min(level.w, x0 + ts), y1 = Math.min(level.h, y0 + ts);
		const sx = col > 0 ? ov : 0, sy = row > 0 ? ov : 0;
		const url = tileUrl(p, level, col, row);
		out.push({
			key: url,
			url,
			level,
			col,
			row,
			sx,
			sy,
			sw: x1 - x0,
			sh: y1 - y0,
			dx: img.x + x0 * k,
			dy: img.y + y0 * k,
			dw: (x1 - x0) * k,
			dh: (y1 - y0) * k
		});
	}
	return out;
}
// src/desk/tiles.ts
/** Decoded-tile cache budget. A 512 px tile is 1 MB decoded; the budget is what bounds memory, not the image size. */
var BUDGET = 0xc000000;
var MAX_INFLIGHT = 8;
/**
* Streams tiles for any number of pyramids into one LRU. Requests are replaced every frame (`want`), so a tile
* the camera has already left never costs a fetch, and the full image is never loaded.
*/
var TileCache = class {
	cache = /* @__PURE__ */ new Map();
	inflight = /* @__PURE__ */ new Map();
	queue = [];
	dead = /* @__PURE__ */ new Set();
	bytes = 0;
	tick = 0;
	/** Set by the owner: called when a tile lands, so the canvas can repaint. */
	onTile = () => {};
	/** Counters for the perf receipt. */
	stats = {
		fetched: 0,
		failed: 0,
		evicted: 0
	};
	get(url) {
		const e = this.cache.get(url);
		if (e) e.used = ++this.tick;
		return e?.bmp;
	}
	get size() {
		return this.cache.size;
	}
	get resident() {
		return this.bytes;
	}
	/** The tiles to have, most important first. Anything queued but not listed is dropped; in-flight ones the camera left are aborted. */
	want(urls) {
		const set = new Set(urls);
		this.queue = urls.filter((u) => !this.cache.has(u) && !this.inflight.has(u) && !this.dead.has(u));
		for (const [u, c] of this.inflight) if (!set.has(u)) c.abort(), this.inflight.delete(u);
		this.pump();
	}
	pump() {
		while (this.inflight.size < MAX_INFLIGHT && this.queue.length) {
			const url = this.queue.shift();
			const ac = new AbortController();
			this.inflight.set(url, ac);
			fetch(url, { signal: ac.signal }).then((r) => r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))).then((b) => createImageBitmap(b)).then((bmp) => {
				this.inflight.delete(url);
				const bytes = bmp.width * bmp.height * 4;
				this.cache.set(url, {
					bmp,
					bytes,
					used: ++this.tick
				});
				this.bytes += bytes;
				this.stats.fetched++;
				this.evict();
				this.onTile();
				this.pump();
			}).catch((e) => {
				this.inflight.delete(url);
				if (e?.name !== "AbortError") {
					this.dead.add(url);
					this.stats.failed++;
				}
				this.pump();
			});
		}
	}
	evict() {
		if (this.bytes <= BUDGET) return;
		const byAge = [...this.cache.entries()].sort((a, b) => a[1].used - b[1].used);
		for (const [u, e] of byAge) {
			if (this.bytes <= BUDGET * .8) break;
			e.bmp.close();
			this.cache.delete(u);
			this.bytes -= e.bytes;
			this.stats.evicted++;
		}
	}
};
/** Load a pyramid descriptor (`…/sheet.dzi` or quackles `source.dzi`); the tile directory is derived from the URL. */
async function loadPyramid(url) {
	const r = await fetch(url);
	if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
	const text = await r.text();
	const dir = url.replace(/[?#].*$/, "");
	return parsePyramid(text, text.trimStart().startsWith("{") ? dir.replace(/\/[^/]*$/, "") : dir.replace(/\.dzi$/, "_files"));
}
/**
* Paint every job into one canvas. Coarse levels first so a missing fine tile shows blur, never a hole.
* Returns the tile urls it wants fetched (visible, at the right level, most useful first) and a count of what it drew.
*/
function paint(ctx, cache, jobs, dpr) {
	const want = [];
	let drawn = 0, missing = 0;
	for (const job of jobs) {
		const { pyramid: p, rect } = job;
		const clip = intersect(rect, job.clip);
		if (!clip) continue;
		const img = fitImage(p, rect);
		const target = levelFor(p, img.w, dpr);
		const floor = Math.max(0, target.i - 3);
		ctx.save();
		ctx.beginPath();
		ctx.rect(clip.x, clip.y, clip.w, clip.h);
		ctx.clip();
		ctx.imageSmoothingEnabled = true;
		ctx.imageSmoothingQuality = "medium";
		for (let i = floor; i <= target.i; i++) {
			const l = p.levels[i];
			if (l.w < 2 && i < target.i) continue;
			for (const t of visibleTiles(p, l, img, clip)) {
				const bmp = cache.get(t.url);
				if (bmp) {
					draw(ctx, bmp, t);
					drawn++;
				} else if (i === target.i) {
					want.push(t.url);
					missing++;
				} else if (i === floor) want.push(t.url);
			}
		}
		ctx.restore();
	}
	return {
		want: [...new Set(want)],
		drawn,
		missing
	};
}
function draw(ctx, bmp, t) {
	ctx.drawImage(bmp, t.sx, t.sy, t.sw, t.sh, t.dx, t.dy, t.dw + .5, t.dh + .5);
}
function intersect(a, b) {
	const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y);
	const r = Math.min(a.x + a.w, b.x + b.w), bt = Math.min(a.y + a.h, b.y + b.h);
	return r > x && bt > y ? {
		x,
		y,
		w: r - x,
		h: bt - y
	} : null;
}
// src/desk/seeds.ts
/** Where the private Dirt-to-AI pyramids are served from: `bin/ripple-review --assets dirt-to-ai=<clone of kvnloo/dirt-to-ai-assets>`. */
var DIRT_STYLES = [
	"A",
	"B",
	"C",
	"D",
	"E"
];
var PAGES = "https://kvnloo.github.io/quackles-assets";
var QUACKLES = [
	"blue",
	"dark",
	"day",
	"night",
	"white",
	"mushroom"
];
var dzi = (id, title, src) => ({
	id,
	kind: "dzi",
	title,
	src
});
var open = (win) => ({
	t: "open",
	win
});
/** The first deliverable: the five Dirt-to-AI style sheets as one tiled workspace, plus a notes workspace. */
function dirtToAi() {
	let b = newBoard("dirt-to-ai", "Dirt to AI");
	b = run(b, [
		{
			t: "renameWorkspace",
			name: "style sheets",
			kind: "review"
		},
		{
			t: "layout",
			to: "grid"
		},
		...DIRT_STYLES.map((s) => open(dzi(`style-${s}`, `Style ${s}`, `/tiles/dirt-to-ai/styles/${s}/sheet.dzi`))),
		{
			t: "newWorkspace",
			id: "ws-notes",
			name: "process",
			kind: "research",
			layout: "master-stack"
		},
		open({
			id: "note-1",
			kind: "note",
			title: "Round 0",
			props: { text: "Five style sheets, 7524x5016 each (37.7 MP, native 1254 px cells). DZI WebP pyramids, tile 254, overlap 1. Zoom into any sheet: only the tiles on screen are loaded." }
		}),
		open({
			id: "repo-assets",
			kind: "repo",
			title: "dirt-to-ai-assets",
			src: "kvnloo/dirt-to-ai-assets"
		}),
		open({
			id: "repo-artifacts",
			kind: "repo",
			title: "dirt-to-ai-artifacts",
			src: "kvnloo/dirt-to-ai-artifacts"
		}),
		{
			t: "goto",
			ws: 1
		},
		{
			t: "focus",
			to: { id: "style-A" }
		},
		{
			t: "view",
			to: "workspace"
		}
	]);
	return {
		...b,
		projects: [{
			id: "dirt-to-ai",
			name: "Dirt to AI",
			repo: "kvnloo/dirt-to-ai-assets"
		}]
	};
}
/** Fallback demo while a private pyramid is not available: quackles-assets' 1 GP pyramids (25820x38730), straight from Pages. */
function quackles() {
	let b = newBoard("quackles", "Quackles");
	b = run(b, [
		{
			t: "renameWorkspace",
			name: "1 GP",
			kind: "media"
		},
		{
			t: "layout",
			to: "grid"
		},
		...QUACKLES.map((v) => open(dzi(`q-${v}`, `Quackles ${v}`, `${PAGES}/${v}/p0000000/gp/source.dzi`))),
		{
			t: "view",
			to: "workspace"
		}
	]);
	return b;
}
/** Perf board: five 1-gigapixel pyramids (5 GP) and one 8K video in one grid. */
function perf(video = "/tiles/perf/8k.mp4") {
	let b = newBoard("perf", "Perf: 5 pyramids + 8K");
	b = run(b, [
		{
			t: "renameWorkspace",
			name: "perf",
			kind: "media"
		},
		{
			t: "layout",
			to: "grid"
		},
		...QUACKLES.slice(0, 5).map((v) => open(dzi(`q-${v}`, `Quackles ${v}`, `${PAGES}/${v}/p0000000/gp/source.dzi`))),
		open({
			id: "v8k",
			kind: "video",
			title: "8K 7680x4320",
			src: video,
			props: { poster: `${video}.jpg` }
		}),
		{
			t: "view",
			to: "workspace"
		}
	]);
	return b;
}
/** Same-origin on purpose: `/pretotypes/` is staged next to the desk (scripts/deploy_desk.sh, `--assets pretotypes=<dir>`), so private hosts need no cross-origin cookies. */
var PRETOTYPES = [
	{
		id: "pt-clay",
		p: "clay",
		title: "Pretotype 1: Claymation Diorama"
	},
	{
		id: "pt-atelier",
		p: "atelier",
		title: "Pretotype 2: Tactile Hardware Atelier"
	},
	{
		id: "pt-world",
		p: "world",
		title: "Pretotype 3: Painterly Living World"
	}
];
var pretotypeUrl = (p, speed = 5) => `/pretotypes/?p=${p}&demo=1&speed=${speed}`;
var GLB_SAMPLE = "https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/Duck/glTF-Binary/Duck.glb";
var MD_SAMPLE = "# Spatial desk\n\nA **tiling window manager** on an *infinite canvas*. Boards hold workspaces; each workspace has a layout and a kind.\n\n- `review`: compare and pick\n- `media`: transport and stats\n- `build`: apps and repos\n\n> Alt+O is overview, Alt+Space finds anything.\n\n[ripple](https://github.com/kvnloo/ripple)";
var CODE_SAMPLE = "// the whole model: a board is data\nexport function run(b: Board, cmds: Command[]): Board {\n  return cmds.reduce((acc, c) => reduce(acc, c), b); // no side effects\n}";
/** The featured board: three live game pretotypes in parallel (demo mode, one control strip), the style sheets, and one of every asset kind. */
function pretotypes() {
	let b = newBoard("pretotypes", "Pretotypes");
	b = run(b, [
		{
			t: "renameWorkspace",
			name: "3 live pretotypes",
			kind: "review"
		},
		{
			t: "layout",
			to: "columns"
		},
		...PRETOTYPES.map((x) => open({
			id: x.id,
			kind: "web",
			title: x.title,
			src: pretotypeUrl(x.p),
			props: { demo: true }
		})),
		{
			t: "newWorkspace",
			id: "ws-sheets",
			name: "style sheets",
			kind: "review",
			layout: "grid"
		},
		...DIRT_STYLES.map((s) => open(dzi(`style-${s}`, `Style ${s}`, `/tiles/dirt-to-ai/styles/${s}/sheet.dzi`))),
		{
			t: "newWorkspace",
			id: "ws-media",
			name: "all media & apps",
			kind: "media",
			layout: "grid"
		},
		open({
			id: "m-glb",
			kind: "glb",
			title: "3D (GLB)",
			src: GLB_SAMPLE
		}),
		open({
			id: "m-md",
			kind: "markdown",
			title: "Markdown",
			props: { text: MD_SAMPLE }
		}),
		open({
			id: "m-code",
			kind: "code",
			title: "Code",
			props: {
				text: CODE_SAMPLE,
				lang: "ts"
			}
		}),
		open({
			id: "m-repo",
			kind: "repo",
			title: "kvnloo/ripple",
			src: "kvnloo/ripple"
		}),
		{
			t: "goto",
			ws: 1
		},
		{
			t: "view",
			to: "workspace"
		}
	]);
	const workspaces = b.workspaces.map((w) => w.id === b.workspaces[0].id ? {
		...w,
		weights: Object.fromEntries(PRETOTYPES.map((x) => [x.id, 2 / 3]))
	} : w);
	return {
		...b,
		workspaces,
		projects: [{
			id: "dirt-to-ai",
			name: "Dirt to AI",
			repo: "kvnloo/idle-clicker"
		}]
	};
}
/** Kevin's hyper-personalized live Command HQ: 5 tiling workspaces backed by live T3 Code, Hermes, Kanban, PRs, and Ripple boards. */
function hq() {
	let b = newBoard("hq", "Kevin · Command HQ");
	b = run(b, [
		{
			t: "renameWorkspace",
			name: "Finish Line",
			kind: "build"
		},
		{
			t: "layout",
			to: "master-stack"
		},
		open({
			id: "hq-finish",
			kind: "note",
			title: "Needs You · Finish Line",
			props: { hqView: "finish-line" }
		}),
		open({
			id: "hq-pulse",
			kind: "note",
			title: "Live Pulse Right Now",
			props: { hqView: "pulse" }
		}),
		{
			t: "newWorkspace",
			id: "ws-streams",
			name: "Streams",
			kind: "research",
			layout: "grid"
		},
		open({
			id: "hq-streams",
			kind: "note",
			title: "6 Product Streams",
			props: { hqView: "streams" }
		}),
		{
			t: "newWorkspace",
			id: "ws-chats",
			name: "Chats",
			kind: "research",
			layout: "master-stack"
		},
		open({
			id: "hq-inbox",
			kind: "note",
			title: "Unified T3 + Hermes Feed",
			props: { hqView: "inbox" }
		}),
		open({
			id: "hq-reader",
			kind: "note",
			title: "Live Transcript & Follow-Up",
			props: { hqView: "reader" }
		}),
		{
			t: "newWorkspace",
			id: "ws-shipyard",
			name: "PRs",
			kind: "review",
			layout: "grid"
		},
		open({
			id: "hq-shipyard",
			kind: "note",
			title: "PR Shipyard · Open Across Repos",
			props: { hqView: "shipyard" }
		}),
		{
			t: "newWorkspace",
			id: "ws-boards",
			name: "Boards",
			kind: "media",
			layout: "grid"
		},
		open({
			id: "hq-boards",
			kind: "note",
			title: "Spatial Boards & Captures",
			props: { hqView: "boards" }
		}),
		{
			t: "goto",
			ws: 1
		},
		{
			t: "focus",
			to: { id: "hq-finish" }
		},
		{
			t: "view",
			to: "workspace"
		}
	]);
	return b;
}
var SEEDS = {
	hq,
	pretotypes,
	"dirt-to-ai": dirtToAi,
	quackles,
	perf: () => perf()
};
// src/desk/store.ts
var writeHeaders = {
	"content-type": "application/json",
	"x-ripple": "1"
};
var key = (id) => `ripple.desk.board.${id}`;
var localStore = {
	kind: "local",
	async load(id) {
		try {
			const t = localStorage.getItem(key(id));
			return t ? restore(t) : null;
		} catch {
			return null;
		}
	},
	async save(b) {
		try {
			localStorage.setItem(key(b.id), serialize(b));
		} catch {}
	},
	async list() {
		const out = [];
		try {
			for (let i = 0; i < localStorage.length; i++) {
				const k = localStorage.key(i);
				if (k.startsWith("ripple.desk.board.")) out.push({
					id: k.slice(18),
					name: restore(localStorage.getItem(k)).name
				});
			}
		} catch {}
		return out;
	}
};
var serverStore = {
	kind: "server",
	async load(id) {
		const r = await fetch(`/api/boards/${encodeURIComponent(id)}`);
		if (r.status === 404) return null;
		if (!r.ok) throw new Error(`board ${id}: HTTP ${r.status}`);
		return restore(await r.text());
	},
	async save(b) {
		const r = await fetch(`/api/boards/${encodeURIComponent(b.id)}`, {
			method: "PUT",
			headers: writeHeaders,
			body: serialize(b)
		});
		if (!r.ok) throw new Error(`save ${b.id}: HTTP ${r.status}`);
	},
	async list() {
		const r = await fetch("/api/boards");
		return r.ok ? await r.json() : [];
	}
};
/** The server answers /api/boards as JSON; any other host (static preview) answers HTML or 404. */
async function pickStore() {
	try {
		const r = await fetch("/api/boards");
		if (r.ok && (r.headers.get("content-type") ?? "").includes("json")) return serverStore;
	} catch {}
	return localStore;
}
/**
* `columns` gives each column weight x half the frame, so three unweighted columns run 1.5 frames wide and the third
* sits off-screen. A columns workspace with no weights at all gets 2/n each, so the strip fills its frame exactly.
* Weights the user set are kept.
*/
function fitColumns(b) {
	let changed = false;
	const workspaces = b.workspaces.map((w) => {
		if (w.layout !== "columns" || w.order.length === 0 || w.order.some((id) => w.weights[id] !== void 0)) return w;
		changed = true;
		return {
			...w,
			weights: Object.fromEntries(w.order.map((id) => [id, 2 / w.order.length]))
		};
	});
	return changed ? {
		...b,
		workspaces
	} : b;
}
/** Boards opened from a save: their camera is the user's and is never auto-fitted away. */
var restoredIds = /* @__PURE__ */ new Set();
/** The saved board, or a fresh seed for a known id (saved at once, so the next open is the same board). */
async function openBoard(store, id) {
	const saved = await store.load(id);
	if (saved) {
		restoredIds.add(saved.id);
		return fitColumns(saved);
	}
	const seed = SEEDS[id];
	if (!seed) throw new Error(`no board "${id}"`);
	const b = seed();
	await store.save(b);
	return b;
}
// src/desk/md.tsx
/**
* Markdown and code as React nodes. No HTML string is ever built, so nothing in the source can inject markup:
* text is text, links keep only http(s)/mailto/relative hrefs. A small subset on purpose (what notes and READMEs use).
*/
var SAFE_HREF = /^(https?:|mailto:|#|\/|\.\.?\/)/i;
function inline(src, key = "") {
	const out = [];
	const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\s][^*]*\*)|(\[[^\]]+\]\([^)\s]+\))/g;
	let last = 0, m, n = 0;
	while (m = re.exec(src)) {
		if (m.index > last) out.push(src.slice(last, m.index));
		const t = m[0], k = `${key}${n++}`;
		if (m[1]) out.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: t.slice(1, -1) }, k));
		else if (m[2]) out.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: inline(t.slice(2, -2), k) }, k));
		else if (m[3]) out.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", { children: inline(t.slice(1, -1), k) }, k));
		else {
			const [, label, href] = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(t);
			out.push(SAFE_HREF.test(href) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
				href,
				target: "_blank",
				rel: "noreferrer noopener",
				children: label
			}, k) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: label }, k));
		}
		last = m.index + t.length;
	}
	if (last < src.length) out.push(src.slice(last));
	return out;
}
function Markdown({ text }) {
	const lines = text.replace(/\r\n?/g, "\n").split("\n");
	const blocks = [];
	let i = 0, k = 0;
	while (i < lines.length) {
		const line = lines[i];
		const key = k++;
		const fence = /^```(\w*)/.exec(line);
		if (fence) {
			const body = [];
			for (i++; i < lines.length && !lines[i].startsWith("```"); i++) body.push(lines[i]);
			i++;
			blocks.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", {
				className: "dk-code",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Code, {
					text: body.join("\n"),
					lang: fence[1] || "txt"
				})
			}, key));
			continue;
		}
		const h = /^(#{1,6})\s+(.*)$/.exec(line);
		if (h) {
			const Tag = `h${h[1].length}`;
			blocks.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tag, { children: inline(h[2], `${key}h`) }, key));
			i++;
			continue;
		}
		if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
			blocks.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("hr", {}, key));
			i++;
			continue;
		}
		if (/^>\s?/.test(line)) {
			const q = [];
			for (; i < lines.length && /^>\s?/.test(lines[i]); i++) q.push(lines[i].replace(/^>\s?/, ""));
			blocks.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("blockquote", { children: inline(q.join(" "), `${key}q`) }, key));
			continue;
		}
		const li = /^\s*([-*]|\d+\.)\s+/.exec(line);
		if (li) {
			const ordered = /\d/.test(li[1]);
			const items = [];
			for (; i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i]); i++) items.push(lines[i].replace(/^\s*([-*]|\d+\.)\s+/, ""));
			const kids = items.map((t, j) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: inline(t, `${key}l${j}`) }, j));
			blocks.push(ordered ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", { children: kids }, key) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", { children: kids }, key));
			continue;
		}
		if (!line.trim()) {
			i++;
			continue;
		}
		const p = [];
		for (; i < lines.length && lines[i].trim() && !/^(#{1,6}\s|```|>|\s*([-*]|\d+\.)\s)/.test(lines[i]); i++) p.push(lines[i]);
		blocks.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: inline(p.join(" "), `${key}p`) }, key));
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "dk-md",
		"data-testid": "markdown",
		children: blocks
	});
}
var KEYWORDS = new Set("const let var function return if else for while do switch case break continue new class extends import export from default async await try catch finally throw typeof instanceof in of interface type enum implements public private readonly static void null undefined true false this super def lambda pass with as yield raise global nonlocal and or not is None True False self fn mut pub struct impl use match loop where trait".split(" "));
/** A tokenizer, not a parser: comments, strings, numbers, keywords. Enough to read code in a window. */
function Code({ text, lang }) {
	const re = new RegExp(`(${lang === "py" || lang === "python" || lang === "sh" || lang === "bash" || lang === "yaml" || lang === "yml" || lang === "toml" ? "#.*" : "\\/\\/.*|\\/\\*[\\s\\S]*?\\*\\/"})|("(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'|\`(?:\\\\.|[^\`\\\\])*\`)|(\\b\\d[\\d_.]*\\b)|([A-Za-z_$][\\w$]*)`, "g");
	const out = [];
	let last = 0, m, n = 0;
	while (m = re.exec(text)) {
		if (m.index > last) out.push(text.slice(last, m.index));
		const cls = m[1] ? "c" : m[2] ? "s" : m[3] ? "n" : KEYWORDS.has(m[4]) ? "k" : "";
		out.push(cls ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: `tk-${cls}`,
			children: m[0]
		}, n++) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.Fragment, { children: m[0] }, n++));
		last = m.index + m[0].length;
	}
	if (last < text.length) out.push(text.slice(last));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
		"data-lang": lang,
		children: out
	});
}
var langOf = (src = "", given) => typeof given === "string" && given ? given : (/\.([a-z0-9]+)(?:[?#].*)?$/i.exec(src)?.[1] ?? "txt").toLowerCase();
// src/desk/hq.tsx
var HqCtx = (0, import_react.createContext)(null);
var STREAM_LABELS = {
	all: "All streams",
	elements: "Elements",
	ripple: "Ripple",
	z0live: "z0live & Atlases",
	limitless: "Limitless & Flow",
	director: "Director & Worlds",
	fleet: "Zer0 Fleet & OSS"
};
function fmtAge(min) {
	if (!Number.isFinite(min) || min >= 99999) return "unknown";
	if (min < 1) return "just now";
	if (min < 60) return `${min}m`;
	const h = Math.round(min / 60);
	if (h < 48) return `${h}h`;
	return `${Math.round(h / 24)}d`;
}
function boardHref(boardId) {
	const u = new URL(location.href);
	u.searchParams.set("mode", "desk");
	u.searchParams.set("board", boardId);
	return u.toString();
}
function HqProvider({ active, gotoWorkspace, children }) {
	const [snap, setSnap] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)(null);
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [stream, setStream] = (0, import_react.useState)("all");
	const [selectedChat, setSelectedChat] = (0, import_react.useState)(null);
	const [transcript, setTranscript] = (0, import_react.useState)({
		loading: false,
		messages: []
	});
	const [toast, setToast] = (0, import_react.useState)(null);
	const refresh = (0, import_react.useCallback)(async () => {
		if (!active) return;
		try {
			const r = await fetch("/api/hq/snapshot");
			if (!r.ok) throw new Error(`HTTP ${r.status}`);
			const data = await r.json();
			setSnap(data);
			setError(null);
		} catch (e) {
			setError(e instanceof Error ? e.message : "Could not load live HQ snapshot");
		}
	}, [active]);
	(0, import_react.useEffect)(() => {
		if (!active) return;
		refresh();
		const id = window.setInterval(() => void refresh(), 15e3);
		return () => window.clearInterval(id);
	}, [active, refresh]);
	const selectChat = (0, import_react.useCallback)((c) => {
		setSelectedChat(c);
		setTranscript({
			loading: true,
			messages: []
		});
		const q = new URLSearchParams({
			harness: c.harness,
			id: c.id,
			...c.profile ? { profile: c.profile } : {}
		});
		fetch(`/api/hq/transcript?${q.toString()}`).then(async (r) => {
			const body = await r.json();
			if (!r.ok) throw new Error(body.error ?? `HTTP ${r.status}`);
			setTranscript({
				loading: false,
				messages: body.messages ?? []
			});
		}).catch((e) => setTranscript({
			loading: false,
			error: e instanceof Error ? e.message : "Failed",
			messages: []
		}));
	}, []);
	const runAction = (0, import_react.useCallback)(async (body) => {
		setBusy(true);
		try {
			const r = await fetch("/api/hq/action", {
				method: "POST",
				headers: {
					"content-type": "application/json",
					"x-ripple": "1"
				},
				body: JSON.stringify(body)
			});
			const j = await r.json().catch(() => ({}));
			if (!r.ok || !j.ok) {
				setToast({
					kind: "err",
					text: j.error ?? `Action failed (${r.status})`
				});
				return false;
			}
			setToast({
				kind: "ok",
				text: j.message ?? "Done"
			});
			refresh();
			return true;
		} catch (e) {
			setToast({
				kind: "err",
				text: e instanceof Error ? e.message : "Network error"
			});
			return false;
		} finally {
			setBusy(false);
		}
	}, [refresh]);
	const openBoard = (0, import_react.useCallback)((id) => {
		location.href = boardHref(id);
	}, []);
	const value = (0, import_react.useMemo)(() => ({
		snap,
		error,
		busy,
		stream,
		setStream,
		selectedChat,
		transcript,
		selectChat,
		toast,
		clearToast: () => setToast(null),
		refresh,
		runAction,
		openBoard,
		gotoWorkspace
	}), [
		snap,
		error,
		busy,
		stream,
		selectedChat,
		transcript,
		selectChat,
		toast,
		refresh,
		runAction,
		openBoard,
		gotoWorkspace
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HqCtx.Provider, {
		value,
		children
	});
}
function useHq() {
	const c = (0, import_react.useContext)(HqCtx);
	if (!c) throw new Error("HqView used outside HqProvider");
	return c;
}
function StreamBar() {
	const { stream, setStream, snap } = useHq();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "hq-row",
		role: "group",
		"aria-label": "Filter product stream",
		children: [
			"all",
			"elements",
			"ripple",
			"z0live",
			"limitless",
			"director",
			"fleet"
		].map((k) => {
			const s = snap?.streams.find((x) => x.id === k);
			const badge = s && s.running > 0 ? ` · ${s.running}` : "";
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				className: `hq-chip${stream === k ? " is-on" : ""}`,
				onClick: () => setStream(k),
				children: [STREAM_LABELS[k], badge]
			}, k);
		})
	});
}
function ToastBar() {
	const { toast, clearToast } = useHq();
	if (!toast) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `hq-toast${toast.kind === "err" ? " is-err" : ""}`,
		role: "status",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: toast.text }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			className: "hq-btn",
			onClick: clearToast,
			children: "Dismiss"
		})]
	});
}
function QuickCapture({ defaultStream }) {
	const { runAction, busy } = useHq();
	const [line, setLine] = (0, import_react.useState)("");
	const [target, setTarget] = (0, import_react.useState)("kanban");
	const [board, setBoard] = (0, import_react.useState)("default");
	const [assignee, setAssignee] = (0, import_react.useState)("tek");
	const submit = async (e) => {
		e.preventDefault();
		if (!line.trim()) return;
		if (await runAction({
			kind: "capture",
			line: line.trim(),
			target,
			board,
			assignee,
			stream: defaultStream && defaultStream !== "all" ? defaultStream : void 0
		})) setLine("");
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
		className: "hq-compose",
		onSubmit: submit,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "hq-row",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				className: "hq-input",
				placeholder: "Capture a request, ship task, or unblock note…",
				value: line,
				onChange: (e) => setLine(e.target.value),
				disabled: busy
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "submit",
				className: "hq-btn is-primary",
				disabled: busy || !line.trim(),
				children: target === "kanban" ? "Create Card" : "Queue Note"
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "hq-row",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
				className: "hq-select",
				"aria-label": "Target",
				value: target,
				onChange: (e) => setTarget(e.target.value),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
					value: "kanban",
					children: "Hermes Kanban Card"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
					value: "queue",
					children: "Ripple Agent Queue"
				})]
			}), target === "kanban" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
				className: "hq-select",
				"aria-label": "Board",
				value: board,
				onChange: (e) => setBoard(e.target.value),
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "default",
						children: "board: default"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "z0live",
						children: "board: z0live"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "rsi",
						children: "board: rsi"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "upstream",
						children: "board: upstream"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "gev",
						children: "board: gev"
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
				className: "hq-select",
				"aria-label": "Assignee",
				value: assignee,
				onChange: (e) => setAssignee(e.target.value),
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "tek",
						children: "@tek"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "poteto",
						children: "@poteto"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "director",
						children: "@director"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "matt",
						children: "@matt"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: "pc",
						children: "@pc"
					})
				]
			})] })]
		})]
	});
}
function FinishLineView() {
	const { snap, error, busy, stream, runAction, selectChat, gotoWorkspace, refresh } = useHq();
	const [replyFor, setReplyFor] = (0, import_react.useState)(null);
	const [replyText, setReplyText] = (0, import_react.useState)("");
	if (error) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "hq-pane",
		"data-chrome": true,
		"data-scroll": true,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "hq-toast is-err",
			children: error
		})
	});
	if (!snap) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "hq-pane",
		"data-chrome": true,
		"data-scroll": true,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "hq-empty",
			children: "Loading live Studio state…"
		})
	});
	const d = snap.decidedAction;
	const readyPrs = snap.prs.filter((p) => !p.isDraft && (stream === "all" || p.stream === stream)).slice(0, 6);
	const ownerBlocked = snap.kanban.blocked.filter((c) => c.ownerAction && (stream === "all" || c.stream === stream)).slice(0, 8);
	const waitingChats = snap.hermes.filter((h) => h.waitingOnKevin && (stream === "all" || h.stream === stream)).slice(0, 5);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "hq-pane",
		"data-chrome": true,
		"data-scroll": true,
		"data-testid": "hq-finish-line",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ToastBar, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "hq-hero",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hq-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "hq-kicker",
							children: ["One Decided Next Move · ", STREAM_LABELS[d.stream]]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							className: "hq-chip",
							onClick: () => void refresh(),
							children: ["Refresh · ", fmtAge(0)]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: d.title }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: d.why }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hq-row",
						children: [
							d.kind === "pr" && d.url && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
								className: "hq-btn is-primary",
								href: d.url,
								target: "_blank",
								rel: "noreferrer",
								children: [d.actionLabel, " ↗"]
							}),
							d.kind === "kanban" && d.taskId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "hq-btn is-primary",
								disabled: busy,
								onClick: () => void runAction({
									kind: "kanban_unblock",
									taskId: d.taskId,
									board: d.board ?? "default"
								}),
								children: d.actionLabel
							}),
							d.kind === "chat" && d.sessionId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "hq-btn is-primary",
								onClick: () => {
									selectChat({
										harness: "hermes",
										id: d.sessionId,
										profile: d.profile,
										title: d.title,
										stream: d.stream
									});
									gotoWorkspace?.("ws-chats");
								},
								children: d.actionLabel
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
								className: "hq-btn",
								href: snap.t3BaseUrl,
								target: "_blank",
								rel: "noreferrer",
								children: "Open T3 Code ↗"
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "hq-kpis",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `hq-kpi${snap.summary.runningThreads + snap.summary.runningWorkers > 0 ? " is-ok" : ""}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: snap.summary.runningThreads + snap.summary.runningWorkers }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							"Running now (",
							snap.summary.runningThreads,
							" T3 · ",
							snap.summary.runningWorkers,
							" Hermes)"
						] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `hq-kpi${snap.summary.readyPrs > 0 ? " is-hot" : ""}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: snap.prsFreshness === "unknown" ? "…" : snap.summary.readyPrs }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							"Ready PRs (",
							snap.summary.openPrs,
							" open)"
						] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `hq-kpi${snap.summary.ownerBlockedCards > 0 ? " is-warn" : ""}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: snap.summary.ownerBlockedCards }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							"Blocked on you (",
							snap.summary.blockedCards,
							" total)"
						] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hq-kpi",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: snap.summary.waitingChats }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Chats waiting on reply" })]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(QuickCapture, { defaultStream: stream }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StreamBar, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "hq-sec",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "hq-sec-head",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Ready PRs to Ship" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: snap.prsFreshness === "unknown" ? "polling GitHub…" : `${readyPrs.length} shown` })]
				}), readyPrs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hq-empty",
					children: snap.prsFreshness === "unknown" ? "Fetching open PRs from GitHub (refreshes automatically)…" : "No ready PRs in this stream."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hq-list",
					children: readyPrs.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hq-item",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "hq-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "hq-tag is-gold",
									children: [
										p.repo,
										"#",
										p.number
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "hq-mono",
									children: [
										STREAM_LABELS[p.stream],
										" · ",
										fmtAge(p.ageMin)
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "hq-item-title",
								children: p.title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "hq-row",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									className: "hq-btn is-primary",
									href: p.url,
									target: "_blank",
									rel: "noreferrer",
									children: "Review & Merge ↗"
								})
							})
						]
					}, p.url))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "hq-sec",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "hq-sec-head",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Blocked Cards Needing Your OK" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [ownerBlocked.length, " shown"] })]
				}), ownerBlocked.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hq-empty",
					children: "No owner-blocked cards in this stream."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hq-list",
					children: ownerBlocked.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hq-item",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "hq-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "hq-row",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "hq-tag is-warn",
											children: c.id
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "hq-tag",
											children: ["@", c.assignee]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "hq-tag",
											children: c.board
										}),
										c.priority > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "hq-tag is-gold",
											children: ["P", c.priority]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "hq-mono",
									children: fmtAge(c.ageMin)
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "hq-item-title",
								children: c.title
							}),
							c.reason && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "hq-item-sub",
								children: c.reason
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "hq-row",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "hq-btn is-primary",
									disabled: busy,
									onClick: () => void runAction({
										kind: "kanban_unblock",
										taskId: c.id,
										board: c.board
									}),
									children: "Approve & Unblock"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "hq-btn",
									onClick: () => setReplyFor(replyFor === c.id ? null : c.id),
									children: "Comment"
								})]
							}),
							replyFor === c.id && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "hq-row",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: "hq-input",
									placeholder: `Reply on ${c.id}…`,
									value: replyText,
									onChange: (e) => setReplyText(e.target.value)
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "hq-btn is-primary",
									disabled: busy || !replyText.trim(),
									onClick: async () => {
										if (await runAction({
											kind: "kanban_comment",
											taskId: c.id,
											board: c.board,
											text: replyText.trim()
										})) {
											setReplyText("");
											setReplyFor(null);
										}
									},
									children: "Post"
								})]
							})
						]
					}, `${c.board}:${c.id}`))
				})]
			}),
			waitingChats.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "hq-sec",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "hq-sec-head",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Resurfaced Chats Waiting on You" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: waitingChats.length })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hq-list",
					children: waitingChats.map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hq-item",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "hq-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "hq-tag is-gold",
									children: [
										"@",
										h.profile,
										" · ",
										h.messageCount,
										" msgs"
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "hq-mono",
									children: fmtAge(h.ageMin)
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "hq-item-title",
								children: h.title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "hq-item-sub",
								children: h.lastReply
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "hq-row",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "hq-btn",
									onClick: () => {
										selectChat({
											harness: "hermes",
											id: h.id,
											profile: h.profile,
											title: h.title,
											stream: h.stream
										});
										gotoWorkspace?.("ws-chats");
									},
									children: "Read Transcript"
								})
							})
						]
					}, `${h.profile}:${h.id}`))
				})]
			})
		]
	});
}
function PulseView() {
	const { snap, selectChat, gotoWorkspace } = useHq();
	if (!snap) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "hq-pane",
		"data-chrome": true,
		"data-scroll": true,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "hq-empty",
			children: "Connecting to live pulse…"
		})
	});
	const runningT3 = snap.threads.filter((t) => t.status === "running");
	const liveHermes = snap.hermes.filter((h) => h.live);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "hq-pane",
		"data-chrome": true,
		"data-scroll": true,
		"data-testid": "hq-pulse",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "hq-sec",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "hq-sec-head",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Running T3 Code Threads" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [runningT3.length, " active"] })]
				}), runningT3.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hq-empty",
					children: "No T3 Code threads currently running."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hq-list",
					children: runningT3.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hq-item",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "hq-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "hq-tag is-live",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { className: "hq-dot" }),
										"running · ",
										t.model
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "hq-mono",
									children: STREAM_LABELS[t.stream]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "hq-item-title",
								children: t.title
							}),
							t.lastPreview && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "hq-item-sub",
								children: t.lastPreview
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "hq-row",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									className: "hq-btn is-primary",
									href: t.url,
									target: "_blank",
									rel: "noreferrer",
									children: "Open in T3 ↗"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "hq-btn",
									onClick: () => {
										selectChat({
											harness: "t3",
											id: t.id,
											title: t.title,
											url: t.url,
											stream: t.stream
										});
										gotoWorkspace?.("ws-chats");
									},
									children: "Inspect"
								})]
							})
						]
					}, t.id))
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "hq-sec",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "hq-sec-head",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Running Hermes Workers & Live Sessions" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						snap.kanban.running.length,
						" cards · ",
						liveHermes.length,
						" sessions"
					] })]
				}), snap.kanban.running.length === 0 && liveHermes.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hq-empty",
					children: "No Hermes workers running right now."
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "hq-list",
					children: [snap.kanban.running.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hq-item",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "hq-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "hq-tag is-live",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { className: "hq-dot" }),
									"@",
									c.assignee,
									" · ",
									c.id
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "hq-mono",
								children: [
									c.board,
									" · ",
									fmtAge(c.ageMin)
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "hq-item-title",
							children: c.title
						})]
					}, `${c.board}:${c.id}`)), liveHermes.map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hq-item",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "hq-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "hq-tag is-live",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { className: "hq-dot" }),
									"@",
									h.profile,
									" · ",
									h.messageCount,
									" msgs"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "hq-mono",
								children: fmtAge(h.ageMin)
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "hq-item-title",
							children: h.title
						})]
					}, `${h.profile}:${h.id}`))]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "hq-sec",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "hq-sec-head",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Studio Services & Apps" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						snap.summary.servicesUp,
						"/",
						snap.summary.servicesTotal,
						" up"
					] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hq-svcs",
					children: snap.services.map((s) => {
						const dot = s.status === "up" ? "hq-dot" : s.status === "down" ? "hq-dot is-down" : "hq-dot is-unk";
						const inner = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { className: dot }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: s.name }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: s.detail })] })] });
						return s.url ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
							className: "hq-svc",
							href: s.url,
							target: "_blank",
							rel: "noreferrer",
							children: inner
						}, s.id) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "hq-svc",
							children: inner
						}, s.id);
					})
				})]
			})
		]
	});
}
function StreamsView() {
	const { snap, stream, setStream, openBoard, gotoWorkspace } = useHq();
	if (!snap) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "hq-pane",
		"data-chrome": true,
		"data-scroll": true,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "hq-empty",
			children: "Loading product streams…"
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "hq-pane",
		"data-chrome": true,
		"data-scroll": true,
		"data-testid": "hq-streams",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "hq-between",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "hq-kicker",
				children: "6 Product Streams · Click any stream to cross-filter your desk"
			}), stream !== "all" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				className: "hq-chip is-on",
				onClick: () => setStream("all"),
				children: [
					"Clear filter (",
					STREAM_LABELS[stream],
					") ×"
				]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "hq-grid-3",
			children: snap.streams.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
				className: `hq-stream-card${stream === s.id ? " is-active" : ""}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hq-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", { children: s.name }), s.running > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "hq-tag is-live",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { className: "hq-dot" }),
								s.running,
								" live"
							]
						}) : s.waiting > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "hq-tag is-warn",
							children: [s.waiting, " waiting"]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "hq-tag",
							children: "idle"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "hq-item-sub",
						children: s.tagline
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hq-stream-stats",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: s.threads }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "T3 Chats" })] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("b", { children: [
								s.readyPrs,
								"/",
								s.openPrs
							] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "Ready PRs" })] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: s.ready }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "Ready" })] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: s.blocked }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "Blocked" })] })
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hq-item-sub",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Latest:" }),
							" ",
							s.topItem
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hq-row",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "hq-btn is-primary",
							onClick: () => {
								setStream(s.id);
								gotoWorkspace?.("ws-chats");
							},
							children: "Inspect Stream"
						}), s.boards.map((b) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							className: "hq-chip",
							onClick: () => openBoard(b.id),
							children: [
								"Board: ",
								b.id,
								" ↗"
							]
						}, b.id))]
					})
				]
			}, s.id))
		})]
	});
}
function InboxView() {
	const { snap, stream, selectedChat, selectChat } = useHq();
	const [harness, setHarness] = (0, import_react.useState)("all");
	const [onlyWaiting, setOnlyWaiting] = (0, import_react.useState)(false);
	const [query, setQuery] = (0, import_react.useState)("");
	if (!snap) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "hq-pane",
		"data-chrome": true,
		"data-scroll": true,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "hq-empty",
			children: "Loading chats…"
		})
	});
	const q = query.trim().toLowerCase();
	const rows = [];
	if (harness === "all" || harness === "t3") for (const t of snap.threads) rows.push({
		key: `t3:${t.id}`,
		harness: "t3",
		id: t.id,
		title: t.title,
		preview: t.lastPreview,
		live: t.status === "running",
		waiting: !t.settled && t.status === "completed",
		settled: t.settled,
		badge: `T3 · ${t.status}${t.openPrCount ? ` · ${t.openPrCount} PR` : ""}`,
		ageMin: t.ageMin,
		stream: t.stream,
		url: t.url
	});
	if (harness === "all" || harness === "hermes") for (const h of snap.hermes) rows.push({
		key: `hermes:${h.profile}:${h.id}`,
		harness: "hermes",
		id: h.id,
		profile: h.profile,
		title: h.title,
		preview: h.lastReply || h.lastAsk,
		live: h.live,
		waiting: h.waitingOnKevin,
		settled: false,
		badge: `Hermes · @${h.profile} · ${h.messageCount}m`,
		ageMin: h.ageMin,
		stream: h.stream
	});
	const filtered = rows.filter((r) => stream === "all" || r.stream === stream).filter((r) => !onlyWaiting || r.waiting || r.live).filter((r) => !q || `${r.title} ${r.preview} ${r.badge}`.toLowerCase().includes(q)).sort((a, b) => Number(b.live) - Number(a.live) || a.ageMin - b.ageMin);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "hq-pane",
		"data-chrome": true,
		"data-scroll": true,
		"data-testid": "hq-inbox",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "hq-row",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						className: "hq-input",
						placeholder: "Search T3 threads & Hermes chats…",
						value: query,
						onChange: (e) => setQuery(e.target.value)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: `hq-chip${harness === "all" ? " is-on" : ""}`,
						onClick: () => setHarness("all"),
						children: "All"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: `hq-chip${harness === "t3" ? " is-on" : ""}`,
						onClick: () => setHarness("t3"),
						children: "T3 Code"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: `hq-chip${harness === "hermes" ? " is-on" : ""}`,
						onClick: () => setHarness("hermes"),
						children: "Hermes"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: `hq-chip${onlyWaiting ? " is-on" : ""}`,
						onClick: () => setOnlyWaiting((v) => !v),
						children: "Live / Needs You"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StreamBar, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "hq-list",
				children: filtered.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hq-empty",
					children: "No matching threads or sessions."
				}) : filtered.slice(0, 45).map((r) => {
					const isSel = selectedChat?.id === r.id && selectedChat?.harness === r.harness;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: `hq-item${isSel ? " is-selected" : ""}`,
						onClick: () => selectChat({
							harness: r.harness,
							id: r.id,
							profile: r.profile,
							title: r.title,
							url: r.url,
							stream: r.stream
						}),
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "hq-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "hq-row",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: `hq-tag${r.live ? " is-live" : r.waiting ? " is-gold" : ""}`,
										children: [r.live && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { className: "hq-dot" }), r.badge]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "hq-tag",
										children: STREAM_LABELS[r.stream]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "hq-mono",
									children: fmtAge(r.ageMin)
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "hq-item-title",
								children: r.title
							}),
							r.preview && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "hq-item-sub",
								children: r.preview
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "hq-row",
								children: [r.url && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									className: "hq-btn",
									href: r.url,
									target: "_blank",
									rel: "noreferrer",
									onClick: (e) => e.stopPropagation(),
									children: "Open in T3 ↗"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "hq-btn",
									onClick: (e) => {
										e.stopPropagation();
										selectChat({
											harness: r.harness,
											id: r.id,
											profile: r.profile,
											title: r.title,
											url: r.url,
											stream: r.stream
										});
									},
									children: "Read"
								})]
							})
						]
					}, r.key);
				})
			})
		]
	});
}
function ReaderView() {
	const { selectedChat, transcript, runAction, busy } = useHq();
	const [followUp, setFollowUp] = (0, import_react.useState)("");
	if (!selectedChat) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "hq-pane",
		"data-chrome": true,
		"data-scroll": true,
		"data-testid": "hq-reader",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "hq-empty",
			children: "Select any T3 Code thread or Hermes chat on the left to inspect its live transcript and send a follow-up."
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "hq-pane",
		"data-chrome": true,
		"data-scroll": true,
		"data-testid": "hq-reader",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "hq-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "hq-kicker",
					children: [
						selectedChat.harness === "t3" ? "T3 Code Thread" : `Hermes · @${selectedChat.profile}`,
						" · ",
						STREAM_LABELS[selectedChat.stream]
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hq-item-title",
					children: selectedChat.title
				})] }), selectedChat.url && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
					className: "hq-btn is-primary",
					href: selectedChat.url,
					target: "_blank",
					rel: "noreferrer",
					children: "Open in T3 ↗"
				})]
			}),
			transcript.loading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "hq-empty",
				children: "Reading live messages…"
			}),
			transcript.error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "hq-toast is-err",
				children: transcript.error
			}),
			!transcript.loading && !transcript.error && transcript.messages.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "hq-empty",
				children: "No text turns stored for this session yet."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "hq-msgs",
				children: transcript.messages.map((m, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `hq-msg${m.role === "user" ? " is-user" : ""}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hq-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "hq-tag",
							children: m.role === "user" ? "Kevin" : "Agent"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "hq-mono",
							children: m.timestamp ? m.timestamp.slice(11, 19) : ""
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { children: m.text })]
				}, i))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("form", {
				className: "hq-compose",
				onSubmit: async (e) => {
					e.preventDefault();
					if (!followUp.trim()) return;
					if (await runAction({
						kind: "capture",
						target: "kanban",
						board: "default",
						assignee: selectedChat.profile ?? "tek",
						stream: selectedChat.stream,
						line: `Follow-up on "${selectedChat.title}": ${followUp.trim()}`
					})) setFollowUp("");
				},
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "hq-row",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						className: "hq-input",
						placeholder: "Spawn a follow-up Kanban card for this thread…",
						value: followUp,
						onChange: (e) => setFollowUp(e.target.value)
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "submit",
						className: "hq-btn is-primary",
						disabled: busy || !followUp.trim(),
						children: "Dispatch"
					})]
				})
			})
		]
	});
}
function ShipyardView() {
	const { snap, stream, runAction, busy } = useHq();
	const [draftMode, setDraftMode] = (0, import_react.useState)("all");
	const [copied, setCopied] = (0, import_react.useState)(null);
	if (!snap) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "hq-pane",
		"data-chrome": true,
		"data-scroll": true,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "hq-empty",
			children: "Loading PR shipyard…"
		})
	});
	const list = snap.prs.filter((p) => stream === "all" || p.stream === stream).filter((p) => draftMode === "all" ? true : draftMode === "ready" ? !p.isDraft : p.isDraft);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "hq-pane",
		"data-chrome": true,
		"data-scroll": true,
		"data-testid": "hq-shipyard",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "hq-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "hq-row",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							className: `hq-chip${draftMode === "all" ? " is-on" : ""}`,
							onClick: () => setDraftMode("all"),
							children: [
								"All (",
								snap.prs.length,
								")"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							className: `hq-chip${draftMode === "ready" ? " is-on" : ""}`,
							onClick: () => setDraftMode("ready"),
							children: [
								"Ready (",
								snap.summary.readyPrs,
								")"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							className: `hq-chip${draftMode === "draft" ? " is-on" : ""}`,
							onClick: () => setDraftMode("draft"),
							children: [
								"Drafts (",
								snap.prs.length - snap.summary.readyPrs,
								")"
							]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					className: "hq-btn",
					disabled: busy,
					onClick: () => void runAction({ kind: "refresh_prs" }),
					children: [
						"Refresh PRs (",
						snap.prsFreshness,
						")"
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StreamBar, {}),
			list.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "hq-empty",
				children: snap.prsFreshness === "unknown" ? "Polling GitHub PRs in background…" : "No PRs match this filter."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "hq-list",
				children: list.map((p) => {
					const cmd = `gh pr merge ${p.number} -R ${p.repo} --squash`;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hq-item",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "hq-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "hq-row",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: `hq-tag${p.isDraft ? "" : " is-gold"}`,
										children: [
											p.isDraft ? "DRAFT" : "READY",
											" · ",
											p.repo,
											"#",
											p.number
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "hq-tag",
										children: STREAM_LABELS[p.stream]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "hq-mono",
									children: fmtAge(p.ageMin)
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "hq-item-title",
								children: p.title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "hq-row",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									className: "hq-btn is-primary",
									href: p.url,
									target: "_blank",
									rel: "noreferrer",
									children: "Open PR ↗"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									className: "hq-btn",
									onClick: () => {
										navigator.clipboard?.writeText(cmd);
										setCopied(p.url);
										setTimeout(() => setCopied(null), 1800);
									},
									children: copied === p.url ? "Copied merge cmd ✓" : "Copy merge cmd"
								})]
							})
						]
					}, p.url);
				})
			})
		]
	});
}
function BoardsPortalView() {
	const { snap, openBoard } = useHq();
	if (!snap) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "hq-pane",
		"data-chrome": true,
		"data-scroll": true,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "hq-empty",
			children: "Loading spatial boards…"
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "hq-pane",
		"data-chrome": true,
		"data-scroll": true,
		"data-testid": "hq-boards",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "hq-sec",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "hq-sec-head",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Saved Spatial Boards on This Server" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [snap.boards.length, " boards"] })]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "hq-grid-3",
				children: snap.boards.map((b) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "hq-stream-card",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "hq-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "hq-tag is-gold",
								children: b.id
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "hq-mono",
								children: STREAM_LABELS[b.stream]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", { children: b.name }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "hq-item-sub",
							children: [
								b.workspaces,
								" workspaces · ",
								b.windows,
								" windows"
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "hq-row",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								className: "hq-btn is-primary",
								onClick: () => openBoard(b.id),
								children: "Open Board →"
							})
						})
					]
				}, b.id))
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			className: "hq-sec",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "hq-sec-head",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Recent Captures & Queue" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: snap.recentCaptures.length })]
			}), snap.recentCaptures.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "hq-empty",
				children: "No recent Ripple HQ captures yet."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "hq-list",
				children: snap.recentCaptures.map((c, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "hq-item",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hq-between",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "hq-tag",
							children: [c.target, c.result ? ` · ${c.result}` : ""]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "hq-mono",
							children: c.queuedAt ? c.queuedAt.slice(0, 16).replace("T", " ") : ""
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "hq-item-title",
						children: c.line
					})]
				}, i))
			})]
		})]
	});
}
function HqWindowBody({ view }) {
	switch (view) {
		case "finish-line": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FinishLineView, {});
		case "pulse": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PulseView, {});
		case "streams": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StreamsView, {});
		case "inbox": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InboxView, {});
		case "reader": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReaderView, {});
		case "shipyard": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShipyardView, {});
		case "boards": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BoardsPortalView, {});
	}
}
// src/desk/windows.tsx
<<<<<<<< HEAD:plugin/canvas/assets/boot-DoMyMk5Y.js
var GlbView = (0, import_react.lazy)(() => __vitePreload(() => import("./glb-BqheJKnn.js").then((m) => ({ default: m.GlbView })), __vite__mapDeps([0,1,2,3])));
|||||||| 137d137:plugin/canvas/assets/boot-ZPdH8pGW.js
var GlbView = (0, import_react.lazy)(() => __vitePreload(() => import("./glb-B0d9Xr3_.js").then((m) => ({ default: m.GlbView })), __vite__mapDeps([0,1,2,3])));
========
var GlbView = (0, import_react.lazy)(() => __vitePreload(() => import("./glb-BjqTS1KM.js").then((m) => ({ default: m.GlbView })), __vite__mapDeps([0,1,2,3])));
>>>>>>>> origin/desk/attention-hq-t_9ef2a912:plugin/canvas/assets/boot-xCdAWohR.js
/**
* What a window shows, by kind. `dzi` draws nothing here: its pixels come from the desk's one tile canvas,
* which sits under the window chrome. Everything heavy is lazy or attribute-driven: `<video>` is played and
* paused by the desk's frame loop (only on-screen video plays), iframes load lazily, three.js loads with the first GLB.
* Iframes always take pointer events: a click inside one plays it and, via the window blur the desk listens for,
* focuses its window. A pan or window drag in progress (`.is-dragging` on the desk) shields them.
*/
function WindowBody({ win, src, bus }) {
	const p = win.props ?? {};
	switch (win.kind) {
		case "dzi": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "dk-dzi",
			"data-testid": `dzi-${win.id}`
		});
		case "video": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("video", {
			"data-win": win.id,
			"data-testid": `video-${win.id}`,
			src,
			poster: typeof p.poster === "string" ? withT(p.poster) : void 0,
			muted: true,
			loop: true,
			playsInline: true,
			preload: "metadata",
			disablePictureInPicture: true
		});
		case "image": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
			src,
			alt: win.title,
			loading: "lazy",
			decoding: "async",
			draggable: false
		});
		case "audio": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("audio", {
			src,
			controls: true,
			preload: "none"
		});
		case "pdf":
		case "web": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Frame, {
			win,
			src,
			bus: p.demo ? bus : void 0
		});
		case "glb": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.Suspense, {
			fallback: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "dk-note",
				children: "loading 3D…"
			}),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GlbView, {
				src,
				title: win.title,
				spin: typeof p.spin === "number" ? p.spin : void 0
			})
		});
		case "code": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextBody, {
			src,
			text: typeof p.text === "string" ? p.text : void 0,
			render: (t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", {
				className: "dk-text dk-code",
				"data-scroll": true,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Code, {
					text: t,
					lang: langOf(win.src, p.lang)
				})
			})
		});
		case "markdown": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TextBody, {
			src,
			text: typeof p.text === "string" ? p.text : void 0,
			render: (t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "dk-text",
				"data-scroll": true,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Markdown, { text: t })
			})
		});
		case "repo": return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "dk-repo",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: win.src }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
					href: `https://github.com/${win.src}`,
					target: "_blank",
					rel: "noreferrer",
					children: "open on GitHub"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
					href: `https://github.com/${win.src}/pulls`,
					target: "_blank",
					rel: "noreferrer",
					children: "pull requests"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
					href: `https://github.com/${win.src}/actions`,
					target: "_blank",
					rel: "noreferrer",
					children: "actions"
				})
			]
		});
		case "note":
			if (typeof p.hqView === "string") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HqWindowBody, { view: p.hqView });
			return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "dk-note",
				children: typeof p.text === "string" ? p.text : ""
			});
	}
}
function TextBody({ src, text, render }) {
	const [body, setBody] = (0, import_react.useState)("loading…");
	(0, import_react.useEffect)(() => {
		if (text !== void 0 || !src) return;
		let live = true;
		fetch(src).then((r) => r.ok ? r.text() : Promise.reject(new Error(String(r.status)))).then((t) => live && setBody(t.slice(0, 2e5)), (e) => live && setBody(`could not load: ${e.message}`));
		return () => {
			live = false;
		};
	}, [src, text]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: render(text ?? body) });
}
/** A stable ref callback: an inline one would unregister and re-register the frame on every render of the desk. */
function Frame({ win, src, bus }) {
	const ref = (0, import_react.useCallback)((el) => {
		if (bus) bus.register(win.id, el);
	}, [bus, win.id]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
		ref,
		src,
		title: win.title,
		loading: "lazy",
		sandbox: "allow-scripts allow-same-origin allow-popups",
		"data-testid": `frame-${win.id}`
	});
}
// src/desk/demo.tsx
/**
* ripple.demo/v1: one strip drives every live pretotype iframe in lockstep.
*   parent -> child  { type: "ripple.demo", cmd, value? }          cmd: play | pause | toggle | speed | era | unlock | reset | hello
*   child  -> parent { type: "ripple.demo.state", p, playing, speed, era, eras, cash?, units?, t? }
* Windows opt in with `props.demo: true`; the bus finds a sender by its iframe's contentWindow, never by what it claims.
*/
var ERAS = [
	"Money",
	"Dirt",
	"Ore",
	"Silicon",
	"Chips",
	"Compute",
	"AI",
	"Stars"
];
var SPEEDS = [
	1,
	5,
	25
];
var DemoBus = class {
	frames = /* @__PURE__ */ new Map();
	states = /* @__PURE__ */ new Map();
	subs = /* @__PURE__ */ new Set();
	snap = {
		frames: 0,
		states: /* @__PURE__ */ new Map()
	};
	constructor(win = window) {
		win.addEventListener("message", (e) => {
			const d = e.data;
			if (!d || d.type !== "ripple.demo.state") return;
			for (const [id, f] of this.frames) {
				if (f.contentWindow !== e.source) continue;
				const { type: _t, ...s } = d;
				this.states.set(id, s);
				this.emit();
			}
		});
	}
	emit() {
		this.snap = {
			frames: this.frames.size,
			states: new Map(this.states)
		};
		this.subs.forEach((f) => f());
	}
	subscribe = (f) => {
		this.subs.add(f);
		return () => {
			this.subs.delete(f);
		};
	};
	getSnapshot = () => this.snap;
	register(id, el) {
		if (el) this.frames.set(id, el);
		else {
			this.frames.delete(id);
			this.states.delete(id);
		}
		this.emit();
	}
	/** Broadcast to every registered frame (or just `ids`). Returns how many frames were sent to. */
	send(cmd, value, ids) {
		let n = 0;
		for (const [id, f] of this.frames) {
			if (ids && !ids.includes(id)) continue;
			f.contentWindow?.postMessage({
				type: "ripple.demo",
				cmd,
				value
			}, "*");
			n++;
		}
		return n;
	}
};
var useDemo = (bus) => (0, import_react.useSyncExternalStore)(bus.subscribe, bus.getSnapshot);
var fmt = (n) => n === void 0 ? "–" : n >= 1e6 ? n.toExponential(1) : Math.round(n).toLocaleString();
// src/desk/ui/kit.tsx
function Button({ tone = "quiet", width, on, icon, children, ...p }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		...p,
		className: `ku-btn ku-${tone}${on ? " is-on" : ""}${p.className ? " " + p.className : ""}`,
		style: width ? {
			width,
			...p.style
		} : p.style,
		children: [icon && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "ku-ico",
			"aria-hidden": true,
			children: icon
		}), children !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "ku-lab",
			children
		})]
	});
}
function IconButton({ label, children, on, ...p }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		"aria-label": label,
		title: label,
		...p,
		className: `ku-btn ku-quiet ku-icon${on ? " is-on" : ""}${p.className ? " " + p.className : ""}`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "ku-ico",
			"aria-hidden": true,
			children
		})
	});
}
function Segmented({ value, options, onChange, label, testid, fit }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: `ku-seg${fit ? " is-fit" : ""}`,
		role: "group",
		"aria-label": label,
		"data-testid": testid,
		children: options.map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			className: o.id === value ? "is-on" : "",
			"aria-pressed": o.id === value,
			"data-testid": o.testid,
			onClick: () => onChange(o.id),
			children: o.label
		}, String(o.id)))
	});
}
/** A designed menu: replaces the native <select>. Opens up or down, closes on outside press / Escape / choice. */
function Menu({ label, trigger, items, onPick, dir = "down", align = "start", testid, width, head, bare }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	const root = (0, import_react.useRef)(null);
	const id = (0, import_react.useId)();
	(0, import_react.useEffect)(() => {
		if (!open) return;
		const away = (e) => {
			if (!root.current?.contains(e.target)) setOpen(false);
		};
		const key = (e) => {
			if (e.key === "Escape") setOpen(false);
		};
		window.addEventListener("pointerdown", away, true);
		window.addEventListener("keydown", key);
		return () => {
			window.removeEventListener("pointerdown", away, true);
			window.removeEventListener("keydown", key);
		};
	}, [open]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: "ku-menu",
		ref: root,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			className: `ku-btn ku-quiet ku-trigger${open ? " is-on" : ""}`,
			"aria-haspopup": "menu",
			"aria-expanded": open,
			"aria-controls": id,
			"aria-label": label,
			"data-testid": testid,
			style: width ? { width } : void 0,
			onClick: () => setOpen((o) => !o),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "ku-lab",
				children: trigger
			}), !bare && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "ku-caret",
				"aria-hidden": true
			})]
		}), open && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			id,
			role: "menu",
			className: `ku-pop ku-${dir} ku-al-${align}`,
			"data-chrome": true,
			children: [head && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "ku-pop-head",
				children: head
			}), items.map((it) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				role: "menuitem",
				disabled: it.disabled,
				className: it.active ? "is-on" : "",
				"data-testid": testid ? `${testid}-${it.id}` : void 0,
				onClick: () => {
					setOpen(false);
					onPick(it.id);
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: it.label }), it.hint !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: it.hint })]
			}, String(it.id)))]
		})]
	});
}
/** Save state: a fixed-width pill whose dot carries the meaning (still / pulsing / red). */
function StatusPill({ state, testid }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: "ku-status",
		"data-state": state,
		"data-testid": testid,
		role: "status",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { "aria-hidden": true }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: state === "saved" ? "Saved" : state === "saving" ? "Saving" : "Not saved" })]
	});
}
var Kbd = ({ children }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("kbd", {
	className: "ku-kbd",
	children
});
function Chip({ children, tone, testid }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: `ku-chip${tone ? " is-" + tone : ""}`,
		"data-testid": testid,
		children
	});
}
/** A modal-ish panel: a centred card on desktop, a bottom sheet on phones. Fades/rises in, and out. */
function Sheet({ open, onClose, title, children }) {
	const [mounted, setMounted] = (0, import_react.useState)(open);
	const [shown, setShown] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (open) {
			setMounted(true);
			const r = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
			return () => cancelAnimationFrame(r);
		}
		setShown(false);
		const t = window.setTimeout(() => setMounted(false), 300);
		return () => window.clearTimeout(t);
	}, [open]);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		const k = (e) => {
			if (e.key === "Escape") onClose();
		};
		window.addEventListener("keydown", k);
		return () => window.removeEventListener("keydown", k);
	}, [open, onClose]);
	if (!mounted) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: `ku-sheet${shown ? " is-open" : ""}`,
		"data-chrome": true,
		onPointerDown: (e) => {
			if (e.target === e.currentTarget) onClose();
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
			role: "dialog",
			"aria-modal": "true",
			"aria-label": title,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { children: title }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconButton, {
				label: "Close",
				onClick: onClose,
				children: "×"
			})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "ku-sheet-body",
				children
			})]
		})
	});
}
// src/desk/ui/dock.tsx
/**
* The demo dock: one control surface that drives every live prototype in lockstep (ripple.demo/v1).
* Fixed footprints: Play/Pause is the same width in both states; the speed segments never reflow.
* Phones keep play + speed in view and fold era / unlock / reset into one menu.
*/
function DemoDock({ bus, ids }) {
	const { states } = useDemo(bus);
	const live = ids.filter((i) => states.has(i));
	const playing = live.length > 0 && live.every((i) => states.get(i).playing);
	const speed = states.get(live[0] ?? "")?.speed ?? 5;
	const era = states.get(live[0] ?? "")?.era ?? 0;
	const eras = states.get(live[0] ?? "")?.eras ?? [...ERAS];
	const send = (cmd, value) => {
		bus.send(cmd, value, ids);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "dk-dock",
		"data-chrome": true,
		"data-testid": "demo-strip",
		role: "toolbar",
		"aria-label": "Demo controls",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				tone: "primary",
				width: 116,
				"data-testid": "demo-play",
				icon: playing ? "❚❚" : "▶",
				onClick: () => send(playing ? "pause" : "play"),
				children: playing ? "Pause" : "Play"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Segmented, {
				label: "Speed",
				value: speed,
				onChange: (s) => send("speed", s),
				options: SPEEDS.map((s) => ({
					id: s,
					label: `${s}×`,
					testid: `demo-speed-${s}`
				}))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "dk-dock-wide",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, {
						label: "Jump to era",
						dir: "up",
						testid: "demo-era",
						width: 132,
						head: "Jump every game to",
						trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: ["Era · ", eras[era] ?? ERAS[era]] }),
						items: eras.map((n, i) => ({
							id: i,
							label: n,
							hint: i + 1,
							active: i === era
						})),
						onPick: (i) => send("era", i)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						"data-testid": "demo-unlock",
						onClick: () => send("unlock"),
						children: "Unlock"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						tone: "ghost",
						"data-testid": "demo-reset",
						onClick: () => send("reset"),
						children: "Reset"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "dk-dock-more",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, {
					label: "More",
					dir: "up",
					align: "end",
					trigger: "More",
					width: 84,
					items: [
						...eras.map((n, i) => ({
							id: `e${i}`,
							label: `Jump to ${n}`,
							hint: i + 1,
							active: i === era
						})),
						{
							id: "unlock",
							label: "Trigger unlock"
						},
						{
							id: "reset",
							label: "Reset all"
						}
					],
					onPick: (id) => {
						const s = String(id);
						if (s === "unlock") send("unlock");
						else if (s === "reset") send("reset");
						else send("era", Number(s.slice(1)));
					}
				})
			})
		]
	});
}
/** The live readout of one game, shown inside its own title bar so each number sits next to what it measures. */
function WinTelemetry({ s }) {
	if (!s) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
		tone: "idle",
		children: "waiting…"
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Chip, {
		tone: s.playing ? "live" : "idle",
		children: [
			s.playing ? "▶" : "❚❚",
			" ",
			s.eras?.[s.era] ?? ERAS[s.era],
			" · $",
			fmt(s.cash)
		]
	});
}
// src/desk/voiceBridge.ts
/**
* Voice bridge: z0live drives the desk, and the desk shows what z0live is hearing and doing.
*
* Server side is `server/voice.ts` (POST /api/desk/voice-command|voice-state, SSE /api/desk/voice-events).
* This file is the client half:
*  - one EventSource per desk tab (token in `?t=`: EventSource cannot send headers);
*  - every `state` event becomes `window` CustomEvent `ripple:voice-status` (the Attention stage's
*    bottom-edge pill listens, t_9ef2a912) and React state for the fallback ribbon;
*  - every `command` event becomes `ripple:voice-command`. If the stage answers with `ripple:voice-ack`
*    we relay its sentence; if no stage is mounted (or it stays quiet), `planVoiceCommand` turns the verb
*    into canvas-wm commands here, and we ack with our own sentence. Either way the ack goes back to the
*    server so z0live can speak one honest sentence.
*/
var VOICE_WS = "ws-voice";
var norm = (s) => s.toLowerCase().replace(/[^a-z0-9#]+/g, " ").trim();
/** Spoken names for HQ's fixed windows ("open agent logs" -> the transcript reader). */
var ALIASES = [
	[/\b(agent )?logs?\b|\btranscripts?\b|\breader\b/, "hq-reader"],
	[/\bchats?\b|\binbox\b/, "hq-inbox"],
	[/\bprs?\b|\bpull requests?\b|\bshipyard\b/, "hq-shipyard"],
	[/\bfinish( line)?\b|\battention\b|\bneeds you\b/, "hq-finish"],
	[/\bpulse\b|\bright now\b/, "hq-pulse"],
	[/\bstreams?\b|\btracks?\b/, "hq-streams"],
	[/\bboards?\b/, "hq-boards"]
];
/** "PR 26", "elements PR 12", "pr:kvnloo/ripple#26", a github url -> repo + number. Mirrors server/voice.ts parsePrRef. */
function prRef(target = "", url = "") {
	const m = /github\.com\/([\w.-]+\/[\w.-]+)\/pull\/(\d+)/i.exec(url) ?? /github\.com\/([\w.-]+\/[\w.-]+)\/pull\/(\d+)/i.exec(target) ?? /^(?:pr:)?([\w.-]+\/[\w.-]+)#(\d+)$/i.exec(target.trim());
	if (m) return {
		repo: m[1],
		number: Number(m[2])
	};
	const s = /^(?:pr:)?([\w.-]+)#(\d+)$/i.exec(target.trim());
	if (s) return {
		repo: `kvnloo/${s[1]}`,
		number: Number(s[2])
	};
	const w = /(?:([\w.-]+)\s+)?(?:pr|pull request)\s*#?\s*(\d+)\b/i.exec(target);
	if (w) return {
		repo: w[1] && !/^(the|open|show|put|on|to|focus|diff)$/i.test(w[1]) ? `kvnloo/${w[1].toLowerCase()}` : "kvnloo/ripple",
		number: Number(w[2])
	};
	return null;
}
/** Find a window by id, spoken alias, HQ view, or title words. */
function findWindow(board, target) {
	const t = target.trim();
	if (!t) return void 0;
	const byId = board.windows[t] ?? board.windows[t.replace(/^(card|win|window):/, "")];
	if (byId) return byId;
	const n = norm(t);
	const wins = Object.values(board.windows);
	const pr = prRef(t);
	if (pr) {
		const hit = wins.find((w) => w.id === prWinId(pr.repo, pr.number, "pr") || w.id === prWinId(pr.repo, pr.number, "diff"));
		if (hit) return hit;
	}
	for (const [re, id] of ALIASES) if (re.test(n) && board.windows[id]) return board.windows[id];
	const hv = wins.find((w) => typeof w.props?.hqView === "string" && norm(String(w.props.hqView)) === n);
	if (hv) return hv;
	const words = n.split(" ").filter((x) => x.length > 1 && ![
		"the",
		"on",
		"ripple",
		"card",
		"window",
		"show",
		"open"
	].includes(x));
	if (!words.length) return void 0;
	let best;
	for (const w of wins) {
		const title = norm(`${w.title} ${w.src ?? ""}`);
		const score = words.filter((x) => title.includes(x)).length / words.length;
		if (score > (best?.score ?? 0)) best = {
			w,
			score
		};
	}
	return best && best.score >= .5 ? best.w : void 0;
}
var prWinId = (repo, n, kind) => `voice-${kind}-${repo.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-${n}`;
var wsIndex = (board, winId) => board.workspaces.findIndex((w) => w.order.includes(winId));
/** Go to the window's workspace, focus it, fill the screen with it. */
function show(board, id) {
	const i = wsIndex(board, id);
	return [
		...i >= 0 ? [{
			t: "goto",
			ws: i + 1
		}] : [],
		{
			t: "focus",
			to: { id }
		},
		{
			t: "view",
			to: "window"
		}
	];
}
/** Put a new window in the Voice workspace (made on first use) and show it; an existing one is just shown. */
function pin(board, win) {
	if (board.windows[win.id]) return show(board, win.id);
	const has = board.workspaces.some((w) => w.id === VOICE_WS);
	const n = board.workspaces.length;
	return [
		...has ? [] : [{
			t: "newWorkspace",
			id: VOICE_WS,
			name: "Voice",
			kind: "review",
			layout: "master-stack"
		}],
		{
			t: "goto",
			ws: has ? board.workspaces.findIndex((w) => w.id === VOICE_WS) + 1 : n + 1
		},
		{
			t: "open",
			win,
			ws: VOICE_WS
		},
		{
			t: "focus",
			to: { id: win.id }
		},
		{
			t: "view",
			to: "window"
		}
	];
}
var KIND_BY_EXT = {
	png: "image",
	jpg: "image",
	jpeg: "image",
	webp: "image",
	gif: "image",
	svg: "image",
	mp4: "video",
	webm: "video",
	mov: "video",
	pdf: "pdf",
	md: "markdown",
	glb: "glb",
	mp3: "audio",
	ts: "code",
	tsx: "code",
	py: "code",
	json: "code",
	txt: "code",
	diff: "code",
	patch: "code"
};
function artifactWin(url, title) {
	const ext = /\.([a-z0-9]+)(?:[?#].*)?$/i.exec(url)?.[1]?.toLowerCase() ?? "";
	const kind = KIND_BY_EXT[ext] ?? "web";
	return {
		id: `voice-pin-${url.replace(/^https?:\/\//, "").replace(/[^a-z0-9]+/gi, "-").toLowerCase().slice(-48)}`,
		kind,
		title: title ?? url.split("/").filter(Boolean).pop() ?? url,
		src: url,
		props: kind === "code" ? { lang: ext === "patch" ? "diff" : ext } : {}
	};
}
/**
* Pure: one voice verb -> canvas-wm commands (+ the sentence to speak). `boards` are the saved boards
* (GET /api/boards) plus the seeds, for switch_board.
*/
function planVoiceCommand(c, board, boards = []) {
	const no = (said) => ({
		ok: false,
		commands: [],
		said
	});
	switch (c.verb) {
		case "zoom": {
			const to = c.level === "overview" ? "overview" : c.level === "detail" ? "window" : "workspace";
			const w = c.target && c.level !== "overview" ? findWindow(board, c.target) : void 0;
			if (c.target && c.level !== "overview" && !w) return no(`I couldn't find ${c.target} on this board.`);
			if (w) return {
				ok: true,
				commands: [...show(board, w.id).slice(0, -1), {
					t: "view",
					to
				}],
				said: `Zoomed into ${w.title}.`
			};
			return {
				ok: true,
				commands: [{
					t: "view",
					to
				}],
				said: c.level === "overview" ? "Zoomed out to everything." : c.level === "detail" ? "Zoomed into the focused card." : "Fitted the workspace."
			};
		}
		case "focus_card": {
			const w = findWindow(board, c.target ?? "");
			if (w) return {
				ok: true,
				commands: show(board, w.id),
				said: `Focused ${w.title}.`
			};
			const ws = board.workspaces.findIndex((x) => norm(x.name) === norm(c.target ?? "") || norm(c.target ?? "").includes(norm(x.name)));
			if (ws >= 0) return {
				ok: true,
				commands: [{
					t: "goto",
					ws: ws + 1
				}, {
					t: "view",
					to: "workspace"
				}],
				said: `Showing ${board.workspaces[ws].name}.`
			};
			if (prRef(c.target ?? "", c.url)) return planVoiceCommand({
				...c,
				verb: "open_pr"
			}, board, boards);
			return no(`I couldn't find ${c.target} on this board.`);
		}
		case "open_pr":
		case "open_diff": {
			const pr = prRef(c.target, c.url);
			if (!pr) return no(`I couldn't tell which PR ${c.target ?? ""} is.`);
			const kind = c.verb === "open_diff" ? "diff" : "pr";
			const name = `${pr.repo.split("/")[1]} PR ${pr.number}`;
			return {
				ok: true,
				commands: pin(board, kind === "diff" ? {
					id: prWinId(pr.repo, pr.number, "diff"),
					kind: "code",
					title: `${name} · diff`,
					src: `/api/desk/pr?repo=${encodeURIComponent(pr.repo)}&n=${pr.number}&view=diff`,
					props: { lang: "diff" }
				} : {
					id: prWinId(pr.repo, pr.number, "pr"),
					kind: "markdown",
					title: name,
					src: `/api/desk/pr?repo=${encodeURIComponent(pr.repo)}&n=${pr.number}&view=summary`
				}),
				said: kind === "diff" ? `The ${name} diff is up.` : `${name} is up.`
			};
		}
		case "pin_artifact": {
			const url = c.url ?? (/^(https:\/\/|\/)/.test(c.target ?? "") ? c.target : "");
			if (!url) {
				const w = findWindow(board, c.target ?? "");
				return w ? {
					ok: true,
					commands: show(board, w.id),
					said: `${w.title} is up.`
				} : no(`I couldn't find ${c.target}.`);
			}
			const win = artifactWin(url, c.title);
			return {
				ok: true,
				commands: pin(board, win),
				said: `Pinned ${win.title}.`
			};
		}
		case "dismiss_card": {
			const ws = board.workspaces.find((w) => w.id === board.active);
			const w = c.target ? findWindow(board, c.target) : ws?.focus ? board.windows[ws.focus] : void 0;
			if (!w) return no(c.target ? `I couldn't find ${c.target}.` : "Nothing is focused to dismiss.");
			return {
				ok: true,
				commands: [{
					t: "close",
					id: w.id
				}],
				said: `Dismissed ${w.title}.`
			};
		}
		case "switch_board": {
			const want = norm(c.board ?? c.target ?? "");
			const ws = board.workspaces.findIndex((x) => norm(x.name) === want || want.includes(norm(x.name)) && norm(x.name).length > 2);
			if (ws >= 0) return {
				ok: true,
				commands: [{
					t: "goto",
					ws: ws + 1
				}, {
					t: "view",
					to: "workspace"
				}],
				said: `Showing ${board.workspaces[ws].name}.`
			};
			const slug = want.replace(/ /g, "-");
			const hit = boards.find((b) => b.id === slug || norm(b.name) === want) ?? boards.find((b) => b.id.includes(slug) || norm(b.name).includes(want) || want.split(" ").every((x) => norm(`${b.id} ${b.name}`).includes(x)));
			if (!hit) return no(`There's no board called ${c.board ?? c.target}.`);
			if (hit.id === board.id) return {
				ok: true,
				commands: [{
					t: "view",
					to: "overview"
				}],
				said: `Already on ${hit.name}.`
			};
			const u = new URL(location.href);
			u.searchParams.set("mode", "desk");
			u.searchParams.set("board", hit.id);
			return {
				ok: true,
				commands: [],
				href: u.toString(),
				said: `Switching to ${hit.name}.`
			};
		}
		case "spotlight_next_attention": {
			const pr = prRef("", c.url);
			if (pr) return {
				...planVoiceCommand({
					...c,
					verb: "open_pr",
					target: `${pr.repo}#${pr.number}`
				}, board, boards),
				said: `Next up: ${c.title ?? `PR ${pr.number}`}.`
			};
			const finish = board.windows["hq-finish"];
			if (finish) return {
				ok: true,
				commands: show(board, finish.id),
				said: c.title ? `Next up: ${c.title}.` : "Here's what needs you."
			};
			return no("Nothing is waiting on you.");
		}
		case "show_controls": return {
			ok: true,
			commands: [],
			said: "Controls are up."
		};
	}
}
/** Post a JSON body the way the desk's other writes do (CSRF header; bearer comes from the patched fetch). */
var post = (path, body) => fetch(path, {
	method: "POST",
	headers: {
		"content-type": "application/json",
		"x-ripple": "1"
	},
	body: JSON.stringify(body)
}).catch(() => void 0);
/** Run one command: the stage first (if mounted), the bridge's own plan otherwise. Resolves with the ack sent. */
function runVoiceCommand(cmd, o, w = window) {
	return new Promise((done) => {
		let settled = false;
		const finish = (r) => {
			if (settled) return;
			settled = true;
			w.removeEventListener("ripple:voice-ack", onAck);
			done(r);
		};
		const onAck = (e) => {
			const d = e.detail ?? {};
			if (d.id ? d.id !== cmd.id : d.verb !== cmd.verb) return;
			finish({
				ok: !!d.ok,
				said: d.said ?? (d.ok ? "Done." : "Ripple could not do that."),
				by: "stage"
			});
		};
		w.addEventListener("ripple:voice-ack", onAck);
		w.dispatchEvent(new CustomEvent("ripple:voice-command", { detail: { ...cmd } }));
		const self = () => {
			const plan = planVoiceCommand(cmd, o.board(), o.boards?.() ?? []);
			for (const c of plan.commands) o.dispatch(c);
			finish({
				ok: plan.ok,
				said: plan.said,
				by: "bridge",
				href: plan.href
			});
		};
		if (!w.__rippleStage) queueMicrotask(self);
		else setTimeout(self, o.stageWaitMs ?? 600);
	});
}
/** Subscribe the desk to the voice bus. Returns the live call state for the edge ribbon. */
function useVoiceBridge(o) {
	const [status, setStatus] = (0, import_react.useState)({ phase: "offline" });
	const [connected, setConnected] = (0, import_react.useState)(false);
	const opts = (0, import_react.useRef)(o);
	opts.current = o;
	(0, import_react.useEffect)(() => {
		if (!o.enabled || typeof EventSource === "undefined") return;
		const es = new EventSource(withT("/api/desk/voice-events"));
		const queue = [];
		let busy = false;
		const pump = async () => {
			if (busy) return;
			busy = true;
			while (queue.length) {
				const cmd = queue.shift();
				const r = await runVoiceCommand(cmd, opts.current);
				await post("/api/desk/voice-ack", {
					id: cmd.id,
					ok: r.ok,
					said: r.said,
					by: r.by
				});
				if (r.href) {
					location.href = r.href;
					break;
				}
			}
			busy = false;
		};
		es.onopen = () => setConnected(true);
		es.onerror = () => setConnected(false);
		es.addEventListener("state", (e) => {
			const s = JSON.parse(e.data);
			setStatus(s);
			window.dispatchEvent(new CustomEvent("ripple:voice-status", { detail: {
				...s,
				at: s.at ?? Date.now()
			} }));
		});
		es.addEventListener("command", (e) => {
			const c = JSON.parse(e.data);
			if (Date.now() - (c.at ?? Date.now()) > 3e4) return;
			queue.push(c);
			pump();
		});
		return () => {
			es.close();
			setConnected(false);
		};
	}, [o.enabled]);
	return {
		...status,
		connected
	};
}
// src/desk/VoiceRibbon.tsx
var LABEL = {
	idle: "z0live",
	listening: "listening",
	hearing: "hearing",
	thinking: "thinking",
	speaking: "speaking",
	offline: ""
};
/**
* The whisper-thin bottom edge: what z0live hears, says and is working on. It yields to the Attention
* stage's own voice pill when that stage is mounted (`window.__rippleStage`), so there is only ever one.
*/
function VoiceRibbon({ s }) {
	if (s.phase === "offline" || window.__rippleStage) return null;
	const line = s.phase === "speaking" || s.phase === "thinking" ? s.said ?? s.heard : s.heard ?? s.said;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "vr",
		"data-phase": s.phase,
		"data-source": s.source ?? "voice",
		"data-partial": s.partial ? "1" : "0",
		"data-testid": "voice-ribbon",
		role: "status",
		"aria-live": "polite",
		"data-chrome": true,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {
				className: "vr-orb",
				"aria-hidden": true,
				style: { ["--lvl"]: s.level ?? 0 }
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("b", { children: [s.source && s.source !== "voice" ? `${s.source} · ` : "", LABEL[s.phase]] }),
			line && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "vr-line",
				children: line
			}),
			s.delegation && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "vr-del",
				title: s.delegation.id,
				children: [
					"⟶ ",
					s.delegation.title,
					s.delegation.status ? ` · ${s.delegation.status}` : ""
				]
			})
		]
	});
}
// src/desk/Desk.tsx
/** A camera move longer than this many ms is a tween; panning and wheel zoom set the camera directly. */
var TWEEN_MS = 800;
var ease = (t) => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
var reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
var isView = (c) => c.t === "view" || c.t === "camera";
var THEMES = [
	{
		id: "a",
		name: "Night Atlas",
		note: "warm black, gold light"
	},
	{
		id: "b",
		name: "Paper Studio",
		note: "cream paper, ink blue"
	},
	{
		id: "c",
		name: "Console",
		note: "graphite, mint signal"
	}
];
var pickTheme = () => {
	const q = new URLSearchParams(location.search).get("theme");
	if (q === "a" || q === "b" || q === "c") return q;
	try {
		const s = localStorage.getItem("ripple.desk.theme");
		if (s === "a" || s === "b" || s === "c") return s;
	} catch {}
	return "a";
};
var PHONE_Q = "(max-width: 700px)";
function Desk({ initial, store, test }) {
	const [board, setBoard] = (0, import_react.useState)(initial);
	const boardRef = (0, import_react.useRef)(initial);
	const cam = (0, import_react.useRef)(initial.camera);
	const host = (0, import_react.useRef)(null);
	const world = (0, import_react.useRef)(null);
	const canvas = (0, import_react.useRef)(null);
	const topEl = (0, import_react.useRef)(null);
	const botEl = (0, import_react.useRef)(null);
	const vp = (0, import_react.useRef)({
		w: 1440,
		h: 900
	});
	const inset = (0, import_react.useRef)({
		top: 0,
		bottom: 0
	});
	const dirty = (0, import_react.useRef)(true);
	const tween = (0, import_react.useRef)(null);
	const pyramids = (0, import_react.useRef)(/* @__PURE__ */ new Map());
	const cache = (0, import_react.useMemo)(() => new TileCache(), []);
	const frames = (0, import_react.useRef)({
		drawn: 0,
		missing: 0,
		frames: 0
	});
	const km = (0, import_react.useMemo)(() => keymap(), []);
	const saveTimer = (0, import_react.useRef)(0);
	const fitted = (0, import_react.useRef)(false);
	const [saveState, setSaveState] = (0, import_react.useState)("saved");
	const [help, setHelp] = (0, import_react.useState)(false);
	const [ready, setReady] = (0, import_react.useState)(0);
	const [theme, setTheme] = (0, import_react.useState)(pickTheme);
	const [phone, setPhone] = (0, import_react.useState)(() => matchMedia(PHONE_Q).matches);
	const [leaving, setLeaving] = (0, import_react.useState)(/* @__PURE__ */ new Set());
	const [hint, setHint] = (0, import_react.useState)(null);
	const [boardList, setBoardList] = (0, import_react.useState)([]);
	const hasHq = (0, import_react.useMemo)(() => Object.values(board.windows).some((w) => typeof w.props?.hqView === "string"), [board.windows]);
	(0, import_react.useEffect)(() => {
		let alive = true;
		store.list().then((xs) => {
			if (!alive) return;
			const merged = new Set(xs.map((x) => x.id)).has("hq") ? xs : [{
				id: "hq",
				name: "Kevin · Command HQ"
			}, ...xs];
			setBoardList(merged);
		}).catch(() => {});
		return () => {
			alive = false;
		};
	}, [store, board.id]);
	const bus = (0, import_react.useMemo)(() => new DemoBus(), []);
	const placements = (0, import_react.useMemo)(() => resolve(board), [board]);
	const ws = activeWorkspace(board);
	const demoIds = (0, import_react.useMemo)(() => ws.order.filter((id) => board.windows[id]?.props?.demo), [ws, board.windows]);
	const { states } = useDemo(bus);
	const pager = (placements.find((p) => p.ws.id === board.active)?.placements ?? []).filter((p) => p.visible && !p.titlebarOnly).map((p) => p.id);
	(0, import_react.useEffect)(() => {
		try {
			localStorage.setItem("ripple.desk.theme", theme);
		} catch {}
	}, [theme]);
	(0, import_react.useEffect)(() => {
		const m = matchMedia(PHONE_Q), on = () => setPhone(m.matches);
		m.addEventListener("change", on);
		return () => m.removeEventListener("change", on);
	}, []);
	const persist = (0, import_react.useCallback)(() => {
		setSaveState("saving");
		window.clearTimeout(saveTimer.current);
		saveTimer.current = window.setTimeout(() => {
			store.save({
				...boardRef.current,
				camera: cam.current
			}).then(() => setSaveState("saved"), () => setSaveState("error"));
		}, 400);
	}, [store]);
	/** Every view command fits into the space between the header and the dock, not under them. */
	const dispatch = (0, import_react.useCallback)((c, instant = false) => {
		const cur = {
			...boardRef.current,
			camera: cam.current
		};
		const i = inset.current, v = vp.current;
		const view = c.t === "view";
		let next = reduce(cur, c, { viewport: view ? {
			w: v.w,
			h: Math.max(160, v.h - i.top - i.bottom)
		} : v });
		if (view) next = {
			...next,
			camera: {
				...next.camera,
				y: next.camera.y - i.top / next.camera.zoom
			}
		};
		if (isView(c) && !reduced() && !instant) tween.current = {
			from: cam.current,
			to: next.camera,
			t0: performance.now()
		};
		else {
			tween.current = null;
			cam.current = next.camera;
		}
		const keep = tween.current ? {
			...next,
			camera: cam.current
		} : next;
		boardRef.current = keep;
		setBoard(keep);
		dirty.current = true;
		persist();
	}, [persist]);
	const dispatchRef = (0, import_react.useRef)(dispatch);
	dispatchRef.current = dispatch;
	const boardListRef = (0, import_react.useRef)(boardList);
	boardListRef.current = boardList;
	const voice = useVoiceBridge({
		enabled: !test,
		board: () => ({
			...boardRef.current,
			camera: cam.current
		}),
		dispatch: (c) => dispatchRef.current(c),
		boards: () => boardListRef.current
	});
	/** First paint: if the saved camera leaves the active workspace tiny (or off screen), fit it. Phones fit the focused window. */
	const autofit = (0, import_react.useCallback)(() => {
		const b = boardRef.current, c = cam.current, v = vp.current;
		const w = activeWorkspace(b);
		const f = w.frame, z = c.zoom;
		const sx = (f.x - c.x) * z, sy = (f.y - c.y) * z;
		const used = Math.max(0, Math.min(sx + f.w * z, v.w) - Math.max(sx, 0)) * Math.max(0, Math.min(sy + f.h * z, v.h) - Math.max(sy, 0)) / (v.w * v.h);
		const phoneNow = matchMedia(PHONE_Q).matches;
		if (restoredIds.has(b.id) && used >= .05 && !phoneNow) return;
		if (used < .35 || phoneNow) dispatchRef.current({
			t: "view",
			to: matchMedia(PHONE_Q).matches && w.focus ? "window" : "workspace"
		}, true);
	}, []);
	(0, import_react.useEffect)(() => {
		for (const w of Object.values(board.windows)) {
			if (w.kind !== "dzi" || !w.src || pyramids.current.has(w.src)) continue;
			const src = w.src;
			pyramids.current.set(src, "loading");
			loadPyramid(src).then((p) => {
				pyramids.current.set(src, p);
				setReady((n) => n + 1);
				dirty.current = true;
			}, () => {
				pyramids.current.set(src, "error");
				setReady((n) => n + 1);
			});
		}
	}, [board.windows]);
	(0, import_react.useEffect)(() => {
		cache.onTile = () => {
			dirty.current = true;
		};
		const el = host.current;
		const measure = () => {
			const r = el.getBoundingClientRect();
			vp.current = {
				w: r.width,
				h: r.height
			};
			const t = topEl.current?.getBoundingClientRect(), b = botEl.current?.getBoundingClientRect();
			inset.current = {
				top: t ? Math.max(0, t.bottom - r.top) + 8 : 0,
				bottom: b && b.height ? Math.max(0, r.bottom - b.top) + 8 : 16
			};
			dirty.current = true;
			if (!fitted.current && r.width > 0 && t) {
				fitted.current = true;
				autofit();
			}
		};
		const ro = new ResizeObserver(measure);
		ro.observe(el);
		if (topEl.current) ro.observe(topEl.current);
		if (botEl.current) ro.observe(botEl.current);
		let raf = 0;
		const frame = (now) => {
			raf = requestAnimationFrame(frame);
			const t = tween.current;
			if (t) {
				const k = Math.min(1, (now - t.t0) / TWEEN_MS), e = ease(k);
				const z = Math.exp(Math.log(t.from.zoom) + (Math.log(t.to.zoom) - Math.log(t.from.zoom)) * e);
				cam.current = {
					zoom: z,
					x: t.from.x + (t.to.x - t.from.x) * e,
					y: t.from.y + (t.to.y - t.from.y) * e
				};
				if (k >= 1) {
					cam.current = t.to;
					tween.current = null;
					boardRef.current = {
						...boardRef.current,
						camera: t.to
					};
					persist();
				}
				dirty.current = true;
			}
			if (!dirty.current) return;
			dirty.current = false;
			const c = cam.current, v = vp.current, dpr = Math.min(2, window.devicePixelRatio || 1);
			const wd = world.current;
			if (wd) {
				wd.style.transform = `scale(${c.zoom}) translate(${-c.x}px, ${-c.y}px)`;
				wd.style.setProperty("--inv", String(Math.min(8, Math.max(1, 1 / c.zoom))));
			}
			let s = 40 * c.zoom;
			while (s < 18) s *= 4;
			el.style.backgroundSize = `${s}px ${s}px`;
			el.style.backgroundPosition = `${(-c.x * c.zoom % s + s) % s}px ${(-c.y * c.zoom % s + s) % s}px`;
			const cv = canvas.current;
			if (cv.width !== Math.round(v.w * dpr) || cv.height !== Math.round(v.h * dpr)) {
				cv.width = Math.round(v.w * dpr);
				cv.height = Math.round(v.h * dpr);
			}
			const ctx = cv.getContext("2d");
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.clearRect(0, 0, v.w, v.h);
			const jobs = [];
			for (const { placements } of resolve(boardRef.current)) for (const p of placements) {
				const w = boardRef.current.windows[p.id];
				if (!w || w.kind !== "dzi" || !w.src || !p.visible) continue;
				const py = pyramids.current.get(w.src);
				if (!py || typeof py === "string" || !onScreen(c, v, p.rect)) continue;
				const a = worldToScreen(c, p.rect.x, p.rect.y);
				jobs.push({
					pyramid: py,
					rect: {
						x: a.x,
						y: a.y + 28 * c.zoom,
						w: p.rect.w * c.zoom,
						h: (p.rect.h - 28) * c.zoom
					},
					clip: {
						x: 0,
						y: 0,
						w: v.w,
						h: v.h
					}
				});
			}
			const r = paint(ctx, cache, jobs, dpr);
			cache.want(r.want);
			frames.current = {
				drawn: r.drawn,
				missing: r.missing,
				frames: frames.current.frames + 1
			};
			for (const vid of el.querySelectorAll("video[data-win]")) {
				const p = findPlacement(boardRef.current, vid.dataset.win);
				const show = !!p && p.visible && onScreen(c, v, p.rect);
				if (show && vid.paused && vid.dataset.want !== "0") vid.play().catch(() => {});
				else if (!show && !vid.paused) vid.pause();
			}
		};
		measure();
		raf = requestAnimationFrame(frame);
		return () => {
			cancelAnimationFrame(raf);
			ro.disconnect();
		};
	}, [
		cache,
		persist,
		autofit
	]);
	(0, import_react.useEffect)(() => {
		dirty.current = true;
	}, [board, ready]);
	const focusOn = (id) => {
		dispatch({
			t: "focus",
			to: { id }
		});
		if (phone) dispatch({
			t: "view",
			to: "window"
		});
	};
	const step = (by) => {
		if (pager.length < 2) return;
		const i = Math.max(0, pager.indexOf(ws.focus ?? pager[0]));
		focusOn(pager[(i + by + pager.length) % pager.length]);
	};
	(0, import_react.useEffect)(() => {
		const on = (e) => {
			if (e.target?.closest("input,textarea,[contenteditable]")) return;
			if (e.key === "?") {
				setHelp((h) => !h);
				return;
			}
			const c = bind(km, {
				code: e.code,
				alt: e.altKey,
				ctrl: e.ctrlKey,
				shift: e.shiftKey,
				meta: e.metaKey
			});
			if (!c) return;
			e.preventDefault();
			dispatch(c);
		};
		window.addEventListener("keydown", on);
		return () => window.removeEventListener("keydown", on);
	}, [km, dispatch]);
	(0, import_react.useEffect)(() => {
		const el = host.current;
		const pts = /* @__PURE__ */ new Map();
		let moved = 0, pinch = 0, downAt = {
			x: 0,
			y: 0
		};
		const rel = (e) => {
			const r = el.getBoundingClientRect();
			return {
				x: e.clientX - r.left,
				y: e.clientY - r.top
			};
		};
		const set = (c) => {
			tween.current = null;
			cam.current = c;
			boardRef.current = {
				...boardRef.current,
				camera: c
			};
			dirty.current = true;
			persist();
		};
		const down = (e) => {
			if (e.target.closest("[data-chrome]")) return;
			el.setPointerCapture(e.pointerId);
			el.classList.add("is-dragging");
			pts.set(e.pointerId, rel(e));
			downAt = rel(e);
			moved = 0;
			if (pts.size === 2) {
				const [a, b] = [...pts.values()];
				pinch = Math.hypot(a.x - b.x, a.y - b.y);
			}
		};
		const move = (e) => {
			const p = pts.get(e.pointerId);
			if (!p) return;
			const n = rel(e);
			if (pts.size === 1) {
				moved += Math.abs(n.x - p.x) + Math.abs(n.y - p.y);
				const c = cam.current;
				set({
					...c,
					x: c.x - (n.x - p.x) / c.zoom,
					y: c.y - (n.y - p.y) / c.zoom
				});
			} else if (pts.size === 2) {
				const other = [...pts.entries()].find(([id]) => id !== e.pointerId)[1];
				pts.set(e.pointerId, n);
				const d = Math.hypot(n.x - other.x, n.y - other.y);
				if (pinch > 0) set(zoomAt(cam.current, d / pinch, (n.x + other.x) / 2, (n.y + other.y) / 2));
				pinch = d;
				return;
			}
			pts.set(e.pointerId, n);
		};
		const up = (e) => {
			if (pts.size === 1 && moved < 5) {
				const w = screenToWorld(cam.current, downAt.x, downAt.y);
				const hit = [...resolve(boardRef.current)].flatMap((r) => r.placements).reverse().find((p) => p.visible && w.x >= p.rect.x && w.x <= p.rect.x + p.rect.w && w.y >= p.rect.y && w.y <= p.rect.y + p.rect.h);
				if (hit) dispatch({
					t: "focus",
					to: { id: hit.id }
				});
			}
			pts.delete(e.pointerId);
			pinch = 0;
			if (pts.size === 0) el.classList.remove("is-dragging");
		};
		const wheel = (e) => {
			if (e.target.closest("[data-scroll]")) return;
			e.preventDefault();
			const r = rel(e), c = cam.current;
			const mouseWheel = e.deltaMode === 1 || e.deltaX === 0 && Number.isInteger(e.deltaY) && Math.abs(e.deltaY) >= 40;
			if (e.ctrlKey || e.metaKey || mouseWheel) set(zoomAt(c, Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0015)), r.x, r.y));
			else set({
				...c,
				x: c.x + e.deltaX / c.zoom,
				y: c.y + e.deltaY / c.zoom
			});
		};
		el.addEventListener("pointerdown", down);
		el.addEventListener("pointermove", move);
		el.addEventListener("pointerup", up);
		el.addEventListener("pointercancel", up);
		el.addEventListener("wheel", wheel, { passive: false });
		return () => {
			el.removeEventListener("pointerdown", down);
			el.removeEventListener("pointermove", move);
			el.removeEventListener("pointerup", up);
			el.removeEventListener("pointercancel", up);
			el.removeEventListener("wheel", wheel);
		};
	}, [dispatch, persist]);
	(0, import_react.useEffect)(() => {
		const onBlur = () => requestAnimationFrame(() => {
			const a = document.activeElement;
			const id = a instanceof HTMLIFrameElement ? a.closest("[data-win]")?.dataset.win : void 0;
			if (id && activeWorkspace(boardRef.current).focus !== id) dispatch({
				t: "focus",
				to: { id }
			});
		});
		window.addEventListener("blur", onBlur);
		return () => window.removeEventListener("blur", onBlur);
	}, [dispatch]);
	(0, import_react.useEffect)(() => {
		if (!test) return;
		window.__desk = {
			board: () => ({
				...boardRef.current,
				camera: cam.current
			}),
			camera: () => cam.current,
			dispatch,
			cache,
			stats: () => frames.current
		};
	}, [
		test,
		dispatch,
		cache
	]);
	(0, import_react.useEffect)(() => {
		const flush = () => {
			if (saveTimer.current) {
				window.clearTimeout(saveTimer.current);
				store.save({
					...boardRef.current,
					camera: cam.current
				});
			}
		};
		window.addEventListener("pagehide", flush);
		return () => window.removeEventListener("pagehide", flush);
	}, [store]);
	(0, import_react.useEffect)(() => {
		let seen = false;
		try {
			seen = localStorage.getItem("ripple.desk.hinted") === "1";
		} catch {}
		if (seen) return;
		const t1 = window.setTimeout(() => setHint(phone ? "Swipe the bar below or tap ‹ › to move between games" : "Drag to pan · scroll to zoom · press ? for every shortcut"), 1400);
		const t2 = window.setTimeout(() => {
			setHint(null);
			try {
				localStorage.setItem("ripple.desk.hinted", "1");
			} catch {}
		}, 7e3);
		return () => {
			window.clearTimeout(t1);
			window.clearTimeout(t2);
		};
	}, [phone]);
	const close = (id) => {
		setLeaving((s) => new Set(s).add(id));
		window.setTimeout(() => {
			dispatch({
				t: "close",
				id
			});
			setLeaving((s) => {
				const n = new Set(s);
				n.delete(id);
				return n;
			});
		}, reduced() ? 0 : 240);
	};
	const gotoWs = (i) => {
		dispatch({
			t: "goto",
			ws: i + 1
		});
		dispatch({
			t: "view",
			to: phone ? "window" : "workspace"
		});
	};
	const gotoWsById = (0, import_react.useCallback)((wsId) => {
		const idx = boardRef.current.workspaces.findIndex((w) => w.id === wsId);
		if (idx >= 0) {
			dispatch({
				t: "goto",
				ws: idx + 1
			});
			dispatch({
				t: "view",
				to: phone ? "window" : "workspace"
			});
		}
	}, [dispatch, phone]);
	const switchBoard = (id) => {
		if (id !== board.id) location.href = boardHref(id);
	};
	const nWin = Object.keys(board.windows).length;
	const idx = Math.max(0, pager.indexOf(ws.focus ?? ""));
	const swipe = useSwipe((d) => step(d));
	const focusTitle = ws.focus ? board.windows[ws.focus]?.title ?? "" : "";
	const themeName = THEMES.find((t) => t.id === theme).name;
	const focusWin = ws.focus ? board.windows[ws.focus] : Object.values(board.windows).find((w) => ws.order.includes(w.id));
	const phoneHqView = phone && hasHq && typeof focusWin?.props?.hqView === "string" ? focusWin.props.hqView : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HqProvider, {
		active: hasHq,
		gotoWorkspace: gotoWsById,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "dk",
			ref: host,
			"data-testid": "desk",
			"data-board": board.id,
			"data-theme": theme,
			"data-phone": phone ? "1" : "0",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
					className: "dk-tiles",
					ref: canvas,
					"data-testid": "desk-tiles"
				}),
				phoneHqView && focusWin ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
					className: "hq-phone-stage",
					"data-chrome": true,
					"data-scroll": true,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "hq-phone-tabs",
						role: "tablist",
						"aria-label": "HQ workspaces",
						children: board.workspaces.map((w, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							role: "tab",
							"aria-selected": w.id === board.active,
							className: `hq-chip${w.id === board.active ? " is-on" : ""}`,
							onClick: () => gotoWs(i),
							children: w.name
						}, w.id))
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "hq-phone-body",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WindowBody, {
							win: focusWin,
							bus
						})
					})]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "dk-world",
					ref: world,
					children: placements.map(({ ws: w, placements: ps }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: `dk-ws${w.id === board.active ? " is-active" : ""}`,
						"data-ws": w.id,
						"data-kind": w.kind,
						style: {
							left: w.frame.x,
							top: w.frame.y,
							width: w.frame.w,
							height: w.frame.h
						},
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
							className: "dk-ws-title",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: w.name }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { children: w.kind }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: w.layout })
							]
						}), ps.map((p, n) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WindowView, {
							bus,
							p,
							n,
							win: board.windows[p.id],
							telemetry: states.get(p.id),
							leaving: leaving.has(p.id),
							focused: w.id === board.active && w.focus === p.id,
							offset: w.frame,
							onClose: () => close(p.id),
							onFocus: () => dispatch({
								t: "focus",
								to: { id: p.id }
							})
						}, p.id))]
					}, w.id))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
					className: "dk-top",
					ref: topEl,
					"data-chrome": true,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "dk-brand",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", {
								className: "dk-orb",
								"aria-hidden": true
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "dk-brand-t",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
									title: board.id,
									children: board.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
									nWin,
									" windows · ",
									board.workspaces.length,
									" workspaces · live, nothing is a recording"
								] })]
							})]
						}),
						!phone && board.workspaces.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Segmented, {
							label: "Workspace",
							value: board.active,
							onChange: (id) => gotoWs(board.workspaces.findIndex((w) => w.id === id)),
							options: board.workspaces.map((w) => ({
								id: w.id,
								label: w.name,
								testid: `ws-${w.id}`
							}))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "dk-top-r",
							children: [
								!phone && boardList.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, {
									label: "Boards",
									align: "end",
									width: 140,
									head: "Switch board",
									trigger: "Boards",
									items: boardList.map((b) => ({
										id: b.id,
										label: b.name,
										hint: b.id,
										active: b.id === board.id
									})),
									onPick: switchBoard
								}),
								!phone && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, {
										label: "Layout",
										align: "end",
										width: 150,
										head: "Tiling layout",
										trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: ["Layout · ", ws.layout] }),
										items: LAYOUTS.map((l) => ({
											id: l,
											label: l,
											active: l === ws.layout
										})),
										onPick: (l) => dispatch({
											t: "layout",
											to: l
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										"data-testid": "overview",
										title: "Alt+O",
										onClick: () => dispatch({
											t: "view",
											to: "overview"
										}),
										children: "Overview"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										title: "Alt+F",
										onClick: () => dispatch({
											t: "view",
											to: "window"
										}),
										children: "Fit window"
									})
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, {
									state: saveState,
									testid: "save"
								}),
								!phone && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, {
									label: "Look",
									align: "end",
									width: 136,
									head: "Look",
									trigger: themeName,
									items: THEMES.map((t) => ({
										id: t.id,
										label: t.name,
										hint: t.id.toUpperCase(),
										active: t.id === theme
									})),
									onPick: (t) => setTheme(t)
								}),
								!phone && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconButton, {
									label: "Shortcuts",
									onClick: () => setHelp(true),
									children: "?"
								}),
								phone && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Menu, {
									label: "More",
									bare: true,
									align: "end",
									trigger: "⋯",
									width: 40,
									items: [
										...board.workspaces.length > 1 ? board.workspaces.map((w, i) => ({
											id: `ws${i}`,
											label: `Go to ${w.name}`,
											hint: w.kind,
											active: w.id === board.active
										})) : [],
										...boardList.length > 1 ? boardList.filter((b) => b.id !== board.id).slice(0, 6).map((b) => ({
											id: `bd:${b.id}`,
											label: `Board · ${b.name}`,
											hint: b.id
										})) : [],
										{
											id: "fit",
											label: "Fit this window"
										},
										{
											id: "overview",
											label: "See everything"
										},
										{
											id: "layout",
											label: "Next layout",
											hint: ws.layout
										},
										{
											id: "look",
											label: `Look · ${themeName}`,
											hint: "A B C"
										},
										{
											id: "help",
											label: "Help"
										}
									],
									onPick: (id) => {
										if (id.startsWith("ws")) gotoWs(Number(id.slice(2)));
										else if (id.startsWith("bd:")) switchBoard(id.slice(3));
										else if (id === "fit") dispatch({
											t: "view",
											to: "window"
										});
										else if (id === "overview") dispatch({
											t: "view",
											to: "overview"
										});
										else if (id === "layout") dispatch({
											t: "layout",
											to: "next"
										});
										else if (id === "look") setTheme(THEMES[(THEMES.findIndex((t) => t.id === theme) + 1) % THEMES.length].id);
										else setHelp(true);
									}
								})
							]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "dk-bottom",
					ref: botEl,
					children: [
						hint && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "dk-hint",
							role: "status",
							"data-chrome": true,
							children: hint
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(VoiceRibbon, { s: voice }),
						phone && pager.length > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
							className: "dk-pager",
							"data-chrome": true,
							"aria-label": "Windows",
							...swipe,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconButton, {
									label: "Previous window",
									onClick: () => step(-1),
									children: "‹"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "dk-pager-mid",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: focusTitle.replace(/^Pretotype \W*\s*/i, "") }, focusTitle), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": true,
										children: pager.map((id, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { className: i === idx ? "is-on" : "" }, id))
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconButton, {
									label: "Next window",
									onClick: () => step(1),
									children: "›"
								})
							]
						}),
						demoIds.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DemoDock, {
							bus,
							ids: demoIds
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
					open: help,
					onClose: () => setHelp(false),
					title: "Move around the desk",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HelpBody, { phone })
				})
			]
		})
	});
}
function HelpBody({ phone }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "dk-help",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "dk-help-lede",
			children: "A desk is a board of windows you can tile, zoom and save. Everything here is live and every change is saved to the board."
		}), (phone ? [["Touch", [
			["Drag", "pan the canvas"],
			["Pinch", "zoom"],
			["‹ ›", "next / previous game"],
			["⋯ → See everything", "zoom out to all windows"]
		]], ["The dock", [
			["Play / Pause", "all games together"],
			["1× 5× 25×", "game speed"],
			["More", "jump era, unlock, reset"]
		]]] : [
			["Look around", [
				["Drag", "pan"],
				["Scroll / pinch", "zoom"],
				["Alt+O", "overview"],
				["Alt+F", "fit window"],
				["Alt+W", "fit workspace"]
			]],
			["Windows", [
				["Alt+H J K L", "focus"],
				["Alt+Shift+H J K L", "move"],
				["Alt+Ctrl+H J K L", "resize"],
				["Alt+Enter", "make master"],
				["Alt+Shift+Q", "close"]
			]],
			["Workspaces", [
				["Alt+1…9", "go to"],
				["Alt+Shift+1…9", "send window to"],
				["Alt+[  Alt+]", "previous / next"],
				["Alt+T", "next layout"]
			]]
		]).map(([h, items]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: h }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dl", { children: items.map(([k, v]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", { children: k.includes("+") ? k.split("+").map((x) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Kbd, { children: x }, x)) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Kbd, { children: k }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: v })] }, k)) })] }, h))]
	});
}
/** Horizontal swipe on an element: a quick sideways flick steps by ±1. */
function useSwipe(on) {
	const s = (0, import_react.useRef)(null);
	return {
		onPointerDown: (e) => {
			s.current = {
				x: e.clientX,
				y: e.clientY
			};
		},
		onPointerUp: (e) => {
			const a = s.current;
			s.current = null;
			if (!a) return;
			const dx = e.clientX - a.x, dy = e.clientY - a.y;
			if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.4) on(dx < 0 ? 1 : -1);
		}
	};
}
function findPlacement(b, id) {
	for (const { placements } of resolve(b)) {
		const p = placements.find((x) => x.id === id);
		if (p) return p;
	}
}
var GLYPH = {
	web: "◈",
	note: "✎",
	markdown: "¶",
	code: "{ }",
	repo: "⑂",
	dzi: "◩",
	video: "▶",
	image: "▣",
	audio: "♪",
	glb: "⬡",
	pdf: "❏"
};
function WindowView({ p, n, win, bus, telemetry, leaving, focused, offset, onClose, onFocus }) {
	const r = p.rect;
	const demo = !!win.props?.demo;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
		className: `dk-win${focused ? " is-focus" : ""}${p.visible ? "" : " is-hidden"}${p.titlebarOnly ? " is-bar" : ""}${leaving ? " is-leaving" : ""}`,
		"data-win": win.id,
		"data-kind": win.kind,
		style: {
			left: r.x - offset.x,
			top: r.y - offset.y,
			width: r.w,
			height: r.h,
			["--i"]: n
		},
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "dk-win-bar",
			onPointerDown: onFocus,
			"data-chrome": true,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "dk-win-glyph",
					"aria-hidden": true,
					children: GLYPH[win.kind] ?? "◇"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "dk-win-title",
					children: [p.tab ? `${p.tab.index + 1}/${p.tab.count} ` : "", win.title]
				}),
				demo && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WinTelemetry, { s: telemetry }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "dk-win-x",
					"aria-label": `close ${win.title}`,
					onPointerDown: (e) => e.stopPropagation(),
					onClick: onClose,
					children: "×"
				})
			]
		}), !p.titlebarOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "dk-win-body",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WindowBody, {
				win,
				bus,
				src: win.src ? srcOf(win.src) : void 0
			})
		})]
	});
}
/** Same-origin media cannot carry a header (video/img/iframe): they take the token in the query. */
var srcOf = (s) => withT(s);
// src/desk/boot.tsx
/**
* The spatial desk page: `/?mode=desk&board=<id>#t=<token>`. No Loro room, no relay: a board is its owner's desk,
* stored on the server that serves it (token-guarded) or, off the server, in localStorage.
*   ?board=<id>   which board (default pretotypes; unknown ids that have a seed are created from it)
*   ?test=1       exposes window.__desk for the specs
*/
async function mountDesk(root) {
	initToken();
	const q = new URLSearchParams(location.search);
	const store = await pickStore();
	const board = await openBoard(store, q.get("board") ?? "pretotypes");
	if (isHqBoard(board) && q.get("view") !== "windows") {
		const { AttentionStage } = await __vitePreload(async () => {
			const { AttentionStage } = await import("./Stage-BTJyQNqz.js");
			return { AttentionStage };
		}, __vite__mapDeps([4,1,5]));
		(0, import_client.createRoot)(root).render(/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AttentionStage, {
			boardId: board.id,
			boardName: board.name,
			theme: pickTheme()
		}));
		return;
	}
	(0, import_client.createRoot)(root).render(/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Desk, {
		initial: board,
		store,
		test: q.has("test")
	}));
}
/** An HQ board is one whose windows render live HQ views; those open on the attention stage (`?view=windows` = tiled desk). */
function isHqBoard(board) {
	return Object.values(board.windows).some((w) => typeof w.props?.hqView === "string");
}
export { mountDesk };

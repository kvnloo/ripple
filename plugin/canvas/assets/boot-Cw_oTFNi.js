const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/glb-C8GjiZZz.js","assets/protocol-CxI9IX4R.js","assets/index-DtC5E5Ca.js","assets/index-BR4qiAL9.css"])))=>i.map(i=>d[i]);
import { d as __toESM, l as require_react, o as require_jsx_runtime, s as require_client } from "./protocol-CxI9IX4R.js";
import { a as AppCardNode, i as z, n as initToken, r as withT, t as __vitePreload } from "./index-DtC5E5Ca.js";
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
function wsIndex(b, ref) {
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
			const dest = b.workspaces[wsIndex(b, c.ws)];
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
			const dest = b.workspaces[wsIndex(b, c.ws)];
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
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_client = require_client();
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
		const fit = fitImage(p, rect), v = job.view;
		const img = v && v.z !== 1 ? {
			x: rect.x + rect.w / 2 - v.cx * fit.w * v.z,
			y: rect.y + rect.h / 2 - v.cy * fit.h * v.z,
			w: fit.w * v.z,
			h: fit.h * v.z
		} : fit;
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
// src/desk/md.tsx
var import_jsx_runtime = require_jsx_runtime();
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
// src/desk/appwin.tsx
/**
* An `app` window: MCP Apps (SEP-1865) and ephemeral-ui cards as desk windows, rendered by apps-host's own `AppCardNode`.
* The desk has no P2P room, so the room here is in memory: it holds the card and its HTML blob. Calls need the
* owner's machine (`hermes ripple open` serves `/ripple-config.json` with a sandbox origin and a bridge); with no
* sandbox origin the window says so instead of faking a view. The View never runs on the desk's own origin.
*/
var VIEWER = {
	peerId: "desk",
	ownerPeerId: "desk",
	name: "desk",
	device: "desk",
	role: "room"
};
var LocalAppRoom = class {
	viewer = VIEWER;
	cardMap = /* @__PURE__ */ new Map();
	callMap = /* @__PURE__ */ new Map();
	blobs = /* @__PURE__ */ new Map();
	subs = /* @__PURE__ */ new Set();
	callSubs = /* @__PURE__ */ new Set();
	cards() {
		return [...this.cardMap.values()];
	}
	card(id) {
		return this.cardMap.get(id);
	}
	onChange(h) {
		this.subs.add(h);
		return () => {
			this.subs.delete(h);
		};
	}
	putCard(c) {
		this.cardMap.set(c.id, c);
		this.subs.forEach((f) => f());
	}
	async getBlob(ref) {
		const b = this.blobs.get(ref.sha256);
		if (!b) throw new Error("blob not in this room");
		return b;
	}
	async putBlob(bytes, mime) {
		const d = await crypto.subtle.digest("SHA-256", bytes);
		const sha256 = [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, "0")).join("");
		this.blobs.set(sha256, bytes);
		return {
			sha256,
			size: bytes.length,
			mime
		};
	}
	calls() {
		return [...this.callMap.values()];
	}
	call(id) {
		return this.callMap.get(id);
	}
	onCall(h) {
		this.callSubs.add(h);
		return () => {
			this.callSubs.delete(h);
		};
	}
	putCall(c) {
		this.callMap.set(c.id, c);
		this.callSubs.forEach((f) => f(c));
		this.subs.forEach((f) => f());
	}
};
/** The one built-in app: a counter, as ephemeral-ui (pure HTML, no tools), so the window kind is demonstrable anywhere. */
var COUNTER_HTML = `<!doctype html><meta charset=utf-8><body style="margin:0;font:15px system-ui;background:#10151b;color:#d7dde5;display:grid;place-items:center;height:100vh">
<div style="text-align:center"><div id=n style="font-size:56px;font-weight:700">0</div><button id=b style="font:inherit;padding:8px 18px;border-radius:8px;border:1px solid #4a7bd0;background:#27406f;color:inherit">+1</button><p style="opacity:.6">ephemeral-ui app window</p></div>
<script>let n=0;b.onclick=()=>{n++;document.getElementById("n").textContent=n}<\/script>`;
async function fixture(room, id) {
	return {
		id,
		type: "app",
		x: 0,
		y: 0,
		w: 480,
		h: 360,
		createdAt: 0,
		rev: 1,
		state: "live",
		author: {
			peerId: "desk",
			kind: "human",
			name: "desk"
		},
		data: {
			title: "Counter",
			source: "ephemeral-ui",
			app: {
				id: "counter",
				kind: "ephemeral-ui"
			},
			html: await room.putBlob(new TextEncoder().encode(COUNTER_HTML), "text/html"),
			csp: {},
			tools: [],
			runsOn: {
				peerId: "desk",
				name: "desk",
				machine: "this desk"
			},
			calls: []
		}
	};
}
var sandbox;
/** `/ripple-config.json`: only a page served by its owner's `hermes ripple open` has a sandbox origin. */
var sandboxOrigin = () => sandbox ??= fetch("/ripple-config.json").then((r) => r.ok ? r.json() : {}, () => ({})).then((c) => c.sandboxOrigin);
function AppWindow({ app, title }) {
	const room = (0, import_react.useMemo)(() => new LocalAppRoom(), []);
	const [card, setCard] = (0, import_react.useState)();
	const [origin, setOrigin] = (0, import_react.useState)(void 0);
	(0, import_react.useEffect)(() => {
		fixture(room, `app-${app}`).then((c) => {
			room.putCard(c);
			setCard(c);
		});
	}, [room, app]);
	(0, import_react.useEffect)(() => {
		sandboxOrigin().then((o) => setOrigin(o ?? null));
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "dk-app",
		"data-testid": `app-${app}`,
		"data-sandbox": origin ? "ready" : origin === null ? "none" : "probing",
		"data-scroll": true,
		children: card && origin ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppCardNode, {
			card,
			room,
			sandboxOrigin: origin
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "dk-note",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: title }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
				origin === null ? "This app runs in a sandbox on a separate origin. Open the desk with `hermes ripple open` to get one; static hosts have none." : "…"
			]
		})
	});
}
// src/desk/repo.tsx
var ago = (iso) => {
	if (!iso) return "";
	const d = (Date.now() - Date.parse(iso)) / 36e5;
	return d < 1 ? "just now" : d < 48 ? `${Math.round(d)}h ago` : `${Math.round(d / 24)}d ago`;
};
/** A repo window: GitHub's public metadata when it answers (private repos do not), links and the clone line always. */
function RepoCard({ slug }) {
	const [info, setInfo] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		let live = true;
		fetch(`https://api.github.com/repos/${slug}`).then((r) => r.ok ? r.json() : Promise.reject(r.status)).then((j) => live && setInfo(j), () => live && setInfo("private"));
		return () => {
			live = false;
		};
	}, [slug]);
	const i = info && info !== "private" ? info : null;
	const gh = `https://github.com/${slug}`;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "dk-repo",
		"data-testid": "repo-card",
		"data-scroll": true,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", {
				className: "dk-repo-name",
				children: slug
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "dk-repo-desc",
				children: i?.description ?? (info === "private" ? "private repo or offline: metadata unavailable" : info ? "" : "loading…")
			}),
			i && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "dk-repo-meta",
				children: [
					i.language,
					i.stargazers_count !== void 0 && `★ ${i.stargazers_count}`,
					i.open_issues_count !== void 0 && `${i.open_issues_count} open`,
					i.default_branch,
					i.pushed_at && `pushed ${ago(i.pushed_at)}`
				].filter(Boolean).join(" · ")
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "dk-repo-links",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						href: gh,
						target: "_blank",
						rel: "noreferrer",
						children: "GitHub"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						href: `${gh}/pulls`,
						target: "_blank",
						rel: "noreferrer",
						children: "PRs"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						href: `${gh}/issues`,
						target: "_blank",
						rel: "noreferrer",
						children: "issues"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						href: `${gh}/actions`,
						target: "_blank",
						rel: "noreferrer",
						children: "actions"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("code", {
				className: "dk-repo-clone",
				children: [
					"git clone https://github.com/",
					slug,
					".git"
				]
			})
		]
	});
}
// src/desk/windows.tsx
var GlbView = (0, import_react.lazy)(() => __vitePreload(() => import("./glb-C8GjiZZz.js").then((m) => ({ default: m.GlbView })), __vite__mapDeps([0,1,2,3])));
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
		case "web":
			if (typeof p.app === "string") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppWindow, {
				app: p.app,
				title: win.title
			});
			return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
				ref: p.demo ? (el) => bus.register(win.id, el) : void 0,
				src,
				title: win.title,
				loading: "lazy",
				sandbox: "allow-scripts allow-same-origin allow-popups",
				"data-testid": `frame-${win.id}`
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
		case "repo": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RepoCard, { slug: win.src ?? "" });
		case "note": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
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
/** The synced Demo Control Strip: review workspaces show it whenever their windows include live demos. */
function DemoStrip({ bus, ids, titles }) {
	const { states } = useDemo(bus);
	const live = ids.filter((i) => states.has(i));
	const playing = live.length > 0 && live.every((i) => states.get(i).playing);
	const speed = states.get(live[0] ?? "")?.speed ?? 1;
	const send = (cmd, value) => {
		bus.send(cmd, value, ids);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "dk-strip",
		"data-chrome": true,
		"data-testid": "demo-strip",
		role: "toolbar",
		"aria-label": "Demo controls",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: playing ? "on" : "",
				"data-testid": "demo-play",
				onClick: () => send(playing ? "pause" : "play"),
				children: playing ? "⏸ Pause all" : "▶ Play all"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "dk-seg",
				role: "group",
				"aria-label": "speed",
				children: SPEEDS.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					className: speed === s ? "on" : "",
					"data-testid": `demo-speed-${s}`,
					onClick: () => send("speed", s),
					children: [s, "x"]
				}, s))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: ["Jump era", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
				"data-testid": "demo-era",
				defaultValue: "",
				onChange: (e) => {
					if (e.target.value !== "") send("era", Number(e.target.value));
					e.target.value = "";
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
					value: "",
					disabled: true,
					children: "…"
				}), ERAS.map((n, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
					value: i,
					children: n
				}, n))]
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				"data-testid": "demo-unlock",
				onClick: () => send("unlock"),
				children: "Trigger unlock"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				"data-testid": "demo-reset",
				onClick: () => send("reset"),
				children: "Reset all"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "dk-telemetry",
				"data-testid": "demo-telemetry",
				children: ids.map((i) => {
					const s = states.get(i);
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						"data-win": i,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: titles[i] ?? i }),
							" ",
							s ? `${s.playing ? "▶" : "⏸"} ${s.speed}x · ${s.eras?.[s.era] ?? ERAS[s.era]} · $${fmt(s.cash)} · ${fmt(s.units)} units · ${fmt(s.t)}s` : "waiting…"
						]
					}, i);
				})
			})
		]
	});
}
// src/desk/review.tsx
var MARKS_KEY = (board) => `ripple.desk.marks.${board}`;
var loadMarks = (board) => {
	try {
		const m = JSON.parse(localStorage.getItem(MARKS_KEY(board)) ?? "");
		if (m && typeof m === "object" && m.picks && m.ink) return m;
	} catch {}
	return {
		picks: {},
		ink: {}
	};
};
var saveMarks = (board, m) => {
	try {
		localStorage.setItem(MARKS_KEY(board), JSON.stringify(m));
	} catch {}
};
var seq = 0;
/** `ripple.review/v1` events leave the desk as window messages (a hosting page, e.g. Dash, listens) and a DOM event. */
function emitReview(board, event_type, payload) {
	const ev = {
		type: "ripple.review",
		v: 1,
		event_type,
		session_id: `desk:${board}`,
		source_device: "desk",
		generation: 1,
		sequence: ++seq,
		payload
	};
	window.dispatchEvent(new CustomEvent("ripple.review", { detail: ev }));
	if (window.parent !== window) window.parent.postMessage(ev, "*");
	return ev;
}
var outline = (pts, w, h, pressure) => z(pts.map(([x, y]) => [x * w, y * h]), {
	size: 5,
	thinning: .6,
	smoothing: .5,
	simulatePressure: !pressure
});
var path = (o) => o.length ? `M${o.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join("L")}Z` : "";
/** Ink over one window, in window-normalised coordinates so it survives resize and zoom. Pen, touch and mouse all draw. */
function InkLayer({ strokes, active, onStroke }) {
	const el = (0, import_react.useRef)(null);
	const [live, setLive] = (0, import_react.useState)(null);
	const pen = (0, import_react.useRef)(false);
	const w = el.current?.clientWidth ?? 1, h = el.current?.clientHeight ?? 1;
	const at = (e) => {
		const r = el.current.getBoundingClientRect();
		return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		ref: el,
		className: `dk-ink${active ? " is-on" : ""}`,
		"data-chrome": active ? "" : void 0,
		"data-testid": "ink",
		width: "100%",
		height: "100%",
		onPointerDown: (e) => {
			if (!active) return;
			e.currentTarget.setPointerCapture(e.pointerId);
			pen.current = e.pointerType === "pen";
			setLive([at(e)]);
		},
		onPointerMove: (e) => {
			if (live) setLive([...live, at(e)]);
		},
		onPointerUp: () => {
			if (live && live.length > 1) onStroke({
				id: `s${Date.now().toString(36)}${strokes.length}`,
				pts: live
			});
			setLive(null);
		},
		children: [strokes.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: path(outline(s.pts, w, h, false)),
			fill: "#ffd54a"
		}, s.id)), live && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			d: path(outline(live, w, h, pen.current)),
			fill: "#ffd54a"
		})]
	});
}
var PICK_LABEL = {
	approve: "✓ Approve",
	reject: "✕ Reject",
	mark: "★ Mark"
};
// src/desk/modes.tsx
var title = (b, id) => b.windows[id]?.title.replace(/^Pretotype \d: /, "") ?? id;
/**
* The per-kind toolbar above the desk bar: a workspace's kind decides which controls it has.
*   review    demo strip (live pretotypes), compare lock + zoom (deep-zoom sheets), pick / ink on the focused window
*   media     one transport for every video/audio window, mute/solo, seek, live decode stats
*   build     quick-focus switcher over the workspace's windows, reload/open for the focused page
*   research  clip the focused window (or the text selected in a rendered page) into a linked note
*   free      nothing
*/
function ModeBar(c) {
	switch (c.ws.kind) {
		case "review": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ReviewBar, { ...c });
		case "media": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MediaBar, { ...c });
		case "build": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BuildBar, { ...c });
		case "research": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResearchBar, { ...c });
		default: return null;
	}
}
function ReviewBar(c) {
	const { board, ws } = c;
	const demo = ws.order.filter((id) => board.windows[id]?.props?.demo);
	const dzi = ws.order.filter((id) => board.windows[id]?.kind === "dzi");
	const f = ws.focus;
	const cur = f ? c.marks.picks[f] : void 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [demo.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DemoStrip, {
		bus: c.bus,
		ids: demo,
		titles: Object.fromEntries(demo.map((i) => [i, title(board, i)]))
	}), (dzi.length > 0 || f) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "dk-strip",
		"data-chrome": true,
		"data-testid": "review-bar",
		role: "toolbar",
		"aria-label": "Review",
		children: [dzi.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "dk-grp",
			role: "group",
			"aria-label": "compare",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: c.lock ? "on" : "",
					"data-testid": "compare-lock",
					"aria-pressed": c.lock,
					onClick: () => c.setLock(!c.lock),
					children: c.lock ? "🔒 Compare locked" : "🔓 Compare free"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: () => c.zoomImages(1.5),
					"aria-label": "zoom in sheets",
					children: "＋"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: () => c.zoomImages(1 / 1.5),
					"aria-label": "zoom out sheets",
					children: "－"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: c.fitImages,
					children: "Fit"
				})
			]
		}), f && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "dk-grp",
			role: "group",
			"aria-label": "pick",
			"data-testid": "pick-group",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", {
					className: "dk-who",
					children: title(board, f)
				}),
				Object.keys(PICK_LABEL).map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: cur === p ? "on" : "",
					"data-testid": `pick-${p}`,
					"aria-pressed": cur === p,
					onClick: () => c.onPick(f, p),
					children: PICK_LABEL[p]
				}, p)),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: c.ink ? "on" : "",
					"data-testid": "ink-toggle",
					"aria-pressed": c.ink,
					onClick: () => c.setInk(!c.ink),
					children: "✎ Ink"
				}),
				(c.marks.ink[f]?.length ?? 0) > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					onClick: () => c.clearInk(f),
					children: "Clear ink"
				})
			]
		})]
	})] });
}
var els = (c) => [...c.host.current?.querySelectorAll(`[data-ws="${c.ws.id}"] video[data-win], [data-ws="${c.ws.id}"] audio`) ?? []];
function MediaBar(c) {
	const [, tick] = (0, import_react.useState)(0);
	const [muted, setMuted] = (0, import_react.useState)(true);
	const [solo, setSolo] = (0, import_react.useState)(null);
	const [paused, setPaused] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const t = setInterval(() => tick((n) => n + 1), 500);
		return () => clearInterval(t);
	}, []);
	const media = els(c);
	const vids = media.filter((m) => m instanceof HTMLVideoElement);
	const focusVid = vids.find((v) => v.dataset.win === c.ws.focus) ?? vids[0];
	const q = focusVid?.getVideoPlaybackQuality?.();
	const s = c.stats();
	const apply = (p, m, so) => {
		for (const v of media) {
			v.dataset.want = p ? "0" : "1";
			if (p) v.pause();
			v.muted = m || so !== null && v.dataset.win !== so;
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "dk-strip",
		"data-chrome": true,
		"data-testid": "media-bar",
		role: "toolbar",
		"aria-label": "Media transport",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: !paused ? "on" : "",
				"data-testid": "media-play",
				onClick: () => {
					const p = !paused;
					setPaused(p);
					apply(p, muted, solo);
				},
				children: paused ? "▶ Play all" : "⏸ Pause all"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				"data-testid": "media-mute",
				className: muted ? "on" : "",
				"aria-pressed": muted,
				onClick: () => {
					setMuted(!muted);
					apply(paused, !muted, solo);
				},
				children: muted ? "🔇 Muted" : "🔊 Sound"
			}),
			focusVid && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					"data-testid": "media-solo",
					className: solo ? "on" : "",
					"aria-pressed": !!solo,
					onClick: () => {
						const so = solo ? null : focusVid.dataset.win ?? null;
						setSolo(so);
						setMuted(false);
						apply(paused, false, so);
					},
					children: ["Solo ", title(c.board, focusVid.dataset.win ?? "")]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "range",
					"aria-label": "seek",
					"data-testid": "media-seek",
					min: 0,
					max: Math.max(1, Math.round(focusVid.duration || 1)),
					step: .1,
					value: focusVid.currentTime || 0,
					onChange: (e) => {
						focusVid.currentTime = Number(e.target.value);
					}
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "dk-telemetry",
					"data-testid": "media-stats",
					children: [
						focusVid.videoWidth,
						"×",
						focusVid.videoHeight,
						" · ",
						q ? `${q.totalVideoFrames} decoded / ${q.droppedVideoFrames} dropped` : "decode n/a"
					]
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "dk-telemetry",
				"data-testid": "tile-stats",
				children: [
					vids.length,
					" video · tiles drawn ",
					s.drawn,
					" / missing ",
					s.missing
				]
			})
		]
	});
}
function BuildBar(c) {
	const { board, ws } = c;
	const f = ws.focus ? board.windows[ws.focus] : void 0;
	const frame = ws.focus ? c.host.current?.querySelector(`[data-win="${ws.focus}"] iframe`) : null;
	const href = f?.kind === "repo" ? `https://github.com/${f.src}` : f?.src;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "dk-strip",
		"data-chrome": true,
		"data-testid": "build-bar",
		role: "toolbar",
		"aria-label": "Build",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "dk-seg",
				role: "group",
				"aria-label": "quick focus",
				children: ws.order.map((id, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					className: id === ws.focus ? "on" : "",
					"data-testid": `qf-${id}`,
					onClick: () => {
						c.focus(id);
						c.fit(id);
					},
					title: `${board.windows[id]?.kind}`,
					children: [
						i + 1,
						" ",
						title(board, id)
					]
				}, id))
			}),
			frame && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				onClick: () => {
					frame.src = frame.src;
				},
				children: "↻ Reload"
			}),
			href && /^https?:|^\//.test(href) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
				className: "dk-btn",
				href,
				target: "_blank",
				rel: "noreferrer",
				children: "Open ↗"
			})
		]
	});
}
function ResearchBar(c) {
	const { board, ws } = c;
	const f = ws.focus ? board.windows[ws.focus] : void 0;
	const clippable = f && [
		"web",
		"pdf",
		"markdown",
		"code",
		"repo"
	].includes(f.kind);
	const clip = () => {
		const sel = window.getSelection()?.toString().trim() ?? "";
		const link = f.src ? `[${f.title}](${f.src.startsWith("/") || /^https?:/.test(f.src) ? f.src : `https://github.com/${f.src}`})` : f.title;
		c.clip(f.id, `${sel ? `> ${sel.replace(/\n+/g, "\n> ")}\n\n` : ""}— ${link}`);
	};
	const notes = ws.order.filter((id) => board.windows[id]?.props?.from);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "dk-strip",
		"data-chrome": true,
		"data-testid": "research-bar",
		role: "toolbar",
		"aria-label": "Research",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			disabled: !clippable,
			"data-testid": "clip",
			onClick: clip,
			children: [
				"✂ Clip ",
				f ? title(board, f.id) : "",
				" into a note"
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "dk-telemetry",
			"data-testid": "clips",
			children: [
				notes.length,
				" linked note",
				notes.length === 1 ? "" : "s"
			]
		})]
	});
}
// src/desk/ops.ts
/**
* Pure helpers behind the desk chrome: what the launcher builds, what the palette finds, what the minimap draws,
* and what Alt+O remembers. No DOM, so vitest covers all of it.
*
* `app` is a launcher kind, not a canvas-wm kind: an app window is a `web` window with `props.app`
* (the canvas-wm WINDOW_KINDS union is SHA-pinned; promote it there when the next canvas-wm lands).
*/
var LAUNCH_KINDS = [
	"dzi",
	"video",
	"image",
	"pdf",
	"glb",
	"web",
	"audio",
	"code",
	"markdown",
	"repo",
	"note",
	"app"
];
var EXT = [
	[/\.dzi$/i, "dzi"],
	[/\.(mp4|webm|mov|m4v|mkv)$/i, "video"],
	[/\.(png|jpe?g|webp|gif|avif|svg)$/i, "image"],
	[/\.pdf$/i, "pdf"],
	[/\.(glb|gltf)$/i, "glb"],
	[/\.(md|markdown)$/i, "markdown"],
	[/\.(mp3|wav|ogg|flac|m4a)$/i, "audio"],
	[/\.(ts|tsx|js|jsx|mjs|py|rs|go|json|css|html|sh|yaml|yml|toml|c|cc|cpp|h|java|rb|sql)$/i, "code"]
];
/** Which kind a dropped file or pasted URL most likely is. A bare `owner/repo` or a github.com link is a repo. */
function guessKind(input, mime = "") {
	const s = input.trim();
	if (mime.startsWith("video/")) return "video";
	if (mime.startsWith("image/")) return "image";
	if (mime.startsWith("audio/")) return "audio";
	if (mime === "application/pdf") return "pdf";
	if (mime.startsWith("model/gltf")) return "glb";
	const path = s.replace(/[?#].*$/, "");
	for (const [re, k] of EXT) if (re.test(path)) return k;
	if (/^[\w.-]+\/[\w.-]+$/.test(s)) return "repo";
	if (/^https?:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(s)) return "repo";
	return /^(https?:)?\/\//.test(s) || s.startsWith("/") ? "web" : "note";
}
var repoSlug = (s) => s.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\/+$/, "").replace(/\.git$/, "");
var slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32) || "x";
function uniqueId(base, taken) {
	const t = new Set(taken);
	const b = slug(base);
	if (!t.has(b)) return b;
	for (let i = 2;; i++) if (!t.has(`${b}-${i}`)) return `${b}-${i}`;
}
var titleOf = (kind, src) => kind === "repo" ? repoSlug(src) : (src.replace(/[?#].*$/, "").split("/").filter(Boolean).pop() ?? kind).slice(0, 48) || kind;
/** The window a launcher entry makes. `note` and inline markdown/code keep their text in props, not a URL. */
function makeWin(b, kind, input, title) {
	const t = title?.trim() || titleOf(kind, input);
	const id = uniqueId(`${kind}-${t}`, Object.keys(b.windows));
	const text = input.includes("\n") || kind === "note";
	if (kind === "app") return {
		id,
		kind: "web",
		title: t,
		props: { app: input.trim() || "counter" }
	};
	if (kind === "repo") return {
		id,
		kind,
		title: t,
		src: repoSlug(input)
	};
	if (text && (kind === "note" || kind === "markdown" || kind === "code")) return {
		id,
		kind,
		title: t,
		props: { text: input }
	};
	return {
		id,
		kind,
		title: t,
		src: input.trim()
	};
}
function duplicateBoard(b, id, name) {
	return {
		...structuredClone(b),
		id,
		name
	};
}
var renameBoard = (b, name) => ({
	...b,
	name
});
/** What to bring back when overview closes: the camera, the active workspace, and each workspace's focus. */
function rememberView(b, camera) {
	return {
		camera: { ...camera },
		active: b.active,
		focus: Object.fromEntries(b.workspaces.map((w) => [w.id, w.focus]))
	};
}
function restoreView(b, m) {
	const workspaces = b.workspaces.map((w) => {
		const f = m.focus[w.id];
		return f !== void 0 && (f === null || w.order.includes(f)) ? {
			...w,
			focus: f
		} : w;
	});
	return {
		...b,
		workspaces,
		active: workspaces.some((w) => w.id === m.active) ? m.active : b.active,
		camera: { ...m.camera }
	};
}
/** Subsequence match: every query char in order. Earlier and tighter matches score higher; -1 = no match. */
function fuzzy(q, text) {
	const s = text.toLowerCase(), n = q.toLowerCase().trim();
	if (!n) return 1;
	let at = 0, first = -1, last = 0;
	for (const ch of n) {
		const i = s.indexOf(ch, at);
		if (i < 0) return -1;
		if (first < 0) first = i;
		last = i;
		at = i + 1;
	}
	return 1e3 - first * 4 - (last - first) - s.length * .1 + (s.includes(n) ? 500 : 0);
}
function search(b, boards, actions, q, limit = 12) {
	const out = [];
	const add = (kind, id, label, hint) => {
		const score = fuzzy(q, `${label} ${hint}`);
		if (score >= 0) out.push({
			kind,
			id,
			label,
			hint,
			score
		});
	};
	for (const w of Object.values(b.windows)) add("window", w.id, w.title, `${w.kind}${w.src ? ` · ${w.src}` : ""}`);
	for (const w of b.workspaces) add("workspace", w.id, w.name, `workspace · ${w.kind}`);
	for (const x of boards) if (x.id !== b.id) add("board", x.id, x.name, `board · ${x.id}`);
	for (const a of actions) add("action", a.id, a.label, "action");
	return out.sort((a, b2) => b2.score - a.score).slice(0, limit);
}
/** The whole board scaled into a `w x h` box, with the viewport rect on it. The inverse is `miniToWorld`. */
function minimap(b, cam, vp, placements, w, h) {
	const bb = boardBounds(b);
	const pad = 6;
	const scale = Math.min((w - 12) / bb.w, (h - 12) / bb.h);
	const ox = pad + (w - 12 - bb.w * scale) / 2 - bb.x * scale, oy = pad + (h - 12 - bb.h * scale) / 2 - bb.y * scale;
	const r = (x, y, rw, rh) => ({
		x: x * scale + ox,
		y: y * scale + oy,
		w: rw * scale,
		h: rh * scale
	});
	const focusOf = new Map(b.workspaces.map((x) => [x.id, x.focus]));
	return {
		scale,
		ox,
		oy,
		workspaces: b.workspaces.map((x) => ({
			id: x.id,
			name: x.name,
			active: x.id === b.active,
			rect: r(x.frame.x, x.frame.y, x.frame.w, x.frame.h)
		})),
		windows: placements.flatMap(({ id, ps }) => ps.filter((p) => p.visible).map((p) => ({
			id: p.id,
			focused: b.active === id && focusOf.get(id) === p.id,
			rect: r(p.rect.x, p.rect.y, p.rect.w, p.rect.h)
		}))),
		view: r(cam.x, cam.y, vp.w / cam.zoom, vp.h / cam.zoom)
	};
}
/** A point in the minimap box -> the world point under it. */
var miniToWorld = (m, x, y) => ({
	x: (x - m.ox) / m.scale,
	y: (y - m.oy) / m.scale
});
/** Camera that keeps its zoom and centres on a world point. */
var centreOn = (cam, vp, p) => ({
	...cam,
	x: p.x - vp.w / cam.zoom / 2,
	y: p.y - vp.h / cam.zoom / 2
});
function togglePick(m, win, pick) {
	const { [win]: cur, ...rest } = m.picks;
	return {
		...m,
		picks: cur === pick ? rest : {
			...rest,
			[win]: pick
		}
	};
}
var addInk = (m, win, s) => ({
	...m,
	ink: {
		...m.ink,
		[win]: [...m.ink[win] ?? [], s]
	}
});
var clearInk = (m, win) => {
	const { [win]: _x, ...ink } = m.ink;
	return {
		...m,
		ink
	};
};
/** `ripple.review/v1` decision_pick envelope for a pick (the dock's own vocabulary). */
function pickEvent(board, win, pick, seq) {
	return {
		type: "ripple.review",
		v: 1,
		event_type: "decision_pick",
		session_id: `desk:${board}`,
		source_device: "desk",
		generation: 1,
		sequence: seq,
		payload: {
			card_id: win,
			pick: pick ?? "none"
		}
	};
}
var FIT = {
	z: 1,
	cx: .5,
	cy: .5
};
var clampView = (v) => {
	const z = Math.min(256, Math.max(1, v.z));
	const half = .5 / z;
	return {
		z,
		cx: Math.min(1 - half, Math.max(half, v.cx)),
		cy: Math.min(1 - half, Math.max(half, v.cy))
	};
};
/** Zoom by `k` keeping the image point under (fx, fy) (window fractions 0..1) fixed. */
function zoomView(v, k, fx, fy) {
	const z = Math.min(256, Math.max(1, v.z * k));
	const px = v.cx + (fx - .5) / v.z, py = v.cy + (fy - .5) / v.z;
	return clampView({
		z,
		cx: px - (fx - .5) / z,
		cy: py - (fy - .5) / z
	});
}
var panView = (v, dfx, dfy) => clampView({
	...v,
	cx: v.cx - dfx / v.z,
	cy: v.cy - dfy / v.z
});
// src/desk/chrome.tsx
/** A small form dialog: one text field (or none, for a confirm), Enter submits, Esc cancels. */
function Prompt({ title, label, initial = "", confirm, onSubmit, onCancel }) {
	const [v, setV] = (0, import_react.useState)(initial);
	const input = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		input.current?.select();
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "dk-modal",
		"data-chrome": true,
		role: "dialog",
		"aria-label": title,
		onKeyDown: (e) => {
			if (e.key === "Escape") onCancel();
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			className: "dk-card",
			onSubmit: (e) => {
				e.preventDefault();
				if (confirm || v.trim()) onSubmit(v.trim());
			},
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: title }),
				confirm ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: confirm }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: [label, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					ref: input,
					autoFocus: true,
					value: v,
					onChange: (e) => setV(e.target.value),
					"data-testid": "prompt-input"
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "dk-row",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onCancel,
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "submit",
						className: "on",
						"data-testid": "prompt-ok",
						children: "OK"
					})]
				})
			]
		})
	});
}
var HINT = {
	dzi: "URL of a .dzi pyramid",
	video: "URL of a video (8K ok)",
	image: "image URL",
	pdf: "PDF URL",
	glb: "URL of a .glb model",
	web: "any page URL",
	audio: "audio URL",
	code: "source URL, or paste code",
	markdown: "URL of a .md file, or paste markdown",
	repo: "owner/name or GitHub URL",
	note: "type a note",
	app: "built-in app id (counter)"
};
/** Add Window / Open Asset / Open App. The kind follows what you type until you pick one yourself. */
function Launcher({ board, initial, onOpen, onCancel }) {
	const [kind, setKind] = (0, import_react.useState)(initial?.kind ?? "web");
	const [pinned, setPinned] = (0, import_react.useState)(!!initial?.kind);
	const [input, setInput] = (0, import_react.useState)(initial?.input ?? "");
	const [title, setTitle] = (0, import_react.useState)("");
	const [ws, setWs] = (0, import_react.useState)(initial?.ws ?? board.active);
	const set = (v) => {
		setInput(v);
		if (!pinned && v.trim()) setKind(guessKind(v));
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "dk-modal",
		"data-chrome": true,
		role: "dialog",
		"aria-label": "Open",
		onKeyDown: (e) => {
			if (e.key === "Escape") onCancel();
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			className: "dk-card dk-launch",
			"data-testid": "launcher",
			onSubmit: (e) => {
				e.preventDefault();
				if (input.trim() || kind === "app") onOpen({
					kind,
					input: input || "counter",
					title: title || void 0,
					ws
				});
			},
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Open" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "dk-kinds",
					role: "group",
					"aria-label": "kind",
					children: LAUNCH_KINDS.map((k) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						className: k === kind ? "on" : "",
						"data-testid": `kind-${k}`,
						onClick: () => {
							setKind(k);
							setPinned(true);
						},
						children: k
					}, k))
				}),
				kind === "note" || kind === "markdown" || kind === "code" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
					autoFocus: true,
					rows: 5,
					placeholder: HINT[kind],
					value: input,
					onChange: (e) => set(e.target.value),
					"data-testid": "launch-input"
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					autoFocus: true,
					placeholder: HINT[kind],
					value: input,
					onChange: (e) => set(e.target.value),
					"data-testid": "launch-input"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					placeholder: "title (optional)",
					value: title,
					onChange: (e) => setTitle(e.target.value)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: ["into ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
					value: ws,
					onChange: (e) => setWs(e.target.value),
					children: board.workspaces.map((w) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
						value: w.id,
						children: [
							w.name,
							" · ",
							w.kind
						]
					}, w.id))
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "dk-row",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onCancel,
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "submit",
						className: "on",
						"data-testid": "launch-ok",
						children: "Open"
					})]
				})
			]
		})
	});
}
/** Type-to-find: windows, workspaces, boards and actions. Arrows preview (the camera glides there live), Enter lands, Esc restores. */
function Palette({ board, boards, actions, onPreview, onLand, onCancel }) {
	const [q, setQ] = (0, import_react.useState)("");
	const [i, setI] = (0, import_react.useState)(0);
	const hits = (0, import_react.useMemo)(() => search(board, boards, actions, q), [
		board,
		boards,
		actions,
		q
	]);
	const at = Math.min(i, Math.max(0, hits.length - 1));
	const cur = hits[at];
	(0, import_react.useEffect)(() => {
		onPreview(q || i ? cur ?? null : null);
	}, [cur?.id, cur?.kind]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "dk-modal dk-pal",
		"data-chrome": true,
		role: "dialog",
		"aria-label": "Find",
		"data-testid": "palette",
		onKeyDown: (e) => {
			if (e.key === "Escape") {
				e.preventDefault();
				onCancel();
			} else if (e.key === "ArrowDown" || e.ctrlKey && e.key === "n") {
				e.preventDefault();
				setI(Math.min(hits.length - 1, at + 1));
			} else if (e.key === "ArrowUp" || e.ctrlKey && e.key === "p") {
				e.preventDefault();
				setI(Math.max(0, at - 1));
			} else if (e.key === "Enter" && cur) {
				e.preventDefault();
				onLand(cur);
			}
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "dk-card",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				autoFocus: true,
				placeholder: "Find a window, workspace, board or action…",
				value: q,
				onChange: (e) => {
					setQ(e.target.value);
					setI(0);
				},
				"data-testid": "palette-input"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
				role: "listbox",
				children: [hits.map((h, k) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					role: "option",
					"aria-selected": k === at,
					className: k === at ? "on" : "",
					"data-testid": `hit-${h.kind}-${h.id}`,
					onMouseEnter: () => setI(k),
					onClick: () => onLand(h),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: h.label }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: h.hint })]
				}, `${h.kind}:${h.id}`)), hits.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
					className: "dk-none",
					children: "no match"
				})]
			})]
		})
	});
}
var MW = 200;
var MH = 130;
/** Corner overview of the whole board: every workspace, the focused window, and the viewport. Click or drag to jump. */
function Minimap({ board, cam, vp, placements, onJump }) {
	const m = (0, import_react.useMemo)(() => minimap(board, cam, vp, placements, MW, MH), [
		board,
		cam,
		vp,
		placements
	]);
	const drag = (0, import_react.useRef)(false);
	const go = (e) => {
		const r = e.currentTarget.getBoundingClientRect();
		onJump(miniToWorld(m, e.clientX - r.left, e.clientY - r.top));
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
		className: "dk-mini",
		"data-chrome": true,
		"data-testid": "minimap",
		width: MW,
		height: MH,
		role: "img",
		"aria-label": "board overview",
		onPointerDown: (e) => {
			drag.current = true;
			e.currentTarget.setPointerCapture(e.pointerId);
			go(e);
		},
		onPointerMove: (e) => {
			if (drag.current) go(e);
		},
		onPointerUp: () => {
			drag.current = false;
		},
		children: [
			m.workspaces.map((w) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				...w.rect,
				className: `mm-ws${w.active ? " on" : ""}`,
				"data-mm": w.id,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("title", { children: w.name })
			}, w.id)),
			m.windows.map((w) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				...w.rect,
				className: `mm-win${w.focused ? " on" : ""}`,
				"data-focused": w.focused || void 0
			}, w.id)),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("rect", {
				...m.view,
				className: "mm-view",
				"data-testid": "minimap-view"
			})
		]
	});
}
var kindOptions = WORKSPACE_KINDS;
/** Add or edit a workspace: its name, its functional kind and the project (repo) it belongs to. */
function WorkspaceForm({ title, initial, board, canDelete, onSubmit, onDelete, onCancel }) {
	const [name, setName] = (0, import_react.useState)(initial.name);
	const [kind, setKind] = (0, import_react.useState)(initial.kind);
	const [project, setProject] = (0, import_react.useState)(initial.project ?? "");
	const [pn, setPn] = (0, import_react.useState)("");
	const [repo, setRepo] = (0, import_react.useState)("");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "dk-modal",
		"data-chrome": true,
		role: "dialog",
		"aria-label": title,
		onKeyDown: (e) => {
			if (e.key === "Escape") onCancel();
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			className: "dk-card",
			"data-testid": "ws-form",
			onSubmit: (e) => {
				e.preventDefault();
				if (!name.trim()) return;
				onSubmit({
					name: name.trim(),
					kind,
					...project === "+" ? pn.trim() ? { newProject: {
						name: pn.trim(),
						repo: repo.trim() || void 0
					} } : {} : project ? { project } : {}
				});
			},
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: title }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: ["name", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					autoFocus: true,
					value: name,
					onChange: (e) => setName(e.target.value),
					"data-testid": "ws-name"
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: ["kind", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
					value: kind,
					onChange: (e) => setKind(e.target.value),
					"data-testid": "ws-kind",
					children: kindOptions.map((k) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: k }, k))
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { children: ["project", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
					value: project,
					onChange: (e) => setProject(e.target.value),
					"data-testid": "ws-project",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "",
							children: "(none)"
						}),
						board.projects.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
							value: p.id,
							children: [p.name, p.repo ? ` · ${p.repo}` : ""]
						}, p.id)),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
							value: "+",
							children: "new project…"
						})
					]
				})] }),
				project === "+" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					placeholder: "project name",
					value: pn,
					onChange: (e) => setPn(e.target.value),
					"data-testid": "ws-newproject"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					placeholder: "repo (owner/name, optional)",
					value: repo,
					onChange: (e) => setRepo(e.target.value)
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "dk-row",
					children: [
						canDelete && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "dk-danger",
							"data-testid": "ws-delete",
							onClick: onDelete,
							children: "Delete workspace"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onCancel,
							children: "Cancel"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							className: "on",
							"data-testid": "ws-ok",
							children: "OK"
						})
					]
				})
			]
		})
	});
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
var SEEDS = {
	pretotypes,
	"dirt-to-ai": dirtToAi,
	quackles,
	kinds,
	perf: () => perf()
};
/** One workspace per functional kind, each with the controls its kind adds. Short, so the modes are easy to try. */
function kinds() {
	let b = newBoard("kinds", "Workspace kinds");
	b = run(b, [
		{
			t: "renameWorkspace",
			name: "review",
			kind: "review"
		},
		{
			t: "layout",
			to: "grid"
		},
		...DIRT_STYLES.slice(0, 2).map((s) => open(dzi(`style-${s}`, `Style ${s}`, `/tiles/dirt-to-ai/styles/${s}/sheet.dzi`))),
		{
			t: "newWorkspace",
			id: "ws-build",
			name: "build",
			kind: "build",
			layout: "master-stack"
		},
		open({
			id: "app-counter",
			kind: "web",
			title: "Counter (app)",
			props: { app: "counter" }
		}),
		open({
			id: "b-repo",
			kind: "repo",
			title: "kvnloo/ripple",
			src: "kvnloo/ripple"
		}),
		{
			t: "newWorkspace",
			id: "ws-research",
			name: "research",
			kind: "research",
			layout: "columns"
		},
		open({
			id: "r-md",
			kind: "markdown",
			title: "Markdown",
			props: { text: MD_SAMPLE }
		}),
		open({
			id: "r-code",
			kind: "code",
			title: "Code",
			props: {
				text: CODE_SAMPLE,
				lang: "ts"
			}
		}),
		{
			t: "newWorkspace",
			id: "ws-media",
			name: "media",
			kind: "media",
			layout: "grid"
		},
		open({
			id: "m-glb",
			kind: "glb",
			title: "3D (GLB)",
			src: GLB_SAMPLE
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
	return b;
}
// src/desk/Desk.tsx
/** A camera move longer than this many ms is a tween; panning and wheel zoom set the camera directly. */
var TWEEN_MS = 380;
var ease = (t) => 1 - (1 - t) ** 3;
var reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
var isView = (c) => c.t === "view" || c.t === "camera";
var go = (id) => {
	const q = new URLSearchParams(location.search);
	q.set("board", id);
	location.search = q.toString();
};
function Desk({ initial, store, test }) {
	const [board, setBoard] = (0, import_react.useState)(initial);
	const boardRef = (0, import_react.useRef)(initial);
	const cam = (0, import_react.useRef)(initial.camera);
	const host = (0, import_react.useRef)(null);
	const dock = (0, import_react.useRef)(null);
	const world = (0, import_react.useRef)(null);
	const canvas = (0, import_react.useRef)(null);
	const vp = (0, import_react.useRef)({
		w: 1440,
		h: 900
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
	const [saveState, setSaveState] = (0, import_react.useState)("saved");
	const [help, setHelp] = (0, import_react.useState)(false);
	const [ready, setReady] = (0, import_react.useState)(0);
	const [dialog, setDialog] = (0, import_react.useState)(null);
	const [boards, setBoards] = (0, import_react.useState)([]);
	const [mini, setMini] = (0, import_react.useState)(true);
	const [camView, setCamView] = (0, import_react.useState)(initial.camera);
	const [notice, setNotice] = (0, import_react.useState)("");
	const views = (0, import_react.useRef)({});
	const [lock, setLockState] = (0, import_react.useState)(true);
	const lockRef = (0, import_react.useRef)(true);
	const [marks, setMarks] = (0, import_react.useState)(() => loadMarks(initial.id));
	const [ink, setInk] = (0, import_react.useState)(false);
	const bus = (0, import_react.useMemo)(() => new DemoBus(), []);
	const placements = (0, import_react.useMemo)(() => resolve(board), [board]);
	const ws = activeWorkspace(board);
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
	const commit = (0, import_react.useCallback)((next, animate) => {
		if (animate && !reduced()) tween.current = {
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
	const dispatch = (0, import_react.useCallback)((c) => {
		const next = reduce({
			...boardRef.current,
			camera: cam.current
		}, c, { viewport: vp.current });
		commit(next, isView(c));
	}, [commit]);
	const dispatchAll = (0, import_react.useCallback)((cs) => {
		let cur = {
			...boardRef.current,
			camera: cam.current
		};
		for (const c of cs) cur = reduce(cur, c, { viewport: vp.current });
		commit(cur, cs.some(isView));
	}, [commit]);
	(0, import_react.useEffect)(() => {
		store.list().then((l) => setBoards([...l, ...Object.keys(SEEDS).filter((id) => !l.some((x) => x.id === id)).map((id) => ({
			id,
			name: id
		}))]), () => {});
	}, [
		store,
		board.id,
		board.name
	]);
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
		const ro = new ResizeObserver(() => {
			const r = el.getBoundingClientRect();
			vp.current = {
				w: r.width,
				h: Math.max(200, r.height - (dock.current?.offsetHeight ?? 0))
			};
			dirty.current = true;
		});
		ro.observe(el);
		if (dock.current) ro.observe(dock.current);
		let raf = 0, lastMini = 0;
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
			if (now - lastMini > 80) {
				lastMini = now;
				setCamView(c);
			}
			world.current.style.transform = `scale(${c.zoom}) translate(${-c.x}px, ${-c.y}px)`;
			const cv = canvas.current;
			if (cv.width !== Math.round(v.w * dpr) || cv.height !== Math.round(v.h * dpr)) {
				cv.width = Math.round(v.w * dpr);
				cv.height = Math.round(v.h * dpr);
			}
			const ctx = cv.getContext("2d");
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.clearRect(0, 0, v.w, v.h);
			const jobs = [];
			for (const { placements, ws: w0 } of resolve(boardRef.current)) for (const p of placements) {
				const w = boardRef.current.windows[p.id];
				if (!w || w.kind !== "dzi" || !w.src || !p.visible) continue;
				const py = pyramids.current.get(w.src);
				if (!py || typeof py === "string" || !onScreen(c, v, p.rect)) continue;
				const a = worldToScreen(c, p.rect.x, p.rect.y);
				const rect = {
					x: a.x,
					y: a.y + 28 * c.zoom,
					w: p.rect.w * c.zoom,
					h: (p.rect.h - 28) * c.zoom
				};
				const view = lockRef.current ? views.current[`ws:${w0.id}`] : views.current[p.id];
				jobs.push({
					pyramid: py,
					rect,
					view,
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
		raf = requestAnimationFrame(frame);
		return () => {
			cancelAnimationFrame(raf);
			ro.disconnect();
		};
	}, [cache, persist]);
	(0, import_react.useEffect)(() => {
		dirty.current = true;
	}, [
		board,
		ready,
		lock,
		marks
	]);
	const viewKey = (0, import_react.useCallback)((winId) => lockRef.current ? `ws:${activeWorkspace(boardRef.current).id}` : winId, []);
	const setView = (0, import_react.useCallback)((winId, v) => {
		views.current[viewKey(winId)] = v;
		dirty.current = true;
	}, [viewKey]);
	const getView = (0, import_react.useCallback)((winId) => views.current[viewKey(winId)] ?? FIT, [viewKey]);
	const setLock = (0, import_react.useCallback)((v) => {
		const w = activeWorkspace(boardRef.current);
		if (v && w.focus) views.current[`ws:${w.id}`] = views.current[w.focus] ?? views.current[`ws:${w.id}`] ?? FIT;
		lockRef.current = v;
		setLockState(v);
		dirty.current = true;
	}, []);
	const dziIds = (0, import_react.useCallback)(() => {
		return activeWorkspace(boardRef.current).order.filter((id) => boardRef.current.windows[id]?.kind === "dzi");
	}, []);
	const zoomImages = (0, import_react.useCallback)((k) => {
		for (const id of lockRef.current ? dziIds().slice(0, 1) : dziIds()) setView(id, zoomView(getView(id), k, .5, .5));
	}, [
		dziIds,
		getView,
		setView
	]);
	const fitImages = (0, import_react.useCallback)(() => {
		for (const id of dziIds()) setView(id, FIT);
	}, [dziIds, setView]);
	const onPick = (0, import_react.useCallback)((winId, p) => {
		setMarks((m) => {
			const n = togglePick(m, winId, p);
			saveMarks(boardRef.current.id, n);
			emitReview(boardRef.current.id, "decision_pick", pickEvent(boardRef.current.id, winId, n.picks[winId] ?? null, 0).payload);
			return n;
		});
	}, []);
	const onStroke = (0, import_react.useCallback)((winId, s) => {
		setMarks((m) => {
			const n = addInk(m, winId, s);
			saveMarks(boardRef.current.id, n);
			emitReview(boardRef.current.id, "annotation_commit", {
				card_id: winId,
				stroke_id: s.id,
				points: s.pts.length
			});
			return n;
		});
	}, []);
	const onClearInk = (0, import_react.useCallback)((winId) => setMarks((m) => {
		const n = clearInk(m, winId);
		saveMarks(boardRef.current.id, n);
		return n;
	}), []);
	const flush = (0, import_react.useCallback)(async () => {
		window.clearTimeout(saveTimer.current);
		await store.save({
			...boardRef.current,
			camera: cam.current
		});
	}, [store]);
	const createBoard = (0, import_react.useCallback)(async (name) => {
		const id = uniqueId(name, boards.map((b) => b.id));
		await flush();
		await store.save(newBoard(id, name));
		go(id);
	}, [
		boards,
		flush,
		store
	]);
	const dupBoard = (0, import_react.useCallback)(async () => {
		const id = uniqueId(`${boardRef.current.id}-copy`, boards.map((b) => b.id));
		await flush();
		await store.save(duplicateBoard({
			...boardRef.current,
			camera: cam.current
		}, id, `${boardRef.current.name} copy`));
		go(id);
	}, [
		boards,
		flush,
		store
	]);
	const deleteBoard = (0, import_react.useCallback)(async () => {
		const id = boardRef.current.id;
		window.clearTimeout(saveTimer.current);
		await store.remove(id);
		saveMarksReset(id);
		go(boards.find((b) => b.id !== id)?.id ?? "pretotypes");
	}, [boards, store]);
	const openWin = (0, import_react.useCallback)((l) => {
		const win = makeWin(boardRef.current, l.kind, l.input, l.title);
		dispatchAll([
			...l.ws && l.ws !== boardRef.current.active ? [{
				t: "goto",
				ws: l.ws
			}] : [],
			{
				t: "open",
				win
			},
			{
				t: "view",
				to: "window"
			}
		]);
		setDialog(null);
	}, [dispatchAll]);
	const clip = (0, import_react.useCallback)((from, text) => {
		const b = boardRef.current, src = b.windows[from];
		const id = uniqueId(`clip-${from}`, Object.keys(b.windows));
		dispatch({
			t: "open",
			win: {
				id,
				kind: "note",
				title: `Clip: ${src?.title ?? from}`,
				props: {
					text,
					from
				}
			}
		});
	}, [dispatch]);
	const overview = (0, import_react.useRef)(null);
	const toggleOverview = (0, import_react.useCallback)(() => {
		const cur = {
			...boardRef.current,
			camera: cam.current
		};
		if (overview.current) {
			const next = restoreView(cur, overview.current);
			overview.current = null;
			commit(next, true);
		} else {
			overview.current = rememberView(cur, cam.current);
			dispatch({
				t: "view",
				to: "overview"
			});
		}
	}, [commit, dispatch]);
	const palMemo = (0, import_react.useRef)(null);
	const actions = (0, import_react.useMemo)(() => [
		{
			id: "overview",
			label: "Toggle overview"
		},
		{
			id: "launch",
			label: "Open window / asset / app…"
		},
		{
			id: "ws-new",
			label: "New workspace…"
		},
		{
			id: "board-new",
			label: "New board…"
		},
		{
			id: "group",
			label: "Group focused window with its neighbour"
		},
		{
			id: "minimap",
			label: "Toggle minimap"
		},
		...LAYOUTS.map((l) => ({
			id: `layout:${l}`,
			label: `Layout: ${l}`
		}))
	], []);
	const target = (0, import_react.useCallback)((h) => {
		if (!h) return null;
		const cur = {
			...boardRef.current,
			camera: cam.current
		};
		if (h.kind === "window") return reduce(reduce(cur, {
			t: "focus",
			to: { id: h.id }
		}), {
			t: "view",
			to: "window"
		}, { viewport: vp.current }).camera;
		if (h.kind === "workspace") return reduce(reduce(cur, {
			t: "goto",
			ws: h.id
		}), {
			t: "view",
			to: "workspace"
		}, { viewport: vp.current }).camera;
		return null;
	}, []);
	const openPalette = (0, import_react.useCallback)(() => {
		palMemo.current = rememberView({
			...boardRef.current,
			camera: cam.current
		}, cam.current);
		setDialog({ t: "palette" });
	}, []);
	const closePalette = (0, import_react.useCallback)((restore) => {
		const m = palMemo.current;
		palMemo.current = null;
		setDialog(null);
		if (restore && m) commit(restoreView({
			...boardRef.current,
			camera: cam.current
		}, m), true);
	}, [commit]);
	const landHit = (0, import_react.useCallback)((h) => {
		palMemo.current = null;
		setDialog(null);
		if (h.kind === "window") dispatchAll([{
			t: "focus",
			to: { id: h.id }
		}, {
			t: "view",
			to: "window"
		}]);
		else if (h.kind === "workspace") dispatchAll([{
			t: "goto",
			ws: h.id
		}, {
			t: "view",
			to: "workspace"
		}]);
		else if (h.kind === "board") flush().then(() => go(h.id));
		else if (h.id === "overview") toggleOverview();
		else if (h.id === "launch") setDialog({ t: "launch" });
		else if (h.id === "ws-new") setDialog({ t: "ws-new" });
		else if (h.id === "board-new") setDialog({ t: "board-new" });
		else if (h.id === "group") dispatch({ t: "toggleGroup" });
		else if (h.id === "minimap") setMini((m) => !m);
		else if (h.id.startsWith("layout:")) dispatch({
			t: "layout",
			to: h.id.slice(7)
		});
	}, [
		dispatch,
		dispatchAll,
		flush,
		toggleOverview
	]);
	(0, import_react.useEffect)(() => {
		const on = (e) => {
			if (e.altKey && e.code === "Space" && !e.shiftKey || (e.metaKey || e.ctrlKey) && !e.altKey && e.code === "KeyK" || e.metaKey && e.ctrlKey && e.code === "KeyG") {
				e.preventDefault();
				if (dialogRef.current?.t === "palette") closePalette(true);
				else openPalette();
				return;
			}
			if (e.target?.closest("input,textarea,select,[contenteditable]")) return;
			if (dialogRef.current) return;
			if (e.key === "?") {
				setHelp((h) => !h);
				return;
			}
			if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.code === "KeyO") {
				e.preventDefault();
				toggleOverview();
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
	}, [
		km,
		dispatch,
		openPalette,
		closePalette,
		toggleOverview
	]);
	const dialogRef = (0, import_react.useRef)(null);
	dialogRef.current = dialog;
	(0, import_react.useEffect)(() => {
		const el = host.current;
		const pts = /* @__PURE__ */ new Map();
		let moved = 0, pinch = 0, downAt = {
			x: 0,
			y: 0
		};
		let imgDrag = null;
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
		const dziAt = (t) => {
			return (t?.closest?.("article.dk-win[data-kind=\"dzi\"]"))?.dataset.win ?? null;
		};
		const down = (e) => {
			if (e.target.closest("[data-chrome]")) return;
			el.setPointerCapture(e.pointerId);
			el.classList.add("is-dragging");
			pts.set(e.pointerId, rel(e));
			downAt = rel(e);
			moved = 0;
			const d = dziAt(e.target);
			imgDrag = d && getView(d).z > 1 ? d : null;
			if (pts.size === 2) {
				const [a, b] = [...pts.values()];
				pinch = Math.hypot(a.x - b.x, a.y - b.y);
				imgDrag = null;
			}
		};
		const move = (e) => {
			const p = pts.get(e.pointerId);
			if (!p) return;
			const n = rel(e);
			if (pts.size === 1) {
				moved += Math.abs(n.x - p.x) + Math.abs(n.y - p.y);
				const c = cam.current;
				if (imgDrag) {
					const rect = el.querySelector(`[data-win="${imgDrag}"]`).getBoundingClientRect();
					setView(imgDrag, panView(getView(imgDrag), (n.x - p.x) / rect.width, (n.y - p.y) / rect.height));
				} else set({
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
			imgDrag = null;
			if (pts.size === 0) el.classList.remove("is-dragging");
		};
		const wheel = (e) => {
			if (e.target.closest("[data-scroll]")) return;
			e.preventDefault();
			const r = rel(e), c = cam.current;
			const mouseWheel = e.deltaMode === 1 || e.deltaX === 0 && Number.isInteger(e.deltaY) && Math.abs(e.deltaY) >= 40;
			const zooming = e.ctrlKey || e.metaKey || mouseWheel;
			const d = dziAt(e.target);
			if (d && zooming && !e.shiftKey) {
				const box = el.querySelector(`[data-win="${d}"]`).getBoundingClientRect();
				setView(d, zoomView(getView(d), Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0015)), (e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height));
				return;
			}
			if (zooming) set(zoomAt(c, Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0015)), r.x, r.y));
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
	}, [
		dispatch,
		persist,
		getView,
		setView
	]);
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
	const onDrop = (0, import_react.useCallback)((e) => {
		e.preventDefault();
		const f = e.dataTransfer.files[0];
		const text = e.dataTransfer.getData("text/uri-list") || e.dataTransfer.getData("text/plain");
		if (f) openWin({
			kind: guessKind(f.name, f.type),
			input: URL.createObjectURL(f),
			title: f.name,
			ws: boardRef.current.active
		});
		else if (text.trim()) setDialog({
			t: "launch",
			init: {
				input: text.trim().split("\n")[0],
				kind: guessKind(text.trim()),
				ws: boardRef.current.active
			}
		});
	}, [openWin]);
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
			stats: () => frames.current,
			views: () => views.current
		};
	}, [
		test,
		dispatch,
		cache
	]);
	(0, import_react.useEffect)(() => {
		const flushNow = () => {
			if (saveTimer.current) {
				window.clearTimeout(saveTimer.current);
				store.save({
					...boardRef.current,
					camera: cam.current
				});
			}
		};
		window.addEventListener("pagehide", flushNow);
		return () => window.removeEventListener("pagehide", flushNow);
	}, [store]);
	(0, import_react.useEffect)(() => {
		if (!notice) return;
		const t = setTimeout(() => setNotice(""), 3500);
		return () => clearTimeout(t);
	}, [notice]);
	const wsEdit = ws;
	const submitWs = (v, editing) => {
		const cs = [];
		let project = v.project;
		if (v.newProject) {
			project = uniqueId(v.newProject.name, board.projects.map((p) => p.id));
			cs.push({
				t: "project",
				id: project,
				name: v.newProject.name,
				repo: v.newProject.repo
			});
		}
		if (editing) cs.push({
			t: "renameWorkspace",
			name: v.name,
			kind: v.kind,
			project: project ?? null
		});
		else cs.push({
			t: "newWorkspace",
			id: uniqueId(v.name, board.workspaces.map((w) => w.id)),
			name: v.name,
			kind: v.kind,
			project
		}, {
			t: "view",
			to: "workspace"
		});
		dispatchAll(cs);
		setDialog(null);
	};
	const focusedGroup = ws.focus ? placements.find((r) => r.ws.id === ws.id)?.placements.find((p) => p.id === ws.focus)?.group : void 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "dk",
		ref: host,
		"data-testid": "desk",
		"data-board": board.id,
		onDragOver: (e) => e.preventDefault(),
		onDrop,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
				className: "dk-tiles",
				ref: canvas,
				"data-testid": "desk-tiles"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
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
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { children: w.kind }),
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: w.layout }),
							w.project && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", { children: [" · ", board.projects.find((p) => p.id === w.project)?.name ?? w.project] })
						]
					}), ps.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WindowView, {
						bus,
						p,
						win: board.windows[p.id],
						floating: !!w.floating[p.id],
						zoom: () => cam.current.zoom,
						offset: w.frame,
						focused: w.id === board.active && w.focus === p.id,
						pick: marks.picks[p.id],
						strokes: marks.ink[p.id] ?? [],
						inking: ink && w.id === board.active && w.focus === p.id,
						onClose: () => dispatch({
							t: "close",
							id: p.id
						}),
						onFocus: () => dispatch({
							t: "focus",
							to: { id: p.id }
						}),
						onFloat: (rect) => dispatch({
							t: "floatRect",
							id: p.id,
							rect
						}),
						onSwap: (other) => dispatch({
							t: "swap",
							a: p.id,
							b: other
						}),
						onStroke: (s) => onStroke(p.id, s)
					}, p.id))]
				}, w.id))
			}),
			mini && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minimap, {
				board,
				cam: camView,
				vp: vp.current,
				placements: placements.map((r) => ({
					id: r.ws.id,
					ps: r.placements
				})),
				onJump: (pt) => dispatch({
					t: "camera",
					cam: centreOn(cam.current, vp.current, pt)
				})
			}),
			notice && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "dk-notice",
				role: "status",
				"data-chrome": true,
				children: notice
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "dk-dock",
				ref: dock,
				"data-chrome": true,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ModeBar, {
					board,
					ws,
					bus,
					host,
					marks,
					onPick,
					ink,
					setInk,
					clearInk: onClearInk,
					lock,
					setLock,
					zoomImages,
					fitImages,
					focus: (id) => dispatch({
						t: "focus",
						to: { id }
					}),
					fit: () => dispatch({
						t: "view",
						to: "window"
					}),
					clip,
					stats: () => frames.current
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
					className: "dk-bar",
					"data-chrome": true,
					"data-testid": "bar",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "dk-seg dk-modes",
							role: "group",
							"aria-label": "mode",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									className: "on",
									href: "#desk",
									"aria-current": "page",
									children: "Desk"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: `${location.pathname}`,
									"data-testid": "mode-room",
									children: "Room"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: `${location.pathname}?mode=dock`,
									"data-testid": "mode-dock",
									children: "Dock"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "dk-boardsel",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
								"aria-label": "board",
								"data-testid": "board-select",
								value: board.id,
								onChange: (e) => void flush().then(() => go(e.target.value)),
								children: (boards.some((b) => b.id === board.id) ? boards.map((b) => b.id === board.id ? {
									...b,
									name: board.name
								} : b) : [{
									id: board.id,
									name: board.name
								}, ...boards]).map((b) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: b.id,
									children: b.name
								}, b.id))
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("details", {
								className: "dk-menu",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("summary", {
									"aria-label": "board actions",
									"data-testid": "board-menu",
									children: "⋯"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									role: "menu",
									onClick: (e) => {
										e.currentTarget.closest("details").open = false;
									},
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											role: "menuitem",
											"data-testid": "board-new",
											onClick: () => setDialog({ t: "board-new" }),
											children: "New board…"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											role: "menuitem",
											"data-testid": "board-dup",
											onClick: () => void dupBoard(),
											children: "Duplicate"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											role: "menuitem",
											"data-testid": "board-rename",
											onClick: () => setDialog({ t: "board-rename" }),
											children: "Rename…"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											role: "menuitem",
											className: "dk-danger",
											"data-testid": "board-delete",
											onClick: () => setDialog({ t: "board-delete" }),
											children: "Delete…"
										})
									]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "dk-tabs",
							children: [
								board.workspaces.map((w, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									className: w.id === board.active ? "on" : "",
									"data-testid": `ws-${w.id}`,
									title: `${w.kind} · Alt+${i + 1}`,
									onClick: () => {
										dispatch({
											t: "goto",
											ws: i + 1
										});
										dispatch({
											t: "view",
											to: "workspace"
										});
									},
									children: w.name
								}, w.id)),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									"data-testid": "ws-add",
									"aria-label": "add workspace",
									onClick: () => setDialog({ t: "ws-new" }),
									children: "＋"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									"data-testid": "ws-edit",
									"aria-label": "edit workspace",
									title: "rename · kind · project · delete",
									onClick: () => setDialog({ t: "ws-edit" }),
									children: "⚙"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "dk-tools",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									"data-testid": "open",
									onClick: () => setDialog({ t: "launch" }),
									children: "＋ Open"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									"data-testid": "find",
									onClick: openPalette,
									title: "Alt+Space · ⌘K",
									children: "Find"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									"aria-label": "layout",
									value: ws.layout,
									onChange: (e) => dispatch({
										t: "layout",
										to: e.target.value
									}),
									children: LAYOUTS.map((l) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: l }, l))
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									className: focusedGroup ? "on" : "",
									"data-testid": "group",
									"aria-pressed": !!focusedGroup,
									title: "Alt+G group · Alt+Shift+[ ] cycle",
									onClick: () => dispatch({ t: "toggleGroup" }),
									children: focusedGroup ? `Group ${focusedGroup.index + 1}/${focusedGroup.count}` : "Group"
								}),
								focusedGroup && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									"aria-label": "previous in group",
									"data-testid": "group-prev",
									onClick: () => dispatch({
										t: "cycleGroup",
										by: -1
									}),
									children: "‹"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									"aria-label": "next in group",
									"data-testid": "group-next",
									onClick: () => dispatch({
										t: "cycleGroup",
										by: 1
									}),
									children: "›"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: toggleOverview,
									"data-testid": "overview",
									title: "Alt+O",
									children: "overview"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => dispatch({
										t: "view",
										to: "window"
									}),
									title: "Alt+F",
									children: "fit"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									className: mini ? "on" : "",
									"aria-pressed": mini,
									"data-testid": "minimap-toggle",
									onClick: () => setMini((m) => !m),
									children: "map"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => setHelp((h) => !h),
									"aria-label": "keys",
									children: "?"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("em", {
									"data-testid": "save",
									"data-state": saveState,
									children: saveState
								})
							]
						})
					]
				})]
			}),
			help && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
				className: "dk-help",
				"data-chrome": true,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { children: HELP })
			}),
			dialog?.t === "board-new" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Prompt, {
				title: "New board",
				label: "name",
				onSubmit: (n) => void createBoard(n),
				onCancel: () => setDialog(null)
			}),
			dialog?.t === "board-rename" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Prompt, {
				title: "Rename board",
				label: "name",
				initial: board.name,
				onSubmit: (n) => {
					commit(renameBoard({
						...boardRef.current,
						camera: cam.current
					}, n), false);
					setDialog(null);
				},
				onCancel: () => setDialog(null)
			}),
			dialog?.t === "board-delete" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Prompt, {
				title: `Delete “${board.name}”?`,
				confirm: "This removes the saved board. Its windows are not touched on disk.",
				onSubmit: () => void deleteBoard(),
				onCancel: () => setDialog(null)
			}),
			dialog?.t === "ws-new" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WorkspaceForm, {
				title: "New workspace",
				board,
				initial: {
					name: "",
					kind: "free"
				},
				onSubmit: (v) => submitWs(v, false),
				onCancel: () => setDialog(null)
			}),
			dialog?.t === "ws-edit" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WorkspaceForm, {
				title: "Workspace",
				board,
				initial: {
					name: wsEdit.name,
					kind: wsEdit.kind,
					project: wsEdit.project
				},
				canDelete: board.workspaces.length > 1,
				onSubmit: (v) => submitWs(v, true),
				onDelete: () => {
					dispatch({ t: "closeWorkspace" });
					setDialog(null);
				},
				onCancel: () => setDialog(null)
			}),
			dialog?.t === "launch" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Launcher, {
				board,
				initial: dialog.init,
				onOpen: openWin,
				onCancel: () => setDialog(null)
			}),
			dialog?.t === "palette" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Palette, {
				board,
				boards,
				actions,
				onPreview: (h) => {
					const c = target(h);
					if (c) {
						tween.current = {
							from: cam.current,
							to: c,
							t0: performance.now()
						};
						if (reduced()) {
							cam.current = c;
							tween.current = null;
						}
						dirty.current = true;
					}
				},
				onLand: landHit,
				onCancel: () => closePalette(true)
			})
		]
	});
}
function saveMarksReset(id) {
	try {
		localStorage.removeItem(`ripple.desk.marks.${id}`);
	} catch {}
}
var HELP = `Alt+Space / ⌘K / Super+Ctrl+G  find anything (Enter lands, Esc restores)
Alt+h/j/k/l or arrows  focus      Alt+Shift+…  move window
Alt+Ctrl+…             resize     Alt+1..9     workspace
Alt+Shift+1..9         send to    Alt+[ ]      prev / next
Alt+T  next layout    Alt+Enter  make master
Alt+Shift+Space float  Alt+Shift+Q close
Alt+G group           Alt+Shift+[ ]  cycle group
Alt+F  fit window     Alt+W fit workspace   Alt+O overview (again = back exactly)
Alt+= / Alt+-  zoom   drag = pan   wheel = zoom   pinch = zoom
over a sheet: wheel zooms the sheet, drag pans it (Compare lock links them)
drag a title bar to move a floating window or swap a tiled one; corner grip resizes`;
function findPlacement(b, id) {
	for (const { placements } of resolve(b)) {
		const p = placements.find((x) => x.id === id);
		if (p) return p;
	}
}
function WindowView({ p, win, bus, focused, offset, floating, zoom, pick, strokes, inking, onClose, onFocus, onFloat, onSwap, onStroke }) {
	const r = p.rect;
	const art = (0, import_react.useRef)(null);
	const drag = (0, import_react.useRef)(null);
	const barDown = (e) => {
		onFocus();
		if (e.target.closest("button")) return;
		e.currentTarget.setPointerCapture(e.pointerId);
		drag.current = {
			x: e.clientX,
			y: e.clientY,
			rect: r,
			moved: false
		};
	};
	const barMove = (e) => {
		const d = drag.current;
		if (!d) return;
		const dx = (e.clientX - d.x) / zoom(), dy = (e.clientY - d.y) / zoom();
		if (!d.moved && Math.abs(dx) + Math.abs(dy) < 4 / zoom()) return;
		d.moved = true;
		if (floating) onFloat({
			...d.rect,
			x: d.rect.x + dx,
			y: d.rect.y + dy
		});
		else if (art.current) {
			art.current.style.transform = `translate(${dx}px, ${dy}px)`;
			art.current.style.zIndex = "9";
			art.current.style.opacity = ".8";
			art.current.style.pointerEvents = "none";
		}
	};
	const barUp = (e) => {
		const d = drag.current;
		drag.current = null;
		if (!d?.moved || floating) return;
		const el = art.current;
		if (el) {
			el.style.transform = "";
			el.style.zIndex = "";
			el.style.opacity = "";
			el.style.pointerEvents = "";
		}
		const other = document.elementsFromPoint(e.clientX, e.clientY).map((n) => n.closest?.("article.dk-win")?.dataset.win).find((id) => id && id !== win.id);
		if (other) onSwap(other);
	};
	const gripDown = (e) => {
		e.stopPropagation();
		e.currentTarget.setPointerCapture(e.pointerId);
		drag.current = {
			x: e.clientX,
			y: e.clientY,
			rect: r,
			moved: true
		};
	};
	const gripMove = (e) => {
		const d = drag.current;
		if (!d) return;
		onFloat({
			...d.rect,
			w: Math.max(200, d.rect.w + (e.clientX - d.x) / zoom()),
			h: Math.max(140, d.rect.h + (e.clientY - d.y) / zoom())
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
		ref: art,
		className: `dk-win${focused ? " is-focus" : ""}${p.visible ? "" : " is-hidden"}${p.titlebarOnly ? " is-bar" : ""}${floating ? " is-float" : ""}`,
		"data-win": win.id,
		"data-kind": win.kind,
		"data-pick": pick,
		style: {
			left: r.x - offset.x,
			top: r.y - offset.y,
			width: r.w,
			height: r.h
		},
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "dk-win-bar",
				onPointerDown: barDown,
				onPointerMove: barMove,
				onPointerUp: barUp,
				onPointerCancel: barUp,
				"data-chrome": true,
				"data-testid": `bar-${win.id}`,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						p.tab ? `${p.tab.index + 1}/${p.tab.count} ` : "",
						p.group ? `▤ ${p.group.index + 1}/${p.group.count} ` : "",
						pick ? {
							approve: "✓ ",
							reject: "✕ ",
							mark: "★ "
						}[pick] : "",
						win.title
					] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: win.kind }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						"aria-label": `close ${win.title}`,
						onPointerDown: (e) => e.stopPropagation(),
						onClick: onClose,
						children: "×"
					})
				]
			}),
			!p.titlebarOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "dk-win-body",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WindowBody, {
					win,
					bus,
					src: win.src ? srcOf(win.src) : void 0
				})
			}),
			!p.titlebarOnly && (strokes.length > 0 || inking) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "dk-ink-wrap",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InkLayer, {
					strokes,
					active: inking,
					onStroke
				})
			}),
			floating && !p.titlebarOnly && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "dk-grip",
				"data-chrome": true,
				"data-testid": `grip-${win.id}`,
				onPointerDown: gripDown,
				onPointerMove: gripMove,
				onPointerUp: () => {
					drag.current = null;
				}
			})
		]
	});
}
/** Same-origin media cannot carry a header (video/img/iframe): they take the token in the query. */
var srcOf = (s) => withT(s);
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
	async remove(id) {
		try {
			localStorage.removeItem(key(id));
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
	async remove(id) {
		const r = await fetch(`/api/boards/${encodeURIComponent(id)}`, {
			method: "DELETE",
			headers: writeHeaders
		});
		if (!r.ok) throw new Error(`delete ${id}: HTTP ${r.status}`);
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
/** The saved board, or a fresh seed for a known id (saved at once, so the next open is the same board). */
async function openBoard(store, id) {
	const saved = await store.load(id);
	if (saved) return fitColumns(saved);
	const seed = SEEDS[id];
	if (!seed) throw new Error(`no board "${id}"`);
	const b = seed();
	await store.save(b);
	return b;
}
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
	(0, import_client.createRoot)(root).render(/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Desk, {
		initial: board,
		store,
		test: q.has("test")
	}));
}
export { mountDesk };

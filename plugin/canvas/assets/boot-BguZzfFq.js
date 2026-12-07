const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/glb-1XqJOGcL.js","assets/protocol-CxI9IX4R.js","assets/index-C8AKiOpW.js","assets/index-BR4qiAL9.css"])))=>i.map(i=>d[i]);
import { d as __toESM, l as require_react, o as require_jsx_runtime, s as require_client } from "./protocol-CxI9IX4R.js";
import { n as initToken, r as withT, t as __vitePreload } from "./index-C8AKiOpW.js";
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
// src/desk/windows.tsx
var GlbView = (0, import_react.lazy)(() => __vitePreload(() => import("./glb-1XqJOGcL.js").then((m) => ({ default: m.GlbView })), __vite__mapDeps([0,1,2,3])));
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
		case "web": return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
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
// src/desk/Desk.tsx
/** A camera move longer than this many ms is a tween; panning and wheel zoom set the camera directly. */
var TWEEN_MS = 380;
var ease = (t) => 1 - (1 - t) ** 3;
var reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
var isView = (c) => c.t === "view" || c.t === "camera";
function Desk({ initial, store, test }) {
	const [board, setBoard] = (0, import_react.useState)(initial);
	const boardRef = (0, import_react.useRef)(initial);
	const cam = (0, import_react.useRef)(initial.camera);
	const host = (0, import_react.useRef)(null);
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
	const bus = (0, import_react.useMemo)(() => new DemoBus(), []);
	const placements = (0, import_react.useMemo)(() => resolve(board), [board]);
	const ws = activeWorkspace(board);
	const demoIds = (0, import_react.useMemo)(() => ws.order.filter((id) => board.windows[id]?.props?.demo), [ws, board.windows]);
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
	const dispatch = (0, import_react.useCallback)((c) => {
		const next = reduce({
			...boardRef.current,
			camera: cam.current
		}, c, { viewport: vp.current });
		if (isView(c) && !reduced()) tween.current = {
			from: cam.current,
			to: next.camera,
			t0: performance.now()
		};
		else cam.current = next.camera;
		const keep = tween.current ? {
			...next,
			camera: cam.current
		} : next;
		boardRef.current = keep;
		setBoard(keep);
		dirty.current = true;
		persist();
	}, [persist]);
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
				h: r.height
			};
			dirty.current = true;
		});
		ro.observe(el);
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
		raf = requestAnimationFrame(frame);
		return () => {
			cancelAnimationFrame(raf);
			ro.disconnect();
		};
	}, [cache, persist]);
	(0, import_react.useEffect)(() => {
		dirty.current = true;
	}, [board, ready]);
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
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "dk",
		ref: host,
		"data-testid": "desk",
		"data-board": board.id,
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
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: w.layout })
						]
					}), ps.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WindowView, {
						bus,
						p,
						win: board.windows[p.id],
						focused: w.id === board.active && w.focus === p.id,
						offset: w.frame,
						onClose: () => dispatch({
							t: "close",
							id: p.id
						}),
						onFocus: () => dispatch({
							t: "focus",
							to: { id: p.id }
						})
					}, p.id))]
				}, w.id))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
				className: "dk-bar",
				"data-chrome": true,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "dk-board",
						title: board.id,
						children: board.name
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "dk-tabs",
						children: board.workspaces.map((w, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: w.id === board.active ? "on" : "",
							"data-testid": `ws-${w.id}`,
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
						}, w.id))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "dk-tools",
						children: [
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
								onClick: () => dispatch({
									t: "view",
									to: "overview"
								}),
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
								children: "fit window"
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
			}),
			demoIds.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DemoStrip, {
				bus,
				ids: demoIds,
				titles: Object.fromEntries(demoIds.map((i) => [i, board.windows[i].title.replace(/^Pretotype \d: /, "")]))
			}),
			help && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
				className: "dk-help",
				"data-chrome": true,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", { children: HELP })
			})
		]
	});
}
var HELP = `Alt+h/j/k/l or arrows  focus      Alt+Shift+…  move window
Alt+Ctrl+…             resize     Alt+1..9     workspace
Alt+Shift+1..9         send to    Alt+[ ]      prev / next
Alt+T  next layout    Alt+Enter  make master
Alt+Shift+Space float  Alt+Shift+Q close
Alt+F  fit window     Alt+W fit workspace   Alt+O overview
Alt+= / Alt+-  zoom   drag = pan   wheel = zoom   pinch = zoom`;
function findPlacement(b, id) {
	for (const { placements } of resolve(b)) {
		const p = placements.find((x) => x.id === id);
		if (p) return p;
	}
}
function WindowView({ p, win, bus, focused, offset, onClose, onFocus }) {
	const r = p.rect;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
		className: `dk-win${focused ? " is-focus" : ""}${p.visible ? "" : " is-hidden"}${p.titlebarOnly ? " is-bar" : ""}`,
		"data-win": win.id,
		"data-kind": win.kind,
		style: {
			left: r.x - offset.x,
			top: r.y - offset.y,
			width: r.w,
			height: r.h
		},
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "dk-win-bar",
			onPointerDown: onFocus,
			"data-chrome": true,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [p.tab ? `${p.tab.index + 1}/${p.tab.count} ` : "", win.title] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: win.kind }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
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
// src/desk/surfaceSync.ts
var PR_URL = /^https:\/\/github\.com\/([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)\/pull\/(\d+)(?:[/?#]\S*)?$/;
var PR_ID = /^pr:([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)#(\d+)$/;
var SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9_:.-]{0,199}$/;
var CARD = /^t_[0-9a-f]{4,32}$/;
var HTTP_URL = /^https?:\/\/[^\s<>"'\\]{1,1990}$/;
/** z0live focus -> the HQ stage's `focus_card` target, most specific first. */
function stageTarget(state) {
	const pr = state.pr_url ? PR_URL.exec(state.pr_url) : null;
	if (pr) return `pr:${pr[1]}#${pr[2]}`;
	if (state.thread_id && SAFE_ID.test(state.thread_id)) return CARD.test(state.thread_id) ? `card:${state.thread_id}` : `thread:${state.thread_id}`;
	if (state.artifact_url && HTTP_URL.test(state.artifact_url)) return `artifact:${state.artifact_url}`;
	if (state.board && CARD.test(state.board)) return `card:${state.board}`;
	return null;
}
/** HQ stage spotlight -> canonical attention fields (no surface/updated_at/actor: z0live stamps those). */
function focusFromStage(detail) {
	if (typeof detail !== "object" || detail === null) return null;
	const d = detail;
	if (typeof d.id !== "string") return null;
	const out = {};
	const [prefix, ...rest] = d.id.split(":");
	const value = rest.join(":");
	const pr = PR_ID.exec(d.id);
	if (pr) {
		out.pr_url = `https://github.com/${pr[1]}/pull/${pr[2]}`;
		out.repo = pr[1];
	} else if (typeof d.url === "string" && PR_URL.test(d.url)) {
		out.pr_url = d.url;
		out.repo = PR_URL.exec(d.url)[1];
	} else if ((prefix === "card" || prefix === "thread") && SAFE_ID.test(value)) out.thread_id = value;
	else if (prefix === "artifact" && HTTP_URL.test(value)) out.artifact_url = value;
	if (!out.artifact_url && !out.pr_url && typeof d.url === "string" && HTTP_URL.test(d.url)) out.artifact_url = d.url;
	if (Object.keys(out).length === 0) return null;
	if (typeof d.title === "string" && d.title.trim()) out.title = d.title.trim().replace(/\s+/g, " ").slice(0, 200);
	return out;
}
/** Incremental SSE parser: feed text chunks, get whole frames. */
function sseParser(onFrame) {
	let buffer = "";
	return (chunk) => {
		buffer += chunk.replace(/\r\n?/g, "\n");
		let cut;
		while ((cut = buffer.indexOf("\n\n")) >= 0) {
			const block = buffer.slice(0, cut);
			buffer = buffer.slice(cut + 2);
			let event = "message";
			let id;
			const data = [];
			for (const line of block.split("\n")) {
				if (!line || line.startsWith(":")) continue;
				const colon = line.indexOf(":");
				const field = colon < 0 ? line : line.slice(0, colon);
				const value = colon < 0 ? "" : line.slice(colon + 1).replace(/^ /, "");
				if (field === "event") event = value;
				else if (field === "data") data.push(value);
				else if (field === "id") id = value;
			}
			if (data.length) onFrame({
				...id !== void 0 ? { id } : {},
				event,
				data: data.join("\n")
			});
		}
	};
}
function isEvent(v) {
	if (typeof v !== "object" || v === null) return false;
	const e = v;
	return typeof e.id === "number" && (e.kind === "cast" || e.kind === "focus") && typeof e.state === "object" && e.state !== null && e.state.surface === e.target;
}
/** Start the bridge. Reconnects with backoff and resumes from the last event id; stops on 401/403. */
function startSurfaceSync(o) {
	const win = o.win ?? window;
	const fetcher = o.fetcher ?? ((input, init) => fetch(input, init));
	const headers = { authorization: `Bearer ${o.token}` };
	let stopped = false;
	let controller = null;
	let last = null;
	let published = "";
	let pending = null;
	let markReady = () => {};
	const ready = new Promise((r) => {
		markReady = r;
	});
	const publish = (focus) => {
		const body = JSON.stringify({
			surface: "ripple",
			...focus
		});
		if (body === published) return;
		published = body;
		fetcher(`${o.origin}/v1/surface/focus`, {
			method: "POST",
			headers: {
				...headers,
				"content-type": "application/json"
			},
			body
		}).then((r) => {
			if (!r.ok) published = "";
		}).catch(() => {
			published = "";
		});
	};
	const onStage = (e) => {
		const focus = focusFromStage(e.detail);
		if (!focus || stopped) return;
		if (pending) clearTimeout(pending);
		pending = setTimeout(() => {
			pending = null;
			publish(focus);
		}, o.debounceMs ?? 150);
	};
	win.addEventListener("ripple:stage-focus", onStage);
	const apply = (event) => {
		if (event.kind !== "cast" || event.target !== "ripple") return;
		const target = stageTarget(event.state);
		if (!target) return;
		const echo = focusFromStage({
			id: target,
			kind: target.split(":")[0],
			title: event.state.title,
			url: event.state.pr_url
		});
		if (echo) published = JSON.stringify({
			surface: "ripple",
			...echo
		});
		win.dispatchEvent(new CustomEvent("ripple:voice-command", { detail: {
			verb: "focus_card",
			target,
			source: "z0live"
		} }));
		o.onCast?.(target, event);
	};
	(async () => {
		let backoff = 500;
		while (!stopped) {
			controller = new AbortController();
			try {
				const res = await fetcher(`${o.origin}/v1/surface/stream?surface=ripple`, {
					headers: {
						...headers,
						...last !== null ? { "last-event-id": String(last) } : {}
					},
					signal: controller.signal
				});
				if (res.status === 401 || res.status === 403) break;
				if (!res.ok || !res.body) throw new Error(`stream ${res.status}`);
				backoff = 500;
				const reader = res.body.getReader();
				const decoder = new TextDecoder();
				const feed = sseParser((frame) => {
					if (frame.id && /^\d+$/.test(frame.id)) last = Number(frame.id);
					let data;
					try {
						data = JSON.parse(frame.data);
					} catch {
						return;
					}
					if (frame.event === "focus" && !isEvent(data)) {
						markReady();
						return;
					}
					if (isEvent(data)) apply(data);
				});
				for (;;) {
					const { done, value } = await reader.read();
					if (done) break;
					const text = decoder.decode(value, { stream: true });
					if (text.includes(": z0live surface connected")) markReady();
					feed(text);
				}
			} catch {
				if (stopped) break;
			}
			if (stopped) break;
			await new Promise((r) => setTimeout(r, backoff));
			backoff = Math.min(backoff * 2, 15e3);
		}
	})();
	return {
		ready,
		stop() {
			stopped = true;
			controller?.abort();
			if (pending) clearTimeout(pending);
			win.removeEventListener("ripple:stage-focus", onStage);
		}
	};
}
var TOKEN_KEY = "ripple.z0live.token";
var ORIGIN_KEY = "ripple.z0live.origin";
/**
* Bridge config: `?z0live=<https origin>` and `#z0token=<device token>` (stored once, then removed from the URL),
* else what an earlier visit stored. Null when unpaired: the Desk works exactly as before.
*/
function readConfig(loc, storage, strip) {
	const q = new URLSearchParams(loc.search);
	const hash = new URLSearchParams(loc.hash.replace(/^#/, ""));
	const fromHash = hash.get("z0token");
	try {
		const originParam = q.get("z0live");
		if (originParam) {
			const u = new URL(originParam);
			if (u.protocol === "https:" || u.hostname === "127.0.0.1" || u.hostname === "localhost") storage.setItem(ORIGIN_KEY, u.origin);
		}
		if (fromHash && /^[\x21-\x7e]{8,512}$/.test(fromHash)) {
			storage.setItem(TOKEN_KEY, fromHash);
			hash.delete("z0token");
			strip?.(hash.toString());
		}
		const origin = storage.getItem(ORIGIN_KEY);
		const token = storage.getItem(TOKEN_KEY);
		return origin && token ? {
			origin,
			token
		} : null;
	} catch {
		return null;
	}
}
/** Desk boot hook: start the bridge when paired. Returns the handle (or null) so tests can stop it. */
function installSurfaceSync() {
	const config = readConfig(location, localStorage, (rest) => history.replaceState(history.state, "", location.pathname + location.search + (rest ? `#${rest}` : "")));
	return config ? startSurfaceSync(config) : null;
}
// src/desk/boot.tsx
/**
* The spatial desk page: `/?mode=desk&board=<id>#t=<token>`. No Loro room, no relay: a board is its owner's desk,
* stored on the server that serves it (token-guarded) or, off the server, in localStorage.
*   ?board=<id>   which board (default pretotypes; unknown ids that have a seed are created from it)
*   ?test=1       exposes window.__desk for the specs
*   ?z0live=<origin>#z0token=<device token>   pair with z0live Cast / Follow Me (surfaceSync.ts; stored once)
*/
async function mountDesk(root) {
	installSurfaceSync();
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

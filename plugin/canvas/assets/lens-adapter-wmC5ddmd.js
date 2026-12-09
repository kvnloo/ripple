// src/desk/physics/atlas-helpers.ts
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
var LABEL = {
	squares: "Squares in Squares",
	vqcc: "VQCC invsqrt configs",
	tao6: "Tao #6 autocorrelation",
	cairn: "Cairn AutoKernel",
	tao3: "Tao #3"
};
function gauges(t) {
	return t.distance_to_target.map((d) => {
		if (d.climb === "cairn" && typeof d.current === "object") {
			const best = Math.max(...Object.values(d.current));
			return {
				id: d.climb,
				label: LABEL.cairn,
				pct: null,
				text: `${best.toFixed(1)}×`,
				sub: `best bit-exact speedup · ${Object.keys(d.current).length} kernels · no committed target`
			};
		}
		const cur = d.current;
		const beat = d.target != null && d.pct_to_target == null && cur > d.target;
		return {
			id: d.climb,
			label: LABEL[d.climb] ?? d.climb,
			pct: d.pct_to_target,
			text: d.pct_to_target != null ? `${d.pct_to_target.toFixed(0)}%` : beat ? `+${((cur - d.target) / d.target * 100).toFixed(0)}%` : String(cur),
			sub: `${cur}${d.target != null ? ` of ${d.target}` : ""} · ${d.unit ?? d.metric}`,
			beat
		};
	});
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
// src/desk/physics/lens-adapter.ts
/**
* Pure adapter builder for the Atlas lens: turns the physics-snapshot nodes into an atlas-engine `createAtlasApp`
* adapter (command menu, Radial/Tree/Wall, metro card, Similar-with-why, Portfolio, Dissect, Ask). No DOM, so vitest
* covers it. Only the engine's public adapter contract is used (no engine patches).
*/
var RUNNING = /running|live|active|in.?progress|wip/i;
var CLIFF = /cliff|quota|over|burn/i;
/** 0..1 "something is happening here" for the engine's ambient pulse: running work and cliff/quota nodes ring. */
function activityOf(i) {
	const s = `${i.status ?? ""} ${i.name}`;
	if (/^DONE/i.test(i.status ?? "")) return 0;
	if (CLIFF.test(s) && /block|quota|fail|over|cliff/i.test(s)) return 1;
	if (RUNNING.test(i.status ?? "")) return .75;
	if (isBottleneck(i)) return .55;
	return 0;
}
var healthOf = (i) => /^DONE/i.test(i.status ?? "") ? "done" : isBottleneck(i) ? "blocked" : RUNNING.test(i.status ?? "") ? "running" : "idle";
/** Item ids that touch two or more of `ids` (the shared neighbours Dissect lights up). */
function sharedNeighbours(ids, links) {
	const hits = /* @__PURE__ */ new Map();
	for (const l of links) for (const [a, b] of [[l.from, l.to], [l.to, l.from]]) if (ids.includes(a) && !ids.includes(b)) (hits.get(b) ?? hits.set(b, /* @__PURE__ */ new Set()).get(b)).add(a);
	return [...hits].filter(([, s]) => s.size >= 2).map(([id]) => id);
}
/** Threads around one item, coloured by relation (the slice-1 behaviour: meaning readable before any leaf is tapped). */
var linksAround = (id, links) => links.filter((l) => l.from === id || l.to === id).map((l) => ({
	from: l.from,
	to: l.to,
	alpha: .85,
	w: 1.8,
	color: RELATION_COLOR(l.relation),
	relation: l.relation
}));
var escHtml = (s) => s.replace(/[&<>"']/g, (c) => ({
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	"\"": "&quot;",
	"'": "&#39;"
})[c]);
function buildLensItems(input, links) {
	const deg = /* @__PURE__ */ new Map();
	for (const l of links) {
		deg.set(l.from, (deg.get(l.from) ?? 0) + 1);
		deg.set(l.to, (deg.get(l.to) ?? 0) + 1);
	}
	return input.items.map((i) => ({
		...i,
		src: void 0,
		receipt: i.src,
		sub: `${i.kind}${i.status ? ` · ${i.status}` : ""}`,
		text: i.desc ?? "",
		m: {
			degree: deg.get(i.id) ?? 0,
			...i.score != null ? { score: i.score } : {}
		}
	}));
}
function buildLensAdapter(o) {
	const { input, all, links, layer } = o;
	const byId = new Map(all.map((i) => [i.id, i]));
	const adj = /* @__PURE__ */ new Map();
	for (const l of links) {
		(adj.get(l.from) ?? adj.set(l.from, /* @__PURE__ */ new Map()).get(l.from)).set(l.to, l.relation);
		(adj.get(l.to) ?? adj.set(l.to, /* @__PURE__ */ new Map()).get(l.to)).set(l.from, l.relation);
	}
	const single = layer !== "all";
	const sharedN = (a, b) => {
		const A = adj.get(a.id), B = adj.get(b.id);
		if (!A || !B) return 0;
		let n = 0;
		for (const k of A.keys()) if (B.has(k)) n++;
		return n;
	};
	return {
		id: "physics-lens",
		title: "Physics",
		noun: ["node", "nodes"],
		caps: false,
		pretty: "node",
		levels: single ? [
			"Lane",
			"Kind",
			"Status",
			"Node"
		] : [
			"Layer",
			"Lane",
			"Kind",
			"Node"
		],
		groups: input.groups,
		media: false,
		panel: "wide",
		api: null,
		embedMissing: false,
		defaultTheme: "dark",
		searchPlaceholder: "Search nodes, lanes, receipts…",
		commandMenu: true,
		menuPillLabel: "Atlas",
		layouts: [
			"radial",
			"tree",
			"wall"
		],
		defaultLayout: "radial",
		layout: { share: "sqrt" },
		metroCard: true,
		themes: false,
		tabs: [
			"track",
			"similar",
			"library",
			"dissect",
			"portfolio",
			...o.askEndpoint ? ["ask"] : []
		],
		views: { track: "Node" },
		emptyTitle: "No node selected",
		tapHint: "Tap a node to zoom in on it and its neighbours.",
		lenses: [
			{
				id: "path",
				name: single ? "Lane" : "Layer"
			},
			{
				id: "health",
				name: "Health",
				legend: "blocked · running · done · idle",
				groups: [
					{
						id: "blocked",
						name: "Blocked",
						color: "#d6453d",
						night: "#ff6b5f",
						ask: "bottlenecks"
					},
					{
						id: "running",
						name: "Running",
						color: "#c27c0e",
						night: "#ffbf4d",
						ask: "in flight"
					},
					{
						id: "done",
						name: "Done",
						color: "#5a9a3a",
						night: "#9be36b",
						ask: "finished"
					},
					{
						id: "idle",
						name: "Idle",
						color: "#8a8a8a",
						night: "#c8c8c8",
						ask: "waiting"
					}
				],
				of: (t) => healthOf(t)
			},
			{
				id: "degree",
				name: "Connections",
				legend: "isolated → hub",
				key: "degree",
				bands: [
					"Isolated",
					"Linked",
					"Connected",
					"Hub"
				],
				stops: [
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
					]
				]
			}
		],
		facets: [
			{
				id: "bottlenecks",
				name: "Bottlenecks",
				group: "Health",
				test: (t) => isBottleneck(t)
			},
			{
				id: "running",
				name: "Running",
				group: "Health",
				test: (t) => healthOf(t) === "running"
			},
			{
				id: "linked",
				name: "Has links",
				group: "Shape",
				test: (t) => (adj.get(t.id)?.size ?? 0) > 0
			}
		],
		pins: [{
			id: "crm",
			label: "CRM",
			title: "Only CRM nodes",
			test: (t) => t.layer === "crm"
		}, {
			id: "project",
			label: "Project",
			title: "Only project-architecture nodes",
			test: (t) => t.layer === "project"
		}],
		radius: (t) => t.score ?? null,
		activity: (t) => activityOf(t),
		hay: (t) => ({
			title: t.name,
			author: t.sub,
			meta: `${t.lane ?? ""} ${t.kind} ${t.status ?? ""} ${t.owner ?? ""} ${t.receipt ?? t.src ?? ""}`,
			desc: t.text
		}),
		scorers: [
			{
				id: "link",
				w: 3,
				score: (a, b) => adj.get(a.id)?.has(b.id) ? 1 : 0,
				why: (a, b) => `linked · ${adj.get(a.id)?.get(b.id) ?? "related"}`
			},
			{
				id: "shared",
				w: 2,
				score: (a, b) => {
					const n = sharedN(a, b);
					return n ? Math.min(1, n / 3) : 0;
				},
				why: (a, b) => `${sharedN(a, b)} shared neighbour${sharedN(a, b) === 1 ? "" : "s"}`
			},
			{
				id: "lane",
				w: 1,
				score: (a, b) => a.lane && a.lane === b.lane ? 1 : 0,
				why: (a) => `same lane · ${a.lane}`
			},
			{
				id: "kind",
				w: .6,
				score: (a, b) => a.kind === b.kind ? 1 : 0,
				why: (a) => `same kind · ${a.kind}`
			},
			{
				id: "status",
				w: .6,
				score: (a, b) => a.status && a.status === b.status ? 1 : 0,
				why: (a) => `same status · ${a.status}`
			}
		],
		similarFallback: "same neighbourhood",
		teaseLabel: "Neighbours",
		portfolio: {
			columns: [
				{
					id: "name",
					name: "Node",
					value: (t) => t.name,
					sort: (t) => t.name.toLowerCase()
				},
				{
					id: "kind",
					name: "Kind",
					value: (t) => t.kind
				},
				{
					id: "status",
					name: "Status",
					value: (t) => t.status ?? ""
				},
				{
					id: "lane",
					name: "Lane",
					value: (t) => t.lane ?? ""
				},
				{
					id: "links",
					name: "Links",
					num: true,
					mono: true,
					value: (t) => t.m?.degree ?? 0
				},
				{
					id: "owner",
					name: "Owner",
					value: (t) => t.owner ?? ""
				}
			],
			sort: {
				col: "links",
				dir: "desc"
			}
		},
		dissect: {
			sharedNodes: (items) => sharedNeighbours(items.map((i) => i.id), links),
			crossLinks: (items) => {
				const ids = items.map((i) => i.id), shared = new Set(sharedNeighbours(ids, links));
				return links.filter((l) => ids.includes(l.from) && shared.has(l.to) || ids.includes(l.to) && shared.has(l.from)).map((l) => ({
					from: l.from,
					to: l.to,
					alpha: .9,
					w: 2,
					color: "#ffbf4d",
					relation: l.relation
				}));
			},
			render: (items, { esc = escHtml } = {}) => {
				if (!items.length) return `<div class="pcc-dx"><h3>Compare nodes</h3><p>Shift-click nodes or tap <b>+ Dissect</b> on a card. Neighbours they share light up in gold.</p></div>`;
				const shared = sharedNeighbours(items.map((i) => i.id), links).map((id) => byId.get(id)).filter((x) => !!x);
				return `<div class="pcc-dx"><h3>${items.length} node${items.length === 1 ? "" : "s"} compared</h3>
          <ul>${items.map((i) => `<li><button type="button" class="pcc-go" data-act="go" data-id="${esc(i.id)}">${esc(i.name)}</button><small>${esc(i.kind)} · ${esc(i.status ?? "—")}</small></li>`).join("")}</ul>
          <h4>Shared neighbours <small>${shared.length}</small></h4>
          ${shared.length ? `<ul>${shared.map((s) => `<li><button type="button" class="pcc-go" data-act="go" data-id="${esc(s.id)}">${esc(s.name)}</button><small>${esc(s.kind)}</small></li>`).join("")}</ul>` : `<p>Nothing links two of these. Add one more node, or one that shares a lane.</p>`}</div>`;
			}
		},
		...o.askEndpoint ? { ask: {
			endpoint: o.askEndpoint,
			title: "Ask about this node",
			note: "Answers come from the published snapshot, with sources.",
			context: (t) => `${t.name} (${t.kind}, ${t.status ?? "no status"}). ${t.desc ?? ""}`,
			global: {
				title: "Ask the physics board",
				cta: "Ask about all nodes",
				context: (items) => items.slice(0, 40).map((t) => `${t.name} [${t.kind}/${t.status ?? "-"}]`).join("; ")
			}
		} } : {},
		itemLinks: (t) => linksAround(t.id, links),
		/** The drawer content from slice 1, now inside the engine card: facts + one clickable button per neighbour. */
		card: (t, { esc = escHtml } = {}) => {
			const it = byId.get(t.id);
			if (!it) return "";
			const rows = drawerFacts(it, all, links).map((f) => `<div class="pcc-fact ${f.tone ?? ""}"><dt>${esc(f.label)}</dt><dd>${f.href ? `<a href="${esc(f.href)}" target="_blank" rel="noreferrer">${esc(f.value)}</a>` : f.gos ? f.gos.map((g, k) => `${k ? " · " : ""}<button type="button" class="pcc-go" data-testid="neighbour-link" data-act="go" data-id="${esc(g.id)}">${esc(g.name)}</button>`).join("") : esc(f.value)}</dd></div>`).join("");
			const rel = [...adj.get(t.id) ?? []].map(([id, r]) => `<span class="pcc-rel" style="--c:${RELATION_COLOR(r)}">${esc(r)}${byId.get(id) ? ` → ${esc(byId.get(id).name)}` : ""}</span>`).join("");
			return `<div class="pcc-facts" data-testid="drawer"><dl>${rows}</dl>${rel ? `<div class="pcc-rels" aria-label="Relations">${rel}</div>` : ""}<small class="pcc-foot">${neighbourhood(t.id, links).length - 1} linked node${neighbourhood(t.id, links).length === 2 ? "" : "s"} in focus${isBottleneck(it) ? " · bottleneck" : ""}</small></div>`;
		},
		rowSub: (t) => t.sub,
		onAction: (act, el, ctx) => {
			if (act !== "go" || !el.dataset.id) return false;
			o.haptic?.("touch");
			ctx.select(el.dataset.id, {
				fly: true,
				view: "track"
			});
			return true;
		}
	};
}
export { atlasInput as a, intentOf as c, lanesOf as d, nextView as f, visibleLinks as h, DEFAULT_VIEW as i, isSnapshot as l, visibleItems as m, buildLensItems as n, climbNode as o, stagesOf as p, sharedNeighbours as r, gauges as s, buildLensAdapter as t, laneNames as u };

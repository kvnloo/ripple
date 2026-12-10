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
// src/desk/physics/live.ts
var isLeaf = (x) => !!x && typeof x === "object" && "v" in x && "prov" in x;
/** Number of a leaf, or null when hollow. Anything that is not a finite number is hollow. */
var val = (l) => isLeaf(l) && typeof l.v === "number" && Number.isFinite(l.v) ? l.v : null;
var hollow = (l) => val(l) == null;
var formOf = (l) => hollow(l) ? "hollow" : l.prov === "measured" ? "solid" : l.prov === "unknown" ? "hollow" : "hatched";
/** Defensive read: a snapshot whose `live` is malformed is treated as having no live block. */
function liveOf(s) {
	const l = s?.live;
	return l && typeof l === "object" && l.cost && l.ple && Array.isArray(l.ple.tasks) && Array.isArray(l.ple.arms) ? l : null;
}
/** `% of linear pace`: actual daily burn / the burn needed to use the credits by the freeze. Under 100% is under-use (amber), never "good". */
function runwayOf(l) {
	const r = l.cost.runway, d = val(r.daily_burn), t = val(r.target_daily);
	const pct = d != null && t != null && t > 0 ? Math.round(d / t * 1e3) / 10 : null;
	return {
		pacePct: pct,
		underUse: pct != null && pct < 100,
		daysToFreeze: val(r.days_to_freeze),
		form: pct == null ? "hollow" : formOf(r.target_daily)
	};
}
/** One row per task. Null score => hollow row (current null), never 0. `dot`: solid >= target, hatched = measured below target, hollow = unknown. */
function climbRows(l) {
	const th = l.ple.threshold;
	return l.ple.tasks.map((t) => {
		const cur = val(t.current), at = cur != null && cur >= th;
		return {
			id: t.id,
			status: t.status_code,
			baseline: val(t.baseline),
			current: cur,
			atTarget: at,
			gapTo1: cur == null ? null : Math.max(0, +(1 - cur).toFixed(4)),
			dot: cur == null ? "hollow" : at ? "solid" : "hatched",
			trap: typeof t.trap?.v === "string" ? t.trap.v : null
		};
	}).sort((a, b) => (b.current ?? -1) - (a.current ?? -1) || a.id.localeCompare(b.id));
}
/** End 2: only tasks whose scoreboard row carries a measured, zero-dollar deterministic arm. */
var solverChips = (l) => l.ple.tasks.flatMap((t) => {
	const s = t.solver, sec = val(s?.seconds), usd = val(s?.usd);
	return s && sec != null && usd != null ? [{
		id: t.id,
		seconds: sec,
		usd,
		llmUsd: val(s.llm_usd)
	}] : [];
});
var chipText = (c) => `${+c.seconds.toFixed(1)}s / $${c.usd.toFixed(2)}`;
/** Ring radius encodes cliff (>200k) calls: sqrt-scaled so 114 calls does not swamp 0. 0 calls => 0 (no halo). */
var ringOf = (calls, max, rMax = 16) => calls <= 0 || max <= 0 ? 0 : +(4 + (rMax - 4) * Math.sqrt(calls / max)).toFixed(2);
/** 1-2-5 ticks across decades, so a $5-$10/task point is never cut off (the old chart stopped at $0.20). */
function logTicks(lo, hi) {
	if (!(lo > 0) || !(hi > lo)) return [];
	const out = [];
	for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++) for (const k of [
		1,
		2,
		5
	]) {
		const v = +(k * 10 ** e).toPrecision(6);
		if (v >= lo / 1.0001 && v <= hi * 1.0001) out.push(v);
	}
	return out;
}
function paretoOf(l) {
	const arms = l.ple.arms, hollowArms = [];
	const plotted = arms.flatMap((a) => {
		const x = val(a.usd_per_task), y = val(a.mean);
		if (x == null || y == null || x <= 0) {
			hollowArms.push({
				id: a.id,
				label: a.label,
				n: a.n
			});
			return [];
		}
		return [{
			a,
			x,
			y
		}];
	});
	const maxCliff = Math.max(0, ...plotted.map((p) => val(p.a.cliff_calls) ?? 0));
	const points = plotted.map(({ a, x, y }) => {
		const cliff = val(a.cliff_calls) ?? 0;
		const dominated = plotted.some((o) => o.a !== a && o.x <= x && o.y >= y && (o.x < x || o.y > y));
		return {
			id: a.id,
			label: a.label,
			n: a.n,
			x,
			y,
			cliff,
			ring: ringOf(cliff, maxCliff),
			form: formOf(a.mean),
			frontier: !dominated
		};
	});
	const xs = points.map((p) => p.x), lo = xs.length ? Math.min(...xs) / 1.8 : .01, hi = xs.length ? Math.max(...xs) * 1.8 : 10;
	return {
		points,
		hollowArms,
		xDomain: [lo, hi],
		xTicks: logTicks(lo, hi),
		yDomain: [0, 1]
	};
}
function leaderboardOf(l) {
	const lb = l.ple.leaderboard, leader = val(lb.leader), ours = val(lb.ours);
	return {
		leader,
		ours,
		subs: val(lb.subs),
		gapPct: leader != null && ours != null && leader > 0 ? +((leader - ours) / leader * 100).toFixed(1) : null,
		oursHollow: ours == null
	};
}
/** Budget separation: the $5k Stage-1 cap and the $90k credit grant are different budgets and must never be summed or merged. */
var budgets = (l) => ({
	stage1Cap: val(l.cost.stage1_cap),
	creditBudget: val(l.cost.runway.credit_budget)
});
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
	["warroom", "War Room"],
	["singularity", "Arena"],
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
	const live = liveOf(s), roi = s.telemetry.live_roi ?? [], th = live?.ple.threshold ?? .9;
	const hr = roi.at(-1)?.total_burn_hr;
	const rw = live ? runwayOf(live) : null;
	const runway = rw && rw.pacePct != null ? {
		id: "runway",
		label: "Runway",
		lens: "money",
		big: `${Math.round(rw.pacePct)}%`,
		sub: `of linear pace${rw.daysToFreeze != null ? ` · ${Math.round(rw.daysToFreeze)}d to freeze` : ""}`,
		tone: rw.underUse ? "warn" : "ok",
		marks: [],
		line: roi.map((r) => r.total_burn_hr)
	} : {
		id: "runway",
		label: "Runway",
		lens: "money",
		big: hr != null ? `$${hr.toFixed(0)}/hr` : "unknown",
		sub: hr != null ? "live burn · credit pace unknown" : "no live burn published",
		tone: hr != null ? "ok" : "warn",
		marks: [],
		line: roi.map((r) => r.total_burn_hr)
	};
	const pts = s.telemetry.climbs.ple?.points ?? [];
	const rows = live ? climbRows(live) : null;
	const dots = rows ? rows.map((r) => r.current == null ? {
		v: null,
		mark: "hollow",
		tone: "warn"
	} : {
		v: r.current,
		mark: r.atTarget ? "solid" : "hatched",
		tone: r.atTarget ? "ok" : "bad"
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
		sub: dots.length ? `${rows ? "tasks" : "model runs"} ≥ ${th.toFixed(2)}` : "no scored tasks published",
		tone: dots.length && hit === dots.length ? "ok" : "bad",
		marks: dots
	};
	const chips = live ? solverChips(live) : [];
	const zero = live && rows ? {
		id: "zero",
		label: "Zero-LLM",
		lens: "climb",
		big: String(chips.length),
		sub: chips.length ? `solvers · ${chipText(chips[0])}` : "no deterministic solver yet",
		tone: chips.length ? "ok" : "warn",
		marks: live.ple.tasks.map((t) => solverChips({
			...live,
			ple: {
				...live.ple,
				tasks: [t]
			}
		}).length ? {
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
	const lb = live?.ple.leaderboard, leader = val(lb?.leader), ours = val(lb?.ours), subs = val(lb?.subs);
	return [
		runway,
		quality,
		zero,
		leader != null ? {
			id: "compete",
			label: "Compete",
			lens: "compete",
			big: ours != null ? ours.toFixed(3) : `${subs ?? 0} subs`,
			sub: `ours vs #1 ${leader.toFixed(3)}`,
			tone: "target",
			marks: [{
				v: ours,
				mark: ours != null ? "solid" : "hollow",
				tone: "ok"
			}, {
				v: leader,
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
	const leafRow = (label, l, fmt) => typeof l?.v === "number" ? {
		label,
		value: fmt(l.v),
		prov: l.prov,
		as_of: asOf,
		src: l.src
	} : unk(label, l?.src ?? "not in snapshot");
	const unk = (label, src) => ({
		label,
		value: "unknown",
		prov: "unknown",
		src
	});
	if (lens === "money") {
		const r = t.live_roi?.at(-1), b = t.burn, run = live?.cost.runway;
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
			leafRow("Credit remaining", run?.credit_remaining, (n) => `$${n.toLocaleString()}`),
			leafRow("Credit pace", run?.pace_pct, (n) => `${n}% of linear`),
			{
				label: "Spent",
				value: `$${b.spent_usd.toFixed(2)} of $${b.budget_usd.toLocaleString()} budget`,
				prov: "measured",
				src: b.src?.[0] ?? "telemetry.burn"
			},
			b.actual_by_track?.length ? {
				label: "Spend by track",
				value: `${b.actual_by_track.length} tracks · ${b.actual_by_track[0].label} ${Math.round(b.actual_by_track[0].share_pct)}%`,
				prov: "measured",
				src: b.actual_by_track[0].source ?? b.src?.[0] ?? "telemetry.burn"
			} : {
				label: "Stage-1 plan (not actual)",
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
		for (const x of live ? climbRows(live) : []) rows.push({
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
		rows.push(leafRow("Leaderboard #1", live?.ple.leaderboard.leader, (n) => n.toFixed(3)));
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
export { vitals as C, paretoOf as D, liveOf as E, runwayOf as O, visibleLinks as S, leaderboardOf as T, lensOfTab as _, LENSES as a, stagesOf as b, atlasInput as c, intentOf as d, isLens as f, lensOfChart as g, lanesOf as h, DEFAULT_VIEW as i, val as k, climbNode as l, laneNames as m, buildLensItems as n, LENS_CHARTS as o, isSnapshot as p, sharedNeighbours as r, asZoom as s, buildLensAdapter as t, evidenceFor as u, nextView as v, budgets as w, visibleItems as x, nowCard as y };

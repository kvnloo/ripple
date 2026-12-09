const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/boot-DK_AsaAu.js","assets/protocol-CxI9IX4R.js","assets/boot-CTs-3aUg.css"])))=>i.map(i=>d[i]);
import { a as parseHostReply, c as require_react_dom, d as __toESM$1, l as require_react, o as require_jsx_runtime, s as require_client, u as __commonJSMin } from "./protocol-CxI9IX4R.js";
import { joinRoom as joinRoom$1 } from "trystero";
// ../sync/src/model/apps.ts
var TERMINAL = /* @__PURE__ */ new Set([
	"ok",
	"declined",
	"error",
	"expired"
]);
/** Room doc containers (LoroMap, one JSON value per id, last writer wins). Written only through the host. */
var APP_CARDS = "appCards";
var APP_CALLS = "appCalls";
var ORDER = {
	pending: 0,
	pending_approval: 1,
	running: 2,
	ok: 3,
	declined: 3,
	error: 3,
	expired: 3
};
var ID = /^[A-Za-z0-9_-]{16,64}$/;
var TOOL = /^[A-Za-z0-9_.:/-]{1,128}$/;
function ownerOf(card) {
	return card.data?.runsOn?.peerId || card.author.ownerPeerId || card.author.peerId;
}
var no$1 = (why) => ({
	ok: false,
	why
});
var yes = { ok: true };
function checkCard(prev, next, writer) {
	if (!next || next.type !== "app" || typeof next.id !== "string") return no$1("not an app card");
	if (!prev) return ownerOf(next) === writer ? yes : no$1("only the machine that runs an app can put its card on the canvas");
	if (ownerOf(prev) !== ownerOf(next)) return no$1("runsOn cannot change");
	if (JSON.stringify(prev.data) !== JSON.stringify(next.data) && writer !== ownerOf(prev)) return no$1("only the app's owner changes its card data");
	if (prev.author.peerId !== next.author.peerId) return no$1("author cannot change");
	if (prev.state === "live" && next.state === "ghost") return no$1("a placed card does not go back to the tray");
	return yes;
}
function checkCall(prev, next, writer, card) {
	if (!next || !ID.test(next.id) || !TOOL.test(next.tool)) return no$1("malformed call");
	if (!card) return no$1("unknown card");
	if (!prev) {
		if (next.status !== "pending" || next.result !== void 0) return no$1("a new call is pending with no result");
		if (!(next.by?.peerId === writer || next.by?.ownerPeerId === writer)) return no$1("a call is requested by its own caller");
		if (JSON.stringify(next.arguments ?? {}).length > 65536) return no$1("arguments too large");
		return yes;
	}
	if (writer !== ownerOf(card)) return no$1("only the app's owner answers a call");
	for (const k of [
		"cardId",
		"tool",
		"at"
	]) if (prev[k] !== next[k]) return no$1(`${k} cannot change`);
	if (JSON.stringify(prev.arguments) !== JSON.stringify(next.arguments) || prev.by.peerId !== next.by.peerId) return no$1("request cannot change");
	if (TERMINAL.has(prev.status)) return no$1("call already finished");
	if (ORDER[next.status] < ORDER[prev.status]) return no$1("status cannot go back");
	return yes;
}
function newCallId() {
	const b = crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(18));
	return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
// ../src/review/cards.ts
var import_react = /* @__PURE__ */ __toESM$1(require_react(), 1);
var import_client = require_client();
/**
* ephemeral-ui cards hosted inside Ripple.
*
* An agent drops a self-contained ephemeral-ui export (`tools/export-cards.mjs` in the kit) into
* `<session>/cards/<doc>.html`. Ripple shows it in a sandboxed iframe (opaque origin, no network)
* beside the review stage. The kit's cards already mirror their events to the parent frame:
*
*   { type: "eui:ready",  cards, failed }                       once, after every card mounted
*   { type: "eui:intent", detail: { v:0, kind, app, action, label, ids:["type:id"…], entities, text?, at } }
*   { type: "eui:size",   height }                              Ripple's own injected reporter
*
* This module is the boundary: messages arrive as `unknown` from a frame we do not trust, and
* leave as a typed `card_intent` payload plus one agent-queue line. A card intent is context for
* the agent, never an approval: `authority` is always "none", whatever the card's action says.
*/
var DOC_RE = /^[A-Za-z0-9][\w.-]{0,95}\.html$/;
var TOKEN_RE = /^[\w.:@#/-]{1,64}$/;
var ID_RE = /^[\w.:\-@#/ ]{1,160}$/;
var LIMITS = {
	ids: 24,
	label: 500,
	text: 2e3,
	entityTypes: 16,
	html: 2097152
};
var isDocName = (v) => typeof v === "string" && DOC_RE.test(v) && !v.includes("..");
var tok = (v) => typeof v === "string" && TOKEN_RE.test(v) ? v : null;
var clip = (v, n) => typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, n) : "";
/** Typed ids → the kit's "type:id" list; unsafe ids are dropped (same rule as the kit's idsOf). */
function idsFrom(entities) {
	const out = [];
	for (const [t, list] of Object.entries(entities)) for (const id of list) out.push(`${t}:${id}`);
	return [...new Set(out)].slice(0, LIMITS.ids);
}
function parseEntities(raw) {
	const out = {};
	if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
	for (const [t, v] of Object.entries(raw).slice(0, LIMITS.entityTypes)) {
		if (!TOKEN_RE.test(t)) continue;
		const list = [].concat(v).filter((x) => (typeof x === "string" || typeof x === "number") && ID_RE.test(String(x))).map(String);
		if (list.length) out[t] = [...new Set(list)].slice(0, LIMITS.ids);
	}
	return out;
}
/** Boundary parser for a postMessage from a card frame. Anything else returns null. */
function parseEuiMessage(raw) {
	if (!raw || typeof raw !== "object") return null;
	const m = raw;
	if (m.type === "eui:ready") {
		const cards = Number(m.cards), failed = Number(m.failed);
		if (!Number.isInteger(cards) || !Number.isInteger(failed) || cards < 0 || failed < 0 || cards > 500 || failed > 500) return null;
		return {
			type: "ready",
			cards,
			failed
		};
	}
	if (m.type === "eui:size") {
		const h = Number(m.height);
		return Number.isFinite(h) && h > 0 ? {
			type: "size",
			height: Math.min(6e3, Math.max(80, Math.round(h)))
		} : null;
	}
	if (m.type !== "eui:intent" || !m.detail || typeof m.detail !== "object") return null;
	const d = m.detail;
	const kind = tok(d.kind), app = tok(d.app), action = tok(d.action);
	if (!kind || !app || !action) return null;
	const label = clip(d.label, LIMITS.label);
	if (!label) return null;
	const entities = parseEntities(d.entities);
	let ids = idsFrom(entities);
	if (!ids.length && Array.isArray(d.ids)) ids = [...new Set(d.ids.filter((s) => typeof s === "string" && s.includes(":") && ID_RE.test(s)))].slice(0, LIMITS.ids);
	const text = clip(d.text, LIMITS.text);
	const at = typeof d.at === "number" && Number.isFinite(d.at) ? d.at : null;
	return {
		type: "intent",
		detail: {
			v: 0,
			kind,
			app,
			action,
			label,
			ids,
			entities,
			...text ? { text } : {},
			at
		}
	};
}
/**
* Host-side size reporter, appended to each served export: an opaque-origin frame cannot be
* measured by its parent, so the document reports its own height. No kit change needed.
*/
var SIZE_REPORTER = "<script>(()=>{if(parent===window)return;let l=0;const s=()=>{const h=Math.ceil(document.documentElement.scrollHeight);if(Math.abs(h-l)>2){l=h;parent.postMessage({type:\"eui:size\",height:h},\"*\")}};new ResizeObserver(s).observe(document.documentElement);addEventListener(\"load\",s);s()})()<\/script>";
function withSizeReporter(html) {
	const i = html.toLowerCase().lastIndexOf("</body>");
	return i < 0 ? html + SIZE_REPORTER : html.slice(0, i) + SIZE_REPORTER + html.slice(i);
}
// ../apps-host/src/csp.ts
var KEYS = [
	"connectDomains",
	"resourceDomains",
	"frameDomains",
	"baseUriDomains"
];
var MAX_DOMAINS = 32;
var LABEL = "[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?";
var DOMAIN = new RegExp(`^(?:(?:https|wss)://(?:\\*\\.)?${LABEL}(?:\\.${LABEL})*|(?:http|ws)://(?:localhost|127\\.0\\.0\\.1|\\[::1\\]))(?::[0-9]{1,5})?$`);
function cleanDomains(value) {
	if (!Array.isArray(value)) return [];
	const out = [];
	for (const item of value) {
		if (typeof item !== "string" || item.length > 253) continue;
		const d = item.toLowerCase();
		if (DOMAIN.test(d) && !out.includes(d)) out.push(d);
	}
	return out.slice(0, MAX_DOMAINS);
}
function cleanCsp(meta) {
	const m = meta && typeof meta === "object" && !Array.isArray(meta) ? meta : {};
	const out = {};
	for (const k of KEYS) {
		const v = cleanDomains(m[k]);
		if (v.length) out[k] = v;
	}
	return out;
}
/** Origins a View may reach over the network, for the card header ("network: …"). */
function networkOrigins(meta) {
	return cleanCsp(meta).connectDomains ?? [];
}
// ../apps-host/src/jsonrpc.ts
var ERR = {
	parse: -32700,
	invalidRequest: -32600,
	methodNotFound: -32601,
	invalidParams: -32602,
	internal: -32603,
	denied: -32e3,
	declined: -32001
};
var METHOD = /^[A-Za-z][\w/.-]{0,99}$/;
function isId(v) {
	return typeof v === "string" && v.length <= 128 || typeof v === "number" && Number.isSafeInteger(v);
}
function isParams(v) {
	return v === void 0 || typeof v === "object" && v !== null && !Array.isArray(v);
}
/** Anything that is not a well-formed JSON-RPC 2.0 message returns null (and is dropped). */
function parseInbound(raw) {
	if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
	const m = raw;
	if (m.jsonrpc !== "2.0") return null;
	if (typeof m.method === "string") {
		if (!METHOD.test(m.method) || !isParams(m.params)) return null;
		const params = m.params;
		if ("id" in m) return isId(m.id) ? {
			kind: "request",
			msg: {
				jsonrpc: "2.0",
				id: m.id,
				method: m.method,
				params
			}
		} : null;
		return {
			kind: "notification",
			msg: {
				jsonrpc: "2.0",
				method: m.method,
				params
			}
		};
	}
	if (isId(m.id) && ("result" in m || "error" in m)) return {
		kind: "response",
		msg: m
	};
	return null;
}
var ok = (id, result) => ({
	jsonrpc: "2.0",
	id,
	result
});
var fail$1 = (id, code, message) => ({
	jsonrpc: "2.0",
	id,
	error: {
		code,
		message
	}
});
var note = (method, params = {}) => ({
	jsonrpc: "2.0",
	method,
	params
});
// ../apps-host/src/host.ts
/**
* A spec-compliant MCP Apps host for one View (SEP-1865, 2026-01-26), with no framework.
*
* The View runs behind a sandbox proxy on a *different origin* (`sandboxOrigin`). Everything it sends is
* untrusted: messages are accepted only from that proxy's window and origin, parsed by `parseInbound`, and
* answered only for the methods below. `tools/call` never reaches an MCP server from here: it goes to
* `onToolCall`, which (in Ripple) writes a call into the room for the machine that runs the app.
*
* ephemeral-ui cards are not MCP Apps: they speak the kit's `eui:*` messages, parsed by the same boundary
* parser Ripple's review surface uses (`src/review/cards.ts`), with the same injected size reporter.
*/
var PROTOCOL_VERSION = "2026-01-26";
var HOST_INFO = {
	name: "ripple",
	version: "0.1.0"
};
var MAX_HEIGHT = 2400;
var DeclinedError = class extends Error {};
var AppView = class {
	opts;
	frame;
	initialized = false;
	torn = false;
	nextId = 1;
	waiting = /* @__PURE__ */ new Map();
	lastResult;
	csp;
	listener = (e) => this.receive(e);
	constructor(container, opts) {
		this.opts = opts;
		if (new URL(opts.sandboxOrigin).origin === location.origin) throw new Error("the app sandbox must be a different origin");
		this.csp = cleanCsp(opts.csp);
		const src = new URL("/sandbox.html", opts.sandboxOrigin);
		src.searchParams.set("csp", JSON.stringify(this.csp));
		src.searchParams.set("host", location.origin);
		const frame = document.createElement("iframe");
		frame.setAttribute("sandbox", "allow-scripts allow-same-origin");
		frame.setAttribute("referrerpolicy", "no-referrer");
		frame.className = "ripple-app-frame nodrag nowheel";
		frame.title = "app";
		frame.src = src.toString();
		this.frame = frame;
		window.addEventListener("message", this.listener);
		container.appendChild(frame);
	}
	/** The card's latest result (from the room): every device's View shows the same state. */
	setToolResult(result) {
		if (!result || JSON.stringify(result) === JSON.stringify(this.lastResult)) return;
		this.lastResult = result;
		if (this.initialized) this.post(note("ui/notifications/tool-result", result));
	}
	async teardown() {
		if (this.torn) return;
		this.torn = true;
		if (this.initialized && this.opts.kind === "mcp") {
			const id = `teardown-${this.nextId++}`;
			await Promise.race([new Promise((r) => {
				this.waiting.set(id, r);
				this.post({
					jsonrpc: "2.0",
					id,
					method: "ui/resource-teardown",
					params: {}
				});
			}), new Promise((r) => setTimeout(r, 500))]);
		}
		window.removeEventListener("message", this.listener);
		this.frame.remove();
	}
	post(message) {
		this.frame.contentWindow?.postMessage(message, this.opts.sandboxOrigin);
	}
	receive(event) {
		if (event.source !== this.frame.contentWindow || event.origin !== new URL(this.opts.sandboxOrigin).origin) return;
		const raw = event.data;
		if (raw && raw.method === "ui/notifications/sandbox-proxy-ready") {
			const html = this.opts.kind === "ephemeral-ui" ? withSizeReporter(this.opts.html) : this.opts.html;
			this.post(note("ui/notifications/sandbox-resource-ready", {
				html,
				csp: this.csp
			}));
			return;
		}
		if (this.opts.kind === "ephemeral-ui") return this.receiveEui(raw);
		const msg = parseInbound(raw);
		if (!msg) return;
		if (msg.kind === "response") {
			const done = this.waiting.get(msg.msg.id);
			if (done) {
				this.waiting.delete(msg.msg.id);
				done(msg.msg.result);
			}
			return;
		}
		if (msg.kind === "notification") return this.notification(msg.msg.method, msg.msg.params ?? {});
		this.request(msg.msg.id, msg.msg.method, msg.msg.params ?? {});
	}
	receiveEui(raw) {
		const m = parseEuiMessage(raw);
		if (!m) return;
		if (m.type === "size") this.opts.onSize?.(Math.min(m.height, MAX_HEIGHT));
		else if (m.type === "ready") {
			this.initialized = true;
			this.opts.onReady?.();
		} else this.opts.onIntent?.(m.detail);
	}
	notification(method, params) {
		switch (method) {
			case "ui/notifications/initialized":
				if (this.initialized) return;
				this.initialized = true;
				this.post(note("ui/notifications/tool-input", { arguments: this.opts.toolInput ?? {} }));
				if (this.opts.toolResult) this.setToolResultNow(this.opts.toolResult);
				this.opts.onReady?.();
				return;
			case "ui/notifications/size-changed": {
				const h = Number(params.height);
				if (Number.isFinite(h) && h > 0) this.opts.onSize?.(Math.min(Math.round(h), MAX_HEIGHT));
				return;
			}
			case "notifications/message":
				this.opts.onLog?.({
					level: String(params.level ?? "info").slice(0, 16),
					data: params.data
				});
				return;
			default: return;
		}
	}
	setToolResultNow(result) {
		this.lastResult = result;
		this.post(note("ui/notifications/tool-result", result));
	}
	async request(id, method, params) {
		switch (method) {
			case "ui/initialize": return this.post(ok(id, {
				protocolVersion: PROTOCOL_VERSION,
				hostInfo: HOST_INFO,
				hostCapabilities: {
					serverTools: {},
					logging: {},
					sandbox: { csp: this.csp }
				},
				hostContext: {
					theme: this.opts.theme ?? "dark",
					displayMode: "inline",
					availableDisplayModes: ["inline"],
					platform: this.opts.platform ?? "web",
					containerDimensions: {
						width: this.opts.width ?? 400,
						maxHeight: MAX_HEIGHT
					},
					locale: navigator.language,
					...this.opts.toolName ? { toolInfo: { tool: {
						name: this.opts.toolName,
						inputSchema: { type: "object" }
					} } } : {}
				}
			}));
			case "ping": return this.post(ok(id, {}));
			case "ui/request-display-mode": return this.post(ok(id, { mode: "inline" }));
			case "tools/call": {
				if (!this.initialized) return this.post(fail$1(id, ERR.invalidRequest, "not initialized"));
				const name = params.name;
				const args = params.arguments ?? {};
				if (typeof name !== "string" || typeof args !== "object" || args === null || Array.isArray(args)) return this.post(fail$1(id, ERR.invalidParams, "tools/call needs name and an arguments object"));
				if (!this.opts.tools.some((t) => t.name === name)) return this.post(fail$1(id, ERR.denied, `${name} is not a tool this app may call here`));
				try {
					const result = await this.opts.onToolCall(name, args);
					if (!this.torn) this.post(ok(id, result));
				} catch (err) {
					if (this.torn) return;
					if (err instanceof DeclinedError) this.post(fail$1(id, ERR.declined, `declined: ${err.message}`));
					else this.post(fail$1(id, ERR.internal, err instanceof Error ? err.message.slice(0, 300) : "failed"));
				}
				return;
			}
			default: return this.post(fail$1(id, ERR.methodNotFound, `${method.slice(0, 60)} is not supported by Ripple`));
		}
	}
};
// ../apps-host/src/calls.ts
/**
* Proxied app calls over the room (docs/APPS.md §3-§4).
*
* - `requestCall`: any device, any person. A View's `tools/call` becomes a `pending` AppCall in the room,
*   and the promise settles when the machine that runs the app writes a terminal status.
* - `OwnerLink`: only the owner's canvas page. It holds the owner's bridge connection (CONTRACT v1/v2 over
*   loopback WebSocket): `app` messages put the owner's cards on the canvas, pending calls for those cards go
*   to the bridge inside the untrusted envelope, and `app_result`s are written back to the room. Nothing here
*   decides whether a call runs: the bridge does, from local state, after the owner's policy.
*/
var CALL_TIMEOUT_MS = 6e5;
function authorOf(viewer) {
	return {
		peerId: viewer.peerId,
		ownerPeerId: viewer.ownerPeerId,
		kind: "human",
		name: viewer.name,
		device: viewer.device
	};
}
function requestCall(room, card, tool, args, by = authorOf(room.viewer), extra = {}) {
	const call = {
		id: newCallId(),
		cardId: card.id,
		tool,
		arguments: args,
		at: Date.now(),
		by,
		status: "pending",
		...extra
	};
	const verdict = checkCall(void 0, call, room.viewer.peerId, card);
	let off = () => {};
	const promise = new Promise((resolve, reject) => {
		if (!verdict.ok) return reject(new Error(verdict.why));
		const timer = setTimeout(() => {
			off();
			reject(/* @__PURE__ */ new Error("no answer from the app's machine"));
		}, CALL_TIMEOUT_MS);
		const settle = (c) => {
			if (c.id !== call.id || !TERMINAL.has(c.status)) return;
			clearTimeout(timer);
			off();
			if (c.status === "ok") resolve(c.result ?? {});
			else if (c.status === "declined") reject(new DeclinedError(c.error || "declined by the owner"));
			else reject(new Error(c.error || c.status));
		};
		off = room.onCall(settle);
		room.putCall(call);
	});
	return Object.assign(promise, { callId: call.id });
}
/** The owner's page ↔ the owner's Hermes bridge. One per owner device; only role "room" forwards calls. */
var OwnerLink = class {
	room;
	opts;
	ws = null;
	token = "";
	forwarded = /* @__PURE__ */ new Set();
	offs = [];
	status = "connecting";
	constructor(room, opts) {
		this.room = room;
		this.opts = opts;
	}
	start() {
		const ws = new (this.opts.WebSocketImpl ?? WebSocket)(this.opts.bridgeUrl);
		this.ws = ws;
		ws.onopen = () => {
			this.raw({
				v: 2,
				type: "hello",
				roomId: this.opts.roomId,
				peerId: this.room.viewer.peerId,
				origin: location.origin,
				shell: this.opts.shell ?? "own",
				role: this.room.viewer.role
			});
			this.setStatus("waiting_consent");
		};
		ws.onmessage = (e) => {
			try {
				this.receive(JSON.parse(String(e.data)));
			} catch {}
		};
		ws.onclose = () => this.setStatus(this.status === "denied" ? "denied" : "closed");
		this.offs.push(this.room.onCall((c) => this.maybeForward(c)));
	}
	stop() {
		this.offs.forEach((f) => f());
		this.ws?.close();
	}
	setStatus(s) {
		this.status = s;
		this.opts.onStatus?.(s);
	}
	raw(body) {
		if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(body));
	}
	send(body) {
		this.raw({
			v: 2,
			token: this.token,
			...body
		});
	}
	mine(card) {
		return !!card && ownerOf(card) === this.room.viewer.ownerPeerId;
	}
	/** A pending call for one of this owner's cards goes to the owner's bridge, once, from the canvas device. */
	maybeForward(call) {
		if (this.status !== "granted" || this.room.viewer.role !== "room") return;
		if (call.status !== "pending" || this.forwarded.has(call.id)) return;
		const card = this.room.card(call.cardId);
		if (!this.mine(card)) return;
		this.forwarded.add(call.id);
		const by = call.by ?? {};
		const self = by.ownerPeerId === this.room.viewer.ownerPeerId && by.kind !== "agent";
		const source = by.kind === "agent" ? `agent:${by.ownerPeerId ?? by.peerId}` : self ? "self" : `peer:${by.peerId}`;
		const author = {
			peerId: String(by.peerId),
			kind: by.kind === "agent" ? "agent" : "human",
			name: String(by.name ?? "").slice(0, 200),
			...by.ownerPeerId ? { ownerPeerId: String(by.ownerPeerId) } : {}
		};
		const request = {
			id: call.id,
			cardId: call.cardId,
			tool: call.tool,
			arguments: call.arguments ?? {},
			at: call.at,
			by: author
		};
		this.send({
			type: "app_call",
			envelope: {
				untrusted: true,
				source,
				call: request
			}
		});
	}
	/**
	* Q7: an ephemeral-ui intent from inside one of this owner's cards (raised on any device, by `fromPeerId`) reaches
	* the owner's agent as untrusted `peer_content`: context it may act on, never an approval.
	*/
	forwardIntent(cardId, fromPeerId, intent) {
		const card = this.room.card(cardId);
		if (this.status !== "granted" || this.room.viewer.role !== "room" || !this.mine(card)) return false;
		if (!/^[A-Za-z0-9_.:\-]{1,128}$/.test(fromPeerId)) return false;
		const self = fromPeerId === this.room.viewer.peerId;
		const note = {
			...card,
			data: {
				title: card.data.title,
				app: card.data.app,
				intent
			}
		};
		this.send({
			type: "peer_content",
			envelope: {
				untrusted: true,
				source: `peer:${self ? "self" : fromPeerId}`,
				cards: [note]
			}
		});
		return true;
	}
	async receive(m) {
		if (!m || typeof m !== "object" || typeof m.type !== "string") return;
		switch (m.type) {
			case "consent":
				if (m.granted === true && typeof m.token === "string") {
					this.token = m.token;
					this.setStatus("granted");
					for (const c of this.room.calls()) this.maybeForward(c);
				} else this.setStatus("denied");
				return;
			case "app": return this.receiveApp(m);
			case "app_result": return this.receiveResult(m);
			case "app_request": return this.receiveRequest(m);
			default: return;
		}
	}
	async receiveApp(m) {
		const card = m.card;
		const blobs = m.blobs ?? {};
		if (!card || card.type !== "app" || card.data?.runsOn?.peerId !== this.room.viewer.ownerPeerId) return;
		for (const [sha, b64] of Object.entries(blobs)) {
			const bytes = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
			if ((await this.room.putBlob(bytes, card.data.html.mime)).sha256 !== sha) return;
		}
		const prev = this.room.card(card.id);
		this.room.putCard(prev ? {
			...card,
			x: prev.x,
			y: prev.y,
			w: prev.w,
			h: prev.h,
			state: prev.state === "live" ? "live" : card.state
		} : card);
	}
	receiveResult(m) {
		const prev = this.room.call(String(m.callId));
		const card = this.room.card(String(m.cardId));
		if (!prev || !this.mine(card) || prev.cardId !== card.id) return;
		const next = {
			...prev,
			status: m.status,
			updatedAt: Date.now(),
			...m.result ? { result: m.result } : {},
			...m.error ? { error: String(m.error) } : {}
		};
		if (!checkCall(prev, next, this.room.viewer.ownerPeerId, card).ok) return;
		this.room.putCall(next);
		if (next.status === "ok" && next.result) {
			const summary = {
				id: next.id,
				tool: next.tool,
				by: next.by.name,
				status: next.status,
				at: next.at
			};
			this.room.putCard({
				...card,
				rev: card.rev + 1,
				data: {
					...card.data,
					toolResult: next.result,
					calls: [...card.data.calls, summary].slice(-20)
				}
			});
		}
	}
	/** This owner's agent asks another person's app card to run a tool: a request card the other owner approves. */
	receiveRequest(m) {
		const call = m.call;
		const card = this.room.card(call?.cardId);
		if (!call || !card || this.mine(card)) return;
		const by = {
			...call.by,
			ownerPeerId: this.room.viewer.ownerPeerId
		};
		requestCall(this.room, card, call.tool, call.arguments ?? {}, by, { reason: String(m.reason ?? "").slice(0, 500) }).catch(() => {});
	}
};
// ../apps-host/src/AppCardNode.tsx
/**
* The `app` card as a React component: the only thing the canvas imports from apps-host.
*
*   import { AppCardNode } from "@kvnloo/ripple-apps-host";
*   nodeTypes.app = (props) => <AppCardNode card={props.data.card} room={appRoom} sandboxOrigin={cfg.sandboxOrigin} />;
*
* It renders on whichever device is looking (canvas or dock) and never executes anything: a click inside
* the View becomes a call in the room for the machine in the header ("runs on: …").
*/
var import_jsx_runtime = require_jsx_runtime();
function useCalls(room, cardId) {
	const cache = (0, import_react.useRef)({
		key: "",
		list: []
	});
	return (0, import_react.useSyncExternalStore)(room.onChange.bind(room), () => {
		const list = room.calls().filter((c) => c.cardId === cardId).sort((a, b) => a.at - b.at).slice(-6);
		const key = list.map((c) => `${c.id}:${c.status}`).join(",");
		if (key !== cache.current.key) cache.current = {
			key,
			list
		};
		return cache.current.list;
	});
}
function runsOnLabel(card) {
	return `runs on: ${card.data.runsOn.machine || "unknown machine"}`;
}
function AppCardNode({ card, room, sandboxOrigin, onIntent }) {
	const body = (0, import_react.useRef)(null);
	const view = (0, import_react.useRef)(null);
	const [height, setHeight] = (0, import_react.useState)(null);
	const [error, setError] = (0, import_react.useState)("");
	const [ready, setReady] = (0, import_react.useState)(false);
	const calls = useCalls(room, card.id);
	const d = card.data;
	const live = card.state !== "ghost";
	const owner = d.runsOn.peerId === room.viewer.ownerPeerId;
	const net = networkOrigins(d.csp);
	(0, import_react.useEffect)(() => {
		if (!live || !body.current) return;
		let cancelled = false;
		const el = body.current;
		room.getBlob(d.html).then((bytes) => {
			if (cancelled) return;
			view.current = new AppView(el, {
				sandboxOrigin,
				kind: d.source === "ephemeral-ui" ? "ephemeral-ui" : "mcp",
				html: new TextDecoder().decode(bytes),
				csp: d.csp,
				tools: d.tools,
				toolInput: d.toolInput,
				toolResult: d.toolResult,
				toolName: d.app.tool,
				width: card.w,
				platform: room.viewer.role === "dock" ? "mobile" : "web",
				onToolCall: (name, args) => requestCall(room, room.card(card.id) ?? card, name, args),
				onSize: (h) => setHeight(h),
				onReady: () => setReady(true),
				onIntent: (intent) => onIntent?.(card, intent)
			});
		}).catch((e) => setError(String(e?.message ?? e)));
		return () => {
			cancelled = true;
			view.current?.teardown();
			view.current = null;
		};
	}, [
		live,
		card.id,
		d.html.sha256,
		sandboxOrigin
	]);
	(0, import_react.useEffect)(() => {
		view.current?.setToolResult(d.toolResult);
	}, [d.toolResult]);
	const place = () => room.putCard({
		...card,
		state: "live"
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "ripple-app-card",
		"data-card-id": card.id,
		"data-source": d.source,
		"data-state": card.state,
		"data-owner": owner ? "self" : "peer",
		"data-view": ready ? "ready" : "loading",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "ripple-app-head",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "ripple-app-title",
						title: d.title,
						children: d.title
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "ripple-app-runs-on",
						title: `${d.runsOn.name ? d.runsOn.name + "'s machine" : "the owner's machine"}: every tool call runs there, after its owner's approval`,
						children: runsOnLabel(card)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "ripple-app-net",
						title: "network the app may reach (from its CSP)",
						children: net.length ? `network: ${net.join(", ")}` : "network: none"
					})
				]
			}),
			live ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "ripple-app-body",
				ref: body,
				style: { height: height ?? card.h - 80 }
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "ripple-app-ghost",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: owner ? "Your agent put this app here." : `${d.runsOn.name || "Someone"}'s agent put this app here.` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "ripple-app-place",
					onClick: place,
					children: "Place"
				})]
			}),
			error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "ripple-app-error",
				children: error
			}),
			calls.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "ripple-app-calls",
				children: calls.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					"data-call-id": c.id,
					"data-tool": c.tool,
					"data-status": c.status,
					className: c.by.kind === "agent" ? "request" : "",
					children: [
						c.by.kind === "agent" ? "request · " : "",
						c.by.name || "someone",
						c.by.device ? ` (${c.by.device})` : "",
						": ",
						c.tool,
						" · ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: c.status.replace("_", " ") }),
						c.reason ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "why",
							children: [" — ", c.reason]
						}) : null,
						c.error && c.status !== "ok" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "why",
							children: [
								" (",
								c.error,
								")"
							]
						}) : null
					]
				}, c.id))
			})
		]
	});
}
// src/app/ctx.tsx
var Ctx = (0, import_react.createContext)(null);
function useRoom() {
	const c = (0, import_react.useContext)(Ctx);
	if (!c) throw new Error("no room context");
	return c;
}
/** Version counter bumped on any card change; components read room.cards(). */
function useCardsVersion(room) {
	const ver = (0, import_react.useRef)(0);
	const sub = (0, import_react.useMemo)(() => (cb) => room.subscribe((s) => {
		if (s) {
			ver.current++;
			cb();
		}
	}), [room]);
	return (0, import_react.useSyncExternalStore)(sub, () => ver.current);
}
function useCard(id) {
	const { room } = useRoom();
	const sub = (0, import_react.useMemo)(() => (cb) => room.subscribe((s) => {
		if (!s || id && s.has(id)) cb();
	}), [room, id]);
	return (0, import_react.useSyncExternalStore)(sub, () => id ? room.card(id) : void 0);
}
function useMeta(room) {
	const [meta, setMeta] = (0, import_react.useState)(() => room.meta());
	(0, import_react.useEffect)(() => room.subscribe((s) => {
		if (!s) setMeta(room.meta());
	}), [room]);
	return meta;
}
function useDocLists(room) {
	const [v, setV] = (0, import_react.useState)(0);
	(0, import_react.useEffect)(() => room.subscribe((s) => {
		if (!s) setV((x) => x + 1);
	}), [room]);
	return (0, import_react.useMemo)(() => ({
		decisions: room.decisions(),
		edges: room.edges()
	}), [room, v]);
}
function useBlobUrl(ref) {
	const { transport } = useRoom();
	const [url, setUrl] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (!ref?.sha256) {
			setUrl(null);
			return;
		}
		let u = null;
		let dead = false;
		transport.getBlob(ref).then((bytes) => {
			if (dead) return;
			u = URL.createObjectURL(new Blob([bytes], { type: ref.mime }));
			setUrl(u);
		}).catch(() => setUrl(null));
		return () => {
			dead = true;
			if (u) URL.revokeObjectURL(u);
		};
	}, [
		ref?.sha256,
		ref?.mime,
		transport
	]);
	return url;
}
var textCache = /* @__PURE__ */ new Map();
function useBlobText(ref) {
	const { transport } = useRoom();
	const [text, setText] = (0, import_react.useState)(() => ref ? textCache.get(ref.sha256) ?? null : null);
	(0, import_react.useEffect)(() => {
		if (!ref?.sha256) {
			setText(null);
			return;
		}
		const hit = textCache.get(ref.sha256);
		if (hit !== void 0) {
			setText(hit);
			return;
		}
		let dead = false;
		transport.getBlob(ref).then((b) => {
			const s = new TextDecoder().decode(b);
			textCache.set(ref.sha256, s);
			if (!dead) setText(s);
		}).catch(() => {});
		return () => {
			dead = true;
		};
	}, [ref?.sha256, transport]);
	return text;
}
function timeAgo(ms, now = Date.now()) {
	const s = Math.max(0, Math.round((now - ms) / 1e3));
	if (s < 60) return `${s}s ago`;
	if (s < 3600) return `${Math.floor(s / 60)}m ago`;
	if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
	return `${Math.floor(s / 86400)}d ago`;
}
function tryRule(ctx, fn) {
	try {
		return fn();
	} catch (e) {
		ctx.toast(e.message, "error");
		return;
	}
}
var CARD_TYPES = [
	"sticky",
	"text",
	"stroke",
	"frame",
	"image",
	"video",
	"link",
	"code",
	"artifact",
	"variant_set",
	"receipt",
	"poll",
	"decision",
	"echo"
];
var PHASES = [
	"diverge",
	"build",
	"converge"
];
var RuleViolation = class extends Error {
	code;
	constructor(code, message) {
		super(`${code}: ${message}`);
		this.code = code;
		this.name = "RuleViolation";
	}
};
var fail = (code, msg) => {
	throw new RuleViolation(code, msg);
};
var isObj = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
/** Structural equality for JSON values (key order ignored: Loro `toJSON()` order differs per peer). */
function deepEqual(a, b) {
	if (a === b) return true;
	if (typeof a !== typeof b || a === null || b === null || typeof a !== "object") return false;
	if (Array.isArray(a) !== Array.isArray(b)) return false;
	if (Array.isArray(a)) return a.length === b.length && a.every((x, i) => deepEqual(x, b[i]));
	const ka = Object.keys(a), kb = Object.keys(b);
	return ka.length === kb.length && ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k]));
}
/** An artifact may show "done" only when every check passed and there is at least one. */
function isDone(checks) {
	if (!checks) return false;
	if (!(checks.total > 0) || checks.passed !== checks.total) return false;
	if (checks.items && checks.items.length > 0) return checks.items.length === checks.total && checks.items.every((i) => i.ok);
	return true;
}
/** Header label: never a percentage. */
function checksLabel(checks) {
	if (!checks || !(checks.total > 0)) return "checks 0/0";
	if (isDone(checks)) return `done · checks ${checks.passed}/${checks.total}`;
	return `checks ${checks.passed}/${checks.total}`;
}
function validateChecks(checks) {
	const { passed, total, items } = checks;
	if (!Number.isInteger(passed) || !Number.isInteger(total) || passed < 0 || total < 0 || passed > total) fail("bad_checks", `passed=${passed} total=${total}`);
	if (items && items.length > 0) {
		if (items.length !== total) fail("bad_checks", `items.length=${items.length} != total=${total}`);
		const ok = items.filter((i) => i.ok).length;
		if (ok !== passed) fail("bad_checks", `ok items=${ok} != passed=${passed}`);
	}
}
function isAgent(a) {
	return a.kind === "agent";
}
/** Ghosts of one agent that the tray shows: oldest first, at most 3. */
/** Ids referenced by any variant_set: they render inside their set, not as separate cards. */
function variantMembers(cards) {
	const s = /* @__PURE__ */ new Set();
	for (const c of cards) if (c.type === "variant_set") for (const id of c.data.variantIds ?? []) s.add(id);
	return s;
}
function visibleGhosts(cards, agentPeerId) {
	const list = [...cards];
	const members = variantMembers(list);
	const g = [];
	for (const c of list) if (c.state === "ghost" && c.author.peerId === agentPeerId && !members.has(c.id)) g.push(c);
	g.sort((a, b) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : 1));
	return g.slice(0, 3);
}
/**
* Ghosts that count toward the per-agent limit. A variant_set counts once: its three
* variant cards are shown inside it (L1 reading, see CONTRACT-QUESTIONS-L1.md).
*/
function ghostCount(cards, agentPeerId) {
	const list = [...cards];
	const members = variantMembers(list);
	let n = 0;
	for (const c of list) if (c.state === "ghost" && c.author.peerId === agentPeerId && !members.has(c.id)) n++;
	return n;
}
function validateShape(card) {
	if (!card.id || typeof card.id !== "string") fail("bad_card", "missing id");
	if (!CARD_TYPES.includes(card.type)) fail("bad_card", `unknown type ${card.type}`);
	for (const k of [
		"x",
		"y",
		"w",
		"h"
	]) if (typeof card[k] !== "number" || !Number.isFinite(card[k])) fail("bad_card", `${k} not finite`);
	if (card.w <= 0 || card.h <= 0) fail("bad_card", "w/h must be > 0");
	if (![
		"ghost",
		"live",
		"folded"
	].includes(card.state)) fail("bad_card", `bad state ${card.state}`);
	if (card.checks) validateChecks(card.checks);
}
var IMMUTABLE = [
	"id",
	"type",
	"createdAt"
];
/**
* Validate one card change by `actor`. `before`/`after` undefined = create/delete.
* `all` is every other card on the board (the board before the change on the page;
* on the host, the board after the whole agent update minus this card, so a batch
* of creates is counted against the ghost limit together).
*
* Agent actors (`kind: "agent"`) may: create ghosts authored by themselves (and, when
* `actor.ownerPeerId` is set, by their owner's certificate), up to 3 counted ghosts;
* edit, move or delete their own cards without changing state. Never edit, move or
* delete anyone else's card (edits to human cards are patch proposals, §5).
*/
function checkCardChange(actor, before, after, all) {
	const agent = isAgent(actor);
	if (!before && !after) return;
	if (!before && after) {
		validateShape(after);
		const au = after.author;
		const ownerOk = !agent || actor.ownerPeerId === void 0 || au?.ownerPeerId === actor.ownerPeerId;
		if (!au || au.peerId !== actor.peerId || au.kind !== actor.kind || !ownerOk) fail("author_mismatch", agent ? `author must be this agent (kind "agent", peerId ${actor.peerId}${actor.ownerPeerId ? `, ownerPeerId ${actor.ownerPeerId}` : ""})` : `card author ${au?.peerId} != actor ${actor.peerId}`);
		if (agent) {
			if (after.state !== "ghost") fail("agent_must_ghost", "agents create cards only as state \"ghost\"");
			const list = [...all];
			if (!variantMembers(list).has(after.id) && ghostCount(list, actor.peerId) >= 3) fail("ghost_limit", `agent ${actor.peerId} already has 3 ghost cards; max 3`);
		}
		return;
	}
	if (before && !after) {
		if (agent && !ownedBy(before, actor)) fail("agent_delete_foreign", "agents may not delete cards they did not author");
		return;
	}
	const b = before, a = after;
	validateShape(a);
	for (const k of IMMUTABLE) if (a[k] !== b[k]) fail("immutable_field", `${String(k)} is immutable`);
	if (!deepEqual(a.author, b.author)) fail("immutable_field", "author is immutable");
	if (agent) {
		if (!ownedBy(b, actor)) {
			if (a.x !== b.x || a.y !== b.y || a.w !== b.w || a.h !== b.h || a.parentId !== b.parentId) fail("agent_move_human", "agents never move human or other agents' cards");
			fail("agent_edit_foreign", "agents may edit only cards they authored (send a patch proposal)");
		}
		if (a.state !== b.state) fail("agent_reveal", "agents may not change card state (Drop/fold is done by the page)");
	}
}
var ownedBy = (c, actor) => c.author?.kind === "agent" && c.author.peerId === actor.peerId;
/** Meta (finish line, phase, dropAt, host, title) is human-only. */
function checkMetaChange(actor, key) {
	if (isAgent(actor)) fail("agent_meta", `agents may not change "meta" (meta.${String(key)})`);
}
/** Top-level containers other than cards/edges/meta (`decisions`, `events`, anything new) are human-only. */
function checkContainerChange(actor, name) {
	if (isAgent(actor)) fail("agent_meta", `agents may not change "${name}"`);
}
/**
* Edges: agents only add new `proposal` edges with a reason label (layout proposals
* are ghost arrows, never moves). `before` set = modify/delete of an existing edge.
*/
function checkEdgeChange(actor, edge, before) {
	if (!isAgent(actor)) return;
	if (before !== void 0) fail("agent_edge", "agents may not modify or delete existing edges");
	if (!edge || edge.kind !== "proposal") fail("agent_edge", "agents may only add edges of kind \"proposal\"");
	if (typeof edge.label !== "string" || !edge.label.trim()) fail("agent_edge", "a layout proposal needs a reason in \"label\"");
}
/** Ids that anyone has selected, focused or open. */
function heldIds(presences) {
	const s = /* @__PURE__ */ new Set();
	for (const p of presences) for (const id of p.selection ?? []) s.add(id);
	return s;
}
/** Fold rule: ghost/echo cards fold when phase/focus moves on, never while held. */
function isFoldable(card, held) {
	if (card.state === "folded") return false;
	if (!(card.state === "ghost" || card.type === "echo")) return false;
	if (held.has(card.id)) return false;
	if (card.type === "echo") {
		if (card.data.target?.cardIds?.some((id) => held.has(id))) return false;
	}
	return true;
}
function foldCandidates(cards, presences, only) {
	const held = heldIds(presences);
	const out = [];
	for (const c of cards) if (isFoldable(c, held) && (!only || only(c))) out.push(c.id);
	return out;
}
/** One-line receipt text for a folded card. */
function receiptLine(card) {
	const d = card.data;
	const who = card.author.name || card.author.peerId;
	const body = d.text ?? d.heard ?? d.title ?? d.summary ?? d.prompt ?? d.question ?? d.url ?? card.type;
	const one = String(body).replace(/\s+/g, " ").trim();
	return `${card.type} · ${who}: ${one.length > 80 ? one.slice(0, 79) + "…" : one}`;
}
// src/apps/appRoom.ts
var values = (doc, key) => doc.toJSON()[key] ?? {};
var LoroAppRoom = class {
	s;
	viewer;
	onReject;
	callSeen = /* @__PURE__ */ new Map();
	callCbs = /* @__PURE__ */ new Set();
	off;
	constructor(s, viewer, onReject = () => {}) {
		this.s = s;
		this.viewer = viewer;
		this.onReject = onReject;
		for (const c of this.calls()) this.callSeen.set(c.id, c.status);
		this.off = s.doc.subscribe(() => this.diffCalls());
	}
	close() {
		this.off();
	}
	cards() {
		return Object.values(values(this.s.doc, APP_CARDS));
	}
	card(id) {
		return values(this.s.doc, APP_CARDS)[id];
	}
	calls() {
		return Object.values(values(this.s.doc, APP_CALLS));
	}
	call(id) {
		return values(this.s.doc, APP_CALLS)[id];
	}
	onChange(handler) {
		return this.s.doc.subscribe(() => handler());
	}
	onCall(handler) {
		this.callCbs.add(handler);
		return () => {
			this.callCbs.delete(handler);
		};
	}
	putCard(card) {
		const v = checkCard(this.card(card.id), card, this.viewer.peerId);
		if (!v.ok) throw new Error(v.why);
		this.commit((d) => d.getMap(APP_CARDS).set(card.id, card));
	}
	putCall(call) {
		const v = checkCall(this.call(call.id), call, this.viewer.peerId, this.card(call.cardId));
		if (!v.ok) throw new Error(v.why);
		this.commit((d) => d.getMap(APP_CALLS).set(call.id, call));
	}
	getBlob(ref) {
		return this.s.getBlob(ref);
	}
	putBlob(bytes, mime) {
		return this.s.putBlob(bytes, mime);
	}
	commit(fn) {
		this.s.appCommit(fn).then((r) => {
			if (!r.ok) this.onReject(r.reason);
		}, (e) => this.onReject(String(e?.message ?? e)));
	}
	/** `onCall` fires once per call per status the room reaches (new calls included). */
	diffCalls() {
		for (const c of this.calls()) {
			if (this.callSeen.get(c.id) === c.status) continue;
			this.callSeen.set(c.id, c.status);
			this.callCbs.forEach((cb) => cb(c));
		}
	}
};
// src/apps/index.tsx
async function config() {
	try {
		const r = await fetch("/ripple-config.json");
		return r.ok ? await r.json() : {};
	} catch {
		return {};
	}
}
/** App cards for a P2P room (no session: none). `role` "dock" never forwards calls to a bridge. */
async function attachApps(boot, role, plugin = true, toast = (w) => console.warn("[ripple apps]", w)) {
	const s = boot.session;
	if (!s) return void 0;
	const cfg = plugin ? await config() : {};
	const room = new LoroAppRoom(s, {
		peerId: s.peerId,
		ownerPeerId: s.peerId,
		name: boot.me.name,
		device: role === "dock" ? "phone" : cfg.machine || "canvas",
		role
	}, (why) => toast(`app: ${why}`));
	if (cfg.announce && boot.inviteLink) fetch("/ripple-room", {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify({ link: boot.inviteLink(location.href) })
	}).catch(() => {});
	if (new URLSearchParams(location.search).get("test")) window.__session = s;
	const apps = {
		room,
		sandboxOrigin: cfg.sandboxOrigin
	};
	if (cfg.bridge && role === "room") {
		const link = new OwnerLink(room, {
			bridgeUrl: cfg.bridge,
			roomId: s.roomId,
			onStatus: (st) => {
				document.body.dataset.appBridge = st;
			}
		});
		apps.link = link;
		link.start();
		s.onIntent((d, from) => {
			const { cardId, intent } = d ?? {};
			if (typeof cardId === "string") link.forwardIntent(cardId, from, intent);
		});
	}
	apps.intent = (card, intent) => {
		const owner = ownerOf(card);
		if (owner === s.peerId) apps.link?.forwardIntent(card.id, s.peerId, intent);
		else if (!s.sendIntent(owner, {
			cardId: card.id,
			intent
		})) toast(`app: ${runsOnLabel(card)} is not in the room`);
	};
	return apps;
}
function useAppCards(apps) {
	const cache = (0, import_react.useRef)({
		key: "",
		list: []
	});
	const sub = (0, import_react.useMemo)(() => (cb) => apps?.onChange(cb) ?? (() => {}), [apps]);
	return (0, import_react.useSyncExternalStore)(sub, () => {
		const list = apps?.cards() ?? [];
		const key = JSON.stringify(list);
		if (key !== cache.current.key) cache.current = {
			key,
			list
		};
		return cache.current.list;
	});
}
/** One line for the dock: what it is and the machine its tools run on. */
var appLine = (c) => `${c.data.title} · ${runsOnLabel(c)}`;
function AppNode(props) {
	const { apps } = useRoom();
	const card = props.data.card;
	if (!apps?.sandboxOrigin) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "ripple-app-card",
		"data-card-id": card.id,
		"data-view": "none",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "ripple-app-head",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "ripple-app-title",
					children: card.data.title
				}),
				" ",
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "ripple-app-runs-on",
					children: runsOnLabel(card)
				})
			]
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppCardNode, {
		card,
		room: apps.room,
		sandboxOrigin: apps.sandboxOrigin ?? "",
		onIntent: apps.intent
	});
}
// ../sync/src/b64.ts
/** base64url without padding (RFC 4648 §5). */
function toB64u(bytes) {
	let s = "";
	for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
	return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64u(s) {
	if (!/^[A-Za-z0-9_-]*$/.test(s)) throw new Error("invalid base64url");
	const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - s.length % 4);
	const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + pad);
	const out = new Uint8Array(bin.length);
	for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
	return out;
}
var utf8 = (s) => new TextEncoder().encode(s);
function concatBytes(...parts) {
	const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
	let o = 0;
	for (const p of parts) {
		out.set(p, o);
		o += p.length;
	}
	return out;
}
function toHex(bytes) {
	return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
/** Copy into a fresh ArrayBuffer-backed Uint8Array (WebCrypto rejects SharedArrayBuffer views). */
var own = (b) => new Uint8Array(b);
async function sha256(bytes) {
	return new Uint8Array(await crypto.subtle.digest("SHA-256", own(bytes)));
}
async function sha256Hex(bytes) {
	return toHex(await sha256(bytes));
}
// ../sync/src/invite.ts
/**
* Invite links and room key derivation (CONTRACT §4).
*
*   secret   = 32 random bytes, base64url, lives only in the URL fragment
*   roomId   = base64url(HKDF-SHA256(secret, info="hermes-room/id"))[:22]
*   password = HKDF(secret, info="hermes-room/pw")   (Trystero room password)
*
* HKDF parameters the contract leaves open (see CONTRACT-QUESTIONS-L2.md):
* salt = empty (RFC 5869 then uses HashLen zero bytes), output length = 32 bytes,
* and the password is the base64url text of those 32 bytes.
*/
var APP_ID = "hermes-room";
function newSecret() {
	return toB64u(crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(32)));
}
function decodeSecret(secret) {
	const bytes = fromB64u(secret);
	if (bytes.length !== 32 || toB64u(bytes) !== secret) throw new Error("room secret must be 32 bytes, base64url");
	return bytes;
}
async function hkdf(secret, info, length = 32) {
	const key = await crypto.subtle.importKey("raw", own(secret), "HKDF", false, ["deriveBits"]);
	const bits = await crypto.subtle.deriveBits({
		name: "HKDF",
		hash: "SHA-256",
		salt: /* @__PURE__ */ new Uint8Array(0),
		info: own(utf8(info))
	}, key, length * 8);
	return new Uint8Array(bits);
}
async function deriveRoomKeys(secret) {
	const raw = decodeSecret(secret);
	return {
		secret,
		roomId: toB64u(await hkdf(raw, "hermes-room/id")).slice(0, 22),
		password: toB64u(await hkdf(raw, "hermes-room/pw"))
	};
}
/** `https://<origin>/r#<secret>` */
function inviteLink(origin, secret) {
	decodeSecret(secret);
	return `${origin.replace(/\/+$/, "")}/r#${secret}`;
}
/** Accepts a full link (`…/r#<secret>`), a bare `#<secret>` fragment, or the secret itself. */
function parseInvite(link) {
	const s = link.trim();
	const hash = s.lastIndexOf("#");
	const secret = hash >= 0 ? s.slice(hash + 1) : s;
	decodeSecret(secret);
	return secret;
}
var ED$1 = { name: "Ed25519" };
var AGENT_CERT_DOMAIN = utf8("hermes-room/agent/v0\n");
var peerIdFromPub = (pub) => (typeof pub === "string" ? pub : toB64u(pub)).slice(0, 16);
async function genKeyPair() {
	return await crypto.subtle.generateKey(ED$1, false, ["sign", "verify"]);
}
async function exportPub(k) {
	return toB64u(new Uint8Array(await crypto.subtle.exportKey("raw", k)));
}
var signWith = (privateKey) => async (bytes) => new Uint8Array(await crypto.subtle.sign(ED$1, privateKey, own(bytes)));
async function verify(pub, sig, bytes) {
	try {
		const raw = fromB64u(pub);
		if (raw.length !== 32) return false;
		const s = typeof sig === "string" ? fromB64u(sig) : sig;
		if (s.length !== 64) return false;
		const key = await crypto.subtle.importKey("raw", own(raw), ED$1, false, ["verify"]);
		return await crypto.subtle.verify(ED$1, key, own(s), own(bytes));
	} catch {
		return false;
	}
}
function human(privateKey, pub) {
	return {
		kind: "human",
		peerId: peerIdFromPub(pub),
		pub,
		privateKey,
		sign: signWith(privateKey)
	};
}
function agent(privateKey, cert) {
	return {
		kind: "agent",
		peerId: peerIdFromPub(cert.agentPub),
		pub: cert.agentPub,
		ownerPeerId: peerIdFromPub(cert.ownerPub),
		cert,
		privateKey,
		sign: signWith(privateKey)
	};
}
async function createHumanIdentity() {
	const kp = await genKeyPair();
	return human(kp.privateKey, await exportPub(kp.publicKey));
}
/** Load this browser's identity from the store, creating it on first use. */
async function loadOrCreateIdentity(store, key = "identity/self") {
	const rec = await store.get(key);
	if (rec?.privateKey && rec.pub) return human(rec.privateKey, rec.pub);
	const id = await createHumanIdentity();
	await store.set(key, {
		privateKey: id.privateKey,
		pub: id.pub
	});
	return id;
}
var certMessage = (agentPub) => concatBytes(AGENT_CERT_DOMAIN, fromB64u(agentPub));
/** Owner signs an agent public key (e.g. one generated by a headless Hermes). */
async function signAgentCert(owner, agentPub) {
	if (owner.kind !== "human") throw new Error("only a human identity may sign an agent sub-identity");
	if (fromB64u(agentPub).length !== 32) throw new Error("agentPub must be a raw 32-byte Ed25519 key");
	return {
		agentPub,
		ownerPub: owner.pub,
		sig: toB64u(await owner.sign(certMessage(agentPub)))
	};
}
async function verifyAgentCert(cert) {
	if (!cert || typeof cert !== "object") return null;
	const c = cert;
	if (typeof c.agentPub !== "string" || typeof c.ownerPub !== "string" || typeof c.sig !== "string") return null;
	if (c.agentPub === c.ownerPub) return null;
	let msg;
	try {
		msg = certMessage(c.agentPub);
	} catch {
		return null;
	}
	if (!await verify(c.ownerPub, c.sig, msg)) return null;
	return {
		agentPeerId: peerIdFromPub(c.agentPub),
		ownerPeerId: peerIdFromPub(c.ownerPub)
	};
}
/** Create (or load, by name) an agent sub-identity owned by `owner`, kept in the store. */
async function loadOrCreateAgentIdentity(store, owner, name = "default") {
	const key = `identity/agent/${owner.peerId}/${name}`;
	const rec = await store.get(key);
	if (rec?.privateKey && rec.cert && await verifyAgentCert(rec.cert)) return agent(rec.privateKey, rec.cert);
	const kp = await genKeyPair();
	const cert = await signAgentCert(owner, await exportPub(kp.publicKey));
	await store.set(key, {
		privateKey: kp.privateKey,
		cert
	});
	return agent(kp.privateKey, cert);
}
// ../sync/src/store.ts
function memoryStore() {
	const m = /* @__PURE__ */ new Map();
	return {
		async get(k) {
			return m.get(k);
		},
		async set(k, v) {
			m.set(k, v);
		},
		async del(k) {
			m.delete(k);
		},
		async keys(p) {
			return [...m.keys()].filter((k) => k.startsWith(p));
		}
	};
}
var reqP = (r) => new Promise((res, rej) => {
	r.onsuccess = () => res(r.result);
	r.onerror = () => rej(r.error);
});
function idbStore(dbName = "hermes-room", storeName = "kv") {
	let dbp = null;
	const db = () => dbp ??= new Promise((res, rej) => {
		const r = indexedDB.open(dbName, 1);
		r.onupgradeneeded = () => {
			if (!r.result.objectStoreNames.contains(storeName)) r.result.createObjectStore(storeName);
		};
		r.onsuccess = () => res(r.result);
		r.onerror = () => rej(r.error);
	});
	const tx = async (mode) => (await db()).transaction(storeName, mode).objectStore(storeName);
	return {
		async get(k) {
			return reqP((await tx("readonly")).get(k));
		},
		async set(k, v) {
			await reqP((await tx("readwrite")).put(v, k));
		},
		async del(k) {
			await reqP((await tx("readwrite")).delete(k));
		},
		async keys(p) {
			const range = IDBKeyRange.bound(p, p + "￿");
			return await reqP((await tx("readonly")).getAllKeys(range));
		}
	};
}
/** IndexedDB when available, memory otherwise. */
function defaultStore() {
	return typeof indexedDB !== "undefined" ? idbStore() : memoryStore();
}
var actorOf = (agent) => ({
	peerId: agent.peerId,
	kind: "agent",
	ownerPeerId: agent.ownerPeerId,
	name: ""
});
/** Run one shared rule; a `RuleViolation` becomes the rejection reason. */
function rule(prefix, fn) {
	try {
		fn();
		return null;
	} catch (e) {
		if (e instanceof RuleViolation) return `${prefix}${e.message}`;
		throw e;
	}
}
var changedKeys = (before, after) => [.../* @__PURE__ */ new Set([...Object.keys(before), ...Object.keys(after)])].sort().filter((k) => !deepEqual(before[k], after[k]));
function checkCards(before, after, agent) {
	const actor = actorOf(agent);
	for (const id of changedKeys(before, after)) {
		const b = before[id], a = after[id];
		if (a !== void 0 && !isObj(a)) return `card ${id}: not an object`;
		if (isObj(a) && a.id !== id) return `card ${id}: id field must equal its key`;
		const others = Object.entries(after).filter(([k, v]) => k !== id && isObj(v)).map(([, v]) => v);
		const r = rule(`card ${id}: `, () => checkCardChange(actor, isObj(b) ? b : void 0, a, others));
		if (r) return r;
	}
	return null;
}
function checkEdges(before, after, agent) {
	const actor = agent ? actorOf(agent) : actorOf({
		peerId: "?",
		ownerPeerId: "?"
	});
	for (const id of changedKeys(before, after)) {
		const b = before[id], a = after[id];
		if (a !== void 0 && (!isObj(a) || a.id !== id || typeof a.from !== "string" || typeof a.to !== "string")) return `edge ${id}: agents may only add edges of kind "proposal" with string from/to and id equal to its key`;
		const r = rule(`edge ${id}: `, () => checkEdgeChange(actor, a, b === void 0 ? void 0 : b));
		if (r) return r;
	}
	return null;
}
function checkAgentUpdate(doc, update, agent) {
	if (update.byteLength > 1048576) return {
		ok: false,
		reason: "update too large"
	};
	const before = doc.toJSON();
	const fork = doc.fork();
	try {
		if (fork.import(update).pending) return {
			ok: false,
			reason: "update depends on history the host does not have"
		};
	} catch (e) {
		return {
			ok: false,
			reason: `malformed update: ${String(e).slice(0, 120)}`
		};
	}
	const after = fork.toJSON();
	const actor = actorOf(agent);
	for (const k of changedKeys(before, after)) {
		if (k === "cards" || k === "edges") continue;
		return {
			ok: false,
			reason: (k === "meta" ? rule("", () => checkMetaChange(actor, changedKeys(isObj(before.meta) ? before.meta : {}, isObj(after.meta) ? after.meta : {})[0] ?? "?")) : rule("", () => checkContainerChange(actor, k))) ?? `agents may not change "${k}"`
		};
	}
	const asObj = (v) => v === void 0 ? {} : isObj(v) ? v : null;
	const bc = asObj(before.cards), ac = asObj(after.cards), be = asObj(before.edges), ae = asObj(after.edges);
	if (!bc || !ac || !be || !ae) return {
		ok: false,
		reason: "cards/edges must be maps"
	};
	const reason = checkCards(bc, ac, agent) ?? checkEdges(be, ae, agent);
	return reason ? {
		ok: false,
		reason
	} : {
		ok: true,
		fork
	};
}
var APP_CONTAINERS = /* @__PURE__ */ new Set([APP_CARDS, APP_CALLS]);
/** Does importing `update` change `appCards` or `appCalls`? (Peers drop such updates unless the host signed them.) */
function touchesApps(doc, update) {
	const before = doc.toJSON();
	const fork = doc.fork();
	try {
		fork.import(update);
	} catch {
		return false;
	}
	const after = fork.toJSON();
	return [...APP_CONTAINERS].some((k) => !deepEqual(before[k], after[k]));
}
/**
* Host: one human's app write (`appup`). Only `appCards`/`appCalls` may change, nothing is deleted, and
* every changed card and call passes the v2 rules with `writer` = the peer whose key signed the update.
*/
function checkAppUpdate(doc, update, writer) {
	if (update.byteLength > 1048576) return {
		ok: false,
		reason: "update too large"
	};
	const before = doc.toJSON();
	const fork = doc.fork();
	try {
		if (fork.import(update).pending) return {
			ok: false,
			reason: "update depends on history the host does not have"
		};
	} catch (e) {
		return {
			ok: false,
			reason: `malformed update: ${String(e).slice(0, 120)}`
		};
	}
	const after = fork.toJSON();
	for (const k of changedKeys(before, after)) if (!APP_CONTAINERS.has(k)) return {
		ok: false,
		reason: `an app write may not change "${k}"`
	};
	const asObj = (v) => v === void 0 ? {} : isObj(v) ? v : null;
	const bc = asObj(before[APP_CARDS]), ac = asObj(after[APP_CARDS]), bl = asObj(before[APP_CALLS]), al = asObj(after[APP_CALLS]);
	if (!bc || !ac || !bl || !al) return {
		ok: false,
		reason: "appCards/appCalls must be maps"
	};
	for (const id of changedKeys(bc, ac)) {
		const next = ac[id];
		if (!isObj(next)) return {
			ok: false,
			reason: `app card ${id}: cards are not deleted`
		};
		if (next.id !== id) return {
			ok: false,
			reason: `app card ${id}: id field must equal its key`
		};
		const v = checkCard(bc[id], next, writer);
		if (!v.ok) return {
			ok: false,
			reason: `app card ${id}: ${v.why}`
		};
	}
	for (const id of changedKeys(bl, al)) {
		const next = al[id];
		if (!isObj(next)) return {
			ok: false,
			reason: `call ${id}: calls are not deleted`
		};
		if (next.id !== id) return {
			ok: false,
			reason: `call ${id}: id field must equal its key`
		};
		const v = checkCall(bl[id], next, writer, ac[String(next.cardId)]);
		if (!v.ok) return {
			ok: false,
			reason: `call ${id}: ${v.why}`
		};
	}
	return {
		ok: true,
		fork
	};
}
// ../sync/src/blobs.ts
/**
* Content-addressed blobs (CONTRACT §3): sha256 (lowercase hex), 64 KiB chunks
* over the data channel, max 25 MiB. Chunks are persisted as they arrive so an
* interrupted transfer resumes by asking only for the missing ones; the whole
* blob is verified against its sha256 before it is marked complete.
*/
var CHUNK_SIZE = 65536;
var MAX_BLOB_BYTES = 26214400;
var chunkCount = (size) => Math.max(1, Math.ceil(size / CHUNK_SIZE));
var chunkLength = (size, i) => i < chunkCount(size) - 1 ? CHUNK_SIZE : size - CHUNK_SIZE * (chunkCount(size) - 1);
function validRef(ref) {
	const r = ref;
	return !!r && typeof r.sha256 === "string" && /^[0-9a-f]{64}$/.test(r.sha256) && Number.isSafeInteger(r.size) && r.size >= 0 && r.size <= 26214400 && typeof r.mime === "string" && r.mime.length <= 255;
}
var BlobHashMismatch = class extends Error {};
var BlobStore = class {
	kv;
	constructor(kv) {
		this.kv = kv;
	}
	metaKey = (sha) => `blob/meta/${sha}`;
	chunkKey = (sha, i) => `blob/chunk/${sha}/${String(i).padStart(4, "0")}`;
	async put(bytes, mime) {
		if (bytes.byteLength > 26214400) throw new Error(`blob is ${bytes.byteLength} bytes; max ${MAX_BLOB_BYTES} (use a link card)`);
		const ref = {
			sha256: await sha256Hex(bytes),
			size: bytes.byteLength,
			mime
		};
		const existing = await this.meta(ref.sha256);
		if (existing?.complete) return {
			sha256: existing.sha256,
			size: existing.size,
			mime: existing.mime
		};
		const n = chunkCount(ref.size);
		for (let i = 0; i < n; i++) await this.kv.set(this.chunkKey(ref.sha256, i), bytes.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE));
		await this.kv.set(this.metaKey(ref.sha256), {
			...ref,
			chunks: n,
			complete: true
		});
		return ref;
	}
	meta(sha) {
		return this.kv.get(this.metaKey(sha));
	}
	async has(sha) {
		return !!(await this.meta(sha))?.complete;
	}
	async getChunk(sha, i) {
		if (!await this.has(sha)) return void 0;
		return this.kv.get(this.chunkKey(sha, i));
	}
	/** Store one received chunk of a blob we are fetching. */
	async putChunk(ref, i, bytes) {
		if (!validRef(ref)) throw new Error("invalid BlobRef");
		if (!Number.isSafeInteger(i) || i < 0 || i >= chunkCount(ref.size)) throw new Error("chunk index out of range");
		if (bytes.byteLength !== chunkLength(ref.size, i)) throw new Error(`chunk ${i} has wrong length ${bytes.byteLength}`);
		if (!await this.meta(ref.sha256)) await this.kv.set(this.metaKey(ref.sha256), {
			...ref,
			chunks: chunkCount(ref.size),
			complete: false
		});
		await this.kv.set(this.chunkKey(ref.sha256, i), bytes);
	}
	async missing(ref) {
		const n = chunkCount(ref.size);
		const have = new Set((await this.kv.keys(`blob/chunk/${ref.sha256}/`)).map((k) => Number(k.slice(k.lastIndexOf("/") + 1))));
		return Array.from({ length: n }, (_, i) => i).filter((i) => !have.has(i));
	}
	/** Assemble, verify sha256, mark complete. On mismatch the chunks are dropped. */
	async finish(ref) {
		const n = chunkCount(ref.size);
		const parts = [];
		for (let i = 0; i < n; i++) {
			const c = await this.kv.get(this.chunkKey(ref.sha256, i));
			if (!c) throw new Error(`chunk ${i} missing`);
			parts.push(c);
		}
		const bytes = concatBytes(...parts).subarray(0, ref.size);
		if (bytes.byteLength !== ref.size || await sha256Hex(bytes) !== ref.sha256) {
			await this.drop(ref.sha256);
			throw new BlobHashMismatch(`blob ${ref.sha256} failed hash verification`);
		}
		await this.kv.set(this.metaKey(ref.sha256), {
			...ref,
			chunks: n,
			complete: true
		});
		return bytes;
	}
	async read(sha) {
		const m = await this.meta(sha);
		if (!m?.complete) return void 0;
		const parts = [];
		for (let i = 0; i < m.chunks; i++) parts.push(await this.kv.get(this.chunkKey(sha, i)));
		return concatBytes(...parts);
	}
	async drop(sha) {
		for (const k of await this.kv.keys(`blob/chunk/${sha}/`)) await this.kv.del(k);
		await this.kv.del(this.metaKey(sha));
	}
};
/**
* Fetch a blob from whichever peers hold it. Already-stored chunks are skipped
* (resume). Peers that fail are dropped; throws if no holder remains.
*/
async function fetchBlob(store, net, ref, opts = {}) {
	if (!validRef(ref)) throw new Error(`invalid BlobRef (max ${MAX_BLOB_BYTES} bytes)`);
	const local = await store.read(ref.sha256);
	if (local) return local;
	const total = chunkCount(ref.size);
	let todo = await store.missing(ref);
	let done = total - todo.length;
	opts.onProgress?.(done, total);
	if (todo.length) {
		const holders = (await Promise.all(net.peers().map(async (p) => await net.has(p, ref.sha256).catch(() => false) ? p : null))).filter((p) => !!p);
		if (!holders.length) throw new Error(`no connected peer has blob ${ref.sha256}`);
		const queue = [...todo];
		const failures = /* @__PURE__ */ new Map();
		let rr = 0;
		const worker = async () => {
			while (queue.length) {
				if (opts.signal?.aborted) throw new Error("aborted");
				const live = holders.filter((h) => (failures.get(h) ?? 0) < 3);
				if (!live.length) throw new Error(`all peers holding ${ref.sha256} failed`);
				const i = queue.shift();
				const peer = live[rr++ % live.length];
				try {
					await store.putChunk(ref, i, await net.chunk(peer, ref.sha256, i));
					opts.onProgress?.(++done, total);
				} catch {
					failures.set(peer, (failures.get(peer) ?? 0) + 1);
					queue.push(i);
				}
			}
		};
		await Promise.all(Array.from({ length: Math.min(opts.concurrency ?? 8, todo.length) }, worker));
		todo = await store.missing(ref);
		if (todo.length) throw new Error(`blob ${ref.sha256}: ${todo.length} chunks still missing`);
	}
	return store.finish(ref);
}
// ../sync/src/net.ts
/**
* The slice of a P2P room this package uses. `trysteroNet` is the real
* implementation (Trystero, Nostr strategy); `memoryHub` connects Nets
* in-process for unit tests.
*/
var asBytes = (d) => d instanceof Uint8Array ? d : d instanceof ArrayBuffer ? new Uint8Array(d) : ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength) : d;
var normalize = (d) => typeof d === "object" && d !== null && (d instanceof ArrayBuffer || ArrayBuffer.isView(d)) ? asBytes(d) : d;
var tgt = (t) => t === void 0 ? null : t;
async function trysteroNet(o) {
	const room = joinRoom$1({
		appId: o.appId,
		password: o.password,
		identity: "none",
		...o.relayUrls?.length ? { relayConfig: {
			urls: o.relayUrls,
			redundancy: o.relayUrls.length
		} } : {},
		maxReceiveBytes: o.maxReceiveBytes ?? 67108864,
		...o.iceServers || o.iceTransportPolicy ? { rtcConfig: {
			...o.iceServers ? { iceServers: o.iceServers } : {},
			...o.iceTransportPolicy ? { iceTransportPolicy: o.iceTransportPolicy } : {}
		} } : {},
		...o.turnServers?.length ? { turnConfig: o.turnServers } : {},
		...o.iceTransportPolicy === "relay" ? { trickleIce: false } : {}
	}, o.roomId);
	const self = await room.getSelf();
	const peers = /* @__PURE__ */ new Set();
	room.onPeerJoin(({ peerId }) => {
		peers.add(peerId);
	});
	room.onPeerLeave(({ peerId }) => {
		peers.delete(peerId);
	});
	return {
		selfId: self.peerId,
		peers: () => [...peers],
		onPeerJoin: (cb) => room.onPeerJoin(({ peerId }) => cb(peerId), { replay: true }),
		onPeerLeave: (cb) => room.onPeerLeave(({ peerId }) => cb(peerId)),
		message(name) {
			const a = room.makeAction(name);
			return {
				send: (data, opts) => a.send(data, {
					target: tgt(opts?.target),
					metadata: opts?.metadata
				}),
				onMessage: (cb) => a.onMessage((d, ctx) => cb(normalize(d), ctx.peerId, ctx.metadata))
			};
		},
		request(name) {
			const a = room.makeAction(name, { kind: "request" });
			return {
				request: async (data, opts) => normalize(await a.request(data, {
					target: opts.target,
					timeoutMs: opts.timeoutMs,
					metadata: opts.metadata
				})),
				onRequest: (cb) => a.onRequest(async (d, ctx) => await cb(normalize(d), ctx.peerId, ctx.metadata))
			};
		},
		addStream: (s, target, metadata) => room.addStream(s, {
			target: tgt(target),
			metadata
		}),
		removeStream: (s, target) => room.removeStream(s, { target: tgt(target) }),
		onPeerStream: (cb) => room.onPeerStream((s, ctx) => cb(s, ctx.peerId, ctx.metadata), { replay: true }),
		connectionOf: (peer) => room.getPeers()[peer]?.connection ?? null,
		leave: () => room.leave()
	};
}
// ../sync/src/turn.ts
/** Fetch short-lived TURN ICE servers from turn-worker (`GET <base>/turn?room=<roomId>`). */
async function fetchIceServers(base, roomId, opts = {}) {
	const f = opts.fetch ?? fetch;
	const ctl = new AbortController();
	const t = setTimeout(() => ctl.abort(), opts.timeoutMs ?? 3e3);
	try {
		const res = await f(`${base.replace(/\/+$/, "")}/turn?room=${encodeURIComponent(roomId)}`, { signal: ctl.signal });
		if (!res.ok) return [];
		const body = await res.json();
		return (Array.isArray(body.iceServers) ? body.iceServers : body.iceServers ? [body.iceServers] : []).filter((s) => !!s && typeof s === "object" && (typeof s.urls === "string" || Array.isArray(s.urls)));
	} catch {
		return [];
	} finally {
		clearTimeout(t);
	}
}
// node_modules/loro-crdt/browser/snippets/loro-wasm-15a238af30223da1/inline0.js
var charCodeAt = Function.call.bind(String.prototype.charCodeAt);
function shortTextCodeUnit(text) {
	if (typeof text !== "string") return -1;
	if (text.length === 0) return -2;
	if (text.length === 1) return charCodeAt(text, 0);
	return text.length <= 42 ? -3 : -1;
}
var shortTextEncoder;
function encodeShortText(text, target) {
	try {
		if (typeof TextEncoder !== "function") return -1;
		shortTextEncoder ??= new TextEncoder();
		if (typeof shortTextEncoder.encodeInto !== "function") return -1;
		return shortTextEncoder.encodeInto(text, target).written;
	} catch {
		return -1;
	}
}
var pendingFlag = { active: false };
function getPendingFlagBox() {
	return pendingFlag;
}
function setPendingFlag(active) {
	pendingFlag.active = active;
}
function schedulePendingCheck(onCheck) {
	pendingFlag.active = true;
	Promise.resolve(null).then(() => {
		if (!onCheck()) pendingFlag.active = false;
	});
}
function copyBytesToJs(bytes) {
	return bytes.slice();
}
function makeTreeNodeObj(id, parent, index, fractionalIndex, meta, children) {
	return {
		id,
		parent,
		index,
		fractionalIndex,
		meta,
		children
	};
}
// node_modules/loro-crdt/browser/snippets/loro-wasm-15a238af30223da1/inline1.js
var kinds = [
	"Map",
	"List",
	"MovableList",
	"Text",
	"Tree",
	"Counter"
];
function stateOptions(options, document) {
	if (typeof options !== "object" || options === null || Array.isArray(options)) throw new Error("Invalid toContainerTree options");
	for (const key of Object.keys(options)) if (key !== "text" && !(document && key === "roots")) throw new Error("Unknown toContainerTree option: " + key);
	if (document && options.roots !== void 0 && !Array.isArray(options.roots)) throw new Error("roots must be an array");
	return options;
}
function stateSlice(node, start, totalLength) {
	return {
		cid: node.cid,
		start,
		totalLength,
		items: node.value
	};
}
function stateContainer(kind, cid, value) {
	return {
		type: kinds[kind],
		cid,
		value
	};
}
function stateCid(peer, counter, kind) {
	return "cid:" + counter + "@" + peer + ":" + kinds[kind];
}
function stateRootCid(name, kind) {
	return "cid:root-" + name + ":" + kinds[kind];
}
function stateValue(value) {
	return {
		type: "Value",
		value
	};
}
function stateIndex(array, index, value) {
	Object.defineProperty(array, index, {
		value,
		enumerable: true,
		writable: true,
		configurable: true
	});
}
function stateSet(object, key, value) {
	Object.defineProperty(object, key, {
		value,
		enumerable: true,
		writable: true,
		configurable: true
	});
}
// node_modules/loro-crdt/browser/snippets/loro-wasm-15a238af30223da1/inline2.js
var ImportStatusMap = Map;
var setImportStatus = Function.call.bind(Map.prototype.set);
function singlePeerImportStatus(peer, start, end) {
	const success = new ImportStatusMap();
	setImportStatus(success, peer, {
		start,
		end
	});
	return {
		success,
		pending: null
	};
}
// node_modules/loro-crdt/browser/loro_wasm_bg.js
var wasm;
function __wbg_set_wasm(val) {
	wasm = val;
}
var heap = new Array(128).fill(void 0);
heap.push(void 0, null, true, false);
function getObject(idx) {
	return heap[idx];
}
var WASM_VECTOR_LEN = 0;
var cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
	if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
	return cachedUint8ArrayMemory0;
}
var cachedTextEncoder = new (typeof TextEncoder === "undefined" ? (0, module.require)("util").TextEncoder : TextEncoder)("utf-8");
var encodeString = typeof cachedTextEncoder.encodeInto === "function" ? function(arg, view) {
	return cachedTextEncoder.encodeInto(arg, view);
} : function(arg, view) {
	const buf = cachedTextEncoder.encode(arg);
	view.set(buf);
	return {
		read: arg.length,
		written: buf.length
	};
};
function passStringToWasm0(arg, malloc, realloc) {
	if (realloc === void 0) {
		const buf = cachedTextEncoder.encode(arg);
		const ptr = malloc(buf.length, 1) >>> 0;
		getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
		WASM_VECTOR_LEN = buf.length;
		return ptr;
	}
	let len = arg.length;
	let ptr = malloc(len, 1) >>> 0;
	const mem = getUint8ArrayMemory0();
	let offset = 0;
	for (; offset < len; offset++) {
		const code = arg.charCodeAt(offset);
		if (code > 127) break;
		mem[ptr + offset] = code;
	}
	if (offset !== len) {
		if (offset !== 0) arg = arg.slice(offset);
		ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
		const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
		const ret = encodeString(arg, view);
		offset += ret.written;
		ptr = realloc(ptr, len, offset, 1) >>> 0;
	}
	WASM_VECTOR_LEN = offset;
	return ptr;
}
var cachedDataViewMemory0 = null;
function getDataViewMemory0() {
	if (cachedDataViewMemory0 === null || cachedDataViewMemory0.buffer.detached === true || cachedDataViewMemory0.buffer.detached === void 0 && cachedDataViewMemory0.buffer !== wasm.memory.buffer) cachedDataViewMemory0 = new DataView(wasm.memory.buffer);
	return cachedDataViewMemory0;
}
var heap_next = heap.length;
function addHeapObject(obj) {
	if (heap_next === heap.length) heap.push(heap.length + 1);
	const idx = heap_next;
	heap_next = heap[idx];
	heap[idx] = obj;
	return idx;
}
function handleError(f, args) {
	try {
		return f.apply(this, args);
	} catch (e) {
		wasm.__wbindgen_exn_store(addHeapObject(e));
	}
}
function getArrayU8FromWasm0(ptr, len) {
	ptr = ptr >>> 0;
	return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}
var cachedTextDecoder = new (typeof TextDecoder === "undefined" ? (0, module.require)("util").TextDecoder : TextDecoder)("utf-8", {
	ignoreBOM: true,
	fatal: true
});
cachedTextDecoder.decode();
function getStringFromWasm0(ptr, len) {
	ptr = ptr >>> 0;
	return cachedTextDecoder.decode(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}
function dropObject(idx) {
	if (idx < 132) return;
	heap[idx] = heap_next;
	heap_next = idx;
}
function takeObject(idx) {
	const ret = getObject(idx);
	dropObject(idx);
	return ret;
}
function isLikeNone(x) {
	return x === void 0 || x === null;
}
var CLOSURE_DTORS = typeof FinalizationRegistry === "undefined" ? {
	register: () => {},
	unregister: () => {}
} : new FinalizationRegistry((state) => {
	wasm.__wbindgen_export_4.get(state.dtor)(state.a, state.b);
});
function makeMutClosure(arg0, arg1, dtor, f) {
	const state = {
		a: arg0,
		b: arg1,
		cnt: 1,
		dtor
	};
	const real = (...args) => {
		state.cnt++;
		const a = state.a;
		state.a = 0;
		try {
			return f(a, state.b, ...args);
		} finally {
			if (--state.cnt === 0) {
				wasm.__wbindgen_export_4.get(state.dtor)(a, state.b);
				CLOSURE_DTORS.unregister(state);
			} else state.a = a;
		}
	};
	real.original = state;
	CLOSURE_DTORS.register(real, state, state);
	return real;
}
function debugString(val) {
	const type = typeof val;
	if (type == "number" || type == "boolean" || val == null) return `${val}`;
	if (type == "string") return `"${val}"`;
	if (type == "symbol") {
		const description = val.description;
		if (description == null) return "Symbol";
		else return `Symbol(${description})`;
	}
	if (type == "function") {
		const name = val.name;
		if (typeof name == "string" && name.length > 0) return `Function(${name})`;
		else return "Function";
	}
	if (Array.isArray(val)) {
		const length = val.length;
		let debug = "[";
		if (length > 0) debug += debugString(val[0]);
		for (let i = 1; i < length; i++) debug += ", " + debugString(val[i]);
		debug += "]";
		return debug;
	}
	const builtInMatches = /\[object ([^\]]+)\]/.exec(toString.call(val));
	let className;
	if (builtInMatches && builtInMatches.length > 1) className = builtInMatches[1];
	else return toString.call(val);
	if (className == "Object") try {
		return "Object(" + JSON.stringify(val) + ")";
	} catch (_) {
		return "Object";
	}
	if (val instanceof Error) return `${val.name}: ${val.message}\n${val.stack}`;
	return className;
}
/**
* Get the version of Loro
* @returns {string}
*/
function LORO_VERSION() {
	let deferred1_0;
	let deferred1_1;
	try {
		const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
		wasm.LORO_VERSION(retptr);
		var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
		var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
		deferred1_0 = r0;
		deferred1_1 = r1;
		return getStringFromWasm0(r0, r1);
	} finally {
		wasm.__wbindgen_add_to_stack_pointer(16);
		wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
	}
}
function callPendingEvents() {
	wasm.callPendingEvents();
}
/**
* Redacts sensitive content in JSON updates within the specified version range.
*
* This function allows you to share document history while removing potentially sensitive content.
* It preserves the document structure and collaboration capabilities while replacing content with
* placeholders according to these redaction rules:
*
* - Preserves delete and move operations
* - Replaces text insertion content with the Unicode replacement character
* - Substitutes list and map insert values with null
* - Maintains structure of child containers
* - Replaces text mark values with null
* - Preserves map keys and text annotation keys
*
* @param {Object|string} jsonUpdates - The JSON updates to redact (object or JSON string)
* @param {Object} versionRange - Version range defining what content to redact,
*                  format: { peerId: [startCounter, endCounter], ... }
* @returns {Object} The redacted JSON updates
* @param {string | JsonSchema} json_updates
* @param {any} version_range
* @returns {JsonSchema}
*/
function redactJsonUpdates(json_updates, version_range) {
	try {
		const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
		wasm.redactJsonUpdates(retptr, addHeapObject(json_updates), addHeapObject(version_range));
		var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
		var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
		if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
		return takeObject(r0);
	} finally {
		wasm.__wbindgen_add_to_stack_pointer(16);
	}
}
/**
* Configure the WASM-instance-wide global memory budget across all live `LoroDoc`s.
* @param {GlobalMemoryBudget} budget
*/
function setGlobalMemoryBudget(budget) {
	try {
		const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
		wasm.setGlobalMemoryBudget(retptr, addHeapObject(budget));
		var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
		if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
	} finally {
		wasm.__wbindgen_add_to_stack_pointer(16);
	}
}
/**
* Get a snapshot of the active global memory budget configuration.
* @returns {GlobalMemoryBudget}
*/
function getGlobalMemoryBudget() {
	try {
		const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
		wasm.getGlobalMemoryBudget(retptr);
		var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
		var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
		if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
		return takeObject(r0);
	} finally {
		wasm.__wbindgen_add_to_stack_pointer(16);
	}
}
/**
* Get global memory statistics across all live `LoroDoc`s, live WASM heap allocations,
* and committed WebAssembly linear memory (`wasmLinearMemoryBytes`).
* @returns {GlobalMemoryStats}
*/
function globalMemoryStats() {
	try {
		const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
		wasm.globalMemoryStats(retptr);
		var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
		var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
		if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
		return takeObject(r0);
	} finally {
		wasm.__wbindgen_add_to_stack_pointer(16);
	}
}
/**
* Trigger cross-document cache eviction and cold-state demotion across idle `LoroDoc`s,
* optionally down to `targetBytes`, returning the estimated reclaimed bytes.
* @param {number | null} [target_bytes]
* @returns {number}
*/
function reclaimGlobalMemory(target_bytes) {
	try {
		const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
		wasm.reclaimGlobalMemory(retptr, !isLikeNone(target_bytes), isLikeNone(target_bytes) ? 0 : target_bytes);
		var r0 = getDataViewMemory0().getFloat64(retptr + 0, true);
		var r2 = getDataViewMemory0().getInt32(retptr + 8, true);
		if (getDataViewMemory0().getInt32(retptr + 12, true)) throw takeObject(r2);
		return r0;
	} finally {
		wasm.__wbindgen_add_to_stack_pointer(16);
	}
}
/**
* Aggressively reclaim global memory across all idle documents and throw
* `MemoryLimitExceededError` (`kind: "GlobalBudget"`) if usage still exceeds the configured
* global hard ceiling.
* @returns {GlobalMemoryStats}
*/
function tryReclaimGlobalToBudget() {
	try {
		const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
		wasm.tryReclaimGlobalToBudget(retptr);
		var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
		var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
		if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
		return takeObject(r0);
	} finally {
		wasm.__wbindgen_add_to_stack_pointer(16);
	}
}
function passArray8ToWasm0(arg, malloc) {
	const ptr = malloc(arg.length * 1, 1) >>> 0;
	getUint8ArrayMemory0().set(arg, ptr / 1);
	WASM_VECTOR_LEN = arg.length;
	return ptr;
}
/**
* Decode the metadata of the import blob.
*
* This method is useful to get the following metadata of the import blob:
*
* - startVersionVector
* - endVersionVector
* - startTimestamp
* - endTimestamp
* - mode
* - changeNum
* @param {Uint8Array} blob
* @param {boolean} check_checksum
* @returns {ImportBlobMetadata}
*/
function decodeImportBlobMeta(blob, check_checksum) {
	try {
		const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
		const ptr0 = passArray8ToWasm0(blob, wasm.__wbindgen_malloc);
		const len0 = WASM_VECTOR_LEN;
		wasm.decodeImportBlobMeta(retptr, ptr0, len0, check_checksum);
		var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
		var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
		if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
		return takeObject(r0);
	} finally {
		wasm.__wbindgen_add_to_stack_pointer(16);
	}
}
/**
* Returns whether `value` is a syntactically valid container ID.
* @param {string} value
* @returns {boolean}
*/
function isValidContainerId(value) {
	const ptr0 = passStringToWasm0(value, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
	const len0 = WASM_VECTOR_LEN;
	return wasm.isValidContainerId(ptr0, len0) !== 0;
}
function run() {
	wasm.run();
}
function passArrayJsValueToWasm0(array, malloc) {
	const ptr = malloc(array.length * 4, 4) >>> 0;
	const mem = getDataViewMemory0();
	for (let i = 0; i < array.length; i++) mem.setUint32(ptr + 4 * i, addHeapObject(array[i]), true);
	WASM_VECTOR_LEN = array.length;
	return ptr;
}
/**
* @param {({ peer: PeerID, counter: number })[]} frontiers
* @returns {Uint8Array}
*/
function encodeFrontiers(frontiers) {
	try {
		const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
		const ptr0 = passArrayJsValueToWasm0(frontiers, wasm.__wbindgen_malloc);
		const len0 = WASM_VECTOR_LEN;
		wasm.encodeFrontiers(retptr, ptr0, len0);
		var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
		var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
		var r2 = getDataViewMemory0().getInt32(retptr + 8, true);
		if (getDataViewMemory0().getInt32(retptr + 12, true)) throw takeObject(r2);
		var v2 = getArrayU8FromWasm0(r0, r1).slice();
		wasm.__wbindgen_free(r0, r1 * 1, 1);
		return v2;
	} finally {
		wasm.__wbindgen_add_to_stack_pointer(16);
	}
}
/**
* @param {Uint8Array} bytes
* @returns {{ peer: PeerID, counter: number }[]}
*/
function decodeFrontiers(bytes) {
	try {
		const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
		const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_malloc);
		const len0 = WASM_VECTOR_LEN;
		wasm.decodeFrontiers(retptr, ptr0, len0);
		var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
		var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
		if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
		return takeObject(r0);
	} finally {
		wasm.__wbindgen_add_to_stack_pointer(16);
	}
}
/**
* Enable debug info of Loro
*/
function setDebug() {
	wasm.setDebug();
}
var stack_pointer = 128;
function addBorrowedObject(obj) {
	if (stack_pointer == 1) throw new Error("out of js stack");
	heap[--stack_pointer] = obj;
	return stack_pointer;
}
function _assertClass(instance, klass) {
	if (!(instance instanceof klass)) throw new Error(`expected instance of ${klass.name}`);
}
function getArrayJsValueFromWasm0(ptr, len) {
	ptr = ptr >>> 0;
	const mem = getDataViewMemory0();
	const result = [];
	for (let i = ptr; i < ptr + 4 * len; i += 4) result.push(takeObject(mem.getUint32(i, true)));
	return result;
}
function __wbg_adapter_58(arg0, arg1) {
	return wasm._dyn_core_6a51abefd5362b2___ops__function__FnMut_____Output______as_wasm_bindgen_3dabb159fb34e245___closure__WasmClosure___describe__invoke___bool_(arg0, arg1) !== 0;
}
function __wbg_adapter_61(arg0, arg1, arg2) {
	wasm._dyn_core_6a51abefd5362b2___ops__function__FnMut_______Output______as_wasm_bindgen_3dabb159fb34e245___closure__WasmClosure___describe__invoke___wasm_bindgen_3dabb159fb34e245___JsValue_____(arg0, arg1, addHeapObject(arg2));
}
function __wbg_adapter_64(arg0, arg1) {
	wasm._dyn_core_6a51abefd5362b2___ops__function__FnMut_____Output______as_wasm_bindgen_3dabb159fb34e245___closure__WasmClosure___describe__invoke______(arg0, arg1);
}
var AwarenessWasmFinalization = typeof FinalizationRegistry === "undefined" ? {
	register: () => {},
	unregister: () => {}
} : new FinalizationRegistry((ptr) => wasm.__wbg_awarenesswasm_free(ptr >>> 0, 1));
/**
* `Awareness` is a structure that tracks the ephemeral state of peers.
*
* It can be used to synchronize cursor positions, selections, and the names of the peers.
*
* The state of a specific peer is expected to be removed after a specified timeout. Use
* `remove_outdated` to eliminate outdated states.
*/
var AwarenessWasm = class {
	__destroy_into_raw() {
		const ptr = this.__wbg_ptr;
		this.__wbg_ptr = 0;
		AwarenessWasmFinalization.unregister(this);
		return ptr;
	}
	free() {
		const ptr = this.__destroy_into_raw();
		wasm.__wbg_awarenesswasm_free(ptr, 0);
	}
	/**
	* Get the state of all peers.
	* @returns {{[peer in PeerID]: unknown}}
	*/
	getAllStates() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.awarenesswasm_getAllStates(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the timestamp of the state of a given peer.
	* @param {number | bigint | `${number}`} peer
	* @returns {number | undefined}
	*/
	getTimestamp(peer) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-32);
			wasm.awarenesswasm_getTimestamp(retptr, this.__wbg_ptr, addHeapObject(peer));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r2 = getDataViewMemory0().getFloat64(retptr + 8, true);
			var r4 = getDataViewMemory0().getInt32(retptr + 16, true);
			if (getDataViewMemory0().getInt32(retptr + 20, true)) throw takeObject(r4);
			return r0 === 0 ? void 0 : r2;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(32);
		}
	}
	/**
	* Sets the state of the local peer.
	* @param {any} value
	*/
	setLocalState(value) {
		wasm.awarenesswasm_setLocalState(this.__wbg_ptr, addHeapObject(value));
	}
	/**
	* Remove the states of outdated peers.
	* @returns {PeerID[]}
	*/
	removeOutdated() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.awarenesswasm_removeOutdated(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			var v1 = getArrayJsValueFromWasm0(r0, r1).slice();
			wasm.__wbindgen_free(r0, r1 * 4, 4);
			return v1;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Creates a new `Awareness` instance.
	*
	* The `timeout` parameter specifies the duration in milliseconds.
	* A state of a peer is considered outdated, if the last update of the state of the peer
	* is older than the `timeout`.
	* @param {number | bigint | `${number}`} peer
	* @param {number} timeout
	*/
	constructor(peer, timeout) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.awarenesswasm_new(retptr, addHeapObject(peer), timeout);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			this.__wbg_ptr = r0 >>> 0;
			AwarenessWasmFinalization.register(this, this.__wbg_ptr, this);
			return this;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the PeerID of the local peer.
	* @returns {PeerID}
	*/
	peer() {
		return takeObject(wasm.awarenesswasm_peer(this.__wbg_ptr));
	}
	/**
	* Applies the encoded state of peers.
	*
	* Each peer's deletion countdown will be reset upon update, requiring them to pass through the `timeout`
	* interval again before being eligible for deletion.
	* @param {Uint8Array} encoded_peers_info
	* @returns {{ updated: PeerID[], added: PeerID[] }}
	*/
	apply(encoded_peers_info) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passArray8ToWasm0(encoded_peers_info, wasm.__wbindgen_malloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.awarenesswasm_apply(retptr, this.__wbg_ptr, ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get all the peers
	* @returns {PeerID[]}
	*/
	peers() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.awarenesswasm_peers(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			var v1 = getArrayJsValueFromWasm0(r0, r1).slice();
			wasm.__wbindgen_free(r0, r1 * 4, 4);
			return v1;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Encodes the state of the given peers.
	* @param {Array<any>} peers
	* @returns {Uint8Array}
	*/
	encode(peers) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.awarenesswasm_encode(retptr, this.__wbg_ptr, addHeapObject(peers));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			var r2 = getDataViewMemory0().getInt32(retptr + 8, true);
			if (getDataViewMemory0().getInt32(retptr + 12, true)) throw takeObject(r2);
			var v1 = getArrayU8FromWasm0(r0, r1).slice();
			wasm.__wbindgen_free(r0, r1 * 1, 1);
			return v1;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the number of peers.
	* @returns {number}
	*/
	length() {
		return wasm.awarenesswasm_length(this.__wbg_ptr);
	}
	/**
	* If the state is empty.
	* @returns {boolean}
	*/
	isEmpty() {
		return wasm.awarenesswasm_isEmpty(this.__wbg_ptr) !== 0;
	}
	/**
	* Get the state of a given peer.
	* @param {number | bigint | `${number}`} peer
	* @returns {any}
	*/
	getState(peer) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.awarenesswasm_getState(retptr, this.__wbg_ptr, addHeapObject(peer));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Encodes the state of all peers.
	* @returns {Uint8Array}
	*/
	encodeAll() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.awarenesswasm_encodeAll(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			var v1 = getArrayU8FromWasm0(r0, r1).slice();
			wasm.__wbindgen_free(r0, r1 * 1, 1);
			return v1;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
};
var ChangeModifierFinalization = typeof FinalizationRegistry === "undefined" ? {
	register: () => {},
	unregister: () => {}
} : new FinalizationRegistry((ptr) => wasm.__wbg_changemodifier_free(ptr >>> 0, 1));
var ChangeModifier = class ChangeModifier {
	static __wrap(ptr) {
		ptr = ptr >>> 0;
		const obj = Object.create(ChangeModifier.prototype);
		obj.__wbg_ptr = ptr;
		ChangeModifierFinalization.register(obj, obj.__wbg_ptr, obj);
		return obj;
	}
	__destroy_into_raw() {
		const ptr = this.__wbg_ptr;
		this.__wbg_ptr = 0;
		ChangeModifierFinalization.unregister(this);
		return ptr;
	}
	free() {
		const ptr = this.__destroy_into_raw();
		wasm.__wbg_changemodifier_free(ptr, 0);
	}
	/**
	* @param {string} message
	* @returns {ChangeModifier}
	*/
	setMessage(message) {
		const ptr0 = passStringToWasm0(message, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
		const len0 = WASM_VECTOR_LEN;
		const ret = wasm.changemodifier_setMessage(this.__wbg_ptr, ptr0, len0);
		return ChangeModifier.__wrap(ret);
	}
	/**
	* @param {number} timestamp
	* @returns {ChangeModifier}
	*/
	setTimestamp(timestamp) {
		const ret = wasm.changemodifier_setTimestamp(this.__wbg_ptr, timestamp);
		return ChangeModifier.__wrap(ret);
	}
};
var CursorFinalization = typeof FinalizationRegistry === "undefined" ? {
	register: () => {},
	unregister: () => {}
} : new FinalizationRegistry((ptr) => wasm.__wbg_cursor_free(ptr >>> 0, 1));
/**
* Cursor is a stable position representation in the doc.
* When expressing the position of a cursor, using "index" can be unstable
* because the cursor's position may change due to other deletions and insertions,
* requiring updates with each edit. To stably represent a position or range within
* a list structure, we can utilize the ID of each item/character on List CRDT or
* Text CRDT for expression.
*
* Loro optimizes State metadata by not storing the IDs of deleted elements. This
* approach complicates tracking cursors since they rely on these IDs. The solution
* recalculates position by replaying relevant history to update cursors
* accurately. To minimize the performance impact of history replay, the system
* updates cursor info to reference only the IDs of currently present elements,
* thereby reducing the need for replay.
*
* @example
* ```ts
*
* const doc = new LoroDoc();
* const text = doc.getText("text");
* text.insert(0, "123");
* const pos0 = text.getCursor(0, 0);
* {
*   const ans = doc.getCursorPos(pos0!);
*   expect(ans.offset).toBe(0);
* }
* text.insert(0, "1");
* {
*   const ans = doc.getCursorPos(pos0!);
*   expect(ans.offset).toBe(1);
* }
* ```
*/
var Cursor = class Cursor {
	static __wrap(ptr) {
		ptr = ptr >>> 0;
		const obj = Object.create(Cursor.prototype);
		obj.__wbg_ptr = ptr;
		CursorFinalization.register(obj, obj.__wbg_ptr, obj);
		return obj;
	}
	__destroy_into_raw() {
		const ptr = this.__wbg_ptr;
		this.__wbg_ptr = 0;
		CursorFinalization.unregister(this);
		return ptr;
	}
	free() {
		const ptr = this.__destroy_into_raw();
		wasm.__wbg_cursor_free(ptr, 0);
	}
	/**
	* Get the id of the given container.
	* @returns {ContainerID}
	*/
	containerId() {
		return takeObject(wasm.cursor_containerId(this.__wbg_ptr));
	}
	/**
	* Get the ID that represents the position.
	*
	* It can be undefined if it's not bind into a specific ID.
	* @returns {{ peer: PeerID, counter: number } | undefined}
	*/
	pos() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.cursor_pos(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* "Cursor"
	* @returns {any}
	*/
	kind() {
		return takeObject(wasm.cursor_kind(this.__wbg_ptr));
	}
	/**
	* Get which side of the character/list item the cursor is on.
	* @returns {Side}
	*/
	side() {
		return takeObject(wasm.cursor_side(this.__wbg_ptr));
	}
	/**
	* Decode the cursor from a Uint8Array.
	* @param {Uint8Array} data
	* @returns {Cursor}
	*/
	static decode(data) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passArray8ToWasm0(data, wasm.__wbindgen_malloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.cursor_decode(retptr, ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return Cursor.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Encode the cursor into a Uint8Array.
	* @returns {Uint8Array}
	*/
	encode() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.cursor_encode(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			var v1 = getArrayU8FromWasm0(r0, r1).slice();
			wasm.__wbindgen_free(r0, r1 * 1, 1);
			return v1;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
};
var EphemeralStoreWasmFinalization = typeof FinalizationRegistry === "undefined" ? {
	register: () => {},
	unregister: () => {}
} : new FinalizationRegistry((ptr) => wasm.__wbg_ephemeralstorewasm_free(ptr >>> 0, 1));
var EphemeralStoreWasm = class {
	__destroy_into_raw() {
		const ptr = this.__wbg_ptr;
		this.__wbg_ptr = 0;
		EphemeralStoreWasmFinalization.unregister(this);
		return ptr;
	}
	free() {
		const ptr = this.__destroy_into_raw();
		wasm.__wbg_ephemeralstorewasm_free(ptr, 0);
	}
	/**
	* @returns {any}
	*/
	getAllStates() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.ephemeralstorewasm_getAllStates(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	removeOutdated() {
		wasm.ephemeralstorewasm_removeOutdated(this.__wbg_ptr);
	}
	/**
	* @param {Function} f
	* @returns {any}
	*/
	subscribeLocalUpdates(f) {
		return takeObject(wasm.ephemeralstorewasm_subscribeLocalUpdates(this.__wbg_ptr, addHeapObject(f)));
	}
	/**
	* @param {string} key
	* @returns {any}
	*/
	get(key) {
		const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
		const len0 = WASM_VECTOR_LEN;
		return takeObject(wasm.ephemeralstorewasm_get(this.__wbg_ptr, ptr0, len0));
	}
	/**
	* Creates a new `EphemeralStore` instance.
	*
	* The `timeout` parameter specifies the duration in milliseconds.
	* A state of a peer is considered outdated, if the last update of the state of the peer
	* is older than the `timeout`.
	* @param {number} timeout
	*/
	constructor(timeout) {
		const ret = wasm.ephemeralstorewasm_new(timeout);
		this.__wbg_ptr = ret >>> 0;
		EphemeralStoreWasmFinalization.register(this, this.__wbg_ptr, this);
		return this;
	}
	/**
	* @param {string} key
	* @param {any} value
	*/
	set(key, value) {
		const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
		const len0 = WASM_VECTOR_LEN;
		wasm.ephemeralstorewasm_set(this.__wbg_ptr, ptr0, len0, addHeapObject(value));
	}
	/**
	* @returns {string[]}
	*/
	keys() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.ephemeralstorewasm_keys(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			var v1 = getArrayJsValueFromWasm0(r0, r1).slice();
			wasm.__wbindgen_free(r0, r1 * 4, 4);
			return v1;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* @param {Uint8Array} data
	*/
	apply(data) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passArray8ToWasm0(data, wasm.__wbindgen_malloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.ephemeralstorewasm_apply(retptr, this.__wbg_ptr, ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* @param {string} key
	*/
	delete(key) {
		const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
		const len0 = WASM_VECTOR_LEN;
		wasm.ephemeralstorewasm_delete(this.__wbg_ptr, ptr0, len0);
	}
	/**
	* @param {string} key
	* @returns {Uint8Array}
	*/
	encode(key) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.ephemeralstorewasm_encode(retptr, this.__wbg_ptr, ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			var v2 = getArrayU8FromWasm0(r0, r1).slice();
			wasm.__wbindgen_free(r0, r1 * 1, 1);
			return v2;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* If the state is empty.
	* @returns {boolean}
	*/
	isEmpty() {
		return wasm.ephemeralstorewasm_isEmpty(this.__wbg_ptr) !== 0;
	}
	/**
	* @returns {Uint8Array}
	*/
	encodeAll() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.ephemeralstorewasm_encodeAll(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			var v1 = getArrayU8FromWasm0(r0, r1).slice();
			wasm.__wbindgen_free(r0, r1 * 1, 1);
			return v1;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* @param {Function} f
	* @returns {any}
	*/
	subscribe(f) {
		return takeObject(wasm.ephemeralstorewasm_subscribe(this.__wbg_ptr, addHeapObject(f)));
	}
};
var LoroCounterFinalization = typeof FinalizationRegistry === "undefined" ? {
	register: () => {},
	unregister: () => {}
} : new FinalizationRegistry((ptr) => wasm.__wbg_lorocounter_free(ptr >>> 0, 1));
/**
* The handler of a counter container.
*/
var LoroCounter = class LoroCounter {
	static __wrap(ptr) {
		ptr = ptr >>> 0;
		const obj = Object.create(LoroCounter.prototype);
		obj.__wbg_ptr = ptr;
		LoroCounterFinalization.register(obj, obj.__wbg_ptr, obj);
		return obj;
	}
	__destroy_into_raw() {
		const ptr = this.__wbg_ptr;
		this.__wbg_ptr = 0;
		LoroCounterFinalization.unregister(this);
		return ptr;
	}
	free() {
		const ptr = this.__destroy_into_raw();
		wasm.__wbg_lorocounter_free(ptr, 0);
	}
	/**
	* Convert this attached container and all descendants to an independent tree.
	* Text format applies recursively. Does not commit; throws for detached
	* containers, unsupported types, invalid options, or nesting above 256.
	* @param {ContainerTreeOptions | null} [opts]
	* @returns {ContainerNode}
	*/
	toContainerTree(opts) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorocounter_toContainerTree(retptr, this.__wbg_ptr, isLikeNone(opts) ? 0 : addHeapObject(opts));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Whether the container is attached to a docuemnt.
	*
	* If it's detached, the operations on the container will not be persisted.
	* @returns {boolean}
	*/
	isAttached() {
		return wasm.lorocounter_isAttached(this.__wbg_ptr) !== 0;
	}
	/**
	* Get the attached container associated with this.
	*
	* Returns an attached `Container` that equals to this or created by this, otherwise `undefined`.
	* @returns {LoroTree | undefined}
	*/
	getAttached() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorocounter_getAttached(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the value of the counter.
	* @returns {number}
	*/
	getShallowValue() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorocounter_getShallowValue(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getFloat64(retptr + 0, true);
			var r2 = getDataViewMemory0().getInt32(retptr + 8, true);
			if (getDataViewMemory0().getInt32(retptr + 12, true)) throw takeObject(r2);
			return r0;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* The container id of this handler.
	* @returns {ContainerID}
	*/
	get id() {
		return takeObject(wasm.lorocounter_id(this.__wbg_ptr));
	}
	/**
	* Create a new LoroCounter.
	*/
	constructor() {
		const ret = wasm.lorocounter_new();
		this.__wbg_ptr = ret >>> 0;
		LoroCounterFinalization.register(this, this.__wbg_ptr, this);
		return this;
	}
	/**
	* "Counter"
	* @returns {'Counter'}
	*/
	kind() {
		return takeObject(wasm.lorocounter_kind(this.__wbg_ptr));
	}
	/**
	* Get the parent container of the counter container.
	*
	* - The parent container of the root counter is `undefined`.
	* - The object returned is a new js object each time because it need to cross
	*   the WASM boundary.
	* @returns {Container | undefined}
	*/
	parent() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorocounter_parent(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* @returns {number}
	*/
	toJSON() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorocounter_getShallowValue(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getFloat64(retptr + 0, true);
			var r2 = getDataViewMemory0().getInt32(retptr + 8, true);
			if (getDataViewMemory0().getInt32(retptr + 12, true)) throw takeObject(r2);
			return r0;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Decrement the counter by the given value.
	* @param {number} value
	*/
	decrement(value) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorocounter_decrement(retptr, this.__wbg_ptr, value);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the value of the counter.
	* @returns {number}
	*/
	get value() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorocounter_getShallowValue(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getFloat64(retptr + 0, true);
			var r2 = getDataViewMemory0().getInt32(retptr + 8, true);
			if (getDataViewMemory0().getInt32(retptr + 12, true)) throw takeObject(r2);
			return r0;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Increment the counter by the given value.
	* @param {number} value
	*/
	increment(value) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorocounter_increment(retptr, this.__wbg_ptr, value);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Subscribe to the changes of the counter.
	* @param {Function} f
	* @returns {any}
	*/
	subscribe(f) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorocounter_subscribe(retptr, this.__wbg_ptr, addHeapObject(f));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
};
var LoroDocFinalization = typeof FinalizationRegistry === "undefined" ? {
	register: () => {},
	unregister: () => {}
} : new FinalizationRegistry((ptr) => wasm.__wbg_lorodoc_free(ptr >>> 0, 1));
var LoroDoc = class LoroDoc {
	static __wrap(ptr) {
		ptr = ptr >>> 0;
		const obj = Object.create(LoroDoc.prototype);
		obj.__wbg_ptr = ptr;
		LoroDocFinalization.register(obj, obj.__wbg_ptr, obj);
		return obj;
	}
	__destroy_into_raw() {
		const ptr = this.__wbg_ptr;
		this.__wbg_ptr = 0;
		LoroDocFinalization.unregister(this);
		return ptr;
	}
	free() {
		const ptr = this.__destroy_into_raw();
		wasm.__wbg_lorodoc_free(ptr, 0);
	}
	/**
	* Apply a batch of diff to the document
	*
	* A diff batch represents a set of changes between two versions of the document.
	* You can calculate a diff batch using `doc.diff()`.
	*
	* Changes are associated with container IDs. During diff application, if new containers were created in the source
	* document, they will be assigned fresh IDs in the target document. Loro automatically handles remapping these
	* container IDs from their original IDs to the new IDs as the diff is applied.
	*
	* @example
	* ```ts
	* const doc1 = new LoroDoc();
	* const doc2 = new LoroDoc();
	*
	* // Make some changes to doc1
	* const text = doc1.getText("text");
	* text.insert(0, "Hello");
	*
	* // Calculate diff between empty and current state
	* const diff = doc1.diff([], doc1.frontiers());
	*
	* // Apply changes to doc2
	* doc2.applyDiff(diff);
	* console.log(doc2.getText("text").toString()); // "Hello"
	* ```
	*
	* Pass `{ fullState: true }` when applying the result of `doc.diff()` to a document that may
	* keep hidden state for a mergeable child the diff makes visible again (e.g. applying
	* `doc.diff(afterDelete, beforeDelete)` to `doc` itself or to a copy of it). The child's
	* entry is then read as its full content and aligned with that hidden state. Without it
	* (the default), entries are applied as increments, which is right for events forwarded to
	* a document that shares the source's hidden state. Never pass it for events from local
	* commits; see `ApplyDiffOptions.fullState`.
	*
	* ```ts
	* const text = doc.getMap("m").ensureMergeableText("t");
	* text.insert(0, "hello");
	* const before = doc.frontiers();
	* doc.getMap("m").delete("t");
	* doc.applyDiff(doc.diff(doc.frontiers(), before), { fullState: true });
	* console.log(doc.getMap("m").get("t").toString()); // "hello"
	* ```
	* @param {[ContainerID, Diff|JsonDiff][]} diff
	* @param {ApplyDiffOptions | null} [options]
	*/
	applyDiff(diff, options) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_applyDiff(retptr, this.__wbg_ptr, addHeapObject(diff), isLikeNone(options) ? 0 : addHeapObject(options));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Check if the doc contains the full history.
	* @returns {boolean}
	*/
	isShallow() {
		return wasm.lorodoc_isShallow(this.__wbg_ptr) !== 0;
	}
	/**
	* Commit the pending auto-commit transaction, enforcing `MemoryBudget.maxDocBytes`.
	*
	* If committing would exceed `maxDocBytes` after cache and cold-state reclamation,
	* uncommitted operations since the budget was armed are rolled back atomically without
	* firing subscribers and a `MemoryLimitExceededError` is thrown.
	* @param {{ origin?: string, timestamp?: number, message?: string } | null} [options]
	*/
	tryCommit(options) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_tryCommit(retptr, this.__wbg_ptr, isLikeNone(options) ? 0 : addHeapObject(options));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the number of changes in the oplog.
	* @returns {number}
	*/
	changeCount() {
		return wasm.lorodoc_changeCount(this.__wbg_ptr) >>> 0;
	}
	/**
	* Get the value or container at the given path
	*
	* The path can be specified in different ways depending on the container type:
	*
	* For Tree:
	* 1. Using node IDs: `tree/{node_id}/property`
	* 2. Using indices: `tree/0/1/property`
	*
	* For List and MovableList:
	* - Using indices: `list/0` or `list/1/property`
	*
	* For Map:
	* - Using keys: `map/key` or `map/nested/property`
	*
	* For tree structures, index-based paths follow depth-first traversal order.
	* The indices start from 0 and represent the position of a node among its siblings.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const map = doc.getMap("map");
	* map.set("key", 1);
	* console.log(doc.getByPath("map/key")); // 1
	* console.log(doc.getByPath("map"));     // LoroMap
	* ```
	* @param {string} path
	* @returns {Value | Container | undefined}
	*/
	getByPath(path) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passStringToWasm0(path, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.lorodoc_getByPath(retptr, this.__wbg_ptr, ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get a LoroCounter by container id
	*
	* If the container does not exist, an error will be thrown.
	* @param {ContainerID | string} cid
	* @returns {LoroCounter}
	*/
	getCounter(cid) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_getCounter(retptr, this.__wbg_ptr, addBorrowedObject(cid));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return LoroCounter.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
			heap[stack_pointer++] = void 0;
		}
	}
	/**
	* `detached` indicates that the `DocState` is not synchronized with the latest version of `OpLog`.
	*
	* > The document becomes detached during a `checkout` operation.
	* > Being `detached` implies that the `DocState` is not synchronized with the latest version of the `OpLog`.
	* > In a detached state, the document is not editable by default, and any `import` operations will be
	* > recorded in the `OpLog` without being applied to the `DocState`.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* const frontiers = doc.frontiers();
	* text.insert(0, "Hello World!");
	* console.log(doc.isDetached());  // false
	* doc.checkout(frontiers);
	* console.log(doc.isDetached());  // true
	* doc.attach();
	* console.log(doc.isDetached());  // false
	* ```
	* @returns {boolean}
	*/
	isDetached() {
		return wasm.lorodoc_isDetached(this.__wbg_ptr) !== 0;
	}
	/**
	* Get peer id in decimal string.
	* @returns {PeerID}
	*/
	get peerIdStr() {
		return takeObject(wasm.lorodoc_peerIdStr(this.__wbg_ptr));
	}
	/**
	* Set the peer ID of the current writer.
	*
	* It must be a number, a BigInt, or a decimal string that can be parsed to a unsigned 64-bit integer.
	*
	* Note: use it with caution. You need to make sure there is not chance that two peers
	* have the same peer ID. Otherwise, we cannot ensure the consistency of the document.
	* @param {number | bigint | `${number}`} peer_id
	*/
	setPeerId(peer_id) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_setPeerId(retptr, this.__wbg_ptr, addHeapObject(peer_id));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the absolute position of the given Cursor
	*
	* @example
	* ```ts
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* text.insert(0, "123");
	* const pos0 = text.getCursor(0, 0);
	* {
	*    const ans = doc.getCursorPos(pos0!);
	*    expect(ans.offset).toBe(0);
	* }
	* text.insert(0, "1");
	* {
	*    const ans = doc.getCursorPos(pos0!);
	*    expect(ans.offset).toBe(1);
	* }
	* ```
	* @param {Cursor} cursor
	* @returns {{ update?: Cursor, offset: number, side: Side } | undefined}
	*/
	getCursorPos(cursor) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			_assertClass(cursor, Cursor);
			wasm.lorodoc_getCursorPos(retptr, this.__wbg_ptr, cursor.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Check if the doc contains the target container.
	*
	* A root container always exists, while a normal container exists
	* if it has ever been created on the doc.
	*
	* @example
	* ```ts
	* import { LoroDoc, LoroMap, LoroText, LoroList } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* doc.setPeerId("1");
	* const text = doc.getMap("map").setContainer("text", new LoroText());
	* const list = doc.getMap("map").setContainer("list", new LoroList());
	* expect(doc.isContainerExists("cid:root-map:Map")).toBe(true);
	* expect(doc.isContainerExists("cid:0@1:Text")).toBe(true);
	* expect(doc.isContainerExists("cid:1@1:List")).toBe(true);
	*
	* const doc2 = new LoroDoc();
	* // Containers exist, as long as the history or the doc state include it
	* doc.detach();
	* doc2.import(doc.export({ mode: "update" }));
	* expect(doc2.isContainerExists("cid:root-map:Map")).toBe(true);
	* expect(doc2.isContainerExists("cid:0@1:Text")).toBe(true);
	* expect(doc2.isContainerExists("cid:1@1:List")).toBe(true);
	* ```
	* @param {ContainerID} container_id
	* @returns {boolean}
	*/
	hasContainer(container_id) {
		return wasm.lorodoc_hasContainer(this.__wbg_ptr, addHeapObject(container_id)) !== 0;
	}
	/**
	* Import a batch of updates or snapshots.
	*
	* It's more efficient than importing updates one by one.
	*
	* A batch is not all-or-nothing. When an update fails on its own, for example
	* with `UsedOpID` or bytes that do not decode, this throws, but the other updates
	* are still imported and stay in the document. So an error does not mean that
	* nothing was applied, and it does not say which update failed. Use
	* `importBatchDetailed` to get the result of each update. An error leaves the
	* document unchanged only when the batch failed as a whole: an update whose
	* metadata does not decode (`decodeImportBlobMeta` throws for it) fails the batch
	* before anything is imported, and a failure of the final checkout, which applies
	* the batch to the state, rolls the whole batch back.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* text.insert(0, "Hello");
	* const updates = doc.export({ mode: "update" });
	* const snapshot = doc.export({ mode: "snapshot" });
	* const doc2 = new LoroDoc();
	* doc2.importBatch([snapshot, updates]);
	* ```
	* @param {Uint8Array[]} data
	* @returns {ImportStatus}
	*/
	importBatch(data) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_importBatch(retptr, this.__wbg_ptr, addHeapObject(data));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get estimated RAM and spilled byte usage across this document's subsystems.
	* @returns {DocMemoryStats}
	*/
	memoryStats() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_memoryStats(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Compare the ordering of two Frontiers.
	*
	* It's assumed that both Frontiers are included by the doc. Otherwise, an error will be thrown.
	*
	* Return value:
	*
	* - -1: a < b
	* - 0: a == b
	* - 1: a > b
	* - undefined: a ∥ b: a and b are concurrent
	* @param {({ peer: PeerID, counter: number })[]} a
	* @param {({ peer: PeerID, counter: number })[]} b
	* @returns {-1 | 1 | 0 | undefined}
	*/
	cmpFrontiers(a, b) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passArrayJsValueToWasm0(a, wasm.__wbindgen_malloc);
			const len0 = WASM_VECTOR_LEN;
			const ptr1 = passArrayJsValueToWasm0(b, wasm.__wbindgen_malloc);
			const len1 = WASM_VECTOR_LEN;
			wasm.lorodoc_cmpFrontiers(retptr, this.__wbg_ptr, ptr0, len0, ptr1, len1);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Debug the size of the history
	*/
	debugHistory() {
		wasm.lorodoc_debugHistory(this.__wbg_ptr);
	}
	/**
	* Create a loro document from the snapshot.
	*
	* @see You can learn more [here](https://loro.dev/docs/tutorial/encoding).
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt"
	*
	* const doc = new LoroDoc();
	* // ...
	* const bytes = doc.export({ mode: "snapshot" });
	* const loro = LoroDoc.fromSnapshot(bytes);
	* ```
	* @param {Uint8Array} snapshot
	* @returns {LoroDoc}
	*/
	static fromSnapshot(snapshot) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passArray8ToWasm0(snapshot, wasm.__wbindgen_malloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.lorodoc_fromSnapshot(retptr, ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return LoroDoc.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the change that contains the specific ID
	* @param {{ peer: PeerID, counter: number }} id
	* @returns {Change}
	*/
	getChangeAt(id) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_getChangeAt(retptr, this.__wbg_ptr, addHeapObject(id));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the version vector of the latest known version in OpLog.
	*
	* If you checkout to a specific version, this version vector will not change.
	* @returns {VersionVector}
	*/
	oplogVersion() {
		const ret = wasm.lorodoc_oplogVersion(this.__wbg_ptr);
		return VersionVector.__wrap(ret);
	}
	_commitNoOpts() {
		wasm.lorodoc__commitNoOpts(this.__wbg_ptr);
	}
	/**
	* Get a LoroMovableList by container id
	*
	* The object returned is a new js object each time because it need to cross
	* the WASM boundary.
	*
	* If the container does not exist, an error will be thrown.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getMovableList("list");
	* ```
	* @param {ContainerID | string} cid
	* @returns {LoroMovableList}
	*/
	getMovableList(cid) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_getMovableList(retptr, this.__wbg_ptr, addBorrowedObject(cid));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return LoroMovableList.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
			heap[stack_pointer++] = void 0;
		}
	}
	/**
	* Aggressively reclaim caches and demote cold container states, returning estimated freed bytes.
	* @returns {number}
	*/
	reclaimMemory() {
		return wasm.lorodoc_reclaimMemory(this.__wbg_ptr);
	}
	/**
	* Convert frontiers to a version vector
	*
	* Learn more about frontiers and version vector [here](https://loro.dev/docs/advanced/version_deep_dive)
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* text.insert(0, "Hello");
	* const frontiers = doc.frontiers();
	* const version = doc.frontiersToVV(frontiers);
	* ```
	* @param {({ peer: PeerID, counter: number })[]} frontiers
	* @returns {VersionVector}
	*/
	frontiersToVV(frontiers) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passArrayJsValueToWasm0(frontiers, wasm.__wbindgen_malloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.lorodoc_frontiersToVV(retptr, this.__wbg_ptr, ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return VersionVector.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get all of changes in the oplog.
	*
	* Note: this method is expensive when the oplog is large. O(n)
	*
	* @example
	* ```ts
	* import { LoroDoc, LoroText } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* text.insert(0, "Hello");
	* const changes = doc.getAllChanges();
	*
	* for (let [peer, c] of changes.entries()){
	*     console.log("peer: ", peer);
	*     for (let change of c){
	*         console.log("change: ", change);
	*     }
	* }
	* ```
	* @returns {Map<PeerID, Change[]>}
	*/
	getAllChanges() {
		return takeObject(wasm.lorodoc_getAllChanges(this.__wbg_ptr));
	}
	/**
	* Get the [frontiers](https://loro.dev/docs/advanced/version_deep_dive) of the latest version in OpLog.
	*
	* If you checkout to a specific version, this value will not change.
	* @returns {{ peer: PeerID, counter: number }[]}
	*/
	oplogFrontiers() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_oplogFrontiers(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Convert a version vector to frontiers
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* text.insert(0, "Hello");
	* const version = doc.version();
	* const frontiers = doc.vvToFrontiers(version);
	* ```
	* @param {VersionVector} vv
	* @returns {{ peer: PeerID, counter: number }[]}
	*/
	vvToFrontiers(vv) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			_assertClass(vv, VersionVector);
			wasm.lorodoc_vvToFrontiers(retptr, this.__wbg_ptr, vv.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* @returns {any}
	*/
	static _pendingFlagBox() {
		return takeObject(wasm.lorodoc__pendingFlagBox());
	}
	/**
	* The doc only contains the history since this version
	*
	* This is empty if the doc is not shallow.
	*
	* The ops included by the shallow history start version vector are not in the doc.
	* @returns {VersionVector}
	*/
	shallowSinceVV() {
		const ret = wasm.lorodoc_shallowSinceVV(this.__wbg_ptr);
		return VersionVector.__wrap(ret);
	}
	/**
	* Set the rich text format configuration of the document.
	*
	* You need to config it if you use rich text `mark` method.
	* Specifically, you need to config the `expand` property of each style.
	*
	* Expand is used to specify the behavior of expanding when new text is inserted at the
	* beginning or end of the style.
	*
	* You can specify the `expand` option to set the behavior when inserting text at the boundary of the range.
	*
	* - `after`(default): when inserting text right after the given range, the mark will be expanded to include the inserted text
	* - `before`: when inserting text right before the given range, the mark will be expanded to include the inserted text
	* - `none`: the mark will not be expanded to include the inserted text at the boundaries
	* - `both`: when inserting text either right before or right after the given range, the mark will be expanded to include the inserted text
	*
	* @example
	* ```ts
	* const doc = new LoroDoc();
	* doc.configTextStyle({
	*   bold: { expand: "after" },
	*   link: { expand: "before" }
	* });
	* const text = doc.getText("text");
	* text.insert(0, "Hello World!");
	* text.mark({ start: 0, end: 5 }, "bold", true);
	* expect(text.toDelta()).toStrictEqual([
	*   {
	*     insert: "Hello",
	*     attributes: {
	*       bold: true,
	*     },
	*   },
	*   {
	*     insert: " World!",
	*   },
	* ] as Delta<string>[]);
	* ```
	* @param {{[key: string]: { expand: 'before'|'after'|'none'|'both' }}} styles
	*/
	configTextStyle(styles) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_configTextStyle(retptr, this.__wbg_ptr, addHeapObject(styles));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get a snapshot of this document's current `MemoryBudget` configuration.
	* @returns {MemoryBudget}
	*/
	getMemoryBudget() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_getMemoryBudget(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get all ops of the change that contains the specific ID
	* @param {{ peer: PeerID, counter: number }} id
	* @returns {any[]}
	*/
	getOpsInChange(id) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_getOpsInChange(retptr, this.__wbg_ptr, addHeapObject(id));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			var r2 = getDataViewMemory0().getInt32(retptr + 8, true);
			if (getDataViewMemory0().getInt32(retptr + 12, true)) throw takeObject(r2);
			var v1 = getArrayJsValueFromWasm0(r0, r1).slice();
			wasm.__wbindgen_free(r0, r1 * 4, 4);
			return v1;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the shallow json format of the document state.
	*
	* Unlike `toJSON()` which recursively resolves all containers to their values,
	* `getShallowValue()` returns container IDs as strings for any nested containers.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getList("list");
	* const tree = doc.getTree("tree");
	* const map = doc.getMap("map");
	* const shallowValue = doc.getShallowValue();
	* console.log(shallowValue);
	* // {
	* //   list: 'cid:root-list:List',
	* //   tree: 'cid:root-tree:Tree',
	* //   map: 'cid:root-map:Map'
	* // }
	*
	* // It points to the same container as `list`
	* const listB = doc.getContainerById(shallowValue.list);
	* ```
	* @returns {Record<string, ContainerID>}
	*/
	getShallowValue() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_getShallowValue(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Configure memory watermarks, cache caps, and hard quotas for this document.
	* @param {MemoryBudget} budget
	*/
	setMemoryBudget(budget) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_setMemoryBudget(retptr, this.__wbg_ptr, addHeapObject(budget));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Checkout the `DocState` to the latest version of `OpLog`.
	*
	* > The document becomes detached during a `checkout` operation.
	* > Being `detached` implies that the `DocState` is not synchronized with the latest version of the `OpLog`.
	* > In a detached state, the document is not editable by default, and any `import` operations will be
	* > recorded in the `OpLog` without being applied to the `DocState`.
	*
	* This has the same effect as `attach`.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* const frontiers = doc.frontiers();
	* text.insert(0, "Hello World!");
	* doc.checkout(frontiers);
	* // you need call `checkoutToLatest()` or `attach()` before changing the doc.
	* doc.checkoutToLatest();
	* text.insert(0, "Hi");
	* ```
	*
	* @throws When the latest version cannot be checked out, as `attach`.
	*/
	checkoutToLatest() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_attach(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Compare the version of the OpLog with the specified frontiers.
	*
	* This method is useful to compare the version by only a small amount of data.
	*
	* This method returns an integer indicating the relationship between the version of the OpLog (referred to as 'self')
	* and the provided 'frontiers' parameter:
	*
	* - -1: The version of 'self' is either less than 'frontiers' or is non-comparable (parallel) to 'frontiers',
	*        indicating that it is not definitively less than 'frontiers'.
	* - 0: The version of 'self' is equal to 'frontiers'.
	* - 1: The version of 'self' is greater than 'frontiers'.
	*
	* # Internal
	*
	* Frontiers cannot be compared without the history of the OpLog.
	* @param {({ peer: PeerID, counter: number })[]} frontiers
	* @returns {number}
	*/
	cmpWithFrontiers(frontiers) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passArrayJsValueToWasm0(frontiers, wasm.__wbindgen_malloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.lorodoc_cmpWithFrontiers(retptr, this.__wbg_ptr, ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return r0;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* @param {{ peer: PeerID, counter: number, length: number }} idSpan
	* @returns {any}
	*/
	exportJsonInIdSpan(idSpan) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_exportJsonInIdSpan(retptr, this.__wbg_ptr, addHeapObject(idSpan));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Free the cached history index built for fast time-travel / checkout.
	*/
	freeHistoryCache() {
		wasm.lorodoc_freeHistoryCache(this.__wbg_ptr);
	}
	/**
	* Subscribe to changes that may affect a JSONPath query.
	*
	* The callback receives no query result; it is a lightweight notifier and may
	* fire false positives so callers can debounce/throttle before running JSONPath
	* themselves.
	* @param {string} jsonpath
	* @param {Function} f
	* @returns {any}
	*/
	subscribeJsonpath(jsonpath, f) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passStringToWasm0(jsonpath, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.lorodoc_subscribeJsonpath(retptr, this.__wbg_ptr, ptr0, len0, addHeapObject(f));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Delete all content from a root container and hide it from the document.
	*
	* When a root container is empty and hidden:
	* - It won't show up in `get_deep_value()` results
	* - It won't be included in document snapshots
	*
	* Only works on root containers (containers without parents).
	* @param {ContainerID} cid
	*/
	deleteRootContainer(cid) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_deleteRootContainer(retptr, this.__wbg_ptr, addHeapObject(cid));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Export updates in the given range in JSON format.
	* @param {any} start_vv
	* @param {any} end_vv
	* @param {boolean | null} [with_peer_compression]
	* @returns {JsonSchema}
	*/
	exportJsonUpdates(start_vv, end_vv, with_peer_compression) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_exportJsonUpdates(retptr, this.__wbg_ptr, addHeapObject(start_vv), addHeapObject(end_vv), isLikeNone(with_peer_compression) ? 0xffffff : with_peer_compression ? 1 : 0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the container corresponding to the container id.
	*
	* If the container does not exist, it returns `undefined`.
	*
	* A mergeable container (created via `ensureMergeableMap` and friends) is resolvable
	* right after it has been ensured — even before any op is written into it — for as
	* long as the parent map's child ref is alive. A mergeable container id that was
	* never ensured on this doc resolves to `undefined`.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* let text = doc.getText("text");
	* const textId = text.id;
	* text = doc.getContainerById(textId);
	* ```
	* @param {ContainerID} container_id
	* @returns {any}
	*/
	getContainerById(container_id) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_getContainerById(retptr, this.__wbg_ptr, addHeapObject(container_id));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the number of operations in the pending transaction.
	*
	* The pending transaction is the one that is not committed yet. It will be committed
	* automatically after calling `doc.commit()`, `doc.export(mode)` or `doc.checkout(version)`.
	* @returns {number}
	*/
	getPendingTxnLength() {
		return wasm.lorodoc_getPendingTxnLength(this.__wbg_ptr) >>> 0;
	}
	/**
	* Import updates from the JSON format.
	*
	* only supports backward compatibility but not forward compatibility.
	* @param {string | JsonSchema} json
	* @returns {ImportStatus}
	*/
	importJsonUpdates(json) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_importJsonUpdates(retptr, this.__wbg_ptr, addHeapObject(json));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Import a batch of updates and snapshots.
	*
	* It's more efficient than importing updates one by one.
	*
	* @deprecated Use `importBatch` instead.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* text.insert(0, "Hello");
	* const updates = doc.export({ mode: "update" });
	* const snapshot = doc.export({ mode: "snapshot" });
	* const doc2 = new LoroDoc();
	* doc2.importBatch([snapshot, updates]);
	* ```
	* @param {Uint8Array[]} data
	* @returns {ImportStatus}
	*/
	importUpdateBatch(data) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_importBatch(retptr, this.__wbg_ptr, addHeapObject(data));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Encode uncompacted changes into the KV change store and drop parsed ops from memory.
	*
	* Commits the current auto-commit transaction if active.
	*/
	compactChangeStore() {
		wasm.lorodoc_compactChangeStore(this.__wbg_ptr);
	}
	/**
	* Free cached diff calculator state kept across checkouts and edits.
	*/
	freeDiffCalculator() {
		wasm.lorodoc_freeDiffCalculator(this.__wbg_ptr);
	}
	/**
	* Enables editing in detached mode, which is disabled by default.
	*
	* The doc enter detached mode after calling `detach` or checking out a non-latest version.
	*
	* # Important Notes:
	*
	* - This mode uses a different PeerID for each checkout.
	* - Ensure no concurrent operations share the same PeerID if set manually.
	* - Importing does not affect the document's state or version; changes are
	*   recorded in the [OpLog] only. Call `checkout` to apply changes.
	* @param {boolean} enable
	*/
	setDetachedEditing(enable) {
		wasm.lorodoc_setDetachedEditing(this.__wbg_ptr, enable);
	}
	/**
	* Set whether to record the timestamp of each change. Default is `false`.
	*
	* If enabled, the Unix timestamp (in seconds) will be recorded for each change automatically.
	*
	* You can also set each timestamp manually when you commit a change.
	* The timestamp manually set will override the automatic one.
	*
	* NOTE: Timestamps are forced to be in ascending order in the OpLog's history.
	* If you commit a new change with a timestamp that is less than the existing one,
	* the largest existing timestamp will be used instead.
	* @param {boolean} auto_record
	*/
	setRecordTimestamp(auto_record) {
		wasm.lorodoc_setRecordTimestamp(this.__wbg_ptr, auto_record);
	}
	/**
	* Subscribe to the pre-commit event.
	*
	* The callback will be called when the changes are committed but not yet applied to the OpLog.
	* You can modify the commit message and timestamp in the callback by `ChangeModifier`.
	* @param {Function} f
	* @returns {any}
	*/
	subscribePreCommit(f) {
		return takeObject(wasm.lorodoc_subscribePreCommit(this.__wbg_ptr, addHeapObject(f)));
	}
	/**
	* Find the op id spans that between the `from` version and the `to` version.
	*
	* You can combine it with `exportJsonInIdSpan` to get the changes between two versions.
	*
	* You can use it to travel all the changes from `from` to `to`. `from` and `to` are frontiers,
	* and they can be concurrent to each other. You can use it to find all the changes related to an event:
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const docA = new LoroDoc();
	* docA.setPeerId("1");
	* const docB = new LoroDoc();
	*
	* docA.getText("text").update("Hello");
	* docA.commit();
	* const snapshot = docA.export({ mode: "snapshot" });
	* let done = false;
	* docB.subscribe(e => {
	*   const spans = docB.findIdSpansBetween(e.from, e.to);
	*   const changes = docB.exportJsonInIdSpan(spans.forward[0]);
	*   console.log(changes);
	*   // [{
	*   //   id: "0@1",
	*   //   timestamp: expect.any(Number),
	*   //   deps: [],
	*   //   lamport: 0,
	*   //   msg: undefined,
	*   //   ops: [{
	*   //     container: "cid:root-text:Text",
	*   //     counter: 0,
	*   //     content: {
	*   //       type: "insert",
	*   //       pos: 0,
	*   //       text: "Hello"
	*   //     }
	*   //   }]
	*   // }]
	* });
	* docB.import(snapshot);
	* ```
	* @param {({ peer: PeerID, counter: number })[]} from
	* @param {({ peer: PeerID, counter: number })[]} to
	* @returns {VersionVectorDiff}
	*/
	findIdSpansBetween(from, to) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passArrayJsValueToWasm0(from, wasm.__wbindgen_malloc);
			const len0 = WASM_VECTOR_LEN;
			const ptr1 = passArrayJsValueToWasm0(to, wasm.__wbindgen_malloc);
			const len1 = WASM_VECTOR_LEN;
			wasm.lorodoc_findIdSpansBetween(retptr, this.__wbg_ptr, ptr0, len0, ptr1, len1);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the change of with specific peer_id and lamport <= given lamport
	* @param {string} peer_id
	* @param {number} lamport
	* @returns {Change | undefined}
	*/
	getChangeAtLamport(peer_id, lamport) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passStringToWasm0(peer_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.lorodoc_getChangeAtLamport(retptr, this.__wbg_ptr, ptr0, len0, lamport);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the path from the root to the container
	* @param {ContainerID} id
	* @returns {(string|number)[] | undefined}
	*/
	getPathToContainer(id) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_getPathToContainer(retptr, this.__wbg_ptr, addHeapObject(id));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Import a batch of updates or snapshots and report what happened to each of them.
	*
	* It imports as `importBatch` does: any order, one state update and one event for
	* the whole batch. Where `importBatch` throws when an update fails, this returns
	* an `ImportBatchDetail`:
	*
	* - `blobs[i]` is the outcome of `data[i]`:
	*   - `{ type: "imported", status }`: the update is in the document. `status` is
	*     the `ImportStatus` of that update. Its `pending` ops wait for a dependency,
	*     which a later update of the same batch may have brought.
	*   - `{ type: "failed", error }`: the update failed on its own, and the others
	*     were imported without it. `error` is the message `import` would throw.
	*   - `{ type: "rolledBack" }`: see below.
	* - `status` is the batch as a whole: `success` is everything it imported, and
	*   `pending` is everything the document still waits for when the batch ends.
	* - `rollbackError` is `null` unless the whole batch was rolled back.
	*
	* The updates of a batch reach the document state together, in one final
	* checkout. When the state rejects it, such as a list insert past the end from a
	* forged update, the whole batch is rolled back: the document is as it was before
	* the call, and no event is emitted. `rollbackError` then holds the error, every
	* update that had imported is `rolledBack`, none is `imported`, and
	* `status.success` is empty. An update that failed on its own keeps its `failed`
	* entry. The checkout checks the batch as a whole and cannot say which update it
	* rejected: import the `rolledBack` ones one at a time to find it.
	*
	* Two differences from `importBatch`: an update whose metadata does not decode
	* (`decodeImportBlobMeta` throws for it) is `failed` and the others are imported,
	* where `importBatch` throws before it imports anything. When every update fails
	* that way, nothing is imported and the document is left as it was, including an
	* uncommitted local change. And a batch of one update is a plain `import`, which
	* the state checks at once, so its failure is `failed` and never a rollback.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* doc.getText("text").insert(0, "Hello");
	* const updates = doc.export({ mode: "update" });
	* const doc2 = new LoroDoc();
	* const detail = doc2.importBatchDetailed([updates, new Uint8Array([1, 2, 3])]);
	* console.log(detail.blobs[0].type); // "imported"
	* console.log(detail.blobs[1].type); // "failed"
	* console.log(detail.rollbackError); // null
	* ```
	* @param {Uint8Array[]} data
	* @returns {ImportBatchDetail}
	*/
	importBatchDetailed(data) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_importBatchDetailed(retptr, this.__wbg_ptr, addHeapObject(data));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Reclaim memory and throw `MemoryLimitExceededError` if usage still exceeds `maxDocBytes`.
	* @returns {DocMemoryStats}
	*/
	tryReclaimToBudget() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_tryReclaimToBudget(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Export remote updates received through import APIs that are still waiting
	* for missing causal dependencies. These differ from uncommitted local operations.
	*
	* Returns `undefined` when no remote updates are pending. Ordinary snapshot
	* and update exports exclude these pending updates, so persist this result
	* as a separate sidecar to a normal snapshot. Export errors are thrown;
	* they are not returned as `undefined`.
	*
	* Restore the snapshot first, then pass the sidecar bytes to ordinary
	* `import()`. The restored updates remain pending until later imports supply
	* their real missing dependencies. This method only exports operations already
	* received; it cannot supply missing predecessors.
	*
	* This method is read-only: it does not consume pending updates, advance the
	* applied version vector/frontiers, emit document events, or commit a local
	* transaction. Uncommitted local operations are excluded. Ordinary snapshot
	* export still commits local operations as usual.
	*
	* Coordinate document mutations while collecting the snapshot and sidecar,
	* and persist them as one consistent checkpoint. The two export calls do not
	* form an atomic capture. Replace the saved checkpoint only after both exports
	* succeed. As part of that successful replacement, `undefined` means remove
	* any old pending sidecar. If either export throws, keep the previous checkpoint.
	*
	* This method does not define or advance a sync cursor or establish that the
	* document is synced. `undefined` only means no received remote updates are
	* currently pending.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const source = new LoroDoc();
	* source.setPeerId("1");
	* source.getText("text").insert(0, "base|");
	* const baseSnapshot = source.export({ mode: "snapshot" });
	* const beforeA = source.oplogVersion();
	* source.getText("text").insert(5, "A");
	* const a = source.export({ mode: "update", from: beforeA });
	* const beforeB = source.oplogVersion();
	* source.getText("text").insert(6, "B");
	* const b = source.export({ mode: "update", from: beforeB });
	*
	* const doc = new LoroDoc();
	* doc.import(baseSnapshot);
	* doc.import(b); // A is missing, so B stays pending.
	* // Coordinate checkpoint collection and storage with document mutations.
	* let savedCheckpoint = {
	*   snapshot: doc.export({ mode: "snapshot" }),
	*   pending: doc.exportPendingUpdates(),
	* };
	*
	* const restored = new LoroDoc();
	* restored.import(savedCheckpoint.snapshot);
	* if (savedCheckpoint.pending !== undefined) restored.import(savedCheckpoint.pending);
	* console.assert(restored.getText("text").toString() === "base|");
	* restored.import(a);
	* console.assert(restored.getText("text").toString() === "base|AB");
	*
	* savedCheckpoint = {
	*   snapshot: restored.export({ mode: "snapshot" }),
	*   pending: restored.exportPendingUpdates(),
	* };
	* console.assert(savedCheckpoint.pending === undefined);
	* // After both exports succeed, replace the checkpoint and remove its old pending sidecar.
	* ```
	* @returns {Uint8Array | undefined}
	*/
	exportPendingUpdates() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_exportPendingUpdates(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			var r2 = getDataViewMemory0().getInt32(retptr + 8, true);
			if (getDataViewMemory0().getInt32(retptr + 12, true)) throw takeObject(r2);
			let v1;
			if (r0 !== 0) {
				v1 = getArrayU8FromWasm0(r0, r1).slice();
				wasm.__wbindgen_free(r0, r1 * 1, 1);
			}
			return v1;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Gets container IDs modified in the given ID range.
	*
	* **NOTE:** This method will implicitly commit.
	*
	* This method identifies which containers were affected by changes in a given range of operations.
	* It can be used together with `doc.travelChangeAncestors()` to analyze the history of changes
	* and determine which containers were modified by each change.
	*
	* @param id - The starting ID of the change range
	* @param len - The length of the change range to check
	* @returns An array of container IDs that were modified in the given range
	* @param {{ peer: PeerID, counter: number }} id
	* @param {number} len
	* @returns {ContainerID[]}
	*/
	getChangedContainersIn(id, len) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_getChangedContainersIn(retptr, this.__wbg_ptr, addHeapObject(id), len);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			var r2 = getDataViewMemory0().getInt32(retptr + 8, true);
			if (getDataViewMemory0().getInt32(retptr + 12, true)) throw takeObject(r2);
			var v1 = getArrayJsValueFromWasm0(r0, r1).slice();
			wasm.__wbindgen_free(r0, r1 * 4, 4);
			return v1;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get deep value of the document with container id
	* @returns {any}
	*/
	getDeepValueWithID() {
		return takeObject(wasm.lorodoc_getDeepValueWithID(this.__wbg_ptr));
	}
	/**
	* Set the origin of the next commit
	* @param {string} origin
	*/
	setNextCommitOrigin(origin) {
		const ptr0 = passStringToWasm0(origin, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
		const len0 = WASM_VECTOR_LEN;
		wasm.lorodoc_setNextCommitOrigin(this.__wbg_ptr, ptr0, len0);
	}
	/**
	* Get the pending operations from the current transaction in JSON format
	*
	* This method returns a JSON representation of operations that have been applied
	* but not yet committed in the current transaction.
	*
	* It will use the same data format as `doc.exportJsonUpdates()`
	*
	* @example
	* ```ts
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* text.insert(0, "Hello");
	* // Get pending ops before commit
	* const pendingOps = doc.getPendingOpsFromCurrentTxnAsJson();
	* doc.commit();
	* const emptyOps = doc.getPendingOpsFromCurrentTxnAsJson(); // this is undefined
	* ```
	* @returns {JsonSchema | undefined}
	*/
	getUncommittedOpsAsJson() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_getUncommittedOpsAsJson(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Set the commit message of the next commit
	* @param {string} msg
	*/
	setNextCommitMessage(msg) {
		const ptr0 = passStringToWasm0(msg, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
		const len0 = WASM_VECTOR_LEN;
		wasm.lorodoc_setNextCommitMessage(this.__wbg_ptr, ptr0, len0);
	}
	/**
	* Set the options of the next commit
	* @param {{ origin?: string, timestamp?: number, message?: string }} options
	*/
	setNextCommitOptions(options) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_setNextCommitOptions(retptr, this.__wbg_ptr, addHeapObject(options));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* The doc only contains the history since this version
	*
	* This is empty if the doc is not shallow.
	*
	* The ops included by the shallow history start frontiers are not in the doc.
	* @returns {{ peer: PeerID, counter: number }[]}
	*/
	shallowSinceFrontiers() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_shallowSinceFrontiers(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Subscribe the updates from local edits
	* @param {Function} f
	* @returns {any}
	*/
	subscribeLocalUpdates(f) {
		return takeObject(wasm.lorodoc_subscribeLocalUpdates(this.__wbg_ptr, addHeapObject(f)));
	}
	/**
	* Visit all the ancestors of the changes in causal order.
	*
	* @param ids - the changes to visit
	* @param f - the callback function, return `true` to continue visiting, return `false` to stop
	* @param {({ peer: PeerID, counter: number })[]} ids
	* @param {(change: Change) => boolean} f
	*/
	travelChangeAncestors(ids, f) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passArrayJsValueToWasm0(ids, wasm.__wbindgen_malloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.lorodoc_travelChangeAncestors(retptr, this.__wbg_ptr, ptr0, len0, addHeapObject(f));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Clear the options of the next commit
	*/
	clearNextCommitOptions() {
		wasm.lorodoc_clearNextCommitOptions(this.__wbg_ptr);
	}
	/**
	* Configures the default text style for the document.
	*
	* This method sets the default text style configuration for the document when using LoroText.
	* If `None` is provided, the default style is reset.
	* @param {{ expand: 'before'|'after'|'none'|'both' } | undefined} style
	*/
	configDefaultTextStyle(style) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_configDefaultTextStyle(retptr, this.__wbg_ptr, addHeapObject(style));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Maximum number of lazily loaded container values retained by handler reads.
	* The default is 2048.
	* @returns {number}
	*/
	getDecodedValueCacheLimit() {
		return wasm.lorodoc_getDecodedValueCacheLimit(this.__wbg_ptr) >>> 0;
	}
	/**
	* If two continuous local changes are within (<=) the interval(**in seconds**), they will be merged into one change.
	*
	* The default value is 1_000 seconds.
	*
	* By default, we record timestamps in seconds for each change. So if the merge interval is 1, and changes A and B
	* have timestamps of 3 and 4 respectively, then they will be merged into one change
	* @param {number} interval
	*/
	setChangeMergeInterval(interval) {
		wasm.lorodoc_setChangeMergeInterval(this.__wbg_ptr, interval);
	}
	/**
	* Set the timestamp of the next commit
	* @param {number} timestamp
	*/
	setNextCommitTimestamp(timestamp) {
		wasm.lorodoc_setNextCommitTimestamp(this.__wbg_ptr, timestamp);
	}
	/**
	* Set whether to hide empty root containers.
	*
	* @example
	* ```ts
	* const doc = new LoroDoc();
	* const map = doc.getMap("map");
	* console.log(doc.toJSON()); // { map: {} }
	* doc.setHideEmptyRootContainers(true);
	* console.log(doc.toJSON()); // {}
	* ```
	* @param {boolean} hide
	*/
	setHideEmptyRootContainers(hide) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_setHideEmptyRootContainers(retptr, this.__wbg_ptr, hide);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Whether the editing is enabled in detached mode.
	*
	* The doc enter detached mode after calling `detach` or checking out a non-latest version.
	*
	* # Important Notes:
	*
	* - This mode uses a different PeerID for each checkout.
	* - Ensure no concurrent operations share the same PeerID if set manually.
	* - Importing does not affect the document's state or version; changes are
	*   recorded in the [OpLog] only. Call `checkout` to apply changes.
	* @returns {boolean}
	*/
	isDetachedEditingEnabled() {
		return wasm.lorodoc_isDetachedEditingEnabled(this.__wbg_ptr) !== 0;
	}
	/**
	* Set how many lazily loaded container values handler reads may cache.
	*
	* The default is 2048. A larger finite limit trades memory for faster repeated
	* reads of large imported snapshots. Zero disables this cache. Lowering the
	* limit immediately evicts excess cached values without losing local edits.
	*
	* This counts cached values, not bytes or all document state: modified
	* containers and materialized tree state are outside this bound. Bulk reads
	* such as `doc.toJSON()` do not populate this cache.
	*
	* The setting is local to this document, is copied independently by forks,
	* and is not encoded in snapshots or updates. `limit` must be a finite
	* integer between 0 and 4294967295 (inclusive); Infinity is not supported.
	* @param {number} limit
	*/
	setDecodedValueCacheLimit(limit) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_setDecodedValueCacheLimit(retptr, this.__wbg_ptr, limit);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* @param {Function} f
	* @returns {any}
	*/
	subscribeFirstCommitFromPeer(f) {
		return takeObject(wasm.lorodoc_subscribeFirstCommitFromPeer(this.__wbg_ptr, addHeapObject(f)));
	}
	/**
	* Create a new loro document.
	*
	* New document will have a random peer id.
	*/
	constructor() {
		const ret = wasm.lorodoc_new();
		this.__wbg_ptr = ret >>> 0;
		LoroDocFinalization.register(this, this.__wbg_ptr, this);
		return this;
	}
	/**
	* Calculate the differences between two frontiers
	*
	* The entries in the returned object are sorted by causal order: the creation of a child container will be
	* presented before its use.
	* @param {({ peer: PeerID, counter: number })[]} from
	* @param {({ peer: PeerID, counter: number })[]} to
	* @param {boolean | null} [for_json]
	* @returns {[ContainerID, Diff|JsonDiff][]}
	*/
	diff(from, to, for_json) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passArrayJsValueToWasm0(from, wasm.__wbindgen_malloc);
			const len0 = WASM_VECTOR_LEN;
			const ptr1 = passArrayJsValueToWasm0(to, wasm.__wbindgen_malloc);
			const len1 = WASM_VECTOR_LEN;
			wasm.lorodoc_diff(retptr, this.__wbg_ptr, ptr0, len0, ptr1, len1, isLikeNone(for_json) ? 0xffffff : for_json ? 1 : 0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Duplicate the document with a different PeerID.
	* The fork inherits an independent copy of the document memory budget.
	*
	* The time complexity and space complexity of this operation are both O(n),
	*
	* When called in detached mode, it will fork at the current state frontiers.
	* It will have the same effect as `forkAt(&self.frontiers())`.
	* @returns {LoroDoc}
	*/
	fork() {
		const ret = wasm.lorodoc_fork(this.__wbg_ptr);
		return LoroDoc.__wrap(ret);
	}
	/**
	* Attach the document state to the latest known version.
	*
	* > The document becomes detached during a `checkout` operation.
	* > Being `detached` implies that the `DocState` is not synchronized with the latest version of the `OpLog`.
	* > In a detached state, the document is not editable, and any `import` operations will be
	* > recorded in the `OpLog` without being applied to the `DocState`.
	*
	* This method has the same effect as invoking `checkoutToLatest`.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* const frontiers = doc.frontiers();
	* text.insert(0, "Hello World!");
	* doc.checkout(frontiers);
	* // you need call `attach()` or `checkoutToLatest()` before changing the doc.
	* doc.attach();
	* text.insert(0, "Hi");
	* ```
	*
	* @throws When the latest version cannot be checked out, such as when a forged
	* update imported while detached is rejected by the state. The doc stays detached
	* and usable. It used to trap.
	*/
	attach() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_attach(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Commit the cumulative auto-committed transaction.
	*
	* You can specify the `origin`, `timestamp`, and `message` of the commit.
	*
	* - The `origin` is used to mark the event
	* - The `message` works like a git commit message, which will be recorded and synced to peers
	* - The `timestamp` is the number of seconds that have elapsed since 00:00:00 UTC on January 1, 1970.
	*   It defaults to `Date.now() / 1000` when timestamp recording is enabled
	*
	* The events will be emitted after a transaction is committed. A transaction is committed when:
	*
	* - `doc.commit()` is called.
	* - `doc.export(mode)` is called.
	* - `doc.import(data)` is called.
	* - `doc.checkout(version)` is called.
	*
	* NOTE: Timestamps are forced to be in ascending order.
	* If you commit a new change with a timestamp that is less than the existing one,
	* the largest existing timestamp will be used instead.
	*
	* NOTE: The `origin` will not be persisted, but the `message` will.
	*
	* Behavior on empty commits:
	* - This method is an explicit commit. If the pending transaction is empty, any provided
	*   options (message/timestamp/origin) are swallowed and will not carry over to the next commit.
	* - Implicit commits triggered by `export`/`checkout` act as processing barriers. If the
	*   transaction is empty in those cases, `message`/`timestamp`/`origin` are preserved for the
	*   next commit.
	* @param {{ origin?: string, timestamp?: number, message?: string } | null} [options]
	*/
	commit(options) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_commit(retptr, this.__wbg_ptr, isLikeNone(options) ? 0 : addHeapObject(options));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Detach the document state from the latest known version.
	*
	* After detaching, all import operations will be recorded in the `OpLog` without being applied to the `DocState`.
	* When `detached`, the document is not editable.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* doc.detach();
	* console.log(doc.isDetached());  // true
	* ```
	*/
	detach() {
		wasm.lorodoc_detach(this.__wbg_ptr);
	}
	/**
	* Export the document based on the specified ExportMode.
	*
	* @param mode - The export mode to use. Can be one of:
	*   - `{ mode: "snapshot" }`: Export a full snapshot of the document.
	*   - `{ mode: "update", from?: VersionVector }`: Export updates from the given version vector.
	*     If `from` is not provided, it will export the whole history of the document.
	*   - `{ mode: "updates-in-range", spans: { id: ID, len: number }[] }`: Export updates within the specified ID spans.
	*   - `{ mode: "shallow-snapshot", frontiers: Frontiers }`: Export a garbage-collected snapshot up to the given frontiers.
	*
	* @returns A byte array containing the exported data.
	*
	* This export commits the current local transaction before producing bytes.
	*
	* Snapshot and update exports do not include remote updates that are still
	* waiting for missing causal dependencies. Use `exportPendingUpdates()` to
	* persist those updates separately.
	*
	* @example
	* ```ts
	* import { LoroDoc, LoroText } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* doc.setPeerId("1");
	* doc.getText("text").update("Hello World");
	*
	* // Export a full snapshot
	* const snapshotBytes = doc.export({ mode: "snapshot" });
	*
	* // Export updates from a specific version
	* const vv = doc.oplogVersion();
	* doc.getText("text").update("Hello Loro");
	* const updateBytes = doc.export({ mode: "update", from: vv });
	*
	* // Export a shallow snapshot that only includes the history since the frontiers
	* const shallowBytes = doc.export({ mode: "shallow-snapshot", frontiers: doc.oplogFrontiers() });
	*
	* // Export updates within specific ID spans
	* const spanBytes = doc.export({
	*   mode: "updates-in-range",
	*   spans: [{ id: { peer: "1", counter: 0 }, len: 10 }]
	* });
	* ```
	* @param {ExportMode} mode
	* @returns {Uint8Array}
	*/
	export(mode) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_export(retptr, this.__wbg_ptr, addHeapObject(mode));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			var r2 = getDataViewMemory0().getInt32(retptr + 8, true);
			if (getDataViewMemory0().getInt32(retptr + 12, true)) throw takeObject(r2);
			var v1 = getArrayU8FromWasm0(r0, r1).slice();
			wasm.__wbindgen_free(r0, r1 * 1, 1);
			return v1;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Import snapshot or updates into current doc.
	*
	* Note:
	* - Updates within the current version will be ignored
	* - Updates with missing dependencies will be pending until the dependencies are received
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* text.insert(0, "Hello");
	* // get all updates of the doc
	* const updates = doc.export({ mode: "update" });
	* const snapshot = doc.export({ mode: "snapshot" });
	* const doc2 = new LoroDoc();
	* // import snapshot
	* doc2.import(snapshot);
	* // or import updates
	* doc2.import(updates);
	* ```
	* @param {Uint8Array} update_or_snapshot
	* @returns {ImportStatus}
	*/
	import(update_or_snapshot) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_import(retptr, this.__wbg_ptr, addHeapObject(update_or_snapshot));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Creates a new LoroDoc at a specified version (Frontiers)
	*
	* The created doc will only contain the history before the specified frontiers.
	* @param {({ peer: PeerID, counter: number })[]} frontiers
	* @returns {LoroDoc}
	*/
	forkAt(frontiers) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passArrayJsValueToWasm0(frontiers, wasm.__wbindgen_malloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.lorodoc_forkAt(retptr, this.__wbg_ptr, ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return LoroDoc.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get a LoroMap by container id
	*
	* The object returned is a new js object each time because it need to cross
	* the WASM boundary.
	*
	* If the container does not exist, an error will be thrown.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const map = doc.getMap("map");
	* ```
	* @param {ContainerID | string} cid
	* @returns {LoroMap}
	*/
	getMap(cid) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_getMap(retptr, this.__wbg_ptr, addBorrowedObject(cid));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return LoroMap.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
			heap[stack_pointer++] = void 0;
		}
	}
	/**
	* Get the number of ops in the oplog.
	* @returns {number}
	*/
	opCount() {
		return wasm.lorodoc_opCount(this.__wbg_ptr) >>> 0;
	}
	/**
	* Peer ID of the current writer.
	* @returns {bigint}
	*/
	get peerId() {
		const ret = wasm.lorodoc_peerId(this.__wbg_ptr);
		return BigInt.asUintN(64, ret);
	}
	/**
	* Get the json format of the entire document state.
	*
	* Unlike `getShallowValue()` which returns container IDs as strings,
	* `toJSON()` recursively resolves all containers to their actual values.
	*
	* @example
	* ```ts
	* import { LoroDoc, LoroText, LoroMap } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getList("list");
	* list.insert(0, "Hello");
	* const text = list.insertContainer(0, new LoroText());
	* text.insert(0, "Hello");
	* const map = list.insertContainer(1, new LoroMap());
	* map.set("foo", "bar");
	* console.log(doc.toJSON());
	* // {"list": ["Hello", {"foo": "bar"}]}
	* ```
	* @returns {any}
	*/
	toJSON() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_toJSON(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the version vector of the current document state.
	*
	* If you checkout to a specific version, the version vector will change.
	* @returns {VersionVector}
	*/
	version() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_version(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return VersionVector.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Checkout the `DocState` to a specific version.
	*
	* > The document becomes detached during a `checkout` operation.
	* > Being `detached` implies that the `DocState` is not synchronized with the latest version of the `OpLog`.
	* > In a detached state, the document is not editable, and any `import` operations will be
	* > recorded in the `OpLog` without being applied to the `DocState`.
	*
	* You should call `attach` to attach the `DocState` to the latest version of `OpLog`.
	*
	* @param frontiers - the specific frontiers
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* const frontiers = doc.frontiers();
	* text.insert(0, "Hello World!");
	* doc.checkout(frontiers);
	* console.log(doc.toJSON()); // {"text": ""}
	* ```
	* @param {({ peer: PeerID, counter: number })[]} frontiers
	*/
	checkout(frontiers) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passArrayJsValueToWasm0(frontiers, wasm.__wbindgen_malloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.lorodoc_checkout(retptr, this.__wbg_ptr, ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get a LoroList by container id
	*
	* The object returned is a new js object each time because it need to cross
	* the WASM boundary.
	*
	* If the container does not exist, an error will be thrown.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getList("list");
	* ```
	* @param {ContainerID | string} cid
	* @returns {LoroList}
	*/
	getList(cid) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_getList(retptr, this.__wbg_ptr, addBorrowedObject(cid));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return LoroList.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
			heap[stack_pointer++] = void 0;
		}
	}
	/**
	* Get a LoroText by container id.
	*
	* The object returned is a new js object each time because it need to cross
	* the WASM boundary.
	*
	* If the container does not exist, an error will be thrown.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* ```
	* @param {ContainerID | string} cid
	* @returns {LoroText}
	*/
	getText(cid) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_getText(retptr, this.__wbg_ptr, addBorrowedObject(cid));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return LoroText.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
			heap[stack_pointer++] = void 0;
		}
	}
	/**
	* Get a LoroTree by container id
	*
	* The object returned is a new js object each time because it need to cross
	* the WASM boundary.
	*
	* If the container does not exist, an error will be thrown.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const tree = doc.getTree("tree");
	* ```
	* @param {ContainerID | string} cid
	* @returns {LoroTree}
	*/
	getTree(cid) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_getTree(retptr, this.__wbg_ptr, addBorrowedObject(cid));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return LoroTree.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
			heap[stack_pointer++] = void 0;
		}
	}
	/**
	* Get the [frontiers](https://loro.dev/docs/advanced/version_deep_dive) of the current document state.
	*
	* If you checkout to a specific version, this value will change.
	* @returns {{ peer: PeerID, counter: number }[]}
	*/
	frontiers() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_frontiers(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Evaluate JSONPath against a LoroDoc
	* @param {string} jsonpath
	* @returns {Array<any>}
	*/
	JSONPath(jsonpath) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passStringToWasm0(jsonpath, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.lorodoc_JSONPath(retptr, this.__wbg_ptr, ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Revert the document to the given frontiers.
	*
	* The doc will not become detached when using this method. Instead, it will generate a series
	* of operations to revert the document to the given version.
	*
	* @example
	* ```ts
	* const doc = new LoroDoc();
	* doc.setPeerId("1");
	* const text = doc.getText("text");
	* text.insert(0, "Hello");
	* doc.commit();
	* doc.revertTo([{ peer: "1", counter: 1 }]);
	* expect(doc.getText("text").toString()).toBe("He");
	* ```
	* @param {({ peer: PeerID, counter: number })[]} frontiers
	*/
	revertTo(frontiers) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passArrayJsValueToWasm0(frontiers, wasm.__wbindgen_malloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.lorodoc_revertTo(retptr, this.__wbg_ptr, ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Subscribe to the changes of the loro document. The function will be called when the
	* transaction is committed and after importing updates/snapshot from remote.
	*
	* Returns a subscription callback, which can be used to unsubscribe.
	*
	* The events will be emitted after a transaction is committed. A transaction is committed when:
	*
	* - `doc.commit()` is called.
	* - `doc.export(mode)` is called.
	* - `doc.import(data)` is called.
	* - `doc.checkout(version)` is called.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* const sub = doc.subscribe((event)=>{
	*     console.log(event);
	* });
	* text.insert(0, "Hello");
	* // the events will be emitted when `commit()` is called.
	* doc.commit();
	* // unsubscribe
	* sub();
	* ```
	* @param {Function} f
	* @returns {any}
	*/
	subscribe(f) {
		return takeObject(wasm.lorodoc_subscribe(this.__wbg_ptr, addHeapObject(f)));
	}
	/**
	* Convert visible roots to independent container trees without committing.
	* The text format applies recursively, including Tree metadata. Unknown or
	* hidden roots are omitted; roots: [] returns an empty object. Reads never
	* create roots. Binary values are owned Uint8Arrays. Not a CRDT export.
	* @param {DocumentContainerTreeOptions | null} [opts]
	* @returns {Record<string, ContainerNode>}
	*/
	toContainerTree(opts) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_toContainerTree(retptr, this.__wbg_ptr, isLikeNone(opts) ? 0 : addHeapObject(opts));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Read visible roots as one JSON string, using the same node shapes and text
	* formats as toContainerTree. No per-value JS calls or implicit commit.
	* Throws for binary or non-finite numbers rather than losing their values.
	* @param {DocumentContainerTreeOptions | null} [opts]
	* @returns {string}
	*/
	toContainerTreeJson(opts) {
		let deferred2_0;
		let deferred2_1;
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorodoc_toContainerTreeJson(retptr, this.__wbg_ptr, isLikeNone(opts) ? 0 : addHeapObject(opts));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			var r2 = getDataViewMemory0().getInt32(retptr + 8, true);
			var r3 = getDataViewMemory0().getInt32(retptr + 12, true);
			var ptr1 = r0;
			var len1 = r1;
			if (r3) {
				ptr1 = 0;
				len1 = 0;
				throw takeObject(r2);
			}
			deferred2_0 = ptr1;
			deferred2_1 = len1;
			return getStringFromWasm0(ptr1, len1);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
			wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
		}
	}
};
var LoroListFinalization = typeof FinalizationRegistry === "undefined" ? {
	register: () => {},
	unregister: () => {}
} : new FinalizationRegistry((ptr) => wasm.__wbg_lorolist_free(ptr >>> 0, 1));
/**
* The handler of a list container.
*
* Learn more at https://loro.dev/docs/tutorial/list
*/
var LoroList = class LoroList {
	static __wrap(ptr) {
		ptr = ptr >>> 0;
		const obj = Object.create(LoroList.prototype);
		obj.__wbg_ptr = ptr;
		LoroListFinalization.register(obj, obj.__wbg_ptr, obj);
		return obj;
	}
	__destroy_into_raw() {
		const ptr = this.__wbg_ptr;
		this.__wbg_ptr = 0;
		LoroListFinalization.unregister(this);
		return ptr;
	}
	free() {
		const ptr = this.__destroy_into_raw();
		wasm.__wbg_lorolist_free(ptr, 0);
	}
	/**
	* Whether the container is attached to a document.
	*
	* If it's detached, the operations on the container will not be persisted.
	* @returns {boolean}
	*/
	isAttached() {
		return wasm.lorolist_isAttached(this.__wbg_ptr) !== 0;
	}
	/**
	* Get the attached container associated with this.
	*
	* Returns an attached `Container` that equals to this or created by this, otherwise `undefined`.
	* @returns {LoroList | undefined}
	*/
	getAttached() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorolist_getAttached(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* @param {Container} child
	* @returns {Container}
	*/
	pushContainer(child) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorolist_pushContainer(retptr, this.__wbg_ptr, addHeapObject(child));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the deep value of the elements in the range `[start, end)`.
	*
	* Each child container in the range is recursively resolved to its deep
	* value. Negative bounds are clamped to 0 and out-of-range bounds are
	* clamped to the list length; an empty or inverted range returns `[]`.
	*
	* @example
	* ```ts
	* import { LoroDoc, LoroText } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getList("list");
	* list.insert(0, 100);
	* const text = list.insertContainer(1, new LoroText());
	* text.insert(0, "Hello");
	* console.log(list.getRangeValue(0, 2));  // [100, "Hello"]
	* ```
	* @param {number} start
	* @param {number} end
	* @returns {any}
	*/
	getRangeValue(start, end) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorolist_getRangeValue(retptr, this.__wbg_ptr, start, end);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Insert a container at the index.
	*
	* @example
	* ```ts
	* import { LoroDoc, LoroText } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getList("list");
	* list.insert(0, 100);
	* const text = list.insertContainer(1, new LoroText());
	* text.insert(0, "Hello");
	* console.log(list.toJSON());  // [100, "Hello"];
	* ```
	* @param {number} index
	* @param {Container} child
	* @returns {Container}
	*/
	insertContainer(index, child) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorolist_insertContainer(retptr, this.__wbg_ptr, index, addHeapObject(child));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the shallow value of the list.
	*
	* Unlike `toJSON()` which recursively resolves all containers to their values,
	* `getShallowValue()` returns container IDs as strings for any nested containers.
	*
	* ```js
	* const doc = new LoroDoc();
	* doc.setPeerId("1");
	* const list = doc.getList("list");
	* list.insert(0, 1);
	* list.insert(1, "two");
	* const subList = list.insertContainer(2, new LoroList());
	* subList.insert(0, "sub");
	* list.getShallowValue(); // [1, "two", "cid:2@1:List"]
	* list.toJSON(); // [1, "two", ["sub"]]
	* ```
	* @returns {Value[]}
	*/
	getShallowValue() {
		return takeObject(wasm.lorolist_getShallowValue(this.__wbg_ptr));
	}
	/**
	* Get the deep value of the list with its container id.
	*
	* The result is a `{ cid, value }` object, where `cid` is the container id
	* string (the same as `list.id`) and `value` is the deep value of the
	* list. Child containers inside `value` are recursively replaced by their
	* own `{ cid, value }` nodes. This is the same node shape that
	* `LoroDoc.getDeepValueWithID()` emits for every container.
	*
	* @example
	* ```ts
	* import { LoroDoc, LoroText } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getList("list");
	* list.insert(0, 100);
	* const text = list.insertContainer(1, new LoroText());
	* text.insert(0, "Hello");
	* console.log(list.getDeepValueWithID());
	* // { cid: "cid:root-list:List",
	* //   value: [100, { cid: "cid:0@1:Text", value: "Hello" }] }
	* ```
	* @returns {any}
	*/
	getDeepValueWithID() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorolist_getDeepValueWithID(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the deep value of the elements in the range `[start, end)`, with
	* container ids.
	*
	* Each child container in the range is recursively replaced by its own
	* `{ cid, value }` node. Negative bounds are clamped to 0 and
	* out-of-range bounds are clamped to the list length; an empty or
	* inverted range returns `[]`.
	*
	* @example
	* ```ts
	* import { LoroDoc, LoroText } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getList("list");
	* list.insert(0, 100);
	* const text = list.insertContainer(1, new LoroText());
	* text.insert(0, "Hello");
	* console.log(list.getRangeDeepValueWithID(0, 2));
	* // [100, { cid: "cid:0@1:Text", value: "Hello" }]
	* ```
	* @param {number} start
	* @param {number} end
	* @returns {any}
	*/
	getRangeDeepValueWithID(start, end) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorolist_getRangeDeepValueWithID(retptr, this.__wbg_ptr, start, end);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the id of this container.
	* @returns {ContainerID}
	*/
	get id() {
		return takeObject(wasm.lorolist_id(this.__wbg_ptr));
	}
	/**
	* Get the value at the index. If the value is a container, the corresponding handler will be returned.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getList("list");
	* list.insert(0, 100);
	* console.log(list.get(0));  // 100
	* console.log(list.get(1));  // undefined
	* ```
	* @param {number} index
	* @returns {Value | Container | undefined}
	*/
	get(index) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorolist_get(retptr, this.__wbg_ptr, index);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Create a new detached LoroList (not attached to any LoroDoc).
	*
	* The edits on a detached container will not be persisted.
	* To attach the container to the document, please insert it into an attached container.
	*/
	constructor() {
		const ret = wasm.lorolist_new();
		this.__wbg_ptr = ret >>> 0;
		LoroListFinalization.register(this, this.__wbg_ptr, this);
		return this;
	}
	/**
	* Pop a value from the end of the list.
	* @returns {Value | undefined}
	*/
	pop() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorolist_pop(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* "List"
	* @returns {'List'}
	*/
	kind() {
		return takeObject(wasm.lorolist_kind(this.__wbg_ptr));
	}
	/**
	* Push a value to the end of the list.
	* @param {Value} value
	*/
	push(value) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorolist_push(retptr, this.__wbg_ptr, addHeapObject(value));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Delete all elements in the list.
	*/
	clear() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorolist_clear(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Delete elements from index to index + len.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getList("list");
	* list.insert(0, 100);
	* list.delete(0, 1);
	* console.log(list.value);  // []
	* ```
	* @param {number} index
	* @param {number} len
	*/
	delete(index, len) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorolist_delete(retptr, this.__wbg_ptr, index, len);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Insert a value at index.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getList("list");
	* list.insert(0, 100);
	* list.insert(1, "foo");
	* list.insert(2, true);
	* console.log(list.value);  // [100, "foo", true];
	* ```
	* @param {number} index
	* @param {Value} value
	*/
	insert(index, value) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorolist_insert(retptr, this.__wbg_ptr, index, addHeapObject(value));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the length of list.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getList("list");
	* list.insert(0, 100);
	* list.insert(1, "foo");
	* list.insert(2, true);
	* console.log(list.length);  // 3
	* ```
	* @returns {number}
	*/
	get length() {
		return wasm.lorolist_length(this.__wbg_ptr) >>> 0;
	}
	/**
	* Get the parent container.
	*
	* - The parent container of the root tree is `undefined`.
	* - The object returned is a new js object each time because it need to cross
	*   the WASM boundary.
	* @returns {Container | undefined}
	*/
	parent() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorolist_parent(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* @param {number} pos
	* @returns {{ peer: PeerID, counter: number } | undefined}
	*/
	getIdAt(pos) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorolist_getIdAt(retptr, this.__wbg_ptr, pos);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get elements of the list. If the type of a element is a container, it will be
	* resolved recursively.
	*
	* @example
	* ```ts
	* import { LoroDoc, LoroText } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getList("list");
	* list.insert(0, 100);
	* const text = list.insertContainer(1, new LoroText());
	* text.insert(0, "Hello");
	* console.log(list.toJSON());  // [100, "Hello"];
	* ```
	* @returns {any}
	*/
	toJSON() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorolist_toJSON(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get elements of the list. If the value is a child container, the corresponding
	* `Container` will be returned.
	*
	* @example
	* ```ts
	* import { LoroDoc, LoroText } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getList("list");
	* list.insert(0, 100);
	* list.insert(1, "foo");
	* list.insert(2, true);
	* list.insertContainer(3, new LoroText());
	* console.log(list.value);  // [100, "foo", true, LoroText];
	* ```
	* @returns {(Value | Container)[]}
	*/
	toArray() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorolist_toArray(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			var r2 = getDataViewMemory0().getInt32(retptr + 8, true);
			if (getDataViewMemory0().getInt32(retptr + 12, true)) throw takeObject(r2);
			var v1 = getArrayJsValueFromWasm0(r0, r1).slice();
			wasm.__wbindgen_free(r0, r1 * 4, 4);
			return v1;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the cursor at the position.
	*
	* - The first argument is the position .
	* - The second argument is the side: `-1` for left, `0` for middle, `1` for right.
	* @param {number} pos
	* @param {Side} side
	* @returns {Cursor | undefined}
	*/
	getCursor(pos, side) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorolist_getCursor(retptr, this.__wbg_ptr, pos, addHeapObject(side));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return r0 === 0 ? void 0 : Cursor.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Check if the container is deleted
	* @returns {boolean}
	*/
	isDeleted() {
		return wasm.lorolist_isDeleted(this.__wbg_ptr) !== 0;
	}
	/**
	* Subscribe to the changes of the list.
	*
	* Returns a subscription callback, which can be used to unsubscribe.
	*
	* The events will be emitted after a transaction is committed. A transaction is committed when:
	*
	* - `doc.commit()` is called.
	* - `doc.export(mode)` is called.
	* - `doc.import(data)` is called.
	* - `doc.checkout(version)` is called.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getList("list");
	* list.subscribe((event)=>{
	*     console.log(event);
	* });
	* list.insert(0, 100);
	* doc.commit();
	* ```
	* @param {Function} f
	* @returns {any}
	*/
	subscribe(f) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorolist_subscribe(retptr, this.__wbg_ptr, addHeapObject(f));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Convert this attached container and all descendants to an independent tree.
	* Text format applies recursively. Does not commit; throws for detached
	* containers, unsupported types, invalid options, or nesting above 256.
	* @param {ContainerTreeOptions | null} [opts]
	* @returns {ContainerNode}
	*/
	toContainerTree(opts) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorolist_toContainerTree(retptr, this.__wbg_ptr, isLikeNone(opts) ? 0 : addHeapObject(opts));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Read [start,end), clamped to list length. Inverted bounds return no items.
	* Returns actual start, totalLength and items; this is not a complete container.
	* Only selected descendants are traversed; parent shallow list access is O(N).
	* @param {number} start
	* @param {number} end
	* @param {ContainerTreeOptions | null} [opts]
	* @returns {ContainerTreeSlice}
	*/
	toContainerTreeSlice(start, end, opts) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorolist_toContainerTreeSlice(retptr, this.__wbg_ptr, start, end, isLikeNone(opts) ? 0 : addHeapObject(opts));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
};
var LoroMapFinalization = typeof FinalizationRegistry === "undefined" ? {
	register: () => {},
	unregister: () => {}
} : new FinalizationRegistry((ptr) => wasm.__wbg_loromap_free(ptr >>> 0, 1));
/**
* The handler of a map container.
*
* Learn more at https://loro.dev/docs/tutorial/map
*
* ## Mergeable child containers
*
* `ensureMergeable*` methods create deterministic child containers under a map
* key. If two peers independently call the same method with the same parent
* map, key, and container type, they get the same child container id and their
* subsequent edits merge in that child.
*
* Loro activates a mergeable child by writing a specially constructed binary
* marker value into the parent map slot. String values do not activate
* mergeable children. If the key already holds a non-mergeable value,
* `ensureMergeable*` returns an error and leaves the value unchanged.
* Calling `ensureMergeable*` with a different container type at an existing
* mergeable key is a deliberate kind change: the map slot activates the new
* type, while the state of the other mergeable child remains preserved under
* its deterministic id.
*
* Deleting the map key clears the ref and hides the mergeable child, but the
* child's state is preserved. Calling the same `ensureMergeable*` method again
* writes the ref back and resurfaces the preserved state.
*/
var LoroMap = class LoroMap {
	static __wrap(ptr) {
		ptr = ptr >>> 0;
		const obj = Object.create(LoroMap.prototype);
		obj.__wbg_ptr = ptr;
		LoroMapFinalization.register(obj, obj.__wbg_ptr, obj);
		return obj;
	}
	__destroy_into_raw() {
		const ptr = this.__wbg_ptr;
		this.__wbg_ptr = 0;
		LoroMapFinalization.unregister(this);
		return ptr;
	}
	free() {
		const ptr = this.__destroy_into_raw();
		wasm.__wbg_loromap_free(ptr, 0);
	}
	/**
	* Whether the container is attached to a document.
	*
	* If it's detached, the operations on the container will not be persisted.
	* @returns {boolean}
	*/
	isAttached() {
		return wasm.loromap_isAttached(this.__wbg_ptr) !== 0;
	}
	/**
	* Get the attached container associated with this.
	*
	* Returns an attached `Container` that equals to this or created by this, otherwise `undefined`.
	* @returns {LoroMap | undefined}
	*/
	getAttached() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromap_getAttached(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the peer id of the last editor on the given entry
	* @param {string} key
	* @returns {PeerID | undefined}
	*/
	getLastEditor(key) {
		const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
		const len0 = WASM_VECTOR_LEN;
		return takeObject(wasm.loromap_getLastEditor(this.__wbg_ptr, ptr0, len0));
	}
	/**
	* Set the key with a regular child container.
	*
	* The inserted child receives a regular op-created container id. Use this
	* for replacement semantics or when each creation should produce a distinct
	* child. Use `ensureMergeable*` when peers may lazily initialize the same
	* logical child under a map key.
	*
	* @example
	* ```ts
	* import { LoroDoc, LoroText, LoroList } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const map = doc.getMap("map");
	* map.set("foo", "bar");
	* const text = map.setContainer("text", new LoroText());
	* const list = map.setContainer("list", new LoroList());
	* ```
	* @param {string} key
	* @param {Container} child
	* @returns {Container}
	*/
	setContainer(key, child) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.loromap_setContainer(retptr, this.__wbg_ptr, ptr0, len0, addHeapObject(child));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the shallow value of the map.
	*
	* Unlike `toJSON()` which recursively resolves all containers to their values,
	* `getShallowValue()` returns container IDs as strings for any nested containers.
	*
	* @example
	* ```ts
	* import { LoroDoc, LoroText } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* doc.setPeerId("1");
	* const map = doc.getMap("map");
	* map.set("key", "value");
	* const subText = map.setContainer("text", new LoroText());
	* subText.insert(0, "Hello");
	*
	* // Get shallow value - nested containers are represented by their IDs
	* console.log(map.getShallowValue());
	* // Output: { key: "value", text: "cid:1@1:Text" }
	*
	* // Get full value with nested containers resolved by `toJSON()`
	* console.log(map.toJSON());
	* // Output: { key: "value", text: "Hello" }
	* ```
	* @returns {Record<string, Value>}
	*/
	getShallowValue() {
		return takeObject(wasm.loromap_getShallowValue(this.__wbg_ptr));
	}
	/**
	* Ensure a mergeable Map exists under the given key and return it.
	*
	* If the map is detached, or if the key already holds a non-mergeable
	* value, this throws and leaves the value unchanged.
	*
	* Prefer to avoid very deep mergeable-map chains: mergeable cids encode
	* their flattened logical path, so cid size still grows with depth and
	* rides through every op/snapshot reference to it.
	* @param {string} key
	* @returns {LoroMap}
	*/
	ensureMergeableMap(key) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.loromap_ensureMergeableMap(retptr, this.__wbg_ptr, ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return LoroMap.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Ensure a mergeable List exists under the given key and return it.
	*
	* If the map is detached, or if the key already holds a non-mergeable
	* value, this throws and leaves the value unchanged.
	* @param {string} key
	* @returns {LoroList}
	*/
	ensureMergeableList(key) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.loromap_ensureMergeableList(retptr, this.__wbg_ptr, ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return LoroList.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Ensure a mergeable Text exists under the given key and return it.
	*
	* If the map is detached, or if the key already holds a non-mergeable
	* value, this throws and leaves the value unchanged.
	* @param {string} key
	* @returns {LoroText}
	*/
	ensureMergeableText(key) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.loromap_ensureMergeableText(retptr, this.__wbg_ptr, ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return LoroText.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Ensure a mergeable Tree exists under the given key and return it.
	*
	* If the map is detached, or if the key already holds a non-mergeable
	* value, this throws and leaves the value unchanged.
	* @param {string} key
	* @returns {LoroTree}
	*/
	ensureMergeableTree(key) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.loromap_ensureMergeableTree(retptr, this.__wbg_ptr, ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return LoroTree.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the deep value of the map with its container id.
	*
	* The result is a `{ cid, value }` object, where `cid` is the container id
	* string (the same as `map.id`) and `value` is the deep value of the map.
	* Child containers inside `value` are recursively replaced by their own
	* `{ cid, value }` nodes. This is the same node shape that
	* `LoroDoc.getDeepValueWithID()` emits for every container.
	*
	* @example
	* ```ts
	* import { LoroDoc, LoroText } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const map = doc.getMap("map");
	* map.set("foo", "bar");
	* const text = map.setContainer("text", new LoroText());
	* text.insert(0, "Hello");
	* console.log(map.getDeepValueWithID());
	* // { cid: "cid:root-map:Map",
	* //   value: { foo: "bar", text: { cid: "cid:0@1:Text", value: "Hello" } } }
	* ```
	* @returns {any}
	*/
	getDeepValueWithID() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromap_getDeepValueWithID(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get or create a regular child container at the given key.
	*
	* @deprecated Use `ensureMergeable*` for lazy map-key child creation. This
	* method creates regular op-id children, so concurrent first creation at
	* the same key can fork child state and leave one branch hidden by map
	* conflict resolution. Use `setContainer` for regular replacement/attach
	* semantics.
	*
	* If the key is empty or `null`, this creates a regular child container.
	* If the key already holds a child of the same type, it returns that child.
	* If the key holds a scalar or a child of another type, it throws.
	*
	* @example
	* ```ts
	* import { LoroDoc, LoroText } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const map = doc.getMap("map");
	* const text = map.getOrCreateContainer("text", new LoroText());
	* text.insert(0, "legacy regular child");
	* ```
	* @param {string} key
	* @param {Container} child
	* @returns {Container}
	*/
	getOrCreateContainer(key, child) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.loromap_getOrCreateContainer(retptr, this.__wbg_ptr, ptr0, len0, addHeapObject(child));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Ensure a mergeable Counter exists under the given key and return it.
	*
	* If the map is detached, or if the key already holds a non-mergeable
	* value, this throws and leaves the value unchanged.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const counter = doc.getMap("state").ensureMergeableCounter("revision");
	* counter.increment(1);
	* ```
	* @param {string} key
	* @returns {LoroCounter}
	*/
	ensureMergeableCounter(key) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.loromap_ensureMergeableCounter(retptr, this.__wbg_ptr, ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return LoroCounter.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Ensure a mergeable MovableList exists under the given key and return it.
	*
	* If the map is detached, or if the key already holds a non-mergeable
	* value, this throws and leaves the value unchanged.
	* @param {string} key
	* @returns {LoroMovableList}
	*/
	ensureMergeableMovableList(key) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.loromap_ensureMergeableMovableList(retptr, this.__wbg_ptr, ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return LoroMovableList.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* The container id of this handler.
	* @returns {ContainerID}
	*/
	get id() {
		return takeObject(wasm.loromap_id(this.__wbg_ptr));
	}
	/**
	* Get the value of the key. If the value is a child container, the corresponding
	* `Container` will be returned.
	*
	* The object/value returned is a new js object/value each time because it need to cross
	* the WASM boundary.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const map = doc.getMap("map");
	* map.set("foo", "bar");
	* const bar = map.get("foo");
	* ```
	* @param {string} key
	* @returns {Value | Container | undefined}
	*/
	get(key) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.loromap_get(retptr, this.__wbg_ptr, ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Create a new detached LoroMap (not attached to any LoroDoc).
	*
	* The edits on a detached container will not be persisted.
	* To attach the container to the document, please insert it into an attached container.
	*/
	constructor() {
		const ret = wasm.loromap_new();
		this.__wbg_ptr = ret >>> 0;
		LoroMapFinalization.register(this, this.__wbg_ptr, this);
		return this;
	}
	/**
	* Get the keys of the map.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const map = doc.getMap("map");
	* map.set("foo", "bar");
	* map.set("baz", "bar");
	* const keys = map.keys(); // ["foo", "baz"]
	* ```
	* @returns {any[]}
	*/
	keys() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromap_keys(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			var v1 = getArrayJsValueFromWasm0(r0, r1).slice();
			wasm.__wbindgen_free(r0, r1 * 4, 4);
			return v1;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* "Map"
	* @returns {'Map'}
	*/
	kind() {
		return takeObject(wasm.loromap_kind(this.__wbg_ptr));
	}
	/**
	* Get the size of the map.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const map = doc.getMap("map");
	* map.set("foo", "bar");
	* console.log(map.size);   // 1
	* ```
	* @returns {number}
	*/
	get size() {
		return wasm.loromap_size(this.__wbg_ptr) >>> 0;
	}
	/**
	* Delete all key-value pairs in the map.
	*/
	clear() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromap_clear(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Remove the key from the map.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const map = doc.getMap("map");
	* map.set("foo", "bar");
	* map.delete("foo");
	* ```
	* @param {string} key
	*/
	delete(key) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.loromap_delete(retptr, this.__wbg_ptr, ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Set the key with the value.
	*
	* If the value of the key is exist, the old value will be updated.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const map = doc.getMap("map");
	* map.set("foo", "bar");
	* map.set("foo", "baz");
	* ```
	* @param {string} key
	* @param {Value} value
	*/
	set(key, value) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.loromap_set(retptr, this.__wbg_ptr, ptr0, len0, addHeapObject(value));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the parent container.
	*
	* - The parent container of the root tree is `undefined`.
	* - The object returned is a new js object each time because it need to cross
	*   the WASM boundary.
	* @returns {Container | undefined}
	*/
	parent() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromap_parent(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the values of the map. If the value is a child container, the corresponding
	* `Container` will be returned.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const map = doc.getMap("map");
	* map.set("foo", "bar");
	* map.set("baz", "bar");
	* const values = map.values(); // ["bar", "bar"]
	* ```
	* @returns {any[]}
	*/
	values() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromap_values(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			var r2 = getDataViewMemory0().getInt32(retptr + 8, true);
			if (getDataViewMemory0().getInt32(retptr + 12, true)) throw takeObject(r2);
			var v1 = getArrayJsValueFromWasm0(r0, r1).slice();
			wasm.__wbindgen_free(r0, r1 * 4, 4);
			return v1;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the entries of the map. If the value is a child container, the corresponding
	* `Container` will be returned.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const map = doc.getMap("map");
	* map.set("foo", "bar");
	* map.set("baz", "bar");
	* const entries = map.entries(); // [["foo", "bar"], ["baz", "bar"]]
	* ```
	* @returns {([string, Value | Container])[]}
	*/
	entries() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromap_entries(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			var r2 = getDataViewMemory0().getInt32(retptr + 8, true);
			if (getDataViewMemory0().getInt32(retptr + 12, true)) throw takeObject(r2);
			var v1 = getArrayJsValueFromWasm0(r0, r1).slice();
			wasm.__wbindgen_free(r0, r1 * 4, 4);
			return v1;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the keys and the values. If the type of value is a child container,
	* it will be resolved recursively.
	*
	* @example
	* ```ts
	* import { LoroDoc, LoroText } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const map = doc.getMap("map");
	* map.set("foo", "bar");
	* const text = map.setContainer("text", new LoroText());
	* text.insert(0, "Hello");
	* console.log(map.toJSON());  // {"foo": "bar", "text": "Hello"}
	* ```
	* @returns {any}
	*/
	toJSON() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromap_toJSON(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Check if the container is deleted
	* @returns {boolean}
	*/
	isDeleted() {
		return wasm.loromap_isDeleted(this.__wbg_ptr) !== 0;
	}
	/**
	* Subscribe to the changes of the map.
	*
	* Returns a subscription callback, which can be used to unsubscribe.
	*
	* The events will be emitted after a transaction is committed. A transaction is committed when:
	*
	* - `doc.commit()` is called.
	* - `doc.export(mode)` is called.
	* - `doc.import(data)` is called.
	* - `doc.checkout(version)` is called.
	*
	* @param {Listener} f - Event listener
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const map = doc.getMap("map");
	* map.subscribe((event)=>{
	*     console.log(event);
	* });
	* map.set("foo", "bar");
	* doc.commit();
	* ```
	* @param {Function} f
	* @returns {any}
	*/
	subscribe(f) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromap_subscribe(retptr, this.__wbg_ptr, addHeapObject(f));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Convert this attached container and all descendants to an independent tree.
	* Text format applies recursively. Does not commit; throws for detached
	* containers, unsupported types, invalid options, or nesting above 256.
	* @param {ContainerTreeOptions | null} [opts]
	* @returns {ContainerNode}
	*/
	toContainerTree(opts) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromap_toContainerTree(retptr, this.__wbg_ptr, isLikeNone(opts) ? 0 : addHeapObject(opts));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
};
var LoroMovableListFinalization = typeof FinalizationRegistry === "undefined" ? {
	register: () => {},
	unregister: () => {}
} : new FinalizationRegistry((ptr) => wasm.__wbg_loromovablelist_free(ptr >>> 0, 1));
/**
* The handler of a list container.
*
* Learn more at https://loro.dev/docs/tutorial/list
*/
var LoroMovableList = class LoroMovableList {
	static __wrap(ptr) {
		ptr = ptr >>> 0;
		const obj = Object.create(LoroMovableList.prototype);
		obj.__wbg_ptr = ptr;
		LoroMovableListFinalization.register(obj, obj.__wbg_ptr, obj);
		return obj;
	}
	__destroy_into_raw() {
		const ptr = this.__wbg_ptr;
		this.__wbg_ptr = 0;
		LoroMovableListFinalization.unregister(this);
		return ptr;
	}
	free() {
		const ptr = this.__destroy_into_raw();
		wasm.__wbg_loromovablelist_free(ptr, 0);
	}
	/**
	* Element ids of the values visible in the current state, in user order.
	*
	* `getElemIds()[i]` is `getElemIdAt(i)`. A detached container returns
	* `[]`. These are element ids, not the slot ids `getCursor` anchors or
	* `LoroList.getIdAt` returns.
	* @returns {ElemId[]}
	*/
	getElemIds() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_getElemIds(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Id of the element visible at `pos`.
	*
	* The id is assigned when the element is inserted (`{ peer, lamport }`).
	* `move` and `set` do not change it.
	*
	* This is not the slot id a cursor anchors. `getCursor` anchors the list
	* item at a position (`{ peer, counter }`), which is what
	* `LoroList.getIdAt` returns. A move allocates a new list item and leaves
	* this element id in place.
	*
	* The ids are those of the elements visible in the current document
	* state: after `checkout`, while the document is detached, and after
	* importing a shallow snapshot. A container that is not attached to a
	* document has no element ids. An index past the end returns `undefined`.
	* This does not throw for an out-of-range index.
	* @param {number} pos
	* @returns {ElemId | undefined}
	*/
	getElemIdAt(pos) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_getElemIdAt(retptr, this.__wbg_ptr, pos);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Whether the container is attached to a document.
	*
	* If it's detached, the operations on the container will not be persisted.
	* @returns {boolean}
	*/
	isAttached() {
		return wasm.loromovablelist_isAttached(this.__wbg_ptr) !== 0;
	}
	/**
	* Get the creator of the list item at the given position.
	* @param {number} pos
	* @returns {PeerID | undefined}
	*/
	getCreatorAt(pos) {
		return takeObject(wasm.loromovablelist_getCreatorAt(this.__wbg_ptr, pos));
	}
	/**
	* Get the attached container associated with this.
	*
	* Returns an attached `Container` that equals to this or created by this, otherwise `undefined`.
	* @returns {LoroList | undefined}
	*/
	getAttached() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_getAttached(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Set the container at the given position.
	* @param {number} pos
	* @param {Container} child
	* @returns {Container}
	*/
	setContainer(pos, child) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_setContainer(retptr, this.__wbg_ptr, pos, addHeapObject(child));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the last mover of the list item at the given position.
	* @param {number} pos
	* @returns {PeerID | undefined}
	*/
	getLastMoverAt(pos) {
		return takeObject(wasm.loromovablelist_getLastMoverAt(this.__wbg_ptr, pos));
	}
	/**
	* Push a container to the end of the list.
	* @param {Container} child
	* @returns {Container}
	*/
	pushContainer(child) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_pushContainer(retptr, this.__wbg_ptr, addHeapObject(child));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the last editor of the list item at the given position.
	* @param {number} pos
	* @returns {PeerID | undefined}
	*/
	getLastEditorAt(pos) {
		return takeObject(wasm.loromovablelist_getLastEditorAt(this.__wbg_ptr, pos));
	}
	/**
	* Get the deep value of the elements in the range `[start, end)`.
	*
	* Each child container in the range is recursively resolved to its deep
	* value. Negative bounds are clamped to 0 and out-of-range bounds are
	* clamped to the list length; an empty or inverted range returns `[]`.
	*
	* @example
	* ```ts
	* import { LoroDoc, LoroText } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getMovableList("list");
	* list.insert(0, 100);
	* const text = list.insertContainer(1, new LoroText());
	* text.insert(0, "Hello");
	* console.log(list.getRangeValue(0, 2));  // [100, "Hello"]
	* ```
	* @param {number} start
	* @param {number} end
	* @returns {any}
	*/
	getRangeValue(start, end) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_getRangeValue(retptr, this.__wbg_ptr, start, end);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* User index of the visible element `id`, or `undefined` when this state
	* does not contain it.
	*
	* `id` is an element id (`{ peer, lamport }`), not the slot id from
	* `getCursor` or `LoroList.getIdAt`. An unknown id and the id of an
	* element deleted at this version return `undefined`. A malformed id
	* throws a readable error.
	* @param {ElemId} id
	* @returns {number | undefined}
	*/
	getIndexOfElemId(id) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_getIndexOfElemId(retptr, this.__wbg_ptr, addHeapObject(id));
			var r0 = getDataViewMemory0().getFloat64(retptr + 0, true);
			var r2 = getDataViewMemory0().getInt32(retptr + 8, true);
			if (getDataViewMemory0().getInt32(retptr + 12, true)) throw takeObject(r2);
			return r0 === 4294967297 ? void 0 : r0;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Insert a container at the index.
	*
	* @example
	* ```ts
	* import { LoroDoc, LoroText } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getList("list");
	* list.insert(0, 100);
	* const text = list.insertContainer(1, new LoroText());
	* text.insert(0, "Hello");
	* console.log(list.toJSON());  // [100, "Hello"];
	* ```
	* @param {number} index
	* @param {Container} child
	* @returns {Container}
	*/
	insertContainer(index, child) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_insertContainer(retptr, this.__wbg_ptr, index, addHeapObject(child));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the shallow value of the movable list.
	*
	* Unlike `toJSON()` which recursively resolves all containers to their values,
	* `getShallowValue()` returns container IDs as strings for any nested containers.
	*
	* ```js
	* const doc = new LoroDoc();
	* doc.setPeerId("1");
	* const list = doc.getMovableList("list");
	* list.insert(0, 1);
	* list.insert(1, "two");
	* const subList = list.insertContainer(2, new LoroList());
	* subList.insert(0, "sub");
	* list.getShallowValue(); // [1, "two", "cid:2@1:List"]
	* list.toJSON(); // [1, "two", ["sub"]]
	* ```
	* @returns {Value[]}
	*/
	getShallowValue() {
		return takeObject(wasm.loromovablelist_getShallowValue(this.__wbg_ptr));
	}
	/**
	* Get the deep value of the movable list with its container id.
	*
	* The result is a `{ cid, value }` object, where `cid` is the container id
	* string (the same as `list.id`) and `value` is the deep value of the
	* list. Child containers inside `value` are recursively replaced by their
	* own `{ cid, value }` nodes. This is the same node shape that
	* `LoroDoc.getDeepValueWithID()` emits for every container.
	*
	* @example
	* ```ts
	* import { LoroDoc, LoroText } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getMovableList("list");
	* list.insert(0, 100);
	* const text = list.insertContainer(1, new LoroText());
	* text.insert(0, "Hello");
	* console.log(list.getDeepValueWithID());
	* // { cid: "cid:root-list:MovableList",
	* //   value: [100, { cid: "cid:0@1:Text", value: "Hello" }] }
	* ```
	* @returns {any}
	*/
	getDeepValueWithID() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_getDeepValueWithID(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the deep value of the elements in the range `[start, end)`, with
	* container ids.
	*
	* Each child container in the range is recursively replaced by its own
	* `{ cid, value }` node. Negative bounds are clamped to 0 and
	* out-of-range bounds are clamped to the list length; an empty or
	* inverted range returns `[]`.
	*
	* @example
	* ```ts
	* import { LoroDoc, LoroText } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getMovableList("list");
	* list.insert(0, 100);
	* const text = list.insertContainer(1, new LoroText());
	* text.insert(0, "Hello");
	* console.log(list.getRangeDeepValueWithID(0, 2));
	* // [100, { cid: "cid:0@1:Text", value: "Hello" }]
	* ```
	* @param {number} start
	* @param {number} end
	* @returns {any}
	*/
	getRangeDeepValueWithID(start, end) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_getRangeDeepValueWithID(retptr, this.__wbg_ptr, start, end);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the id of this container.
	* @returns {ContainerID}
	*/
	get id() {
		return takeObject(wasm.loromovablelist_id(this.__wbg_ptr));
	}
	/**
	* Get the value at the index. If the value is a container, the corresponding handler will be returned.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getList("list");
	* list.insert(0, 100);
	* console.log(list.get(0));  // 100
	* console.log(list.get(1));  // undefined
	* ```
	* @param {number} index
	* @returns {Value | Container | undefined}
	*/
	get(index) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_get(retptr, this.__wbg_ptr, index);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Move the element from `from` to `to`.
	*
	* The new position of the element will be `to`.
	* Move the element from `from` to `to`.
	*
	* The new position of the element will be `to`. This method is optimized to prevent redundant
	* operations that might occur with a naive remove and insert approach. Specifically, it avoids
	* creating surplus values in the list, unlike a delete followed by an insert, which can lead to
	* additional values in cases of concurrent edits. This ensures more efficient and accurate
	* operations in a MovableList.
	* @param {number} from
	* @param {number} to
	*/
	move(from, to) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_move(retptr, this.__wbg_ptr, from, to);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Create a new detached LoroMovableList (not attached to any LoroDoc).
	*
	* The edits on a detached container will not be persisted.
	* To attach the container to the document, please insert it into an attached container.
	*/
	constructor() {
		const ret = wasm.loromovablelist_new();
		this.__wbg_ptr = ret >>> 0;
		LoroMovableListFinalization.register(this, this.__wbg_ptr, this);
		return this;
	}
	/**
	* Pop a value from the end of the list.
	* @returns {Value | undefined}
	*/
	pop() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_pop(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Set the value at the given position.
	*
	* It's different from `delete` + `insert` that it will replace the value at the position.
	*
	* For example, if you have a list `[1, 2, 3]`, and you call `set(1, 100)`, the list will be `[1, 100, 3]`.
	* If concurrently someone call `set(1, 200)`, the list will be `[1, 200, 3]` or `[1, 100, 3]`.
	*
	* But if you use `delete` + `insert` to simulate the set operation, they may create redundant operations
	* and the final result will be `[1, 100, 200, 3]` or `[1, 200, 100, 3]`.
	* @param {number} pos
	* @param {Value} value
	*/
	set(pos, value) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_set(retptr, this.__wbg_ptr, pos, addHeapObject(value));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* "MovableList"
	* @returns {'MovableList'}
	*/
	kind() {
		return takeObject(wasm.loromovablelist_kind(this.__wbg_ptr));
	}
	/**
	* Push a value to the end of the list.
	* @param {Value} value
	*/
	push(value) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_push(retptr, this.__wbg_ptr, addHeapObject(value));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Delete all elements in the list.
	*/
	clear() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_clear(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Delete elements from index to index + len.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getList("list");
	* list.insert(0, 100);
	* list.delete(0, 1);
	* console.log(list.value);  // []
	* ```
	* @param {number} index
	* @param {number} len
	*/
	delete(index, len) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_delete(retptr, this.__wbg_ptr, index, len);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Insert a value at index.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getList("list");
	* list.insert(0, 100);
	* list.insert(1, "foo");
	* list.insert(2, true);
	* console.log(list.value);  // [100, "foo", true];
	* ```
	* @param {number} index
	* @param {Value} value
	*/
	insert(index, value) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_insert(retptr, this.__wbg_ptr, index, addHeapObject(value));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the length of list.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getList("list");
	* list.insert(0, 100);
	* list.insert(1, "foo");
	* list.insert(2, true);
	* console.log(list.length);  // 3
	* ```
	* @returns {number}
	*/
	get length() {
		return wasm.loromovablelist_length(this.__wbg_ptr) >>> 0;
	}
	/**
	* Get the parent container.
	*
	* - The parent container of the root tree is `undefined`.
	* - The object returned is a new js object each time because it need to cross
	*   the WASM boundary.
	* @returns {Container | undefined}
	*/
	parent() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_parent(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get elements of the list. If the type of a element is a container, it will be
	* resolved recursively.
	*
	* @example
	* ```ts
	* import { LoroDoc, LoroText } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getList("list");
	* list.insert(0, 100);
	* const text = list.insertContainer(1, new LoroText());
	* text.insert(0, "Hello");
	* console.log(list.toJSON());  // [100, "Hello"];
	* ```
	* @returns {any}
	*/
	toJSON() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_toJSON(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get elements of the list. If the value is a child container, the corresponding
	* `Container` will be returned.
	*
	* @example
	* ```ts
	* import { LoroDoc, LoroText } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getList("list");
	* list.insert(0, 100);
	* list.insert(1, "foo");
	* list.insert(2, true);
	* list.insertContainer(3, new LoroText());
	* console.log(list.value);  // [100, "foo", true, LoroText];
	* ```
	* @returns {(Value | Container)[]}
	*/
	toArray() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_toArray(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			var r2 = getDataViewMemory0().getInt32(retptr + 8, true);
			if (getDataViewMemory0().getInt32(retptr + 12, true)) throw takeObject(r2);
			var v1 = getArrayJsValueFromWasm0(r0, r1).slice();
			wasm.__wbindgen_free(r0, r1 * 4, 4);
			return v1;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the cursor of the container.
	* @param {number} pos
	* @param {Side} side
	* @returns {Cursor | undefined}
	*/
	getCursor(pos, side) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_getCursor(retptr, this.__wbg_ptr, pos, addHeapObject(side));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return r0 === 0 ? void 0 : Cursor.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Check if the container is deleted
	* @returns {boolean}
	*/
	isDeleted() {
		return wasm.loromovablelist_isDeleted(this.__wbg_ptr) !== 0;
	}
	/**
	* Subscribe to the changes of the list.
	*
	* Returns a subscription callback, which can be used to unsubscribe.
	*
	* The events will be emitted after a transaction is committed. A transaction is committed when:
	*
	* - `doc.commit()` is called.
	* - `doc.export(mode)` is called.
	* - `doc.import(data)` is called.
	* - `doc.checkout(version)` is called.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const list = doc.getList("list");
	* list.subscribe((event)=>{
	*     console.log(event);
	* });
	* list.insert(0, 100);
	* doc.commit();
	* ```
	* @param {Function} f
	* @returns {any}
	*/
	subscribe(f) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_subscribe(retptr, this.__wbg_ptr, addHeapObject(f));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Convert this attached container and all descendants to an independent tree.
	* Text format applies recursively. Does not commit; throws for detached
	* containers, unsupported types, invalid options, or nesting above 256.
	* @param {ContainerTreeOptions | null} [opts]
	* @returns {ContainerNode}
	*/
	toContainerTree(opts) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_toContainerTree(retptr, this.__wbg_ptr, isLikeNone(opts) ? 0 : addHeapObject(opts));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Read [start,end), clamped to list length. Inverted bounds return no items.
	* Returns actual start, totalLength and items; this is not a complete container.
	* Only selected descendants are traversed; parent shallow list access is O(N).
	* @param {number} start
	* @param {number} end
	* @param {ContainerTreeOptions | null} [opts]
	* @returns {ContainerTreeSlice}
	*/
	toContainerTreeSlice(start, end, opts) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.loromovablelist_toContainerTreeSlice(retptr, this.__wbg_ptr, start, end, isLikeNone(opts) ? 0 : addHeapObject(opts));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
};
var LoroTextFinalization = typeof FinalizationRegistry === "undefined" ? {
	register: () => {},
	unregister: () => {}
} : new FinalizationRegistry((ptr) => wasm.__wbg_lorotext_free(ptr >>> 0, 1));
/**
* The handler of a text container. It supports rich text CRDT.
*
* Learn more at https://loro.dev/docs/tutorial/text
*/
var LoroText = class LoroText {
	static __wrap(ptr) {
		ptr = ptr >>> 0;
		const obj = Object.create(LoroText.prototype);
		obj.__wbg_ptr = ptr;
		LoroTextFinalization.register(obj, obj.__wbg_ptr, obj);
		return obj;
	}
	__destroy_into_raw() {
		const ptr = this.__wbg_ptr;
		this.__wbg_ptr = 0;
		LoroTextFinalization.unregister(this);
		return ptr;
	}
	free() {
		const ptr = this.__destroy_into_raw();
		wasm.__wbg_lorotext_free(ptr, 0);
	}
	/**
	* @param {number} start
	* @param {number} end
	* @param {string} key
	* @param {any} value
	*/
	_markRange(start, end, key, value) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.lorotext__markRange(retptr, this.__wbg_ptr, start, end, ptr0, len0, addHeapObject(value));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Change the state of this text by delta.
	*
	* If a delta item is `insert`, it should include all the attributes of the inserted text.
	* Loro's rich text CRDT may make the inserted text inherit some styles when you use
	* `insert` method directly. However, when you use `applyDelta` if some attributes are
	* inherited from CRDT but not included in the delta, they will be removed.
	*
	* Another special property of `applyDelta` is if you format an attribute for ranges out of
	* the text length, Loro will insert new lines to fill the gap first. It's useful when you
	* build the binding between Loro and rich text editors like Quill, which might assume there
	* is always a newline at the end of the text implicitly.
	*
	* @example
	* ```ts
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* doc.configTextStyle({bold: {expand: "after"}});
	* text.insert(0, "Hello World!");
	* text.mark({ start: 0, end: 5 }, "bold", true);
	* const delta = text.toDelta();
	* const text2 = doc.getText("text2");
	* text2.applyDelta(delta);
	* expect(text2.toDelta()).toStrictEqual(delta);
	* ```
	* @param {Delta<string>[]} delta
	*/
	applyDelta(delta) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotext_applyDelta(retptr, this.__wbg_ptr, addHeapObject(delta));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Convert a position between coordinate systems.
	*
	* Supported values: `"unicode"`, `"utf16"`, `"utf8"`.
	*
	* Returns `undefined` when out of bounds or unsupported.
	* @param {number} index
	* @param {string} from
	* @param {string} to
	* @returns {any}
	*/
	convertPos(index, from, to) {
		const ptr0 = passStringToWasm0(from, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
		const len0 = WASM_VECTOR_LEN;
		const ptr1 = passStringToWasm0(to, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
		const len1 = WASM_VECTOR_LEN;
		return takeObject(wasm.lorotext_convertPos(this.__wbg_ptr, index, ptr0, len0, ptr1, len1));
	}
	/**
	* Delete elements from index to utf-8 index + len
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* text.insertUtf8(0, "Hello");
	* text.deleteUtf8(1, 3);
	* const s = text.toString();
	* console.log(s); // "Ho"
	* ```
	* @param {number} index
	* @param {number} len
	*/
	deleteUtf8(index, len) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotext_deleteUtf8(retptr, this.__wbg_ptr, index, len);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the editor of the text at the given position.
	*
	* Returns `undefined` if the position is out of range.
	* @param {number} pos
	* @returns {PeerID | undefined}
	*/
	getEditorOf(pos) {
		return takeObject(wasm.lorotext_getEditorOf(this.__wbg_ptr, pos));
	}
	/**
	* Insert some string at utf-8 index.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* text.insertUtf8(0, "Hello");
	* ```
	* @param {number} index
	* @param {string} content
	*/
	insertUtf8(index, content) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotext_insertUtf8(retptr, this.__wbg_ptr, index, addHeapObject(content));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Whether the container is attached to a LoroDoc.
	*
	* If it's detached, the operations on the container will not be persisted.
	* @returns {boolean}
	*/
	isAttached() {
		return wasm.lorotext_isAttached(this.__wbg_ptr) !== 0;
	}
	/**
	* Get the rich text delta in the given range (utf-16 index).
	* @param {number} start
	* @param {number} end
	* @returns {Delta<string>[]}
	*/
	sliceDelta(start, end) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotext_sliceDelta(retptr, this.__wbg_ptr, start, end);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the attached container associated with this.
	*
	* Returns an attached `Container` that is equal to this or created by this; otherwise, it returns `undefined`.
	* @returns {LoroText | undefined}
	*/
	getAttached() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotext_getAttached(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* @param {number} start
	* @param {number} end
	* @param {string} key
	*/
	_unmarkRange(start, end, key) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.lorotext__unmarkRange(retptr, this.__wbg_ptr, start, end, ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Update the current text to the target text, the difference is calculated line by line.
	*
	* It uses Myers' diff algorithm to compute the optimal difference.
	* @param {string} text
	* @param {any} options
	*/
	updateByLine(text, options) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotext_updateByLine(retptr, this.__wbg_ptr, addHeapObject(text), addHeapObject(options));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* @param {number} index
	* @param {number} code_unit
	*/
	_insertCodeUnit(index, code_unit) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotext__insertCodeUnit(retptr, this.__wbg_ptr, index, code_unit);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the rich text delta in the given range (utf-8 index).
	* @param {number} start
	* @param {number} end
	* @returns {Delta<string>[]}
	*/
	sliceDeltaUtf8(start, end) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotext_sliceDeltaUtf8(retptr, this.__wbg_ptr, start, end);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the shallow value of the text. This equals to `text.toString()`.
	* @returns {string}
	*/
	getShallowValue() {
		let deferred1_0;
		let deferred1_1;
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotext_getShallowValue(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			deferred1_0 = r0;
			deferred1_1 = r1;
			return getStringFromWasm0(r0, r1);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
			wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
		}
	}
	/**
	* Get the deep value of the text with its container id.
	*
	* The result is a `{ cid, value }` object, where `cid` is the container id
	* string (the same as `text.id`) and `value` is the text content. This is
	* the same node shape that `LoroDoc.getDeepValueWithID()` emits for every
	* container.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* text.insert(0, "Hello");
	* console.log(text.getDeepValueWithID());  // { cid: "cid:root-text:Text", value: "Hello" }
	* ```
	* @returns {any}
	*/
	getDeepValueWithID() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotext_getDeepValueWithID(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the container id of the text.
	* @returns {ContainerID}
	*/
	get id() {
		return takeObject(wasm.lorotext_id(this.__wbg_ptr));
	}
	/**
	* Create a new detached LoroText (not attached to any LoroDoc).
	*
	* The edits on a detached container will not be persisted.
	* To attach the container to the document, please insert it into an attached container.
	*/
	constructor() {
		const ret = wasm.lorotext_new();
		this.__wbg_ptr = ret >>> 0;
		LoroTextFinalization.register(this, this.__wbg_ptr, this);
		return this;
	}
	/**
	* Iterate each text span(internal storage unit)
	*
	* The callback function will be called for each span in the text.
	* If the callback returns `false`, the iteration will stop.
	*
	* The current text chunks are snapshotted before callbacks run, so the callback
	* may read or mutate the document without re-entering internal state locks.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* text.insert(0, "Hello");
	* text.iter((str) => (console.log(str), true));
	* ```
	* @param {(text: string) => boolean} callback
	*/
	iter(callback) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotext_iter(retptr, this.__wbg_ptr, addHeapObject(callback));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* "Text"
	* @returns {'Text'}
	*/
	kind() {
		return takeObject(wasm.lorotext_kind(this.__wbg_ptr));
	}
	/**
	* Mark a range of text with a key and a value (utf-16 index).
	*
	* > You should call `configTextStyle` before using `mark` and `unmark`.
	*
	* You can use it to create a highlight, make a range of text bold, or add a link to a range of text.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* doc.configTextStyle({bold: {expand: "after"}});
	* const text = doc.getText("text");
	* text.insert(0, "Hello World!");
	* text.mark({ start: 0, end: 5 }, "bold", true);
	* ```
	* @param {{ start: number, end: number }} range
	* @param {string} key
	* @param {any} value
	*/
	mark(range, key, value) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.lorotext_mark(retptr, this.__wbg_ptr, addHeapObject(range), ptr0, len0, addHeapObject(value));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Push a string to the end of the text.
	* @param {string} s
	*/
	push(s) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passStringToWasm0(s, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.lorotext_push(retptr, this.__wbg_ptr, ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get a string slice (utf-16 index).
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* text.insert(0, "Hello");
	* text.slice(0, 2); // "He"
	* ```
	* @param {number} start_index
	* @param {number} end_index
	* @returns {string}
	*/
	slice(start_index, end_index) {
		let deferred2_0;
		let deferred2_1;
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotext_slice(retptr, this.__wbg_ptr, start_index, end_index);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			var r2 = getDataViewMemory0().getInt32(retptr + 8, true);
			var r3 = getDataViewMemory0().getInt32(retptr + 12, true);
			var ptr1 = r0;
			var len1 = r1;
			if (r3) {
				ptr1 = 0;
				len1 = 0;
				throw takeObject(r2);
			}
			deferred2_0 = ptr1;
			deferred2_1 = len1;
			return getStringFromWasm0(ptr1, len1);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
			wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
		}
	}
	/**
	* Delete elements from index to index + len (utf-16 index).
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* text.insert(0, "Hello");
	* text.delete(1, 3);
	* const s = text.toString();
	* console.log(s); // "Ho"
	* ```
	* @param {number} index
	* @param {number} len
	*/
	delete(index, len) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotext_delete(retptr, this.__wbg_ptr, index, len);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Insert the string at the given index (utf-16 index).
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* text.insert(0, "Hello");
	* ```
	* @param {number} index
	* @param {string} content
	*/
	insert(index, content) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotext_insert(retptr, this.__wbg_ptr, index, addHeapObject(content));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the length of text (utf-16 length).
	* @returns {number}
	*/
	get length() {
		return wasm.lorotext_length(this.__wbg_ptr) >>> 0;
	}
	/**
	* Get the parent container.
	*
	* - The parent of the root is `undefined`.
	* - The object returned is a new js object each time because it need to cross
	*   the WASM boundary.
	* @returns {Container | undefined}
	*/
	parent() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotext_parent(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Delete and return the string at the given range and insert a string at the same position (utf-16 index).
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* text.insert(0, "Hello");
	* text.splice(2, 3, "llo"); // "llo"
	* ```
	* @param {number} pos
	* @param {number} len
	* @param {string} s
	* @returns {string}
	*/
	splice(pos, len, s) {
		let deferred2_0;
		let deferred2_1;
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotext_splice(retptr, this.__wbg_ptr, pos, len, addHeapObject(s));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			var r2 = getDataViewMemory0().getInt32(retptr + 8, true);
			var r3 = getDataViewMemory0().getInt32(retptr + 12, true);
			var ptr1 = r0;
			var len1 = r1;
			if (r3) {
				ptr1 = 0;
				len1 = 0;
				throw takeObject(r2);
			}
			deferred2_0 = ptr1;
			deferred2_1 = len1;
			return getStringFromWasm0(ptr1, len1);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
			wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
		}
	}
	/**
	* Unmark a range of text with a key and a value (utf-16 index).
	*
	* > You should call `configTextStyle` before using `mark` and `unmark`.
	*
	* You can use it to remove highlights, bolds or links
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* doc.configTextStyle({bold: {expand: "after"}});
	* const text = doc.getText("text");
	* text.insert(0, "Hello World!");
	* text.mark({ start: 0, end: 5 }, "bold", true);
	* text.unmark({ start: 0, end: 5 }, "bold");
	* ```
	* @param {{ start: number, end: number }} range
	* @param {string} key
	*/
	unmark(range, key) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passStringToWasm0(key, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.lorotext_unmark(retptr, this.__wbg_ptr, addHeapObject(range), ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Update the current text to the target text.
	*
	* It will calculate the minimal difference and apply it to the current text.
	* It uses Myers' diff algorithm to compute the optimal difference.
	*
	* This could take a long time for large texts (e.g. > 50_000 characters).
	* In that case, you should use `updateByLine` instead.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* text.insert(0, "Hello");
	* text.update("Hello World");
	* console.log(text.toString()); // "Hello World"
	* ```
	* @param {string} text
	* @param {any} options
	*/
	update(text, options) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotext_update(retptr, this.__wbg_ptr, addHeapObject(text), addHeapObject(options));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the character at the given position (utf-16 index).
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* text.insert(0, "Hello");
	* text.charAt(0); // "H"
	* ```
	* @param {number} pos
	* @returns {string}
	*/
	charAt(pos) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotext_charAt(retptr, this.__wbg_ptr, pos);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return String.fromCodePoint(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the JSON representation of the text.
	* @returns {any}
	*/
	toJSON() {
		return takeObject(wasm.lorotext_toJSON(this.__wbg_ptr));
	}
	/**
	* Get the text in [Delta](https://quilljs.com/docs/delta/) format.
	*
	* The returned value will include the rich text information.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const text = doc.getText("text");
	* doc.configTextStyle({bold: {expand: "after"}});
	* text.insert(0, "Hello World!");
	* text.mark({ start: 0, end: 5 }, "bold", true);
	* console.log(text.toDelta());  // [ { insert: 'Hello', attributes: { bold: true } } ]
	* ```
	* @returns {Delta<string>[]}
	*/
	toDelta() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotext_toDelta(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the cursor at the given position.
	*
	* - The first argument is the position (utf16-index).
	* - The second argument is the side: `-1` for left, `0` for middle, `1` for right.
	* @param {number} pos
	* @param {Side} side
	* @returns {Cursor | undefined}
	*/
	getCursor(pos, side) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotext_getCursor(retptr, this.__wbg_ptr, pos, addHeapObject(side));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return r0 === 0 ? void 0 : Cursor.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Check if the container is deleted
	* @returns {boolean}
	*/
	isDeleted() {
		return wasm.lorotext_isDeleted(this.__wbg_ptr) !== 0;
	}
	/**
	* Subscribe to the changes of the text.
	*
	* The events will be emitted after a transaction is committed. A transaction is committed when:
	*
	* - `doc.commit()` is called.
	* - `doc.export(mode)` is called.
	* - `doc.import(data)` is called.
	* - `doc.checkout(version)` is called.
	*
	* returns a subscription callback, which can be used to unsubscribe.
	* @param {Function} f
	* @returns {any}
	*/
	subscribe(f) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotext_subscribe(retptr, this.__wbg_ptr, addHeapObject(f));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Convert the text to a string
	* @returns {string}
	*/
	toString() {
		let deferred1_0;
		let deferred1_1;
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotext_toString(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			deferred1_0 = r0;
			deferred1_1 = r1;
			return getStringFromWasm0(r0, r1);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
			wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
		}
	}
	/**
	* Convert this attached container and all descendants to an independent tree.
	* Text format applies recursively. Does not commit; throws for detached
	* containers, unsupported types, invalid options, or nesting above 256.
	* @param {ContainerTreeOptions | null} [opts]
	* @returns {ContainerNode}
	*/
	toContainerTree(opts) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotext_toContainerTree(retptr, this.__wbg_ptr, isLikeNone(opts) ? 0 : addHeapObject(opts));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
};
var LoroTreeFinalization = typeof FinalizationRegistry === "undefined" ? {
	register: () => {},
	unregister: () => {}
} : new FinalizationRegistry((ptr) => wasm.__wbg_lorotree_free(ptr >>> 0, 1));
/**
* The handler of a tree(forest) container.
*
* Learn more at https://loro.dev/docs/tutorial/tree
*/
var LoroTree = class LoroTree {
	static __wrap(ptr) {
		ptr = ptr >>> 0;
		const obj = Object.create(LoroTree.prototype);
		obj.__wbg_ptr = ptr;
		LoroTreeFinalization.register(obj, obj.__wbg_ptr, obj);
		return obj;
	}
	__destroy_into_raw() {
		const ptr = this.__wbg_ptr;
		this.__wbg_ptr = 0;
		LoroTreeFinalization.unregister(this);
		return ptr;
	}
	free() {
		const ptr = this.__destroy_into_raw();
		wasm.__wbg_lorotree_free(ptr, 0);
	}
	/**
	* Create a new tree node as the child of parent and return a `LoroTreeNode` instance.
	* If the parent is undefined, the tree node will be a root node.
	*
	* If the index is not provided, the new node will be appended to the end.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const tree = doc.getTree("tree");
	* const root = tree.createNode();
	* const node = tree.createNode(undefined, 0);
	*
	* //  undefined
	* //    /   \
	* // node  root
	* ```
	* @param {TreeID | undefined} parent
	* @param {number | null} [index]
	* @returns {LoroTreeNode}
	*/
	createNode(parent, index) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotree_createNode(retptr, this.__wbg_ptr, addBorrowedObject(parent), isLikeNone(index) ? 4294967297 : index >>> 0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return LoroTreeNode.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
			heap[stack_pointer++] = void 0;
		}
	}
	/**
	* Whether the container is attached to a document.
	*
	* If it's detached, the operations on the container will not be persisted.
	* @returns {boolean}
	*/
	isAttached() {
		return wasm.lorotree_isAttached(this.__wbg_ptr) !== 0;
	}
	/**
	* Get the attached container associated with this.
	*
	* Returns an attached `Container` that equals to this or created by this, otherwise `undefined`.
	* @returns {LoroTree | undefined}
	*/
	getAttached() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotree_getAttached(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get LoroTreeNode by the TreeID.
	* @param {TreeID} target
	* @returns {LoroTreeNode | undefined}
	*/
	getNodeByID(target) {
		try {
			const ret = wasm.lorotree_getNodeByID(this.__wbg_ptr, addBorrowedObject(target));
			return ret === 0 ? void 0 : LoroTreeNode.__wrap(ret);
		} finally {
			heap[stack_pointer++] = void 0;
		}
	}
	/**
	* Return `None` if the node is not exist, otherwise return `Some(true)` if the node is deleted.
	* @param {TreeID} target
	* @returns {boolean}
	*/
	isNodeDeleted(target) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotree_isNodeDeleted(retptr, this.__wbg_ptr, addBorrowedObject(target));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return r0 !== 0;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
			heap[stack_pointer++] = void 0;
		}
	}
	/**
	* Get the shallow value of the tree.
	*
	* Unlike `toJSON()` which recursively resolves nested containers to their values,
	* `getShallowValue()` returns container IDs as strings for any nested containers.
	*
	* @example
	* ```ts
	* const doc = new LoroDoc();
	* doc.setPeerId("1");
	* const tree = doc.getTree("tree");
	* const root = tree.createNode();
	* root.data.set("name", "root");
	* const text = root.data.setContainer("content", new LoroText());
	* text.insert(0, "Hello");
	*
	* console.log(tree.getShallowValue());
	* // [{
	* //   id: "0@1",
	* //   parent: null,
	* //   index: 0,
	* //   fractional_index: "80",
	* //   meta: "cid:0@1:Map",
	* //   children: []
	* // }]
	*
	* console.log(tree.toJSON());
	* // [{
	* //   id: "0@1",
	* //   parent: null,
	* //   index: 0,
	* //   fractional_index: "80",
	* //   meta: {
	* //     name: "root",
	* //     content: "Hello"
	* //   },
	* //   children: []
	* // }]
	* ```
	* @returns {TreeNodeShallowValue[]}
	*/
	getShallowValue() {
		return takeObject(wasm.lorotree_getShallowValue(this.__wbg_ptr));
	}
	/**
	* Get the deep value of the tree with its container id.
	*
	* The result is a `{ cid, value }` object, where `cid` is the container id
	* string (the same as `tree.id`) and `value` is the deep value of the
	* tree (each node's `meta` is the deep value of its associated metadata
	* map). This is the same node shape that `LoroDoc.getDeepValueWithID()`
	* emits for every container.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const tree = doc.getTree("tree");
	* const root = tree.createNode();
	* root.data.set("color", "red");
	* console.log(tree.getDeepValueWithID());
	* // { cid: "cid:root-tree:Tree",
	* //   value: [ { id: '0@1', parent: null, ..., meta: { color: 'red' }, children: [] } ] }
	* ```
	* @returns {any}
	*/
	getDeepValueWithID() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotree_getDeepValueWithID(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Set whether to generate a fractional index for moving and creating.
	*
	* A fractional index can be used to determine the position of tree nodes among their siblings.
	*
	* The jitter is used to avoid conflicts when multiple users are creating a node at the same position.
	* A value of 0 is the default, which means no jitter; any value larger than 0 will enable jitter.
	*
	* Generally speaking, higher jitter value will increase the size of the operation
	* [Read more about it](https://www.loro.dev/blog/movable-tree#implementation-and-encoding-size)
	* @param {number} jitter
	*/
	enableFractionalIndex(jitter) {
		wasm.lorotree_enableFractionalIndex(this.__wbg_ptr, jitter);
	}
	/**
	* Disable the fractional index generation when you don't need the Tree's siblings to be sorted.
	* The fractional index will always be set to the same default value 0.
	*
	* After calling this, you cannot use `tree.moveTo()`, `tree.moveBefore()`, `tree.moveAfter()`,
	* and `tree.createAt()`.
	*/
	disableFractionalIndex() {
		wasm.lorotree_disableFractionalIndex(this.__wbg_ptr);
	}
	/**
	* Whether the tree enables the fractional index generation.
	* @returns {boolean}
	*/
	isFractionalIndexEnabled() {
		return wasm.lorotree_isFractionalIndexEnabled(this.__wbg_ptr) !== 0;
	}
	/**
	* Get the id of the container.
	* @returns {ContainerID}
	*/
	get id() {
		return takeObject(wasm.lorotree_id(this.__wbg_ptr));
	}
	/**
	* Move the target tree node to be a child of the parent.
	* It's not allowed that the target is an ancestor of the parent
	* or the target and the parent are the same node.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const tree = doc.getTree("tree");
	* const root = tree.createNode();
	* const node = root.createNode();
	* const node2 = node.createNode();
	* tree.move(node2.id, root.id);
	* // Error will be thrown if move operation creates a cycle
	* // tree.move(root.id, node.id);
	* ```
	* @param {TreeID} target
	* @param {TreeID | undefined} parent
	* @param {number | null} [index]
	*/
	move(target, parent, index) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotree_move(retptr, this.__wbg_ptr, addBorrowedObject(target), addBorrowedObject(parent), isLikeNone(index) ? 4294967297 : index >>> 0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
			heap[stack_pointer++] = void 0;
			heap[stack_pointer++] = void 0;
		}
	}
	/**
	* Create a new detached LoroTree (not attached to any LoroDoc).
	*
	* The edits on a detached container will not be persisted.
	* To attach the container to the document, please insert it into an attached container.
	*/
	constructor() {
		const ret = wasm.lorotree_new();
		this.__wbg_ptr = ret >>> 0;
		LoroTreeFinalization.register(this, this.__wbg_ptr, this);
		return this;
	}
	/**
	* "Tree"
	* @returns {'Tree'}
	*/
	kind() {
		return takeObject(wasm.lorotree_kind(this.__wbg_ptr));
	}
	/**
	* Get all tree nodes of the forest, including deleted nodes.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const tree = doc.getTree("tree");
	* const root = tree.createNode();
	* const node = root.createNode();
	* const node2 = node.createNode();
	* console.log(tree.nodes());
	* ```
	* @returns {LoroTreeNode[]}
	*/
	nodes() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotree_nodes(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			var v1 = getArrayJsValueFromWasm0(r0, r1).slice();
			wasm.__wbindgen_free(r0, r1 * 4, 4);
			return v1;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the root nodes of the forest.
	* @returns {LoroTreeNode[]}
	*/
	roots() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotree_roots(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			var v1 = getArrayJsValueFromWasm0(r0, r1).slice();
			wasm.__wbindgen_free(r0, r1 * 4, 4);
			return v1;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Delete a tree node from the forest.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const tree = doc.getTree("tree");
	* const root = tree.createNode();
	* const node = root.createNode();
	* tree.delete(node.id);
	* ```
	* @param {TreeID} target
	*/
	delete(target) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotree_delete(retptr, this.__wbg_ptr, addBorrowedObject(target));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
			heap[stack_pointer++] = void 0;
		}
	}
	/**
	* Get the parent container of the tree container.
	*
	* - The parent container of the root tree is `undefined`.
	* - The object returned is a new js object each time because it need to cross
	*   the WASM boundary.
	* @returns {Container | undefined}
	*/
	parent() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotree_parent(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the hierarchy array with metadata of the forest.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const tree = doc.getTree("tree");
	* const root = tree.createNode();
	* root.data.set("color", "red");
	* // [ { id: '0@F2462C4159C4C8D1', parent: null, meta: { color: 'red' }, children: [] } ]
	* console.log(tree.toJSON());
	* ```
	* @returns {any}
	*/
	toJSON() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotree_toJSON(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Return `true` if the tree contains the TreeID, include deleted node.
	* @param {TreeID} target
	* @returns {boolean}
	*/
	has(target) {
		try {
			return wasm.lorotree_has(this.__wbg_ptr, addBorrowedObject(target)) !== 0;
		} finally {
			heap[stack_pointer++] = void 0;
		}
	}
	/**
	* Get the hierarchy array of the forest.
	*
	* Note: the metadata will be not resolved. So if you don't only care about hierarchy
	* but also the metadata, you should use `toJson()`.
	* @returns {Array<any>}
	*/
	toArray() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotree_toArray(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the flat array of the forest. If `with_deleted` is true, the deleted nodes will be included.
	* @param {{ withDeleted: boolean }} options
	* @returns {Array<any>}
	*/
	getNodes(options) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotree_getNodes(retptr, this.__wbg_ptr, addHeapObject(options));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Check if the container is deleted
	* @returns {boolean}
	*/
	isDeleted() {
		return wasm.lorotree_isDeleted(this.__wbg_ptr) !== 0;
	}
	/**
	* Subscribe to the changes of the tree.
	*
	* Returns a subscription callback, which can be used to unsubscribe.
	*
	* Trees have three types of events: `create`, `delete`, and `move`.
	* - `create`: Creates a new node with its `target` TreeID. If `parent` is undefined,
	*             a root node is created; otherwise, a child node of `parent` is created.
	*             If the node being created was previously deleted and has archived child nodes,
	*             create events for these child nodes will also be received.
	* - `delete`: Deletes the target node. The structure and state of the target node and
	*             its child nodes are archived, and delete events for the child nodes will not be received.
	* - `move`:   Moves the target node. If `parent` is undefined, the target node becomes a root node;
	*             otherwise, it becomes a child node of `parent`.
	*
	* If a tree container is subscribed, the event of metadata changes will also be received as a MapDiff.
	* And event's `path` will end with `TreeID`.
	*
	* The events will be emitted after a transaction is committed. A transaction is committed when:
	*
	* - `doc.commit()` is called.
	* - `doc.export(mode)` is called.
	* - `doc.import(data)` is called.
	* - `doc.checkout(version)` is called.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const tree = doc.getTree("tree");
	* tree.subscribe((event)=>{
	*     // event.type: "create" | "delete" | "move"
	* });
	* const root = tree.createNode();
	* const node = root.createNode();
	* doc.commit();
	* ```
	* @param {Function} f
	* @returns {any}
	*/
	subscribe(f) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotree_subscribe(retptr, this.__wbg_ptr, addHeapObject(f));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Convert this attached container and all descendants to an independent tree.
	* Text format applies recursively. Does not commit; throws for detached
	* containers, unsupported types, invalid options, or nesting above 256.
	* @param {ContainerTreeOptions | null} [opts]
	* @returns {ContainerNode}
	*/
	toContainerTree(opts) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotree_toContainerTree(retptr, this.__wbg_ptr, isLikeNone(opts) ? 0 : addHeapObject(opts));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
};
var LoroTreeNodeFinalization = typeof FinalizationRegistry === "undefined" ? {
	register: () => {},
	unregister: () => {}
} : new FinalizationRegistry((ptr) => wasm.__wbg_lorotreenode_free(ptr >>> 0, 1));
/**
* The handler of a tree node.
*/
var LoroTreeNode = class LoroTreeNode {
	static __wrap(ptr) {
		ptr = ptr >>> 0;
		const obj = Object.create(LoroTreeNode.prototype);
		obj.__wbg_ptr = ptr;
		LoroTreeNodeFinalization.register(obj, obj.__wbg_ptr, obj);
		return obj;
	}
	__destroy_into_raw() {
		const ptr = this.__wbg_ptr;
		this.__wbg_ptr = 0;
		LoroTreeNodeFinalization.unregister(this);
		return ptr;
	}
	free() {
		const ptr = this.__destroy_into_raw();
		wasm.__wbg_lorotreenode_free(ptr, 0);
	}
	/**
	* @returns {string}
	*/
	__getClassname() {
		let deferred1_0;
		let deferred1_1;
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotreenode___getClassname(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			deferred1_0 = r0;
			deferred1_1 = r1;
			return getStringFromWasm0(r0, r1);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
			wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
		}
	}
	/**
	* Get the creation id of this node.
	* @returns {{ peer: PeerID, counter: number }}
	*/
	creationId() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotreenode_creationId(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Check if the node is deleted.
	* @returns {boolean}
	*/
	isDeleted() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotreenode_isDeleted(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return r0 !== 0;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Move the tree node to be before the target node.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const tree = doc.getTree("tree");
	* const root = tree.createNode();
	* const node = root.createNode();
	* const node2 = root.createNode();
	* node2.moveBefore(node);
	* //   root
	* //  /    \
	* // node2 node
	* ```
	* @param {LoroTreeNode} target
	*/
	moveBefore(target) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			_assertClass(target, LoroTreeNode);
			wasm.lorotreenode_moveBefore(retptr, this.__wbg_ptr, target.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Create a new node as the child of the current node and
	* return an instance of `LoroTreeNode`.
	*
	* If the index is not provided, the new node will be appended to the end.
	*
	* @example
	* ```typescript
	* import { LoroDoc } from "loro-crdt";
	*
	* let doc = new LoroDoc();
	* let tree = doc.getTree("tree");
	* let root = tree.createNode();
	* let node = root.createNode();
	* let node2 = root.createNode(0);
	* //    root
	* //    /  \
	* // node2 node
	* ```
	* @param {number | null} [index]
	* @returns {LoroTreeNode}
	*/
	createNode(index) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotreenode_createNode(retptr, this.__wbg_ptr, isLikeNone(index) ? 4294967297 : index >>> 0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return LoroTreeNode.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the last mover of this node.
	* @returns {{ peer: PeerID, counter: number } | undefined}
	*/
	getLastMoveId() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotreenode_getLastMoveId(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* @returns {any}
	*/
	toJSON() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotreenode_toJSON(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the `Fractional Index` of the node.
	*
	* Note: the tree container must be attached to the document.
	* @returns {string | undefined}
	*/
	fractionalIndex() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotreenode_fractionalIndex(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* The TreeID of the node.
	* @returns {TreeID}
	*/
	get id() {
		return takeObject(wasm.lorotreenode_id(this.__wbg_ptr));
	}
	/**
	* @param {LoroTreeNode | undefined} parent
	* @param {number | null} [index]
	*/
	move(parent, index) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotreenode_move(retptr, this.__wbg_ptr, addBorrowedObject(parent), isLikeNone(index) ? 4294967297 : index >>> 0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
			heap[stack_pointer++] = void 0;
		}
	}
	/**
	* Get the associated metadata map container of a tree node.
	* @returns {LoroMap}
	*/
	get data() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotreenode_data(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return LoroMap.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the index of the node in the parent's children.
	* @returns {number | undefined}
	*/
	index() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotreenode_index(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getFloat64(retptr + 0, true);
			var r2 = getDataViewMemory0().getInt32(retptr + 8, true);
			if (getDataViewMemory0().getInt32(retptr + 12, true)) throw takeObject(r2);
			return r0 === 4294967297 ? void 0 : r0;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* @returns {LoroTreeNode | undefined}
	*/
	parent() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.lorotreenode_parent(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return r0 === 0 ? void 0 : LoroTreeNode.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the creator of this node.
	* @returns {PeerID}
	*/
	creator() {
		return takeObject(wasm.lorotreenode_creator(this.__wbg_ptr));
	}
	/**
	* Get the children of this node.
	*
	* The objects returned are new js objects each time because they need to cross
	* the WASM boundary.
	* @returns {any}
	*/
	children() {
		return takeObject(wasm.lorotreenode_children(this.__wbg_ptr));
	}
	/**
	* Move the tree node to be after the target node.
	*
	* @example
	* ```ts
	* import { LoroDoc } from "loro-crdt";
	*
	* const doc = new LoroDoc();
	* const tree = doc.getTree("tree");
	* const root = tree.createNode();
	* const node = root.createNode();
	* const node2 = root.createNode();
	* node2.moveAfter(node);
	* // root
	* //  /  \
	* // node node2
	* ```
	* @param {LoroTreeNode} target
	*/
	moveAfter(target) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			_assertClass(target, LoroTreeNode);
			wasm.lorotreenode_moveAfter(retptr, this.__wbg_ptr, target.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
};
var UndoManagerFinalization = typeof FinalizationRegistry === "undefined" ? {
	register: () => {},
	unregister: () => {}
} : new FinalizationRegistry((ptr) => wasm.__wbg_undomanager_free(ptr >>> 0, 1));
/**
* `UndoManager` is responsible for handling undo and redo operations.
*
* By default, the maxUndoSteps is set to 100, mergeInterval is set to 1000 ms.
*
* Each commit made by the current peer is recorded as an undo step in the `UndoManager`.
* Undo steps can be merged if they occur within a specified merge interval.
*
* Note that undo operations are local and cannot revert changes made by other peers.
* To undo changes made by other peers, consider using the time travel feature.
*
* Once the `peerId` is bound to the `UndoManager` in the document, it cannot be changed.
* Otherwise, the `UndoManager` may not function correctly.
*/
var UndoManager = class {
	__destroy_into_raw() {
		const ptr = this.__wbg_ptr;
		this.__wbg_ptr = 0;
		UndoManagerFinalization.unregister(this);
		return ptr;
	}
	free() {
		const ptr = this.__destroy_into_raw();
		wasm.__wbg_undomanager_free(ptr, 0);
	}
	groupStart() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.undomanager_groupStart(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Get the current estimated RAM usage in bytes of the undo/redo stacks.
	* @returns {number}
	*/
	usedBytes() {
		return wasm.undomanager_usedBytes(this.__wbg_ptr);
	}
	/**
	* Get the value associated with the top redo stack item, if any.
	* Returns `undefined` if there is no redo item.
	* @returns {Value | undefined}
	*/
	topRedoValue() {
		return takeObject(wasm.undomanager_topRedoValue(this.__wbg_ptr));
	}
	/**
	* Get the value associated with the top undo stack item, if any.
	* Returns `undefined` if there is no undo item.
	* @returns {Value | undefined}
	*/
	topUndoValue() {
		return takeObject(wasm.undomanager_topUndoValue(this.__wbg_ptr));
	}
	/**
	* The number of max undo steps.
	* If the number of undo steps exceeds this number, the oldest undo step will be removed.
	* @param {number} steps
	*/
	setMaxUndoSteps(steps) {
		wasm.undomanager_setMaxUndoSteps(this.__wbg_ptr, steps);
	}
	/**
	* Set the merge interval (in ms).
	*
	* If the interval is set to 0, the undo steps will not be merged.
	* Otherwise, the undo steps will be merged if the interval between the two steps is less than the given interval.
	* @param {number} interval
	*/
	setMergeInterval(interval) {
		wasm.undomanager_setMergeInterval(this.__wbg_ptr, interval);
	}
	/**
	* Set the maximum retained bytes across the undo/redo stacks.
	* @param {number} max_bytes
	*/
	setMaxUndoBytes(max_bytes) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.undomanager_setMaxUndoBytes(retptr, this.__wbg_ptr, max_bytes);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* If a local event's origin matches the given prefix, it will not be recorded in the
	* undo stack.
	* @param {string} prefix
	*/
	addExcludeOriginPrefix(prefix) {
		const ptr0 = passStringToWasm0(prefix, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
		const len0 = WASM_VECTOR_LEN;
		wasm.undomanager_addExcludeOriginPrefix(this.__wbg_ptr, ptr0, len0);
	}
	/**
	* `UndoManager` is responsible for handling undo and redo operations.
	*
	* PeerID cannot be changed during the lifetime of the UndoManager.
	*
	* Note that undo operations are local and cannot revert changes made by other peers.
	* To undo changes made by other peers, consider using the time travel feature.
	*
	* Each commit made by the current peer is recorded as an undo step in the `UndoManager`.
	* Undo steps can be merged if they occur within a specified merge interval.
	*
	* ## Config
	*
	* - `mergeInterval`: Optional. The interval in milliseconds within which undo steps can be merged. Default is 1000 ms.
	* - `maxUndoSteps`: Optional. The maximum number of undo steps to retain. Default is 100.
	* - `excludeOriginPrefixes`: Optional. An array of string prefixes. Events with origins matching these prefixes will be excluded from undo steps.
	* - `onPush`: Optional. A callback function that is called when an undo/redo step is pushed.
	*    The function can return a meta data value that will be attached to the given stack item.
	* - `onPop`: Optional. A callback function that is called when an undo/redo step is popped.
	*    The function will have a meta data value that was attached to the given stack item when
	*   `onPush` was called.
	* @param {LoroDoc} doc
	* @param {UndoConfig} config
	*/
	constructor(doc, config) {
		_assertClass(doc, LoroDoc);
		const ret = wasm.undomanager_new(doc.__wbg_ptr, addHeapObject(config));
		this.__wbg_ptr = ret >>> 0;
		UndoManagerFinalization.register(this, this.__wbg_ptr, this);
		return this;
	}
	/**
	* Get the peer id of the undo manager.
	* @returns {PeerID}
	*/
	peer() {
		return takeObject(wasm.undomanager_peer(this.__wbg_ptr));
	}
	/**
	* Redo the last undone operation.
	*
	* Redo puts back the changes its undo removed, under the same rule as
	* `undo()`: what a collaborator changed after the undo is left as it is.
	*
	* Like `undo()`, each call skips redo steps that would change nothing and
	* performs the first one that has an effect.
	*
	* Performs at most one history item, including a no-op. Returns whether
	* local operations were generated. A false result does not imply that the
	* redo stack is empty; use `canRedo()` to check for remaining history.
	*
	* Throws like `undo` on steps that would recreate a container of an
	* unknown type.
	* @returns {boolean}
	*/
	redo() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.undomanager_redo(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return r0 !== 0;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Undo the last operation.
	*
	* Undo reverts this peer's own changes that are still in effect. Where a
	* collaborator's change now decides a map key, a movable-list element's
	* value or position, a text style or a tree node's position (or deleted
	* that element or node), undo leaves that part as it is. Where this
	* peer's change had won over a collaborator's concurrent one, undoing it
	* shows the collaborator's value; a tree node is the exception and goes
	* back to where it was before this peer's move.
	*
	* Each call skips steps that would change nothing and performs the first
	* step that has an effect. A step changes nothing when remote changes
	* left none of it to undo: collaborators deleted all the text it
	* inserted, another peer's write won every key it set, the node or
	* element it moved was deleted or moved again by another peer. Such a
	* step is dropped by the call, and `onPop` is not called for it.
	*
	* A step is only skipped when Loro can tell in advance that it would
	* change nothing. It cannot for text style marks, a text with inserted
	* and deleted text in one step, a step that deletes a child container, a
	* step in a container that is hidden but can come back (below a deleted
	* tree node or movable-list element, or a mergeable map whose key was
	* deleted), a very large step, and any step while the document is
	* detached. Those are never skipped.
	*
	* Performs at most one history item, as defined by grouping and the
	* merge interval. Returns whether local operations were generated.
	* `false` means that only steps without effect were left (the stack is
	* empty now), that the stack was empty, or that the step performed is
	* one that cannot be checked in advance and generated none (it is
	* consumed without undoing earlier items). Use `canUndo()` to check
	* whether history remains.
	*
	* Throws without changing the doc if the step would have to recreate a
	* container of a type unknown to this version (created by a newer
	* loro-crdt). That step, with every edit merged into it, is dropped and its
	* edits stay; the next call undoes the step before it, rebased over the
	* dropped step's edits like over a remote peer's.
	* @returns {boolean}
	*/
	undo() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.undomanager_undo(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return r0 !== 0;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	clear() {
		wasm.undomanager_clear(this.__wbg_ptr);
	}
	/**
	* Pause the UndoManager so that local edits and checkout events are ignored.
	*
	* While paused, local edits are not recorded as undo steps and checkout
	* events do not clear the stacks. Import events (remote changes) are still
	* processed so that the stacks remain correctly transformed against
	* concurrent edits.
	*
	* Use this before temporary checkouts (e.g. read-only history preview) that
	* should not disturb undo/redo history. Close any open group before pausing.
	*
	* Call `resume()` after returning the document to its original state.
	*/
	pause() {
		wasm.undomanager_pause(this.__wbg_ptr);
	}
	/**
	* Resume the UndoManager after a `pause()`.
	*/
	resume() {
		wasm.undomanager_resume(this.__wbg_ptr);
	}
	/**
	* Whether any step is on the redo stack. Like `canUndo()`.
	* @returns {boolean}
	*/
	canRedo() {
		return wasm.undomanager_canRedo(this.__wbg_ptr) !== 0;
	}
	/**
	* Whether any step is on the undo stack.
	*
	* The steps may all be without effect (remote changes left them nothing
	* to undo): nothing is removed from the stack when changes are imported.
	* `undo()` then skips them and returns `false`, and this is `false`
	* afterwards.
	* @returns {boolean}
	*/
	canUndo() {
		return wasm.undomanager_canUndo(this.__wbg_ptr) !== 0;
	}
	groupEnd() {
		wasm.undomanager_groupEnd(this.__wbg_ptr);
	}
	/**
	* Returns whether the UndoManager is currently paused.
	* @returns {boolean}
	*/
	isPaused() {
		return wasm.undomanager_isPaused(this.__wbg_ptr) !== 0;
	}
	/**
	* Set the on pop event listener.
	*
	* Every time an undo step or redo step is popped, the on pop event listener will be called.
	*
	* It is called for the step an `undo()`/`redo()` call performs. It is not
	* called for a step that leaves the stack another way: one evicted by
	* `maxUndoSteps`, or one the call skipped because it would change nothing
	* (see `undo()`).
	* @param {any} on_pop
	*/
	setOnPop(on_pop) {
		wasm.undomanager_setOnPop(this.__wbg_ptr, addHeapObject(on_pop));
	}
	/**
	* Clear only the redo stack, preserving the undo stack.
	*
	* This is useful when coordinating undo/redo across multiple participants
	* (e.g., multiple editors) where a new edit in one participant should
	* invalidate redo in all other participants.
	*/
	clearRedo() {
		wasm.undomanager_clearRedo(this.__wbg_ptr);
	}
	/**
	* Clear only the undo stack, preserving the redo stack.
	*/
	clearUndo() {
		wasm.undomanager_clearUndo(this.__wbg_ptr);
	}
	/**
	* Set the on push event listener.
	*
	* Every time an undo step or redo step is pushed, the on push event listener will be called.
	* @param {any} on_push
	*/
	setOnPush(on_push) {
		wasm.undomanager_setOnPush(this.__wbg_ptr, addHeapObject(on_push));
	}
};
var VersionVectorFinalization = typeof FinalizationRegistry === "undefined" ? {
	register: () => {},
	unregister: () => {}
} : new FinalizationRegistry((ptr) => wasm.__wbg_versionvector_free(ptr >>> 0, 1));
/**
* [VersionVector](https://en.wikipedia.org/wiki/Version_vector)
* is a map from [PeerID] to [Counter]. Its a right-open interval.
*
* i.e. a [VersionVector] of `{A: 1, B: 2}` means that A has 1 atomic op and B has 2 atomic ops,
* thus ID of `{client: A, counter: 1}` is out of the range.
*/
var VersionVector = class VersionVector {
	static __wrap(ptr) {
		ptr = ptr >>> 0;
		const obj = Object.create(VersionVector.prototype);
		obj.__wbg_ptr = ptr;
		VersionVectorFinalization.register(obj, obj.__wbg_ptr, obj);
		return obj;
	}
	__destroy_into_raw() {
		const ptr = this.__wbg_ptr;
		this.__wbg_ptr = 0;
		VersionVectorFinalization.unregister(this);
		return ptr;
	}
	free() {
		const ptr = this.__destroy_into_raw();
		wasm.__wbg_versionvector_free(ptr, 0);
	}
	/**
	* Get the counter of a peer.
	* @param {number | bigint | `${number}`} peer_id
	* @returns {number | undefined}
	*/
	get(peer_id) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.versionvector_get(retptr, this.__wbg_ptr, addHeapObject(peer_id));
			var r0 = getDataViewMemory0().getFloat64(retptr + 0, true);
			var r2 = getDataViewMemory0().getInt32(retptr + 8, true);
			if (getDataViewMemory0().getInt32(retptr + 12, true)) throw takeObject(r2);
			return r0 === 4294967297 ? void 0 : r0;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Create a new version vector.
	* @param {Map<PeerID, number> | Uint8Array | VersionVector | undefined | null} value
	*/
	constructor(value) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.versionvector_new(retptr, addHeapObject(value));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			this.__wbg_ptr = r0 >>> 0;
			VersionVectorFinalization.register(this, this.__wbg_ptr, this);
			return this;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Decode the version vector from a Uint8Array.
	* @param {Uint8Array} bytes
	* @returns {VersionVector}
	*/
	static decode(bytes) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			const ptr0 = passArray8ToWasm0(bytes, wasm.__wbindgen_malloc);
			const len0 = WASM_VECTOR_LEN;
			wasm.versionvector_decode(retptr, ptr0, len0);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return VersionVector.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Encode the version vector into a Uint8Array.
	* @returns {Uint8Array}
	*/
	encode() {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.versionvector_encode(retptr, this.__wbg_ptr);
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			var v1 = getArrayU8FromWasm0(r0, r1).slice();
			wasm.__wbindgen_free(r0, r1 * 1, 1);
			return v1;
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* @returns {number}
	*/
	length() {
		return wasm.versionvector_length(this.__wbg_ptr) >>> 0;
	}
	/**
	* @param {PeerID} peer
	*/
	remove(peer) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.versionvector_remove(retptr, this.__wbg_ptr, addHeapObject(peer));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* set the exclusive ending point. target id will NOT be included by self
	* @param {{ peer: PeerID, counter: number }} id
	*/
	setEnd(id) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.versionvector_setEnd(retptr, this.__wbg_ptr, addHeapObject(id));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Compare the version vector with another version vector.
	*
	* If they are concurrent, return undefined.
	* @param {VersionVector} other
	* @returns {number | undefined}
	*/
	compare(other) {
		_assertClass(other, VersionVector);
		const ret = wasm.versionvector_compare(this.__wbg_ptr, other.__wbg_ptr);
		return ret === 4294967297 ? void 0 : ret;
	}
	/**
	* set the inclusive ending point. target id will be included
	* @param {{ peer: PeerID, counter: number }} id
	*/
	setLast(id) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.versionvector_setLast(retptr, this.__wbg_ptr, addHeapObject(id));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			if (getDataViewMemory0().getInt32(retptr + 4, true)) throw takeObject(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
	/**
	* Convert the version vector to a Map
	* @returns {Map<PeerID, number>}
	*/
	toJSON() {
		return takeObject(wasm.versionvector_toJSON(this.__wbg_ptr));
	}
	/**
	* Create a new version vector from a Map.
	* @param {Map<PeerID, number>} version
	* @returns {VersionVector}
	*/
	static parseJSON(version) {
		try {
			const retptr = wasm.__wbindgen_add_to_stack_pointer(-16);
			wasm.versionvector_parseJSON(retptr, addHeapObject(version));
			var r0 = getDataViewMemory0().getInt32(retptr + 0, true);
			var r1 = getDataViewMemory0().getInt32(retptr + 4, true);
			if (getDataViewMemory0().getInt32(retptr + 8, true)) throw takeObject(r1);
			return VersionVector.__wrap(r0);
		} finally {
			wasm.__wbindgen_add_to_stack_pointer(16);
		}
	}
};
function __wbg_String_8f0eb39a4a4c2f66(arg0, arg1) {
	const ptr1 = passStringToWasm0(String(getObject(arg1)), wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
	const len1 = WASM_VECTOR_LEN;
	getDataViewMemory0().setInt32(arg0 + 4, len1, true);
	getDataViewMemory0().setInt32(arg0 + 0, ptr1, true);
}
function __wbg_apply_eb9e9b97497f91e4() {
	return handleError(function(arg0, arg1, arg2) {
		return addHeapObject(Reflect.apply(getObject(arg0), getObject(arg1), getObject(arg2)));
	}, arguments);
}
function __wbg_buffer_609cc3eee51ed158(arg0) {
	return addHeapObject(getObject(arg0).buffer);
}
function __wbg_byteLength_e674b853d9c77e1d(arg0) {
	return getObject(arg0).byteLength;
}
function __wbg_byteLength_ea52ac3de882b483(arg0) {
	return getObject(arg0).byteLength;
}
function __wbg_call_672a4d21634d4a24() {
	return handleError(function(arg0, arg1) {
		return addHeapObject(getObject(arg0).call(getObject(arg1)));
	}, arguments);
}
function __wbg_call_7cccdd69e0791ae2() {
	return handleError(function(arg0, arg1, arg2) {
		return addHeapObject(getObject(arg0).call(getObject(arg1), getObject(arg2)));
	}, arguments);
}
function __wbg_call_833bed5770ea2041() {
	return handleError(function(arg0, arg1, arg2, arg3) {
		return addHeapObject(getObject(arg0).call(getObject(arg1), getObject(arg2), getObject(arg3)));
	}, arguments);
}
function __wbg_call_b8adc8b1d0a0d8eb() {
	return handleError(function(arg0, arg1, arg2, arg3, arg4) {
		return addHeapObject(getObject(arg0).call(getObject(arg1), getObject(arg2), getObject(arg3), getObject(arg4)));
	}, arguments);
}
function __wbg_changemodifier_new(arg0) {
	return addHeapObject(ChangeModifier.__wrap(arg0));
}
function __wbg_copyBytesToJs_a555755320670abe(arg0, arg1) {
	return addHeapObject(copyBytesToJs(getArrayU8FromWasm0(arg0, arg1)));
}
function __wbg_crypto_574e78ad8b13b65f(arg0) {
	return addHeapObject(getObject(arg0).crypto);
}
function __wbg_cursor_new(arg0) {
	return addHeapObject(Cursor.__wrap(arg0));
}
function __wbg_done_769e5ede4b31c67b(arg0) {
	return getObject(arg0).done;
}
function __wbg_encodeShortText_53aff49cf7ef54af(arg0, arg1, arg2) {
	return encodeShortText(getObject(arg0), getArrayU8FromWasm0(arg1, arg2));
}
function __wbg_entries_3265d4158b33e5dc(arg0) {
	return addHeapObject(Object.entries(getObject(arg0)));
}
function __wbg_entries_c8a90a7ed73e84ce(arg0) {
	return addHeapObject(getObject(arg0).entries());
}
function __wbg_error_cc09d7d82e70f191(arg0, arg1) {
	console.error(getStringFromWasm0(arg0, arg1));
}
function __wbg_from_2a5d3e218e67aa85(arg0) {
	return addHeapObject(Array.from(getObject(arg0)));
}
function __wbg_getOwnPropertySymbols_97eebed6fe6e08be(arg0) {
	return addHeapObject(Object.getOwnPropertySymbols(getObject(arg0)));
}
function __wbg_getPendingFlagBox_798d13da205465ab() {
	return addHeapObject(getPendingFlagBox());
}
function __wbg_getRandomValues_b8f5dbd5f3995a9e() {
	return handleError(function(arg0, arg1) {
		getObject(arg0).getRandomValues(getObject(arg1));
	}, arguments);
}
function __wbg_get_67b2ba62fc30de12() {
	return handleError(function(arg0, arg1) {
		return addHeapObject(Reflect.get(getObject(arg0), getObject(arg1)));
	}, arguments);
}
function __wbg_get_b9b93047fe3cf45b(arg0, arg1) {
	return addHeapObject(getObject(arg0)[arg1 >>> 0]);
}
function __wbg_getwithrefkey_1dc361bd10053bfe(arg0, arg1) {
	return addHeapObject(getObject(arg0)[getObject(arg1)]);
}
function __wbg_instanceof_ArrayBuffer_e14585432e3737fc(arg0) {
	let result;
	try {
		result = getObject(arg0) instanceof ArrayBuffer;
	} catch (_) {
		result = false;
	}
	return result;
}
function __wbg_instanceof_Map_f3469ce2244d2430(arg0) {
	let result;
	try {
		result = getObject(arg0) instanceof Map;
	} catch (_) {
		result = false;
	}
	return result;
}
function __wbg_instanceof_Object_7f2dcef8f78644a4(arg0) {
	let result;
	try {
		result = getObject(arg0) instanceof Object;
	} catch (_) {
		result = false;
	}
	return result;
}
function __wbg_instanceof_Uint8Array_17156bcf118086a9(arg0) {
	let result;
	try {
		result = getObject(arg0) instanceof Uint8Array;
	} catch (_) {
		result = false;
	}
	return result;
}
function __wbg_isArray_a1eab7e0d067391b(arg0) {
	return Array.isArray(getObject(arg0));
}
function __wbg_isSafeInteger_343e2beeeece1bb0(arg0) {
	return Number.isSafeInteger(getObject(arg0));
}
function __wbg_iterator_9a24c88df860dc65() {
	return addHeapObject(Symbol.iterator);
}
function __wbg_length_a446193dc22c12f8(arg0) {
	return getObject(arg0).length;
}
function __wbg_length_d56737991078581b(arg0) {
	return getObject(arg0).length;
}
function __wbg_length_e2d2a49132c1b256(arg0) {
	return getObject(arg0).length;
}
function __wbg_log_0cc1b7768397bcfe(arg0, arg1, arg2, arg3, arg4, arg5, arg6, arg7) {
	let deferred0_0;
	let deferred0_1;
	try {
		deferred0_0 = arg0;
		deferred0_1 = arg1;
		console.log(getStringFromWasm0(arg0, arg1), getStringFromWasm0(arg2, arg3), getStringFromWasm0(arg4, arg5), getStringFromWasm0(arg6, arg7));
	} finally {
		wasm.__wbindgen_free(deferred0_0, deferred0_1, 1);
	}
}
function __wbg_log_1211261afb9b9c56(arg0, arg1) {
	console.log(getStringFromWasm0(arg0, arg1));
}
function __wbg_log_cb9e190acc5753fb(arg0, arg1) {
	let deferred0_0;
	let deferred0_1;
	try {
		deferred0_0 = arg0;
		deferred0_1 = arg1;
		console.log(getStringFromWasm0(arg0, arg1));
	} finally {
		wasm.__wbindgen_free(deferred0_0, deferred0_1, 1);
	}
}
function __wbg_lorocounter_new(arg0) {
	return addHeapObject(LoroCounter.__wrap(arg0));
}
function __wbg_lorolist_new(arg0) {
	return addHeapObject(LoroList.__wrap(arg0));
}
function __wbg_loromap_new(arg0) {
	return addHeapObject(LoroMap.__wrap(arg0));
}
function __wbg_loromovablelist_new(arg0) {
	return addHeapObject(LoroMovableList.__wrap(arg0));
}
function __wbg_lorotext_new(arg0) {
	return addHeapObject(LoroText.__wrap(arg0));
}
function __wbg_lorotree_new(arg0) {
	return addHeapObject(LoroTree.__wrap(arg0));
}
function __wbg_lorotreenode_new(arg0) {
	return addHeapObject(LoroTreeNode.__wrap(arg0));
}
function __wbg_makeTreeNodeObj_ba1cfb3c6edf089e(arg0, arg1, arg2, arg3, arg4, arg5, arg6, arg7) {
	return addHeapObject(makeTreeNodeObj(getStringFromWasm0(arg0, arg1), takeObject(arg2), arg3 >>> 0, getStringFromWasm0(arg4, arg5), takeObject(arg6), getObject(arg7)));
}
function __wbg_mark_7438147ce31e9d4b(arg0, arg1) {
	performance.mark(getStringFromWasm0(arg0, arg1));
}
function __wbg_measure_fb7825c11612c823() {
	return handleError(function(arg0, arg1, arg2, arg3) {
		let deferred0_0;
		let deferred0_1;
		let deferred1_0;
		let deferred1_1;
		try {
			deferred0_0 = arg0;
			deferred0_1 = arg1;
			deferred1_0 = arg2;
			deferred1_1 = arg3;
			performance.measure(getStringFromWasm0(arg0, arg1), getStringFromWasm0(arg2, arg3));
		} finally {
			wasm.__wbindgen_free(deferred0_0, deferred0_1, 1);
			wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
		}
	}, arguments);
}
function __wbg_msCrypto_a61aeb35a24c1329(arg0) {
	return addHeapObject(getObject(arg0).msCrypto);
}
function __wbg_new_405e22f390576ce2() {
	return addHeapObject(/* @__PURE__ */ new Object());
}
function __wbg_new_5e0be73521bc8c17() {
	return addHeapObject(/* @__PURE__ */ new Map());
}
function __wbg_new_78feb108b6472713() {
	return addHeapObject(new Array());
}
function __wbg_new_a12002a7f91c75be(arg0) {
	return addHeapObject(new Uint8Array(getObject(arg0)));
}
function __wbg_new_c68d7209be747379(arg0, arg1) {
	return addHeapObject(new Error(getStringFromWasm0(arg0, arg1)));
}
function __wbg_newnoargs_105ed471475aaf50(arg0, arg1) {
	return addHeapObject(new Function(getStringFromWasm0(arg0, arg1)));
}
function __wbg_newwithbyteoffsetandlength_d97e637ebe145a9a(arg0, arg1, arg2) {
	return addHeapObject(new Uint8Array(getObject(arg0), arg1 >>> 0, arg2 >>> 0));
}
function __wbg_newwithlength_a381634e90c276d4(arg0) {
	return addHeapObject(new Uint8Array(arg0 >>> 0));
}
function __wbg_newwithlength_c4c419ef0bc8a1f8(arg0) {
	return addHeapObject(new Array(arg0 >>> 0));
}
function __wbg_next_25feadfc0913fea9(arg0) {
	return addHeapObject(getObject(arg0).next);
}
function __wbg_next_6574e1a8a62d1055() {
	return handleError(function(arg0) {
		return addHeapObject(getObject(arg0).next());
	}, arguments);
}
function __wbg_node_905d3e251edff8a2(arg0) {
	return addHeapObject(getObject(arg0).node);
}
function __wbg_now_f4edf453a154280e() {
	return Date.now();
}
function __wbg_ownKeys_3930041068756f1f() {
	return handleError(function(arg0) {
		return addHeapObject(Reflect.ownKeys(getObject(arg0)));
	}, arguments);
}
function __wbg_parse_def2e24ef1252aff() {
	return handleError(function(arg0, arg1) {
		return addHeapObject(JSON.parse(getStringFromWasm0(arg0, arg1)));
	}, arguments);
}
function __wbg_process_dc0fbacc7c1c06f7(arg0) {
	return addHeapObject(getObject(arg0).process);
}
function __wbg_push_737cfc8c1432c2c6(arg0, arg1) {
	return getObject(arg0).push(getObject(arg1));
}
function __wbg_randomFillSync_ac0988aba3254290() {
	return handleError(function(arg0, arg1) {
		getObject(arg0).randomFillSync(takeObject(arg1));
	}, arguments);
}
function __wbg_require_60cc747a6bc5215a() {
	return handleError(function() {
		return addHeapObject(module.require);
	}, arguments);
}
function __wbg_resolve_4851785c9c5f573d(arg0) {
	return addHeapObject(Promise.resolve(getObject(arg0)));
}
function __wbg_schedulePendingCheck_9b87cc2a7036d1a1(arg0) {
	schedulePendingCheck(getObject(arg0));
}
function __wbg_setPendingFlag_15c588e38498af36(arg0) {
	setPendingFlag(arg0 !== 0);
}
function __wbg_set_37837023f3d740e8(arg0, arg1, arg2) {
	getObject(arg0)[arg1 >>> 0] = takeObject(arg2);
}
function __wbg_set_3f1d0b984ed272ed(arg0, arg1, arg2) {
	getObject(arg0)[takeObject(arg1)] = takeObject(arg2);
}
function __wbg_set_65595bdd868b3009(arg0, arg1, arg2) {
	getObject(arg0).set(getObject(arg1), arg2 >>> 0);
}
function __wbg_set_8fc6bf8a5b1071d1(arg0, arg1, arg2) {
	return addHeapObject(getObject(arg0).set(getObject(arg1), getObject(arg2)));
}
function __wbg_set_bb8cecf6a62b9f46() {
	return handleError(function(arg0, arg1, arg2) {
		return Reflect.set(getObject(arg0), getObject(arg1), getObject(arg2));
	}, arguments);
}
function __wbg_setname_6df54b7ebf9404a9(arg0, arg1, arg2) {
	getObject(arg0).name = getStringFromWasm0(arg1, arg2);
}
function __wbg_shortTextCodeUnit_57c4966f3b28924b(arg0) {
	return shortTextCodeUnit(getObject(arg0));
}
function __wbg_singlePeerImportStatus_1075070c28f7d452(arg0, arg1, arg2, arg3) {
	return addHeapObject(singlePeerImportStatus(getStringFromWasm0(arg0, arg1), arg2, arg3));
}
function __wbg_stateCid_e7ca0146e35686e7(arg0, arg1, arg2) {
	return addHeapObject(stateCid(getObject(arg0), arg1, arg2));
}
function __wbg_stateContainer_de78a82317755eec(arg0, arg1, arg2) {
	return addHeapObject(stateContainer(arg0, getObject(arg1), takeObject(arg2)));
}
function __wbg_stateIndex_2df70b30f0a2bfbc() {
	return handleError(function(arg0, arg1, arg2) {
		stateIndex(getObject(arg0), arg1 >>> 0, getObject(arg2));
	}, arguments);
}
function __wbg_stateOptions_552d584995e6220f() {
	return handleError(function(arg0, arg1) {
		return addHeapObject(stateOptions(takeObject(arg0), arg1 !== 0));
	}, arguments);
}
function __wbg_stateRootCid_c1e012c9920d5c25(arg0, arg1, arg2) {
	return addHeapObject(stateRootCid(getStringFromWasm0(arg0, arg1), arg2));
}
function __wbg_stateSet_769bba542a246320() {
	return handleError(function(arg0, arg1, arg2) {
		stateSet(getObject(arg0), getObject(arg1), getObject(arg2));
	}, arguments);
}
function __wbg_stateSlice_e4a37cab839732a5(arg0, arg1, arg2) {
	return addHeapObject(stateSlice(takeObject(arg0), arg1 >>> 0, arg2 >>> 0));
}
function __wbg_stateValue_70bfa1fa8606bc08(arg0) {
	return addHeapObject(stateValue(takeObject(arg0)));
}
function __wbg_static_accessor_GLOBAL_88a902d13a557d07() {
	const ret = typeof global === "undefined" ? null : global;
	return isLikeNone(ret) ? 0 : addHeapObject(ret);
}
function __wbg_static_accessor_GLOBAL_THIS_56578be7e9f832b0() {
	const ret = typeof globalThis === "undefined" ? null : globalThis;
	return isLikeNone(ret) ? 0 : addHeapObject(ret);
}
function __wbg_static_accessor_SELF_37c5d418e4bf5819() {
	const ret = typeof self === "undefined" ? null : self;
	return isLikeNone(ret) ? 0 : addHeapObject(ret);
}
function __wbg_static_accessor_WINDOW_5de37043a91a9c40() {
	const ret = typeof window === "undefined" ? null : window;
	return isLikeNone(ret) ? 0 : addHeapObject(ret);
}
function __wbg_subarray_aa9065fa9dc5df96(arg0, arg1, arg2) {
	return addHeapObject(getObject(arg0).subarray(arg1 >>> 0, arg2 >>> 0));
}
function __wbg_then_44b73946d2fb3e7d(arg0, arg1) {
	return addHeapObject(getObject(arg0).then(getObject(arg1)));
}
function __wbg_value_cd1ffa7b1ab794f1(arg0) {
	return addHeapObject(getObject(arg0).value);
}
function __wbg_versions_c01dfd4722a88165(arg0) {
	return addHeapObject(getObject(arg0).versions);
}
function __wbg_versionvector_new(arg0) {
	return addHeapObject(VersionVector.__wrap(arg0));
}
function __wbg_warn_9e1211f39db4a79e(arg0, arg1) {
	console.warn(getStringFromWasm0(arg0, arg1));
}
function __wbindgen_as_number(arg0) {
	return +getObject(arg0);
}
function __wbindgen_bigint_from_i64(arg0) {
	return addHeapObject(arg0);
}
function __wbindgen_bigint_from_u64(arg0) {
	return addHeapObject(BigInt.asUintN(64, arg0));
}
function __wbindgen_bigint_get_as_i64(arg0, arg1) {
	const v = getObject(arg1);
	const ret = typeof v === "bigint" ? v : void 0;
	getDataViewMemory0().setBigInt64(arg0 + 8, isLikeNone(ret) ? BigInt(0) : ret, true);
	getDataViewMemory0().setInt32(arg0 + 0, !isLikeNone(ret), true);
}
function __wbindgen_boolean_get(arg0) {
	const v = getObject(arg0);
	return typeof v === "boolean" ? v ? 1 : 0 : 2;
}
function __wbindgen_cb_drop(arg0) {
	const obj = takeObject(arg0).original;
	if (obj.cnt-- == 1) {
		obj.a = 0;
		return true;
	}
	return false;
}
function __wbindgen_closure_wrapper139(arg0, arg1, arg2) {
	return addHeapObject(makeMutClosure(arg0, arg1, 18, __wbg_adapter_58));
}
function __wbindgen_closure_wrapper339(arg0, arg1, arg2) {
	return addHeapObject(makeMutClosure(arg0, arg1, 18, __wbg_adapter_61));
}
function __wbindgen_closure_wrapper647(arg0, arg1, arg2) {
	return addHeapObject(makeMutClosure(arg0, arg1, 18, __wbg_adapter_64));
}
function __wbindgen_debug_string(arg0, arg1) {
	const ptr1 = passStringToWasm0(debugString(getObject(arg1)), wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
	const len1 = WASM_VECTOR_LEN;
	getDataViewMemory0().setInt32(arg0 + 4, len1, true);
	getDataViewMemory0().setInt32(arg0 + 0, ptr1, true);
}
function __wbindgen_error_new(arg0, arg1) {
	return addHeapObject(new Error(getStringFromWasm0(arg0, arg1)));
}
function __wbindgen_in(arg0, arg1) {
	return getObject(arg0) in getObject(arg1);
}
function __wbindgen_is_array(arg0) {
	return Array.isArray(getObject(arg0));
}
function __wbindgen_is_bigint(arg0) {
	return typeof getObject(arg0) === "bigint";
}
function __wbindgen_is_function(arg0) {
	return typeof getObject(arg0) === "function";
}
function __wbindgen_is_null(arg0) {
	return getObject(arg0) === null;
}
function __wbindgen_is_object(arg0) {
	const val = getObject(arg0);
	return typeof val === "object" && val !== null;
}
function __wbindgen_is_string(arg0) {
	return typeof getObject(arg0) === "string";
}
function __wbindgen_is_undefined(arg0) {
	return getObject(arg0) === void 0;
}
function __wbindgen_jsval_eq(arg0, arg1) {
	return getObject(arg0) === getObject(arg1);
}
function __wbindgen_jsval_loose_eq(arg0, arg1) {
	return getObject(arg0) == getObject(arg1);
}
function __wbindgen_memory() {
	return addHeapObject(wasm.memory);
}
function __wbindgen_number_get(arg0, arg1) {
	const obj = getObject(arg1);
	const ret = typeof obj === "number" ? obj : void 0;
	getDataViewMemory0().setFloat64(arg0 + 8, isLikeNone(ret) ? 0 : ret, true);
	getDataViewMemory0().setInt32(arg0 + 0, !isLikeNone(ret), true);
}
function __wbindgen_number_new(arg0) {
	return addHeapObject(arg0);
}
function __wbindgen_object_clone_ref(arg0) {
	return addHeapObject(getObject(arg0));
}
function __wbindgen_object_drop_ref(arg0) {
	takeObject(arg0);
}
function __wbindgen_rethrow(arg0) {
	throw takeObject(arg0);
}
function __wbindgen_string_get(arg0, arg1) {
	const obj = getObject(arg1);
	const ret = typeof obj === "string" ? obj : void 0;
	var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
	var len1 = WASM_VECTOR_LEN;
	getDataViewMemory0().setInt32(arg0 + 4, len1, true);
	getDataViewMemory0().setInt32(arg0 + 0, ptr1, true);
}
function __wbindgen_string_new(arg0, arg1) {
	return addHeapObject(getStringFromWasm0(arg0, arg1));
}
function __wbindgen_throw(arg0, arg1) {
	throw new Error(getStringFromWasm0(arg0, arg1));
}
function __wbindgen_typeof(arg0) {
	return addHeapObject(typeof getObject(arg0));
}
var __loroContainerIdCache = Symbol("loroContainerId");
function __loroCacheContainerIdGetter(ContainerClass) {
	const prototype = ContainerClass.prototype;
	const idDescriptor = Object.getOwnPropertyDescriptor(prototype, "id");
	const getId = idDescriptor && idDescriptor.get;
	const destroyDescriptor = Object.getOwnPropertyDescriptor(prototype, "__destroy_into_raw");
	const destroy = destroyDescriptor && destroyDescriptor.value;
	if (!getId || !destroyDescriptor || !destroy) throw new Error("Unexpected wasm-bindgen container wrapper shape");
	Object.defineProperty(prototype, "id", {
		...idDescriptor,
		get() {
			if (this.__wbg_ptr === 0) return getId.call(this);
			const cached = this[__loroContainerIdCache];
			if (cached !== void 0) return cached;
			const id = getId.call(this);
			try {
				Object.defineProperty(this, __loroContainerIdCache, {
					configurable: true,
					value: id
				});
			} catch {}
			return id;
		}
	});
	Object.defineProperty(prototype, "__destroy_into_raw", {
		...destroyDescriptor,
		value() {
			try {
				delete this[__loroContainerIdCache];
			} catch {}
			return destroy.call(this);
		}
	});
}
function __loroCacheKindMethod(ContainerClass) {
	const prototype = ContainerClass.prototype;
	const kindDescriptor = Object.getOwnPropertyDescriptor(prototype, "kind");
	const kind = kindDescriptor && kindDescriptor.value;
	if (typeof kind !== "function") throw new Error("Unexpected wasm-bindgen container wrapper shape");
	let cached;
	Object.defineProperty(prototype, "kind", {
		...kindDescriptor,
		value() {
			if (this.__wbg_ptr === 0) return kind.call(this);
			if (cached === void 0) cached = kind.call(this);
			return cached;
		}
	});
}
for (const ContainerClass of [
	LoroMap,
	LoroText,
	LoroList,
	LoroTree,
	LoroMovableList,
	LoroCounter
]) {
	__loroCacheContainerIdGetter(ContainerClass);
	__loroCacheKindMethod(ContainerClass);
}
// node_modules/loro-crdt/browser/loro_wasm.js
var imports = {
	AwarenessWasm,
	ChangeModifier,
	Cursor,
	EphemeralStoreWasm,
	LORO_VERSION,
	LoroCounter,
	LoroDoc,
	LoroList,
	LoroMap,
	LoroMovableList,
	LoroText,
	LoroTree,
	LoroTreeNode,
	UndoManager,
	VersionVector,
	__wbg_String_8f0eb39a4a4c2f66,
	__wbg_apply_eb9e9b97497f91e4,
	__wbg_buffer_609cc3eee51ed158,
	__wbg_byteLength_e674b853d9c77e1d,
	__wbg_byteLength_ea52ac3de882b483,
	__wbg_call_672a4d21634d4a24,
	__wbg_call_7cccdd69e0791ae2,
	__wbg_call_833bed5770ea2041,
	__wbg_call_b8adc8b1d0a0d8eb,
	__wbg_changemodifier_new,
	__wbg_copyBytesToJs_a555755320670abe,
	__wbg_crypto_574e78ad8b13b65f,
	__wbg_cursor_new,
	__wbg_done_769e5ede4b31c67b,
	__wbg_encodeShortText_53aff49cf7ef54af,
	__wbg_entries_3265d4158b33e5dc,
	__wbg_entries_c8a90a7ed73e84ce,
	__wbg_error_cc09d7d82e70f191,
	__wbg_from_2a5d3e218e67aa85,
	__wbg_getOwnPropertySymbols_97eebed6fe6e08be,
	__wbg_getPendingFlagBox_798d13da205465ab,
	__wbg_getRandomValues_b8f5dbd5f3995a9e,
	__wbg_get_67b2ba62fc30de12,
	__wbg_get_b9b93047fe3cf45b,
	__wbg_getwithrefkey_1dc361bd10053bfe,
	__wbg_instanceof_ArrayBuffer_e14585432e3737fc,
	__wbg_instanceof_Map_f3469ce2244d2430,
	__wbg_instanceof_Object_7f2dcef8f78644a4,
	__wbg_instanceof_Uint8Array_17156bcf118086a9,
	__wbg_isArray_a1eab7e0d067391b,
	__wbg_isSafeInteger_343e2beeeece1bb0,
	__wbg_iterator_9a24c88df860dc65,
	__wbg_length_a446193dc22c12f8,
	__wbg_length_d56737991078581b,
	__wbg_length_e2d2a49132c1b256,
	__wbg_log_0cc1b7768397bcfe,
	__wbg_log_1211261afb9b9c56,
	__wbg_log_cb9e190acc5753fb,
	__wbg_lorocounter_new,
	__wbg_lorolist_new,
	__wbg_loromap_new,
	__wbg_loromovablelist_new,
	__wbg_lorotext_new,
	__wbg_lorotree_new,
	__wbg_lorotreenode_new,
	__wbg_makeTreeNodeObj_ba1cfb3c6edf089e,
	__wbg_mark_7438147ce31e9d4b,
	__wbg_measure_fb7825c11612c823,
	__wbg_msCrypto_a61aeb35a24c1329,
	__wbg_new_405e22f390576ce2,
	__wbg_new_5e0be73521bc8c17,
	__wbg_new_78feb108b6472713,
	__wbg_new_a12002a7f91c75be,
	__wbg_new_c68d7209be747379,
	__wbg_newnoargs_105ed471475aaf50,
	__wbg_newwithbyteoffsetandlength_d97e637ebe145a9a,
	__wbg_newwithlength_a381634e90c276d4,
	__wbg_newwithlength_c4c419ef0bc8a1f8,
	__wbg_next_25feadfc0913fea9,
	__wbg_next_6574e1a8a62d1055,
	__wbg_node_905d3e251edff8a2,
	__wbg_now_f4edf453a154280e,
	__wbg_ownKeys_3930041068756f1f,
	__wbg_parse_def2e24ef1252aff,
	__wbg_process_dc0fbacc7c1c06f7,
	__wbg_push_737cfc8c1432c2c6,
	__wbg_randomFillSync_ac0988aba3254290,
	__wbg_require_60cc747a6bc5215a,
	__wbg_resolve_4851785c9c5f573d,
	__wbg_schedulePendingCheck_9b87cc2a7036d1a1,
	__wbg_setPendingFlag_15c588e38498af36,
	__wbg_set_37837023f3d740e8,
	__wbg_set_3f1d0b984ed272ed,
	__wbg_set_65595bdd868b3009,
	__wbg_set_8fc6bf8a5b1071d1,
	__wbg_set_bb8cecf6a62b9f46,
	__wbg_set_wasm,
	__wbg_setname_6df54b7ebf9404a9,
	__wbg_shortTextCodeUnit_57c4966f3b28924b,
	__wbg_singlePeerImportStatus_1075070c28f7d452,
	__wbg_stateCid_e7ca0146e35686e7,
	__wbg_stateContainer_de78a82317755eec,
	__wbg_stateIndex_2df70b30f0a2bfbc,
	__wbg_stateOptions_552d584995e6220f,
	__wbg_stateRootCid_c1e012c9920d5c25,
	__wbg_stateSet_769bba542a246320,
	__wbg_stateSlice_e4a37cab839732a5,
	__wbg_stateValue_70bfa1fa8606bc08,
	__wbg_static_accessor_GLOBAL_88a902d13a557d07,
	__wbg_static_accessor_GLOBAL_THIS_56578be7e9f832b0,
	__wbg_static_accessor_SELF_37c5d418e4bf5819,
	__wbg_static_accessor_WINDOW_5de37043a91a9c40,
	__wbg_subarray_aa9065fa9dc5df96,
	__wbg_then_44b73946d2fb3e7d,
	__wbg_value_cd1ffa7b1ab794f1,
	__wbg_versions_c01dfd4722a88165,
	__wbg_versionvector_new,
	__wbg_warn_9e1211f39db4a79e,
	__wbindgen_as_number,
	__wbindgen_bigint_from_i64,
	__wbindgen_bigint_from_u64,
	__wbindgen_bigint_get_as_i64,
	__wbindgen_boolean_get,
	__wbindgen_cb_drop,
	__wbindgen_closure_wrapper139,
	__wbindgen_closure_wrapper339,
	__wbindgen_closure_wrapper647,
	__wbindgen_debug_string,
	__wbindgen_error_new,
	__wbindgen_in,
	__wbindgen_is_array,
	__wbindgen_is_bigint,
	__wbindgen_is_function,
	__wbindgen_is_null,
	__wbindgen_is_object,
	__wbindgen_is_string,
	__wbindgen_is_undefined,
	__wbindgen_jsval_eq,
	__wbindgen_jsval_loose_eq,
	__wbindgen_memory,
	__wbindgen_number_get,
	__wbindgen_number_new,
	__wbindgen_object_clone_ref,
	__wbindgen_object_drop_ref,
	__wbindgen_rethrow,
	__wbindgen_string_get,
	__wbindgen_string_new,
	__wbindgen_throw,
	__wbindgen_typeof,
	callPendingEvents,
	decodeFrontiers,
	decodeImportBlobMeta,
	encodeFrontiers,
	getGlobalMemoryBudget,
	globalMemoryStats,
	isValidContainerId,
	reclaimGlobalMemory,
	redactJsonUpdates,
	run,
	setDebug,
	setGlobalMemoryBudget,
	tryReclaimGlobalToBudget
};
var WASM_IMPORTS = { "./loro_wasm_bg.js": imports };
var finalize = (exports) => {
	imports.__wbg_set_wasm(exports);
	tryStart(exports);
};
function tryStart(exports) {
	if (typeof exports.__wbindgen_start === "function") exports.__wbindgen_start();
}
function loadWasmBytesSync(url) {
	if (typeof XMLHttpRequest !== "function") throw new Error("loro-crdt browser build requires XMLHttpRequest for synchronous WASM loading. Use the nodejs, web, base64, or bundler entry for this runtime.");
	const request = new XMLHttpRequest();
	request.open("GET", url, false);
	request.overrideMimeType("text/plain; charset=x-user-defined");
	request.send(null);
	if (request.status !== 0 && (request.status < 200 || request.status >= 300)) throw new Error(`Failed to load loro-crdt WASM from ${url}: ${request.status} ${request.statusText}`);
	const text = request.responseText;
	const bytes = new Uint8Array(text.length);
	for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i) & 255;
	return bytes;
}
function instantiateSync(bytes, importObject) {
	const module = new WebAssembly.Module(bytes);
	return new WebAssembly.Instance(module, importObject);
}
finalize(instantiateSync(loadWasmBytesSync(new URL("/assets/loro_wasm_bg-BoHSb_7w.wasm", "" + import.meta.url).href), WASM_IMPORTS).exports);
// node_modules/loro-crdt/browser/index.js
var CONTAINER_TYPES = [
	"Map",
	"Text",
	"List",
	"Tree",
	"MovableList",
	"Counter"
];
function isContainerId(s) {
	return typeof s === "string" && s.startsWith("cid:") && isValidContainerId(s);
}
/**  Whether the value is a container.
*
* # Example
*
* ```ts
* const doc = new LoroDoc();
* const map = doc.getMap("map");
* const list = doc.getList("list");
* const text = doc.getText("text");
* isContainer(map); // true
* isContainer(list); // true
* isContainer(text); // true
* isContainer(123); // false
* isContainer("123"); // false
* isContainer({}); // false
* ```
*/
function isContainer(value) {
	if (typeof value !== "object" || value == null) return false;
	const p = Object.getPrototypeOf(value);
	if (p == null || typeof p !== "object" || typeof p["kind"] !== "function") return false;
	return CONTAINER_TYPES.includes(value.kind());
}
LoroDoc.prototype.toJsonWithReplacer = function(replacer) {
	const processed = /* @__PURE__ */ new Set();
	const doc = this;
	const m = (key, value) => {
		if (typeof value === "string") {
			if (value.startsWith("cid:") && isContainerId(value) && !processed.has(value)) {
				processed.add(value);
				const container = doc.getContainerById(value);
				if (container == null) throw new Error(`ContainerID not found: ${value}`);
				const ans = replacer(key, container);
				if (ans === container) {
					const ans = container.getShallowValue();
					if (typeof ans === "object") return run(ans);
					return ans;
				}
				if (isContainer(ans)) throw new Error("Using new container is not allowed in toJsonWithReplacer");
				if (typeof ans === "object" && ans != null) return run(ans);
				return ans;
			}
		}
		if (typeof value === "object" && value != null) return run(value);
		const ans = replacer(key, value);
		if (isContainer(ans)) throw new Error("Using new container is not allowed in toJsonWithReplacer");
		return ans;
	};
	const run = (layer) => {
		if (Array.isArray(layer)) return layer.map((item, index) => {
			return m(index, item);
		}).filter((item) => item !== void 0);
		const result = {};
		for (const [key, value] of Object.entries(layer)) {
			const ans = m(key, value);
			if (ans !== void 0) result[key] = ans;
		}
		return result;
	};
	return run(doc.getShallowValue());
};
var CALL_PENDING_EVENTS_WRAPPED = Symbol("loro.callPendingEventsWrapped");
var pendingFlagBox;
function flushPendingEvents() {
	if (pendingFlagBox === void 0) pendingFlagBox = LoroDoc._pendingFlagBox();
	if (pendingFlagBox.active) callPendingEvents();
}
function decorateMethod(prototype, method) {
	const descriptor = Object.getOwnPropertyDescriptor(prototype, method);
	if (!descriptor || typeof descriptor.value !== "function") return;
	const original = descriptor.value;
	if (original[CALL_PENDING_EVENTS_WRAPPED]) return;
	const wrapped = function(a, b, c) {
		let result;
		try {
			switch (arguments.length) {
				case 0:
					result = original.call(this);
					break;
				case 1:
					result = original.call(this, a);
					break;
				case 2:
					result = original.call(this, a, b);
					break;
				case 3:
					result = original.call(this, a, b, c);
					break;
				default: result = Reflect.apply(original, this, arguments);
			}
			return result;
		} finally {
			if (result && typeof result.then === "function") result.finally(() => {
				flushPendingEvents();
			});
			else flushPendingEvents();
		}
	};
	wrapped[CALL_PENDING_EVENTS_WRAPPED] = true;
	Object.defineProperty(prototype, method, {
		...descriptor,
		value: wrapped
	});
}
{
	const origCommit = LoroDoc.prototype.commit;
	const fastCommit = function(options) {
		try {
			if (options == null) this._commitNoOpts();
			else origCommit.call(this, options);
		} finally {
			flushPendingEvents();
		}
	};
	fastCommit[CALL_PENDING_EVENTS_WRAPPED] = true;
	LoroDoc.prototype.commit = fastCommit;
	const origTextInsert = LoroText.prototype.insert;
	LoroText.prototype.insert = function(index, content) {
		if (typeof content === "string" && content.length === 1) {
			const code = content.charCodeAt(0);
			if (code < 55296 || code > 57343) return this._insertCodeUnit(index, code);
		}
		return origTextInsert.call(this, index, content);
	};
	const BIGINT_ZERO = typeof BigInt === "function" ? BigInt(0) : null;
	const BIGINT_U32_MAX = typeof BigInt === "function" ? BigInt(0xffffffff) : null;
	function toFastU32(v) {
		if (typeof v === "number") return Number.isInteger(v) && v >= 0 && v <= 0xffffffff ? v : -1;
		if (typeof v === "bigint" && BIGINT_ZERO !== null && BIGINT_U32_MAX !== null && v >= BIGINT_ZERO && v <= BIGINT_U32_MAX) return Number(v);
		return -1;
	}
	function buildFallbackRange(range, startRaw) {
		const synthetic = Object.create(null);
		if (startRaw !== void 0 || "start" in range) synthetic.start = startRaw;
		else {
			const endRaw = range.end;
			if (endRaw !== void 0 || "end" in range) synthetic.end = endRaw;
		}
		return synthetic;
	}
	function callWithFastRange(target, range, key, value, hasValue, origMethod) {
		if (range != null && typeof range === "object" && typeof key === "string") {
			const startRaw = range.start;
			const start = toFastU32(startRaw);
			if (start >= 0) {
				const endRaw = range.end;
				const end = toFastU32(endRaw);
				if (end >= 0) return hasValue ? target._markRange(start, end, key, value) : target._unmarkRange(start, end, key);
				const synthetic = Object.create(null);
				synthetic.start = start;
				if (endRaw !== void 0 || "end" in range) synthetic.end = endRaw;
				return hasValue ? origMethod.call(target, synthetic, key, value) : origMethod.call(target, synthetic, key);
			}
			const fallback = buildFallbackRange(range, startRaw);
			return hasValue ? origMethod.call(target, fallback, key, value) : origMethod.call(target, fallback, key);
		}
		return hasValue ? origMethod.call(target, range, key, value) : origMethod.call(target, range, key);
	}
	const origTextMark = LoroText.prototype.mark;
	LoroText.prototype.mark = function(range, key, value) {
		return callWithFastRange(this, range, key, value, true, origTextMark);
	};
	const origTextUnmark = LoroText.prototype.unmark;
	LoroText.prototype.unmark = function(range, key) {
		return callWithFastRange(this, range, key, void 0, false, origTextUnmark);
	};
}
function decorateMethods(prototype, methods) {
	for (const method of methods) decorateMethod(prototype, method);
}
decorateMethods(LoroDoc.prototype, [
	"setDetachedEditing",
	"attach",
	"detach",
	"fork",
	"forkAt",
	"checkoutToLatest",
	"checkout",
	"commit",
	"tryCommit",
	"getCursorPos",
	"revertTo",
	"export",
	"exportJsonUpdates",
	"exportJsonInIdSpan",
	"importJsonUpdates",
	"import",
	"importUpdateBatch",
	"importBatch",
	"importBatchDetailed",
	"travelChangeAncestors",
	"getChangedContainersIn",
	"diff",
	"applyDiff",
	"setPeerId",
	"compactChangeStore"
]);
decorateMethods(EphemeralStoreWasm.prototype, [
	"set",
	"delete",
	"apply",
	"removeOutdated"
]);
decorateMethods(UndoManager.prototype, ["undo", "redo"]);
// ../sync/src/session.ts
/**
* RoomSession: one joined room. Loro doc sync over Trystero, host authority and
* persistence, read-only when the host is gone, presence, blobs, agent path.
*
* Wire protocol (all actions on the one Trystero room, CONTRACT §4):
*  hello    JSON  {v, tid, pub, host, agents: AgentCert[], sig}   identity handshake, per connection
*  doc      bytes + metadata {k: "u"|"snap", pub, sig}            Loro update / host snapshot, signed by a human key
*  sync     JSON  {vv, reply}                                      version-vector anti-entropy (reconnect/resync)
*  agentup  request: bytes + {cert, sig} -> {ok, reason?}          agent update, sent only to the host
*  appup    request: bytes + {pub, sig} -> {ok, reason?}           a human's app card / call write, only to the host
*                                                                 (v2 rules, docs/APPS.md §3; peers drop any other
*                                                                 update that changes appCards/appCalls)
*  presence JSON  Presence                                         not in the doc
*  blobq    request {sha} -> {has}                                 blob holder discovery
*  blobc    request {sha, i} -> bytes                              one 64 KiB chunk
*/
var DOC_DOMAIN = "hermes-room/doc/v0";
var AGENT_DOMAIN = "hermes-room/agent-update/v0";
var HELLO_DOMAIN = "hermes-room/hello/v0";
var APP_DOMAIN = "hermes-room/app-update/v0";
var MAX_INTENT_BYTES = 8192;
var hostKey = (roomId) => `room/${roomId}/host`;
var pinKey = (roomId) => `room/${roomId}/pin`;
var PALETTE = [
	"#e8590c",
	"#1c7ed6",
	"#2f9e44",
	"#ae3ec9",
	"#f08c00",
	"#0c8599",
	"#e03131"
];
async function createRoom(secret, opts = {}) {
	return RoomSession.open(secret ?? newSecret(), true, opts);
}
async function joinRoom(link, opts = {}) {
	return RoomSession.open(parseInvite(link), false, opts);
}
var RoomSession = class RoomSession {
	keys;
	identity;
	isHost;
	hostPeerId;
	store;
	net;
	opts;
	doc = new LoroDoc();
	blobs;
	/** The tab's own owner's Hermes, when paired (CONTRACT §5); set by the page. */
	bridge;
	peers = /* @__PURE__ */ new Map();
	hostTid = null;
	synced;
	presences = /* @__PURE__ */ new Map();
	/** agent presence that arrived before the hello carrying its certificate was verified (key: tid|agentPeerId) */
	pendingAgentPresence = /* @__PURE__ */ new Map();
	me;
	/** presence records of this tab's own agents (published through this tab) */
	ownAgents = /* @__PURE__ */ new Map();
	agents = /* @__PURE__ */ new Map();
	statusCbs = /* @__PURE__ */ new Set();
	presenceCbs = /* @__PURE__ */ new Set();
	rejectCbs = /* @__PURE__ */ new Set();
	inflight = /* @__PURE__ */ new Map();
	persistTimer = null;
	presenceTimer = null;
	syncTimer = null;
	cleanups = [];
	closed = false;
	lastStatus = "";
	ch;
	constructor(keys, identity, isHost, hostPeerId, store, net, opts) {
		this.keys = keys;
		this.identity = identity;
		this.isHost = isHost;
		this.hostPeerId = hostPeerId;
		this.store = store;
		this.net = net;
		this.opts = opts;
		this.blobs = new BlobStore(store);
		this.synced = isHost;
		this.me = {
			peerId: identity.peerId,
			kind: "human",
			name: opts.name ?? identity.peerId.slice(0, 6),
			color: opts.color ?? PALETTE[identity.peerId.charCodeAt(0) % PALETTE.length],
			cursor: null,
			selection: [],
			viewport: null,
			status: { text: "" },
			headsDown: false
		};
	}
	static async open(secret, create, opts) {
		const keys = await deriveRoomKeys(secret);
		const store = opts.store ?? defaultStore();
		const identity = opts.identity ?? await loadOrCreateIdentity(store);
		const saved = await store.get(hostKey(keys.roomId));
		const isHost = create || saved?.hostPeerId === identity.peerId;
		const pin = isHost ? identity.peerId : await store.get(pinKey(keys.roomId)) ?? null;
		let net;
		if (opts.net) net = await opts.net(keys);
		else {
			const turnServers = opts.turnUrl ? await fetchIceServers(opts.turnUrl, keys.roomId) : [];
			net = await trysteroNet({
				appId: APP_ID,
				roomId: keys.roomId,
				password: keys.password,
				relayUrls: opts.relayUrls,
				iceServers: opts.iceServers,
				turnServers,
				iceTransportPolicy: opts.iceTransportPolicy
			});
		}
		const s = new RoomSession(keys, identity, isHost, pin, store, net, opts);
		if (isHost) {
			if (saved?.hostPeerId === identity.peerId) s.doc.import(saved.snapshot);
			const meta = s.doc.getMap("meta");
			if (meta.get("hostPeerId") !== identity.peerId) {
				meta.set("hostPeerId", identity.peerId);
				s.doc.commit();
			}
			await s.persistNow();
		} else s.doc.detach();
		s.start();
		return s;
	}
	get roomId() {
		return this.keys.roomId;
	}
	get peerId() {
		return this.identity.peerId;
	}
	get secret() {
		return this.keys.secret;
	}
	get readOnly() {
		return !this.isHost && !(this.hostTid && this.synced);
	}
	get self() {
		return {
			peerId: this.peerId,
			name: this.me.name,
			color: this.me.color
		};
	}
	getDoc() {
		return this.doc;
	}
	close() {
		this.leave();
	}
	link(origin) {
		return inviteLink(origin, this.keys.secret);
	}
	getNet() {
		return this.net;
	}
	status() {
		return {
			roomId: this.roomId,
			peerId: this.peerId,
			isHost: this.isHost,
			readOnly: this.readOnly,
			hostPresent: this.isHost || !!this.hostTid,
			hostPeerId: this.hostPeerId,
			peers: this.peers.size,
			synced: this.synced
		};
	}
	onStatus(cb) {
		this.statusCbs.add(cb);
		cb(this.status());
		return () => {
			this.statusCbs.delete(cb);
		};
	}
	onPresence(cb) {
		this.presenceCbs.add(cb);
		cb(this.presenceList());
		return () => {
			this.presenceCbs.delete(cb);
		};
	}
	/** Host only: agent updates the host refused, with the rule that failed. */
	onAgentReject(cb) {
		this.rejectCbs.add(cb);
		return () => {
			this.rejectCbs.delete(cb);
		};
	}
	/** Merge into and broadcast our presence; a record for one of our own agents (`p.peerId`) goes out as that agent's. */
	setPresence(p) {
		if (p.peerId !== void 0 && p.peerId !== this.peerId) {
			if (this.agents.has(p.peerId)) this.setAgentPresence(p.peerId, p);
			return;
		}
		Object.assign(this.me, p, {
			peerId: this.peerId,
			kind: "human"
		});
		this.emitPresence();
		if (this.presenceTimer) return;
		this.presenceTimer = setTimeout(() => {
			this.presenceTimer = null;
			this.sendPresence(this.me);
		}, 16);
	}
	putBlob(bytes, mime) {
		return this.blobs.put(bytes, mime);
	}
	getBlob(ref, onProgress) {
		let p = this.inflight.get(ref.sha256);
		if (!p) {
			p = fetchBlob(this.blobs, this.blobNet(), ref, { onProgress }).finally(() => this.inflight.delete(ref.sha256));
			this.inflight.set(ref.sha256, p);
		}
		return p;
	}
	/** RoomTransport write path for this tab's own agent (registered with `agent()`): host-checked. */
	agentCommit(agent, fn) {
		const identity = this.agents.get(agent.peerId);
		if (!identity) return Promise.resolve({
			ok: false,
			reason: `agent ${agent.peerId} is not registered on this tab`
		});
		return this.commitAsAgent(identity, fn);
	}
	async commitAsAgent(identity, fn) {
		if (this.readOnly) return {
			ok: false,
			reason: "host offline: room is read-only"
		};
		const fork = this.doc.fork();
		fn(fork);
		fork.commit();
		return this.submitAgentUpdate(identity, fork.export({
			mode: "update",
			from: this.doc.oplogVersion()
		}));
	}
	/**
	* App cards and calls (docs/APPS.md §3): apply `fn` to a fork and send the delta to the host, which checks
	* the v2 rules with this tab's peer as the writer. The local doc changes only when the host accepts.
	*/
	appCommit(fn) {
		const run = this.appChain.then(() => this.appCommitNow(fn));
		this.appChain = run.catch(() => {});
		return run;
	}
	appChain = Promise.resolve();
	async appCommitNow(fn) {
		if (this.readOnly) return {
			ok: false,
			reason: "host offline: room is read-only"
		};
		const fork = this.doc.fork();
		fn(fork);
		fork.commit();
		const update = fork.export({
			mode: "update",
			from: this.doc.oplogVersion()
		});
		const sig = toB64u(await this.identity.sign(this.appBytes(update)));
		const meta = {
			pub: this.identity.pub,
			sig
		};
		if (this.isHost) return await this.onAppUpdate(update, meta);
		if (!this.hostTid) return {
			ok: false,
			reason: "host offline: room is read-only"
		};
		await this.sendChain;
		let r;
		try {
			r = await this.ch.appup.request(update, {
				target: this.hostTid,
				metadata: meta,
				timeoutMs: 1e4
			});
		} catch (e) {
			return {
				ok: false,
				reason: `host unreachable: ${String(e?.message ?? e)}`
			};
		}
		if (r?.ok) this.safeImport(update);
		return r?.ok ? { ok: true } : {
			ok: false,
			reason: String(r?.reason ?? "rejected")
		};
	}
	appBytes(update) {
		return concatBytes(utf8(`${APP_DOMAIN}\n${this.roomId}\n`), update);
	}
	/** Host: verify the human signature, then the v2 rules with the signer as the writer, then apply + relay. */
	async onAppUpdate(bytes, m) {
		if (!this.isHost) return {
			ok: false,
			reason: "not the host"
		};
		const { pub, sig } = m ?? {};
		if (!(bytes instanceof Uint8Array) || typeof pub !== "string" || typeof sig !== "string") return {
			ok: false,
			reason: "malformed app update"
		};
		if (!await verify(pub, sig, this.appBytes(bytes))) return {
			ok: false,
			reason: "bad signature"
		};
		const writer = peerIdFromPub(pub);
		const res = checkAppUpdate(this.doc, bytes, writer);
		if (!res.ok) {
			this.appRejects.push({
				writer,
				reason: res.reason,
				at: Date.now()
			});
			this.appRejectCbs.forEach((cb) => cb({
				writer,
				reason: res.reason,
				at: Date.now()
			}));
			return {
				ok: false,
				reason: res.reason
			};
		}
		this.doc.import(bytes);
		this.broadcastUpdate(bytes);
		return { ok: true };
	}
	/** Host only: app writes the host refused (who signed, which v2 rule). */
	appRejects = [];
	appRejectCbs = /* @__PURE__ */ new Set();
	onAppReject(cb) {
		this.appRejectCbs.add(cb);
		return () => {
			this.appRejectCbs.delete(cb);
		};
	}
	setAgentPresence(agentPeerId, p) {
		const prev = this.ownAgents.get(agentPeerId);
		const rec = {
			name: "agent",
			color: this.me.color,
			cursor: null,
			selection: [],
			viewport: null,
			status: { text: "" },
			headsDown: false,
			...prev,
			...p,
			peerId: agentPeerId,
			kind: "agent",
			ownerPeerId: this.peerId
		};
		this.ownAgents.set(agentPeerId, rec);
		this.emitPresence();
		this.sendPresence(rec);
	}
	/** Register an agent sub-identity this tab speaks for, and get its (rule-checked) write path. */
	agent(identity) {
		if (identity.ownerPeerId !== this.peerId) throw new Error("agent is not owned by this identity");
		this.agents.set(identity.peerId, identity);
		for (const tid of this.peers.keys()) this.sendHello(tid);
		return {
			identity,
			/** Apply `fn` to a fork, then submit the delta to the host. Local doc changes only if accepted. */
			commit: (fn) => this.commitAsAgent(identity, fn),
			/** Submit a raw Loro update as this agent (e.g. produced by a headless Hermes). */
			submit: (update) => this.submitAgentUpdate(identity, update),
			setPresence: (p) => this.setAgentPresence(identity.peerId, p)
		};
	}
	/** Ask every peer for anything we are missing. */
	resync() {
		for (const tid of this.peers.keys()) this.sendSync(tid, true);
	}
	/** Host: write the snapshot now (also runs on a debounce after every change). */
	async flush() {
		if (this.isHost) await this.persistNow();
	}
	async leave() {
		if (this.closed) return;
		await this.flush();
		this.closed = true;
		this.cleanups.forEach((f) => f());
		if (this.syncTimer) clearInterval(this.syncTimer);
		if (this.persistTimer) clearTimeout(this.persistTimer);
		if (this.presenceTimer) clearTimeout(this.presenceTimer);
		await this.net.leave();
	}
	channels() {
		const n = this.net;
		return {
			hello: n.message("hello"),
			doc: n.message("doc"),
			sync: n.message("sync"),
			presence: n.message("presence"),
			agentup: n.request("agentup"),
			appup: n.request("appup"),
			blobq: n.request("blobq"),
			blobc: n.request("blobc"),
			intent: n.message("intent")
		};
	}
	/**
	* Send a small JSON note to one peer (by peerId), off the doc: e.g. a click inside an app card, for the card
	* owner's agent. False when that peer is not connected. Never an approval: receivers treat it as untrusted.
	*/
	sendIntent(peerId, data) {
		const p = [...this.peers.values()].find((x) => x.peerId === peerId);
		if (!p || JSON.stringify(data).length > MAX_INTENT_BYTES) return false;
		this.ch.intent.send(data, { target: p.tid }).catch(() => {});
		return true;
	}
	/** Notes peers sent with `sendIntent`; `from` is the sender's peerId as proven by its signed hello. */
	onIntent(cb) {
		this.intentListeners.add(cb);
		return () => this.intentListeners.delete(cb);
	}
	intentListeners = /* @__PURE__ */ new Set();
	onIntentMsg(d, tid) {
		const p = this.peers.get(tid);
		if (!p || this.closed || JSON.stringify(d ?? null).length > MAX_INTENT_BYTES) return;
		for (const cb of this.intentListeners) cb(d, p.peerId);
	}
	start() {
		const ch = this.ch = this.channels();
		const c = this.cleanups;
		c.push(this.doc.subscribeLocalUpdates((u) => {
			if (!this.closed) this.broadcastUpdate(u);
		}));
		if (this.isHost) c.push(this.doc.subscribe(() => this.schedulePersist()));
		c.push(this.net.onPeerJoin((tid) => void this.sendHello(tid)));
		c.push(this.net.onPeerLeave((tid) => this.onLeave(tid)));
		c.push(ch.hello.onMessage((d, from) => void this.onHello(d, from)));
		c.push(ch.doc.onMessage((d, from, m) => void this.inOrder(from, () => this.onDoc(d, from, m))));
		c.push(ch.sync.onMessage((d, from) => this.onSync(d, from)));
		c.push(ch.presence.onMessage((d, from) => this.onPresenceMsg(d, from)));
		c.push(ch.agentup.onRequest((d, from, m) => this.inOrder(from, () => this.onAgentUpdate(d, m))));
		c.push(ch.appup.onRequest((d, from, m) => this.inOrder(from, () => this.onAppUpdate(d, m))));
		c.push(ch.intent.onMessage((d, from) => this.onIntentMsg(d, from)));
		c.push(ch.blobq.onRequest(async (d) => ({ has: await this.blobs.has(String(d?.sha)) })));
		c.push(ch.blobc.onRequest(async (d) => {
			const { sha, i } = d ?? {};
			const chunk = typeof sha === "string" && typeof i === "number" ? await this.blobs.getChunk(sha, i) : void 0;
			if (!chunk) throw new Error("not found");
			return chunk;
		}));
		const iv = this.opts.syncIntervalMs ?? 1e4;
		if (iv > 0) this.syncTimer = setInterval(() => {
			if (this.hostTid) this.sendSync(this.hostTid, true);
		}, iv);
		if (typeof addEventListener === "function" && this.isHost) {
			const onHide = () => void this.persistNow();
			addEventListener("pagehide", onHide);
			c.push(() => removeEventListener("pagehide", onHide));
		}
		this.emitStatus();
	}
	helloBytes(tid, host, agentPubs) {
		return utf8(`${HELLO_DOMAIN}\n${this.roomId}\n${tid}\n${host ? 1 : 0}\n${agentPubs.join(",")}`);
	}
	async sendHello(tid) {
		const agents = [...this.agents.values()].map((a) => a.cert);
		const sig = await this.identity.sign(this.helloBytes(this.net.selfId, this.isHost, agents.map((a) => a.agentPub)));
		const msg = {
			v: 0,
			tid: this.net.selfId,
			pub: this.identity.pub,
			host: this.isHost,
			agents,
			sig: toB64u(sig)
		};
		await this.ch.hello.send(msg, { target: tid }).catch(() => {});
	}
	async onHello(d, from) {
		const h = d;
		if (!h || typeof h !== "object" || h.tid !== from || typeof h.pub !== "string" || typeof h.sig !== "string" || !Array.isArray(h.agents)) return;
		if (!await verify(h.pub, h.sig, this.helloBytes(from, !!h.host, h.agents.map((a) => a?.agentPub)))) return;
		const agents = /* @__PURE__ */ new Set();
		for (const cert of h.agents) {
			const v = await verifyAgentCert(cert);
			if (v && v.ownerPeerId === peerIdFromPub(h.pub)) agents.add(v.agentPeerId);
		}
		if (this.closed) return;
		const first = !this.peers.has(from);
		this.peers.set(from, {
			tid: from,
			peerId: peerIdFromPub(h.pub),
			pub: h.pub,
			host: !!h.host,
			agents
		});
		let late = false;
		for (const a of agents) {
			const p = this.pendingAgentPresence.get(`${from}|${a}`);
			if (p) {
				this.pendingAgentPresence.delete(`${from}|${a}`);
				this.presences.set(a, {
					p,
					tid: from
				});
				late = true;
			}
		}
		if (late) this.emitPresence();
		if (first) {
			if (this.isHost) await this.sendSnapshot(from);
			this.sendPresenceTo(from);
			this.sendSync(from, true);
		}
		this.emitStatus();
	}
	onLeave(tid) {
		this.peers.delete(tid);
		for (const k of this.pendingAgentPresence.keys()) if (k.startsWith(`${tid}|`)) this.pendingAgentPresence.delete(k);
		let changed = false;
		for (const [k, v] of this.presences) if (v.tid === tid) {
			this.presences.delete(k);
			changed = true;
		}
		if (changed) this.emitPresence();
		if (tid === this.hostTid) this.hostTid = null;
		this.emitStatus();
	}
	docBytes(kind, payload) {
		return concatBytes(utf8(`${DOC_DOMAIN}\n${this.roomId}\n${kind}\n`), payload);
	}
	async signedDocSend(kind, bytes, target) {
		const sig = toB64u(await this.identity.sign(this.docBytes(kind, bytes)));
		await this.ch.doc.send(bytes, {
			target: target ?? null,
			metadata: {
				k: kind,
				pub: this.identity.pub,
				sig
			}
		}).catch(() => {});
	}
	/** Doc sends are serialized so peers (and the host's rule check) see our updates in causal order. */
	sendChain = Promise.resolve();
	broadcastUpdate(u) {
		const p = this.sendChain.then(() => this.signedDocSend("u", u));
		this.sendChain = p;
		return p;
	}
	sendSnapshot(tid) {
		return this.signedDocSend("snap", this.doc.export({ mode: "snapshot" }), tid);
	}
	async onDoc(bytes, from, m) {
		const meta = m;
		if (!(bytes instanceof Uint8Array) || !meta || meta.k !== "u" && meta.k !== "snap" || typeof meta.pub !== "string" || typeof meta.sig !== "string") return;
		if (!await verify(meta.pub, meta.sig, this.docBytes(meta.k, bytes))) return;
		const signer = peerIdFromPub(meta.pub);
		if (this.closed) return;
		if (meta.k === "snap") {
			if (this.isHost) return;
			if (this.hostPeerId && signer !== this.hostPeerId) return;
			let claimed;
			try {
				const t = new LoroDoc();
				t.import(bytes);
				claimed = t.getMap("meta").get("hostPeerId");
			} catch {
				return;
			}
			if (claimed !== signer) return;
			this.safeImport(bytes);
			if (!this.hostPeerId) {
				this.hostPeerId = signer;
				await this.store.set(pinKey(this.roomId), signer);
			}
			this.synced = true;
			this.hostTid = from;
			this.emitStatus();
			return;
		}
		if (signer !== this.hostPeerId || this.isHost) {
			if (touchesApps(this.doc, bytes)) {
				console.warn("[hermes-room] app write not via the host dropped", signer);
				return;
			}
		}
		this.safeImport(bytes);
	}
	/**
	* One sender's doc, agent and app writes are handled in the order they arrived. Signature checks are async
	* (WebCrypto runs off-thread), so without this an agent write sent right after a human edit can finish its
	* check first and be refused for history the host has not imported yet.
	*/
	inOrder(from, fn) {
		const run = (this.inbound.get(from) ?? Promise.resolve()).then(fn);
		const tail = run.catch(() => {});
		this.inbound.set(from, tail);
		tail.then(() => {
			if (this.inbound.get(from) === tail) this.inbound.delete(from);
		});
		return run;
	}
	inbound = /* @__PURE__ */ new Map();
	safeImport(bytes) {
		try {
			this.doc.import(bytes);
		} catch (e) {
			console.warn("[hermes-room] bad update dropped", e);
		}
	}
	sendSync(tid, reply) {
		this.ch.sync.send({
			vv: toB64u(this.doc.oplogVersion().encode()),
			reply
		}, { target: tid }).catch(() => {});
	}
	onSync(d, from) {
		const { vv, reply } = d ?? {};
		if (typeof vv !== "string" || !this.peers.has(from)) return;
		let theirs;
		try {
			theirs = VersionVector.decode(fromB64u(vv));
		} catch {
			return;
		}
		const cmp = this.doc.oplogVersion().compare(theirs);
		if (cmp === 1 || cmp === void 0) this.signedDocSend("u", this.doc.export({
			mode: "update",
			from: theirs
		}), from);
		if ((cmp === -1 || cmp === void 0) && reply === true) this.sendSync(from, false);
	}
	agentBytes(update) {
		return concatBytes(utf8(`${AGENT_DOMAIN}\n${this.roomId}\n`), update);
	}
	async submitAgentUpdate(identity, update) {
		const sig = toB64u(await identity.sign(this.agentBytes(update)));
		const meta = {
			cert: identity.cert,
			sig
		};
		if (this.isHost) return await this.onAgentUpdate(update, meta);
		if (!this.hostTid) return {
			ok: false,
			reason: "host offline: room is read-only"
		};
		await this.sendChain;
		let r;
		try {
			r = await this.ch.agentup.request(update, {
				target: this.hostTid,
				metadata: meta,
				timeoutMs: 1e4
			});
		} catch (e) {
			return {
				ok: false,
				reason: `host unreachable: ${String(e?.message ?? e)}`
			};
		}
		if (r?.ok) this.safeImport(update);
		return r?.ok ? { ok: true } : {
			ok: false,
			reason: String(r?.reason ?? "rejected")
		};
	}
	/** Host: verify the agent's signature and certificate, then the §2 rules, then apply + relay. */
	async onAgentUpdate(bytes, m) {
		const reject = (reason, a) => {
			const r = {
				agentPeerId: a?.agentPeerId ?? "?",
				ownerPeerId: a?.ownerPeerId ?? "?",
				reason,
				at: Date.now()
			};
			this.rejectCbs.forEach((cb) => cb(r));
			return {
				ok: false,
				reason
			};
		};
		if (!this.isHost) return {
			ok: false,
			reason: "not the host"
		};
		if (!(bytes instanceof Uint8Array)) return reject("update must be bytes");
		const { cert, sig } = m ?? {};
		const who = await verifyAgentCert(cert);
		if (!who) return reject("invalid agent certificate");
		if (typeof sig !== "string" || !await verify(cert.agentPub, sig, this.agentBytes(bytes))) return reject("bad agent signature", who);
		const res = checkAgentUpdate(this.doc, bytes, {
			peerId: who.agentPeerId,
			ownerPeerId: who.ownerPeerId
		});
		if (!res.ok) return reject(res.reason, who);
		this.doc.import(bytes);
		this.broadcastUpdate(bytes);
		return { ok: true };
	}
	/** Everyone, own records first (RoomTransport: the list includes this tab's own human and agents). */
	presenceList() {
		return [
			{ ...this.me },
			...this.ownAgents.values(),
			...[...this.presences.values()].map((v) => v.p)
		];
	}
	emitPresence() {
		const l = this.presenceList();
		this.presenceCbs.forEach((cb) => cb(l));
	}
	sendPresence(p, target) {
		this.ch.presence.send(p, { target: target ?? null }).catch(() => {});
	}
	sendPresenceTo(tid) {
		this.sendPresence(this.me, tid);
		for (const a of this.ownAgents.values()) this.sendPresence(a, tid);
	}
	onPresenceMsg(d, from) {
		const sender = this.peers.get(from);
		const p = d;
		if (!sender || !p || typeof p !== "object" || typeof p.peerId !== "string" || typeof p.name !== "string") return;
		if (!(p.kind === "human" && p.peerId === sender.peerId || p.kind === "agent" && sender.agents.has(p.peerId))) {
			if (p.kind === "agent" && this.pendingAgentPresence.size < 64) this.pendingAgentPresence.set(`${from}|${p.peerId}`, p);
			return;
		}
		this.presences.set(p.peerId, {
			p,
			tid: from
		});
		this.emitPresence();
	}
	blobNet() {
		return {
			peers: () => [...this.peers.keys()],
			has: async (tid, sha) => !!(await this.ch.blobq.request({ sha }, {
				target: tid,
				timeoutMs: 5e3
			}))?.has,
			chunk: (tid, sha, i) => this.ch.blobc.request({
				sha,
				i
			}, {
				target: tid,
				timeoutMs: 2e4
			})
		};
	}
	schedulePersist() {
		if (this.persistTimer) return;
		this.persistTimer = setTimeout(() => {
			this.persistTimer = null;
			this.persistNow();
		}, this.opts.persistDebounceMs ?? 150);
	}
	async persistNow() {
		if (!this.isHost) return;
		const snapshot = this.doc.export({ mode: "snapshot" });
		await this.store.set(hostKey(this.roomId), {
			hostPeerId: this.peerId,
			snapshot,
			at: Date.now()
		});
		this.opts.onPersist?.(snapshot);
	}
	emitStatus() {
		const ro = this.readOnly;
		if (ro && !this.doc.isDetached()) this.doc.detach();
		if (!ro && this.doc.isDetached()) this.doc.attach();
		const s = this.status();
		const key = JSON.stringify(s);
		if (key === this.lastStatus) return;
		this.lastStatus = key;
		this.statusCbs.forEach((cb) => cb(s));
	}
};
// src/model/broadcastTransport.ts
/**
* Two-tab RoomTransport over BroadcastChannel (same origin, same browser).
* For local multiplayer tests only; lane L2 ships the real P2P transport.
*
* Wire messages on channel `hermes-room:<roomId>`:
*   {t:"hello", from}                 joiner asks for state
*   {t:"snap", from, to, bytes}       full snapshot reply
*   {t:"doc", from, bytes}            incremental Loro update
*   {t:"presence", from, p}           presence (heartbeat 1 s, expiry 4 s)
*   {t:"bye", from, ids}              tab closing
*   {t:"blob?", from, sha}            blob request
*   {t:"blob", from, sha, mime, bytes} blob reply (hash verified on receipt)
*/
var PRESENCE_TTL_MS = 4e3;
function createBroadcastTransport(opts) {
	const tabId = `${opts.self.peerId}:${Math.random().toString(36).slice(2, 8)}`;
	const ch = (opts.channelFactory ?? ((n) => new BroadcastChannel(n)))(`hermes-room:${opts.roomId}`);
	const doc = new LoroDoc();
	const presence = /* @__PURE__ */ new Map();
	const listeners = /* @__PURE__ */ new Set();
	const blobs = /* @__PURE__ */ new Map();
	const waiting = /* @__PURE__ */ new Map();
	const post = (m) => ch.postMessage(m);
	const emitPresence = () => {
		const all = [...presence.values()].map((v) => v.p);
		for (const l of listeners) l(all);
	};
	const unsubLocal = doc.subscribeLocalUpdates((bytes) => post({
		t: "doc",
		from: tabId,
		bytes
	}));
	ch.onmessage = async (ev) => {
		const m = ev.data;
		if (!m || m.from === tabId) return;
		switch (m.t) {
			case "hello":
				post({
					t: "snap",
					from: tabId,
					to: m.from,
					bytes: doc.export({ mode: "snapshot" })
				});
				for (const v of presence.values()) if (v.local) post({
					t: "presence",
					from: tabId,
					p: v.p
				});
				break;
			case "snap":
				if (m.to === tabId) doc.import(m.bytes);
				break;
			case "doc":
				doc.import(m.bytes);
				break;
			case "presence":
				presence.set(m.p.peerId, {
					p: m.p,
					seen: Date.now(),
					local: false
				});
				emitPresence();
				break;
			case "bye":
				for (const id of m.ids) presence.delete(id);
				emitPresence();
				break;
			case "blob?": {
				const b = blobs.get(m.sha);
				if (b) post({
					t: "blob",
					from: tabId,
					sha: m.sha,
					bytes: b
				});
				break;
			}
			case "blob":
				if (blobs.has(m.sha)) break;
				if (await sha256Hex(m.bytes) !== m.sha) break;
				blobs.set(m.sha, m.bytes);
				for (const r of waiting.get(m.sha) ?? []) r(m.bytes);
				waiting.delete(m.sha);
		}
	};
	post({
		t: "hello",
		from: tabId
	});
	const hb = setInterval(() => {
		const now = Date.now();
		let changed = false;
		for (const [id, v] of presence) if (v.local) post({
			t: "presence",
			from: tabId,
			p: v.p
		});
		else if (now - v.seen > PRESENCE_TTL_MS) {
			presence.delete(id);
			changed = true;
		}
		if (changed) emitPresence();
	}, 1e3);
	const close = () => {
		clearInterval(hb);
		unsubLocal();
		post({
			t: "bye",
			from: tabId,
			ids: [...presence.values()].filter((v) => v.local).map((v) => v.p.peerId)
		});
		ch.close();
	};
	if (typeof window !== "undefined") window.addEventListener("pagehide", close, { once: true });
	return {
		roomId: opts.roomId,
		self: opts.self,
		bridge: opts.bridge,
		getDoc: () => doc,
		onPresence(h) {
			listeners.add(h);
			h([...presence.values()].map((v) => v.p));
			return () => listeners.delete(h);
		},
		setPresence(p) {
			presence.set(p.peerId, {
				p,
				seen: Date.now(),
				local: true
			});
			post({
				t: "presence",
				from: tabId,
				p
			});
			emitPresence();
		},
		async putBlob(bytes, mime) {
			if (bytes.byteLength > 26214400) throw new Error("blob exceeds 25 MiB; use a link card");
			const sha256 = await sha256Hex(bytes);
			blobs.set(sha256, bytes);
			return {
				sha256,
				size: bytes.byteLength,
				mime
			};
		},
		getBlob(ref) {
			const b = blobs.get(ref.sha256);
			if (b) return Promise.resolve(b);
			return new Promise((resolve, reject) => {
				const list = waiting.get(ref.sha256) ?? [];
				list.push(resolve);
				waiting.set(ref.sha256, list);
				post({
					t: "blob?",
					from: tabId,
					sha: ref.sha256
				});
				setTimeout(() => reject(/* @__PURE__ */ new Error(`blob ${ref.sha256} not found`)), 1e4);
			});
		},
		clockOffsetMs: () => 0,
		close
	};
}
// src/model/memoryTransport.ts
/**
* In-memory RoomTransport. A `MemoryHub` links any number of transports in one
* JS realm (unit tests, single-tab dev). Updates are delivered synchronously.
*/
var MemoryHub = class {
	docs = /* @__PURE__ */ new Set();
	presence = /* @__PURE__ */ new Map();
	blobs = /* @__PURE__ */ new Map();
	presenceListeners = /* @__PURE__ */ new Set();
	connect(self, opts = {}) {
		const doc = new LoroDoc();
		for (const other of this.docs) {
			doc.import(other.export({ mode: "snapshot" }));
			break;
		}
		this.docs.add(doc);
		const unsub = doc.subscribeLocalUpdates((u) => {
			for (const other of this.docs) if (other !== doc) other.import(u);
		});
		const hub = this;
		const myIds = /* @__PURE__ */ new Set();
		return {
			roomId: opts.roomId ?? "memory",
			self: {
				peerId: self.peerId,
				name: self.name,
				color: self.color ?? "#888"
			},
			bridge: opts.bridge,
			getDoc: () => doc,
			onPresence(h) {
				hub.presenceListeners.add(h);
				h([...hub.presence.values()]);
				return () => hub.presenceListeners.delete(h);
			},
			setPresence(p) {
				myIds.add(p.peerId);
				hub.presence.set(p.peerId, p);
				const all = [...hub.presence.values()];
				for (const l of hub.presenceListeners) l(all);
			},
			async putBlob(bytes, mime) {
				if (bytes.byteLength > 26214400) throw new Error("blob exceeds 25 MiB; use a link card");
				const sha256 = await sha256Hex(bytes);
				hub.blobs.set(sha256, bytes);
				return {
					sha256,
					size: bytes.byteLength,
					mime
				};
			},
			async getBlob(ref) {
				const b = hub.blobs.get(ref.sha256);
				if (!b) throw new Error(`blob ${ref.sha256} not found`);
				return b;
			},
			clockOffsetMs: () => 0,
			close() {
				unsub();
				hub.docs.delete(doc);
				for (const id of myIds) hub.presence.delete(id);
				const all = [...hub.presence.values()];
				for (const l of hub.presenceListeners) l(all);
			}
		};
	}
};
// src/model/mockBridge.ts
var MockBridge = class {
	agent;
	sent = [];
	handlers = /* @__PURE__ */ new Set();
	constructor(agent) {
		this.agent = agent;
	}
	send(msg) {
		this.sent.push(msg);
	}
	onMessage(h) {
		this.handlers.add(h);
		return () => this.handlers.delete(h);
	}
	/** Simulate a message from the owner's agent. */
	emit(msg) {
		for (const h of this.handlers) h(msg);
	}
};
// src/model/room.ts
/**
* Room: typed read/write access to the room LoroDoc with CONTRACT §2 rules.
*
* Doc layout (L1 choice, see questions file; `toJSON()` of each card yields a `Card`):
*   cards: LoroMap<id, LoroMap>   card fields are plain values, except
*     card.data: LoroMap           data keys are plain values, except
*       variant_set data.marks: LoroMap<peerId, LoroMap<variantId, mark>>
*       poll data.votes:        LoroMap<peerId, optionIndex>
*   edges: LoroMap<id, Edge(json)>, meta: LoroMap, decisions: LoroList<json>, events: LoroList<json>
*
* Every mutating method takes the acting `Author` and runs the rules first, so the
* same calls serve humans and agents (agent calls throw `RuleViolation`).
*/
var NESTED_DATA = {
	variant_set: ["marks"],
	poll: ["votes"]
};
var idCounter = 0;
function newId$1(prefix = "c") {
	const r = Math.random().toString(36).slice(2, 8);
	return `${prefix}_${Date.now().toString(36)}${(idCounter++).toString(36)}${r}`;
}
function defaultSize(type) {
	switch (type) {
		case "sticky": return {
			w: 180,
			h: 140
		};
		case "text": return {
			w: 240,
			h: 60
		};
		case "frame": return {
			w: 640,
			h: 420
		};
		case "artifact": return {
			w: 420,
			h: 320
		};
		case "variant_set": return {
			w: 900,
			h: 360
		};
		case "video":
		case "link": return {
			w: 400,
			h: 260
		};
		case "code": return {
			w: 360,
			h: 220
		};
		case "receipt": return {
			w: 320,
			h: 40
		};
		case "echo": return {
			w: 260,
			h: 110
		};
		case "poll": return {
			w: 260,
			h: 180
		};
		case "decision": return {
			w: 260,
			h: 90
		};
		case "image": return {
			w: 300,
			h: 220
		};
		default: return {
			w: 200,
			h: 140
		};
	}
}
var Room = class {
	doc;
	cache = /* @__PURE__ */ new Map();
	listeners = /* @__PURE__ */ new Set();
	unsub;
	now;
	constructor(doc, opts = {}) {
		this.doc = doc;
		this.now = opts.now ?? (() => Date.now());
		this.reloadAll();
		const sub = doc.subscribe((batch) => {
			const touched = /* @__PURE__ */ new Set();
			let other = false;
			for (const e of batch.events) {
				const p = e.path;
				if (p[0] === "cards") {
					if (p.length === 1 && e.diff.type === "map") for (const k of Object.keys(e.diff.updated)) touched.add(k);
					else if (typeof p[1] === "string") touched.add(p[1]);
				} else other = true;
			}
			for (const id of touched) this.reloadCard(id);
			if (touched.size) this.emit(touched);
			if (other) this.emit(null);
		});
		this.unsub = typeof sub === "function" ? sub : () => sub.unsubscribe?.();
	}
	dispose() {
		this.unsub();
		this.listeners.clear();
	}
	cardsMap() {
		return this.doc.getMap("cards");
	}
	reloadAll() {
		this.cache.clear();
		const all = this.cardsMap().toJSON();
		for (const [id, c] of Object.entries(all)) if (c && typeof c === "object") this.cache.set(id, c);
	}
	reloadCard(id) {
		const m = this.cardsMap().get(id);
		if (m instanceof LoroMap) this.cache.set(id, m.toJSON());
		else this.cache.delete(id);
	}
	subscribe(fn) {
		this.listeners.add(fn);
		return () => this.listeners.delete(fn);
	}
	emit(changed) {
		for (const l of this.listeners) l(changed);
	}
	cards() {
		return this.cache;
	}
	card(id) {
		return this.cache.get(id);
	}
	meta() {
		return this.doc.getMap("meta").toJSON();
	}
	phase() {
		return this.meta().phase ?? "diverge";
	}
	edges() {
		return Object.values(this.doc.getMap("edges").toJSON());
	}
	decisions() {
		return this.doc.getList("decisions").toJSON();
	}
	events() {
		return this.doc.getList("events").toJSON();
	}
	batching = 0;
	commit(origin) {
		if (this.batching) return;
		this.doc.commit(origin ? { origin } : void 0);
	}
	/** Run several mutations as one Loro transaction (one update, one event batch). */
	transact(fn) {
		this.batching++;
		try {
			return fn();
		} finally {
			this.batching--;
			if (!this.batching) this.doc.commit();
		}
	}
	writeData(dataMap, type, data) {
		const nested = NESTED_DATA[type] ?? [];
		for (const [k, v] of Object.entries(data)) if (nested.includes(k) && v && typeof v === "object") {
			const m = dataMap.getOrCreateContainer(k, new LoroMap());
			for (const [pk, pv] of Object.entries(v)) if (pv && typeof pv === "object") {
				const inner = m.getOrCreateContainer(pk, new LoroMap());
				for (const [ik, iv] of Object.entries(pv)) inner.set(ik, iv);
			} else m.set(pk, pv);
		} else if (v === void 0) dataMap.delete(k);
		else dataMap.set(k, v);
	}
	create(actor, init) {
		const size = defaultSize(init.type);
		const card = {
			id: init.id ?? newId$1(init.type.slice(0, 2)),
			type: init.type,
			x: init.x ?? 0,
			y: init.y ?? 0,
			w: init.w ?? size.w,
			h: init.h ?? size.h,
			...init.parentId ? { parentId: init.parentId } : {},
			author: { ...actor },
			createdAt: this.now(),
			rev: 0,
			state: init.state ?? (isAgent(actor) ? "ghost" : "live"),
			data: init.data ?? {},
			...init.checks ? { checks: init.checks } : {},
			...init.assumption !== void 0 ? { assumption: init.assumption } : {}
		};
		if (this.cache.has(card.id)) throw new RuleViolation("bad_card", `duplicate id ${card.id}`);
		checkCardChange(actor, void 0, card, this.cache.values());
		const m = this.cardsMap().setContainer(card.id, new LoroMap());
		for (const [k, v] of Object.entries(card)) {
			if (k === "data") continue;
			if (v !== void 0) m.set(k, v);
		}
		const dm = m.setContainer("data", new LoroMap());
		this.writeData(dm, card.type, card.data);
		this.commit();
		return this.card(card.id) ?? card;
	}
	/** Edit fields/data. rev++ on every edit (contract literal, moves included). */
	update(actor, id, upd) {
		const before = this.cache.get(id);
		if (!before) throw new RuleViolation("not_found", id);
		const after = {
			...before,
			...upd,
			data: upd.data ? {
				...before.data,
				...upd.data
			} : before.data,
			rev: before.rev + 1
		};
		for (const k of Object.keys(upd)) if (upd[k] === void 0 && k !== "data") delete after[k];
		checkCardChange(actor, before, after, this.cache.values());
		const m = this.cardsMap().get(id);
		for (const [k, v] of Object.entries(upd)) {
			if (k === "data") continue;
			if (v === void 0) m.delete(k);
			else m.set(k, v);
		}
		if (upd.data) this.writeData(m.getOrCreateContainer("data", new LoroMap()), before.type, upd.data);
		m.set("rev", after.rev);
		if (before.type === "artifact" && isDone(before.checks) && upd.checks !== void 0 && !isDone(upd.checks)) this.pushEvent("done_reverted", actor.peerId, {
			cardId: id,
			from: before.checks,
			to: upd.checks
		});
		this.commit();
		return this.card(id);
	}
	/** Move several cards in one transaction. */
	move(actor, moves) {
		const m = this.cardsMap();
		for (const mv of moves) {
			const before = this.cache.get(mv.id);
			if (!before) continue;
			const after = {
				...before,
				x: mv.x,
				y: mv.y,
				rev: before.rev + 1
			};
			if (mv.parentId === null) delete after.parentId;
			else if (mv.parentId !== void 0) after.parentId = mv.parentId;
			checkCardChange(actor, before, after, this.cache.values());
		}
		for (const mv of moves) {
			const before = this.cache.get(mv.id);
			if (!before) continue;
			const cm = m.get(mv.id);
			cm.set("x", mv.x);
			cm.set("y", mv.y);
			cm.set("rev", before.rev + 1);
			if (mv.parentId === null) cm.delete("parentId");
			else if (mv.parentId !== void 0) cm.set("parentId", mv.parentId);
		}
		this.commit();
	}
	remove(actor, ids) {
		for (const id of ids) {
			const before = this.cache.get(id);
			if (before) checkCardChange(actor, before, void 0, this.cache.values());
		}
		const m = this.cardsMap();
		for (const id of ids) {
			m.delete(id);
			for (const c of this.cache.values()) if (c.parentId === id) m.get(c.id)?.delete("parentId");
		}
		const edges = this.doc.getMap("edges");
		for (const e of this.edges()) if (ids.includes(e.from) || ids.includes(e.to)) edges.delete(e.id);
		this.commit();
	}
	setChecks(actor, id, checks) {
		validateChecks(checks);
		return this.update(actor, id, { checks });
	}
	/** Drop: reveal every ghost at once and stamp meta.dropAt. Humans only. */
	drop(actor) {
		checkMetaChange(actor, "dropAt");
		const at = this.now();
		let n = 0;
		const m = this.cardsMap();
		for (const c of this.cache.values()) {
			if (c.state !== "ghost") continue;
			const cm = m.get(c.id);
			cm.set("state", "live");
			cm.set("rev", c.rev + 1);
			n++;
		}
		this.doc.getMap("meta").set("dropAt", at);
		this.commit();
		return n;
	}
	accept(actor, id) {
		return this.update(actor, id, { state: "live" });
	}
	fold(actor, ids, presences = []) {
		const ok = new Set(foldCandidates(this.cache.values(), presences));
		const done = [];
		for (const id of ids) {
			if (!ok.has(id)) continue;
			this.update(actor, id, { state: "folded" });
			done.push(id);
		}
		return done;
	}
	/** Fold all eligible ghost/echo cards (phase moved on / End). */
	foldAll(actor, presences, only) {
		const ids = foldCandidates(this.cache.values(), presences, only);
		for (const id of ids) this.update(actor, id, { state: "folded" });
		return ids;
	}
	unfold(actor, id) {
		return this.update(actor, id, { state: "live" });
	}
	setPhase(actor, phase, presences = []) {
		checkMetaChange(actor, "phase");
		const prev = this.phase();
		this.doc.getMap("meta").set("phase", phase);
		this.commit();
		return prev !== phase ? this.foldAll(actor, presences) : [];
	}
	setFinishLine(actor, fl) {
		checkMetaChange(actor, "finishLine");
		this.doc.getMap("meta").set("finishLine", {
			question: fl.question,
			doneWhen: fl.doneWhen
		});
		this.commit();
	}
	setMeta(actor, key, value) {
		checkMetaChange(actor, key);
		this.doc.getMap("meta").set(key, value);
		this.commit();
	}
	addEdge(actor, e) {
		const edge = {
			id: e.id ?? newId$1("e"),
			from: e.from,
			to: e.to,
			kind: e.kind,
			...e.label ? { label: e.label } : {}
		};
		checkEdgeChange(actor, edge);
		this.doc.getMap("edges").set(edge.id, edge);
		this.commit();
		return edge;
	}
	removeEdge(actor, id) {
		checkEdgeChange(actor, void 0, this.edges().find((e) => e.id === id) ?? { id });
		this.doc.getMap("edges").delete(id);
		this.commit();
	}
	addDecision(actor, text, cardIds = []) {
		checkContainerChange(actor, "decisions");
		const d = {
			id: newId$1("d"),
			text,
			by: actor.peerId,
			at: this.now(),
			cardIds
		};
		this.doc.getList("decisions").push(d);
		this.commit();
		return d;
	}
	pushEvent(kind, peerId, data) {
		const ev = {
			t: this.now(),
			kind,
			peerId,
			data
		};
		this.doc.getList("events").push(ev);
		return ev;
	}
	logEvent(kind, peerId, data) {
		const ev = this.pushEvent(kind, peerId, data);
		this.commit();
		return ev;
	}
	setPlayback(actor, id, pb, at) {
		if (!this.cache.get(id)) throw new RuleViolation("not_found", id);
		return this.update(actor, id, { data: { playback: {
			...pb,
			setAt: at,
			setBy: actor.peerId
		} } });
	}
	/** variant_set marks: each person writes only their own row. */
	setMark(actor, setId, variantId, mark) {
		const before = this.cache.get(setId);
		if (!before || before.type !== "variant_set") throw new RuleViolation("not_found", setId);
		if (isAgent(actor)) throw new RuleViolation("agent_edit_foreign", "agents do not mark variants");
		const cm = this.cardsMap().get(setId);
		cm.getOrCreateContainer("data", new LoroMap()).getOrCreateContainer("marks", new LoroMap()).getOrCreateContainer(actor.peerId, new LoroMap()).set(variantId, mark);
		cm.set("rev", before.rev + 1);
		this.commit();
	}
	vote(actor, pollId, option) {
		const before = this.cache.get(pollId);
		if (!before || before.type !== "poll") throw new RuleViolation("not_found", pollId);
		const cm = this.cardsMap().get(pollId);
		cm.getOrCreateContainer("data", new LoroMap()).getOrCreateContainer("votes", new LoroMap()).set(actor.peerId, option);
		cm.set("rev", before.rev + 1);
		this.commit();
	}
	/**
	* Stage a patch beside its target as a ghost card (`data.patchOf`). Agents may
	* propose patches to human cards this way; it never touches the target.
	*/
	proposePatch(actor, patch, opts = {}) {
		const target = this.cache.get(patch.cardId);
		if (!target) throw new RuleViolation("not_found", patch.cardId);
		const w = Math.max(target.w, 260), h = Math.max(target.h, 150);
		const at = opts.at ?? freeSpot(this.cache.values(), target.x + target.w + 24, target.y, w, h);
		return this.create(actor, {
			type: target.type,
			x: at.x,
			y: at.y,
			w,
			h,
			state: "ghost",
			data: {
				...target.data,
				...patch.data,
				patchOf: {
					cardId: patch.cardId,
					baseRev: patch.baseRev
				}
			}
		});
	}
	/**
	* Apply a staged patch (human only). Rejected if the target moved past baseRev.
	* Returns an undo token; the proposal card is removed.
	*/
	applyPatch(actor, proposalId) {
		if (isAgent(actor)) throw new RuleViolation("agent_edit_foreign", "only humans apply patches");
		const prop = this.cache.get(proposalId);
		const po = prop?.data.patchOf;
		if (!prop || !po) throw new RuleViolation("not_found", proposalId);
		const target = this.cache.get(po.cardId);
		if (!target) throw new RuleViolation("not_found", po.cardId);
		if (target.rev !== po.baseRev) throw new RuleViolation("stale_patch", `target rev ${target.rev} != baseRev ${po.baseRev}`);
		const { patchOf: _p, ...newData } = prop.data;
		const prevData = {};
		for (const k of Object.keys(newData)) prevData[k] = target.data[k];
		const after = this.update(actor, target.id, { data: newData });
		this.remove(actor, [proposalId]);
		this.pushEvent("intent_to_accepted", actor.peerId, {
			cardId: target.id,
			proposalBy: prop.author.peerId,
			ms: this.now() - prop.createdAt
		});
		this.commit();
		return {
			targetId: target.id,
			prevData,
			appliedRev: after.rev
		};
	}
	undoPatch(actor, token) {
		const t = this.cache.get(token.targetId);
		if (!t) throw new RuleViolation("not_found", token.targetId);
		if (t.rev !== token.appliedRev) throw new RuleViolation("stale_patch", "target changed since the patch was applied");
		const c = this.update(actor, t.id, { data: token.prevData });
		this.logEvent("proposal_undone", actor.peerId, { cardId: t.id });
		return c;
	}
};
/** First spot at (x, y + k*(h+gap)) that overlaps no existing card (frames are containers, not obstacles). */
function freeSpot(cards, x, y, w, h, gap = 12) {
	const list = [...cards].filter((c) => c.state !== "folded" && c.type !== "frame");
	for (let k = 0; k < 50; k++) {
		const yy = y + k * (h + gap);
		if (!list.some((c) => x < c.x + c.w && x + w > c.x && yy < c.y + c.h && yy + h > c.y)) return {
			x,
			y: yy
		};
	}
	return {
		x,
		y
	};
}
/** Seed defaults (title/phase) if the doc is empty. */
function ensureMeta(room, actor, init = {}) {
	const m = room.meta();
	if (m.phase === void 0) room.setMeta(actor, "phase", init.phase ?? "diverge");
	if (m.finishLine === void 0 && init.finishLine) room.setFinishLine(actor, init.finishLine);
	if (m.title === void 0 && init.title) room.setMeta(actor, "title", init.title);
}
// src/ripple/boot.ts
/**
* Open the room a Ripple (dock or canvas) shows: one transport, one LoroDoc, one
* `Room` for the life of the page. Switching between dock and canvas never calls
* this again; both sizes render the same `RoomBoot`.
*
* Default transport: sync's `RoomSession` (Trystero P2P, host authority,
* IndexedDB persistence). No invite secret in the link → create a room (this tab
* is the host); `#<secret>` → join it. `t: "bc" | "mem"` selects the local
* BroadcastChannel / in-memory transports (tests and single-machine dev only).
*/
var COLORS = [
	"#e5484d",
	"#30a46c",
	"#0090ff",
	"#f76b15",
	"#8e4ec6",
	"#12a594"
];
var colorOf = (id) => COLORS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
function randomPeer() {
	const b = crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(12));
	return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").slice(0, 16);
}
var isLoopback = (u) => /^wss?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?(\/|$)/.test(u);
function hasSecret(link) {
	if (!link) return false;
	try {
		parseInvite(link);
		return true;
	} catch {
		return false;
	}
}
async function openRoom(o = {}) {
	const kind = o.transport ?? "p2p";
	if (kind !== "p2p") return openLocal(kind, o);
	const store = idbStore();
	const identity = await loadOrCreateIdentity(store, o.peer ? `identity/${o.peer}` : "identity/self");
	const name = o.name ?? `Guest ${identity.peerId.slice(0, 3)}`;
	const relayUrls = o.relayUrls?.length ? o.relayUrls : void 0;
	const opts = {
		store,
		identity,
		name,
		color: colorOf(identity.peerId),
		relayUrls,
		turnUrl: o.turnUrl,
		...relayUrls && relayUrls.every(isLoopback) ? {
			iceServers: [],
			syncIntervalMs: 1e3,
			persistDebounceMs: 20
		} : {}
	};
	const session = hasSecret(o.roomLink) ? await joinRoom(o.roomLink, opts) : await createRoom(void 0, opts);
	const me = {
		peerId: session.peerId,
		kind: "human",
		name,
		color: opts.color
	};
	let agent;
	let bridge;
	if (o.bridge === "mock" || o.agent === "hermes") {
		const aid = await loadOrCreateAgentIdentity(store, identity, "hermes");
		session.agent(aid);
		agent = {
			peerId: aid.peerId,
			kind: "agent",
			ownerPeerId: session.peerId,
			name: `${name}'s Hermes`
		};
		if (o.bridge === "mock") {
			bridge = new MockBridge({
				peerId: aid.peerId,
				name: agent.name
			});
			session.bridge = bridge;
		}
	}
	const room = new Room(session.getDoc());
	if (session.isHost) ensureMeta(room, me, {
		phase: "diverge",
		title: o.title ?? "Room"
	});
	return {
		transport: session,
		room,
		me,
		agent,
		bridge,
		session,
		inviteLink: (pageUrl) => `${pageUrl.split("#")[0]}#${session.secret}`
	};
}
async function openLocal(kind, o) {
	const pid = o.peer ?? randomPeer();
	const name = o.name ?? `Guest ${pid.slice(0, 3)}`;
	const me = {
		peerId: pid,
		kind: "human",
		name,
		color: colorOf(pid)
	};
	const bridge = o.bridge === "mock" ? new MockBridge({
		peerId: `${pid}-hermes`,
		name: `${name}'s Hermes`
	}) : void 0;
	const agent = bridge ? {
		peerId: bridge.agent.peerId,
		kind: "agent",
		ownerPeerId: pid,
		name: bridge.agent.name
	} : void 0;
	const roomId = o.roomId ?? "dev";
	const self = {
		peerId: pid,
		name,
		color: me.color
	};
	const transport = kind === "mem" ? new MemoryHub().connect(self, {
		roomId,
		bridge
	}) : createBroadcastTransport({
		roomId,
		self,
		bridge
	});
	const room = new Room(transport.getDoc());
	await new Promise((r) => setTimeout(r, kind === "mem" ? 0 : 150));
	ensureMeta(room, me, {
		phase: "diverge",
		title: o.title ?? "Room"
	});
	return {
		transport,
		room,
		me,
		agent,
		bridge
	};
}
/**
* Options from a page URL (`?t=&room=&name=&peer=&relay=&turn=&bridge=&title=`, invite secret in the fragment).
* Size: `?mode=dock|canvas`; without it, `?channel=dash` (added by Dash's `forDash`) starts docked.
*/
function optionsFromUrl(loc = location) {
	const q = new URLSearchParams(loc.search);
	const t = q.get("t");
	const relay = q.getAll("relay").filter(Boolean);
	return {
		transport: t === "bc" || t === "mem" ? t : "p2p",
		roomId: q.get("room") ?? void 0,
		roomLink: loc.hash.length > 1 ? loc.href : void 0,
		name: q.get("name") ?? void 0,
		peer: q.get("peer") ?? void 0,
		relayUrls: relay.length ? relay : void 0,
		turnUrl: q.get("turn") ?? void 0,
		bridge: q.get("bridge") === "mock" ? "mock" : void 0,
		title: q.get("title") ?? void 0,
		mode: q.get("mode") === "dock" ? "dock" : q.get("mode") === "canvas" ? "canvas" : q.get("channel") === "dash" ? "dock" : void 0,
		channel: q.get("channel") === "dash" ? "dash" : "desktop",
		focus: q.get("focus") ?? void 0
	};
}
/**
* Copyright (c) Meta Platforms, Inc. and affiliates.
*
* This source code is licensed under the MIT license found in the
* LICENSE file in the root directory of this source tree.
*
* @lightSyntaxTransform
* @noflow
* @nolint
* @preventMunge
* @preserve-invariant-messages
*/
// node_modules/classcat/index.js
var import_dist = (/* @__PURE__ */ __commonJSMin(((exports, module) => {
	var __create = Object.create;
	var __defProp = Object.defineProperty;
	var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
	var __getOwnPropNames = Object.getOwnPropertyNames;
	var __getProtoOf = Object.getPrototypeOf;
	var __hasOwnProp = Object.prototype.hasOwnProperty;
	var __export = (target, all) => {
		for (var name in all) __defProp(target, name, {
			get: all[name],
			enumerable: true
		});
	};
	var __copyProps = (to, from, except, desc) => {
		if (from && typeof from === "object" || typeof from === "function") {
			for (let key of __getOwnPropNames(from)) if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
				get: () => from[key],
				enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
			});
		}
		return to;
	};
	var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", {
		value: mod,
		enumerable: true
	}) : target, mod));
	var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
	var index_exports = {};
	__export(index_exports, {
		$dispatcherGuard: () => $dispatcherGuard,
		$makeReadOnly: () => $makeReadOnly,
		$reset: () => $reset,
		$structuralCheck: () => $structuralCheck,
		c: () => c,
		clearRenderCounterRegistry: () => clearRenderCounterRegistry,
		renderCounterRegistry: () => renderCounterRegistry,
		useRenderCounter: () => useRenderCounter
	});
	module.exports = __toCommonJS(index_exports);
	var React = __toESM(require_react());
	var { useRef, useEffect, isValidElement } = React;
	var _a;
	var ReactSecretInternals = (_a = React.__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE) != null ? _a : React.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED;
	var $empty = Symbol.for("react.memo_cache_sentinel");
	var _a2;
	var c = typeof ((_a2 = React.__COMPILER_RUNTIME) == null ? void 0 : _a2.c) === "function" ? React.__COMPILER_RUNTIME.c : function c2(size) {
		return React.useMemo(() => {
			const $ = new Array(size);
			for (let ii = 0; ii < size; ii++) $[ii] = $empty;
			$[$empty] = true;
			return $;
		}, []);
	};
	var LazyGuardDispatcher = {};
	[
		"readContext",
		"useCallback",
		"useContext",
		"useEffect",
		"useImperativeHandle",
		"useInsertionEffect",
		"useLayoutEffect",
		"useMemo",
		"useReducer",
		"useRef",
		"useState",
		"useDebugValue",
		"useDeferredValue",
		"useTransition",
		"useMutableSource",
		"useSyncExternalStore",
		"useId",
		"unstable_isNewReconciler",
		"getCacheSignal",
		"getCacheForType",
		"useCacheRefresh"
	].forEach((name) => {
		LazyGuardDispatcher[name] = () => {
			throw new Error(`[React] Unexpected React hook call (${name}) from a React compiled function. Check that all hooks are called directly and named according to convention ('use[A-Z]') `);
		};
	});
	var originalDispatcher = null;
	LazyGuardDispatcher["useMemoCache"] = (count) => {
		if (originalDispatcher == null) throw new Error("React Compiler internal invariant violation: unexpected null dispatcher");
		else return originalDispatcher.useMemoCache(count);
	};
	function setCurrent(newDispatcher) {
		ReactSecretInternals.ReactCurrentDispatcher.current = newDispatcher;
		return ReactSecretInternals.ReactCurrentDispatcher.current;
	}
	var guardFrames = [];
	function $dispatcherGuard(kind) {
		const curr = ReactSecretInternals.ReactCurrentDispatcher.current;
		if (kind === 0) {
			guardFrames.push(curr);
			if (guardFrames.length === 1) originalDispatcher = curr;
			if (curr === LazyGuardDispatcher) throw new Error(`[React] Unexpected call to custom hook or component from a React compiled function. Check that (1) all hooks are called directly and named according to convention ('use[A-Z]') and (2) components are returned as JSX instead of being directly invoked.`);
			setCurrent(LazyGuardDispatcher);
		} else if (kind === 1) {
			const lastFrame = guardFrames.pop();
			if (lastFrame == null) throw new Error("React Compiler internal error: unexpected null in guard stack");
			if (guardFrames.length === 0) originalDispatcher = null;
			setCurrent(lastFrame);
		} else if (kind === 2) {
			guardFrames.push(curr);
			setCurrent(originalDispatcher);
		} else if (kind === 3) {
			const lastFrame = guardFrames.pop();
			if (lastFrame == null) throw new Error("React Compiler internal error: unexpected null in guard stack");
			setCurrent(lastFrame);
		} else throw new Error("React Compiler internal error: unreachable block" + kind);
	}
	function $reset($) {
		for (let ii = 0; ii < $.length; ii++) $[ii] = $empty;
	}
	function $makeReadOnly() {
		throw new Error("TODO: implement $makeReadOnly in react-compiler-runtime");
	}
	var renderCounterRegistry = /* @__PURE__ */ new Map();
	function clearRenderCounterRegistry() {
		for (const counters of renderCounterRegistry.values()) counters.forEach((counter) => {
			counter.count = 0;
		});
	}
	function registerRenderCounter(name, val) {
		let counters = renderCounterRegistry.get(name);
		if (counters == null) {
			counters = /* @__PURE__ */ new Set();
			renderCounterRegistry.set(name, counters);
		}
		counters.add(val);
	}
	function removeRenderCounter(name, val) {
		const counters = renderCounterRegistry.get(name);
		if (counters == null) return;
		counters.delete(val);
	}
	function useRenderCounter(name) {
		const val = useRef(null);
		if (val.current != null) val.current.count += 1;
		useEffect(() => {
			if (val.current == null) {
				const counter = { count: 0 };
				registerRenderCounter(name, counter);
				val.current = counter;
			}
			return () => {
				if (val.current !== null) removeRenderCounter(name, val.current);
			};
		});
	}
	var seenErrors = /* @__PURE__ */ new Set();
	function $structuralCheck(oldValue, newValue, variableName, fnName, kind, loc) {
		function error(l, r, path, depth) {
			const str = `${fnName}:${loc} [${kind}] ${variableName}${path} changed from ${l} to ${r} at depth ${depth}`;
			if (seenErrors.has(str)) return;
			seenErrors.add(str);
			console.error(str);
		}
		const depthLimit = 2;
		function recur(oldValue2, newValue2, path, depth) {
			if (depth > depthLimit) return;
			else if (oldValue2 === newValue2) return;
			else if (typeof oldValue2 !== typeof newValue2) error(`type ${typeof oldValue2}`, `type ${typeof newValue2}`, path, depth);
			else if (typeof oldValue2 === "object") {
				const oldArray = Array.isArray(oldValue2);
				const newArray = Array.isArray(newValue2);
				if (oldValue2 === null && newValue2 !== null) error("null", `type ${typeof newValue2}`, path, depth);
				else if (newValue2 === null) error(`type ${typeof oldValue2}`, "null", path, depth);
				else if (oldValue2 instanceof Map) {
					if (!(newValue2 instanceof Map)) error(`Map instance`, `other value`, path, depth);
					else if (oldValue2.size !== newValue2.size) error(`Map instance with size ${oldValue2.size}`, `Map instance with size ${newValue2.size}`, path, depth);
					else for (const [k, v] of oldValue2) if (!newValue2.has(k)) error(`Map instance with key ${k}`, `Map instance without key ${k}`, path, depth);
					else recur(v, newValue2.get(k), `${path}.get(${k})`, depth + 1);
				} else if (newValue2 instanceof Map) error("other value", `Map instance`, path, depth);
				else if (oldValue2 instanceof Set) {
					if (!(newValue2 instanceof Set)) error(`Set instance`, `other value`, path, depth);
					else if (oldValue2.size !== newValue2.size) error(`Set instance with size ${oldValue2.size}`, `Set instance with size ${newValue2.size}`, path, depth);
					else for (const v of newValue2) if (!oldValue2.has(v)) error(`Set instance without element ${v}`, `Set instance with element ${v}`, path, depth);
				} else if (newValue2 instanceof Set) error("other value", `Set instance`, path, depth);
				else if (oldArray || newArray) {
					if (oldArray !== newArray) error(`type ${oldArray ? "array" : "object"}`, `type ${newArray ? "array" : "object"}`, path, depth);
					else if (oldValue2.length !== newValue2.length) error(`array with length ${oldValue2.length}`, `array with length ${newValue2.length}`, path, depth);
					else for (let ii = 0; ii < oldValue2.length; ii++) recur(oldValue2[ii], newValue2[ii], `${path}[${ii}]`, depth + 1);
				} else if (isValidElement(oldValue2) || isValidElement(newValue2)) {
					if (isValidElement(oldValue2) !== isValidElement(newValue2)) error(`type ${isValidElement(oldValue2) ? "React element" : "object"}`, `type ${isValidElement(newValue2) ? "React element" : "object"}`, path, depth);
					else if (oldValue2.type !== newValue2.type) error(`React element of type ${oldValue2.type}`, `React element of type ${newValue2.type}`, path, depth);
					else recur(oldValue2.props, newValue2.props, `[props of ${path}]`, depth + 1);
				} else {
					for (const key in newValue2) if (!(key in oldValue2)) error(`object without key ${key}`, `object with key ${key}`, path, depth);
					for (const key in oldValue2) if (!(key in newValue2)) error(`object with key ${key}`, `object without key ${key}`, path, depth);
					else recur(oldValue2[key], newValue2[key], `${path}.${key}`, depth + 1);
				}
			} else if (typeof oldValue2 === "function") return;
			else if (isNaN(oldValue2) || isNaN(newValue2)) {
				if (isNaN(oldValue2) !== isNaN(newValue2)) error(`${isNaN(oldValue2) ? "NaN" : "non-NaN value"}`, `${isNaN(newValue2) ? "NaN" : "non-NaN value"}`, path, depth);
			} else if (oldValue2 !== newValue2) error(oldValue2, newValue2, path, depth);
		}
		recur(oldValue, newValue, "", 0);
	}
	0 && (module.exports = {
		$dispatcherGuard,
		$makeReadOnly,
		$reset,
		$structuralCheck,
		c,
		clearRenderCounterRegistry,
		renderCounterRegistry,
		useRenderCounter
	});
})))();
function cc(names) {
	if (typeof names === "string" || typeof names === "number") return "" + names;
	let out = "";
	if (Array.isArray(names)) {
		for (let i = 0, tmp; i < names.length; i++) if ((tmp = cc(names[i])) !== "") out += (out && " ") + tmp;
	} else for (let k in names) if (names[k]) out += (out && " ") + k;
	return out;
}
// node_modules/d3-dispatch/dist/d3-dispatch.mjs
var noop = { value: () => {} };
function dispatch() {
	for (var i = 0, n = arguments.length, _ = {}, t; i < n; ++i) {
		if (!(t = arguments[i] + "") || t in _ || /[\s.]/.test(t)) throw new Error("illegal type: " + t);
		_[t] = [];
	}
	return new Dispatch(_);
}
function Dispatch(_) {
	this._ = _;
}
function parseTypenames$1(typenames, types) {
	return typenames.trim().split(/^|\s+/).map(function(t) {
		var name = "", i = t.indexOf(".");
		if (i >= 0) name = t.slice(i + 1), t = t.slice(0, i);
		if (t && !types.hasOwnProperty(t)) throw new Error("unknown type: " + t);
		return {
			type: t,
			name
		};
	});
}
Dispatch.prototype = dispatch.prototype = {
	constructor: Dispatch,
	on: function(typename, callback) {
		var _ = this._, T = parseTypenames$1(typename + "", _), t, i = -1, n = T.length;
		if (arguments.length < 2) {
			while (++i < n) if ((t = (typename = T[i]).type) && (t = get$1(_[t], typename.name))) return t;
			return;
		}
		if (callback != null && typeof callback !== "function") throw new Error("invalid callback: " + callback);
		while (++i < n) if (t = (typename = T[i]).type) _[t] = set$1(_[t], typename.name, callback);
		else if (callback == null) for (t in _) _[t] = set$1(_[t], typename.name, null);
		return this;
	},
	copy: function() {
		var copy = {}, _ = this._;
		for (var t in _) copy[t] = _[t].slice();
		return new Dispatch(copy);
	},
	call: function(type, that) {
		if ((n = arguments.length - 2) > 0) for (var args = new Array(n), i = 0, n, t; i < n; ++i) args[i] = arguments[i + 2];
		if (!this._.hasOwnProperty(type)) throw new Error("unknown type: " + type);
		for (t = this._[type], i = 0, n = t.length; i < n; ++i) t[i].value.apply(that, args);
	},
	apply: function(type, that, args) {
		if (!this._.hasOwnProperty(type)) throw new Error("unknown type: " + type);
		for (var t = this._[type], i = 0, n = t.length; i < n; ++i) t[i].value.apply(that, args);
	}
};
function get$1(type, name) {
	for (var i = 0, n = type.length, c; i < n; ++i) if ((c = type[i]).name === name) return c.value;
}
function set$1(type, name, callback) {
	for (var i = 0, n = type.length; i < n; ++i) if (type[i].name === name) {
		type[i] = noop, type = type.slice(0, i).concat(type.slice(i + 1));
		break;
	}
	if (callback != null) type.push({
		name,
		value: callback
	});
	return type;
}
// node_modules/d3-selection/dist/d3-selection.mjs
var xhtml = "http://www.w3.org/1999/xhtml";
var namespaces = {
	svg: "http://www.w3.org/2000/svg",
	xhtml,
	xlink: "http://www.w3.org/1999/xlink",
	xml: "http://www.w3.org/XML/1998/namespace",
	xmlns: "http://www.w3.org/2000/xmlns/"
};
function namespace(name) {
	var prefix = name += "", i = prefix.indexOf(":");
	if (i >= 0 && (prefix = name.slice(0, i)) !== "xmlns") name = name.slice(i + 1);
	return namespaces.hasOwnProperty(prefix) ? {
		space: namespaces[prefix],
		local: name
	} : name;
}
function creatorInherit(name) {
	return function() {
		var document = this.ownerDocument, uri = this.namespaceURI;
		return uri === xhtml && document.documentElement.namespaceURI === xhtml ? document.createElement(name) : document.createElementNS(uri, name);
	};
}
function creatorFixed(fullname) {
	return function() {
		return this.ownerDocument.createElementNS(fullname.space, fullname.local);
	};
}
function creator(name) {
	var fullname = namespace(name);
	return (fullname.local ? creatorFixed : creatorInherit)(fullname);
}
function none() {}
function selector(selector) {
	return selector == null ? none : function() {
		return this.querySelector(selector);
	};
}
function selection_select(select) {
	if (typeof select !== "function") select = selector(select);
	for (var groups = this._groups, m = groups.length, subgroups = new Array(m), j = 0; j < m; ++j) for (var group = groups[j], n = group.length, subgroup = subgroups[j] = new Array(n), node, subnode, i = 0; i < n; ++i) if ((node = group[i]) && (subnode = select.call(node, node.__data__, i, group))) {
		if ("__data__" in node) subnode.__data__ = node.__data__;
		subgroup[i] = subnode;
	}
	return new Selection$1(subgroups, this._parents);
}
function array(x) {
	return x == null ? [] : Array.isArray(x) ? x : Array.from(x);
}
function empty() {
	return [];
}
function selectorAll(selector) {
	return selector == null ? empty : function() {
		return this.querySelectorAll(selector);
	};
}
function arrayAll(select) {
	return function() {
		return array(select.apply(this, arguments));
	};
}
function selection_selectAll(select) {
	if (typeof select === "function") select = arrayAll(select);
	else select = selectorAll(select);
	for (var groups = this._groups, m = groups.length, subgroups = [], parents = [], j = 0; j < m; ++j) for (var group = groups[j], n = group.length, node, i = 0; i < n; ++i) if (node = group[i]) {
		subgroups.push(select.call(node, node.__data__, i, group));
		parents.push(node);
	}
	return new Selection$1(subgroups, parents);
}
function matcher(selector) {
	return function() {
		return this.matches(selector);
	};
}
function childMatcher(selector) {
	return function(node) {
		return node.matches(selector);
	};
}
var find = Array.prototype.find;
function childFind(match) {
	return function() {
		return find.call(this.children, match);
	};
}
function childFirst() {
	return this.firstElementChild;
}
function selection_selectChild(match) {
	return this.select(match == null ? childFirst : childFind(typeof match === "function" ? match : childMatcher(match)));
}
var filter = Array.prototype.filter;
function children() {
	return Array.from(this.children);
}
function childrenFilter(match) {
	return function() {
		return filter.call(this.children, match);
	};
}
function selection_selectChildren(match) {
	return this.selectAll(match == null ? children : childrenFilter(typeof match === "function" ? match : childMatcher(match)));
}
function selection_filter(match) {
	if (typeof match !== "function") match = matcher(match);
	for (var groups = this._groups, m = groups.length, subgroups = new Array(m), j = 0; j < m; ++j) for (var group = groups[j], n = group.length, subgroup = subgroups[j] = [], node, i = 0; i < n; ++i) if ((node = group[i]) && match.call(node, node.__data__, i, group)) subgroup.push(node);
	return new Selection$1(subgroups, this._parents);
}
function sparse(update) {
	return new Array(update.length);
}
function selection_enter() {
	return new Selection$1(this._enter || this._groups.map(sparse), this._parents);
}
function EnterNode(parent, datum) {
	this.ownerDocument = parent.ownerDocument;
	this.namespaceURI = parent.namespaceURI;
	this._next = null;
	this._parent = parent;
	this.__data__ = datum;
}
EnterNode.prototype = {
	constructor: EnterNode,
	appendChild: function(child) {
		return this._parent.insertBefore(child, this._next);
	},
	insertBefore: function(child, next) {
		return this._parent.insertBefore(child, next);
	},
	querySelector: function(selector) {
		return this._parent.querySelector(selector);
	},
	querySelectorAll: function(selector) {
		return this._parent.querySelectorAll(selector);
	}
};
function constant$3(x) {
	return function() {
		return x;
	};
}
function bindIndex(parent, group, enter, update, exit, data) {
	var i = 0, node, groupLength = group.length, dataLength = data.length;
	for (; i < dataLength; ++i) if (node = group[i]) {
		node.__data__ = data[i];
		update[i] = node;
	} else enter[i] = new EnterNode(parent, data[i]);
	for (; i < groupLength; ++i) if (node = group[i]) exit[i] = node;
}
function bindKey(parent, group, enter, update, exit, data, key) {
	var i, node, nodeByKeyValue = /* @__PURE__ */ new Map(), groupLength = group.length, dataLength = data.length, keyValues = new Array(groupLength), keyValue;
	for (i = 0; i < groupLength; ++i) if (node = group[i]) {
		keyValues[i] = keyValue = key.call(node, node.__data__, i, group) + "";
		if (nodeByKeyValue.has(keyValue)) exit[i] = node;
		else nodeByKeyValue.set(keyValue, node);
	}
	for (i = 0; i < dataLength; ++i) {
		keyValue = key.call(parent, data[i], i, data) + "";
		if (node = nodeByKeyValue.get(keyValue)) {
			update[i] = node;
			node.__data__ = data[i];
			nodeByKeyValue.delete(keyValue);
		} else enter[i] = new EnterNode(parent, data[i]);
	}
	for (i = 0; i < groupLength; ++i) if ((node = group[i]) && nodeByKeyValue.get(keyValues[i]) === node) exit[i] = node;
}
function datum(node) {
	return node.__data__;
}
function selection_data(value, key) {
	if (!arguments.length) return Array.from(this, datum);
	var bind = key ? bindKey : bindIndex, parents = this._parents, groups = this._groups;
	if (typeof value !== "function") value = constant$3(value);
	for (var m = groups.length, update = new Array(m), enter = new Array(m), exit = new Array(m), j = 0; j < m; ++j) {
		var parent = parents[j], group = groups[j], groupLength = group.length, data = arraylike(value.call(parent, parent && parent.__data__, j, parents)), dataLength = data.length, enterGroup = enter[j] = new Array(dataLength), updateGroup = update[j] = new Array(dataLength);
		bind(parent, group, enterGroup, updateGroup, exit[j] = new Array(groupLength), data, key);
		for (var i0 = 0, i1 = 0, previous, next; i0 < dataLength; ++i0) if (previous = enterGroup[i0]) {
			if (i0 >= i1) i1 = i0 + 1;
			while (!(next = updateGroup[i1]) && ++i1 < dataLength);
			previous._next = next || null;
		}
	}
	update = new Selection$1(update, parents);
	update._enter = enter;
	update._exit = exit;
	return update;
}
function arraylike(data) {
	return typeof data === "object" && "length" in data ? data : Array.from(data);
}
function selection_exit() {
	return new Selection$1(this._exit || this._groups.map(sparse), this._parents);
}
function selection_join(onenter, onupdate, onexit) {
	var enter = this.enter(), update = this, exit = this.exit();
	if (typeof onenter === "function") {
		enter = onenter(enter);
		if (enter) enter = enter.selection();
	} else enter = enter.append(onenter + "");
	if (onupdate != null) {
		update = onupdate(update);
		if (update) update = update.selection();
	}
	if (onexit == null) exit.remove();
	else onexit(exit);
	return enter && update ? enter.merge(update).order() : update;
}
function selection_merge(context) {
	var selection = context.selection ? context.selection() : context;
	for (var groups0 = this._groups, groups1 = selection._groups, m0 = groups0.length, m1 = groups1.length, m = Math.min(m0, m1), merges = new Array(m0), j = 0; j < m; ++j) for (var group0 = groups0[j], group1 = groups1[j], n = group0.length, merge = merges[j] = new Array(n), node, i = 0; i < n; ++i) if (node = group0[i] || group1[i]) merge[i] = node;
	for (; j < m0; ++j) merges[j] = groups0[j];
	return new Selection$1(merges, this._parents);
}
function selection_order() {
	for (var groups = this._groups, j = -1, m = groups.length; ++j < m;) for (var group = groups[j], i = group.length - 1, next = group[i], node; --i >= 0;) if (node = group[i]) {
		if (next && node.compareDocumentPosition(next) ^ 4) next.parentNode.insertBefore(node, next);
		next = node;
	}
	return this;
}
function selection_sort(compare) {
	if (!compare) compare = ascending;
	function compareNode(a, b) {
		return a && b ? compare(a.__data__, b.__data__) : !a - !b;
	}
	for (var groups = this._groups, m = groups.length, sortgroups = new Array(m), j = 0; j < m; ++j) {
		for (var group = groups[j], n = group.length, sortgroup = sortgroups[j] = new Array(n), node, i = 0; i < n; ++i) if (node = group[i]) sortgroup[i] = node;
		sortgroup.sort(compareNode);
	}
	return new Selection$1(sortgroups, this._parents).order();
}
function ascending(a, b) {
	return a < b ? -1 : a > b ? 1 : a >= b ? 0 : NaN;
}
function selection_call() {
	var callback = arguments[0];
	arguments[0] = this;
	callback.apply(null, arguments);
	return this;
}
function selection_nodes() {
	return Array.from(this);
}
function selection_node() {
	for (var groups = this._groups, j = 0, m = groups.length; j < m; ++j) for (var group = groups[j], i = 0, n = group.length; i < n; ++i) {
		var node = group[i];
		if (node) return node;
	}
	return null;
}
function selection_size() {
	let size = 0;
	for (const node of this) ++size;
	return size;
}
function selection_empty() {
	return !this.node();
}
function selection_each(callback) {
	for (var groups = this._groups, j = 0, m = groups.length; j < m; ++j) for (var group = groups[j], i = 0, n = group.length, node; i < n; ++i) if (node = group[i]) callback.call(node, node.__data__, i, group);
	return this;
}
function attrRemove$1(name) {
	return function() {
		this.removeAttribute(name);
	};
}
function attrRemoveNS$1(fullname) {
	return function() {
		this.removeAttributeNS(fullname.space, fullname.local);
	};
}
function attrConstant$1(name, value) {
	return function() {
		this.setAttribute(name, value);
	};
}
function attrConstantNS$1(fullname, value) {
	return function() {
		this.setAttributeNS(fullname.space, fullname.local, value);
	};
}
function attrFunction$1(name, value) {
	return function() {
		var v = value.apply(this, arguments);
		if (v == null) this.removeAttribute(name);
		else this.setAttribute(name, v);
	};
}
function attrFunctionNS$1(fullname, value) {
	return function() {
		var v = value.apply(this, arguments);
		if (v == null) this.removeAttributeNS(fullname.space, fullname.local);
		else this.setAttributeNS(fullname.space, fullname.local, v);
	};
}
function selection_attr(name, value) {
	var fullname = namespace(name);
	if (arguments.length < 2) {
		var node = this.node();
		return fullname.local ? node.getAttributeNS(fullname.space, fullname.local) : node.getAttribute(fullname);
	}
	return this.each((value == null ? fullname.local ? attrRemoveNS$1 : attrRemove$1 : typeof value === "function" ? fullname.local ? attrFunctionNS$1 : attrFunction$1 : fullname.local ? attrConstantNS$1 : attrConstant$1)(fullname, value));
}
function defaultView(node) {
	return node.ownerDocument && node.ownerDocument.defaultView || node.document && node || node.defaultView;
}
function styleRemove$1(name) {
	return function() {
		this.style.removeProperty(name);
	};
}
function styleConstant$1(name, value, priority) {
	return function() {
		this.style.setProperty(name, value, priority);
	};
}
function styleFunction$1(name, value, priority) {
	return function() {
		var v = value.apply(this, arguments);
		if (v == null) this.style.removeProperty(name);
		else this.style.setProperty(name, v, priority);
	};
}
function selection_style(name, value, priority) {
	return arguments.length > 1 ? this.each((value == null ? styleRemove$1 : typeof value === "function" ? styleFunction$1 : styleConstant$1)(name, value, priority == null ? "" : priority)) : styleValue(this.node(), name);
}
function styleValue(node, name) {
	return node.style.getPropertyValue(name) || defaultView(node).getComputedStyle(node, null).getPropertyValue(name);
}
function propertyRemove(name) {
	return function() {
		delete this[name];
	};
}
function propertyConstant(name, value) {
	return function() {
		this[name] = value;
	};
}
function propertyFunction(name, value) {
	return function() {
		var v = value.apply(this, arguments);
		if (v == null) delete this[name];
		else this[name] = v;
	};
}
function selection_property(name, value) {
	return arguments.length > 1 ? this.each((value == null ? propertyRemove : typeof value === "function" ? propertyFunction : propertyConstant)(name, value)) : this.node()[name];
}
function classArray(string) {
	return string.trim().split(/^|\s+/);
}
function classList(node) {
	return node.classList || new ClassList(node);
}
function ClassList(node) {
	this._node = node;
	this._names = classArray(node.getAttribute("class") || "");
}
ClassList.prototype = {
	add: function(name) {
		if (this._names.indexOf(name) < 0) {
			this._names.push(name);
			this._node.setAttribute("class", this._names.join(" "));
		}
	},
	remove: function(name) {
		var i = this._names.indexOf(name);
		if (i >= 0) {
			this._names.splice(i, 1);
			this._node.setAttribute("class", this._names.join(" "));
		}
	},
	contains: function(name) {
		return this._names.indexOf(name) >= 0;
	}
};
function classedAdd(node, names) {
	var list = classList(node), i = -1, n = names.length;
	while (++i < n) list.add(names[i]);
}
function classedRemove(node, names) {
	var list = classList(node), i = -1, n = names.length;
	while (++i < n) list.remove(names[i]);
}
function classedTrue(names) {
	return function() {
		classedAdd(this, names);
	};
}
function classedFalse(names) {
	return function() {
		classedRemove(this, names);
	};
}
function classedFunction(names, value) {
	return function() {
		(value.apply(this, arguments) ? classedAdd : classedRemove)(this, names);
	};
}
function selection_classed(name, value) {
	var names = classArray(name + "");
	if (arguments.length < 2) {
		var list = classList(this.node()), i = -1, n = names.length;
		while (++i < n) if (!list.contains(names[i])) return false;
		return true;
	}
	return this.each((typeof value === "function" ? classedFunction : value ? classedTrue : classedFalse)(names, value));
}
function textRemove() {
	this.textContent = "";
}
function textConstant$1(value) {
	return function() {
		this.textContent = value;
	};
}
function textFunction$1(value) {
	return function() {
		var v = value.apply(this, arguments);
		this.textContent = v == null ? "" : v;
	};
}
function selection_text(value) {
	return arguments.length ? this.each(value == null ? textRemove : (typeof value === "function" ? textFunction$1 : textConstant$1)(value)) : this.node().textContent;
}
function htmlRemove() {
	this.innerHTML = "";
}
function htmlConstant(value) {
	return function() {
		this.innerHTML = value;
	};
}
function htmlFunction(value) {
	return function() {
		var v = value.apply(this, arguments);
		this.innerHTML = v == null ? "" : v;
	};
}
function selection_html(value) {
	return arguments.length ? this.each(value == null ? htmlRemove : (typeof value === "function" ? htmlFunction : htmlConstant)(value)) : this.node().innerHTML;
}
function raise() {
	if (this.nextSibling) this.parentNode.appendChild(this);
}
function selection_raise() {
	return this.each(raise);
}
function lower() {
	if (this.previousSibling) this.parentNode.insertBefore(this, this.parentNode.firstChild);
}
function selection_lower() {
	return this.each(lower);
}
function selection_append(name) {
	var create = typeof name === "function" ? name : creator(name);
	return this.select(function() {
		return this.appendChild(create.apply(this, arguments));
	});
}
function constantNull() {
	return null;
}
function selection_insert(name, before) {
	var create = typeof name === "function" ? name : creator(name), select = before == null ? constantNull : typeof before === "function" ? before : selector(before);
	return this.select(function() {
		return this.insertBefore(create.apply(this, arguments), select.apply(this, arguments) || null);
	});
}
function remove() {
	var parent = this.parentNode;
	if (parent) parent.removeChild(this);
}
function selection_remove() {
	return this.each(remove);
}
function selection_cloneShallow() {
	var clone = this.cloneNode(false), parent = this.parentNode;
	return parent ? parent.insertBefore(clone, this.nextSibling) : clone;
}
function selection_cloneDeep() {
	var clone = this.cloneNode(true), parent = this.parentNode;
	return parent ? parent.insertBefore(clone, this.nextSibling) : clone;
}
function selection_clone(deep) {
	return this.select(deep ? selection_cloneDeep : selection_cloneShallow);
}
function selection_datum(value) {
	return arguments.length ? this.property("__data__", value) : this.node().__data__;
}
function contextListener(listener) {
	return function(event) {
		listener.call(this, event, this.__data__);
	};
}
function parseTypenames(typenames) {
	return typenames.trim().split(/^|\s+/).map(function(t) {
		var name = "", i = t.indexOf(".");
		if (i >= 0) name = t.slice(i + 1), t = t.slice(0, i);
		return {
			type: t,
			name
		};
	});
}
function onRemove(typename) {
	return function() {
		var on = this.__on;
		if (!on) return;
		for (var j = 0, i = -1, m = on.length, o; j < m; ++j) if (o = on[j], (!typename.type || o.type === typename.type) && o.name === typename.name) this.removeEventListener(o.type, o.listener, o.options);
		else on[++i] = o;
		if (++i) on.length = i;
		else delete this.__on;
	};
}
function onAdd(typename, value, options) {
	return function() {
		var on = this.__on, o, listener = contextListener(value);
		if (on) {
			for (var j = 0, m = on.length; j < m; ++j) if ((o = on[j]).type === typename.type && o.name === typename.name) {
				this.removeEventListener(o.type, o.listener, o.options);
				this.addEventListener(o.type, o.listener = listener, o.options = options);
				o.value = value;
				return;
			}
		}
		this.addEventListener(typename.type, listener, options);
		o = {
			type: typename.type,
			name: typename.name,
			value,
			listener,
			options
		};
		if (!on) this.__on = [o];
		else on.push(o);
	};
}
function selection_on(typename, value, options) {
	var typenames = parseTypenames(typename + ""), i, n = typenames.length, t;
	if (arguments.length < 2) {
		var on = this.node().__on;
		if (on) {
			for (var j = 0, m = on.length, o; j < m; ++j) for (i = 0, o = on[j]; i < n; ++i) if ((t = typenames[i]).type === o.type && t.name === o.name) return o.value;
		}
		return;
	}
	on = value ? onAdd : onRemove;
	for (i = 0; i < n; ++i) this.each(on(typenames[i], value, options));
	return this;
}
function dispatchEvent(node, type, params) {
	var window = defaultView(node), event = window.CustomEvent;
	if (typeof event === "function") event = new event(type, params);
	else {
		event = window.document.createEvent("Event");
		if (params) event.initEvent(type, params.bubbles, params.cancelable), event.detail = params.detail;
		else event.initEvent(type, false, false);
	}
	node.dispatchEvent(event);
}
function dispatchConstant(type, params) {
	return function() {
		return dispatchEvent(this, type, params);
	};
}
function dispatchFunction(type, params) {
	return function() {
		return dispatchEvent(this, type, params.apply(this, arguments));
	};
}
function selection_dispatch(type, params) {
	return this.each((typeof params === "function" ? dispatchFunction : dispatchConstant)(type, params));
}
function* selection_iterator() {
	for (var groups = this._groups, j = 0, m = groups.length; j < m; ++j) for (var group = groups[j], i = 0, n = group.length, node; i < n; ++i) if (node = group[i]) yield node;
}
var root = [null];
function Selection$1(groups, parents) {
	this._groups = groups;
	this._parents = parents;
}
function selection() {
	return new Selection$1([[document.documentElement]], root);
}
function selection_selection() {
	return this;
}
Selection$1.prototype = selection.prototype = {
	constructor: Selection$1,
	select: selection_select,
	selectAll: selection_selectAll,
	selectChild: selection_selectChild,
	selectChildren: selection_selectChildren,
	filter: selection_filter,
	data: selection_data,
	enter: selection_enter,
	exit: selection_exit,
	join: selection_join,
	merge: selection_merge,
	selection: selection_selection,
	order: selection_order,
	sort: selection_sort,
	call: selection_call,
	nodes: selection_nodes,
	node: selection_node,
	size: selection_size,
	empty: selection_empty,
	each: selection_each,
	attr: selection_attr,
	style: selection_style,
	property: selection_property,
	classed: selection_classed,
	text: selection_text,
	html: selection_html,
	raise: selection_raise,
	lower: selection_lower,
	append: selection_append,
	insert: selection_insert,
	remove: selection_remove,
	clone: selection_clone,
	datum: selection_datum,
	on: selection_on,
	dispatch: selection_dispatch,
	[Symbol.iterator]: selection_iterator
};
function select(selector) {
	return typeof selector === "string" ? new Selection$1([[document.querySelector(selector)]], [document.documentElement]) : new Selection$1([[selector]], root);
}
var nextId = 0;
function local() {
	return new Local();
}
function Local() {
	this._ = "@" + (++nextId).toString(36);
}
Local.prototype = local.prototype = {
	constructor: Local,
	get: function(node) {
		var id = this._;
		while (!(id in node)) if (!(node = node.parentNode)) return;
		return node[id];
	},
	set: function(node, value) {
		return node[this._] = value;
	},
	remove: function(node) {
		return this._ in node && delete node[this._];
	},
	toString: function() {
		return this._;
	}
};
function sourceEvent(event) {
	let sourceEvent;
	while (sourceEvent = event.sourceEvent) event = sourceEvent;
	return event;
}
function pointer(event, node) {
	event = sourceEvent(event);
	if (node === void 0) node = event.currentTarget;
	if (node) {
		var svg = node.ownerSVGElement || node;
		if (svg.createSVGPoint) {
			var point = svg.createSVGPoint();
			point.x = event.clientX, point.y = event.clientY;
			point = point.matrixTransform(node.getScreenCTM().inverse());
			return [point.x, point.y];
		}
		if (node.getBoundingClientRect) {
			var rect = node.getBoundingClientRect();
			return [event.clientX - rect.left - node.clientLeft, event.clientY - rect.top - node.clientTop];
		}
	}
	return [event.pageX, event.pageY];
}
// node_modules/d3-drag/dist/d3-drag.mjs
var nonpassive = { passive: false };
var nonpassivecapture = {
	capture: true,
	passive: false
};
function nopropagation$1(event) {
	event.stopImmediatePropagation();
}
function noevent$1(event) {
	event.preventDefault();
	event.stopImmediatePropagation();
}
function nodrag(view) {
	var root = view.document.documentElement, selection = select(view).on("dragstart.drag", noevent$1, nonpassivecapture);
	if ("onselectstart" in root) selection.on("selectstart.drag", noevent$1, nonpassivecapture);
	else {
		root.__noselect = root.style.MozUserSelect;
		root.style.MozUserSelect = "none";
	}
}
function yesdrag(view, noclick) {
	var root = view.document.documentElement, selection = select(view).on("dragstart.drag", null);
	if (noclick) {
		selection.on("click.drag", noevent$1, nonpassivecapture);
		setTimeout(function() {
			selection.on("click.drag", null);
		}, 0);
	}
	if ("onselectstart" in root) selection.on("selectstart.drag", null);
	else {
		root.style.MozUserSelect = root.__noselect;
		delete root.__noselect;
	}
}
var constant$2 = (x) => () => x;
function DragEvent(type, { sourceEvent, subject, target, identifier, active, x, y, dx, dy, dispatch }) {
	Object.defineProperties(this, {
		type: {
			value: type,
			enumerable: true,
			configurable: true
		},
		sourceEvent: {
			value: sourceEvent,
			enumerable: true,
			configurable: true
		},
		subject: {
			value: subject,
			enumerable: true,
			configurable: true
		},
		target: {
			value: target,
			enumerable: true,
			configurable: true
		},
		identifier: {
			value: identifier,
			enumerable: true,
			configurable: true
		},
		active: {
			value: active,
			enumerable: true,
			configurable: true
		},
		x: {
			value: x,
			enumerable: true,
			configurable: true
		},
		y: {
			value: y,
			enumerable: true,
			configurable: true
		},
		dx: {
			value: dx,
			enumerable: true,
			configurable: true
		},
		dy: {
			value: dy,
			enumerable: true,
			configurable: true
		},
		_: { value: dispatch }
	});
}
DragEvent.prototype.on = function() {
	var value = this._.on.apply(this._, arguments);
	return value === this._ ? this : value;
};
function defaultFilter$1(event) {
	return !event.ctrlKey && !event.button;
}
function defaultContainer() {
	return this.parentNode;
}
function defaultSubject(event, d) {
	return d == null ? {
		x: event.x,
		y: event.y
	} : d;
}
function defaultTouchable$1() {
	return navigator.maxTouchPoints || "ontouchstart" in this;
}
function drag() {
	var filter = defaultFilter$1, container = defaultContainer, subject = defaultSubject, touchable = defaultTouchable$1, gestures = {}, listeners = dispatch("start", "drag", "end"), active = 0, mousedownx, mousedowny, mousemoving, touchending, clickDistance2 = 0;
	function drag(selection) {
		selection.on("mousedown.drag", mousedowned).filter(touchable).on("touchstart.drag", touchstarted).on("touchmove.drag", touchmoved, nonpassive).on("touchend.drag touchcancel.drag", touchended).style("touch-action", "none").style("-webkit-tap-highlight-color", "rgba(0,0,0,0)");
	}
	function mousedowned(event, d) {
		if (touchending || !filter.call(this, event, d)) return;
		var gesture = beforestart(this, container.call(this, event, d), event, d, "mouse");
		if (!gesture) return;
		select(event.view).on("mousemove.drag", mousemoved, nonpassivecapture).on("mouseup.drag", mouseupped, nonpassivecapture);
		nodrag(event.view);
		nopropagation$1(event);
		mousemoving = false;
		mousedownx = event.clientX;
		mousedowny = event.clientY;
		gesture("start", event);
	}
	function mousemoved(event) {
		noevent$1(event);
		if (!mousemoving) {
			var dx = event.clientX - mousedownx, dy = event.clientY - mousedowny;
			mousemoving = dx * dx + dy * dy > clickDistance2;
		}
		gestures.mouse("drag", event);
	}
	function mouseupped(event) {
		select(event.view).on("mousemove.drag mouseup.drag", null);
		yesdrag(event.view, mousemoving);
		noevent$1(event);
		gestures.mouse("end", event);
	}
	function touchstarted(event, d) {
		if (!filter.call(this, event, d)) return;
		var touches = event.changedTouches, c = container.call(this, event, d), n = touches.length, i = 0, gesture;
		for (; i < n; ++i) if (gesture = beforestart(this, c, event, d, touches[i].identifier, touches[i])) {
			nopropagation$1(event);
			gesture("start", event, touches[i]);
		}
	}
	function touchmoved(event) {
		var touches = event.changedTouches, n = touches.length, i = 0, gesture;
		for (; i < n; ++i) if (gesture = gestures[touches[i].identifier]) {
			noevent$1(event);
			gesture("drag", event, touches[i]);
		}
	}
	function touchended(event) {
		var touches = event.changedTouches, n = touches.length, i, gesture;
		if (touchending) clearTimeout(touchending);
		touchending = setTimeout(function() {
			touchending = null;
		}, 500);
		for (i = 0; i < n; ++i) if (gesture = gestures[touches[i].identifier]) {
			nopropagation$1(event);
			gesture("end", event, touches[i]);
		}
	}
	function beforestart(that, container, event, d, identifier, touch) {
		var dispatch = listeners.copy(), p = pointer(touch || event, container), dx, dy, s;
		if ((s = subject.call(that, new DragEvent("beforestart", {
			sourceEvent: event,
			target: drag,
			identifier,
			active,
			x: p[0],
			y: p[1],
			dx: 0,
			dy: 0,
			dispatch
		}), d)) == null) return;
		dx = s.x - p[0] || 0;
		dy = s.y - p[1] || 0;
		return function gesture(type, event, touch) {
			var p0 = p, n;
			switch (type) {
				case "start":
					gestures[identifier] = gesture, n = active++;
					break;
				case "end": delete gestures[identifier], --active;
				case "drag": p = pointer(touch || event, container), n = active;
			}
			dispatch.call(type, that, new DragEvent(type, {
				sourceEvent: event,
				subject: s,
				target: drag,
				identifier,
				active: n,
				x: p[0] + dx,
				y: p[1] + dy,
				dx: p[0] - p0[0],
				dy: p[1] - p0[1],
				dispatch
			}), d);
		};
	}
	drag.filter = function(_) {
		return arguments.length ? (filter = typeof _ === "function" ? _ : constant$2(!!_), drag) : filter;
	};
	drag.container = function(_) {
		return arguments.length ? (container = typeof _ === "function" ? _ : constant$2(_), drag) : container;
	};
	drag.subject = function(_) {
		return arguments.length ? (subject = typeof _ === "function" ? _ : constant$2(_), drag) : subject;
	};
	drag.touchable = function(_) {
		return arguments.length ? (touchable = typeof _ === "function" ? _ : constant$2(!!_), drag) : touchable;
	};
	drag.on = function() {
		var value = listeners.on.apply(listeners, arguments);
		return value === listeners ? drag : value;
	};
	drag.clickDistance = function(_) {
		return arguments.length ? (clickDistance2 = (_ = +_) * _, drag) : Math.sqrt(clickDistance2);
	};
	return drag;
}
// node_modules/d3-color/dist/d3-color.mjs
function define(constructor, factory, prototype) {
	constructor.prototype = factory.prototype = prototype;
	prototype.constructor = constructor;
}
function extend(parent, definition) {
	var prototype = Object.create(parent.prototype);
	for (var key in definition) prototype[key] = definition[key];
	return prototype;
}
function Color() {}
var darker = .7;
var brighter = 1 / darker;
var reI = "\\s*([+-]?\\d+)\\s*";
var reN = "\\s*([+-]?(?:\\d*\\.)?\\d+(?:[eE][+-]?\\d+)?)\\s*";
var reP = "\\s*([+-]?(?:\\d*\\.)?\\d+(?:[eE][+-]?\\d+)?)%\\s*";
var reHex = /^#([0-9a-f]{3,8})$/;
var reRgbInteger = new RegExp(`^rgb\\(${reI},${reI},${reI}\\)$`);
var reRgbPercent = new RegExp(`^rgb\\(${reP},${reP},${reP}\\)$`);
var reRgbaInteger = new RegExp(`^rgba\\(${reI},${reI},${reI},${reN}\\)$`);
var reRgbaPercent = new RegExp(`^rgba\\(${reP},${reP},${reP},${reN}\\)$`);
var reHslPercent = new RegExp(`^hsl\\(${reN},${reP},${reP}\\)$`);
var reHslaPercent = new RegExp(`^hsla\\(${reN},${reP},${reP},${reN}\\)$`);
var named = {
	aliceblue: 0xf0f8ff,
	antiquewhite: 0xfaebd7,
	aqua: 65535,
	aquamarine: 8388564,
	azure: 0xf0ffff,
	beige: 0xf5f5dc,
	bisque: 0xffe4c4,
	black: 0,
	blanchedalmond: 0xffebcd,
	blue: 255,
	blueviolet: 9055202,
	brown: 0xa52a2a,
	burlywood: 0xdeb887,
	cadetblue: 6266528,
	chartreuse: 8388352,
	chocolate: 0xd2691e,
	coral: 0xff7f50,
	cornflowerblue: 6591981,
	cornsilk: 0xfff8dc,
	crimson: 0xdc143c,
	cyan: 65535,
	darkblue: 139,
	darkcyan: 35723,
	darkgoldenrod: 0xb8860b,
	darkgray: 0xa9a9a9,
	darkgreen: 25600,
	darkgrey: 0xa9a9a9,
	darkkhaki: 0xbdb76b,
	darkmagenta: 9109643,
	darkolivegreen: 5597999,
	darkorange: 0xff8c00,
	darkorchid: 0x9932cc,
	darkred: 9109504,
	darksalmon: 0xe9967a,
	darkseagreen: 9419919,
	darkslateblue: 4734347,
	darkslategray: 3100495,
	darkslategrey: 3100495,
	darkturquoise: 52945,
	darkviolet: 9699539,
	deeppink: 0xff1493,
	deepskyblue: 49151,
	dimgray: 6908265,
	dimgrey: 6908265,
	dodgerblue: 2003199,
	firebrick: 0xb22222,
	floralwhite: 0xfffaf0,
	forestgreen: 2263842,
	fuchsia: 0xff00ff,
	gainsboro: 0xdcdcdc,
	ghostwhite: 0xf8f8ff,
	gold: 0xffd700,
	goldenrod: 0xdaa520,
	gray: 8421504,
	green: 32768,
	greenyellow: 0xadff2f,
	grey: 8421504,
	honeydew: 0xf0fff0,
	hotpink: 0xff69b4,
	indianred: 0xcd5c5c,
	indigo: 4915330,
	ivory: 0xfffff0,
	khaki: 0xf0e68c,
	lavender: 0xe6e6fa,
	lavenderblush: 0xfff0f5,
	lawngreen: 8190976,
	lemonchiffon: 0xfffacd,
	lightblue: 0xadd8e6,
	lightcoral: 0xf08080,
	lightcyan: 0xe0ffff,
	lightgoldenrodyellow: 0xfafad2,
	lightgray: 0xd3d3d3,
	lightgreen: 9498256,
	lightgrey: 0xd3d3d3,
	lightpink: 0xffb6c1,
	lightsalmon: 0xffa07a,
	lightseagreen: 2142890,
	lightskyblue: 8900346,
	lightslategray: 7833753,
	lightslategrey: 7833753,
	lightsteelblue: 0xb0c4de,
	lightyellow: 0xffffe0,
	lime: 65280,
	limegreen: 3329330,
	linen: 0xfaf0e6,
	magenta: 0xff00ff,
	maroon: 8388608,
	mediumaquamarine: 6737322,
	mediumblue: 205,
	mediumorchid: 0xba55d3,
	mediumpurple: 9662683,
	mediumseagreen: 3978097,
	mediumslateblue: 8087790,
	mediumspringgreen: 64154,
	mediumturquoise: 4772300,
	mediumvioletred: 0xc71585,
	midnightblue: 1644912,
	mintcream: 0xf5fffa,
	mistyrose: 0xffe4e1,
	moccasin: 0xffe4b5,
	navajowhite: 0xffdead,
	navy: 128,
	oldlace: 0xfdf5e6,
	olive: 8421376,
	olivedrab: 7048739,
	orange: 0xffa500,
	orangered: 0xff4500,
	orchid: 0xda70d6,
	palegoldenrod: 0xeee8aa,
	palegreen: 0x98fb98,
	paleturquoise: 0xafeeee,
	palevioletred: 0xdb7093,
	papayawhip: 0xffefd5,
	peachpuff: 0xffdab9,
	peru: 0xcd853f,
	pink: 0xffc0cb,
	plum: 0xdda0dd,
	powderblue: 0xb0e0e6,
	purple: 8388736,
	rebeccapurple: 6697881,
	red: 0xff0000,
	rosybrown: 0xbc8f8f,
	royalblue: 4286945,
	saddlebrown: 9127187,
	salmon: 0xfa8072,
	sandybrown: 0xf4a460,
	seagreen: 3050327,
	seashell: 0xfff5ee,
	sienna: 0xa0522d,
	silver: 0xc0c0c0,
	skyblue: 8900331,
	slateblue: 6970061,
	slategray: 7372944,
	slategrey: 7372944,
	snow: 0xfffafa,
	springgreen: 65407,
	steelblue: 4620980,
	tan: 0xd2b48c,
	teal: 32896,
	thistle: 0xd8bfd8,
	tomato: 0xff6347,
	turquoise: 4251856,
	violet: 0xee82ee,
	wheat: 0xf5deb3,
	white: 0xffffff,
	whitesmoke: 0xf5f5f5,
	yellow: 0xffff00,
	yellowgreen: 0x9acd32
};
define(Color, color, {
	copy(channels) {
		return Object.assign(new this.constructor(), this, channels);
	},
	displayable() {
		return this.rgb().displayable();
	},
	hex: color_formatHex,
	formatHex: color_formatHex,
	formatHex8: color_formatHex8,
	formatHsl: color_formatHsl,
	formatRgb: color_formatRgb,
	toString: color_formatRgb
});
function color_formatHex() {
	return this.rgb().formatHex();
}
function color_formatHex8() {
	return this.rgb().formatHex8();
}
function color_formatHsl() {
	return hslConvert(this).formatHsl();
}
function color_formatRgb() {
	return this.rgb().formatRgb();
}
function color(format) {
	var m, l;
	format = (format + "").trim().toLowerCase();
	return (m = reHex.exec(format)) ? (l = m[1].length, m = parseInt(m[1], 16), l === 6 ? rgbn(m) : l === 3 ? new Rgb(m >> 8 & 15 | m >> 4 & 240, m >> 4 & 15 | m & 240, (m & 15) << 4 | m & 15, 1) : l === 8 ? rgba(m >> 24 & 255, m >> 16 & 255, m >> 8 & 255, (m & 255) / 255) : l === 4 ? rgba(m >> 12 & 15 | m >> 8 & 240, m >> 8 & 15 | m >> 4 & 240, m >> 4 & 15 | m & 240, ((m & 15) << 4 | m & 15) / 255) : null) : (m = reRgbInteger.exec(format)) ? new Rgb(m[1], m[2], m[3], 1) : (m = reRgbPercent.exec(format)) ? new Rgb(m[1] * 255 / 100, m[2] * 255 / 100, m[3] * 255 / 100, 1) : (m = reRgbaInteger.exec(format)) ? rgba(m[1], m[2], m[3], m[4]) : (m = reRgbaPercent.exec(format)) ? rgba(m[1] * 255 / 100, m[2] * 255 / 100, m[3] * 255 / 100, m[4]) : (m = reHslPercent.exec(format)) ? hsla(m[1], m[2] / 100, m[3] / 100, 1) : (m = reHslaPercent.exec(format)) ? hsla(m[1], m[2] / 100, m[3] / 100, m[4]) : named.hasOwnProperty(format) ? rgbn(named[format]) : format === "transparent" ? new Rgb(NaN, NaN, NaN, 0) : null;
}
function rgbn(n) {
	return new Rgb(n >> 16 & 255, n >> 8 & 255, n & 255, 1);
}
function rgba(r, g, b, a) {
	if (a <= 0) r = g = b = NaN;
	return new Rgb(r, g, b, a);
}
function rgbConvert(o) {
	if (!(o instanceof Color)) o = color(o);
	if (!o) return new Rgb();
	o = o.rgb();
	return new Rgb(o.r, o.g, o.b, o.opacity);
}
function rgb$1(r, g, b, opacity) {
	return arguments.length === 1 ? rgbConvert(r) : new Rgb(r, g, b, opacity == null ? 1 : opacity);
}
function Rgb(r, g, b, opacity) {
	this.r = +r;
	this.g = +g;
	this.b = +b;
	this.opacity = +opacity;
}
define(Rgb, rgb$1, extend(Color, {
	brighter(k) {
		k = k == null ? brighter : Math.pow(brighter, k);
		return new Rgb(this.r * k, this.g * k, this.b * k, this.opacity);
	},
	darker(k) {
		k = k == null ? darker : Math.pow(darker, k);
		return new Rgb(this.r * k, this.g * k, this.b * k, this.opacity);
	},
	rgb() {
		return this;
	},
	clamp() {
		return new Rgb(clampi(this.r), clampi(this.g), clampi(this.b), clampa(this.opacity));
	},
	displayable() {
		return -.5 <= this.r && this.r < 255.5 && -.5 <= this.g && this.g < 255.5 && -.5 <= this.b && this.b < 255.5 && 0 <= this.opacity && this.opacity <= 1;
	},
	hex: rgb_formatHex,
	formatHex: rgb_formatHex,
	formatHex8: rgb_formatHex8,
	formatRgb: rgb_formatRgb,
	toString: rgb_formatRgb
}));
function rgb_formatHex() {
	return `#${hex(this.r)}${hex(this.g)}${hex(this.b)}`;
}
function rgb_formatHex8() {
	return `#${hex(this.r)}${hex(this.g)}${hex(this.b)}${hex((isNaN(this.opacity) ? 1 : this.opacity) * 255)}`;
}
function rgb_formatRgb() {
	const a = clampa(this.opacity);
	return `${a === 1 ? "rgb(" : "rgba("}${clampi(this.r)}, ${clampi(this.g)}, ${clampi(this.b)}${a === 1 ? ")" : `, ${a})`}`;
}
function clampa(opacity) {
	return isNaN(opacity) ? 1 : Math.max(0, Math.min(1, opacity));
}
function clampi(value) {
	return Math.max(0, Math.min(255, Math.round(value) || 0));
}
function hex(value) {
	value = clampi(value);
	return (value < 16 ? "0" : "") + value.toString(16);
}
function hsla(h, s, l, a) {
	if (a <= 0) h = s = l = NaN;
	else if (l <= 0 || l >= 1) h = s = NaN;
	else if (s <= 0) h = NaN;
	return new Hsl(h, s, l, a);
}
function hslConvert(o) {
	if (o instanceof Hsl) return new Hsl(o.h, o.s, o.l, o.opacity);
	if (!(o instanceof Color)) o = color(o);
	if (!o) return new Hsl();
	if (o instanceof Hsl) return o;
	o = o.rgb();
	var r = o.r / 255, g = o.g / 255, b = o.b / 255, min = Math.min(r, g, b), max = Math.max(r, g, b), h = NaN, s = max - min, l = (max + min) / 2;
	if (s) {
		if (r === max) h = (g - b) / s + (g < b) * 6;
		else if (g === max) h = (b - r) / s + 2;
		else h = (r - g) / s + 4;
		s /= l < .5 ? max + min : 2 - max - min;
		h *= 60;
	} else s = l > 0 && l < 1 ? 0 : h;
	return new Hsl(h, s, l, o.opacity);
}
function hsl$1(h, s, l, opacity) {
	return arguments.length === 1 ? hslConvert(h) : new Hsl(h, s, l, opacity == null ? 1 : opacity);
}
function Hsl(h, s, l, opacity) {
	this.h = +h;
	this.s = +s;
	this.l = +l;
	this.opacity = +opacity;
}
define(Hsl, hsl$1, extend(Color, {
	brighter(k) {
		k = k == null ? brighter : Math.pow(brighter, k);
		return new Hsl(this.h, this.s, this.l * k, this.opacity);
	},
	darker(k) {
		k = k == null ? darker : Math.pow(darker, k);
		return new Hsl(this.h, this.s, this.l * k, this.opacity);
	},
	rgb() {
		var h = this.h % 360 + (this.h < 0) * 360, s = isNaN(h) || isNaN(this.s) ? 0 : this.s, l = this.l, m2 = l + (l < .5 ? l : 1 - l) * s, m1 = 2 * l - m2;
		return new Rgb(hsl2rgb(h >= 240 ? h - 240 : h + 120, m1, m2), hsl2rgb(h, m1, m2), hsl2rgb(h < 120 ? h + 240 : h - 120, m1, m2), this.opacity);
	},
	clamp() {
		return new Hsl(clamph(this.h), clampt(this.s), clampt(this.l), clampa(this.opacity));
	},
	displayable() {
		return (0 <= this.s && this.s <= 1 || isNaN(this.s)) && 0 <= this.l && this.l <= 1 && 0 <= this.opacity && this.opacity <= 1;
	},
	formatHsl() {
		const a = clampa(this.opacity);
		return `${a === 1 ? "hsl(" : "hsla("}${clamph(this.h)}, ${clampt(this.s) * 100}%, ${clampt(this.l) * 100}%${a === 1 ? ")" : `, ${a})`}`;
	}
}));
function clamph(value) {
	value = (value || 0) % 360;
	return value < 0 ? value + 360 : value;
}
function clampt(value) {
	return Math.max(0, Math.min(1, value || 0));
}
function hsl2rgb(h, m1, m2) {
	return (h < 60 ? m1 + (m2 - m1) * h / 60 : h < 180 ? m2 : h < 240 ? m1 + (m2 - m1) * (240 - h) / 60 : m1) * 255;
}
var radians = Math.PI / 180;
var degrees$1 = 180 / Math.PI;
var K = 18;
var Xn$1 = .96422;
var Yn$1 = 1;
var Zn$1 = .82521;
var t0 = 4 / 29;
var t1 = 6 / 29;
var t2 = 3 * t1 * t1;
var t3 = t1 * t1 * t1;
function labConvert(o) {
	if (o instanceof Lab) return new Lab(o.l, o.a, o.b, o.opacity);
	if (o instanceof Hcl) return hcl2lab(o);
	if (!(o instanceof Rgb)) o = rgbConvert(o);
	var r = rgb2lrgb(o.r), g = rgb2lrgb(o.g), b = rgb2lrgb(o.b), y = xyz2lab((.2225045 * r + .7168786 * g + .0606169 * b) / Yn$1), x, z;
	if (r === g && g === b) x = z = y;
	else {
		x = xyz2lab((.4360747 * r + .3850649 * g + .1430804 * b) / Xn$1);
		z = xyz2lab((.0139322 * r + .0971045 * g + .7141733 * b) / Zn$1);
	}
	return new Lab(116 * y - 16, 500 * (x - y), 200 * (y - z), o.opacity);
}
function lab(l, a, b, opacity) {
	return arguments.length === 1 ? labConvert(l) : new Lab(l, a, b, opacity == null ? 1 : opacity);
}
function Lab(l, a, b, opacity) {
	this.l = +l;
	this.a = +a;
	this.b = +b;
	this.opacity = +opacity;
}
define(Lab, lab, extend(Color, {
	brighter(k) {
		return new Lab(this.l + K * (k == null ? 1 : k), this.a, this.b, this.opacity);
	},
	darker(k) {
		return new Lab(this.l - K * (k == null ? 1 : k), this.a, this.b, this.opacity);
	},
	rgb() {
		var y = (this.l + 16) / 116, x = isNaN(this.a) ? y : y + this.a / 500, z = isNaN(this.b) ? y : y - this.b / 200;
		x = Xn$1 * lab2xyz(x);
		y = Yn$1 * lab2xyz(y);
		z = Zn$1 * lab2xyz(z);
		return new Rgb(lrgb2rgb(3.1338561 * x - 1.6168667 * y - .4906146 * z), lrgb2rgb(-.9787684 * x + 1.9161415 * y + .033454 * z), lrgb2rgb(.0719453 * x - .2289914 * y + 1.4052427 * z), this.opacity);
	}
}));
function xyz2lab(t) {
	return t > t3 ? Math.pow(t, 1 / 3) : t / t2 + t0;
}
function lab2xyz(t) {
	return t > t1 ? t * t * t : t2 * (t - t0);
}
function lrgb2rgb(x) {
	return 255 * (x <= .0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - .055);
}
function rgb2lrgb(x) {
	return (x /= 255) <= .04045 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4);
}
function hclConvert(o) {
	if (o instanceof Hcl) return new Hcl(o.h, o.c, o.l, o.opacity);
	if (!(o instanceof Lab)) o = labConvert(o);
	if (o.a === 0 && o.b === 0) return new Hcl(NaN, 0 < o.l && o.l < 100 ? 0 : NaN, o.l, o.opacity);
	var h = Math.atan2(o.b, o.a) * degrees$1;
	return new Hcl(h < 0 ? h + 360 : h, Math.sqrt(o.a * o.a + o.b * o.b), o.l, o.opacity);
}
function hcl$1(h, c, l, opacity) {
	return arguments.length === 1 ? hclConvert(h) : new Hcl(h, c, l, opacity == null ? 1 : opacity);
}
function Hcl(h, c, l, opacity) {
	this.h = +h;
	this.c = +c;
	this.l = +l;
	this.opacity = +opacity;
}
function hcl2lab(o) {
	if (isNaN(o.h)) return new Lab(o.l, 0, 0, o.opacity);
	var h = o.h * radians;
	return new Lab(o.l, Math.cos(h) * o.c, Math.sin(h) * o.c, o.opacity);
}
define(Hcl, hcl$1, extend(Color, {
	brighter(k) {
		return new Hcl(this.h, this.c, this.l + K * (k == null ? 1 : k), this.opacity);
	},
	darker(k) {
		return new Hcl(this.h, this.c, this.l - K * (k == null ? 1 : k), this.opacity);
	},
	rgb() {
		return hcl2lab(this).rgb();
	}
}));
var A$1 = -.14861;
var B = 1.78277;
var C$1 = -.29227;
var D$1 = -.90649;
var E$1 = 1.97294;
var ED = E$1 * D$1;
var EB = E$1 * B;
var BC_DA = B * C$1 - D$1 * A$1;
function cubehelixConvert(o) {
	if (o instanceof Cubehelix) return new Cubehelix(o.h, o.s, o.l, o.opacity);
	if (!(o instanceof Rgb)) o = rgbConvert(o);
	var r = o.r / 255, g = o.g / 255, b = o.b / 255, l = (BC_DA * b + ED * r - EB * g) / (BC_DA + ED - EB), bl = b - l, k = (E$1 * (g - l) - C$1 * bl) / D$1, s = Math.sqrt(k * k + bl * bl) / (E$1 * l * (1 - l)), h = s ? Math.atan2(k, bl) * degrees$1 - 120 : NaN;
	return new Cubehelix(h < 0 ? h + 360 : h, s, l, o.opacity);
}
function cubehelix$1(h, s, l, opacity) {
	return arguments.length === 1 ? cubehelixConvert(h) : new Cubehelix(h, s, l, opacity == null ? 1 : opacity);
}
function Cubehelix(h, s, l, opacity) {
	this.h = +h;
	this.s = +s;
	this.l = +l;
	this.opacity = +opacity;
}
define(Cubehelix, cubehelix$1, extend(Color, {
	brighter(k) {
		k = k == null ? brighter : Math.pow(brighter, k);
		return new Cubehelix(this.h, this.s, this.l * k, this.opacity);
	},
	darker(k) {
		k = k == null ? darker : Math.pow(darker, k);
		return new Cubehelix(this.h, this.s, this.l * k, this.opacity);
	},
	rgb() {
		var h = isNaN(this.h) ? 0 : (this.h + 120) * radians, l = +this.l, a = isNaN(this.s) ? 0 : this.s * l * (1 - l), cosh = Math.cos(h), sinh = Math.sin(h);
		return new Rgb(255 * (l + a * (A$1 * cosh + B * sinh)), 255 * (l + a * (C$1 * cosh + D$1 * sinh)), 255 * (l + a * (E$1 * cosh)), this.opacity);
	}
}));
var constant$1 = (x) => () => x;
function linear(a, d) {
	return function(t) {
		return a + t * d;
	};
}
function exponential(a, b, y) {
	return a = Math.pow(a, y), b = Math.pow(b, y) - a, y = 1 / y, function(t) {
		return Math.pow(a + t * b, y);
	};
}
function hue$1(a, b) {
	var d = b - a;
	return d ? linear(a, d > 180 || d < -180 ? d - 360 * Math.round(d / 360) : d) : constant$1(isNaN(a) ? b : a);
}
function gamma(y) {
	return (y = +y) === 1 ? nogamma : function(a, b) {
		return b - a ? exponential(a, b, y) : constant$1(isNaN(a) ? b : a);
	};
}
function nogamma(a, b) {
	var d = b - a;
	return d ? linear(a, d) : constant$1(isNaN(a) ? b : a);
}
var rgb = (function rgbGamma(y) {
	var color = gamma(y);
	function rgb(start, end) {
		var r = color((start = rgb$1(start)).r, (end = rgb$1(end)).r), g = color(start.g, end.g), b = color(start.b, end.b), opacity = nogamma(start.opacity, end.opacity);
		return function(t) {
			start.r = r(t);
			start.g = g(t);
			start.b = b(t);
			start.opacity = opacity(t);
			return start + "";
		};
	}
	rgb.gamma = rgbGamma;
	return rgb;
})(1);
function numberArray(a, b) {
	if (!b) b = [];
	var n = a ? Math.min(b.length, a.length) : 0, c = b.slice(), i;
	return function(t) {
		for (i = 0; i < n; ++i) c[i] = a[i] * (1 - t) + b[i] * t;
		return c;
	};
}
function isNumberArray(x) {
	return ArrayBuffer.isView(x) && !(x instanceof DataView);
}
function genericArray(a, b) {
	var nb = b ? b.length : 0, na = a ? Math.min(nb, a.length) : 0, x = new Array(na), c = new Array(nb), i = 0;
	for (; i < na; ++i) x[i] = value(a[i], b[i]);
	for (; i < nb; ++i) c[i] = b[i];
	return function(t) {
		for (i = 0; i < na; ++i) c[i] = x[i](t);
		return c;
	};
}
function date(a, b) {
	var d = /* @__PURE__ */ new Date();
	return a = +a, b = +b, function(t) {
		return d.setTime(a * (1 - t) + b * t), d;
	};
}
function number(a, b) {
	return a = +a, b = +b, function(t) {
		return a * (1 - t) + b * t;
	};
}
function object(a, b) {
	var i = {}, c = {}, k;
	if (a === null || typeof a !== "object") a = {};
	if (b === null || typeof b !== "object") b = {};
	for (k in b) if (k in a) i[k] = value(a[k], b[k]);
	else c[k] = b[k];
	return function(t) {
		for (k in i) c[k] = i[k](t);
		return c;
	};
}
var reA = /[-+]?(?:\d+\.?\d*|\.?\d+)(?:[eE][-+]?\d+)?/g;
var reB = new RegExp(reA.source, "g");
function zero(b) {
	return function() {
		return b;
	};
}
function one(b) {
	return function(t) {
		return b(t) + "";
	};
}
function string(a, b) {
	var bi = reA.lastIndex = reB.lastIndex = 0, am, bm, bs, i = -1, s = [], q = [];
	a = a + "", b = b + "";
	while ((am = reA.exec(a)) && (bm = reB.exec(b))) {
		if ((bs = bm.index) > bi) {
			bs = b.slice(bi, bs);
			if (s[i]) s[i] += bs;
			else s[++i] = bs;
		}
		if ((am = am[0]) === (bm = bm[0])) {
			if (s[i]) s[i] += bm;
			else s[++i] = bm;
		} else {
			s[++i] = null;
			q.push({
				i,
				x: number(am, bm)
			});
		}
		bi = reB.lastIndex;
	}
	if (bi < b.length) {
		bs = b.slice(bi);
		if (s[i]) s[i] += bs;
		else s[++i] = bs;
	}
	return s.length < 2 ? q[0] ? one(q[0].x) : zero(b) : (b = q.length, function(t) {
		for (var i = 0, o; i < b; ++i) s[(o = q[i]).i] = o.x(t);
		return s.join("");
	});
}
function value(a, b) {
	var t = typeof b, c;
	return b == null || t === "boolean" ? constant$1(b) : (t === "number" ? number : t === "string" ? (c = color(b)) ? (b = c, rgb) : string : b instanceof color ? rgb : b instanceof Date ? date : isNumberArray(b) ? numberArray : Array.isArray(b) ? genericArray : typeof b.valueOf !== "function" && typeof b.toString !== "function" || isNaN(b) ? object : number)(a, b);
}
var degrees = 180 / Math.PI;
var identity$2 = {
	translateX: 0,
	translateY: 0,
	rotate: 0,
	skewX: 0,
	scaleX: 1,
	scaleY: 1
};
function decompose(a, b, c, d, e, f) {
	var scaleX, scaleY, skewX;
	if (scaleX = Math.sqrt(a * a + b * b)) a /= scaleX, b /= scaleX;
	if (skewX = a * c + b * d) c -= a * skewX, d -= b * skewX;
	if (scaleY = Math.sqrt(c * c + d * d)) c /= scaleY, d /= scaleY, skewX /= scaleY;
	if (a * d < b * c) a = -a, b = -b, skewX = -skewX, scaleX = -scaleX;
	return {
		translateX: e,
		translateY: f,
		rotate: Math.atan2(b, a) * degrees,
		skewX: Math.atan(skewX) * degrees,
		scaleX,
		scaleY
	};
}
var svgNode;
function parseCss(value) {
	const m = new (typeof DOMMatrix === "function" ? DOMMatrix : WebKitCSSMatrix)(value + "");
	return m.isIdentity ? identity$2 : decompose(m.a, m.b, m.c, m.d, m.e, m.f);
}
function parseSvg(value) {
	if (value == null) return identity$2;
	if (!svgNode) svgNode = document.createElementNS("http://www.w3.org/2000/svg", "g");
	svgNode.setAttribute("transform", value);
	if (!(value = svgNode.transform.baseVal.consolidate())) return identity$2;
	value = value.matrix;
	return decompose(value.a, value.b, value.c, value.d, value.e, value.f);
}
function interpolateTransform(parse, pxComma, pxParen, degParen) {
	function pop(s) {
		return s.length ? s.pop() + " " : "";
	}
	function translate(xa, ya, xb, yb, s, q) {
		if (xa !== xb || ya !== yb) {
			var i = s.push("translate(", null, pxComma, null, pxParen);
			q.push({
				i: i - 4,
				x: number(xa, xb)
			}, {
				i: i - 2,
				x: number(ya, yb)
			});
		} else if (xb || yb) s.push("translate(" + xb + pxComma + yb + pxParen);
	}
	function rotate(a, b, s, q) {
		if (a !== b) {
			if (a - b > 180) b += 360;
			else if (b - a > 180) a += 360;
			q.push({
				i: s.push(pop(s) + "rotate(", null, degParen) - 2,
				x: number(a, b)
			});
		} else if (b) s.push(pop(s) + "rotate(" + b + degParen);
	}
	function skewX(a, b, s, q) {
		if (a !== b) q.push({
			i: s.push(pop(s) + "skewX(", null, degParen) - 2,
			x: number(a, b)
		});
		else if (b) s.push(pop(s) + "skewX(" + b + degParen);
	}
	function scale(xa, ya, xb, yb, s, q) {
		if (xa !== xb || ya !== yb) {
			var i = s.push(pop(s) + "scale(", null, ",", null, ")");
			q.push({
				i: i - 4,
				x: number(xa, xb)
			}, {
				i: i - 2,
				x: number(ya, yb)
			});
		} else if (xb !== 1 || yb !== 1) s.push(pop(s) + "scale(" + xb + "," + yb + ")");
	}
	return function(a, b) {
		var s = [], q = [];
		a = parse(a), b = parse(b);
		translate(a.translateX, a.translateY, b.translateX, b.translateY, s, q);
		rotate(a.rotate, b.rotate, s, q);
		skewX(a.skewX, b.skewX, s, q);
		scale(a.scaleX, a.scaleY, b.scaleX, b.scaleY, s, q);
		a = b = null;
		return function(t) {
			var i = -1, n = q.length, o;
			while (++i < n) s[(o = q[i]).i] = o.x(t);
			return s.join("");
		};
	};
}
var interpolateTransformCss = interpolateTransform(parseCss, "px, ", "px)", "deg)");
var interpolateTransformSvg = interpolateTransform(parseSvg, ", ", ")", ")");
var epsilon2 = 1e-12;
function cosh(x) {
	return ((x = Math.exp(x)) + 1 / x) / 2;
}
function sinh(x) {
	return ((x = Math.exp(x)) - 1 / x) / 2;
}
function tanh(x) {
	return ((x = Math.exp(2 * x)) - 1) / (x + 1);
}
var zoom$1 = (function zoomRho(rho, rho2, rho4) {
	function zoom(p0, p1) {
		var ux0 = p0[0], uy0 = p0[1], w0 = p0[2], ux1 = p1[0], uy1 = p1[1], w1 = p1[2], dx = ux1 - ux0, dy = uy1 - uy0, d2 = dx * dx + dy * dy, i, S;
		if (d2 < epsilon2) {
			S = Math.log(w1 / w0) / rho;
			i = function(t) {
				return [
					ux0 + t * dx,
					uy0 + t * dy,
					w0 * Math.exp(rho * t * S)
				];
			};
		} else {
			var d1 = Math.sqrt(d2), b0 = (w1 * w1 - w0 * w0 + rho4 * d2) / (2 * w0 * rho2 * d1), b1 = (w1 * w1 - w0 * w0 - rho4 * d2) / (2 * w1 * rho2 * d1), r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0);
			S = (Math.log(Math.sqrt(b1 * b1 + 1) - b1) - r0) / rho;
			i = function(t) {
				var s = t * S, coshr0 = cosh(r0), u = w0 / (rho2 * d1) * (coshr0 * tanh(rho * s + r0) - sinh(r0));
				return [
					ux0 + u * dx,
					uy0 + u * dy,
					w0 * coshr0 / cosh(rho * s + r0)
				];
			};
		}
		i.duration = Math.abs(S) * 1e3 * rho / Math.SQRT2;
		return i;
	}
	zoom.rho = function(_) {
		var _1 = Math.max(.001, +_), _2 = _1 * _1;
		return zoomRho(_1, _2, _2 * _2);
	};
	return zoom;
})(Math.SQRT2, 2, 4);
function cubehelix(hue) {
	return (function cubehelixGamma(y) {
		y = +y;
		function cubehelix(start, end) {
			var h = hue((start = cubehelix$1(start)).h, (end = cubehelix$1(end)).h), s = nogamma(start.s, end.s), l = nogamma(start.l, end.l), opacity = nogamma(start.opacity, end.opacity);
			return function(t) {
				start.h = h(t);
				start.s = s(t);
				start.l = l(Math.pow(t, y));
				start.opacity = opacity(t);
				return start + "";
			};
		}
		cubehelix.gamma = cubehelixGamma;
		return cubehelix;
	})(1);
}
cubehelix(hue$1);
cubehelix(nogamma);
// node_modules/d3-timer/dist/d3-timer.mjs
var frame = 0;
var timeout$1 = 0;
var interval$1 = 0;
var pokeDelay = 1e3;
var taskHead;
var taskTail;
var clockLast = 0;
var clockNow = 0;
var clockSkew = 0;
var clock = typeof performance === "object" && performance.now ? performance : Date;
var setFrame = typeof window === "object" && window.requestAnimationFrame ? window.requestAnimationFrame.bind(window) : function(f) {
	setTimeout(f, 17);
};
function now() {
	return clockNow || (setFrame(clearNow), clockNow = clock.now() + clockSkew);
}
function clearNow() {
	clockNow = 0;
}
function Timer() {
	this._call = this._time = this._next = null;
}
Timer.prototype = timer.prototype = {
	constructor: Timer,
	restart: function(callback, delay, time) {
		if (typeof callback !== "function") throw new TypeError("callback is not a function");
		time = (time == null ? now() : +time) + (delay == null ? 0 : +delay);
		if (!this._next && taskTail !== this) {
			if (taskTail) taskTail._next = this;
			else taskHead = this;
			taskTail = this;
		}
		this._call = callback;
		this._time = time;
		sleep();
	},
	stop: function() {
		if (this._call) {
			this._call = null;
			this._time = 1e400;
			sleep();
		}
	}
};
function timer(callback, delay, time) {
	var t = new Timer();
	t.restart(callback, delay, time);
	return t;
}
function timerFlush() {
	now();
	++frame;
	var t = taskHead, e;
	while (t) {
		if ((e = clockNow - t._time) >= 0) t._call.call(void 0, e);
		t = t._next;
	}
	--frame;
}
function wake() {
	clockNow = (clockLast = clock.now()) + clockSkew;
	frame = timeout$1 = 0;
	try {
		timerFlush();
	} finally {
		frame = 0;
		nap();
		clockNow = 0;
	}
}
function poke() {
	var now = clock.now(), delay = now - clockLast;
	if (delay > pokeDelay) clockSkew -= delay, clockLast = now;
}
function nap() {
	var t0, t1 = taskHead, t2, time = 1e400;
	while (t1) if (t1._call) {
		if (time > t1._time) time = t1._time;
		t0 = t1, t1 = t1._next;
	} else {
		t2 = t1._next, t1._next = null;
		t1 = t0 ? t0._next = t2 : taskHead = t2;
	}
	taskTail = t0;
	sleep(time);
}
function sleep(time) {
	if (frame) return;
	if (timeout$1) timeout$1 = clearTimeout(timeout$1);
	if (time - clockNow > 24) {
		if (time < 1e400) timeout$1 = setTimeout(wake, Math.ceil(time - clock.now() - clockSkew) + 1);
		if (interval$1) interval$1 = clearInterval(interval$1);
	} else {
		if (!interval$1) clockLast = clock.now(), interval$1 = setInterval(poke, pokeDelay);
		frame = 1, setFrame(wake);
	}
}
function timeout(callback, delay, time) {
	var t = new Timer();
	delay = delay == null ? 0 : +delay;
	t.restart((elapsed) => {
		t.stop();
		callback(elapsed + delay);
	}, delay, time);
	return t;
}
// node_modules/d3-ease/dist/d3-ease.mjs
function cubicInOut(t) {
	return ((t *= 2) <= 1 ? t * t * t : (t -= 2) * t * t + 2) / 2;
}
var exponent = 3;
(function custom(e) {
	e = +e;
	function polyIn(t) {
		return Math.pow(t, e);
	}
	polyIn.exponent = custom;
	return polyIn;
})(exponent);
(function custom(e) {
	e = +e;
	function polyOut(t) {
		return 1 - Math.pow(1 - t, e);
	}
	polyOut.exponent = custom;
	return polyOut;
})(exponent);
(function custom(e) {
	e = +e;
	function polyInOut(t) {
		return ((t *= 2) <= 1 ? Math.pow(t, e) : 2 - Math.pow(2 - t, e)) / 2;
	}
	polyInOut.exponent = custom;
	return polyInOut;
})(exponent);
function tpmt(x) {
	return (Math.pow(2, -10 * x) - .0009765625) * 1.0009775171065494;
}
var b1 = 4 / 11;
1 / b1 / b1;
var overshoot = 1.70158;
(function custom(s) {
	s = +s;
	function backIn(t) {
		return (t = +t) * t * (s * (t - 1) + t);
	}
	backIn.overshoot = custom;
	return backIn;
})(overshoot);
(function custom(s) {
	s = +s;
	function backOut(t) {
		return --t * t * ((t + 1) * s + t) + 1;
	}
	backOut.overshoot = custom;
	return backOut;
})(overshoot);
(function custom(s) {
	s = +s;
	function backInOut(t) {
		return ((t *= 2) < 1 ? t * t * ((s + 1) * t - s) : (t -= 2) * t * ((s + 1) * t + s) + 2) / 2;
	}
	backInOut.overshoot = custom;
	return backInOut;
})(overshoot);
var tau = 2 * Math.PI;
var amplitude = 1;
var period = .3;
(function custom(a, p) {
	var s = Math.asin(1 / (a = Math.max(1, a))) * (p /= tau);
	function elasticIn(t) {
		return a * tpmt(- --t) * Math.sin((s - t) / p);
	}
	elasticIn.amplitude = function(a) {
		return custom(a, p * tau);
	};
	elasticIn.period = function(p) {
		return custom(a, p);
	};
	return elasticIn;
})(amplitude, period);
(function custom(a, p) {
	var s = Math.asin(1 / (a = Math.max(1, a))) * (p /= tau);
	function elasticOut(t) {
		return 1 - a * tpmt(t = +t) * Math.sin((t + s) / p);
	}
	elasticOut.amplitude = function(a) {
		return custom(a, p * tau);
	};
	elasticOut.period = function(p) {
		return custom(a, p);
	};
	return elasticOut;
})(amplitude, period);
(function custom(a, p) {
	var s = Math.asin(1 / (a = Math.max(1, a))) * (p /= tau);
	function elasticInOut(t) {
		return ((t = t * 2 - 1) < 0 ? a * tpmt(-t) * Math.sin((s - t) / p) : 2 - a * tpmt(t) * Math.sin((s + t) / p)) / 2;
	}
	elasticInOut.amplitude = function(a) {
		return custom(a, p * tau);
	};
	elasticInOut.period = function(p) {
		return custom(a, p);
	};
	return elasticInOut;
})(amplitude, period);
// node_modules/d3-transition/dist/d3-transition.mjs
var emptyOn = dispatch("start", "end", "cancel", "interrupt");
var emptyTween = [];
var CREATED = 0;
var SCHEDULED = 1;
var STARTING = 2;
var STARTED = 3;
var RUNNING = 4;
var ENDING = 5;
var ENDED = 6;
function schedule(node, name, id, index, group, timing) {
	var schedules = node.__transition;
	if (!schedules) node.__transition = {};
	else if (id in schedules) return;
	create(node, id, {
		name,
		index,
		group,
		on: emptyOn,
		tween: emptyTween,
		time: timing.time,
		delay: timing.delay,
		duration: timing.duration,
		ease: timing.ease,
		timer: null,
		state: CREATED
	});
}
function init(node, id) {
	var schedule = get(node, id);
	if (schedule.state > CREATED) throw new Error("too late; already scheduled");
	return schedule;
}
function set(node, id) {
	var schedule = get(node, id);
	if (schedule.state > STARTED) throw new Error("too late; already running");
	return schedule;
}
function get(node, id) {
	var schedule = node.__transition;
	if (!schedule || !(schedule = schedule[id])) throw new Error("transition not found");
	return schedule;
}
function create(node, id, self) {
	var schedules = node.__transition, tween;
	schedules[id] = self;
	self.timer = timer(schedule, 0, self.time);
	function schedule(elapsed) {
		self.state = SCHEDULED;
		self.timer.restart(start, self.delay, self.time);
		if (self.delay <= elapsed) start(elapsed - self.delay);
	}
	function start(elapsed) {
		var i, j, n, o;
		if (self.state !== SCHEDULED) return stop();
		for (i in schedules) {
			o = schedules[i];
			if (o.name !== self.name) continue;
			if (o.state === STARTED) return timeout(start);
			if (o.state === RUNNING) {
				o.state = ENDED;
				o.timer.stop();
				o.on.call("interrupt", node, node.__data__, o.index, o.group);
				delete schedules[i];
			} else if (+i < id) {
				o.state = ENDED;
				o.timer.stop();
				o.on.call("cancel", node, node.__data__, o.index, o.group);
				delete schedules[i];
			}
		}
		timeout(function() {
			if (self.state === STARTED) {
				self.state = RUNNING;
				self.timer.restart(tick, self.delay, self.time);
				tick(elapsed);
			}
		});
		self.state = STARTING;
		self.on.call("start", node, node.__data__, self.index, self.group);
		if (self.state !== STARTING) return;
		self.state = STARTED;
		tween = new Array(n = self.tween.length);
		for (i = 0, j = -1; i < n; ++i) if (o = self.tween[i].value.call(node, node.__data__, self.index, self.group)) tween[++j] = o;
		tween.length = j + 1;
	}
	function tick(elapsed) {
		var t = elapsed < self.duration ? self.ease.call(null, elapsed / self.duration) : (self.timer.restart(stop), self.state = ENDING, 1), i = -1, n = tween.length;
		while (++i < n) tween[i].call(node, t);
		if (self.state === ENDING) {
			self.on.call("end", node, node.__data__, self.index, self.group);
			stop();
		}
	}
	function stop() {
		self.state = ENDED;
		self.timer.stop();
		delete schedules[id];
		for (var i in schedules) return;
		delete node.__transition;
	}
}
function interrupt(node, name) {
	var schedules = node.__transition, schedule, active, empty = true, i;
	if (!schedules) return;
	name = name == null ? null : name + "";
	for (i in schedules) {
		if ((schedule = schedules[i]).name !== name) {
			empty = false;
			continue;
		}
		active = schedule.state > STARTING && schedule.state < ENDING;
		schedule.state = ENDED;
		schedule.timer.stop();
		schedule.on.call(active ? "interrupt" : "cancel", node, node.__data__, schedule.index, schedule.group);
		delete schedules[i];
	}
	if (empty) delete node.__transition;
}
function selection_interrupt(name) {
	return this.each(function() {
		interrupt(this, name);
	});
}
function tweenRemove(id, name) {
	var tween0, tween1;
	return function() {
		var schedule = set(this, id), tween = schedule.tween;
		if (tween !== tween0) {
			tween1 = tween0 = tween;
			for (var i = 0, n = tween1.length; i < n; ++i) if (tween1[i].name === name) {
				tween1 = tween1.slice();
				tween1.splice(i, 1);
				break;
			}
		}
		schedule.tween = tween1;
	};
}
function tweenFunction(id, name, value) {
	var tween0, tween1;
	if (typeof value !== "function") throw new Error();
	return function() {
		var schedule = set(this, id), tween = schedule.tween;
		if (tween !== tween0) {
			tween1 = (tween0 = tween).slice();
			for (var t = {
				name,
				value
			}, i = 0, n = tween1.length; i < n; ++i) if (tween1[i].name === name) {
				tween1[i] = t;
				break;
			}
			if (i === n) tween1.push(t);
		}
		schedule.tween = tween1;
	};
}
function transition_tween(name, value) {
	var id = this._id;
	name += "";
	if (arguments.length < 2) {
		var tween = get(this.node(), id).tween;
		for (var i = 0, n = tween.length, t; i < n; ++i) if ((t = tween[i]).name === name) return t.value;
		return null;
	}
	return this.each((value == null ? tweenRemove : tweenFunction)(id, name, value));
}
function tweenValue(transition, name, value) {
	var id = transition._id;
	transition.each(function() {
		var schedule = set(this, id);
		(schedule.value || (schedule.value = {}))[name] = value.apply(this, arguments);
	});
	return function(node) {
		return get(node, id).value[name];
	};
}
function interpolate(a, b) {
	var c;
	return (typeof b === "number" ? number : b instanceof color ? rgb : (c = color(b)) ? (b = c, rgb) : string)(a, b);
}
function attrRemove(name) {
	return function() {
		this.removeAttribute(name);
	};
}
function attrRemoveNS(fullname) {
	return function() {
		this.removeAttributeNS(fullname.space, fullname.local);
	};
}
function attrConstant(name, interpolate, value1) {
	var string00, string1 = value1 + "", interpolate0;
	return function() {
		var string0 = this.getAttribute(name);
		return string0 === string1 ? null : string0 === string00 ? interpolate0 : interpolate0 = interpolate(string00 = string0, value1);
	};
}
function attrConstantNS(fullname, interpolate, value1) {
	var string00, string1 = value1 + "", interpolate0;
	return function() {
		var string0 = this.getAttributeNS(fullname.space, fullname.local);
		return string0 === string1 ? null : string0 === string00 ? interpolate0 : interpolate0 = interpolate(string00 = string0, value1);
	};
}
function attrFunction(name, interpolate, value) {
	var string00, string10, interpolate0;
	return function() {
		var string0, value1 = value(this), string1;
		if (value1 == null) return void this.removeAttribute(name);
		string0 = this.getAttribute(name);
		string1 = value1 + "";
		return string0 === string1 ? null : string0 === string00 && string1 === string10 ? interpolate0 : (string10 = string1, interpolate0 = interpolate(string00 = string0, value1));
	};
}
function attrFunctionNS(fullname, interpolate, value) {
	var string00, string10, interpolate0;
	return function() {
		var string0, value1 = value(this), string1;
		if (value1 == null) return void this.removeAttributeNS(fullname.space, fullname.local);
		string0 = this.getAttributeNS(fullname.space, fullname.local);
		string1 = value1 + "";
		return string0 === string1 ? null : string0 === string00 && string1 === string10 ? interpolate0 : (string10 = string1, interpolate0 = interpolate(string00 = string0, value1));
	};
}
function transition_attr(name, value) {
	var fullname = namespace(name), i = fullname === "transform" ? interpolateTransformSvg : interpolate;
	return this.attrTween(name, typeof value === "function" ? (fullname.local ? attrFunctionNS : attrFunction)(fullname, i, tweenValue(this, "attr." + name, value)) : value == null ? (fullname.local ? attrRemoveNS : attrRemove)(fullname) : (fullname.local ? attrConstantNS : attrConstant)(fullname, i, value));
}
function attrInterpolate(name, i) {
	return function(t) {
		this.setAttribute(name, i.call(this, t));
	};
}
function attrInterpolateNS(fullname, i) {
	return function(t) {
		this.setAttributeNS(fullname.space, fullname.local, i.call(this, t));
	};
}
function attrTweenNS(fullname, value) {
	var t0, i0;
	function tween() {
		var i = value.apply(this, arguments);
		if (i !== i0) t0 = (i0 = i) && attrInterpolateNS(fullname, i);
		return t0;
	}
	tween._value = value;
	return tween;
}
function attrTween(name, value) {
	var t0, i0;
	function tween() {
		var i = value.apply(this, arguments);
		if (i !== i0) t0 = (i0 = i) && attrInterpolate(name, i);
		return t0;
	}
	tween._value = value;
	return tween;
}
function transition_attrTween(name, value) {
	var key = "attr." + name;
	if (arguments.length < 2) return (key = this.tween(key)) && key._value;
	if (value == null) return this.tween(key, null);
	if (typeof value !== "function") throw new Error();
	var fullname = namespace(name);
	return this.tween(key, (fullname.local ? attrTweenNS : attrTween)(fullname, value));
}
function delayFunction(id, value) {
	return function() {
		init(this, id).delay = +value.apply(this, arguments);
	};
}
function delayConstant(id, value) {
	return value = +value, function() {
		init(this, id).delay = value;
	};
}
function transition_delay(value) {
	var id = this._id;
	return arguments.length ? this.each((typeof value === "function" ? delayFunction : delayConstant)(id, value)) : get(this.node(), id).delay;
}
function durationFunction(id, value) {
	return function() {
		set(this, id).duration = +value.apply(this, arguments);
	};
}
function durationConstant(id, value) {
	return value = +value, function() {
		set(this, id).duration = value;
	};
}
function transition_duration(value) {
	var id = this._id;
	return arguments.length ? this.each((typeof value === "function" ? durationFunction : durationConstant)(id, value)) : get(this.node(), id).duration;
}
function easeConstant(id, value) {
	if (typeof value !== "function") throw new Error();
	return function() {
		set(this, id).ease = value;
	};
}
function transition_ease(value) {
	var id = this._id;
	return arguments.length ? this.each(easeConstant(id, value)) : get(this.node(), id).ease;
}
function easeVarying(id, value) {
	return function() {
		var v = value.apply(this, arguments);
		if (typeof v !== "function") throw new Error();
		set(this, id).ease = v;
	};
}
function transition_easeVarying(value) {
	if (typeof value !== "function") throw new Error();
	return this.each(easeVarying(this._id, value));
}
function transition_filter(match) {
	if (typeof match !== "function") match = matcher(match);
	for (var groups = this._groups, m = groups.length, subgroups = new Array(m), j = 0; j < m; ++j) for (var group = groups[j], n = group.length, subgroup = subgroups[j] = [], node, i = 0; i < n; ++i) if ((node = group[i]) && match.call(node, node.__data__, i, group)) subgroup.push(node);
	return new Transition(subgroups, this._parents, this._name, this._id);
}
function transition_merge(transition) {
	if (transition._id !== this._id) throw new Error();
	for (var groups0 = this._groups, groups1 = transition._groups, m0 = groups0.length, m1 = groups1.length, m = Math.min(m0, m1), merges = new Array(m0), j = 0; j < m; ++j) for (var group0 = groups0[j], group1 = groups1[j], n = group0.length, merge = merges[j] = new Array(n), node, i = 0; i < n; ++i) if (node = group0[i] || group1[i]) merge[i] = node;
	for (; j < m0; ++j) merges[j] = groups0[j];
	return new Transition(merges, this._parents, this._name, this._id);
}
function start(name) {
	return (name + "").trim().split(/^|\s+/).every(function(t) {
		var i = t.indexOf(".");
		if (i >= 0) t = t.slice(0, i);
		return !t || t === "start";
	});
}
function onFunction(id, name, listener) {
	var on0, on1, sit = start(name) ? init : set;
	return function() {
		var schedule = sit(this, id), on = schedule.on;
		if (on !== on0) (on1 = (on0 = on).copy()).on(name, listener);
		schedule.on = on1;
	};
}
function transition_on(name, listener) {
	var id = this._id;
	return arguments.length < 2 ? get(this.node(), id).on.on(name) : this.each(onFunction(id, name, listener));
}
function removeFunction(id) {
	return function() {
		var parent = this.parentNode;
		for (var i in this.__transition) if (+i !== id) return;
		if (parent) parent.removeChild(this);
	};
}
function transition_remove() {
	return this.on("end.remove", removeFunction(this._id));
}
function transition_select(select) {
	var name = this._name, id = this._id;
	if (typeof select !== "function") select = selector(select);
	for (var groups = this._groups, m = groups.length, subgroups = new Array(m), j = 0; j < m; ++j) for (var group = groups[j], n = group.length, subgroup = subgroups[j] = new Array(n), node, subnode, i = 0; i < n; ++i) if ((node = group[i]) && (subnode = select.call(node, node.__data__, i, group))) {
		if ("__data__" in node) subnode.__data__ = node.__data__;
		subgroup[i] = subnode;
		schedule(subgroup[i], name, id, i, subgroup, get(node, id));
	}
	return new Transition(subgroups, this._parents, name, id);
}
function transition_selectAll(select) {
	var name = this._name, id = this._id;
	if (typeof select !== "function") select = selectorAll(select);
	for (var groups = this._groups, m = groups.length, subgroups = [], parents = [], j = 0; j < m; ++j) for (var group = groups[j], n = group.length, node, i = 0; i < n; ++i) if (node = group[i]) {
		for (var children = select.call(node, node.__data__, i, group), child, inherit = get(node, id), k = 0, l = children.length; k < l; ++k) if (child = children[k]) schedule(child, name, id, k, children, inherit);
		subgroups.push(children);
		parents.push(node);
	}
	return new Transition(subgroups, parents, name, id);
}
var Selection = selection.prototype.constructor;
function transition_selection() {
	return new Selection(this._groups, this._parents);
}
function styleNull(name, interpolate) {
	var string00, string10, interpolate0;
	return function() {
		var string0 = styleValue(this, name), string1 = (this.style.removeProperty(name), styleValue(this, name));
		return string0 === string1 ? null : string0 === string00 && string1 === string10 ? interpolate0 : interpolate0 = interpolate(string00 = string0, string10 = string1);
	};
}
function styleRemove(name) {
	return function() {
		this.style.removeProperty(name);
	};
}
function styleConstant(name, interpolate, value1) {
	var string00, string1 = value1 + "", interpolate0;
	return function() {
		var string0 = styleValue(this, name);
		return string0 === string1 ? null : string0 === string00 ? interpolate0 : interpolate0 = interpolate(string00 = string0, value1);
	};
}
function styleFunction(name, interpolate, value) {
	var string00, string10, interpolate0;
	return function() {
		var string0 = styleValue(this, name), value1 = value(this), string1 = value1 + "";
		if (value1 == null) string1 = value1 = (this.style.removeProperty(name), styleValue(this, name));
		return string0 === string1 ? null : string0 === string00 && string1 === string10 ? interpolate0 : (string10 = string1, interpolate0 = interpolate(string00 = string0, value1));
	};
}
function styleMaybeRemove(id, name) {
	var on0, on1, listener0, key = "style." + name, event = "end." + key, remove;
	return function() {
		var schedule = set(this, id), on = schedule.on, listener = schedule.value[key] == null ? remove || (remove = styleRemove(name)) : void 0;
		if (on !== on0 || listener0 !== listener) (on1 = (on0 = on).copy()).on(event, listener0 = listener);
		schedule.on = on1;
	};
}
function transition_style(name, value, priority) {
	var i = (name += "") === "transform" ? interpolateTransformCss : interpolate;
	return value == null ? this.styleTween(name, styleNull(name, i)).on("end.style." + name, styleRemove(name)) : typeof value === "function" ? this.styleTween(name, styleFunction(name, i, tweenValue(this, "style." + name, value))).each(styleMaybeRemove(this._id, name)) : this.styleTween(name, styleConstant(name, i, value), priority).on("end.style." + name, null);
}
function styleInterpolate(name, i, priority) {
	return function(t) {
		this.style.setProperty(name, i.call(this, t), priority);
	};
}
function styleTween(name, value, priority) {
	var t, i0;
	function tween() {
		var i = value.apply(this, arguments);
		if (i !== i0) t = (i0 = i) && styleInterpolate(name, i, priority);
		return t;
	}
	tween._value = value;
	return tween;
}
function transition_styleTween(name, value, priority) {
	var key = "style." + (name += "");
	if (arguments.length < 2) return (key = this.tween(key)) && key._value;
	if (value == null) return this.tween(key, null);
	if (typeof value !== "function") throw new Error();
	return this.tween(key, styleTween(name, value, priority == null ? "" : priority));
}
function textConstant(value) {
	return function() {
		this.textContent = value;
	};
}
function textFunction(value) {
	return function() {
		var value1 = value(this);
		this.textContent = value1 == null ? "" : value1;
	};
}
function transition_text(value) {
	return this.tween("text", typeof value === "function" ? textFunction(tweenValue(this, "text", value)) : textConstant(value == null ? "" : value + ""));
}
function textInterpolate(i) {
	return function(t) {
		this.textContent = i.call(this, t);
	};
}
function textTween(value) {
	var t0, i0;
	function tween() {
		var i = value.apply(this, arguments);
		if (i !== i0) t0 = (i0 = i) && textInterpolate(i);
		return t0;
	}
	tween._value = value;
	return tween;
}
function transition_textTween(value) {
	var key = "text";
	if (arguments.length < 1) return (key = this.tween(key)) && key._value;
	if (value == null) return this.tween(key, null);
	if (typeof value !== "function") throw new Error();
	return this.tween(key, textTween(value));
}
function transition_transition() {
	var name = this._name, id0 = this._id, id1 = newId();
	for (var groups = this._groups, m = groups.length, j = 0; j < m; ++j) for (var group = groups[j], n = group.length, node, i = 0; i < n; ++i) if (node = group[i]) {
		var inherit = get(node, id0);
		schedule(node, name, id1, i, group, {
			time: inherit.time + inherit.delay + inherit.duration,
			delay: 0,
			duration: inherit.duration,
			ease: inherit.ease
		});
	}
	return new Transition(groups, this._parents, name, id1);
}
function transition_end() {
	var on0, on1, that = this, id = that._id, size = that.size();
	return new Promise(function(resolve, reject) {
		var cancel = { value: reject }, end = { value: function() {
			if (--size === 0) resolve();
		} };
		that.each(function() {
			var schedule = set(this, id), on = schedule.on;
			if (on !== on0) {
				on1 = (on0 = on).copy();
				on1._.cancel.push(cancel);
				on1._.interrupt.push(cancel);
				on1._.end.push(end);
			}
			schedule.on = on1;
		});
		if (size === 0) resolve();
	});
}
var id = 0;
function Transition(groups, parents, name, id) {
	this._groups = groups;
	this._parents = parents;
	this._name = name;
	this._id = id;
}
function transition(name) {
	return selection().transition(name);
}
function newId() {
	return ++id;
}
var selection_prototype = selection.prototype;
Transition.prototype = transition.prototype = {
	constructor: Transition,
	select: transition_select,
	selectAll: transition_selectAll,
	selectChild: selection_prototype.selectChild,
	selectChildren: selection_prototype.selectChildren,
	filter: transition_filter,
	merge: transition_merge,
	selection: transition_selection,
	transition: transition_transition,
	call: selection_prototype.call,
	nodes: selection_prototype.nodes,
	node: selection_prototype.node,
	size: selection_prototype.size,
	empty: selection_prototype.empty,
	each: selection_prototype.each,
	on: transition_on,
	attr: transition_attr,
	attrTween: transition_attrTween,
	style: transition_style,
	styleTween: transition_styleTween,
	text: transition_text,
	textTween: transition_textTween,
	remove: transition_remove,
	tween: transition_tween,
	delay: transition_delay,
	duration: transition_duration,
	ease: transition_ease,
	easeVarying: transition_easeVarying,
	end: transition_end,
	[Symbol.iterator]: selection_prototype[Symbol.iterator]
};
var defaultTiming = {
	time: null,
	delay: 0,
	duration: 250,
	ease: cubicInOut
};
function inherit(node, id) {
	var timing;
	while (!(timing = node.__transition) || !(timing = timing[id])) if (!(node = node.parentNode)) throw new Error(`transition ${id} not found`);
	return timing;
}
function selection_transition(name) {
	var id, timing;
	if (name instanceof Transition) id = name._id, name = name._name;
	else id = newId(), (timing = defaultTiming).time = now(), name = name == null ? null : name + "";
	for (var groups = this._groups, m = groups.length, j = 0; j < m; ++j) for (var group = groups[j], n = group.length, node, i = 0; i < n; ++i) if (node = group[i]) schedule(node, name, id, i, group, timing || inherit(node, id));
	return new Transition(groups, this._parents, name, id);
}
selection.prototype.interrupt = selection_interrupt;
selection.prototype.transition = selection_transition;
// node_modules/d3-zoom/dist/d3-zoom.mjs
var constant = (x) => () => x;
function ZoomEvent(type, { sourceEvent, target, transform, dispatch }) {
	Object.defineProperties(this, {
		type: {
			value: type,
			enumerable: true,
			configurable: true
		},
		sourceEvent: {
			value: sourceEvent,
			enumerable: true,
			configurable: true
		},
		target: {
			value: target,
			enumerable: true,
			configurable: true
		},
		transform: {
			value: transform,
			enumerable: true,
			configurable: true
		},
		_: { value: dispatch }
	});
}
function Transform(k, x, y) {
	this.k = k;
	this.x = x;
	this.y = y;
}
Transform.prototype = {
	constructor: Transform,
	scale: function(k) {
		return k === 1 ? this : new Transform(this.k * k, this.x, this.y);
	},
	translate: function(x, y) {
		return x === 0 & y === 0 ? this : new Transform(this.k, this.x + this.k * x, this.y + this.k * y);
	},
	apply: function(point) {
		return [point[0] * this.k + this.x, point[1] * this.k + this.y];
	},
	applyX: function(x) {
		return x * this.k + this.x;
	},
	applyY: function(y) {
		return y * this.k + this.y;
	},
	invert: function(location) {
		return [(location[0] - this.x) / this.k, (location[1] - this.y) / this.k];
	},
	invertX: function(x) {
		return (x - this.x) / this.k;
	},
	invertY: function(y) {
		return (y - this.y) / this.k;
	},
	rescaleX: function(x) {
		return x.copy().domain(x.range().map(this.invertX, this).map(x.invert, x));
	},
	rescaleY: function(y) {
		return y.copy().domain(y.range().map(this.invertY, this).map(y.invert, y));
	},
	toString: function() {
		return "translate(" + this.x + "," + this.y + ") scale(" + this.k + ")";
	}
};
var identity$1 = new Transform(1, 0, 0);
transform.prototype = Transform.prototype;
function transform(node) {
	while (!node.__zoom) if (!(node = node.parentNode)) return identity$1;
	return node.__zoom;
}
function nopropagation(event) {
	event.stopImmediatePropagation();
}
function noevent(event) {
	event.preventDefault();
	event.stopImmediatePropagation();
}
function defaultFilter(event) {
	return (!event.ctrlKey || event.type === "wheel") && !event.button;
}
function defaultExtent() {
	var e = this;
	if (e instanceof SVGElement) {
		e = e.ownerSVGElement || e;
		if (e.hasAttribute("viewBox")) {
			e = e.viewBox.baseVal;
			return [[e.x, e.y], [e.x + e.width, e.y + e.height]];
		}
		return [[0, 0], [e.width.baseVal.value, e.height.baseVal.value]];
	}
	return [[0, 0], [e.clientWidth, e.clientHeight]];
}
function defaultTransform() {
	return this.__zoom || identity$1;
}
function defaultWheelDelta(event) {
	return -event.deltaY * (event.deltaMode === 1 ? .05 : event.deltaMode ? 1 : .002) * (event.ctrlKey ? 10 : 1);
}
function defaultTouchable() {
	return navigator.maxTouchPoints || "ontouchstart" in this;
}
function defaultConstrain(transform, extent, translateExtent) {
	var dx0 = transform.invertX(extent[0][0]) - translateExtent[0][0], dx1 = transform.invertX(extent[1][0]) - translateExtent[1][0], dy0 = transform.invertY(extent[0][1]) - translateExtent[0][1], dy1 = transform.invertY(extent[1][1]) - translateExtent[1][1];
	return transform.translate(dx1 > dx0 ? (dx0 + dx1) / 2 : Math.min(0, dx0) || Math.max(0, dx1), dy1 > dy0 ? (dy0 + dy1) / 2 : Math.min(0, dy0) || Math.max(0, dy1));
}
function zoom() {
	var filter = defaultFilter, extent = defaultExtent, constrain = defaultConstrain, wheelDelta = defaultWheelDelta, touchable = defaultTouchable, scaleExtent = [0, 1e400], translateExtent = [[-1e400, -1e400], [1e400, 1e400]], duration = 250, interpolate = zoom$1, listeners = dispatch("start", "zoom", "end"), touchstarting, touchfirst, touchending, touchDelay = 500, wheelDelay = 150, clickDistance2 = 0, tapDistance = 10;
	function zoom(selection) {
		selection.property("__zoom", defaultTransform).on("wheel.zoom", wheeled, { passive: false }).on("mousedown.zoom", mousedowned).on("dblclick.zoom", dblclicked).filter(touchable).on("touchstart.zoom", touchstarted).on("touchmove.zoom", touchmoved).on("touchend.zoom touchcancel.zoom", touchended).style("-webkit-tap-highlight-color", "rgba(0,0,0,0)");
	}
	zoom.transform = function(collection, transform, point, event) {
		var selection = collection.selection ? collection.selection() : collection;
		selection.property("__zoom", defaultTransform);
		if (collection !== selection) schedule(collection, transform, point, event);
		else selection.interrupt().each(function() {
			gesture(this, arguments).event(event).start().zoom(null, typeof transform === "function" ? transform.apply(this, arguments) : transform).end();
		});
	};
	zoom.scaleBy = function(selection, k, p, event) {
		zoom.scaleTo(selection, function() {
			return this.__zoom.k * (typeof k === "function" ? k.apply(this, arguments) : k);
		}, p, event);
	};
	zoom.scaleTo = function(selection, k, p, event) {
		zoom.transform(selection, function() {
			var e = extent.apply(this, arguments), t0 = this.__zoom, p0 = p == null ? centroid(e) : typeof p === "function" ? p.apply(this, arguments) : p, p1 = t0.invert(p0), k1 = typeof k === "function" ? k.apply(this, arguments) : k;
			return constrain(translate(scale(t0, k1), p0, p1), e, translateExtent);
		}, p, event);
	};
	zoom.translateBy = function(selection, x, y, event) {
		zoom.transform(selection, function() {
			return constrain(this.__zoom.translate(typeof x === "function" ? x.apply(this, arguments) : x, typeof y === "function" ? y.apply(this, arguments) : y), extent.apply(this, arguments), translateExtent);
		}, null, event);
	};
	zoom.translateTo = function(selection, x, y, p, event) {
		zoom.transform(selection, function() {
			var e = extent.apply(this, arguments), t = this.__zoom, p0 = p == null ? centroid(e) : typeof p === "function" ? p.apply(this, arguments) : p;
			return constrain(identity$1.translate(p0[0], p0[1]).scale(t.k).translate(typeof x === "function" ? -x.apply(this, arguments) : -x, typeof y === "function" ? -y.apply(this, arguments) : -y), e, translateExtent);
		}, p, event);
	};
	function scale(transform, k) {
		k = Math.max(scaleExtent[0], Math.min(scaleExtent[1], k));
		return k === transform.k ? transform : new Transform(k, transform.x, transform.y);
	}
	function translate(transform, p0, p1) {
		var x = p0[0] - p1[0] * transform.k, y = p0[1] - p1[1] * transform.k;
		return x === transform.x && y === transform.y ? transform : new Transform(transform.k, x, y);
	}
	function centroid(extent) {
		return [(+extent[0][0] + +extent[1][0]) / 2, (+extent[0][1] + +extent[1][1]) / 2];
	}
	function schedule(transition, transform, point, event) {
		transition.on("start.zoom", function() {
			gesture(this, arguments).event(event).start();
		}).on("interrupt.zoom end.zoom", function() {
			gesture(this, arguments).event(event).end();
		}).tween("zoom", function() {
			var that = this, args = arguments, g = gesture(that, args).event(event), e = extent.apply(that, args), p = point == null ? centroid(e) : typeof point === "function" ? point.apply(that, args) : point, w = Math.max(e[1][0] - e[0][0], e[1][1] - e[0][1]), a = that.__zoom, b = typeof transform === "function" ? transform.apply(that, args) : transform, i = interpolate(a.invert(p).concat(w / a.k), b.invert(p).concat(w / b.k));
			return function(t) {
				if (t === 1) t = b;
				else {
					var l = i(t), k = w / l[2];
					t = new Transform(k, p[0] - l[0] * k, p[1] - l[1] * k);
				}
				g.zoom(null, t);
			};
		});
	}
	function gesture(that, args, clean) {
		return !clean && that.__zooming || new Gesture(that, args);
	}
	function Gesture(that, args) {
		this.that = that;
		this.args = args;
		this.active = 0;
		this.sourceEvent = null;
		this.extent = extent.apply(that, args);
		this.taps = 0;
	}
	Gesture.prototype = {
		event: function(event) {
			if (event) this.sourceEvent = event;
			return this;
		},
		start: function() {
			if (++this.active === 1) {
				this.that.__zooming = this;
				this.emit("start");
			}
			return this;
		},
		zoom: function(key, transform) {
			if (this.mouse && key !== "mouse") this.mouse[1] = transform.invert(this.mouse[0]);
			if (this.touch0 && key !== "touch") this.touch0[1] = transform.invert(this.touch0[0]);
			if (this.touch1 && key !== "touch") this.touch1[1] = transform.invert(this.touch1[0]);
			this.that.__zoom = transform;
			this.emit("zoom");
			return this;
		},
		end: function() {
			if (--this.active === 0) {
				delete this.that.__zooming;
				this.emit("end");
			}
			return this;
		},
		emit: function(type) {
			var d = select(this.that).datum();
			listeners.call(type, this.that, new ZoomEvent(type, {
				sourceEvent: this.sourceEvent,
				target: zoom,
				transform: this.that.__zoom,
				dispatch: listeners
			}), d);
		}
	};
	function wheeled(event, ...args) {
		if (!filter.apply(this, arguments)) return;
		var g = gesture(this, args).event(event), t = this.__zoom, k = Math.max(scaleExtent[0], Math.min(scaleExtent[1], t.k * Math.pow(2, wheelDelta.apply(this, arguments)))), p = pointer(event);
		if (g.wheel) {
			if (g.mouse[0][0] !== p[0] || g.mouse[0][1] !== p[1]) g.mouse[1] = t.invert(g.mouse[0] = p);
			clearTimeout(g.wheel);
		} else if (t.k === k) return;
		else {
			g.mouse = [p, t.invert(p)];
			interrupt(this);
			g.start();
		}
		noevent(event);
		g.wheel = setTimeout(wheelidled, wheelDelay);
		g.zoom("mouse", constrain(translate(scale(t, k), g.mouse[0], g.mouse[1]), g.extent, translateExtent));
		function wheelidled() {
			g.wheel = null;
			g.end();
		}
	}
	function mousedowned(event, ...args) {
		if (touchending || !filter.apply(this, arguments)) return;
		var currentTarget = event.currentTarget, g = gesture(this, args, true).event(event), v = select(event.view).on("mousemove.zoom", mousemoved, true).on("mouseup.zoom", mouseupped, true), p = pointer(event, currentTarget), x0 = event.clientX, y0 = event.clientY;
		nodrag(event.view);
		nopropagation(event);
		g.mouse = [p, this.__zoom.invert(p)];
		interrupt(this);
		g.start();
		function mousemoved(event) {
			noevent(event);
			if (!g.moved) {
				var dx = event.clientX - x0, dy = event.clientY - y0;
				g.moved = dx * dx + dy * dy > clickDistance2;
			}
			g.event(event).zoom("mouse", constrain(translate(g.that.__zoom, g.mouse[0] = pointer(event, currentTarget), g.mouse[1]), g.extent, translateExtent));
		}
		function mouseupped(event) {
			v.on("mousemove.zoom mouseup.zoom", null);
			yesdrag(event.view, g.moved);
			noevent(event);
			g.event(event).end();
		}
	}
	function dblclicked(event, ...args) {
		if (!filter.apply(this, arguments)) return;
		var t0 = this.__zoom, p0 = pointer(event.changedTouches ? event.changedTouches[0] : event, this), p1 = t0.invert(p0), k1 = t0.k * (event.shiftKey ? .5 : 2), t1 = constrain(translate(scale(t0, k1), p0, p1), extent.apply(this, args), translateExtent);
		noevent(event);
		if (duration > 0) select(this).transition().duration(duration).call(schedule, t1, p0, event);
		else select(this).call(zoom.transform, t1, p0, event);
	}
	function touchstarted(event, ...args) {
		if (!filter.apply(this, arguments)) return;
		var touches = event.touches, n = touches.length, g = gesture(this, args, event.changedTouches.length === n).event(event), started, i, t, p;
		nopropagation(event);
		for (i = 0; i < n; ++i) {
			t = touches[i], p = pointer(t, this);
			p = [
				p,
				this.__zoom.invert(p),
				t.identifier
			];
			if (!g.touch0) g.touch0 = p, started = true, g.taps = 1 + !!touchstarting;
			else if (!g.touch1 && g.touch0[2] !== p[2]) g.touch1 = p, g.taps = 0;
		}
		if (touchstarting) touchstarting = clearTimeout(touchstarting);
		if (started) {
			if (g.taps < 2) touchfirst = p[0], touchstarting = setTimeout(function() {
				touchstarting = null;
			}, touchDelay);
			interrupt(this);
			g.start();
		}
	}
	function touchmoved(event, ...args) {
		if (!this.__zooming) return;
		var g = gesture(this, args).event(event), touches = event.changedTouches, n = touches.length, i, t, p, l;
		noevent(event);
		for (i = 0; i < n; ++i) {
			t = touches[i], p = pointer(t, this);
			if (g.touch0 && g.touch0[2] === t.identifier) g.touch0[0] = p;
			else if (g.touch1 && g.touch1[2] === t.identifier) g.touch1[0] = p;
		}
		t = g.that.__zoom;
		if (g.touch1) {
			var p0 = g.touch0[0], l0 = g.touch0[1], p1 = g.touch1[0], l1 = g.touch1[1], dp = (dp = p1[0] - p0[0]) * dp + (dp = p1[1] - p0[1]) * dp, dl = (dl = l1[0] - l0[0]) * dl + (dl = l1[1] - l0[1]) * dl;
			t = scale(t, Math.sqrt(dp / dl));
			p = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
			l = [(l0[0] + l1[0]) / 2, (l0[1] + l1[1]) / 2];
		} else if (g.touch0) p = g.touch0[0], l = g.touch0[1];
		else return;
		g.zoom("touch", constrain(translate(t, p, l), g.extent, translateExtent));
	}
	function touchended(event, ...args) {
		if (!this.__zooming) return;
		var g = gesture(this, args).event(event), touches = event.changedTouches, n = touches.length, i, t;
		nopropagation(event);
		if (touchending) clearTimeout(touchending);
		touchending = setTimeout(function() {
			touchending = null;
		}, touchDelay);
		for (i = 0; i < n; ++i) {
			t = touches[i];
			if (g.touch0 && g.touch0[2] === t.identifier) delete g.touch0;
			else if (g.touch1 && g.touch1[2] === t.identifier) delete g.touch1;
		}
		if (g.touch1 && !g.touch0) g.touch0 = g.touch1, delete g.touch1;
		if (g.touch0) g.touch0[1] = this.__zoom.invert(g.touch0[0]);
		else {
			g.end();
			if (g.taps === 2) {
				t = pointer(t, this);
				if (Math.hypot(touchfirst[0] - t[0], touchfirst[1] - t[1]) < tapDistance) {
					var p = select(this).on("dblclick.zoom");
					if (p) p.apply(this, arguments);
				}
			}
		}
	}
	zoom.wheelDelta = function(_) {
		return arguments.length ? (wheelDelta = typeof _ === "function" ? _ : constant(+_), zoom) : wheelDelta;
	};
	zoom.filter = function(_) {
		return arguments.length ? (filter = typeof _ === "function" ? _ : constant(!!_), zoom) : filter;
	};
	zoom.touchable = function(_) {
		return arguments.length ? (touchable = typeof _ === "function" ? _ : constant(!!_), zoom) : touchable;
	};
	zoom.extent = function(_) {
		return arguments.length ? (extent = typeof _ === "function" ? _ : constant([[+_[0][0], +_[0][1]], [+_[1][0], +_[1][1]]]), zoom) : extent;
	};
	zoom.scaleExtent = function(_) {
		return arguments.length ? (scaleExtent[0] = +_[0], scaleExtent[1] = +_[1], zoom) : [scaleExtent[0], scaleExtent[1]];
	};
	zoom.translateExtent = function(_) {
		return arguments.length ? (translateExtent[0][0] = +_[0][0], translateExtent[1][0] = +_[1][0], translateExtent[0][1] = +_[0][1], translateExtent[1][1] = +_[1][1], zoom) : [[translateExtent[0][0], translateExtent[0][1]], [translateExtent[1][0], translateExtent[1][1]]];
	};
	zoom.constrain = function(_) {
		return arguments.length ? (constrain = _, zoom) : constrain;
	};
	zoom.duration = function(_) {
		return arguments.length ? (duration = +_, zoom) : duration;
	};
	zoom.interpolate = function(_) {
		return arguments.length ? (interpolate = _, zoom) : interpolate;
	};
	zoom.on = function() {
		var value = listeners.on.apply(listeners, arguments);
		return value === listeners ? zoom : value;
	};
	zoom.clickDistance = function(_) {
		return arguments.length ? (clickDistance2 = (_ = +_) * _, zoom) : Math.sqrt(clickDistance2);
	};
	zoom.tapDistance = function(_) {
		return arguments.length ? (tapDistance = +_, zoom) : tapDistance;
	};
	return zoom;
}
// node_modules/@xyflow/system/dist/index.js
var errorMessages = {
	error001: (lib = "react") => `Seems like you have not used ${lib === "svelte" ? "SvelteFlowProvider" : "ReactFlowProvider"} as an ancestor. Help: https://${lib}flow.dev/error#001`,
	error002: () => "It looks like you've created a new nodeTypes or edgeTypes object. If this wasn't on purpose please define the nodeTypes/edgeTypes outside of the component or memoize them.",
	error003: (nodeType) => `Node type "${nodeType}" not found. Using fallback type "default".`,
	error004: () => "The parent container needs a width and a height to render the graph.",
	error005: () => "Only child nodes can use a parent extent.",
	error006: () => "Can't create edge. An edge needs a source and a target.",
	error007: (id) => `The old edge with id=${id} does not exist.`,
	error009: (type) => `Marker type "${type}" doesn't exist.`,
	error008: (handleType, { id, sourceHandle, targetHandle }) => `Couldn't create edge for ${handleType} handle id: "${handleType === "source" ? sourceHandle : targetHandle}", edge id: ${id}.`,
	error010: () => "Handle: No node id found. Make sure to only use a Handle inside a custom Node.",
	error011: (edgeType) => `Edge type "${edgeType}" not found. Using fallback type "default".`,
	error012: (id) => `Node with id "${id}" does not exist, it may have been removed. This can happen when a node is deleted before the "onNodeClick" handler is called.`,
	error013: (lib = "react") => `It seems that you haven't loaded the styles. Please import '@xyflow/${lib}/dist/style.css' or base.css to make sure everything is working properly.`,
	error014: () => "useNodeConnections: No node ID found. Call useNodeConnections inside a custom Node or provide a node ID.",
	error015: () => "It seems that you are trying to drag a node that is not initialized. Please use onNodesChange as explained in the docs.",
	error016: (id) => `Edge with id "${id}" does not exist, it may have been removed. This can happen when an edge is deleted before the "onEdgeClick" handler is called.`
};
var infiniteExtent = [[Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY], [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY]];
var elementSelectionKeys = [
	"Enter",
	" ",
	"Escape"
];
var defaultAriaLabelConfig = {
	"node.a11yDescription.default": "Press enter or space to select a node. Press delete to remove it and escape to cancel.",
	"node.a11yDescription.keyboardDisabled": "Press enter or space to select a node. You can then use the arrow keys to move the node around. Press delete to remove it and escape to cancel.",
	"node.a11yDescription.ariaLiveMessage": ({ direction, x, y }) => `Moved selected node ${direction}. New position, x: ${x}, y: ${y}`,
	"edge.a11yDescription.default": "Press enter or space to select an edge. You can then press delete to remove it or escape to cancel.",
	"controls.ariaLabel": "Control Panel",
	"controls.zoomIn.ariaLabel": "Zoom In",
	"controls.zoomOut.ariaLabel": "Zoom Out",
	"controls.fitView.ariaLabel": "Fit View",
	"controls.interactive.ariaLabel": "Toggle Interactivity",
	"minimap.ariaLabel": "Mini Map",
	"handle.ariaLabel": "Handle"
};
/**
* The `ConnectionMode` is used to set the mode of connection between nodes.
* The `Strict` mode is the default one and only allows source to target edges.
* `Loose` mode allows source to source and target to target edges as well.
*
* @public
*/
var ConnectionMode = /* @__PURE__ */ function(ConnectionMode) {
	ConnectionMode["Strict"] = "strict";
	ConnectionMode["Loose"] = "loose";
	return ConnectionMode;
}({});
/**
* This enum is used to set the different modes of panning the viewport when the
* user scrolls. The `Free` mode allows the user to pan in any direction by scrolling
* with a device like a trackpad. The `Vertical` and `Horizontal` modes restrict
* scroll panning to only the vertical or horizontal axis, respectively.
*
* @public
*/
var PanOnScrollMode = /* @__PURE__ */ function(PanOnScrollMode) {
	PanOnScrollMode["Free"] = "free";
	PanOnScrollMode["Vertical"] = "vertical";
	PanOnScrollMode["Horizontal"] = "horizontal";
	return PanOnScrollMode;
}({});
var SelectionMode = /* @__PURE__ */ function(SelectionMode) {
	SelectionMode["Partial"] = "partial";
	SelectionMode["Full"] = "full";
	return SelectionMode;
}({});
var initialConnection = {
	inProgress: false,
	isValid: null,
	from: null,
	fromHandle: null,
	fromPosition: null,
	fromNode: null,
	to: null,
	toHandle: null,
	toPosition: null,
	toNode: null,
	pointer: null
};
/**
* If you set the `connectionLineType` prop on your [`<ReactFlow />`](/api-reference/react-flow#connection-connectionLineType)
*component, it will dictate the style of connection line rendered when creating
*new edges.
*
* @public
*
* @remarks If you choose to render a custom connection line component, this value will be
*passed to your component as part of its [`ConnectionLineComponentProps`](/api-reference/types/connection-line-component-props).
*/
var ConnectionLineType = /* @__PURE__ */ function(ConnectionLineType) {
	ConnectionLineType["Bezier"] = "default";
	ConnectionLineType["Straight"] = "straight";
	ConnectionLineType["Step"] = "step";
	ConnectionLineType["SmoothStep"] = "smoothstep";
	ConnectionLineType["SimpleBezier"] = "simplebezier";
	return ConnectionLineType;
}({});
/**
* Edges may optionally have a marker on either end. The MarkerType type enumerates
* the options available to you when configuring a given marker.
*
* @public
*/
var MarkerType = /* @__PURE__ */ function(MarkerType) {
	MarkerType["Arrow"] = "arrow";
	MarkerType["ArrowClosed"] = "arrowclosed";
	return MarkerType;
}({});
/**
* While [`PanelPosition`](/api-reference/types/panel-position) can be used to place a
* component in the corners of a container, the `Position` enum is less precise and used
* primarily in relation to edges and handles.
*
* @public
*/
var Position = /* @__PURE__ */ function(Position) {
	Position["Left"] = "left";
	Position["Top"] = "top";
	Position["Right"] = "right";
	Position["Bottom"] = "bottom";
	return Position;
}({});
var oppositePosition = {
	["left"]: "right",
	["right"]: "left",
	["top"]: "bottom",
	["bottom"]: "top"
};
/**
* Test whether an object is usable as an Edge
* @public
* @remarks In TypeScript this is a type guard that will narrow the type of whatever you pass in to Edge if it returns true
* @param element - The element to test
* @returns A boolean indicating whether the element is an Edge
*/
var isEdgeBase = (element) => !!element && typeof element === "object" && "id" in element && "source" in element && "target" in element;
/**
* Test whether an object is usable as a Node
* @public
* @remarks In TypeScript this is a type guard that will narrow the type of whatever you pass in to Node if it returns true
* @param element - The element to test
* @returns A boolean indicating whether the element is an Node
*/
var isNodeBase = (element) => !!element && typeof element === "object" && "id" in element && "position" in element && !("source" in element) && !("target" in element);
var isInternalNodeBase = (element) => !!element && typeof element === "object" && "id" in element && "internals" in element && !("source" in element) && !("target" in element);
var getNodePositionWithOrigin = (node, nodeOrigin = [0, 0]) => {
	const { width, height } = getNodeDimensions(node);
	const origin = node.origin ?? nodeOrigin;
	const offsetX = width * origin[0];
	const offsetY = height * origin[1];
	return {
		x: node.position.x - offsetX,
		y: node.position.y - offsetY
	};
};
/**
* Returns the bounding box that contains all the given nodes in an array. This can
* be useful when combined with [`getViewportForBounds`](/api-reference/utils/get-viewport-for-bounds)
* to calculate the correct transform to fit the given nodes in a viewport.
* @public
* @remarks Useful when combined with {@link getViewportForBounds} to calculate the correct transform to fit the given nodes in a viewport.
* @param nodes - Nodes to calculate the bounds for.
* @returns Bounding box enclosing all nodes.
*
* @remarks This function was previously called `getRectOfNodes`
*
* @example
* ```js
*import { getNodesBounds } from '@xyflow/react';
*
*const nodes = [
*  {
*    id: 'a',
*    position: { x: 0, y: 0 },
*    data: { label: 'a' },
*    width: 50,
*    height: 25,
*  },
*  {
*    id: 'b',
*    position: { x: 100, y: 100 },
*    data: { label: 'b' },
*    width: 50,
*    height: 25,
*  },
*];
*
*const bounds = getNodesBounds(nodes);
*```
*/
var getNodesBounds = (nodes, params = { nodeOrigin: [0, 0] }) => {
	if (nodes.length === 0) return {
		x: 0,
		y: 0,
		width: 0,
		height: 0
	};
	let hasNode = false;
	const box = nodes.reduce((currBox, nodeOrId) => {
		const isId = typeof nodeOrId === "string";
		let currentNode = !params.nodeLookup && !isId ? nodeOrId : void 0;
		if (params.nodeLookup) currentNode = isId ? params.nodeLookup.get(nodeOrId) : !isInternalNodeBase(nodeOrId) ? params.nodeLookup.get(nodeOrId.id) : nodeOrId;
		if (!currentNode) return currBox;
		hasNode = true;
		return getBoundsOfBoxes(currBox, nodeToBox(currentNode, params.nodeOrigin));
	}, {
		x: 1e400,
		y: 1e400,
		x2: -1e400,
		y2: -1e400
	});
	return hasNode ? boxToRect(box) : {
		x: 0,
		y: 0,
		width: 0,
		height: 0
	};
};
/**
* Determines a bounding box that contains all given nodes in an array
* @internal
*/
var getInternalNodesBounds = (nodeLookup, params = {}) => {
	let box = {
		x: 1e400,
		y: 1e400,
		x2: -1e400,
		y2: -1e400
	};
	let hasVisibleNodes = false;
	nodeLookup.forEach((node) => {
		if (params.filter === void 0 || params.filter(node)) {
			box = getBoundsOfBoxes(box, nodeToBox(node));
			hasVisibleNodes = true;
		}
	});
	return hasVisibleNodes ? boxToRect(box) : {
		x: 0,
		y: 0,
		width: 0,
		height: 0
	};
};
var getNodesInside = (nodes, rect, [tx, ty, tScale] = [
	0,
	0,
	1
], partially = false, excludeNonSelectableNodes = false) => {
	const paneX = (rect.x - tx) / tScale;
	const paneY = (rect.y - ty) / tScale;
	const paneWidth = rect.width / tScale;
	const paneHeight = rect.height / tScale;
	const visibleNodes = [];
	for (const node of nodes.values()) {
		const { measured, selectable = true, hidden = false } = node;
		if (excludeNonSelectableNodes && !selectable || hidden) continue;
		const width = measured.width ?? node.width ?? node.initialWidth ?? 0;
		const height = measured.height ?? node.height ?? node.initialHeight ?? 0;
		const { x, y } = node.internals.positionAbsolute;
		const overlappingArea = getRectsOverlappingArea(paneX, paneY, paneWidth, paneHeight, x, y, width, height);
		const area = width * height;
		const partiallyVisible = partially && overlappingArea > 0;
		if (!node.internals.handleBounds || partiallyVisible || overlappingArea >= area || node.dragging) visibleNodes.push(node);
	}
	return visibleNodes;
};
function getFitViewNodes(nodeLookup, options) {
	const fitViewNodes = /* @__PURE__ */ new Map();
	const optionNodeIds = options?.nodes ? new Set(options.nodes.map((node) => node.id)) : null;
	nodeLookup.forEach((n) => {
		let isVisible;
		if (options?.includeHiddenNodes) {
			const { width, height } = getNodeDimensions(n);
			isVisible = width > 0 && height > 0;
		} else isVisible = Boolean(n.measured.width && n.measured.height && !n.hidden);
		if (isVisible && (!optionNodeIds || optionNodeIds.has(n.id))) fitViewNodes.set(n.id, n);
	});
	return fitViewNodes;
}
async function fitViewport({ nodes, width, height, panZoom, minZoom, maxZoom }, options) {
	if (nodes.size === 0) return true;
	const nodesToFit = getFitViewNodes(nodes, options);
	if (nodesToFit.size === 0) return true;
	const viewport = getViewportForBounds(getInternalNodesBounds(nodesToFit), width, height, options?.minZoom ?? minZoom, options?.maxZoom ?? maxZoom, options?.padding ?? "5%");
	return panZoom.setViewport(viewport, {
		duration: options?.duration,
		ease: options?.ease,
		interpolate: options?.interpolate
	});
}
/**
* This function calculates the next position of a node, taking into account the node's extent, parent node, and origin.
*
* @internal
* @returns position, positionAbsolute
*/
function calculateNodePosition({ nodeId, nextPosition, nodeLookup, nodeOrigin = [0, 0], nodeExtent, onError }) {
	const node = nodeLookup.get(nodeId);
	const parentNode = node.parentId ? nodeLookup.get(node.parentId) : void 0;
	const { x: parentX, y: parentY } = parentNode ? parentNode.internals.positionAbsolute : {
		x: 0,
		y: 0
	};
	const origin = node.origin ?? nodeOrigin;
	let extent = node.extent || nodeExtent;
	if (node.extent === "parent" && !node.expandParent) {
		if (!parentNode) onError?.("005", errorMessages["error005"]());
		else {
			const { width: parentWidth, height: parentHeight } = getNodeDimensions(parentNode);
			if (parentWidth && parentHeight) extent = [[parentX, parentY], [parentX + parentWidth, parentY + parentHeight]];
		}
	} else if (parentNode && isCoordinateExtent(node.extent)) extent = [[node.extent[0][0] + parentX, node.extent[0][1] + parentY], [node.extent[1][0] + parentX, node.extent[1][1] + parentY]];
	const positionAbsolute = isCoordinateExtent(extent) ? clampPosition(nextPosition, extent, node.measured) : nextPosition;
	if (node.measured.width === void 0 || node.measured.height === void 0) onError?.("015", errorMessages["error015"]());
	return {
		position: {
			x: positionAbsolute.x - parentX + (node.measured.width ?? 0) * origin[0],
			y: positionAbsolute.y - parentY + (node.measured.height ?? 0) * origin[1]
		},
		positionAbsolute
	};
}
/**
* Pass in nodes & edges to delete, get arrays of nodes and edges that actually can be deleted
* @internal
* @param param.nodesToRemove - The nodes to remove
* @param param.edgesToRemove - The edges to remove
* @param param.nodes - All nodes
* @param param.edges - All edges
* @param param.onBeforeDelete - Callback to check which nodes and edges can be deleted
* @returns nodes: nodes that can be deleted, edges: edges that can be deleted
*/
async function getElementsToRemove({ nodesToRemove = [], edgesToRemove = [], nodes, edges, onBeforeDelete }) {
	const nodeIds = new Set(nodesToRemove.map((node) => node.id));
	const matchingNodeMap = /* @__PURE__ */ new Map();
	const children = /* @__PURE__ */ new Map();
	for (const node of nodes) {
		if (node.deletable === false) continue;
		if (nodeIds.has(node.id)) matchingNodeMap.set(node.id, node);
		if (node.parentId) {
			const siblings = children.get(node.parentId) ?? [];
			siblings.push(node);
			children.set(node.parentId, siblings);
		}
	}
	const queue = [...matchingNodeMap.keys()];
	for (let index = 0; index < queue.length; index++) for (const child of children.get(queue[index]) ?? []) if (!matchingNodeMap.has(child.id)) {
		matchingNodeMap.set(child.id, child);
		queue.push(child.id);
	}
	const edgeIds = new Set(edgesToRemove.map((edge) => edge.id));
	const matchingEdgeMap = /* @__PURE__ */ new Map();
	for (const edge of edges) if (edge.deletable !== false && (matchingNodeMap.has(edge.source) || matchingNodeMap.has(edge.target))) matchingEdgeMap.set(edge.id, edge);
	for (const edge of edges) if (edge.deletable !== false && edgeIds.has(edge.id) && !matchingEdgeMap.has(edge.id)) matchingEdgeMap.set(edge.id, edge);
	const matchingNodes = nodes.filter((node) => matchingNodeMap.has(node.id));
	const matchingEdges = Array.from(matchingEdgeMap.values());
	if (!onBeforeDelete) return {
		edges: matchingEdges,
		nodes: matchingNodes
	};
	const onBeforeDeleteResult = await onBeforeDelete({
		nodes: matchingNodes,
		edges: matchingEdges
	});
	if (typeof onBeforeDeleteResult === "boolean") return onBeforeDeleteResult ? {
		edges: matchingEdges,
		nodes: matchingNodes
	} : {
		edges: [],
		nodes: []
	};
	return onBeforeDeleteResult;
}
var clamp$1 = (val, min = 0, max = 1) => Math.min(Math.max(val, min), max);
var clampPosition = (position = {
	x: 0,
	y: 0
}, extent, dimensions) => ({
	x: clamp$1(position.x, extent[0][0], extent[1][0] - (dimensions?.width ?? 0)),
	y: clamp$1(position.y, extent[0][1], extent[1][1] - (dimensions?.height ?? 0))
});
function clampPositionToParent(childPosition, childDimensions, parent) {
	const { width: parentWidth, height: parentHeight } = getNodeDimensions(parent);
	const { x: parentX, y: parentY } = parent.internals.positionAbsolute;
	return clampPosition(childPosition, [[parentX, parentY], [parentX + parentWidth, parentY + parentHeight]], childDimensions);
}
/**
* Calculates the velocity of panning when the mouse is close to the edge of the canvas
* @internal
* @param value - One dimensional poition of the mouse (x or y)
* @param min - Minimal position on canvas before panning starts
* @param max - Maximal position on canvas before panning starts
* @returns - A number between 0 and 1 that represents the velocity of panning
*/
var calcAutoPanVelocity = (value, min, max) => {
	if (value < min) return clamp$1(Math.abs(value - min), 1, min) / min;
	else if (value > max) return -clamp$1(Math.abs(value - max), 1, min) / min;
	return 0;
};
var calcAutoPan = (pos, bounds, speed = 15, distance = 40) => {
	return [calcAutoPanVelocity(pos.x, distance, bounds.width - distance) * speed, calcAutoPanVelocity(pos.y, distance, bounds.height - distance) * speed];
};
var getBoundsOfBoxes = (box1, box2) => ({
	x: Math.min(box1.x, box2.x),
	y: Math.min(box1.y, box2.y),
	x2: Math.max(box1.x2, box2.x2),
	y2: Math.max(box1.y2, box2.y2)
});
var rectToBox = ({ x, y, width, height }) => ({
	x,
	y,
	x2: x + width,
	y2: y + height
});
var boxToRect = ({ x, y, x2, y2 }) => ({
	x,
	y,
	width: x2 - x,
	height: y2 - y
});
var nodeToRect = (node, nodeOrigin = [0, 0]) => {
	const { x, y } = isInternalNodeBase(node) ? node.internals.positionAbsolute : getNodePositionWithOrigin(node, nodeOrigin);
	return {
		x,
		y,
		width: node.measured?.width ?? node.width ?? node.initialWidth ?? 0,
		height: node.measured?.height ?? node.height ?? node.initialHeight ?? 0
	};
};
var nodeToBox = (node, nodeOrigin = [0, 0]) => {
	const { x, y } = isInternalNodeBase(node) ? node.internals.positionAbsolute : getNodePositionWithOrigin(node, nodeOrigin);
	return {
		x,
		y,
		x2: x + (node.measured?.width ?? node.width ?? node.initialWidth ?? 0),
		y2: y + (node.measured?.height ?? node.height ?? node.initialHeight ?? 0)
	};
};
var getBoundsOfRects = (rect1, rect2) => boxToRect(getBoundsOfBoxes(rectToBox(rect1), rectToBox(rect2)));
var getRectsOverlappingArea = (aX, aY, aWidth, aHeight, bX, bY, bWidth, bHeight) => {
	const xOverlap = Math.max(0, Math.min(aX + aWidth, bX + bWidth) - Math.max(aX, bX));
	const yOverlap = Math.max(0, Math.min(aY + aHeight, bY + bHeight) - Math.max(aY, bY));
	return Math.ceil(xOverlap * yOverlap);
};
var getOverlappingArea = (rectA, rectB) => getRectsOverlappingArea(rectA.x, rectA.y, rectA.width, rectA.height, rectB.x, rectB.y, rectB.width, rectB.height);
var isRectObject = (obj) => {
	if (typeof obj !== "object" || obj === null) return false;
	const rect = obj;
	return isNumeric(rect.width) && isNumeric(rect.height) && isNumeric(rect.x) && isNumeric(rect.y);
};
var isNumeric = (n) => typeof n === "number" && !isNaN(n) && isFinite(n);
var createDevWarn = (lib, helpUrl) => (id, message) => {};
var snapPosition = (position, snapGrid = [1, 1]) => {
	return {
		x: snapGrid[0] * Math.round(position.x / snapGrid[0]),
		y: snapGrid[1] * Math.round(position.y / snapGrid[1])
	};
};
var pointToRendererPoint = ({ x, y }, [tx, ty, tScale], snapToGrid = false, snapGrid = [1, 1]) => {
	const position = {
		x: (x - tx) / tScale,
		y: (y - ty) / tScale
	};
	return snapToGrid ? snapPosition(position, snapGrid) : position;
};
var rendererPointToPoint = ({ x, y }, [tx, ty, tScale]) => {
	return {
		x: x * tScale + tx,
		y: y * tScale + ty
	};
};
/**
* Parses a single padding value to a number
* @internal
* @param padding - Padding to parse
* @param viewport - Width or height of the viewport
* @returns The padding in pixels
*/
function parsePadding(padding, viewport) {
	if (typeof padding === "number") return Math.floor(padding);
	if (typeof padding === "string" && padding.endsWith("px")) {
		const paddingValue = parseFloat(padding);
		if (!Number.isNaN(paddingValue)) return Math.floor(paddingValue);
	}
	if (typeof padding === "string" && padding.endsWith("%")) {
		const paddingValue = parseFloat(padding);
		if (!Number.isNaN(paddingValue)) return Math.floor(viewport * paddingValue * .01);
	}
	console.error(`The padding value "${padding}" is invalid. Please provide a number or a string with a valid unit (px or %).`);
	return 0;
}
/**
* Parses the paddings to an object with top, right, bottom, left, x and y paddings
* @internal
* @param padding - Padding to parse
* @param width - Width of the viewport
* @param height - Height of the viewport
* @returns An object with the paddings in pixels
*/
function parsePaddings(padding, width, height) {
	if (typeof padding === "string" || typeof padding === "number") {
		const paddingY = parsePadding(padding, height);
		const paddingX = parsePadding(padding, width);
		return {
			top: paddingY,
			right: paddingX,
			bottom: paddingY,
			left: paddingX,
			x: paddingX * 2,
			y: paddingY * 2
		};
	}
	if (typeof padding === "object") {
		const top = parsePadding(padding.top ?? padding.y ?? 0, height);
		const bottom = parsePadding(padding.bottom ?? padding.y ?? 0, height);
		const left = parsePadding(padding.left ?? padding.x ?? 0, width);
		const right = parsePadding(padding.right ?? padding.x ?? 0, width);
		return {
			top,
			right,
			bottom,
			left,
			x: left + right,
			y: top + bottom
		};
	}
	return {
		top: 0,
		right: 0,
		bottom: 0,
		left: 0,
		x: 0,
		y: 0
	};
}
/**
* Calculates the resulting paddings if the new viewport is applied
* @internal
* @param bounds - Bounds to fit inside viewport
* @param x - X position of the viewport
* @param y - Y position of the viewport
* @param zoom - Zoom level of the viewport
* @param width - Width of the viewport
* @param height - Height of the viewport
* @returns An object with the minimum padding required to fit the bounds inside the viewport
*/
function calculateAppliedPaddings(bounds, x, y, zoom, width, height) {
	const { x: left, y: top } = rendererPointToPoint(bounds, [
		x,
		y,
		zoom
	]);
	const { x: boundRight, y: boundBottom } = rendererPointToPoint({
		x: bounds.x + bounds.width,
		y: bounds.y + bounds.height
	}, [
		x,
		y,
		zoom
	]);
	const right = width - boundRight;
	const bottom = height - boundBottom;
	return {
		left: Math.floor(left),
		top: Math.floor(top),
		right: Math.floor(right),
		bottom: Math.floor(bottom)
	};
}
/**
* Returns a viewport that encloses the given bounds with padding.
* @public
* @remarks You can determine bounds of nodes with {@link getNodesBounds} and {@link getBoundsOfRects}
* @param bounds - Bounds to fit inside viewport.
* @param width - Width of the viewport.
* @param height  - Height of the viewport.
* @param minZoom - Minimum zoom level of the resulting viewport.
* @param maxZoom - Maximum zoom level of the resulting viewport.
* @param padding - Padding around the bounds.
* @returns A transformed {@link Viewport} that encloses the given bounds which you can pass to e.g. {@link setViewport}.
* @example
* const { x, y, zoom } = getViewportForBounds(
* { x: 0, y: 0, width: 100, height: 100},
* 1200, 800, 0.5, 2);
*/
var getViewportForBounds = (bounds, width, height, minZoom = 0, maxZoom = 1e400, padding = 0) => {
	const p = parsePaddings(padding, width, height);
	const xZoom = (width - p.x) / bounds.width;
	const yZoom = (height - p.y) / bounds.height;
	const clampedZoom = clamp$1(Math.min(xZoom, yZoom), minZoom, maxZoom);
	const boundsCenterX = bounds.x + bounds.width / 2;
	const boundsCenterY = bounds.y + bounds.height / 2;
	const x = width / 2 - boundsCenterX * clampedZoom;
	const y = height / 2 - boundsCenterY * clampedZoom;
	const newPadding = calculateAppliedPaddings(bounds, x, y, clampedZoom, width, height);
	const offset = {
		left: Math.min(newPadding.left - p.left, 0),
		top: Math.min(newPadding.top - p.top, 0),
		right: Math.min(newPadding.right - p.right, 0),
		bottom: Math.min(newPadding.bottom - p.bottom, 0)
	};
	return {
		x: x - offset.left + offset.right,
		y: y - offset.top + offset.bottom,
		zoom: clampedZoom
	};
};
var isMacOs = () => typeof navigator !== "undefined" && navigator?.userAgent?.indexOf("Mac") >= 0;
function isCoordinateExtent(extent) {
	return extent !== void 0 && extent !== null && extent !== "parent";
}
function getNodeDimensions(node) {
	return {
		width: node.measured?.width ?? node.width ?? node.initialWidth ?? 0,
		height: node.measured?.height ?? node.height ?? node.initialHeight ?? 0
	};
}
function nodeHasDimensions(node) {
	return (node.measured?.width ?? node.width ?? node.initialWidth) !== void 0 && (node.measured?.height ?? node.height ?? node.initialHeight) !== void 0;
}
/**
* Convert child position to absolute position
*
* @internal
* @param position
* @param parentId
* @param nodeLookup
* @param nodeOrigin
* @returns an internal node with an absolute position
*/
function evaluateAbsolutePosition(position, dimensions = {
	width: 0,
	height: 0
}, parentId, nodeLookup, nodeOrigin) {
	const positionAbsolute = { ...position };
	const parent = nodeLookup.get(parentId);
	if (parent) {
		const origin = parent.origin || nodeOrigin;
		positionAbsolute.x += parent.internals.positionAbsolute.x - (dimensions.width ?? 0) * origin[0];
		positionAbsolute.y += parent.internals.positionAbsolute.y - (dimensions.height ?? 0) * origin[1];
	}
	return positionAbsolute;
}
function areSetsEqual(a, b) {
	if (a.size !== b.size) return false;
	for (const item of a) if (!b.has(item)) return false;
	return true;
}
/**
* Polyfill for Promise.withResolvers until we can use it in all browsers
* @internal
*/
function withResolvers() {
	let resolve;
	let reject;
	return {
		promise: new Promise((res, rej) => {
			resolve = res;
			reject = rej;
		}),
		resolve,
		reject
	};
}
function mergeAriaLabelConfig(partial) {
	return {
		...defaultAriaLabelConfig,
		...partial || {}
	};
}
/**
* Returns the key under which the connections of a node are stored in the connection lookup.
* Without a handle type, the key covers all connections of the node. A handle id is only used
* together with a handle type, because handle ids are only unique per handle type.
*
* @internal
*/
function getConnectionLookupKey(nodeId, handleType, handleId) {
	if (!handleType) return nodeId;
	return handleId ? `${nodeId}-${handleType}-${handleId}` : `${nodeId}-${handleType}`;
}
/**
* Returns the connections of a node, optionally filtered by handle type and handle id.
*
* @internal
*/
function getConnectionsFromLookup(connectionLookup, { nodeId, type, handleId }) {
	return Array.from(connectionLookup.get(getConnectionLookupKey(nodeId, type, handleId))?.values() ?? []);
}
function getConnectionStatus(isValid) {
	return isValid === null ? null : isValid ? "valid" : "invalid";
}
function isPointerEvent(event) {
	return event instanceof MouseEvent || isTouchEvent(event);
}
function isWheelEvent(event) {
	return event instanceof WheelEvent;
}
function isTouchEvent(event) {
	return typeof TouchEvent !== "undefined" && event instanceof TouchEvent;
}
function isMouseEvent(event) {
	return event instanceof MouseEvent;
}
function getTouchPoint(event) {
	if (isTouchEvent(event)) {
		const touch = event.touches[0] ?? event.changedTouches[0];
		return [touch?.clientX ?? 0, touch?.clientY ?? 0];
	}
	return [event.clientX, event.clientY];
}
function getPointerPosition(event, { snapGrid = [0, 0], snapToGrid = false, transform, containerBounds }) {
	const { x, y } = getEventPosition(event);
	const pointerPos = pointToRendererPoint({
		x: x - (containerBounds?.left ?? 0),
		y: y - (containerBounds?.top ?? 0)
	}, transform);
	const { x: xSnapped, y: ySnapped } = snapToGrid ? snapPosition(pointerPos, snapGrid) : pointerPos;
	return {
		xSnapped,
		ySnapped,
		...pointerPos
	};
}
var getDimensions = (node) => ({
	width: node.offsetWidth,
	height: node.offsetHeight
});
var getHostForElement = (element) => element?.getRootNode?.() || window?.document;
var inputTags = [
	"INPUT",
	"SELECT",
	"TEXTAREA"
];
function isInputDOMNode(event) {
	const target = event.composedPath?.()?.[0] || event.target;
	if (target?.nodeType !== 1) return false;
	return inputTags.includes(target.nodeName) || target.hasAttribute("contenteditable") || !!target.closest(".nokey");
}
var getEventPosition = (event, bounds) => {
	const isMouse = isMouseEvent(event);
	const evtX = isMouse ? event.clientX : event.touches?.[0].clientX;
	const evtY = isMouse ? event.clientY : event.touches?.[0].clientY;
	return {
		x: evtX - (bounds?.left ?? 0),
		y: evtY - (bounds?.top ?? 0)
	};
};
var getHandleBounds = (type, nodeElement, nodeBounds, zoom, nodeId) => {
	const handles = nodeElement.querySelectorAll(`.${type}`);
	if (!handles || !handles.length) return null;
	return Array.from(handles).map((handle) => {
		const handleBounds = handle.getBoundingClientRect();
		return {
			id: handle.getAttribute("data-handleid"),
			type,
			nodeId,
			position: handle.getAttribute("data-handlepos"),
			x: (handleBounds.left - nodeBounds.left) / zoom,
			y: (handleBounds.top - nodeBounds.top) / zoom,
			...getDimensions(handle)
		};
	});
};
function getBezierEdgeCenter({ sourceX, sourceY, targetX, targetY, sourceControlX, sourceControlY, targetControlX, targetControlY }) {
	const centerX = sourceX * .125 + sourceControlX * .375 + targetControlX * .375 + targetX * .125;
	const centerY = sourceY * .125 + sourceControlY * .375 + targetControlY * .375 + targetY * .125;
	return [
		centerX,
		centerY,
		Math.abs(centerX - sourceX),
		Math.abs(centerY - sourceY)
	];
}
function calculateControlOffset(distance, curvature) {
	if (distance >= 0) return .5 * distance;
	return curvature * 25 * Math.sqrt(-distance);
}
function getControlWithCurvature({ pos, x1, y1, x2, y2, c }) {
	switch (pos) {
		case "left": return [x1 - calculateControlOffset(x1 - x2, c), y1];
		case "right": return [x1 + calculateControlOffset(x2 - x1, c), y1];
		case "top": return [x1, y1 - calculateControlOffset(y1 - y2, c)];
		case "bottom": return [x1, y1 + calculateControlOffset(y2 - y1, c)];
	}
}
/**
* The `getBezierPath` util returns everything you need to render a bezier edge
*between two nodes.
* @public
* @returns A path string you can use in an SVG, the `labelX` and `labelY` position (center of path)
* and `offsetX`, `offsetY` between source handle and label.
* - `path`: the path to use in an SVG `<path>` element.
* - `labelX`: the `x` position you can use to render a label for this edge.
* - `labelY`: the `y` position you can use to render a label for this edge.
* - `offsetX`: the absolute difference between the source `x` position and the `x` position of the
* middle of this path.
* - `offsetY`: the absolute difference between the source `y` position and the `y` position of the
* middle of this path.
* @example
* ```js
*  const source = { x: 0, y: 20 };
*  const target = { x: 150, y: 100 };
*
*  const [path, labelX, labelY, offsetX, offsetY] = getBezierPath({
*    sourceX: source.x,
*    sourceY: source.y,
*    sourcePosition: Position.Right,
*    targetX: target.x,
*    targetY: target.y,
*    targetPosition: Position.Left,
*});
*```
*
* @remarks This function returns a tuple (aka a fixed-size array) to make it easier to
*work with multiple edge paths at once.
*/
function getBezierPath({ sourceX, sourceY, sourcePosition = "bottom", targetX, targetY, targetPosition = "top", curvature = .25 }) {
	const [sourceControlX, sourceControlY] = getControlWithCurvature({
		pos: sourcePosition,
		x1: sourceX,
		y1: sourceY,
		x2: targetX,
		y2: targetY,
		c: curvature
	});
	const [targetControlX, targetControlY] = getControlWithCurvature({
		pos: targetPosition,
		x1: targetX,
		y1: targetY,
		x2: sourceX,
		y2: sourceY,
		c: curvature
	});
	const [labelX, labelY, offsetX, offsetY] = getBezierEdgeCenter({
		sourceX,
		sourceY,
		targetX,
		targetY,
		sourceControlX,
		sourceControlY,
		targetControlX,
		targetControlY
	});
	return [
		`M${sourceX},${sourceY} C${sourceControlX},${sourceControlY} ${targetControlX},${targetControlY} ${targetX},${targetY}`,
		labelX,
		labelY,
		offsetX,
		offsetY
	];
}
function getEdgeCenter({ sourceX, sourceY, targetX, targetY }) {
	const xOffset = Math.abs(targetX - sourceX) / 2;
	const centerX = targetX < sourceX ? targetX + xOffset : targetX - xOffset;
	const yOffset = Math.abs(targetY - sourceY) / 2;
	return [
		centerX,
		targetY < sourceY ? targetY + yOffset : targetY - yOffset,
		xOffset,
		yOffset
	];
}
/**
* Returns the z-index for an edge based on the node it connects and whether it is selected.
* By default, edges are rendered below nodes. This behaviour is different for edges that are
* connected to nodes with a parent, as they are rendered above the parent node.
*/
function getElevatedEdgeZIndex({ sourceNode, targetNode, selected = false, zIndex = 0, elevateOnSelect = false, zIndexMode = "basic" }) {
	if (zIndexMode === "manual") return zIndex;
	return (elevateOnSelect && selected ? zIndex + 1e3 : zIndex) + Math.max(sourceNode.parentId || elevateOnSelect && sourceNode.selected ? sourceNode.internals.z : 0, targetNode.parentId || elevateOnSelect && targetNode.selected ? targetNode.internals.z : 0);
}
function isEdgeVisible({ sourceNode, targetNode, width, height, transform }) {
	const edgeBox = getBoundsOfBoxes(nodeToBox(sourceNode), nodeToBox(targetNode));
	if (edgeBox.x === edgeBox.x2) edgeBox.x2 += 1;
	if (edgeBox.y === edgeBox.y2) edgeBox.y2 += 1;
	return getOverlappingArea({
		x: -transform[0] / transform[2],
		y: -transform[1] / transform[2],
		width: width / transform[2],
		height: height / transform[2]
	}, boxToRect(edgeBox)) > 0;
}
/**
* The default edge ID generator function. Generates an ID based on the source, target, and handles.
* @public
* @param params - The connection or edge to generate an ID for.
* @returns The generated edge ID.
*/
var getEdgeId = ({ source, sourceHandle, target, targetHandle }) => `xy-edge__${source}${sourceHandle || ""}-${target}${targetHandle || ""}`;
var connectionExists = (edge, edges) => {
	return edges.some((el) => el.source === edge.source && el.target === edge.target && (el.sourceHandle === edge.sourceHandle || !el.sourceHandle && !edge.sourceHandle) && (el.targetHandle === edge.targetHandle || !el.targetHandle && !edge.targetHandle));
};
/**
* This util is a convenience function to add a new Edge to an array of edges. It also performs some validation to make sure you don't add an invalid edge or duplicate an existing one.
* @public
* @param edgeParams - Either an `Edge` or a `Connection` you want to add.
* @param edges - The array of all current edges.
* @param options - Optional configuration object.
* @returns A new array of edges with the new edge added.
*
* @remarks If an edge with the same `target` and `source` already exists (and the same
*`targetHandle` and `sourceHandle` if those are set), then this util won't add
*a new edge even if the `id` property is different.
*
*/
var addEdge = (edgeParams, edges, options = {}) => {
	if (!edgeParams.source || !edgeParams.target) {
		options.onError?.("006", errorMessages["error006"]());
		return edges;
	}
	const edgeIdGenerator = options.getEdgeId || getEdgeId;
	let edge;
	if (isEdgeBase(edgeParams)) edge = { ...edgeParams };
	else edge = {
		...edgeParams,
		id: edgeIdGenerator(edgeParams)
	};
	if (connectionExists(edge, edges)) return edges;
	if (edge.sourceHandle === null) delete edge.sourceHandle;
	if (edge.targetHandle === null) delete edge.targetHandle;
	return edges.concat(edge);
};
/**
* Calculates the straight line path between two points.
* @public
* @returns A path string you can use in an SVG, the `labelX` and `labelY` position (center of path)
* and `offsetX`, `offsetY` between source handle and label.
*
* - `path`: the path to use in an SVG `<path>` element.
* - `labelX`: the `x` position you can use to render a label for this edge.
* - `labelY`: the `y` position you can use to render a label for this edge.
* - `offsetX`: the absolute difference between the source `x` position and the `x` position of the
* middle of this path.
* - `offsetY`: the absolute difference between the source `y` position and the `y` position of the
* middle of this path.
* @example
* ```js
*  const source = { x: 0, y: 20 };
*  const target = { x: 150, y: 100 };
*
*  const [path, labelX, labelY, offsetX, offsetY] = getStraightPath({
*    sourceX: source.x,
*    sourceY: source.y,
*    sourcePosition: Position.Right,
*    targetX: target.x,
*    targetY: target.y,
*    targetPosition: Position.Left,
*  });
* ```
* @remarks This function returns a tuple (aka a fixed-size array) to make it easier to work with multiple edge paths at once.
*/
function getStraightPath({ sourceX, sourceY, targetX, targetY }) {
	const [labelX, labelY, offsetX, offsetY] = getEdgeCenter({
		sourceX,
		sourceY,
		targetX,
		targetY
	});
	return [
		`M ${sourceX},${sourceY}L ${targetX},${targetY}`,
		labelX,
		labelY,
		offsetX,
		offsetY
	];
}
var handleDirections = {
	["left"]: {
		x: -1,
		y: 0
	},
	["right"]: {
		x: 1,
		y: 0
	},
	["top"]: {
		x: 0,
		y: -1
	},
	["bottom"]: {
		x: 0,
		y: 1
	}
};
var getDirection = ({ source, sourcePosition = "bottom", target }) => {
	if (sourcePosition === "left" || sourcePosition === "right") return source.x < target.x ? {
		x: 1,
		y: 0
	} : {
		x: -1,
		y: 0
	};
	return source.y < target.y ? {
		x: 0,
		y: 1
	} : {
		x: 0,
		y: -1
	};
};
var distance = (a, b) => Math.sqrt(Math.pow(b.x - a.x, 2) + Math.pow(b.y - a.y, 2));
var isBetween = (a, b, c) => a.x === b.x && b.x === c.x && (b.y - a.y) * (c.y - b.y) >= 0 || a.y === b.y && b.y === c.y && (b.x - a.x) * (c.x - b.x) >= 0;
function getPoints({ source, sourcePosition = "bottom", target, targetPosition = "top", center, offset, stepPosition }) {
	const sourceDir = handleDirections[sourcePosition];
	const targetDir = handleDirections[targetPosition];
	const sourceGapped = {
		x: source.x + sourceDir.x * offset,
		y: source.y + sourceDir.y * offset
	};
	const targetGapped = {
		x: target.x + targetDir.x * offset,
		y: target.y + targetDir.y * offset
	};
	const dir = getDirection({
		source: sourceGapped,
		sourcePosition,
		target: targetGapped
	});
	const dirAccessor = dir.x !== 0 ? "x" : "y";
	const currDir = dir[dirAccessor];
	let points;
	let centerX, centerY;
	const sourceGapOffset = {
		x: 0,
		y: 0
	};
	const targetGapOffset = {
		x: 0,
		y: 0
	};
	const [, , defaultOffsetX, defaultOffsetY] = getEdgeCenter({
		sourceX: source.x,
		sourceY: source.y,
		targetX: target.x,
		targetY: target.y
	});
	if (sourceDir[dirAccessor] * targetDir[dirAccessor] === -1) {
		if (dirAccessor === "x") {
			centerX = center.x ?? sourceGapped.x + (targetGapped.x - sourceGapped.x) * stepPosition;
			centerY = center.y ?? (sourceGapped.y + targetGapped.y) / 2;
		} else {
			centerX = center.x ?? (sourceGapped.x + targetGapped.x) / 2;
			centerY = center.y ?? sourceGapped.y + (targetGapped.y - sourceGapped.y) * stepPosition;
		}
		const verticalSplit = [{
			x: centerX,
			y: sourceGapped.y
		}, {
			x: centerX,
			y: targetGapped.y
		}];
		const horizontalSplit = [{
			x: sourceGapped.x,
			y: centerY
		}, {
			x: targetGapped.x,
			y: centerY
		}];
		if (sourceDir[dirAccessor] === currDir) points = dirAccessor === "x" ? verticalSplit : horizontalSplit;
		else points = dirAccessor === "x" ? horizontalSplit : verticalSplit;
	} else {
		const sourceTarget = [{
			x: sourceGapped.x,
			y: targetGapped.y
		}];
		const targetSource = [{
			x: targetGapped.x,
			y: sourceGapped.y
		}];
		if (dirAccessor === "x") points = sourceDir.x === currDir ? targetSource : sourceTarget;
		else points = sourceDir.y === currDir ? sourceTarget : targetSource;
		if (sourcePosition === targetPosition) {
			const diff = Math.abs(source[dirAccessor] - target[dirAccessor]);
			if (diff <= offset) {
				const gapOffset = Math.min(offset - 1, offset - diff);
				if (sourceDir[dirAccessor] === currDir) sourceGapOffset[dirAccessor] = (sourceGapped[dirAccessor] > source[dirAccessor] ? -1 : 1) * gapOffset;
				else targetGapOffset[dirAccessor] = (targetGapped[dirAccessor] > target[dirAccessor] ? -1 : 1) * gapOffset;
			}
		}
		if (sourcePosition !== targetPosition) {
			const dirAccessorOpposite = dirAccessor === "x" ? "y" : "x";
			const isSameDir = sourceDir[dirAccessor] === targetDir[dirAccessorOpposite];
			const sourceGtTargetOppo = sourceGapped[dirAccessorOpposite] > targetGapped[dirAccessorOpposite];
			const sourceLtTargetOppo = sourceGapped[dirAccessorOpposite] < targetGapped[dirAccessorOpposite];
			if (sourceDir[dirAccessor] === 1 && (!isSameDir && sourceGtTargetOppo || isSameDir && sourceLtTargetOppo) || sourceDir[dirAccessor] !== 1 && (!isSameDir && sourceLtTargetOppo || isSameDir && sourceGtTargetOppo)) points = dirAccessor === "x" ? sourceTarget : targetSource;
		}
		const sourceGapPoint = {
			x: sourceGapped.x + sourceGapOffset.x,
			y: sourceGapped.y + sourceGapOffset.y
		};
		const targetGapPoint = {
			x: targetGapped.x + targetGapOffset.x,
			y: targetGapped.y + targetGapOffset.y
		};
		if (Math.max(Math.abs(sourceGapPoint.x - points[0].x), Math.abs(targetGapPoint.x - points[0].x)) >= Math.max(Math.abs(sourceGapPoint.y - points[0].y), Math.abs(targetGapPoint.y - points[0].y))) {
			centerX = (sourceGapPoint.x + targetGapPoint.x) / 2;
			centerY = points[0].y;
		} else {
			centerX = points[0].x;
			centerY = (sourceGapPoint.y + targetGapPoint.y) / 2;
		}
	}
	const gappedSource = {
		x: sourceGapped.x + sourceGapOffset.x,
		y: sourceGapped.y + sourceGapOffset.y
	};
	const gappedTarget = {
		x: targetGapped.x + targetGapOffset.x,
		y: targetGapped.y + targetGapOffset.y
	};
	const pathPoints = [];
	for (const point of [
		source,
		gappedSource,
		...points,
		gappedTarget,
		target
	]) {
		const [a, b] = pathPoints.slice(-2);
		if (b && isBetween(a, b, point)) pathPoints.pop();
		pathPoints.push(point);
	}
	return [
		pathPoints,
		centerX,
		centerY,
		defaultOffsetX,
		defaultOffsetY
	];
}
function getBend(a, b, c, size) {
	const bendSize = Math.min(distance(a, b) / 2, distance(b, c) / 2, size);
	const { x, y } = b;
	if (a.x === x && x === c.x || a.y === y && y === c.y) return `L${x} ${y}`;
	if (a.y === y) {
		const xDir = a.x < c.x ? -1 : 1;
		const yDir = a.y < c.y ? 1 : -1;
		return `L ${x + bendSize * xDir},${y}Q ${x},${y} ${x},${y + bendSize * yDir}`;
	}
	const xDir = a.x < c.x ? 1 : -1;
	return `L ${x},${y + bendSize * (a.y < c.y ? -1 : 1)}Q ${x},${y} ${x + bendSize * xDir},${y}`;
}
/**
* The `getSmoothStepPath` util returns everything you need to render a stepped path
* between two nodes. The `borderRadius` property can be used to choose how rounded
* the corners of those steps are.
* @public
* @returns A path string you can use in an SVG, the `labelX` and `labelY` position (center of path)
* and `offsetX`, `offsetY` between source handle and label.
*
* - `path`: the path to use in an SVG `<path>` element.
* - `labelX`: the `x` position you can use to render a label for this edge.
* - `labelY`: the `y` position you can use to render a label for this edge.
* - `offsetX`: the absolute difference between the source `x` position and the `x` position of the
* middle of this path.
* - `offsetY`: the absolute difference between the source `y` position and the `y` position of the
* middle of this path.
* @example
* ```js
*  const source = { x: 0, y: 20 };
*  const target = { x: 150, y: 100 };
*
*  const [path, labelX, labelY, offsetX, offsetY] = getSmoothStepPath({
*    sourceX: source.x,
*    sourceY: source.y,
*    sourcePosition: Position.Right,
*    targetX: target.x,
*    targetY: target.y,
*    targetPosition: Position.Left,
*  });
* ```
* @remarks This function returns a tuple (aka a fixed-size array) to make it easier to work with multiple edge paths at once.
*/
function getSmoothStepPath({ sourceX, sourceY, sourcePosition = "bottom", targetX, targetY, targetPosition = "top", borderRadius = 5, centerX, centerY, offset = 20, stepPosition = .5 }) {
	const [points, labelX, labelY, offsetX, offsetY] = getPoints({
		source: {
			x: sourceX,
			y: sourceY
		},
		sourcePosition,
		target: {
			x: targetX,
			y: targetY
		},
		targetPosition,
		center: {
			x: centerX,
			y: centerY
		},
		offset,
		stepPosition
	});
	let path = `M${points[0].x} ${points[0].y}`;
	for (let i = 1; i < points.length - 1; i++) path += getBend(points[i - 1], points[i], points[i + 1], borderRadius);
	path += `L${points[points.length - 1].x} ${points[points.length - 1].y}`;
	return [
		path,
		labelX,
		labelY,
		offsetX,
		offsetY
	];
}
function isNodeInitialized(node) {
	return node && !!(node.internals.handleBounds || node.handles?.length) && !!(node.measured.width || node.width || node.initialWidth);
}
function getEdgePosition(params) {
	const { sourceNode, targetNode } = params;
	if (!isNodeInitialized(sourceNode) || !isNodeInitialized(targetNode)) return null;
	const sourceHandleBounds = sourceNode.internals.handleBounds;
	const targetHandleBounds = targetNode.internals.handleBounds;
	const sourceHandle = getHandle$1(sourceHandleBounds?.source ?? [], params.sourceHandle);
	const targetHandle = getHandle$1(params.connectionMode === "strict" ? targetHandleBounds?.target ?? [] : (targetHandleBounds?.target ?? []).concat(targetHandleBounds?.source ?? []), params.targetHandle);
	if (!sourceHandle || !targetHandle) {
		params.onError?.("008", errorMessages["error008"](!sourceHandle ? "source" : "target", {
			id: params.id,
			sourceHandle: params.sourceHandle,
			targetHandle: params.targetHandle
		}));
		return null;
	}
	const sourcePosition = sourceHandle?.position || "bottom";
	const targetPosition = targetHandle?.position || "top";
	const source = getHandlePosition(sourceNode, sourceHandle, sourcePosition);
	const target = getHandlePosition(targetNode, targetHandle, targetPosition);
	return {
		sourceX: source.x,
		sourceY: source.y,
		targetX: target.x,
		targetY: target.y,
		sourcePosition,
		targetPosition
	};
}
function getHandlePosition(node, handle, fallbackPosition = "left", center = false) {
	const x = (handle?.x ?? 0) + node.internals.positionAbsolute.x;
	const y = (handle?.y ?? 0) + node.internals.positionAbsolute.y;
	const { width, height } = handle ?? getNodeDimensions(node);
	if (center) return {
		x: x + width / 2,
		y: y + height / 2
	};
	switch (handle?.position ?? fallbackPosition) {
		case "top": return {
			x: x + width / 2,
			y
		};
		case "right": return {
			x: x + width,
			y: y + height / 2
		};
		case "bottom": return {
			x: x + width / 2,
			y: y + height
		};
		case "left": return {
			x,
			y: y + height / 2
		};
	}
}
function getHandle$1(bounds, handleId) {
	if (!bounds) return null;
	return (!handleId ? bounds[0] : bounds.find((d) => d.id === handleId)) || null;
}
function getMarkerId(marker, id) {
	if (!marker) return "";
	if (typeof marker === "string") return marker;
	return `${id ? `${id}__` : ""}${Object.keys(marker).sort().map((key) => `${key}=${marker[key]}`).join("&")}`;
}
function createMarkerIds(edges, { id, defaultColor, defaultMarkerStart, defaultMarkerEnd }) {
	const ids = /* @__PURE__ */ new Set();
	return edges.reduce((markers, edge) => {
		[edge.markerStart || defaultMarkerStart, edge.markerEnd || defaultMarkerEnd].forEach((marker) => {
			if (marker && typeof marker === "object") {
				const markerId = getMarkerId(marker, id);
				if (!ids.has(markerId)) {
					markers.push({
						id: markerId,
						color: marker.color || defaultColor,
						...marker
					});
					ids.add(markerId);
				}
			}
		});
		return markers;
	}, []).sort((a, b) => a.id.localeCompare(b.id));
}
var SELECTED_NODE_Z = 1e3;
var ROOT_PARENT_Z_INCREMENT = 10;
var adoptUserNodesDefaultOptions = {
	nodeOrigin: [0, 0],
	nodeExtent: infiniteExtent,
	elevateNodesOnSelect: true,
	zIndexMode: "basic",
	defaults: {},
	checkEquality: true
};
function mergeObjects(base, incoming) {
	const result = { ...base };
	for (const key in incoming) if (incoming[key] !== void 0) result[key] = incoming[key];
	return result;
}
function getPositionAbsolute(node, nodeOrigin, nodeExtent = infiniteExtent) {
	return clampPosition(getNodePositionWithOrigin(node, nodeOrigin), isCoordinateExtent(node.extent) ? node.extent : nodeExtent, getNodeDimensions(node));
}
function parseHandles(userNode, internalNode) {
	if (!userNode.handles) return !userNode.measured ? void 0 : internalNode?.internals.handleBounds;
	const source = [];
	const target = [];
	for (const handle of userNode.handles) {
		const handleBounds = {
			id: handle.id,
			width: handle.width ?? 1,
			height: handle.height ?? 1,
			nodeId: userNode.id,
			x: handle.x,
			y: handle.y,
			position: handle.position,
			type: handle.type
		};
		if (handle.type === "source") source.push(handleBounds);
		else if (handle.type === "target") target.push(handleBounds);
	}
	return {
		source,
		target
	};
}
function isManualZIndexMode(zIndexMode) {
	return zIndexMode === "manual";
}
function adoptUserNodes(nodes, nodeLookup, parentLookup, options = {}) {
	const _options = mergeObjects(adoptUserNodesDefaultOptions, options);
	const rootParentIndex = { i: 0 };
	const tmpLookup = new Map(nodeLookup);
	const hasSubflows = !!options.defaults?.parentId || nodes.some((node) => !!node.parentId);
	const selectedNodeZ = _options?.elevateNodesOnSelect && !isManualZIndexMode(_options.zIndexMode) ? SELECTED_NODE_Z : 0;
	const processedNodes = /* @__PURE__ */ new Set();
	const deferredChildNodes = /* @__PURE__ */ new Map();
	let nodesInitialized = nodes.length > 0;
	let hasSelectedNodes = false;
	const updatedNodes = /* @__PURE__ */ new Set();
	function updateNode(node) {
		if (updatedNodes.has(node.id)) {
			const internalNode = nodeLookup.get(node.id);
			if (internalNode) Object.assign(internalNode, node);
		} else {
			updatedNodes.add(node.id);
			nodeLookup.set(node.id, node);
		}
	}
	nodeLookup.clear();
	parentLookup.clear();
	const subflowContext = {
		nodeLookup,
		parentLookup,
		options,
		rootParentIndex,
		processedNodes,
		deferredChildNodes,
		updateNode
	};
	for (const userNode of nodes) {
		let internalNode = tmpLookup.get(userNode.id);
		if (_options.checkEquality && userNode === internalNode?.internals.userNode) nodeLookup.set(userNode.id, internalNode);
		else {
			internalNode = {
				..._options.defaults,
				...userNode,
				measured: {
					width: userNode.measured?.width,
					height: userNode.measured?.height
				},
				internals: {
					positionAbsolute: getPositionAbsolute(userNode, _options.nodeOrigin, _options.nodeExtent),
					handleBounds: parseHandles(userNode, internalNode),
					z: calculateZ(userNode, selectedNodeZ, _options.zIndexMode),
					userNode,
					isParent: false
				}
			};
			updateNode(internalNode);
		}
		if ((internalNode.measured === void 0 || internalNode.measured.width === void 0 || internalNode.measured.height === void 0) && !internalNode.hidden) nodesInitialized = false;
		if (hasSubflows) resolveSubflowsForNode(internalNode, subflowContext);
		hasSelectedNodes || (hasSelectedNodes = userNode.selected ?? false);
	}
	for (const id of tmpLookup.keys()) {
		const node = nodeLookup.get(id);
		if (!node) updatedNodes.add(id);
		else if (node.internals.isParent && !parentLookup.has(id)) updateNode({
			...node,
			internals: {
				...node.internals,
				isParent: false
			}
		});
	}
	return {
		nodesInitialized,
		hasSelectedNodes,
		updatedNodes
	};
}
function resolveSubflowsForNode(node, context) {
	const { nodeLookup, parentLookup, options, rootParentIndex, processedNodes, deferredChildNodes, updateNode } = context;
	if (node.parentId && !processedNodes.has(node.parentId)) {
		const children = deferredChildNodes.get(node.parentId) ?? [];
		children.push(node);
		deferredChildNodes.set(node.parentId, children);
		return;
	}
	if (node.parentId) updateChildNode(node, nodeLookup, parentLookup, options, rootParentIndex, updateNode);
	processedNodes.add(node.id);
	const children = deferredChildNodes.get(node.id);
	if (children) {
		deferredChildNodes.delete(node.id);
		children.forEach((child) => resolveSubflowsForNode(child, context));
	}
}
function updateParentLookup(node, parentLookup, parentNode, updateNode) {
	if (!node.parentId) return;
	const childNodes = parentLookup.get(node.parentId);
	if (childNodes) childNodes.set(node.id, node);
	else parentLookup.set(node.parentId, /* @__PURE__ */ new Map([[node.id, node]]));
	if (!parentNode.internals.isParent) updateNode({
		...parentNode,
		internals: {
			...parentNode.internals,
			isParent: true
		}
	});
}
/**
* Updates positionAbsolute and zIndex of a child node and the parentLookup.
*/
function updateChildNode(node, nodeLookup, parentLookup, options, rootParentIndex, updateNode = (node) => {
	nodeLookup.set(node.id, node);
}) {
	const mergedOptions = mergeObjects(adoptUserNodesDefaultOptions, options);
	const { zIndexMode } = mergedOptions;
	const parentId = node.parentId;
	const parentNode = nodeLookup.get(parentId);
	if (!parentNode) {
		console.warn(`Parent node ${parentId} not found.`);
		return;
	}
	if (rootParentIndex && !parentNode.parentId && parentNode.internals.rootParentIndex === void 0 && zIndexMode === "auto") {
		parentNode.internals.rootParentIndex = ++rootParentIndex.i;
		parentNode.internals.z = parentNode.internals.z + rootParentIndex.i * ROOT_PARENT_Z_INCREMENT;
	}
	if (rootParentIndex && parentNode.internals.rootParentIndex !== void 0) rootParentIndex.i = parentNode.internals.rootParentIndex;
	updateParentLookup(updateChildXYZ(node, parentNode, {
		nodeLookup,
		options: mergedOptions,
		updateNode
	}), parentLookup, parentNode, updateNode);
}
/**
* Updates positionAbsolute and zIndex of a child node and the parentLookup.
*/
function updateChildXYZ(node, parentNode, context) {
	const { elevateNodesOnSelect, nodeOrigin, nodeExtent, zIndexMode } = context.options;
	const { x, y, z } = calculateChildXYZ(node, parentNode, nodeOrigin, nodeExtent, elevateNodesOnSelect && !isManualZIndexMode(zIndexMode) ? SELECTED_NODE_Z : 0, zIndexMode);
	const { positionAbsolute } = node.internals;
	const positionChanged = x !== positionAbsolute.x || y !== positionAbsolute.y;
	if (positionChanged || z !== node.internals.z) {
		const newNode = {
			...node,
			internals: {
				...node.internals,
				positionAbsolute: positionChanged ? {
					x,
					y
				} : positionAbsolute,
				z
			}
		};
		context.updateNode(newNode);
		return newNode;
	}
	return node;
}
function calculateZ(node, selectedNodeZ, zIndexMode) {
	const zIndex = isNumeric(node.zIndex) ? node.zIndex : 0;
	if (isManualZIndexMode(zIndexMode)) return zIndex;
	return zIndex + (node.selected ? selectedNodeZ : 0);
}
function calculateChildXYZ(childNode, parentNode, nodeOrigin, nodeExtent, selectedNodeZ, zIndexMode) {
	const { x: parentX, y: parentY } = parentNode.internals.positionAbsolute;
	const childDimensions = getNodeDimensions(childNode);
	const positionWithOrigin = getNodePositionWithOrigin(childNode, nodeOrigin);
	const clampedPosition = isCoordinateExtent(childNode.extent) ? clampPosition(positionWithOrigin, childNode.extent, childDimensions) : positionWithOrigin;
	let absolutePosition = clampPosition({
		x: parentX + clampedPosition.x,
		y: parentY + clampedPosition.y
	}, nodeExtent, childDimensions);
	if (childNode.extent === "parent") absolutePosition = clampPositionToParent(absolutePosition, childDimensions, parentNode);
	const childZ = calculateZ(childNode, selectedNodeZ, zIndexMode);
	const parentZ = parentNode.internals.z ?? 0;
	return {
		x: absolutePosition.x,
		y: absolutePosition.y,
		z: parentZ >= childZ ? parentZ + 1 : childZ
	};
}
function handleExpandParent(children, nodeLookup, parentLookup, nodeOrigin = [0, 0]) {
	const changes = [];
	const parentExpansions = /* @__PURE__ */ new Map();
	for (const child of children) {
		const parent = nodeLookup.get(child.parentId);
		if (!parent) continue;
		const expandedRect = getBoundsOfRects(parentExpansions.get(child.parentId)?.expandedRect ?? nodeToRect(parent), child.rect);
		parentExpansions.set(child.parentId, {
			expandedRect,
			parent
		});
	}
	if (parentExpansions.size > 0) parentExpansions.forEach(({ expandedRect, parent }, parentId) => {
		const positionAbsolute = parent.internals.positionAbsolute;
		const dimensions = getNodeDimensions(parent);
		const origin = parent.origin ?? nodeOrigin;
		const xChange = expandedRect.x < positionAbsolute.x ? Math.round(Math.abs(positionAbsolute.x - expandedRect.x)) : 0;
		const yChange = expandedRect.y < positionAbsolute.y ? Math.round(Math.abs(positionAbsolute.y - expandedRect.y)) : 0;
		const newWidth = Math.max(dimensions.width, Math.round(expandedRect.width));
		const newHeight = Math.max(dimensions.height, Math.round(expandedRect.height));
		const widthChange = (newWidth - dimensions.width) * origin[0];
		const heightChange = (newHeight - dimensions.height) * origin[1];
		if (xChange > 0 || yChange > 0 || widthChange || heightChange) {
			changes.push(positionChange(parentId, {
				x: parent.position.x - xChange + widthChange,
				y: parent.position.y - yChange + heightChange
			}));
			parentLookup.get(parentId)?.forEach((childNode) => {
				if (!children.some((child) => child.id === childNode.id)) changes.push(positionChange(childNode.id, {
					x: childNode.position.x + xChange,
					y: childNode.position.y + yChange
				}));
			});
		}
		if (dimensions.width < expandedRect.width || dimensions.height < expandedRect.height || xChange || yChange) changes.push({
			id: parentId,
			type: "dimensions",
			setAttributes: true,
			dimensions: {
				width: newWidth + (xChange ? origin[0] * xChange - widthChange : 0),
				height: newHeight + (yChange ? origin[1] * yChange - heightChange : 0)
			}
		});
	});
	return changes;
}
function updateNodeInternals(updates, nodeLookup, parentLookup, domNode, nodeOrigin, nodeExtent, zIndexMode) {
	const updatedNodes = /* @__PURE__ */ new Set();
	const updateNode = (node) => {
		nodeLookup.set(node.id, node);
		updatedNodes.add(node.id);
	};
	const viewportNode = domNode?.querySelector(".xyflow__viewport");
	let updatedInternals = false;
	if (!viewportNode) return {
		changes: [],
		updatedInternals,
		updatedNodes
	};
	const changes = [];
	const style = window.getComputedStyle(viewportNode);
	const { m22: zoom } = new window.DOMMatrixReadOnly(style.transform);
	const parentExpandChildren = [];
	const expandParentIds = [];
	for (const update of updates.values()) {
		const node = nodeLookup.get(update.id);
		if (!node) continue;
		if (node.hidden) {
			updateNode({
				...node,
				internals: {
					...node.internals,
					handleBounds: void 0
				}
			});
			updatedInternals = true;
			continue;
		}
		const dimensions = getDimensions(update.nodeElement);
		const dimensionChanged = node.measured.width !== dimensions.width || node.measured.height !== dimensions.height;
		if (!!(dimensions.width && dimensions.height && (dimensionChanged || !node.internals.handleBounds || update.force))) {
			const nodeBounds = update.nodeElement.getBoundingClientRect();
			const measuredNode = {
				...node,
				measured: dimensions
			};
			updateNode({
				...measuredNode,
				internals: {
					...node.internals,
					positionAbsolute: node.parentId ? node.internals.positionAbsolute : getPositionAbsolute(measuredNode, nodeOrigin, nodeExtent),
					handleBounds: {
						source: getHandleBounds("source", update.nodeElement, nodeBounds, zoom, node.id),
						target: getHandleBounds("target", update.nodeElement, nodeBounds, zoom, node.id)
					}
				}
			});
			updatedInternals = true;
			if (dimensionChanged) {
				changes.push(dimensionChange(node.id, dimensions));
				if (node.expandParent && node.parentId) expandParentIds.push(node.id);
			}
		}
	}
	if (updatedInternals) {
		const childOptions = {
			nodeOrigin,
			nodeExtent,
			zIndexMode
		};
		for (const childNodes of parentLookup.values()) for (const childId of childNodes.keys()) {
			const childNode = nodeLookup.get(childId);
			if (childNode) updateChildNode(childNode, nodeLookup, parentLookup, childOptions, void 0, (node) => updateNode(node));
		}
	}
	for (const id of expandParentIds) {
		const node = nodeLookup.get(id);
		parentExpandChildren.push({
			id,
			parentId: node.parentId,
			rect: nodeToRect(node, nodeOrigin)
		});
	}
	if (parentExpandChildren.length > 0) {
		const parentExpandChanges = handleExpandParent(parentExpandChildren, nodeLookup, parentLookup, nodeOrigin);
		changes.push(...parentExpandChanges);
	}
	return {
		changes,
		updatedInternals,
		updatedNodes
	};
}
async function panBy({ delta, panZoom, transform, translateExtent, width, height }) {
	if (!panZoom || !delta.x && !delta.y) return false;
	const nextViewport = await panZoom.setViewportConstrained({
		x: transform[0] + delta.x,
		y: transform[1] + delta.y,
		zoom: transform[2]
	}, [[0, 0], [width, height]], translateExtent);
	return !!nextViewport && (nextViewport.x !== transform[0] || nextViewport.y !== transform[1] || nextViewport.k !== transform[2]);
}
/**
* this function adds the connection to the connectionLookup
* at the following keys: nodeId-type-handleId, nodeId-type and nodeId
* @param type type of the connection
* @param connection connection that should be added to the lookup
* @param connectionKey at which key the connection should be added
* @param connectionLookup reference to the connection lookup
* @param nodeId nodeId of the connection
* @param handleId handleId of the connection
*/
function addConnectionToLookup(type, connection, connectionKey, connectionLookup, nodeId, handleId, updatedConnectionKeys) {
	let key = nodeId;
	let nodeMap = connectionLookup.get(key);
	if (!nodeMap || !updatedConnectionKeys.has(key)) {
		nodeMap = new Map(nodeMap);
		updatedConnectionKeys.add(key);
		connectionLookup.set(key, nodeMap);
	}
	nodeMap.set(connectionKey, connection);
	key = `${nodeId}-${type}`;
	let typeMap = connectionLookup.get(key);
	if (!typeMap || !updatedConnectionKeys.has(key)) {
		typeMap = new Map(typeMap);
		updatedConnectionKeys.add(key);
		connectionLookup.set(key, typeMap);
	}
	typeMap.set(connectionKey, connection);
	if (handleId) {
		key = `${nodeId}-${type}-${handleId}`;
		let handleMap = connectionLookup.get(key);
		if (!handleMap || !updatedConnectionKeys.has(key)) {
			handleMap = new Map(handleMap);
			updatedConnectionKeys.add(key);
			connectionLookup.set(key, handleMap);
		}
		handleMap.set(connectionKey, connection);
	}
}
function removeConnectionFromLookup(type, connectionKey, connectionLookup, nodeId, handleId, updatedConnectionKeys) {
	const keys = [nodeId, `${nodeId}-${type}`];
	if (handleId) keys.push(`${nodeId}-${type}-${handleId}`);
	for (const key of keys) {
		let map = connectionLookup.get(key);
		if (!map) continue;
		if (!updatedConnectionKeys.has(key)) {
			map = new Map(map);
			connectionLookup.set(key, map);
			updatedConnectionKeys.add(key);
		}
		map.delete(connectionKey);
		if (map.size === 0) connectionLookup.delete(key);
	}
}
function syncEdgeConnections(connectionLookup, edge, action, updatedConnectionKeys) {
	const { source: sourceNode, target: targetNode, sourceHandle = null, targetHandle = null } = edge;
	const connection = {
		edgeId: edge.id,
		source: sourceNode,
		target: targetNode,
		sourceHandle,
		targetHandle
	};
	const sourceKey = `${sourceNode}-${sourceHandle}--${targetNode}-${targetHandle}`;
	const targetKey = `${targetNode}-${targetHandle}--${sourceNode}-${sourceHandle}`;
	if (action === "add") {
		addConnectionToLookup("source", connection, targetKey, connectionLookup, sourceNode, sourceHandle, updatedConnectionKeys);
		addConnectionToLookup("target", connection, sourceKey, connectionLookup, targetNode, targetHandle, updatedConnectionKeys);
	} else {
		removeConnectionFromLookup("source", targetKey, connectionLookup, sourceNode, sourceHandle, updatedConnectionKeys);
		removeConnectionFromLookup("target", sourceKey, connectionLookup, targetNode, targetHandle, updatedConnectionKeys);
	}
}
function updateConnectionLookup(connectionLookup, edgeLookup, edges) {
	const tmpLookup = new Map(edgeLookup);
	const updatedEdges = /* @__PURE__ */ new Set();
	const updatedConnectionKeys = /* @__PURE__ */ new Set();
	const connectionsToAdd = [];
	edgeLookup.clear();
	for (const edge of edges) {
		const existing = tmpLookup.get(edge.id);
		if (existing === edge) {
			edgeLookup.set(edge.id, edge);
			continue;
		}
		if (!existing || existing.source !== edge.source || existing.target !== edge.target || existing.sourceHandle != edge.sourceHandle || existing.targetHandle != edge.targetHandle) {
			if (existing) syncEdgeConnections(connectionLookup, existing, "remove", updatedConnectionKeys);
			connectionsToAdd.push(edge);
		}
		edgeLookup.set(edge.id, edge);
		updatedEdges.add(edge.id);
	}
	for (const edge of tmpLookup.values()) if (!edgeLookup.has(edge.id)) {
		syncEdgeConnections(connectionLookup, edge, "remove", updatedConnectionKeys);
		updatedEdges.add(edge.id);
	}
	for (const edge of connectionsToAdd) syncEdgeConnections(connectionLookup, edge, "add", updatedConnectionKeys);
	return { updatedEdges };
}
function changeParentNode(nodeId, nodeLookup, parentId, nodeOrigin, updateNodeCallback) {
	const node = nodeLookup.get(nodeId);
	if (!node) {
		console.warn(`changeParent: Node "${nodeId}" does not exists`);
		return;
	}
	if (parentId === nodeId) return;
	const childPosition = node.internals.positionAbsolute;
	const childOrigin = node.origin ?? nodeOrigin;
	const childDimensions = getNodeDimensions(node);
	const originCorrection = {
		x: childOrigin[0] * childDimensions.width,
		y: childOrigin[1] * childDimensions.height
	};
	if (parentId === null) {
		updateNodeCallback({
			nodeId,
			parentId,
			x: childPosition.x + originCorrection.x,
			y: childPosition.y + originCorrection.y
		});
		return;
	}
	const parentNode = nodeLookup.get(parentId);
	if (!parentNode) {
		console.warn(`changeParent: Parent node "${parentId}" does not exists`);
		return;
	}
	const parentPosition = parentNode.internals.positionAbsolute;
	updateNodeCallback({
		nodeId,
		parentId,
		x: childPosition.x + originCorrection.x - parentPosition.x,
		y: childPosition.y + originCorrection.y - parentPosition.y
	});
}
function isParentSelected(node, nodeLookup) {
	if (!node.parentId) return false;
	const parentNode = nodeLookup.get(node.parentId);
	if (!parentNode) return false;
	if (parentNode.selected) return true;
	return isParentSelected(parentNode, nodeLookup);
}
function hasSelector(target, selector, domNode) {
	let current = target;
	do {
		if (current?.matches?.(selector)) return true;
		if (current === domNode) return false;
		current = current?.parentElement;
	} while (current);
	return false;
}
function getDragItems(nodeLookup, nodesDraggable, mousePos, nodeId, onlyDragNode) {
	const dragItems = /* @__PURE__ */ new Map();
	for (const [id, node] of nodeLookup) if ((onlyDragNode ? node.id === nodeId : node.selected || node.id === nodeId) && (onlyDragNode || !node.parentId || !isParentSelected(node, nodeLookup)) && (node.draggable || nodesDraggable && typeof node.draggable === "undefined")) {
		const internalNode = nodeLookup.get(id);
		if (internalNode) dragItems.set(id, {
			id,
			position: internalNode.position || {
				x: 0,
				y: 0
			},
			distance: {
				x: mousePos.x - internalNode.internals.positionAbsolute.x,
				y: mousePos.y - internalNode.internals.positionAbsolute.y
			},
			extent: internalNode.extent,
			parentId: internalNode.parentId,
			origin: internalNode.origin,
			expandParent: internalNode.expandParent,
			internals: { positionAbsolute: internalNode.internals.positionAbsolute || {
				x: 0,
				y: 0
			} },
			measured: {
				width: internalNode.measured.width ?? 0,
				height: internalNode.measured.height ?? 0
			}
		});
	}
	return dragItems;
}
function getEventHandlerParams({ nodeId, dragItems, nodeLookup, dragging = true }) {
	const nodesFromDragItems = [];
	for (const [id, dragItem] of dragItems) {
		const node = nodeLookup.get(id)?.internals.userNode;
		if (node) nodesFromDragItems.push({
			...node,
			position: dragItem.position,
			dragging
		});
	}
	if (!nodeId) return [nodesFromDragItems[0], nodesFromDragItems];
	const node = nodeLookup.get(nodeId)?.internals.userNode;
	return [!node ? nodesFromDragItems[0] : {
		...node,
		position: dragItems.get(nodeId)?.position || node.position,
		dragging
	}, nodesFromDragItems];
}
/**
* If a selection is being dragged we want to apply the same snap offset to all nodes in the selection.
* This function calculates the snap offset based on the first node in the selection.
*/
function calculateSnapOffset({ dragItems, snapGrid, x, y }) {
	const refDragItem = dragItems.values().next().value;
	if (!refDragItem) return null;
	const refPos = {
		x: x - refDragItem.distance.x,
		y: y - refDragItem.distance.y
	};
	const refPosSnapped = snapPosition(refPos, snapGrid);
	return {
		x: refPosSnapped.x - refPos.x,
		y: refPosSnapped.y - refPos.y
	};
}
function XYDrag({ onNodeMouseDown, getStoreItems, onDragStart, onDrag, onDragStop }) {
	let lastPos = {
		x: null,
		y: null
	};
	let autoPanId = 0;
	let dragItems = /* @__PURE__ */ new Map();
	let autoPanStarted = false;
	let mousePosition = {
		x: 0,
		y: 0
	};
	let initialMousePosition = {
		x: 0,
		y: 0
	};
	let containerBounds = null;
	let dragStarted = false;
	let d3Selection = null;
	let abortDrag = false;
	let nodePositionsChanged = false;
	let dragEvent = null;
	let noDragClassName;
	let handleSelector;
	let isSelectable;
	let nodeId;
	let domNode;
	function preventNextClick(sourceEvent) {
		const view = sourceEvent.view ?? window;
		const suppressClick = (event) => {
			event.preventDefault();
			event.stopImmediatePropagation();
		};
		view.addEventListener("click", suppressClick, { capture: true });
		setTimeout(() => view.removeEventListener("click", suppressClick, { capture: true }), 0);
	}
	function updateNodes({ x, y }) {
		const { nodeLookup, nodeExtent, snapGrid, snapToGrid, nodeOrigin, onNodeDrag, onSelectionDrag, onError, updateNodePositions } = getStoreItems();
		lastPos = {
			x,
			y
		};
		let hasChange = false;
		const isMultiDrag = dragItems.size > 1;
		const nodesBox = isMultiDrag && nodeExtent ? rectToBox(getInternalNodesBounds(dragItems)) : null;
		const multiDragSnapOffset = isMultiDrag && snapToGrid ? calculateSnapOffset({
			dragItems,
			snapGrid,
			x,
			y
		}) : null;
		for (const [id, dragItem] of dragItems) {
			if (!nodeLookup.has(id)) continue;
			let nextPosition = {
				x: x - dragItem.distance.x,
				y: y - dragItem.distance.y
			};
			if (snapToGrid) nextPosition = multiDragSnapOffset ? {
				x: Math.round(nextPosition.x + multiDragSnapOffset.x),
				y: Math.round(nextPosition.y + multiDragSnapOffset.y)
			} : snapPosition(nextPosition, snapGrid);
			let adjustedNodeExtent = null;
			if (isMultiDrag && nodeExtent && !dragItem.extent && nodesBox) {
				const { positionAbsolute } = dragItem.internals;
				const x1 = positionAbsolute.x - nodesBox.x + nodeExtent[0][0];
				const x2 = positionAbsolute.x + dragItem.measured.width - nodesBox.x2 + nodeExtent[1][0];
				const y1 = positionAbsolute.y - nodesBox.y + nodeExtent[0][1];
				const y2 = positionAbsolute.y + dragItem.measured.height - nodesBox.y2 + nodeExtent[1][1];
				adjustedNodeExtent = [[x1, y1], [x2, y2]];
			}
			const { position, positionAbsolute } = calculateNodePosition({
				nodeId: id,
				nextPosition,
				nodeLookup,
				nodeExtent: adjustedNodeExtent ? adjustedNodeExtent : nodeExtent,
				nodeOrigin,
				onError
			});
			hasChange = hasChange || dragItem.position.x !== position.x || dragItem.position.y !== position.y;
			dragItem.position = position;
			dragItem.internals.positionAbsolute = positionAbsolute;
		}
		nodePositionsChanged = nodePositionsChanged || hasChange;
		if (!hasChange) return;
		updateNodePositions(dragItems, true);
		if (dragEvent && (onDrag || onNodeDrag || !nodeId && onSelectionDrag)) {
			const [currentNode, currentNodes] = getEventHandlerParams({
				nodeId,
				dragItems,
				nodeLookup
			});
			onDrag?.(dragEvent, dragItems, currentNode, currentNodes);
			onNodeDrag?.(dragEvent, currentNode, currentNodes);
			if (!nodeId) onSelectionDrag?.(dragEvent, currentNodes);
		}
	}
	async function autoPan() {
		if (!containerBounds) return;
		const { transform, panBy, autoPanSpeed, autoPanOnNodeDrag } = getStoreItems();
		if (!autoPanOnNodeDrag) {
			autoPanStarted = false;
			cancelAnimationFrame(autoPanId);
			return;
		}
		const [xMovement, yMovement] = calcAutoPan(mousePosition, containerBounds, autoPanSpeed);
		if (xMovement !== 0 || yMovement !== 0) {
			lastPos.x = (lastPos.x ?? 0) - xMovement / transform[2];
			lastPos.y = (lastPos.y ?? 0) - yMovement / transform[2];
			if (await panBy({
				x: xMovement,
				y: yMovement
			})) updateNodes(lastPos);
		}
		autoPanId = requestAnimationFrame(() => {
			autoPan();
		});
	}
	function startDrag(event) {
		const { nodeLookup, multiSelectionActive, nodesDraggable, transform, snapGrid, snapToGrid, selectNodesOnDrag, onNodeDragStart, onSelectionDragStart, unselectNodesAndEdges } = getStoreItems();
		dragStarted = true;
		const isUnselectedNodeDrag = !!nodeId && !multiSelectionActive && !nodeLookup.get(nodeId)?.selected;
		if ((!selectNodesOnDrag || !isSelectable) && !multiSelectionActive && nodeId) {
			if (!nodeLookup.get(nodeId)?.selected) unselectNodesAndEdges();
		}
		if (isSelectable && selectNodesOnDrag && nodeId) onNodeMouseDown?.(nodeId);
		const pointerPos = getPointerPosition(event.sourceEvent, {
			transform,
			snapGrid,
			snapToGrid,
			containerBounds
		});
		lastPos = pointerPos;
		dragItems = getDragItems(nodeLookup, nodesDraggable, pointerPos, nodeId, isUnselectedNodeDrag);
		if (dragItems.size > 0 && (onDragStart || onNodeDragStart || !nodeId && onSelectionDragStart)) {
			const [currentNode, currentNodes] = getEventHandlerParams({
				nodeId,
				dragItems,
				nodeLookup
			});
			onDragStart?.(event.sourceEvent, dragItems, currentNode, currentNodes);
			onNodeDragStart?.(event.sourceEvent, currentNode, currentNodes);
			if (!nodeId) onSelectionDragStart?.(event.sourceEvent, currentNodes);
		}
	}
	const d3DragInstance = drag().clickDistance(1e400).on("start", (event) => {
		const { domNode, nodeDragThreshold, transform, snapGrid, snapToGrid } = getStoreItems();
		containerBounds = domNode?.getBoundingClientRect() || null;
		dragStarted = false;
		autoPanStarted = false;
		abortDrag = false;
		nodePositionsChanged = false;
		dragEvent = event.sourceEvent;
		if (nodeDragThreshold === 0) startDrag(event);
		lastPos = getPointerPosition(event.sourceEvent, {
			transform,
			snapGrid,
			snapToGrid,
			containerBounds
		});
		mousePosition = getEventPosition(event.sourceEvent, containerBounds);
		initialMousePosition = mousePosition;
	}).on("drag", (event) => {
		const { autoPanOnNodeDrag, transform, snapGrid, snapToGrid, nodeDragThreshold, nodeLookup } = getStoreItems();
		dragEvent = event.sourceEvent;
		const pointerPos = getPointerPosition(dragEvent, {
			transform,
			snapGrid,
			snapToGrid,
			containerBounds
		});
		if (isTouchEvent(dragEvent) && dragEvent.type === "touchmove" && dragEvent.touches.length > 1 || nodeId && !nodeLookup.has(nodeId)) abortDrag = true;
		if (abortDrag) return;
		if (!autoPanStarted && autoPanOnNodeDrag && dragStarted) {
			autoPanStarted = true;
			autoPan();
		}
		if (!dragStarted) {
			const currentMousePosition = getEventPosition(event.sourceEvent, containerBounds);
			const dx = currentMousePosition.x - initialMousePosition.x;
			const dy = currentMousePosition.y - initialMousePosition.y;
			if (Math.hypot(dx, dy) > nodeDragThreshold) startDrag(event);
		}
		if ((lastPos.x !== pointerPos.xSnapped || lastPos.y !== pointerPos.ySnapped) && dragItems && dragStarted) {
			mousePosition = getEventPosition(dragEvent, containerBounds);
			updateNodes(pointerPos);
		}
	}).on("end", (event) => {
		if (!domNode?.contains(event.sourceEvent.target) || nodePositionsChanged) preventNextClick(event.sourceEvent);
		if (!dragStarted || abortDrag) {
			if (abortDrag && dragItems.size > 0) getStoreItems().updateNodePositions(dragItems, false);
			return;
		}
		cancelAnimationFrame(autoPanId);
		if (dragItems.size > 0) {
			const { nodeLookup, updateNodePositions, onNodeDragStop, onSelectionDragStop } = getStoreItems();
			if (nodePositionsChanged) {
				updateNodePositions(dragItems, false);
				nodePositionsChanged = false;
			}
			if (onDragStop || onNodeDragStop || !nodeId && onSelectionDragStop) {
				const [currentNode, currentNodes] = getEventHandlerParams({
					nodeId,
					dragItems,
					nodeLookup,
					dragging: false
				});
				onDragStop?.(event.sourceEvent, dragItems, currentNode, currentNodes);
				onNodeDragStop?.(event.sourceEvent, currentNode, currentNodes);
				if (!nodeId) onSelectionDragStop?.(event.sourceEvent, currentNodes);
			}
		}
	}).filter((event) => {
		const target = event.target;
		const boundNode = domNode;
		if (!boundNode) return false;
		return !event.button && (!noDragClassName || !hasSelector(target, `.${noDragClassName}`, boundNode)) && (!handleSelector || hasSelector(target, handleSelector, boundNode));
	});
	function update(params) {
		noDragClassName = params.noDragClassName;
		handleSelector = params.handleSelector;
		isSelectable = params.isSelectable;
		nodeId = params.nodeId;
		if (params.domNode === domNode) return;
		domNode = params.domNode;
		d3Selection?.on(".drag", null);
		d3Selection = select(domNode);
		d3Selection.call(d3DragInstance);
	}
	function destroy() {
		d3Selection?.on(".drag", null);
		d3Selection = null;
		domNode = void 0;
	}
	return {
		update,
		destroy
	};
}
function getNodesWithinDistance(position, nodeLookup, distance) {
	const nodes = [];
	const rect = {
		x: position.x - distance,
		y: position.y - distance,
		width: distance * 2,
		height: distance * 2
	};
	for (const node of nodeLookup.values()) if (getOverlappingArea(rect, nodeToRect(node)) > 0) nodes.push(node);
	return nodes;
}
var ADDITIONAL_DISTANCE = 250;
function getClosestHandle(position, connectionRadius, nodeLookup, fromHandle) {
	let closestHandles = [];
	let minDistance = 1e400;
	const closeNodes = getNodesWithinDistance(position, nodeLookup, connectionRadius + ADDITIONAL_DISTANCE);
	for (const node of closeNodes) {
		const allHandles = [...node.internals.handleBounds?.source ?? [], ...node.internals.handleBounds?.target ?? []];
		for (const handle of allHandles) {
			if (fromHandle.nodeId === handle.nodeId && fromHandle.type === handle.type && fromHandle.id === handle.id) continue;
			const { x, y } = getHandlePosition(node, handle, handle.position, true);
			const distance = Math.sqrt(Math.pow(x - position.x, 2) + Math.pow(y - position.y, 2));
			if (distance > connectionRadius) continue;
			if (distance < minDistance) {
				closestHandles = [{
					...handle,
					x,
					y
				}];
				minDistance = distance;
			} else if (distance === minDistance) closestHandles.push({
				...handle,
				x,
				y
			});
		}
	}
	if (!closestHandles.length) return null;
	if (closestHandles.length > 1) {
		const oppositeHandleType = fromHandle.type === "source" ? "target" : "source";
		return closestHandles.find((handle) => handle.type === oppositeHandleType) ?? closestHandles[0];
	}
	return closestHandles[0];
}
function getHandle(nodeId, handleType, handleId, nodeLookup, connectionMode, withAbsolutePosition = false) {
	const node = nodeLookup.get(nodeId);
	if (!node) return null;
	const handles = connectionMode === "strict" ? node.internals.handleBounds?.[handleType] : [...node.internals.handleBounds?.source ?? [], ...node.internals.handleBounds?.target ?? []];
	const handle = (handleId ? handles?.find((h) => h.id === handleId) : handles?.[0]) ?? null;
	return handle && withAbsolutePosition ? {
		...handle,
		...getHandlePosition(node, handle, handle.position, true)
	} : handle;
}
function getHandleType(edgeUpdaterType, handleDomNode) {
	if (edgeUpdaterType) return edgeUpdaterType;
	else if (handleDomNode?.classList.contains("target")) return "target";
	else if (handleDomNode?.classList.contains("source")) return "source";
	return null;
}
function isConnectionValid(isInsideConnectionRadius, isHandleValid) {
	let isValid = null;
	if (isHandleValid) isValid = true;
	else if (isInsideConnectionRadius && !isHandleValid) isValid = false;
	return isValid;
}
var alwaysValid = () => true;
function onPointerDown(event, { connectionMode, connectionRadius, handleId, nodeId, edgeUpdaterType, isTarget, domNode, nodeLookup, lib, autoPanOnConnect, flowId, panBy, cancelConnection, onConnectStart, onConnect, onConnectEnd, isValidConnection = alwaysValid, onReconnectEnd, updateConnection, getTransform, getFromHandle, autoPanSpeed, dragThreshold = 1, handleDomNode }) {
	const doc = getHostForElement(event.target);
	let autoPanId = 0;
	let closestHandle;
	const { x, y } = getEventPosition(event);
	const handleType = getHandleType(edgeUpdaterType, handleDomNode);
	const containerBounds = domNode?.getBoundingClientRect();
	let connectionStarted = false;
	if (!containerBounds || !handleType) return;
	const fromHandleInternal = getHandle(nodeId, handleType, handleId, nodeLookup, connectionMode);
	if (!fromHandleInternal) return;
	let position = getEventPosition(event, containerBounds);
	let autoPanStarted = false;
	let connection = null;
	let isValid = false;
	let resultHandleDomNode = null;
	function autoPan() {
		if (!autoPanOnConnect || !containerBounds) return;
		const [x, y] = calcAutoPan(position, containerBounds, autoPanSpeed);
		panBy({
			x,
			y
		});
		autoPanId = requestAnimationFrame(autoPan);
	}
	const fromHandle = {
		...fromHandleInternal,
		nodeId,
		type: handleType,
		position: fromHandleInternal.position
	};
	const fromInternalNode = nodeLookup.get(nodeId);
	let previousConnection = {
		inProgress: true,
		isValid: null,
		from: getHandlePosition(fromInternalNode, fromHandle, "left", true),
		fromHandle,
		fromPosition: fromHandle.position,
		fromNode: fromInternalNode,
		to: position,
		toHandle: null,
		toPosition: oppositePosition[fromHandle.position],
		toNode: null,
		pointer: position
	};
	function startConnection() {
		connectionStarted = true;
		updateConnection(previousConnection);
		onConnectStart?.(event, {
			nodeId,
			handleId,
			handleType
		});
	}
	if (dragThreshold === 0) startConnection();
	function onPointerMove(event) {
		if (!connectionStarted) {
			const { x: evtX, y: evtY } = getEventPosition(event);
			const dx = evtX - x;
			const dy = evtY - y;
			if (!(dx * dx + dy * dy > dragThreshold * dragThreshold)) return;
			startConnection();
		}
		if (!getFromHandle() || !fromHandle) {
			onPointerUp(event);
			return;
		}
		const transform = getTransform();
		position = getEventPosition(event, containerBounds);
		closestHandle = getClosestHandle(pointToRendererPoint(position, transform, false, [1, 1]), connectionRadius, nodeLookup, fromHandle);
		if (!autoPanStarted) {
			autoPan();
			autoPanStarted = true;
		}
		const result = isValidHandle(event, {
			handle: closestHandle,
			connectionMode,
			fromNodeId: nodeId,
			fromHandleId: handleId,
			fromType: isTarget ? "target" : "source",
			isValidConnection,
			doc,
			lib,
			flowId,
			nodeLookup
		});
		resultHandleDomNode = result.handleDomNode;
		connection = result.connection;
		isValid = isConnectionValid(!!closestHandle, result.isValid);
		const fromInternalNode = nodeLookup.get(nodeId);
		const from = fromInternalNode ? getHandlePosition(fromInternalNode, fromHandle, "left", true) : previousConnection.from;
		const newConnection = {
			...previousConnection,
			from,
			isValid,
			to: result.toHandle && isValid ? rendererPointToPoint({
				x: result.toHandle.x,
				y: result.toHandle.y
			}, transform) : position,
			toHandle: result.toHandle,
			toPosition: isValid && result.toHandle ? result.toHandle.position : oppositePosition[fromHandle.position],
			toNode: result.toHandle ? nodeLookup.get(result.toHandle.nodeId) : null,
			pointer: position
		};
		updateConnection(newConnection);
		previousConnection = newConnection;
	}
	function onPointerUp(event) {
		if ("touches" in event && event.touches.length > 0) return;
		if (connectionStarted) {
			if ((closestHandle || resultHandleDomNode) && connection && isValid) onConnect?.(connection);
			const { inProgress, ...connectionState } = previousConnection;
			const finalConnectionState = {
				...connectionState,
				to: pointToRendererPoint(previousConnection.to, getTransform()),
				toPosition: previousConnection.toHandle ? previousConnection.toPosition : null
			};
			onConnectEnd?.(event, finalConnectionState);
			if (edgeUpdaterType) onReconnectEnd?.(event, finalConnectionState);
		}
		cancelConnection();
		cancelAnimationFrame(autoPanId);
		autoPanStarted = false;
		isValid = false;
		connection = null;
		resultHandleDomNode = null;
		doc.removeEventListener("mousemove", onPointerMove);
		doc.removeEventListener("mouseup", onPointerUp);
		doc.removeEventListener("touchmove", onPointerMove);
		doc.removeEventListener("touchend", onPointerUp);
	}
	doc.addEventListener("mousemove", onPointerMove);
	doc.addEventListener("mouseup", onPointerUp);
	doc.addEventListener("touchmove", onPointerMove);
	doc.addEventListener("touchend", onPointerUp);
}
function isValidHandle(event, { handle, connectionMode, fromNodeId, fromHandleId, fromType, doc, lib, flowId, isValidConnection = alwaysValid, nodeLookup }) {
	const isTarget = fromType === "target";
	const handleDomNode = handle ? doc.querySelector(`.${lib}-flow__handle[data-id="${flowId}-${handle?.nodeId}-${handle?.id}-${handle?.type}"]`) : null;
	const { x, y } = getEventPosition(event);
	const handleBelow = doc.elementFromPoint(x, y);
	const handleToCheck = handleBelow?.classList.contains(`${lib}-flow__handle`) ? handleBelow : handleDomNode;
	const result = {
		handleDomNode: handleToCheck,
		isValid: false,
		connection: null,
		toHandle: null
	};
	if (handleToCheck) {
		const handleType = getHandleType(void 0, handleToCheck);
		const handleNodeId = handleToCheck.getAttribute("data-nodeid");
		const handleId = handleToCheck.getAttribute("data-handleid");
		const connectable = handleToCheck.classList.contains("connectable");
		const connectableEnd = handleToCheck.classList.contains("connectableend");
		if (!handleNodeId || !handleType) return result;
		const connection = {
			source: isTarget ? handleNodeId : fromNodeId,
			sourceHandle: isTarget ? handleId : fromHandleId,
			target: isTarget ? fromNodeId : handleNodeId,
			targetHandle: isTarget ? fromHandleId : handleId
		};
		result.connection = connection;
		result.isValid = connectable && connectableEnd && (connectionMode === "strict" ? isTarget && handleType === "source" || !isTarget && handleType === "target" : handleNodeId !== fromNodeId || handleId !== fromHandleId) && isValidConnection(connection);
		result.toHandle = getHandle(handleNodeId, handleType, handleId, nodeLookup, connectionMode, true);
	}
	return result;
}
var XYHandle = {
	onPointerDown,
	isValid: isValidHandle
};
function XYMinimap({ domNode, panZoom, getTransform, getViewScale }) {
	const selection = select(domNode);
	function update({ translateExtent, width, height, zoomStep = 1, pannable = true, zoomable = true, inversePan = false }) {
		const zoomHandler = (event) => {
			const sourceEvent = event.sourceEvent;
			if (!isWheelEvent(sourceEvent) || !panZoom) return;
			const transform = getTransform();
			const factor = sourceEvent.ctrlKey && isMacOs() ? 10 : 1;
			const pinchDelta = -sourceEvent.deltaY * (sourceEvent.deltaMode === 1 ? .05 : sourceEvent.deltaMode ? 1 : .002) * zoomStep;
			const nextZoom = transform[2] * Math.pow(2, pinchDelta * factor);
			panZoom.scaleTo(nextZoom);
		};
		let panStart = [0, 0];
		const panStartHandler = (event) => {
			const sourceEvent = event.sourceEvent;
			if (!isPointerEvent(sourceEvent)) return;
			if (sourceEvent.type === "mousedown" || sourceEvent.type === "touchstart") panStart = getTouchPoint(sourceEvent);
		};
		const panHandler = (event) => {
			const transform = getTransform();
			const sourceEvent = event.sourceEvent;
			if (!isPointerEvent(sourceEvent) || isWheelEvent(sourceEvent) || !panZoom) return;
			const panCurrent = getTouchPoint(sourceEvent);
			const panDelta = [panCurrent[0] - panStart[0], panCurrent[1] - panStart[1]];
			panStart = panCurrent;
			const moveScale = getViewScale() * Math.max(transform[2], Math.log(transform[2])) * (inversePan ? -1 : 1);
			const position = {
				x: transform[0] - panDelta[0] * moveScale,
				y: transform[1] - panDelta[1] * moveScale
			};
			const extent = [[0, 0], [width, height]];
			panZoom.setViewportConstrained({
				x: position.x,
				y: position.y,
				zoom: transform[2]
			}, extent, translateExtent);
		};
		const zoomAndPanHandler = zoom().on("start", panStartHandler).on("zoom", pannable ? panHandler : null).on("zoom.wheel", zoomable ? zoomHandler : null);
		selection.call(zoomAndPanHandler, {});
	}
	function destroy() {
		selection.on("zoom", null);
	}
	return {
		update,
		destroy,
		pointer
	};
}
var transformToViewport = (transform) => ({
	x: transform.x,
	y: transform.y,
	zoom: transform.k
});
var viewportToTransform = ({ x, y, zoom }) => identity$1.translate(x, y).scale(zoom);
var isWrappedWithClass = (event, className) => {
	if (!className) return false;
	const target = event.target;
	return target instanceof Element && !!target.closest(`.${className}`);
};
var isLeftClickPan = (panOnDrag) => panOnDrag === true || Array.isArray(panOnDrag) && panOnDrag.includes(0);
var isRightClickPan = (panOnDrag, usedButton) => usedButton === 2 && Array.isArray(panOnDrag) && panOnDrag.includes(2);
var defaultEase = (t) => ((t *= 2) <= 1 ? t * t * t : (t -= 2) * t * t + 2) / 2;
var getD3Transition = (selection, duration = 0, ease = defaultEase, onEnd = () => {}) => {
	const hasDuration = typeof duration === "number" && duration > 0;
	if (!hasDuration) onEnd(true);
	return hasDuration ? selection.transition().duration(duration).ease(ease).on("end", () => onEnd(true)).on("interrupt cancel", () => onEnd(false)) : selection;
};
var wheelDelta = (event) => {
	const factor = event.ctrlKey && isMacOs() ? 10 : 1;
	return -event.deltaY * (event.deltaMode === 1 ? .05 : event.deltaMode ? 1 : .002) * factor;
};
function createPanOnScrollHandler({ zoomPanValues, noWheelClassName, d3Selection, d3Zoom, panOnScrollMode, panOnScrollSpeed, zoomOnPinch, onPanZoomStart, onPanZoom, onPanZoomEnd }) {
	return (event) => {
		if (isWrappedWithClass(event, noWheelClassName)) {
			if (event.ctrlKey) event.preventDefault();
			return false;
		}
		event.preventDefault();
		event.stopImmediatePropagation();
		const currentZoom = d3Selection.property("__zoom").k || 1;
		if (event.ctrlKey && zoomOnPinch) {
			const point = pointer(event);
			const pinchDelta = wheelDelta(event);
			const zoom = currentZoom * Math.pow(2, pinchDelta);
			d3Zoom.scaleTo(d3Selection, zoom, point, event);
			return;
		}
		const deltaNormalize = event.deltaMode === 1 ? 20 : 1;
		let deltaX = panOnScrollMode === "vertical" ? 0 : event.deltaX * deltaNormalize;
		let deltaY = panOnScrollMode === "horizontal" ? 0 : event.deltaY * deltaNormalize;
		if (!isMacOs() && event.shiftKey && panOnScrollMode !== "vertical") {
			deltaX = event.deltaY * deltaNormalize;
			deltaY = 0;
		}
		d3Zoom.translateBy(d3Selection, -(deltaX / currentZoom) * panOnScrollSpeed, -(deltaY / currentZoom) * panOnScrollSpeed, { internal: true });
		const nextViewport = transformToViewport(d3Selection.property("__zoom"));
		clearTimeout(zoomPanValues.panScrollTimeout);
		if (!zoomPanValues.isPanScrolling) {
			zoomPanValues.isPanScrolling = true;
			onPanZoomStart?.(event, nextViewport);
		} else onPanZoom?.(event, nextViewport);
		zoomPanValues.panScrollTimeout = setTimeout(() => {
			onPanZoomEnd?.(event, nextViewport);
			zoomPanValues.isPanScrolling = false;
		}, 150);
	};
}
function createZoomOnScrollHandler({ noWheelClassName, preventScrolling, d3ZoomHandler }) {
	return function(event, d) {
		const isWheel = event.type === "wheel";
		const preventZoom = !preventScrolling && isWheel && !event.ctrlKey;
		const hasNoWheelClass = isWrappedWithClass(event, noWheelClassName);
		if (event.ctrlKey && isWheel && hasNoWheelClass) event.preventDefault();
		if (preventZoom || hasNoWheelClass) return null;
		event.preventDefault();
		d3ZoomHandler.call(this, event, d);
	};
}
function startMove(zoomPanValues, sourceEvent, onPanZoomStart) {
	const pointerDrag = zoomPanValues.pointerDrag;
	if (!pointerDrag || pointerDrag.moveStarted) return;
	pointerDrag.moveStarted = true;
	onPanZoomStart?.(sourceEvent, zoomPanValues.prevViewport);
}
function startPointerDrag(zoomPanValues, sourceEvent, onDraggingChange, onPanZoomStart) {
	const pointerDrag = zoomPanValues.pointerDrag;
	if (!pointerDrag) return;
	startMove(zoomPanValues, sourceEvent, onPanZoomStart);
	pointerDrag.dragging = true;
	if (!pointerDrag.isTouch) onDraggingChange(true);
}
function isPointerMove(sourceEvent) {
	return sourceEvent?.type === "mousemove" || sourceEvent?.type === "touchmove";
}
function getPointerPosition$1(sourceEvent, touchId) {
	if (!("touches" in sourceEvent)) return sourceEvent;
	return Array.from(sourceEvent.touches).find((touch) => touch.identifier === touchId) ?? null;
}
function createPanZoomStartHandler({ zoomPanValues, paneDragThreshold, onDraggingChange, onPanZoomStart }) {
	return (event) => {
		const sourceEvent = event.sourceEvent;
		if (!sourceEvent || sourceEvent.internal) return;
		const viewport = transformToViewport(event.transform);
		zoomPanValues.mouseButton = "button" in sourceEvent ? sourceEvent.button : 0;
		zoomPanValues.isZoomingOrPanning = true;
		zoomPanValues.prevViewport = viewport;
		zoomPanValues.pointerDrag = null;
		const isTouch = sourceEvent.type === "touchstart";
		if (sourceEvent.type === "mousedown" || isTouch) {
			const touch = isTouch ? sourceEvent.touches[0] : null;
			const { clientX, clientY } = touch ?? sourceEvent;
			zoomPanValues.pointerDrag = {
				isTouch,
				touchId: touch?.identifier ?? null,
				startX: clientX,
				startY: clientY,
				startTransform: event.transform,
				thresholdCrossed: false,
				lastMove: null,
				moveStarted: false,
				dragging: false
			};
			if (paneDragThreshold === 0) startPointerDrag(zoomPanValues, sourceEvent, onDraggingChange, onPanZoomStart);
			return;
		}
		onPanZoomStart?.(sourceEvent, viewport);
	};
}
function createPanZoomHandler({ zoomPanValues, d3Selection, paneDragThreshold, onDraggingChange, onTransformChange, onPanZoomStart, onPanZoom }) {
	return (event) => {
		const sourceEvent = event.sourceEvent;
		const pointerDrag = zoomPanValues.pointerDrag;
		if (pointerDrag) {
			const isMove = isPointerMove(sourceEvent) && sourceEvent !== pointerDrag.lastMove;
			if (isMove) pointerDrag.lastMove = sourceEvent;
			if (isMove && !pointerDrag.thresholdCrossed) {
				const position = getPointerPosition$1(sourceEvent, pointerDrag.touchId);
				const isMultiTouch = "touches" in sourceEvent && sourceEvent.touches.length > 1;
				if (!position || isMultiTouch) pointerDrag.thresholdCrossed = true;
				else {
					const dx = position.clientX - pointerDrag.startX;
					const dy = position.clientY - pointerDrag.startY;
					pointerDrag.thresholdCrossed = dx * dx + dy * dy > paneDragThreshold * paneDragThreshold;
				}
			}
			if (!pointerDrag.dragging) {
				if (!isMove) {
					pointerDrag.startTransform = event.transform;
					if (!sourceEvent?.internal) startMove(zoomPanValues, sourceEvent, onPanZoomStart);
				} else if (pointerDrag.thresholdCrossed) startPointerDrag(zoomPanValues, sourceEvent, onDraggingChange, onPanZoomStart);
				else {
					d3Selection.property("__zoom", pointerDrag.startTransform);
					return;
				}
			}
		}
		if (!sourceEvent?.sync) onTransformChange([
			event.transform.x,
			event.transform.y,
			event.transform.k
		]);
		if (onPanZoom && !sourceEvent?.internal && (!pointerDrag || pointerDrag.moveStarted)) onPanZoom?.(event.sourceEvent, transformToViewport(event.transform));
	};
}
function createPanZoomEndHandler({ zoomPanValues, panOnDrag, panOnScroll, onDraggingChange, onPanZoomEnd, onPaneContextMenu }) {
	return (event) => {
		if (event.sourceEvent?.internal) return;
		zoomPanValues.isZoomingOrPanning = false;
		const pointerDrag = zoomPanValues.pointerDrag;
		zoomPanValues.pointerDrag = null;
		if (onPaneContextMenu && isRightClickPan(panOnDrag, zoomPanValues.mouseButton ?? 0) && !pointerDrag?.thresholdCrossed && event.sourceEvent) onPaneContextMenu(event.sourceEvent);
		if (pointerDrag && !pointerDrag.moveStarted) return;
		onDraggingChange(false);
		if (onPanZoomEnd) {
			const viewport = transformToViewport(event.transform);
			zoomPanValues.prevViewport = viewport;
			clearTimeout(zoomPanValues.timerId);
			zoomPanValues.timerId = setTimeout(() => {
				onPanZoomEnd?.(event.sourceEvent, viewport);
			}, panOnScroll ? 150 : 0);
		}
	};
}
function createFilter({ panActivationKeyPressed, zoomActivationKeyPressed, zoomOnScroll, zoomOnPinch, panOnDrag, panOnScroll, zoomOnDoubleClick, userSelectionActive, noWheelClassName, noPanClassName, lib, connectionInProgress }) {
	return (event) => {
		const zoomScroll = zoomActivationKeyPressed || zoomOnScroll;
		const pinchZoom = zoomOnPinch && event.ctrlKey;
		const isWheelEvent = event.type === "wheel";
		if ((panOnDrag === true || Array.isArray(panOnDrag) && panOnDrag.includes(1)) && isMouseEvent(event) && event.button === 1 && event.type === "mousedown" && (isWrappedWithClass(event, `${lib}-flow__node`) || isWrappedWithClass(event, `${lib}-flow__edge`) || isWrappedWithClass(event, `${lib}-flow__selection`) || isWrappedWithClass(event, `${lib}-flow__nodesselection`))) return true;
		if (!panOnDrag && !zoomScroll && !panOnScroll && !zoomOnDoubleClick && !zoomOnPinch) return false;
		if (userSelectionActive) return false;
		if (connectionInProgress && !isWheelEvent) return false;
		if (isWrappedWithClass(event, noWheelClassName) && isWheelEvent) return false;
		if (isWrappedWithClass(event, noPanClassName) && (!isWheelEvent || panOnScroll && isWheelEvent && !zoomActivationKeyPressed)) return false;
		if (!zoomOnPinch && event.ctrlKey && isWheelEvent) return false;
		if (!zoomOnPinch && isTouchEvent(event) && event.type === "touchstart" && event.touches.length > 1) {
			event.preventDefault();
			return false;
		}
		if (!zoomScroll && !panOnScroll && !pinchZoom && isWheelEvent) return false;
		if (!panOnDrag && (event.type === "mousedown" || event.type === "touchstart")) return false;
		if (Array.isArray(panOnDrag) && isMouseEvent(event) && event.type === "mousedown" && !panOnDrag.includes(event.button)) return false;
		const button = isMouseEvent(event) ? event.button : 0;
		const buttonAllowed = Array.isArray(panOnDrag) && panOnDrag.includes(button) || button <= 1;
		return (!event.ctrlKey || isWheelEvent || panActivationKeyPressed) && buttonAllowed;
	};
}
function XYPanZoom({ domNode, minZoom, maxZoom, translateExtent, viewport, onPanZoom, onPanZoomStart, onPanZoomEnd, onDraggingChange }) {
	const zoomPanValues = {
		isZoomingOrPanning: false,
		prevViewport: {
			x: 0,
			y: 0,
			zoom: 0
		},
		mouseButton: 0,
		timerId: void 0,
		panScrollTimeout: void 0,
		isPanScrolling: false,
		pointerDrag: null
	};
	const bbox = domNode.getBoundingClientRect();
	let cachedExtent = [[0, 0], [bbox.width, bbox.height]];
	const extentResizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver((entries) => {
		const entry = entries[0];
		if (entry?.contentRect) cachedExtent = [[0, 0], [entry.contentRect.width, entry.contentRect.height]];
	}) : null;
	extentResizeObserver?.observe(domNode);
	const d3ZoomInstance = zoom().extent(() => cachedExtent).scaleExtent([minZoom, maxZoom]).translateExtent(translateExtent);
	const d3Selection = select(domNode).call(d3ZoomInstance);
	setViewportConstrained({
		x: viewport.x,
		y: viewport.y,
		zoom: clamp$1(viewport.zoom, minZoom, maxZoom)
	}, [[0, 0], [bbox.width, bbox.height]], translateExtent);
	const d3ZoomHandler = d3Selection.on("wheel.zoom");
	const d3DblClickZoomHandler = d3Selection.on("dblclick.zoom");
	d3ZoomInstance.wheelDelta(wheelDelta);
	async function setTransform(transform, options) {
		if (d3Selection) return new Promise((resolve) => {
			d3ZoomInstance?.interpolate(options?.interpolate === "linear" ? value : zoom$1).transform(getD3Transition(d3Selection, options?.duration, options?.ease, resolve), transform);
		});
		return false;
	}
	function update({ noWheelClassName, noPanClassName, onPaneContextMenu, userSelectionActive, panOnScroll, panOnDrag, panOnScrollMode, panOnScrollSpeed, preventScrolling, zoomOnPinch, zoomOnScroll, zoomOnDoubleClick, panActivationKeyPressed = false, zoomActivationKeyPressed, lib, onTransformChange, connectionInProgress, paneDragThreshold }) {
		if (userSelectionActive && !zoomPanValues.isZoomingOrPanning) d3ZoomInstance.on("zoom", null);
		const isPanOnScroll = panOnScroll && !zoomActivationKeyPressed && !userSelectionActive;
		const dragThreshold = isNumeric(paneDragThreshold) && paneDragThreshold > 0 ? paneDragThreshold : 0;
		d3ZoomInstance.clickDistance(dragThreshold);
		const wheelHandler = isPanOnScroll ? createPanOnScrollHandler({
			zoomPanValues,
			noWheelClassName,
			d3Selection,
			d3Zoom: d3ZoomInstance,
			panOnScrollMode,
			panOnScrollSpeed,
			zoomOnPinch,
			onPanZoomStart,
			onPanZoom,
			onPanZoomEnd
		}) : createZoomOnScrollHandler({
			noWheelClassName,
			preventScrolling,
			d3ZoomHandler
		});
		d3Selection.on("wheel.zoom", wheelHandler, { passive: false });
		const startHandler = createPanZoomStartHandler({
			zoomPanValues,
			paneDragThreshold: dragThreshold,
			onDraggingChange,
			onPanZoomStart
		});
		d3ZoomInstance.on("start", startHandler);
		const panZoomHandler = createPanZoomHandler({
			zoomPanValues,
			d3Selection,
			paneDragThreshold: dragThreshold,
			onPanZoomStart,
			onPanZoom,
			onDraggingChange,
			onTransformChange
		});
		d3ZoomInstance.on("zoom", panZoomHandler);
		const panZoomEndHandler = createPanZoomEndHandler({
			zoomPanValues,
			panOnDrag,
			panOnScroll,
			onPaneContextMenu,
			onPanZoomEnd,
			onDraggingChange
		});
		d3ZoomInstance.on("end", panZoomEndHandler);
		const filter = createFilter({
			panActivationKeyPressed,
			zoomActivationKeyPressed,
			panOnDrag,
			zoomOnScroll,
			panOnScroll,
			zoomOnDoubleClick,
			zoomOnPinch,
			userSelectionActive,
			noPanClassName,
			noWheelClassName,
			lib,
			connectionInProgress
		});
		d3ZoomInstance.filter(filter);
		if (zoomOnDoubleClick) d3Selection.on("dblclick.zoom", d3DblClickZoomHandler);
		else d3Selection.on("dblclick.zoom", null);
	}
	function destroy() {
		d3ZoomInstance.on("zoom", null);
		extentResizeObserver?.disconnect();
	}
	async function setViewportConstrained(viewport, extent, translateExtent) {
		const nextTransform = viewportToTransform(viewport);
		const contrainedTransform = d3ZoomInstance?.constrain()(nextTransform, extent, translateExtent);
		if (contrainedTransform) await setTransform(contrainedTransform);
		return contrainedTransform;
	}
	async function setViewport(viewport, options) {
		return setTransform(viewportToTransform(viewport), options);
	}
	function syncViewport(viewport) {
		if (d3Selection) {
			const nextTransform = viewportToTransform(viewport);
			const currentTransform = d3Selection.property("__zoom");
			if (currentTransform.k !== viewport.zoom || currentTransform.x !== viewport.x || currentTransform.y !== viewport.y) d3ZoomInstance?.transform(d3Selection, nextTransform, null, { sync: true });
		}
	}
	function getViewport() {
		const transform$1 = d3Selection ? transform(d3Selection.node()) : {
			x: 0,
			y: 0,
			k: 1
		};
		return {
			x: transform$1.x,
			y: transform$1.y,
			zoom: transform$1.k
		};
	}
	async function scaleTo(zoom, options) {
		if (d3Selection) return new Promise((resolve) => {
			d3ZoomInstance?.interpolate(options?.interpolate === "linear" ? value : zoom$1).scaleTo(getD3Transition(d3Selection, options?.duration, options?.ease, resolve), zoom);
		});
		return false;
	}
	async function scaleBy(factor, options) {
		if (d3Selection) return new Promise((resolve) => {
			d3ZoomInstance?.interpolate(options?.interpolate === "linear" ? value : zoom$1).scaleBy(getD3Transition(d3Selection, options?.duration, options?.ease, resolve), factor);
		});
		return false;
	}
	function setScaleExtent(scaleExtent) {
		d3ZoomInstance?.scaleExtent(scaleExtent);
	}
	function setTranslateExtent(translateExtent) {
		d3ZoomInstance?.translateExtent(translateExtent);
	}
	return {
		update,
		destroy,
		setViewport,
		setViewportConstrained,
		getViewport,
		scaleTo,
		scaleBy,
		setScaleExtent,
		setTranslateExtent,
		syncViewport
	};
}
/**
* Used to determine the variant of the resize control
*
* @public
*/
var ResizeControlVariant = /* @__PURE__ */ function(ResizeControlVariant) {
	ResizeControlVariant["Line"] = "line";
	ResizeControlVariant["Handle"] = "handle";
	return ResizeControlVariant;
}({});
/**
* Get all connecting edges for a given set of nodes
* @param width - new width of the node
* @param prevWidth - previous width of the node
* @param height - new height of the node
* @param prevHeight - previous height of the node
* @param affectsX - whether to invert the resize direction for the x axis
* @param affectsY - whether to invert the resize direction for the y axis
* @returns array of two numbers representing the direction of the resize for each axis, 0 = no change, 1 = increase, -1 = decrease
*/
function getResizeDirection({ width, prevWidth, height, prevHeight, affectsX, affectsY }) {
	const deltaWidth = width - prevWidth;
	const deltaHeight = height - prevHeight;
	const direction = [deltaWidth > 0 ? 1 : deltaWidth < 0 ? -1 : 0, deltaHeight > 0 ? 1 : deltaHeight < 0 ? -1 : 0];
	if (deltaWidth && affectsX) direction[0] = direction[0] * -1;
	if (deltaHeight && affectsY) direction[1] = direction[1] * -1;
	return direction;
}
/**
* Parses the control position that is being dragged to dimensions that are being resized
* @param controlPosition - position of the control that is being dragged
* @returns isHorizontal, isVertical, affectsX, affectsY,
*/
function getControlDirection(controlPosition) {
	return {
		isHorizontal: controlPosition.includes("right") || controlPosition.includes("left"),
		isVertical: controlPosition.includes("bottom") || controlPosition.includes("top"),
		affectsX: controlPosition.includes("left"),
		affectsY: controlPosition.includes("top")
	};
}
function getLowerExtentClamp(lowerExtent, lowerBound) {
	return Math.max(0, lowerBound - lowerExtent);
}
function getUpperExtentClamp(upperExtent, upperBound) {
	return Math.max(0, upperExtent - upperBound);
}
function getSizeClamp(size, minSize, maxSize) {
	return Math.max(0, minSize - size, size - maxSize);
}
function xor(a, b) {
	return a ? !b : b;
}
/**
* Calculates new width & height and x & y of node after resize based on pointer position
* @description - Buckle up, this is a chunky one... If you want to determine the new dimensions of a node after a resize,
* you have to account for all possible restrictions: min/max width/height of the node, the maximum extent the node is allowed
* to move in (in this case: resize into) determined by the parent node, the minimal extent determined by child nodes
* with expandParent or extent: 'parent' set and oh yeah, these things also have to work with keepAspectRatio!
* The way this is done is by determining how much each of these restricting actually restricts the resize and then applying the
* strongest restriction. Because the resize affects x, y and width, height and width, height of a opposing side with keepAspectRatio,
* the resize amount is always kept in distX & distY amount (the distance in mouse movement)
* Instead of clamping each value, we first calculate the biggest 'clamp' (for the lack of a better name) and then apply it to all values.
* To complicate things nodeOrigin has to be taken into account as well. This is done by offsetting the nodes as if their origin is [0, 0],
* then calculating the restrictions as usual
* @param startValues - starting values of resize
* @param controlDirection - dimensions affected by the resize
* @param pointerPosition - the current pointer position corrected for snapping
* @param boundaries - minimum and maximum dimensions of the node
* @param keepAspectRatio - prevent changes of asprect ratio
* @returns x, y, width and height of the node after resize
*/
function getDimensionsAfterResize(startValues, controlDirection, pointerPosition, boundaries, keepAspectRatio, nodeOrigin, extent, childExtent) {
	let { affectsX, affectsY } = controlDirection;
	const { isHorizontal, isVertical } = controlDirection;
	const isDiagonal = isHorizontal && isVertical;
	const { xSnapped, ySnapped } = pointerPosition;
	const { minWidth, maxWidth, minHeight, maxHeight } = boundaries;
	const { x: startX, y: startY, width: startWidth, height: startHeight, aspectRatio } = startValues;
	let distX = Math.floor(isHorizontal ? xSnapped - startValues.pointerX : 0);
	let distY = Math.floor(isVertical ? ySnapped - startValues.pointerY : 0);
	const newWidth = startWidth + (affectsX ? -distX : distX);
	const newHeight = startHeight + (affectsY ? -distY : distY);
	const originOffsetX = -nodeOrigin[0] * startWidth;
	const originOffsetY = -nodeOrigin[1] * startHeight;
	let clampX = getSizeClamp(newWidth, minWidth, maxWidth);
	let clampY = getSizeClamp(newHeight, minHeight, maxHeight);
	if (extent) {
		let xExtentClamp = 0;
		let yExtentClamp = 0;
		if (affectsX && distX < 0) xExtentClamp = getLowerExtentClamp(startX + distX + originOffsetX, extent[0][0]);
		else if (!affectsX && distX > 0) xExtentClamp = getUpperExtentClamp(startX + newWidth + originOffsetX, extent[1][0]);
		if (affectsY && distY < 0) yExtentClamp = getLowerExtentClamp(startY + distY + originOffsetY, extent[0][1]);
		else if (!affectsY && distY > 0) yExtentClamp = getUpperExtentClamp(startY + newHeight + originOffsetY, extent[1][1]);
		clampX = Math.max(clampX, xExtentClamp);
		clampY = Math.max(clampY, yExtentClamp);
	}
	if (childExtent) {
		let xExtentClamp = 0;
		let yExtentClamp = 0;
		if (affectsX && distX > 0) xExtentClamp = getUpperExtentClamp(startX + distX, childExtent[0][0]);
		else if (!affectsX && distX < 0) xExtentClamp = getLowerExtentClamp(startX + newWidth, childExtent[1][0]);
		if (affectsY && distY > 0) yExtentClamp = getUpperExtentClamp(startY + distY, childExtent[0][1]);
		else if (!affectsY && distY < 0) yExtentClamp = getLowerExtentClamp(startY + newHeight, childExtent[1][1]);
		clampX = Math.max(clampX, xExtentClamp);
		clampY = Math.max(clampY, yExtentClamp);
	}
	if (keepAspectRatio) {
		if (isHorizontal) {
			const aspectHeightClamp = getSizeClamp(newWidth / aspectRatio, minHeight, maxHeight) * aspectRatio;
			clampX = Math.max(clampX, aspectHeightClamp);
			if (extent) {
				const aspectExtentClamp = !affectsX && !affectsY || affectsX && !affectsY && isDiagonal ? getUpperExtentClamp(startY + originOffsetY + newWidth / aspectRatio, extent[1][1]) * aspectRatio : getLowerExtentClamp(startY + originOffsetY + (affectsX ? distX : -distX) / aspectRatio, extent[0][1]) * aspectRatio;
				clampX = Math.max(clampX, aspectExtentClamp);
			}
			if (childExtent) {
				const aspectExtentClamp = !affectsX && !affectsY || affectsX && !affectsY && isDiagonal ? getLowerExtentClamp(startY + newWidth / aspectRatio, childExtent[1][1]) * aspectRatio : getUpperExtentClamp(startY + (affectsX ? distX : -distX) / aspectRatio, childExtent[0][1]) * aspectRatio;
				clampX = Math.max(clampX, aspectExtentClamp);
			}
		}
		if (isVertical) {
			const aspectWidthClamp = getSizeClamp(newHeight * aspectRatio, minWidth, maxWidth) / aspectRatio;
			clampY = Math.max(clampY, aspectWidthClamp);
			if (extent) {
				const aspectExtentClamp = !affectsX && !affectsY || affectsY && !affectsX && isDiagonal ? getUpperExtentClamp(startX + newHeight * aspectRatio + originOffsetX, extent[1][0]) / aspectRatio : getLowerExtentClamp(startX + (affectsY ? distY : -distY) * aspectRatio + originOffsetX, extent[0][0]) / aspectRatio;
				clampY = Math.max(clampY, aspectExtentClamp);
			}
			if (childExtent) {
				const aspectExtentClamp = !affectsX && !affectsY || affectsY && !affectsX && isDiagonal ? getLowerExtentClamp(startX + newHeight * aspectRatio, childExtent[1][0]) / aspectRatio : getUpperExtentClamp(startX + (affectsY ? distY : -distY) * aspectRatio, childExtent[0][0]) / aspectRatio;
				clampY = Math.max(clampY, aspectExtentClamp);
			}
		}
	}
	distY = distY + (distY < 0 ? clampY : -clampY);
	distX = distX + (distX < 0 ? clampX : -clampX);
	if (keepAspectRatio) {
		if (isDiagonal) {
			if (newWidth > newHeight * aspectRatio) distY = (xor(affectsX, affectsY) ? -distX : distX) / aspectRatio;
			else distX = (xor(affectsX, affectsY) ? -distY : distY) * aspectRatio;
		} else if (isHorizontal) {
			distY = distX / aspectRatio;
			affectsY = affectsX;
		} else {
			distX = distY * aspectRatio;
			affectsX = affectsY;
		}
	}
	const x = affectsX ? startX + distX : startX;
	const y = affectsY ? startY + distY : startY;
	return {
		width: startWidth + (affectsX ? -distX : distX),
		height: startHeight + (affectsY ? -distY : distY),
		x: nodeOrigin[0] * distX * (!affectsX ? 1 : -1) + x,
		y: nodeOrigin[1] * distY * (!affectsY ? 1 : -1) + y
	};
}
var initPrevValues = {
	width: 0,
	height: 0,
	x: 0,
	y: 0
};
var initStartValues = {
	...initPrevValues,
	pointerX: 0,
	pointerY: 0,
	aspectRatio: 1
};
function nodeToChildExtent(child, parent, parentPosition) {
	const x = parentPosition.x + child.internals.positionAbsolute.x - parent.internals.positionAbsolute.x;
	const y = parentPosition.y + child.internals.positionAbsolute.y - parent.internals.positionAbsolute.y;
	const width = child.measured.width ?? 0;
	const height = child.measured.height ?? 0;
	return [[x, y], [x + width, y + height]];
}
function XYResizer({ domNode, nodeId, getStoreItems, onChange, onEnd }) {
	const selection = select(domNode);
	let params = {
		controlDirection: getControlDirection("bottom-right"),
		boundaries: {
			minWidth: 0,
			minHeight: 0,
			maxWidth: Number.MAX_VALUE,
			maxHeight: Number.MAX_VALUE
		},
		resizeDirection: void 0,
		keepAspectRatio: false
	};
	function update({ controlPosition, boundaries, keepAspectRatio, resizeDirection, onResizeStart, onResize, onResizeEnd, shouldResize }) {
		let prevValues = { ...initPrevValues };
		let startValues = { ...initStartValues };
		params = {
			boundaries,
			resizeDirection,
			keepAspectRatio,
			controlDirection: getControlDirection(controlPosition)
		};
		let node = void 0;
		let containerBounds = null;
		let childNodes = [];
		let parentNode = void 0;
		let nodeExtent = void 0;
		let childExtent = void 0;
		const dragHandler = drag().on("start", (event) => {
			const { nodeLookup, transform, snapGrid, snapToGrid, nodeOrigin, paneDomNode } = getStoreItems();
			node = nodeLookup.get(nodeId);
			if (!node) return;
			containerBounds = paneDomNode?.getBoundingClientRect() ?? null;
			const { xSnapped, ySnapped } = getPointerPosition(event.sourceEvent, {
				transform,
				snapGrid,
				snapToGrid,
				containerBounds
			});
			const width = node.measured.width ?? 0;
			const height = node.measured.height ?? 0;
			const origin = node.origin ?? nodeOrigin;
			const parentPosition = node.parentId ? nodeLookup.get(node.parentId)?.internals.positionAbsolute : void 0;
			prevValues = {
				width,
				height,
				x: node.internals.positionAbsolute.x - (parentPosition?.x ?? 0) + origin[0] * width,
				y: node.internals.positionAbsolute.y - (parentPosition?.y ?? 0) + origin[1] * height
			};
			startValues = {
				...prevValues,
				pointerX: xSnapped,
				pointerY: ySnapped,
				aspectRatio: prevValues.width / prevValues.height
			};
			parentNode = void 0;
			nodeExtent = isCoordinateExtent(node.extent) ? node.extent : void 0;
			if (node.parentId && (node.extent === "parent" || node.expandParent)) parentNode = nodeLookup.get(node.parentId);
			if (parentNode && node.extent === "parent") nodeExtent = [[0, 0], [parentNode.measured.width, parentNode.measured.height]];
			childNodes = [];
			childExtent = void 0;
			for (const [childId, child] of nodeLookup) if (child.parentId === nodeId) {
				childNodes.push({
					id: childId,
					position: { ...child.position },
					extent: child.extent
				});
				if (child.extent === "parent" || child.expandParent) {
					const extent = nodeToChildExtent(child, node, prevValues);
					if (childExtent) childExtent = [[Math.min(extent[0][0], childExtent[0][0]), Math.min(extent[0][1], childExtent[0][1])], [Math.max(extent[1][0], childExtent[1][0]), Math.max(extent[1][1], childExtent[1][1])]];
					else childExtent = extent;
				}
			}
			onResizeStart?.(event, { ...prevValues });
		}).on("drag", (event) => {
			const { transform, snapGrid, snapToGrid, nodeOrigin: storeNodeOrigin } = getStoreItems();
			const pointerPosition = getPointerPosition(event.sourceEvent, {
				transform,
				snapGrid,
				snapToGrid,
				containerBounds
			});
			const childChanges = [];
			if (!node) return;
			const { x: prevX, y: prevY, width: prevWidth, height: prevHeight } = prevValues;
			const change = {};
			const nodeOrigin = node.origin ?? storeNodeOrigin;
			const { width, height, x, y } = getDimensionsAfterResize(startValues, params.controlDirection, pointerPosition, params.boundaries, params.keepAspectRatio, nodeOrigin, nodeExtent, childExtent);
			const isWidthChange = width !== prevWidth;
			const isHeightChange = height !== prevHeight;
			const isXPosChange = x !== prevX && isWidthChange;
			const isYPosChange = y !== prevY && isHeightChange;
			if (!isXPosChange && !isYPosChange && !isWidthChange && !isHeightChange) return;
			const lastValid = {
				prevValues: { ...prevValues },
				startX: startValues.x,
				startY: startValues.y,
				childNodes: childNodes.map((child) => ({
					...child,
					position: { ...child.position }
				}))
			};
			if (isXPosChange || isYPosChange || nodeOrigin[0] === 1 || nodeOrigin[1] === 1) {
				change.x = isXPosChange ? x : prevValues.x;
				change.y = isYPosChange ? y : prevValues.y;
				prevValues.x = change.x;
				prevValues.y = change.y;
				if (childNodes.length > 0) {
					const xChange = x - prevX;
					const yChange = y - prevY;
					for (const childNode of childNodes) {
						childNode.position = {
							x: childNode.position.x - xChange + nodeOrigin[0] * (width - prevWidth),
							y: childNode.position.y - yChange + nodeOrigin[1] * (height - prevHeight)
						};
						childChanges.push(childNode);
					}
				}
			}
			if (isWidthChange || isHeightChange) {
				change.width = isWidthChange && (!params.resizeDirection || params.resizeDirection === "horizontal") ? width : prevValues.width;
				change.height = isHeightChange && (!params.resizeDirection || params.resizeDirection === "vertical") ? height : prevValues.height;
				prevValues.width = change.width;
				prevValues.height = change.height;
			}
			if (parentNode && node.expandParent) {
				const xLimit = nodeOrigin[0] * (change.width ?? 0);
				if (change.x && change.x < xLimit) {
					prevValues.x = xLimit;
					startValues.x = startValues.x - (change.x - xLimit);
				}
				const yLimit = nodeOrigin[1] * (change.height ?? 0);
				if (change.y && change.y < yLimit) {
					prevValues.y = yLimit;
					startValues.y = startValues.y - (change.y - yLimit);
				}
			}
			const direction = getResizeDirection({
				width: prevValues.width,
				prevWidth,
				height: prevValues.height,
				prevHeight,
				affectsX: params.controlDirection.affectsX,
				affectsY: params.controlDirection.affectsY
			});
			const nextValues = {
				...prevValues,
				direction
			};
			if (shouldResize?.(event, nextValues) === false) {
				prevValues = lastValid.prevValues;
				startValues.x = lastValid.startX;
				startValues.y = lastValid.startY;
				childNodes.forEach((child, i) => {
					child.position = lastValid.childNodes[i].position;
				});
				return;
			}
			onResize?.(event, nextValues);
			onChange(change, childChanges);
		}).on("end", (event) => {
			onResizeEnd?.(event, { ...prevValues });
			onEnd?.({ ...prevValues });
		});
		selection.call(dragHandler);
	}
	function destroy() {
		selection.on(".drag", null);
	}
	return {
		update,
		destroy
	};
}
function applyNodeChanges(nodes, nodeChanges) {
	return applyChanges(nodes, nodeChanges, applyNodeChange);
}
function applyEdgeChanges(edges, edgeChanges) {
	return applyChanges(edges, edgeChanges, applyEdgeChange);
}
function applyChanges(previousElements, changes, applyChange) {
	const newElements = [];
	const addedElements = changes.getNewElements();
	const addedIds = new Set(addedElements.map((element) => element.id));
	let isPreviousElement;
	for (const elements of [previousElements, addedElements]) {
		isPreviousElement = !isPreviousElement;
		elementsLoop: for (const element of elements) {
			if (!isPreviousElement && !addedIds.has(element.id)) continue;
			const elementChanges = changes.getForElement(element.id);
			if (!elementChanges.length) {
				newElements.push(element);
				addedIds.delete(element.id);
				continue;
			}
			let updatedElement = { ...element };
			for (const change of elementChanges) switch (change.type) {
				case "remove":
					addedIds.delete(element.id);
					continue elementsLoop;
				case "replace":
					updatedElement = { ...change.item };
					continue;
				default: applyChange(updatedElement, change);
			}
			newElements.push(updatedElement);
			addedIds.delete(element.id);
		}
	}
	return newElements;
}
function applyNodeChange(node, change) {
	switch (change.type) {
		case "select":
			node.selected = change.selected;
			break;
		case "position":
			if (typeof change.position !== "undefined") node.position = change.position;
			if (typeof change.dragging !== "undefined") node.dragging = change.dragging;
			break;
		case "dimensions":
			if (typeof change.dimensions !== "undefined") {
				node.measured = { ...change.dimensions };
				if (change.setAttributes === true || change.setAttributes === "width") node.width = change.dimensions.width;
				if (change.setAttributes === true || change.setAttributes === "height") node.height = change.dimensions.height;
			}
			if (typeof change.resizing === "boolean") node.resizing = change.resizing;
			break;
		case "update":
			Object.assign(node, change.item);
			break;
		case "data":
			node.data = change.replace ? change.data : {
				...node.data,
				...change.data
			};
			break;
		default: return;
	}
}
function applyEdgeChange(edge, change) {
	switch (change.type) {
		case "select":
			edge.selected = change.selected;
			break;
		case "update":
			Object.assign(edge, change.item);
			break;
		case "data":
			edge.data = change.replace ? change.data : {
				...edge.data,
				...change.data
			};
			break;
		default: return;
	}
}
function selectionChange(id, selected) {
	return {
		id,
		type: "select",
		selected
	};
}
function positionChange(id, position) {
	return {
		id,
		type: "position",
		position
	};
}
function dimensionChange(id, dimensions) {
	return {
		id,
		type: "dimensions",
		dimensions
	};
}
function removeChange(id) {
	return {
		id,
		type: "remove"
	};
}
function addChange(item) {
	return {
		id: item.id,
		item,
		type: "add"
	};
}
function replaceChange(item) {
	return {
		id: item.id,
		item,
		type: "replace"
	};
}
function _typeof(o) {
	"@babel/helpers - typeof";
	return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(o) {
		return typeof o;
	} : function(o) {
		return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o;
	}, _typeof(o);
}
function toPrimitive(t, e) {
	if ("object" != _typeof(t) || !t) return t;
	var r;
	if ("undefined" != typeof Symbol && void 0 !== (r = t[Symbol.toPrimitive])) {
		var i = r.call(t, e || "default");
		if ("object" != _typeof(i)) return i;
		throw new TypeError("@@toPrimitive must return a primitive value.");
	}
	return ("string" === e ? String : Number)(t);
}
function toPropertyKey(t) {
	var i = toPrimitive(t, "string");
	return "symbol" == _typeof(i) ? i : i + "";
}
function _defineProperty(e, r, t) {
	return (r = toPropertyKey(r)) in e ? Object.defineProperty(e, r, {
		value: t,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[r] = t, e;
}
var _Symbol$iterator = Symbol.iterator;
/**
* Tracks a batch of changes to be applied to either edges or nodes
* TODO: include a way to split ephemeral dimension changes to split
*
* @example
* ```ts
* const changes = new NodeChanges();
* changes.add({ id: '1', type: 'position', position: { x: 10, y: 20 } });
* const nextNodes = changes.applyTo(nodes);
* ```
*/
var Changeset = class {
	constructor(applyChanges) {
		this.applyChanges = applyChanges;
		_defineProperty(this, "changeTypes", {});
		_defineProperty(this, "changeMap", /* @__PURE__ */ new Map());
		_defineProperty(this, "addChanges", /* @__PURE__ */ new Map());
	}
	/**
	* Queues a change for an element.
	*
	* @example
	* ```ts
	* changes.add(selectionChange('1', true));
	* changes.add(positionChnage('1', { x: 0, y: 0 }));
	* ```
	*/
	add(change) {
		const newChanges = Array.isArray(change) ? change : [change];
		for (const change of newChanges) {
			this.changeTypes[change.type] = true;
			if (change.type === "add") {
				this.addChanges.set(change.id, change);
				continue;
			}
			const changes = this.changeMap.get(change.id);
			if (changes) changes.push(change);
			else this.changeMap.set(change.id, [change]);
		}
	}
	/**
	* Removes a specific change by object reference
	*
	* @example
	* ```ts
	* const change = { id: '1', type: 'select', selected: true };
	* changes.add(change);
	* changes.remove(change);
	* ```
	*/
	remove(change) {
		if (change.type === "add") {
			if (this.addChanges.get(change.id) === change) this.addChanges.delete(change.id);
			return;
		}
		const changes = this.changeMap.get(change.id);
		if (!changes) return;
		const index = changes.indexOf(change);
		if (index < 0) return;
		if (changes.length === 1) {
			this.changeMap.delete(change.id);
			return;
		}
		changes.splice(index, 1);
	}
	/**
	* Returns all queued changes for an element.
	*
	* @example
	* ```ts
	* const elementChanges = changes.getForElement('1');
	* ```
	*/
	getForElement(elementId) {
		return this.changeMap.get(elementId) || [];
	}
	/**
	* Clears every change for an element.
	*
	* @example
	* ```ts
	* changes.removeForElement('1');
	* ```
	*/
	removeForElement(elementId) {
		this.changeMap.delete(elementId);
		this.addChanges.delete(elementId);
	}
	/**
	* Clears all queued changes.
	*
	* @example
	* ```ts
	* changes.clear();
	* ```
	*/
	clear() {
		this.changeTypes = {};
		this.changeMap.clear();
		this.addChanges.clear();
	}
	/**
	* Returns true if there are no queued changes.
	*
	* @example
	* ```ts
	* if (changes.isEmpty()) return;
	* ```
	*/
	isEmpty() {
		return this.changeMap.size === 0 && this.addChanges.size === 0;
	}
	/**
	* Iterates over all queued changes.
	*
	* @example
	* ```ts
	* for (const change of changes) {
	*   console.log(change.type, change.id);
	* }
	* ```
	*/
	*[_Symbol$iterator]() {
		yield* this.addChanges.values();
		for (const changes of this.changeMap.values()) yield* changes;
	}
	/**
	* Returns all elements that are added by this changeset.
	*
	* @example
	* ```ts
	* const newElements = changes.getNewElements();
	* ```
	*/
	getNewElements() {
		const newElements = [];
		for (const change of this.addChanges.values()) newElements.push(change.item);
		return newElements;
	}
	/**
	* Returns all queued changes as a flat array.
	*
	* @example
	* ```ts
	* const list = changes.toArray();
	* ```
	*/
	toArray() {
		const array = [];
		for (const change of this.addChanges.values()) array.push(change);
		for (const changes of this.changeMap.values()) for (const change of changes) array.push(change);
		return array;
	}
	/**
	* Returns all changes of a given type (e.g. `'position'`, `'select'`).
	*
	* @example
	* ```ts
	* const positionChanges = changes.getByType('position');
	* ```
	*/
	getByType(changeType) {
		if (this.changeTypes[changeType]) {
			if (changeType === "add") return Array.from(this.addChanges.values());
			const changesOfType = [];
			for (const changes of this.changeMap.values()) for (const change of changes) if (change.type === changeType) changesOfType.push(change);
			return changesOfType;
		}
		return [];
	}
	/**
	* Applies the queued changes to an elements array and returns the result.
	*
	* @example
	* ```ts
	* const nextElements = changes.applyTo(elements);
	* ```
	*/
	applyTo(elements) {
		return this.applyChanges(elements, this);
	}
};
/**
* Defines a batch of changes to be applied to nodes
*
* @example
* ```ts
* const changes = new NodeChanges();
* changes.add({ id: '1', type: 'position', position: { x: 10, y: 20 } });
* const nextNodes = changes.applyTo(nodes);
* ```
*/
var NodeChangeset = class extends Changeset {
	constructor(changes) {
		super(applyNodeChanges);
		if (changes) this.add(changes);
	}
	/**
	* Returns all queued changes for a node.
	*
	* @example
	* ```ts
	* const nodeChanges = changes.getForNode('1');
	* ```
	*/
	getForNode(nodeId) {
		return this.getForElement(nodeId);
	}
	/**
	* Clears every change for a node.
	*
	* @example
	* ```ts
	* changes.removeForNode('1');
	* ```
	*/
	removeForNode(nodeId) {
		this.removeForElement(nodeId);
	}
	/**
	* Returns all nodes that are added by this changeset.
	*
	* @example
	* ```ts
	* const newNodes = changes.getNewNodes();
	* ```
	*/
	getNewNodes() {
		return this.getNewElements();
	}
};
/**
* Defines a batch of changes to be applied to the edges
*
* @example
* ```ts
* const changes = new EdgeChanges();
* changes.add({ id: 'e1', type: 'select', selected: true });
* const nextEdges = changes.applyTo(edges);
* ```
*/
var EdgeChangeset = class extends Changeset {
	constructor(changes) {
		super(applyEdgeChanges);
		if (changes) this.add(changes);
	}
	/**
	* Returns all queued changes for an edge.
	*
	* @example
	* ```ts
	* const edgeChanges = changes.getForEdge('e1');
	* ```
	*/
	getForEdge(edgeId) {
		return this.getForElement(edgeId);
	}
	/**
	* Clears every change for an edge.
	*
	* @example
	* ```ts
	* changes.removeForEdge('e1');
	* ```
	*/
	removeForEdge(edgeId) {
		this.removeForElement(edgeId);
	}
	/**
	* Returns all edges that are added by this changeset.
	*
	* @example
	* ```ts
	* const newEdges = changes.getNewEdges();
	* ```
	*/
	getNewEdges() {
		return this.getNewElements();
	}
};
function getSelectionChanges(items, selectedIds = /* @__PURE__ */ new Set()) {
	const changes = [];
	for (const [, item] of items) {
		const willBeSelected = selectedIds.has(item.id);
		if (!(item.selected === void 0 && !willBeSelected) && item.selected !== willBeSelected) changes.push(selectionChange(item.id, willBeSelected));
	}
	return changes;
}
// node_modules/zustand/esm/vanilla.mjs
var createStoreImpl = (createState) => {
	let state;
	const listeners = /* @__PURE__ */ new Set();
	const setState = (partial, replace) => {
		const nextState = typeof partial === "function" ? partial(state) : partial;
		if (!Object.is(nextState, state)) {
			const previousState = state;
			state = (replace != null ? replace : typeof nextState !== "object" || nextState === null) ? nextState : Object.assign({}, state, nextState);
			listeners.forEach((listener) => listener(state, previousState));
		}
	};
	const getState = () => state;
	const getInitialState = () => initialState;
	const subscribe = (listener) => {
		listeners.add(listener);
		return () => listeners.delete(listener);
	};
	const api = {
		setState,
		getState,
		getInitialState,
		subscribe
	};
	const initialState = state = createState(setState, getState, api);
	return api;
};
var createStore = ((createState) => createState ? createStoreImpl(createState) : createStoreImpl);
// node_modules/zustand/esm/react.mjs
var identity = (arg) => arg;
function useStore(api, selector = identity) {
	const slice = import_react.useSyncExternalStore(api.subscribe, import_react.useCallback(() => selector(api.getState()), [api, selector]), () => selector(api.getInitialState()));
	import_react.useDebugValue(slice);
	return slice;
}
// node_modules/zustand/esm/vanilla/shallow.mjs
var isIterable = (obj) => Symbol.iterator in obj;
var hasIterableEntries = (value) => "entries" in value;
var compareEntries = (valueA, valueB) => {
	const mapA = valueA instanceof Map ? valueA : new Map(valueA.entries());
	const mapB = valueB instanceof Map ? valueB : new Map(valueB.entries());
	if (mapA.size !== mapB.size) return false;
	for (const [key, value] of mapA) if (!mapB.has(key) || !Object.is(value, mapB.get(key))) return false;
	return true;
};
var compareIterables = (valueA, valueB) => {
	const iteratorA = valueA[Symbol.iterator]();
	const iteratorB = valueB[Symbol.iterator]();
	let nextA = iteratorA.next();
	let nextB = iteratorB.next();
	while (!nextA.done && !nextB.done) {
		if (!Object.is(nextA.value, nextB.value)) return false;
		nextA = iteratorA.next();
		nextB = iteratorB.next();
	}
	return !!nextA.done && !!nextB.done;
};
function shallow(valueA, valueB) {
	if (Object.is(valueA, valueB)) return true;
	if (typeof valueA !== "object" || valueA === null || typeof valueB !== "object" || valueB === null) return false;
	if (Object.getPrototypeOf(valueA) !== Object.getPrototypeOf(valueB)) return false;
	if (isIterable(valueA) && isIterable(valueB)) {
		if (hasIterableEntries(valueA) && hasIterableEntries(valueB)) return compareEntries(valueA, valueB);
		return compareIterables(valueA, valueB);
	}
	return compareEntries({ entries: () => Object.entries(valueA) }, { entries: () => Object.entries(valueB) });
}
// node_modules/@xyflow/react/dist/index.js
var import_react_dom = require_react_dom();
var vt = (0, import_react.createContext)(null);
var yt = vt.Provider;
function bt(e, t) {
	if (Object.is(e, t)) return !0;
	if (typeof e != `object` || !e || typeof t != `object` || !t) return !1;
	if (e instanceof Map && t instanceof Map) {
		if (e.size !== t.size) return !1;
		for (let [n, r] of e) if (!t.has(n) || !Object.is(r, t.get(n))) return !1;
		return !0;
	}
	if (e instanceof Set && t instanceof Set) {
		if (e.size !== t.size) return !1;
		for (let n of e) if (!t.has(n)) return !1;
		return !0;
	}
	let n = Object.keys(e);
	if (n.length !== Object.keys(t).length) return !1;
	for (let r of n) if (!Object.prototype.hasOwnProperty.call(t, r) || !Object.is(e[r], t[r])) return !1;
	return !0;
}
function xt(t) {
	let n = (0, import_dist.c)(2), r = (0, import_react.useRef)(void 0), i;
	return n[0] === t ? i = n[1] : (i = (e) => {
		let n = t(e);
		return bt(r.current, n) ? r.current : r.current = n;
	}, n[0] = t, n[1] = i), i;
}
var St = (e) => e;
var Ct = errorMessages.error001(`react`);
function Q(e) {
	let t = e === void 0 ? St : e, { optionsStore: n } = $();
	return useStore(n, t);
}
function $() {
	let e = (0, import_react.useContext)(vt);
	if (e === null) throw Error(Ct);
	return e;
}
function wt(e) {
	let t = e === void 0 ? St : e;
	return useStore($().viewportStore, t);
}
function Tt(e) {
	let t = e === void 0 ? St : e;
	return useStore($().connectionStore, t);
}
function Et(e) {
	let t = e === void 0 ? St : e;
	return useStore($().nodesStore, t);
}
function Dt(e) {
	let t = e === void 0 ? St : e;
	return useStore($().edgesStore, t);
}
function Ot(e) {
	let t = e === void 0 ? St : e;
	return useStore($().selectionStore, t);
}
function kt(t, n) {
	let r = (0, import_dist.c)(3), i = (0, import_react.useRef)(), a;
	return r[0] !== n || r[1] !== t ? (a = (e) => {
		let r = t(e);
		return i.current !== void 0 && n(i.current, r) ? i.current : (i.current = r, r);
	}, r[0] = n, r[1] = t, r[2] = a) : a = r[2], a;
}
var At = { display: `none` };
var jt = {
	position: `absolute`,
	width: 1,
	height: 1,
	margin: -1,
	border: 0,
	padding: 0,
	overflow: `hidden`,
	clip: `rect(0px, 0px, 0px, 0px)`,
	clipPath: `inset(100%)`
};
var Mt = `react-flow__node-desc`;
var Nt = `react-flow__edge-desc`;
function Pt(t) {
	let n = (0, import_dist.c)(3), { rfId: r } = t, i = Q(Ft), a = `react-flow__aria-live-${r}`, o;
	return n[0] !== i || n[1] !== a ? (o = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`div`, {
		id: a,
		"aria-live": `assertive`,
		"aria-atomic": `true`,
		style: jt,
		children: i
	}), n[0] = i, n[1] = a, n[2] = o) : o = n[2], o;
}
function Ft(e) {
	return e.ariaLiveMessage;
}
function It(t) {
	let n = (0, import_dist.c)(13), { rfId: r, disableKeyboardA11y: i } = t, a = Q(Lt), o = `${Mt}-${r}`, s = i ? a[`node.a11yDescription.default`] : a[`node.a11yDescription.keyboardDisabled`], c;
	n[0] !== o || n[1] !== s ? (c = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`div`, {
		id: o,
		style: At,
		children: s
	}), n[0] = o, n[1] = s, n[2] = c) : c = n[2];
	let l = `${Nt}-${r}`, u = a[`edge.a11yDescription.default`], d;
	n[3] !== l || n[4] !== u ? (d = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`div`, {
		id: l,
		style: At,
		children: u
	}), n[3] = l, n[4] = u, n[5] = d) : d = n[5];
	let f;
	n[6] !== i || n[7] !== r ? (f = !i && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pt, { rfId: r }), n[6] = i, n[7] = r, n[8] = f) : f = n[8];
	let p;
	return n[9] !== c || n[10] !== d || n[11] !== f ? (p = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		c,
		d,
		f
	] }), n[9] = c, n[10] = d, n[11] = f, n[12] = p) : p = n[12], p;
}
function Lt(e) {
	return e.ariaLabelConfig;
}
var Rt = (0, import_react.forwardRef)((n, r) => {
	let i = (0, import_dist.c)(15), a, o, s, c, l;
	i[0] === n ? (a = i[1], o = i[2], s = i[3], c = i[4], l = i[5]) : ({position: l, children: a, className: o, style: c, ...s} = n, i[0] = n, i[1] = a, i[2] = o, i[3] = s, i[4] = c, i[5] = l);
	let u = l === void 0 ? `top-left` : l, d;
	if (i[6] !== o || i[7] !== u) {
		let e = `${u}`.split(`-`);
		d = cc([
			`react-flow__panel`,
			o,
			...e
		]), i[6] = o, i[7] = u, i[8] = d;
	} else d = i[8];
	let f;
	return i[9] !== a || i[10] !== r || i[11] !== s || i[12] !== c || i[13] !== d ? (f = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`div`, {
		className: d,
		style: c,
		ref: r,
		...s,
		children: a
	}), i[9] = a, i[10] = r, i[11] = s, i[12] = c, i[13] = d, i[14] = f) : f = i[14], f;
});
Rt.displayName = `Panel`;
var zt = `https://reactflow.dev?utm_source=attribution`;
function Bt(t) {
	let n = (0, import_dist.c)(4), { proOptions: r, position: i } = t, a = i === void 0 ? `bottom-right` : i, o;
	if (n[0] === Symbol.for(`react.memo_cache_sentinel`) ? (o = [], n[0] = o) : o = n[0], (0, import_react.useEffect)(Vt, o), r?.hideAttribution) return null;
	let s;
	n[1] === Symbol.for(`react.memo_cache_sentinel`) ? (s = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`a`, {
		href: zt,
		target: `_blank`,
		rel: `noopener noreferrer`,
		"aria-label": `React Flow attribution`,
		children: `React Flow`
	}), n[1] = s) : s = n[1];
	let c;
	return n[2] === a ? c = n[3] : (c = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Rt, {
		position: a,
		className: `react-flow__attribution`,
		"data-message": `Please only hide this attribution when you are subscribed to React Flow Pro: ${zt}`,
		children: s
	}), n[2] = a, n[3] = c), c;
}
function Vt() {}
var Ht = (e) => {
	let t = [];
	for (let [, n] of e.nodeLookup) n.selected && t.push(n.internals.userNode);
	return t;
};
var Ut = (e) => {
	let t = [];
	for (let [, n] of e.edgeLookup) n.selected && t.push(n);
	return t;
};
var Wt = (e) => e.id;
function Gt(e, t) {
	return shallow(e.map(Wt), t.map(Wt));
}
function Kt(t) {
	let n = (0, import_dist.c)(12), { onSelectionChange: r } = t, { optionsStore: i, nodesStore: a, edgesStore: o } = $(), s = Et(kt(Ht, Gt)), c = Dt(kt(Ut, Gt)), l;
	n[0] !== o || n[1] !== a || n[2] !== r || n[3] !== i ? (l = () => {
		let e = {
			nodes: Ht(a.getState()),
			edges: Ut(o.getState())
		};
		r?.(e), i.getState().onSelectionChangeHandlers.forEach((t) => t(e));
	}, n[0] = o, n[1] = a, n[2] = r, n[3] = i, n[4] = l) : l = n[4];
	let u;
	return n[5] !== o || n[6] !== a || n[7] !== r || n[8] !== i || n[9] !== c || n[10] !== s ? (u = [
		s,
		c,
		r,
		i,
		a,
		o
	], n[5] = o, n[6] = a, n[7] = r, n[8] = i, n[9] = c, n[10] = s, n[11] = u) : u = n[11], (0, import_react.useEffect)(l, u), null;
}
var qt = (e) => e.onSelectionChangeHandlers.length > 0;
function Jt(t) {
	let n = (0, import_dist.c)(2), { onSelectionChange: r } = t, i = Q(qt);
	if (r || i) {
		let e;
		return n[0] === r ? e = n[1] : (e = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Kt, { onSelectionChange: r }), n[0] = r, n[1] = e), e;
	}
	return null;
}
var Yt = [0, 0];
var Xt = {
	x: 0,
	y: 0,
	zoom: 1
};
var Zt = [.../* @__PURE__ */ `nodes.edges.defaultNodes.defaultEdges.onConnect.onConnectStart.onConnectEnd.onClickConnectStart.onClickConnectEnd.nodesDraggable.autoPanOnNodeFocus.nodesConnectable.nodesFocusable.edgesFocusable.edgesReconnectable.elevateNodesOnSelect.elevateEdgesOnSelect.minZoom.maxZoom.nodeExtent.onNodesChange.onEdgesChange.elementsSelectable.connectionMode.snapGrid.snapToGrid.translateExtent.connectOnClick.defaultEdgeOptions.fitView.fitViewOptions.onNodesDelete.onEdgesDelete.onDelete.onNodeDrag.onNodeDragStart.onNodeDragStop.onSelectionDrag.onSelectionDragStart.onSelectionDragStop.onMoveStart.onMove.onMoveEnd.noPanClassName.nodeOrigin.autoPanOnConnect.autoPanOnNodeDrag.onError.connectionRadius.isValidConnection.selectNodesOnDrag.nodeDragThreshold.connectionDragThreshold.onBeforeDelete.debug.autoPanSpeed.ariaLabelConfig.zIndexMode`.split(`.`), `rfId`];
var Qt = {
	translateExtent: infiniteExtent,
	nodeOrigin: Yt,
	minZoom: .5,
	maxZoom: 2,
	elementsSelectable: !0,
	noPanClassName: `nopan`,
	rfId: `1`
};
function $t(e) {
	let { optionsStore: t } = $(), n = (0, import_react.useRef)(Qt);
	return (0, import_react.useEffect)(() => {
		let { setDefaultNodesAndEdges: r, reset: i } = t.getState();
		return r(e.defaultNodes, e.defaultEdges), () => {
			n.current = Qt, i();
		};
	}, []), (0, import_react.useEffect)(() => {
		let { setNodes: r, setEdges: i, setMinZoom: a, setMaxZoom: o, setTranslateExtent: s, setNodeExtent: c } = t.getState();
		for (let l of Zt) {
			let u = e[l];
			u !== n.current[l] && e[l] !== void 0 && (l === `nodes` ? r(u) : l === `edges` ? i(u) : l === `minZoom` ? a(u) : l === `maxZoom` ? o(u) : l === `translateExtent` ? s(u) : l === `nodeExtent` ? c(u) : l === `ariaLabelConfig` ? t.setState({ ariaLabelConfig: mergeAriaLabelConfig(u) }) : l === `fitView` ? t.setState({ fitViewQueued: u }) : l === `fitViewOptions` ? t.setState({ fitViewOptions: u }) : t.setState({ [l]: u }));
		}
		n.current = e;
	}, Zt.map((t) => e[t])), null;
}
var en = typeof document < `u` ? document : null;
function tn(t, n) {
	let r = (0, import_dist.c)(12), i = t === void 0 ? null : t, a;
	r[0] === n ? a = r[1] : (a = n === void 0 ? {
		target: en,
		actInsideInputWithModifier: !0
	} : n, r[0] = n, r[1] = a);
	let o = a, [s, c] = (0, import_react.useState)(!1), l = (0, import_react.useRef)(!1), u;
	r[2] === Symbol.for(`react.memo_cache_sentinel`) ? (u = /* @__PURE__ */ new Set([]), r[2] = u) : u = r[2];
	let d = (0, import_react.useRef)(u), f;
	r[3] === i ? f = r[4] : (f = nn(i), r[3] = i, r[4] = f);
	let [p, m] = f, h;
	r[5] !== i || r[6] !== p || r[7] !== m || r[8] !== o ? (h = () => {
		let e = o?.target ?? en, t = o?.actInsideInputWithModifier ?? !0;
		if (i !== null) {
			let n = (e) => {
				if (l.current = e.ctrlKey || e.metaKey || e.shiftKey || e.altKey, (!l.current || l.current && !t) && isInputDOMNode(e)) return !1;
				let n = an(e.code, m);
				if (d.current.add(e[n]), rn(p, d.current, !1)) {
					let t = e.composedPath?.()?.[0] || e.target, n = t?.nodeName === `BUTTON` || t?.nodeName === `A`;
					o.preventDefault !== !1 && (l.current || !n) && e.preventDefault(), c(!0);
				}
			}, r = (e) => {
				let t = an(e.code, m);
				rn(p, d.current, !0) ? (c(!1), d.current.clear()) : d.current.delete(e[t]), e.key === `Meta` && d.current.clear(), l.current = !1;
			}, i = () => {
				d.current.clear(), c(!1);
			};
			return e?.addEventListener(`keydown`, n), e?.addEventListener(`keyup`, r), window.addEventListener(`blur`, i), window.addEventListener(`contextmenu`, i), () => {
				e?.removeEventListener(`keydown`, n), e?.removeEventListener(`keyup`, r), window.removeEventListener(`blur`, i), window.removeEventListener(`contextmenu`, i);
			};
		}
	}, r[5] = i, r[6] = p, r[7] = m, r[8] = o, r[9] = h) : h = r[9];
	let g;
	return r[10] === i ? g = r[11] : (g = [i, c], r[10] = i, r[11] = g), (0, import_react.useEffect)(h, g), s;
}
function nn(e) {
	if (e !== null) {
		let t = (Array.isArray(e) ? e : [e]).filter((e) => typeof e == `string`).map((e) => e.replace(/\+/g, `
`).replace(`

`, `
+`).split(`
`));
		return [t, t.reduce((e, t) => e.concat(...t), [])];
	}
	return [[], []];
}
function rn(e, t, n) {
	return e.filter((e) => n || e.length === t.size).some((e) => e.every((e) => t.has(e)));
}
function an(e, t) {
	return t.includes(e) ? `code` : `key`;
}
var on = () => {
	let t = (0, import_dist.c)(29), { optionsStore: n, viewportStore: r } = $(), i, a, o;
	t[0] === n ? (i = t[1], a = t[2], o = t[3]) : (i = async (e) => {
		let { panZoom: t } = n.getState();
		return t ? t.scaleBy(1.2, e) : !1;
	}, a = async (e) => {
		let { panZoom: t } = n.getState();
		return t ? t.scaleBy(.8333333333333334, e) : !1;
	}, o = async (e, t) => {
		let { panZoom: r } = n.getState();
		return r ? r.scaleTo(e, t) : !1;
	}, t[0] = n, t[1] = i, t[2] = a, t[3] = o);
	let s;
	t[4] === r ? s = t[5] : (s = () => r.getState().transform[2], t[4] = r, t[5] = s);
	let c;
	t[6] !== n || t[7] !== r ? (c = async (e, t) => {
		let { transform: i } = r.getState(), [a, o, s] = i, { panZoom: c } = n.getState();
		return c ? c.setViewport({
			x: e.x ?? a,
			y: e.y ?? o,
			zoom: e.zoom ?? s
		}, t) : !1;
	}, t[6] = n, t[7] = r, t[8] = c) : c = t[8];
	let l;
	t[9] === r ? l = t[10] : (l = () => {
		let [e, t, n] = r.getState().transform;
		return {
			x: e,
			y: t,
			zoom: n
		};
	}, t[9] = r, t[10] = l);
	let u;
	t[11] === n ? u = t[12] : (u = async (e, t, r) => n.getState().setCenter(e, t, r), t[11] = n, t[12] = u);
	let d, f, p;
	t[13] !== n || t[14] !== r ? (d = async (e, t) => {
		let { width: i, height: a } = r.getState(), { minZoom: o, maxZoom: s, panZoom: c } = n.getState(), l = getViewportForBounds(e, i, a, o, s, t?.padding ?? "5%");
		return c ? c.setViewport(l, t) : !1;
	}, f = (e, t) => {
		let i = t === void 0 ? {} : t, { transform: a } = r.getState(), { snapGrid: o, snapToGrid: s, domNode: c } = n.getState();
		if (!c) return e;
		let { x: l, y: u } = c.getBoundingClientRect(), d = {
			x: e.x - l,
			y: e.y - u
		}, f = i.snapGrid ?? o;
		return pointToRendererPoint(d, a, i.snapToGrid ?? s, f);
	}, p = (e) => {
		let { transform: t } = r.getState(), { domNode: i } = n.getState();
		if (!i) return e;
		let { x: a, y: o } = i.getBoundingClientRect(), s = rendererPointToPoint(e, t);
		return {
			x: s.x + a,
			y: s.y + o
		};
	}, t[13] = n, t[14] = r, t[15] = d, t[16] = f, t[17] = p) : (d = t[15], f = t[16], p = t[17]);
	let m;
	return t[18] !== i || t[19] !== a || t[20] !== o || t[21] !== s || t[22] !== c || t[23] !== l || t[24] !== u || t[25] !== d || t[26] !== f || t[27] !== p ? (m = {
		zoomIn: i,
		zoomOut: a,
		zoomTo: o,
		getZoom: s,
		setViewport: c,
		getViewport: l,
		setCenter: u,
		fitBounds: d,
		screenToFlowPosition: f,
		flowToScreenPosition: p
	}, t[18] = i, t[19] = a, t[20] = o, t[21] = s, t[22] = c, t[23] = l, t[24] = u, t[25] = d, t[26] = f, t[27] = p, t[28] = m) : m = t[28], m;
};
function sn({ items: e = [], lookup: t }) {
	let n = [], r = new Map(e.map((e) => [e.id, e]));
	for (let [, r] of e.entries()) {
		let e = t.get(r.id), i = e?.internals?.userNode ?? e;
		i !== void 0 && i !== r && n.push(replaceChange({ ...r })), i === void 0 && n.push(addChange({ ...r }));
	}
	for (let [e] of t) r.get(e) === void 0 && n.push(removeChange(e));
	return n;
}
var cn = createDevWarn(`React Flow`, `https://reactflow.dev/`);
function ln(e, t, n = {}) {
	return addEdge(e, t, {
		...n,
		onError: n.onError ?? cn
	});
}
var dn = (e) => isNodeBase(e);
var fn = (e) => isEdgeBase(e);
function pn(e) {
	return (0, import_react.forwardRef)(e);
}
var mn = typeof window < `u` ? import_react.useLayoutEffect : import_react.useEffect;
function hn(t) {
	let n = (0, import_dist.c)(7), r;
	n[0] === Symbol.for(`react.memo_cache_sentinel`) ? (r = BigInt(0), n[0] = r) : r = n[0];
	let [i, a] = (0, import_react.useState)(r), o;
	n[1] === Symbol.for(`react.memo_cache_sentinel`) ? (o = () => _n(() => a(gn)), n[1] = o) : o = n[1];
	let [s] = (0, import_react.useState)(o), c;
	n[2] !== s || n[3] !== t ? (c = () => {
		let e = s.get();
		e.length && (t(e), s.reset());
	}, n[2] = s, n[3] = t, n[4] = c) : c = n[4];
	let l;
	return n[5] === i ? l = n[6] : (l = [i], n[5] = i, n[6] = l), mn(c, l), s;
}
function gn(e) {
	return e + BigInt(1);
}
function _n(e) {
	let t = [];
	return {
		get: () => t,
		reset: () => {
			t = [];
		},
		push: (n) => {
			t.push(n), e();
		}
	};
}
var vn = (0, import_react.createContext)(null);
function yn(t) {
	let n = (0, import_dist.c)(12), { children: r } = t, { optionsStore: i, nodesStore: a, edgesStore: o } = $(), c;
	n[0] !== a || n[1] !== i ? (c = (e) => {
		let { nodes: t, nodeLookup: n } = a.getState(), r = t === void 0 ? [] : t, { onNodesChange: o, fitViewQueued: s, onNodesChangeMiddlewareMap: c, setNodes: l, hasDefaultNodes: u } = i.getState(), f = r;
		for (let t of e) f = typeof t == `function` ? t(f) : t;
		let p = sn({
			items: f,
			lookup: n
		});
		for (let e of c.values()) p = e(p);
		u && l(f), p.length > 0 ? o?.(new NodeChangeset(p)) : s && window.requestAnimationFrame(() => {
			let { fitViewQueued: e, setNodes: t } = i.getState(), { nodes: n } = a.getState();
			e && t(n);
		});
	}, n[0] = a, n[1] = i, n[2] = c) : c = n[2];
	let l = hn(c), u;
	n[3] !== o || n[4] !== i ? (u = (e) => {
		let { edges: t, edgeLookup: n } = o.getState(), r = t === void 0 ? [] : t, { setEdges: a, hasDefaultEdges: c, onEdgesChange: l } = i.getState(), u = r;
		for (let t of e) u = typeof t == `function` ? t(u) : t;
		if (c) a(u);
		else if (l) {
			let e = sn({
				items: u,
				lookup: n
			});
			l?.(new EdgeChangeset(e));
		}
	}, n[3] = o, n[4] = i, n[5] = u) : u = n[5];
	let f = hn(u), p;
	n[6] !== f || n[7] !== l ? (p = {
		nodeQueue: l,
		edgeQueue: f
	}, n[6] = f, n[7] = l, n[8] = p) : p = n[8];
	let m = p, h;
	return n[9] !== r || n[10] !== m ? (h = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(vn.Provider, {
		value: m,
		children: r
	}), n[9] = r, n[10] = m, n[11] = h) : h = n[11], h;
}
function bn() {
	let e = (0, import_react.useContext)(vn);
	if (!e) throw Error(`useBatchContext must be used within a BatchProvider`);
	return e;
}
var xn = (e) => !!e.panZoom;
function Sn() {
	let t = (0, import_dist.c)(79), n = on(), { optionsStore: r, viewportStore: i, nodesStore: a, edgesStore: o } = $(), s = bn(), c = Q(xn), l;
	t[0] === a ? l = t[1] : (l = (e) => a.getState().nodeLookup.get(e), t[0] = a, t[1] = l);
	let u = l, d;
	t[2] === s ? d = t[3] : (d = (e) => {
		s.nodeQueue.push(e);
	}, t[2] = s, t[3] = d);
	let f = d, p;
	t[4] === s ? p = t[5] : (p = (e) => {
		s.edgeQueue.push(e);
	}, t[4] = s, t[5] = p);
	let m = p, h;
	t[6] !== a || t[7] !== r ? (h = (e) => {
		let { nodeLookup: t } = a.getState(), { nodeOrigin: n } = r.getState(), i = dn(e) ? e : t.get(e.id), o = i.parentId ? evaluateAbsolutePosition(i.position, i.measured, i.parentId, t, n) : i.position;
		return nodeToRect({
			...i,
			position: o,
			width: i.measured?.width ?? i.width,
			height: i.measured?.height ?? i.height
		}, i.parentId ? void 0 : n);
	}, t[6] = a, t[7] = r, t[8] = h) : h = t[8];
	let g = h, _;
	t[9] === f ? _ = t[10] : (_ = (e, t, n) => {
		let r = n === void 0 ? { replace: !1 } : n;
		f((n) => n.map((n) => {
			if (n.id === e) {
				let e = typeof t == `function` ? t(n) : t;
				return r.replace && dn(e) ? e : {
					...n,
					...e
				};
			}
			return n;
		}));
	}, t[9] = f, t[10] = _);
	let v = _, y;
	t[11] === m ? y = t[12] : (y = (e, t, n) => {
		let r = n === void 0 ? { replace: !1 } : n;
		m((n) => n.map((n) => {
			if (n.id === e) {
				let e = typeof t == `function` ? t(n) : t;
				return r.replace && fn(e) ? e : {
					...n,
					...e
				};
			}
			return n;
		}));
	}, t[11] = m, t[12] = y);
	let b = y, x;
	t[13] === a ? x = t[14] : (x = () => a.getState().nodes.map(kn), t[13] = a, t[14] = x);
	let S;
	t[15] === u ? S = t[16] : (S = (e) => u(e)?.internals.userNode, t[15] = u, t[16] = S);
	let C, w;
	t[17] === o ? (C = t[18], w = t[19]) : (C = () => {
		let { edges: e } = o.getState();
		return (e === void 0 ? [] : e).map(On);
	}, w = (e) => o.getState().edgeLookup.get(e), t[17] = o, t[18] = C, t[19] = w);
	let T, E;
	t[20] === s ? (T = t[21], E = t[22]) : (T = (e) => {
		let t = Array.isArray(e) ? e : [e];
		s.nodeQueue.push((e) => [...e, ...t]);
	}, E = (e) => {
		let t = Array.isArray(e) ? e : [e];
		s.edgeQueue.push((e) => [...e, ...t]);
	}, t[20] = s, t[21] = T, t[22] = E);
	let D;
	t[23] !== o || t[24] !== a || t[25] !== i ? (D = () => {
		let { nodes: e } = a.getState(), t = e === void 0 ? [] : e, { edges: n } = o.getState(), r = n === void 0 ? [] : n, { transform: s } = i.getState(), [c, l, u] = s;
		return {
			nodes: t.map(Dn),
			edges: r.map(En),
			viewport: {
				x: c,
				y: l,
				zoom: u
			}
		};
	}, t[23] = o, t[24] = a, t[25] = i, t[26] = D) : D = t[26];
	let O;
	t[27] !== o || t[28] !== a || t[29] !== r ? (O = async (e) => {
		let { nodes: t, edges: n } = e, i = t === void 0 ? [] : t, s = n === void 0 ? [] : n, { nodes: c } = a.getState(), { edges: l } = o.getState(), { onNodesDelete: u, onEdgesDelete: d, emitNodeChanges: f, emitEdgeChanges: p, onDelete: m, onBeforeDelete: h } = r.getState(), { nodes: g, edges: _ } = await getElementsToRemove({
			nodesToRemove: i,
			edgesToRemove: s,
			nodes: c,
			edges: l,
			onBeforeDelete: h
		}), v = _.length > 0, y = g.length > 0;
		if (v) {
			let e = _.map(Tn);
			d?.(_), p(e);
		}
		if (y) {
			let e = g.map(wn);
			u?.(g), f(e);
		}
		return (y || v) && m?.({
			nodes: g,
			edges: _
		}), {
			deletedNodes: g,
			deletedEdges: _
		};
	}, t[27] = o, t[28] = a, t[29] = r, t[30] = O) : O = t[30];
	let k;
	t[31] !== g || t[32] !== a || t[33] !== r ? (k = (e, t, n) => {
		let i = t === void 0 || t, o = isRectObject(e), s = o ? e : g(e), c = n !== void 0;
		if (!s) return [];
		let { nodeOrigin: l } = r.getState();
		return (n || a.getState().nodes).filter((t) => {
			let n = a.getState().nodeLookup.get(t.id);
			if (n && !o && (t.id === e.id || !n.internals.positionAbsolute)) return !1;
			let r = nodeToRect(c ? t : n, l), u = getOverlappingArea(r, s);
			return i && u > 0 || u >= r.width * r.height || u >= s.width * s.height;
		});
	}, t[31] = g, t[32] = a, t[33] = r, t[34] = k) : k = t[34];
	let A;
	t[35] === g ? A = t[36] : (A = (e, t, n) => {
		let r = n === void 0 || n, i = isRectObject(e) ? e : g(e);
		if (!i) return !1;
		let a = getOverlappingArea(i, t);
		return r && a > 0 || a >= t.width * t.height || a >= i.width * i.height;
	}, t[35] = g, t[36] = A);
	let j;
	t[37] === v ? j = t[38] : (j = (e, t, n) => {
		let r = n === void 0 ? { replace: !1 } : n;
		v(e, (e) => {
			let n = typeof t == `function` ? t(e) : t;
			return r.replace ? {
				...e,
				data: n
			} : {
				...e,
				data: {
					...e.data,
					...n
				}
			};
		}, r);
	}, t[37] = v, t[38] = j);
	let M;
	t[39] !== a || t[40] !== r || t[41] !== v ? (M = (e, t) => {
		changeParentNode(e, a.getState().nodeLookup, t, r.getState().nodeOrigin, (e) => {
			let { nodeId: t, parentId: n, x: r, y: i } = e;
			v(t, {
				parentId: n ?? void 0,
				position: {
					x: r,
					y: i
				}
			});
		});
	}, t[39] = a, t[40] = r, t[41] = v, t[42] = M) : M = t[42];
	let N;
	t[43] === b ? N = t[44] : (N = (e, t, n) => {
		let r = n === void 0 ? { replace: !1 } : n;
		b(e, (e) => {
			let n = typeof t == `function` ? t(e) : t;
			return r.replace ? {
				...e,
				data: n
			} : {
				...e,
				data: {
					...e.data,
					...n
				}
			};
		}, r);
	}, t[43] = b, t[44] = N);
	let F;
	t[45] !== a || t[46] !== r ? (F = (e) => {
		let { nodeLookup: t } = a.getState(), { nodeOrigin: n } = r.getState();
		return getNodesBounds(e, {
			nodeLookup: t,
			nodeOrigin: n
		});
	}, t[45] = a, t[46] = r, t[47] = F) : F = t[47];
	let I;
	t[48] === o ? I = t[49] : (I = (e) => {
		let { type: t, handleId: n, nodeId: r } = e;
		return getConnectionsFromLookup(o.getState().connectionLookup, {
			nodeId: r,
			type: t,
			handleId: n
		});
	}, t[48] = o, t[49] = I);
	let L;
	t[50] !== s || t[51] !== r ? (L = async (e) => {
		let t = r.getState().fitViewResolver ?? withResolvers();
		return r.setState({
			fitViewQueued: !0,
			fitViewOptions: e,
			fitViewResolver: t
		}), s.nodeQueue.push(Cn), t.promise;
	}, t[50] = s, t[51] = r, t[52] = L) : L = t[52];
	let R;
	t[53] !== u || t[54] !== m || t[55] !== f || t[56] !== T || t[57] !== E || t[58] !== D || t[59] !== O || t[60] !== k || t[61] !== A || t[62] !== j || t[63] !== M || t[64] !== N || t[65] !== F || t[66] !== I || t[67] !== L || t[68] !== x || t[69] !== S || t[70] !== C || t[71] !== w || t[72] !== b || t[73] !== v ? (R = {
		getNodes: x,
		getNode: S,
		getInternalNode: u,
		getEdges: C,
		getEdge: w,
		setNodes: f,
		setEdges: m,
		addNodes: T,
		addEdges: E,
		toObject: D,
		deleteElements: O,
		getIntersectingNodes: k,
		isNodeIntersecting: A,
		updateNode: v,
		updateNodeData: j,
		changeParent: M,
		updateEdge: b,
		updateEdgeData: N,
		getNodesBounds: F,
		getNodeConnections: I,
		fitView: L
	}, t[53] = u, t[54] = m, t[55] = f, t[56] = T, t[57] = E, t[58] = D, t[59] = O, t[60] = k, t[61] = A, t[62] = j, t[63] = M, t[64] = N, t[65] = F, t[66] = I, t[67] = L, t[68] = x, t[69] = S, t[70] = C, t[71] = w, t[72] = b, t[73] = v, t[74] = R) : R = t[74];
	let ee = R, z;
	return t[75] !== ee || t[76] !== n || t[77] !== c ? (z = {
		...ee,
		...n,
		viewportInitialized: c
	}, t[75] = ee, t[76] = n, t[77] = c, t[78] = z) : z = t[78], z;
}
function Cn(e) {
	return [...e];
}
function wn(e) {
	return removeChange(e.id);
}
function Tn(e) {
	return removeChange(e.id);
}
function En(e) {
	return { ...e };
}
function Dn(e) {
	return { ...e };
}
function On(e) {
	return { ...e };
}
function kn(e) {
	return { ...e };
}
var An = (e) => e.selected;
var jn = typeof window < `u` ? window : void 0;
function Mn(t) {
	let n = (0, import_dist.c)(15), { deleteKeyCode: r, multiSelectionKeyCode: i } = t, { optionsStore: a, nodesStore: o, edgesStore: s } = $(), { deleteElements: c } = Sn(), l;
	n[0] === Symbol.for(`react.memo_cache_sentinel`) ? (l = { actInsideInputWithModifier: !1 }, n[0] = l) : l = n[0];
	let u = tn(r, l), d;
	n[1] === Symbol.for(`react.memo_cache_sentinel`) ? (d = { target: jn }, n[1] = d) : d = n[1];
	let f = tn(i, d), p;
	n[2] !== c || n[3] !== u || n[4] !== s || n[5] !== o || n[6] !== a ? (p = () => {
		if (u) {
			let { edges: e } = s.getState(), { nodes: t } = o.getState();
			c({
				nodes: t.filter(An),
				edges: e.filter(An)
			}), a.getState().nodesSelectionActive && a.setState({ nodesSelectionActive: !1 });
		}
	}, n[2] = c, n[3] = u, n[4] = s, n[5] = o, n[6] = a, n[7] = p) : p = n[7];
	let m;
	n[8] === u ? m = n[9] : (m = [u], n[8] = u, n[9] = m), (0, import_react.useEffect)(p, m);
	let h;
	n[10] !== f || n[11] !== a ? (h = () => {
		a.setState({ multiSelectionActive: f });
	}, n[10] = f, n[11] = a, n[12] = h) : h = n[12];
	let g;
	n[13] === f ? g = n[14] : (g = [f], n[13] = f, n[14] = g), (0, import_react.useEffect)(h, g);
}
function Nn(t) {
	let n = (0, import_dist.c)(5), { optionsStore: r, viewportStore: i } = $(), a;
	n[0] !== t.current || n[1] !== r || n[2] !== i ? (a = () => {
		let e = () => {
			if (!t.current || !(t.current.checkVisibility?.() ?? !0)) return !1;
			let e = getDimensions(t.current);
			(e.height === 0 || e.width === 0) && r.getState().onError?.(`004`, errorMessages.error004()), i.setState({
				width: e.width || 500,
				height: e.height || 500
			});
		};
		if (t.current) {
			e(), window.addEventListener(`resize`, e);
			let n = new ResizeObserver(() => e());
			return n.observe(t.current), () => {
				window.removeEventListener(`resize`, e), n.disconnect();
			};
		}
	}, n[0] = t.current, n[1] = r, n[2] = i, n[3] = a) : a = n[3];
	let o;
	n[4] === Symbol.for(`react.memo_cache_sentinel`) ? (o = [], n[4] = o) : o = n[4], (0, import_react.useEffect)(a, o);
}
var Pn = {
	position: `absolute`,
	width: `100%`,
	height: `100%`,
	top: 0,
	left: 0
};
function Fn(t) {
	let n = (0, import_dist.c)(35), { onPaneContextMenu: r, zoomOnScroll: i, zoomOnPinch: a, panOnScroll: o, panActivationKeyPressed: s, panOnScrollSpeed: c, panOnScrollMode: l, zoomOnDoubleClick: u, panOnDrag: d, defaultViewport: f, translateExtent: m, minZoom: h, maxZoom: g, zoomActivationKeyCode: _, preventScrolling: v, children: y, noWheelClassName: b, noPanClassName: x, onViewportChange: S, isControlledViewport: w, paneDragThreshold: T } = t, E = i === void 0 || i, D = a === void 0 || a, O = o !== void 0 && o, k = c === void 0 ? .5 : c, A = l === void 0 ? PanOnScrollMode.Free : l, j = u === void 0 || u, M = d === void 0 || d, N = v === void 0 || v, { optionsStore: P, viewportStore: F } = $(), I = Q(Ln), L = Tt(In), R = tn(_), ee = (0, import_react.useRef)(null), z = (0, import_react.useRef)(), B;
	n[0] !== f || n[1] !== g || n[2] !== h || n[3] !== m ? (B = () => ({
		minZoom: h,
		maxZoom: g,
		translateExtent: m,
		defaultViewport: f
	}), n[0] = f, n[1] = g, n[2] = h, n[3] = m, n[4] = B) : B = n[4];
	let [V] = (0, import_react.useState)(B);
	Nn(ee);
	let H;
	n[5] !== w || n[6] !== S || n[7] !== F ? (H = (e) => {
		S?.({
			x: e[0],
			y: e[1],
			zoom: e[2]
		}), w || F.setState({ transform: e });
	}, n[5] = w, n[6] = S, n[7] = F, n[8] = H) : H = n[8];
	let U = H, W, G;
	n[9] !== P || n[10] !== V || n[11] !== F ? (W = () => {
		if (ee.current) {
			z.current = XYPanZoom({
				domNode: ee.current,
				minZoom: V.minZoom,
				maxZoom: V.maxZoom,
				translateExtent: V.translateExtent,
				viewport: V.defaultViewport,
				onDraggingChange: (e) => F.setState((t) => t.paneDragging === e ? t : { paneDragging: e }),
				onPanZoomStart: (e, t) => {
					let { onViewportChangeStart: n, onMoveStart: r } = P.getState();
					r?.(e, t), n?.(t);
				},
				onPanZoom: (e, t) => {
					let { onViewportChange: n, onMove: r } = P.getState();
					r?.(e, t), n?.(t);
				},
				onPanZoomEnd: (e, t) => {
					let { onViewportChangeEnd: n, onMoveEnd: r } = P.getState();
					r?.(e, t), n?.(t);
				}
			});
			let { x: e, y: t, zoom: n } = z.current.getViewport();
			return P.setState({
				panZoom: z.current,
				domNode: ee.current.closest(`.react-flow`)
			}), F.setState({ transform: [
				e,
				t,
				n
			] }), () => {
				z.current?.destroy();
			};
		}
	}, G = [
		V,
		P,
		F
	], n[9] = P, n[10] = V, n[11] = F, n[12] = W, n[13] = G) : (W = n[12], G = n[13]), (0, import_react.useEffect)(W, G);
	let K, q;
	n[14] !== L || n[15] !== x || n[16] !== b || n[17] !== r || n[18] !== U || n[19] !== s || n[20] !== M || n[21] !== O || n[22] !== A || n[23] !== k || n[24] !== T || n[25] !== N || n[26] !== I || n[27] !== R || n[28] !== j || n[29] !== D || n[30] !== E ? (K = () => {
		z.current?.update({
			onPaneContextMenu: r,
			zoomOnScroll: E,
			zoomOnPinch: D,
			panOnScroll: O,
			panActivationKeyPressed: s,
			panOnScrollSpeed: k,
			panOnScrollMode: A,
			zoomOnDoubleClick: j,
			panOnDrag: M,
			zoomActivationKeyPressed: R,
			preventScrolling: N,
			noPanClassName: x,
			userSelectionActive: I,
			noWheelClassName: b,
			lib: `react`,
			onTransformChange: U,
			connectionInProgress: L,
			paneDragThreshold: T
		});
	}, q = [
		r,
		E,
		D,
		O,
		s,
		k,
		A,
		j,
		M,
		R,
		N,
		x,
		I,
		b,
		U,
		L,
		T
	], n[14] = L, n[15] = x, n[16] = b, n[17] = r, n[18] = U, n[19] = s, n[20] = M, n[21] = O, n[22] = A, n[23] = k, n[24] = T, n[25] = N, n[26] = I, n[27] = R, n[28] = j, n[29] = D, n[30] = E, n[31] = K, n[32] = q) : (K = n[31], q = n[32]), (0, import_react.useEffect)(K, q);
	let J;
	return n[33] === y ? J = n[34] : (J = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`div`, {
		className: `react-flow__renderer`,
		ref: ee,
		style: Pn,
		children: y
	}), n[33] = y, n[34] = J), J;
}
function In(e) {
	return e.connection.inProgress;
}
function Ln(e) {
	return e.userSelectionActive;
}
function Rn() {
	let t = (0, import_dist.c)(4), n = Q(Bn), r = Ot(xt(zn));
	if (!(n && r)) return null;
	let i = `translate(${r.x}px, ${r.y}px)`, a;
	return t[0] !== i || t[1] !== r.height || t[2] !== r.width ? (a = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`div`, {
		className: `react-flow__selection react-flow__container`,
		style: {
			width: r.width,
			height: r.height,
			transform: i
		}
	}), t[0] = i, t[1] = r.height, t[2] = r.width, t[3] = a) : a = t[3], a;
}
function zn(e) {
	return e.userSelectionRect;
}
function Bn(e) {
	return e.userSelectionActive;
}
var Vn = (e, t, n) => {
	e.target === n.current && t?.(e);
};
function Hn(n) {
	let r = (0, import_dist.c)(79), { isSelecting: i, selectionKeyPressed: a, selectionMode: o, panOnDrag: s, autoPanOnSelection: c, paneDragThreshold: l, selectionOnDrag: u, onSelectionStart: d, onSelectionEnd: f, onPaneClick: p, onPaneContextMenu: m, onPaneScroll: h, onPaneMouseEnter: g, onPaneMouseMove: _, onPaneMouseLeave: v, children: b } = n, x = o === void 0 ? SelectionMode.Full : o, S = (0, import_react.useRef)(0), { optionsStore: C, viewportStore: w, connectionStore: T, nodesStore: E, edgesStore: D, selectionStore: O } = $(), k = Q(Yn), A = Q(Jn), N = Q(qn), P = Q(Kn), F = wt(Gn), I = A && (i || k), L = (0, import_react.useRef)(null), R = (0, import_react.useRef)(), ee;
	r[0] === Symbol.for(`react.memo_cache_sentinel`) ? (ee = /* @__PURE__ */ new Set(), r[0] = ee) : ee = r[0];
	let z = (0, import_react.useRef)(ee), B;
	r[1] === Symbol.for(`react.memo_cache_sentinel`) ? (B = /* @__PURE__ */ new Set(), r[1] = B) : B = r[1];
	let V = (0, import_react.useRef)(B), H = (0, import_react.useRef)(!1), U = (0, import_react.useRef)(!1), W;
	r[2] === Symbol.for(`react.memo_cache_sentinel`) ? (W = {
		x: 0,
		y: 0
	}, r[2] = W) : W = r[2];
	let G = (0, import_react.useRef)(W), K = (0, import_react.useRef)(!1), q;
	r[3] !== T || r[4] !== p || r[5] !== C ? (q = (e) => {
		if (U.current || H.current || T.getState().connection.inProgress) {
			U.current = !1, H.current = !1;
			return;
		}
		let { nodesSelectionActive: t, onClickConnectEnd: n, resetSelectedElements: r } = C.getState(), { connectionClickStartHandle: i, connection: a } = T.getState();
		if (i) {
			let t = structuredClone(a);
			delete t.inProgress, t.toPosition = t.toHandle ? t.toHandle.position : null, n?.(e.nativeEvent, t), C.getState().updateConnectionClickStart(null);
		}
		p?.(e), r(), t && C.setState({ nodesSelectionActive: !1 });
	}, r[3] = T, r[4] = p, r[5] = C, r[6] = q) : q = r[6];
	let J = q, Y;
	r[7] !== m || r[8] !== s ? (Y = (e) => {
		Array.isArray(s) && s?.includes(2) ? e.preventDefault() : m?.(e);
	}, r[7] = m, r[8] = s, r[9] = Y) : Y = r[9];
	let X = Y, te;
	r[10] === h ? te = r[11] : (te = h ? (e) => h(e) : void 0, r[10] = h, r[11] = te);
	let ne = te, re;
	r[12] === Symbol.for(`react.memo_cache_sentinel`) ? (re = (e) => {
		U.current && (e.stopPropagation(), U.current = !1);
	}, r[12] = re) : re = r[12];
	let ie = re, ae;
	r[13] !== i || r[14] !== C || r[15] !== s || r[16] !== a || r[17] !== u || r[18] !== O || r[19] !== w ? (ae = (e) => {
		if (e.pointerType === `touch` && s !== !1 && !a) return;
		let { domNode: t } = C.getState(), { transform: n } = w.getState();
		if (R.current = t?.getBoundingClientRect(), !R.current) return;
		let r = e.target === L.current;
		if (!r && e.target.closest(`.nokey`) || !i || !(u && r || a) || e.button !== 0 || !e.isPrimary) return;
		e.target?.setPointerCapture?.(e.pointerId), U.current = !1;
		let { x: o, y: c } = getEventPosition(e.nativeEvent, R.current), l = pointToRendererPoint({
			x: o,
			y: c
		}, n);
		O.setState({ userSelectionRect: {
			width: 0,
			height: 0,
			startX: l.x,
			startY: l.y,
			x: o,
			y: c
		} }), r || (e.stopPropagation(), e.preventDefault());
	}, r[13] = i, r[14] = C, r[15] = s, r[16] = a, r[17] = u, r[18] = O, r[19] = w, r[20] = ae) : ae = r[20];
	let oe = ae, ce;
	r[21] !== D || r[22] !== E || r[23] !== C || r[24] !== x || r[25] !== O || r[26] !== w ? (ce = function(e, t) {
		let { userSelectionRect: n } = O.getState();
		if (!n) return;
		let { transform: r } = w.getState(), { nodeLookup: i } = E.getState(), { edgeLookup: a, connectionLookup: o } = D.getState(), { emitNodeChanges: s, emitEdgeChanges: c, defaultEdgeOptions: l } = C.getState(), u = {
			x: n.startX,
			y: n.startY
		}, { x: d, y: f } = rendererPointToPoint(u, r), p = {
			startX: u.x,
			startY: u.y,
			x: e < d ? e : d,
			y: t < f ? t : f,
			width: Math.abs(e - d),
			height: Math.abs(t - f)
		}, m = z.current, h = V.current;
		z.current = new Set(getNodesInside(i, p, r, x === SelectionMode.Partial, !0).map(Wn)), V.current = /* @__PURE__ */ new Set();
		let g = l?.selectable ?? !0;
		for (let e of z.current) {
			let t = o.get(e);
			if (t) for (let { edgeId: e } of t.values()) {
				let t = a.get(e);
				t && (t.selectable ?? g) && V.current.add(e);
			}
		}
		areSetsEqual(m, z.current) || s(getSelectionChanges(i, z.current)), areSetsEqual(h, V.current) || c(getSelectionChanges(a, V.current)), O.setState({ userSelectionRect: p }), C.setState(Un);
	}, r[21] = D, r[22] = E, r[23] = C, r[24] = x, r[25] = O, r[26] = w, r[27] = ce) : ce = r[27];
	let le = ce, ue;
	r[28] !== c || r[29] !== P || r[30] !== le || r[31] !== N ? (ue = () => {
		if (!c || !R.current) return;
		let [e, t] = calcAutoPan(G.current, R.current, P);
		N({
			x: e,
			y: t
		}).then((e) => {
			if (!U.current || !e) {
				S.current = requestAnimationFrame(ue);
				return;
			}
			let { x: t, y: n } = G.current;
			le(t, n), S.current = requestAnimationFrame(ue);
		});
	}, r[28] = c, r[29] = P, r[30] = le, r[31] = N, r[32] = ue) : ue = r[32];
	let de;
	r[33] === Symbol.for(`react.memo_cache_sentinel`) ? (de = () => {
		cancelAnimationFrame(S.current), S.current = 0, K.current = !1;
	}, r[33] = de) : de = r[33];
	let fe = de, pe, me;
	r[34] === Symbol.for(`react.memo_cache_sentinel`) ? (pe = () => () => fe(), me = [], r[34] = pe, r[35] = me) : (pe = r[34], me = r[35]), (0, import_react.useEffect)(pe, me);
	let he;
	r[36] !== ue || r[37] !== le || r[38] !== d || r[39] !== C || r[40] !== l || r[41] !== a || r[42] !== O || r[43] !== w ? (he = (e) => {
		let { userSelectionRect: t } = O.getState(), { transform: n } = w.getState(), { resetSelectedElements: r } = C.getState();
		if (!R.current || !t) return;
		let { x: i, y: o } = getEventPosition(e.nativeEvent, R.current);
		G.current = {
			x: i,
			y: o
		};
		let s = rendererPointToPoint({
			x: t.startX,
			y: t.startY
		}, n);
		if (!U.current) {
			let t = a ? 0 : l;
			if (Math.hypot(i - s.x, o - s.y) <= t) return;
			r(), d?.(e);
		}
		U.current = !0, K.current || (ue(), K.current = !0), le(i, o);
	}, r[36] = ue, r[37] = le, r[38] = d, r[39] = C, r[40] = l, r[41] = a, r[42] = O, r[43] = w, r[44] = he) : he = r[44];
	let ge = he, ve;
	r[45] !== T || r[46] !== I || r[47] !== J || r[48] !== f || r[49] !== C || r[50] !== O || r[51] !== k ? (ve = (e) => {
		if (!I) e.target === L.current && T.getState().connection.inProgress && (H.current = !0);
		else if (e.button === 0) {
			if (e.target?.releasePointerCapture?.(e.pointerId), !k && e.target === L.current && O.getState().userSelectionRect && J?.(e), C.setState({ userSelectionActive: !1 }), O.setState({ userSelectionRect: null }), U.current) {
				f?.(e);
				let t = z.current.size > 0;
				C.getState().nodesSelectionActive !== t && C.setState({ nodesSelectionActive: t });
			}
			fe();
		}
	}, r[45] = T, r[46] = I, r[47] = J, r[48] = f, r[49] = C, r[50] = O, r[51] = k, r[52] = ve) : ve = r[52];
	let ye = ve, xe;
	r[53] === Symbol.for(`react.memo_cache_sentinel`) ? (xe = (e) => {
		e.target?.releasePointerCapture?.(e.pointerId), fe();
	}, r[53] = xe) : xe = r[53];
	let Se = xe, Ce;
	if (r[54] !== F || r[55] !== i || r[56] !== s) Ce = cc([`react-flow__pane`, {
		draggable: s === !0 || Array.isArray(s) && s.includes(0),
		dragging: F,
		selection: i
	}]), r[54] = F, r[55] = i, r[56] = s, r[57] = Ce;
	else Ce = r[57];
	let we;
	r[58] !== I || r[59] !== J ? (we = I ? void 0 : (e) => Vn(e, J, L), r[58] = I, r[59] = J, r[60] = we) : we = r[60];
	let Te;
	r[61] === X ? Te = r[62] : (Te = (e) => Vn(e, X, L), r[61] = X, r[62] = Te);
	let Ee;
	r[63] === ne ? Ee = r[64] : (Ee = (e) => Vn(e, ne, L), r[63] = ne, r[64] = Ee);
	let De = I ? void 0 : g, Oe = I ? ge : _, ke = I ? Se : void 0, Ae = I ? oe : void 0, je = I ? ie : void 0, Me;
	r[65] === Symbol.for(`react.memo_cache_sentinel`) ? (Me = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Rn, {}), r[65] = Me) : Me = r[65];
	let Ne;
	return r[66] !== b || r[67] !== v || r[68] !== ye || r[69] !== Ce || r[70] !== we || r[71] !== Te || r[72] !== Ee || r[73] !== De || r[74] !== Oe || r[75] !== ke || r[76] !== Ae || r[77] !== je ? (Ne = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(`div`, {
		className: Ce,
		onClick: we,
		onContextMenu: Te,
		onWheel: Ee,
		onPointerEnter: De,
		onPointerMove: Oe,
		onPointerUp: ye,
		onPointerCancel: ke,
		onPointerDownCapture: Ae,
		onClickCapture: je,
		onPointerLeave: v,
		ref: L,
		style: Pn,
		children: [b, Me]
	}), r[66] = b, r[67] = v, r[68] = ye, r[69] = Ce, r[70] = we, r[71] = Te, r[72] = Ee, r[73] = De, r[74] = Oe, r[75] = ke, r[76] = Ae, r[77] = je, r[78] = Ne) : Ne = r[78], Ne;
}
function Un(e) {
	return e.userSelectionActive && !e.nodesSelectionActive ? e : {
		userSelectionActive: !0,
		nodesSelectionActive: !1
	};
}
function Wn(e) {
	return e.id;
}
function Gn(e) {
	return e.paneDragging;
}
function Kn(e) {
	return e.autoPanSpeed;
}
function qn(e) {
	return e.panBy;
}
function Jn(e) {
	return e.elementsSelectable;
}
function Yn(e) {
	return e.userSelectionActive;
}
function Xn({ id: e, optionsStore: t, nodesStore: n, unselect: r = !1, nodeRef: i }) {
	let { addSelectedNodes: a, unselectNodesAndEdges: o, multiSelectionActive: s, onError: c, nodesSelectionActive: l } = t.getState(), { nodeLookup: u } = n.getState(), d = u.get(e);
	d ? (l && t.setState({ nodesSelectionActive: !1 }), d.selected ? (r || d.selected && s) && (o({
		nodes: [d],
		edges: []
	}), requestAnimationFrame(() => i?.current?.blur())) : a([e])) : c?.(`012`, errorMessages.error012(e));
}
function Zn(t) {
	let n = (0, import_dist.c)(16), { nodeRef: r, disabled: i, noDragClassName: a, handleSelector: o, nodeId: s, isSelectable: c } = t, l = i !== void 0 && i, { optionsStore: u, viewportStore: d, nodesStore: f, edgesStore: p } = $(), [m, h] = (0, import_react.useState)(!1), g = (0, import_react.useRef)(), _, v;
	n[0] !== l || n[1] !== p || n[2] !== r || n[3] !== f || n[4] !== u || n[5] !== d ? (_ = () => {
		if (!l) return g.current = XYDrag({
			getStoreItems: () => {
				let { nodes: e, nodeLookup: t } = f.getState(), { edges: n } = p.getState(), { transform: r } = d.getState();
				return {
					...u.getState(),
					nodes: e,
					nodeLookup: t,
					edges: n,
					transform: r
				};
			},
			onNodeMouseDown: (e) => {
				Xn({
					id: e,
					optionsStore: u,
					nodesStore: f,
					nodeRef: r
				});
			},
			onDragStart: () => {
				h(!0);
			},
			onDragStop: () => {
				h(!1);
			}
		}), () => {
			g.current?.destroy(), g.current = void 0;
		};
	}, v = [
		l,
		u,
		d,
		f,
		p,
		r
	], n[0] = l, n[1] = p, n[2] = r, n[3] = f, n[4] = u, n[5] = d, n[6] = _, n[7] = v) : (_ = n[6], v = n[7]), (0, import_react.useEffect)(_, v);
	let y, x;
	return n[8] !== l || n[9] !== o || n[10] !== c || n[11] !== a || n[12] !== s || n[13] !== r ? (y = () => {
		!l && r.current && g.current && g.current.update({
			noDragClassName: a,
			handleSelector: o,
			domNode: r.current,
			isSelectable: c,
			nodeId: s
		});
	}, x = [
		a,
		o,
		l,
		c,
		r,
		s
	], n[8] = l, n[9] = o, n[10] = c, n[11] = a, n[12] = s, n[13] = r, n[14] = y, n[15] = x) : (y = n[14], x = n[15]), (0, import_react.useEffect)(y, x), m;
}
var Qn = (e) => (t) => t.selected && (t.draggable || e && t.draggable === void 0);
function $n() {
	let t = (0, import_dist.c)(3), { optionsStore: n, nodesStore: r } = $(), i;
	return t[0] !== r || t[1] !== n ? (i = (e) => {
		let { nodeExtent: t, snapToGrid: i, snapGrid: a, nodesDraggable: o, onError: s, updateNodePositions: c, nodeOrigin: l } = n.getState(), { nodeLookup: u } = r.getState(), d = /* @__PURE__ */ new Map(), f = Qn(o), p = i ? a[0] : 5, m = i ? a[1] : 5, h = e.direction.x * p * e.factor, g = e.direction.y * m * e.factor;
		for (let [, e] of u) {
			if (!f(e)) continue;
			let n = {
				x: e.internals.positionAbsolute.x + h,
				y: e.internals.positionAbsolute.y + g
			};
			i && (n = snapPosition(n, a));
			let { position: r, positionAbsolute: o } = calculateNodePosition({
				nodeId: e.id,
				nextPosition: n,
				nodeLookup: u,
				nodeExtent: t,
				nodeOrigin: l,
				onError: s
			});
			e.position = r, e.internals.positionAbsolute = o, d.set(e.id, e);
		}
		c(d);
	}, t[0] = r, t[1] = n, t[2] = i) : i = t[2], i;
}
var er = (0, import_react.createContext)(null);
var tr = er.Provider;
er.Consumer;
var nr = () => (0, import_react.useContext)(er);
var rr = (0, import_react.createContext)(null);
function ir(t) {
	let n = (0, import_dist.c)(3), { children: r } = t, i = Q(xt(ar)), a;
	return n[0] !== r || n[1] !== i ? (a = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(rr.Provider, {
		value: i,
		children: r
	}), n[0] = r, n[1] = i, n[2] = a) : a = n[2], a;
}
function ar(e) {
	return {
		connectOnClick: e.connectOnClick,
		noPanClassName: e.noPanClassName,
		rfId: e.rfId,
		connectionMode: e.connectionMode
	};
}
function or() {
	let e = (0, import_react.useContext)(rr);
	if (!e) throw Error(`useHandleConfig must be used within a HandleConfigProvider`);
	return e;
}
function sr(t) {
	let n = (0, import_dist.c)(2), r;
	return n[0] === t ? r = n[1] : (r = (e) => {
		let { connection: n } = e;
		return t ? t(n) : n;
	}, n[0] = t, n[1] = r), Tt(xt(r));
}
function cr(t) {
	let n = (0, import_dist.c)(5), { optionsStore: r, connectionStore: i } = $(), a;
	n[0] !== t || n[1] !== r ? (a = (e) => r.getState().pubSub.subscribeToConnectionForHandle(t, e), n[0] = t, n[1] = r, n[2] = a) : a = n[2];
	let o = a, s;
	n[3] === i ? s = n[4] : (s = () => i.getState(), n[3] = i, n[4] = s);
	let c = s;
	return (0, import_react.useSyncExternalStore)(o, c, c);
}
var lr = {
	connectingFrom: !1,
	connectingTo: !1,
	clickConnecting: !1,
	isPossibleEndHandle: !0,
	connectionInProgress: !1,
	clickConnectionInProgress: !1,
	valid: !1
};
var ur = (e, t, n, r, i) => {
	let { connectionClickStartHandle: o, connection: s } = e, { fromHandle: c, toHandle: l, isValid: u } = s;
	if (!c && !o) return lr;
	let d = l?.nodeId === t && l?.id === n && l?.type === r;
	return {
		connectingFrom: c?.nodeId === t && c?.id === n && c?.type === r,
		connectingTo: d,
		clickConnecting: o?.nodeId === t && o?.id === n && o?.type === r,
		isPossibleEndHandle: i === ConnectionMode.Strict ? c?.type !== r : t !== c?.nodeId || n !== c?.id,
		connectionInProgress: s.inProgress,
		clickConnectionInProgress: !!o,
		valid: d && u
	};
};
function dr(n, r) {
	let i = (0, import_dist.c)(85), a, o, s, c, l, u, d, f, p, m, g, _, v;
	i[0] === n ? (a = i[1], o = i[2], s = i[3], c = i[4], l = i[5], u = i[6], d = i[7], f = i[8], p = i[9], m = i[10], g = i[11], _ = i[12], v = i[13]) : ({type: p, position: m, isValidConnection: c, isConnectable: g, isConnectableStart: _, isConnectableEnd: v, id: s, onConnect: l, children: a, className: o, onMouseDown: u, onTouchStart: d, ...f} = n, i[0] = n, i[1] = a, i[2] = o, i[3] = s, i[4] = c, i[5] = l, i[6] = u, i[7] = d, i[8] = f, i[9] = p, i[10] = m, i[11] = g, i[12] = _, i[13] = v);
	let y = p === void 0 ? `source` : p, b = m === void 0 ? Position.Top : m, S = g === void 0 || g, C = _ === void 0 || _, w = v === void 0 || v, T = s || null, E = y === `target`, { optionsStore: D, viewportStore: O, connectionStore: k, nodesStore: A, edgesStore: j } = $(), { connectOnClick: M, noPanClassName: N, rfId: P, connectionMode: F } = or(), I = nr();
	I || D.getState().onError?.(`010`, errorMessages.error010());
	let L = I || ``, R;
	i[14] !== T || i[15] !== L || i[16] !== y ? (R = {
		nodeId: L,
		type: y,
		id: T
	}, i[14] = T, i[15] = L, i[16] = y, i[17] = R) : R = i[17];
	let ee = cr(R), B, V, H, U, W, G, K;
	if (i[18] !== o || i[19] !== ee || i[20] !== F || i[21] !== k || i[22] !== j || i[23] !== T || i[24] !== S || i[25] !== w || i[26] !== C || i[27] !== E || i[28] !== c || i[29] !== N || i[30] !== I || i[31] !== A || i[32] !== l || i[33] !== u || i[34] !== d || i[35] !== D || i[36] !== b || i[37] !== P || i[38] !== y || i[39] !== O) {
		let e = ur(ee, I, T, y, F), n;
		i[47] !== j || i[48] !== l || i[49] !== D ? (n = (e) => {
			let { defaultEdgeOptions: t, onConnect: n, hasDefaultEdges: r } = D.getState(), i = {
				...t,
				...e
			};
			if (r) {
				let { edges: e } = j.getState(), { setEdges: t, onError: n } = D.getState();
				t(ln(i, e, { onError: n }));
			}
			n?.(i), l?.(i);
		}, i[47] = j, i[48] = l, i[49] = D, i[50] = n) : n = i[50];
		let r = n, a;
		i[51] !== k || i[52] !== T || i[53] !== C || i[54] !== E || i[55] !== c || i[56] !== I || i[57] !== A || i[58] !== r || i[59] !== u || i[60] !== d || i[61] !== D || i[62] !== O ? (a = (e) => {
			if (!I) return;
			let t = isMouseEvent(e.nativeEvent);
			if (C && (t && e.button === 0 || !t)) {
				let t = D.getState();
				XYHandle.onPointerDown(e.nativeEvent, {
					handleDomNode: e.currentTarget,
					autoPanOnConnect: t.autoPanOnConnect,
					connectionMode: t.connectionMode,
					connectionRadius: t.connectionRadius,
					domNode: t.domNode,
					nodeLookup: A.getState().nodeLookup,
					lib: `react`,
					isTarget: E,
					handleId: T,
					nodeId: I,
					flowId: t.rfId,
					panBy: t.panBy,
					cancelConnection: t.cancelConnection,
					onConnectStart: t.onConnectStart,
					onConnectEnd: (...e) => {
						let t = e;
						return D.getState().onConnectEnd?.(...t);
					},
					updateConnection: t.updateConnection,
					onConnect: r,
					isValidConnection: c || ((...e) => {
						let t = e;
						return D.getState().isValidConnection?.(...t) ?? !0;
					}),
					getTransform: () => O.getState().transform,
					getFromHandle: () => k.getState().connection.fromHandle,
					autoPanSpeed: t.autoPanSpeed,
					dragThreshold: t.connectionDragThreshold
				});
			}
			t ? u?.(e) : d?.(e);
		}, i[51] = k, i[52] = T, i[53] = C, i[54] = E, i[55] = c, i[56] = I, i[57] = A, i[58] = r, i[59] = u, i[60] = d, i[61] = D, i[62] = O, i[63] = a) : a = i[63], V = a;
		let s;
		i[64] !== k || i[65] !== T || i[66] !== C || i[67] !== c || i[68] !== I || i[69] !== A || i[70] !== r || i[71] !== D || i[72] !== y ? (s = (e) => {
			let { onClickConnectStart: t, onClickConnectEnd: n, updateConnectionClickStart: i, connectionMode: a, isValidConnection: o, rfId: s } = D.getState(), { connectionClickStartHandle: l, connection: u } = k.getState(), { nodeLookup: d } = A.getState();
			if (!I || !l && !C) return;
			if (!l) {
				t?.(e.nativeEvent, {
					nodeId: I,
					handleId: T,
					handleType: y
				}), i({
					nodeId: I,
					type: y,
					id: T
				});
				return;
			}
			let f = getHostForElement(e.target), p = c || o, { connection: m, isValid: h } = XYHandle.isValid(e.nativeEvent, {
				handle: {
					nodeId: I,
					id: T,
					type: y
				},
				connectionMode: a,
				fromNodeId: l.nodeId,
				fromHandleId: l.id || null,
				fromType: l.type,
				isValidConnection: p,
				flowId: s,
				doc: f,
				lib: `react`,
				nodeLookup: d
			});
			h && m && r(m);
			let g = structuredClone(u);
			delete g.inProgress, g.toPosition = g.toHandle ? g.toHandle.position : null, n?.(e, g), i(null);
		}, i[64] = k, i[65] = T, i[66] = C, i[67] = c, i[68] = I, i[69] = A, i[70] = r, i[71] = D, i[72] = y, i[73] = s) : s = i[73], B = s, G = T, K = I, H = b, U = `${P}-${I}-${T}-${y}`, W = cc([
			`react-flow__handle`,
			`react-flow__handle-${b}`,
			`nodrag`,
			N,
			o,
			{
				source: !E,
				target: E,
				connectable: S,
				connectablestart: C,
				connectableend: w,
				clickconnecting: e.clickConnecting,
				connectingfrom: e.connectingFrom,
				connectingto: e.connectingTo,
				valid: e.valid,
				connectionindicator: S && (!e.connectionInProgress || e.isPossibleEndHandle) && (e.connectionInProgress || e.clickConnecting ? w : C)
			}
		]), i[18] = o, i[19] = ee, i[20] = F, i[21] = k, i[22] = j, i[23] = T, i[24] = S, i[25] = w, i[26] = C, i[27] = E, i[28] = c, i[29] = N, i[30] = I, i[31] = A, i[32] = l, i[33] = u, i[34] = d, i[35] = D, i[36] = b, i[37] = P, i[38] = y, i[39] = O, i[40] = B, i[41] = V, i[42] = H, i[43] = U, i[44] = W, i[45] = G, i[46] = K;
	} else B = i[40], V = i[41], H = i[42], U = i[43], W = i[44], G = i[45], K = i[46];
	let q = M ? B : void 0, J;
	return i[74] !== a || i[75] !== V || i[76] !== r || i[77] !== f || i[78] !== H || i[79] !== U || i[80] !== W || i[81] !== q || i[82] !== G || i[83] !== K ? (J = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`div`, {
		"data-handleid": G,
		"data-nodeid": K,
		"data-handlepos": H,
		"data-id": U,
		className: W,
		onMouseDown: V,
		onTouchStart: V,
		onClick: q,
		ref: r,
		...f,
		children: a
	}), i[74] = a, i[75] = V, i[76] = r, i[77] = f, i[78] = H, i[79] = U, i[80] = W, i[81] = q, i[82] = G, i[83] = K, i[84] = J) : J = i[84], J;
}
var fr = (0, import_react.memo)(pn(dr));
function pr(t) {
	let n = (0, import_dist.c)(6), { data: r, isConnectable: i, sourcePosition: a } = t, o = a === void 0 ? Position.Bottom : a, s = r?.label, c;
	n[0] !== i || n[1] !== o ? (c = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(fr, {
		type: `source`,
		position: o,
		isConnectable: i
	}), n[0] = i, n[1] = o, n[2] = c) : c = n[2];
	let l;
	return n[3] !== s || n[4] !== c ? (l = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [s, c] }), n[3] = s, n[4] = c, n[5] = l) : l = n[5], l;
}
function mr(t) {
	let n = (0, import_dist.c)(10), { data: r, isConnectable: i, targetPosition: a, sourcePosition: o } = t, s = a === void 0 ? Position.Top : a, c = o === void 0 ? Position.Bottom : o, l;
	n[0] !== i || n[1] !== s ? (l = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(fr, {
		type: `target`,
		position: s,
		isConnectable: i
	}), n[0] = i, n[1] = s, n[2] = l) : l = n[2];
	let u = r?.label, d;
	n[3] !== i || n[4] !== c ? (d = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(fr, {
		type: `source`,
		position: c,
		isConnectable: i
	}), n[3] = i, n[4] = c, n[5] = d) : d = n[5];
	let f;
	return n[6] !== l || n[7] !== u || n[8] !== d ? (f = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		l,
		u,
		d
	] }), n[6] = l, n[7] = u, n[8] = d, n[9] = f) : f = n[9], f;
}
function hr() {
	return null;
}
function gr(t) {
	let n = (0, import_dist.c)(6), { data: r, isConnectable: i, targetPosition: a } = t, o = a === void 0 ? Position.Top : a, s;
	n[0] !== i || n[1] !== o ? (s = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(fr, {
		type: `target`,
		position: o,
		isConnectable: i
	}), n[0] = i, n[1] = o, n[2] = s) : s = n[2];
	let c = r?.label, l;
	return n[3] !== s || n[4] !== c ? (l = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [s, c] }), n[3] = s, n[4] = c, n[5] = l) : l = n[5], l;
}
var _r = {
	ArrowUp: {
		x: 0,
		y: -1
	},
	ArrowDown: {
		x: 0,
		y: 1
	},
	ArrowLeft: {
		x: -1,
		y: 0
	},
	ArrowRight: {
		x: 1,
		y: 0
	}
};
var vr = {
	input: pr,
	default: mr,
	output: gr,
	group: hr
};
function yr(e) {
	return e.internals.handleBounds === void 0 ? {
		width: e.width ?? e.initialWidth ?? e.style?.width,
		height: e.height ?? e.initialHeight ?? e.style?.height
	} : {
		width: e.width ?? e.style?.width,
		height: e.height ?? e.style?.height
	};
}
var br = (e) => {
	let { width: t, height: n, x: r, y: i } = getInternalNodesBounds(e.nodeLookup, { filter: (e) => !!e.selected });
	return {
		width: isNumeric(t) ? t : null,
		height: isNumeric(n) ? n : null,
		x: r,
		y: i
	};
};
function xr(n) {
	let r = (0, import_dist.c)(26), { onSelectionContextMenu: i, noPanClassName: a, disableKeyboardA11y: o } = n, { nodesStore: s } = $(), { width: c, height: l, x: u, y: d } = Et(xt(br)), f = Q(Cr), { transform: p } = wt(), m = `translate(${p[0]}px,${p[1]}px) scale(${p[2]}) translate(${u}px,${d}px)`, h = $n(), g = (0, import_react.useRef)(null), _, v;
	r[0] === o ? (_ = r[1], v = r[2]) : (_ = () => {
		o || g.current?.focus({ preventScroll: !0 });
	}, v = [o], r[0] = o, r[1] = _, r[2] = v), (0, import_react.useEffect)(_, v);
	let y = !f && c !== null && l !== null, b = !y, x;
	if (r[3] === b ? x = r[4] : (x = {
		nodeRef: g,
		disabled: b
	}, r[3] = b, r[4] = x), Zn(x), !y) return null;
	let S;
	r[5] !== s || r[6] !== i ? (S = i ? (e) => {
		let t = s.getState().nodes.filter(Sr);
		i(e, t);
	} : void 0, r[5] = s, r[6] = i, r[7] = S) : S = r[7];
	let C = S, w;
	r[8] === h ? w = r[9] : (w = (e) => {
		Object.prototype.hasOwnProperty.call(_r, e.key) && (e.preventDefault(), h({
			direction: _r[e.key],
			factor: e.shiftKey ? 4 : 1
		}));
	}, r[8] = h, r[9] = w);
	let T = w, E;
	r[10] === a ? E = r[11] : (E = cc([
		`react-flow__nodesselection`,
		`react-flow__container`,
		a
	]), r[10] = a, r[11] = E);
	let D;
	r[12] === m ? D = r[13] : (D = { transform: m }, r[12] = m, r[13] = D);
	let O = o ? void 0 : -1, k = o ? void 0 : T, A;
	r[14] !== l || r[15] !== c ? (A = {
		width: c,
		height: l
	}, r[14] = l, r[15] = c, r[16] = A) : A = r[16];
	let j;
	r[17] !== C || r[18] !== k || r[19] !== A || r[20] !== O ? (j = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`div`, {
		ref: g,
		className: `react-flow__nodesselection-rect`,
		onContextMenu: C,
		tabIndex: O,
		onKeyDown: k,
		style: A
	}), r[17] = C, r[18] = k, r[19] = A, r[20] = O, r[21] = j) : j = r[21];
	let M;
	return r[22] !== j || r[23] !== E || r[24] !== D ? (M = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`div`, {
		className: E,
		style: D,
		children: j
	}), r[22] = j, r[23] = E, r[24] = D, r[25] = M) : M = r[25], M;
}
function Sr(e) {
	return e.selected;
}
function Cr(e) {
	return e.userSelectionActive;
}
var wr = typeof window < `u` ? window : void 0;
function Tr(t) {
	let n = (0, import_dist.c)(54), { children: r, onPaneClick: i, onPaneMouseEnter: a, onPaneMouseMove: o, onPaneMouseLeave: s, onPaneContextMenu: c, onPaneScroll: l, paneDragThreshold: u, deleteKeyCode: d, selectionKeyCode: f, selectionOnDrag: p, selectionMode: m, onSelectionStart: h, onSelectionEnd: g, multiSelectionKeyCode: _, panActivationKeyCode: v, zoomActivationKeyCode: y, elementsSelectable: b, zoomOnScroll: x, zoomOnPinch: S, panOnScroll: C, panOnScrollSpeed: w, panOnScrollMode: T, zoomOnDoubleClick: E, panOnDrag: D, autoPanOnSelection: O, defaultViewport: k, translateExtent: A, minZoom: j, maxZoom: M, preventScrolling: N, onSelectionContextMenu: P, noWheelClassName: F, noPanClassName: I, disableKeyboardA11y: L, onViewportChange: R, isControlledViewport: ee } = t, z = Q(Dr), B = Q(Er), V;
	n[0] === Symbol.for(`react.memo_cache_sentinel`) ? (V = { target: wr }, n[0] = V) : V = n[0];
	let H = tn(f, V), U;
	n[1] === Symbol.for(`react.memo_cache_sentinel`) ? (U = { target: wr }, n[1] = U) : U = n[1];
	let W = tn(v, U), G = W || D, K = W || C, q;
	n[2] !== G || n[3] !== p ? (q = p && !isLeftClickPan(G ?? !0), n[2] = G, n[3] = p, n[4] = q) : q = n[4];
	let J = q, Y = H || B || J, X;
	n[5] !== d || n[6] !== _ ? (X = {
		deleteKeyCode: d,
		multiSelectionKeyCode: _
	}, n[5] = d, n[6] = _, n[7] = X) : X = n[7], Mn(X);
	let te = !H && G, ne = !!Y, re;
	n[8] !== L || n[9] !== I || n[10] !== z || n[11] !== P ? (re = z && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(xr, {
		onSelectionContextMenu: P,
		noPanClassName: I,
		disableKeyboardA11y: L
	}), n[8] = L, n[9] = I, n[10] = z, n[11] = P, n[12] = re) : re = n[12];
	let ie;
	n[13] !== J || n[14] !== O || n[15] !== r || n[16] !== i || n[17] !== c || n[18] !== a || n[19] !== s || n[20] !== o || n[21] !== l || n[22] !== g || n[23] !== h || n[24] !== G || n[25] !== u || n[26] !== H || n[27] !== m || n[28] !== ne || n[29] !== re ? (ie = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Hn, {
		onSelectionStart: h,
		onSelectionEnd: g,
		onPaneClick: i,
		onPaneMouseEnter: a,
		onPaneMouseMove: o,
		onPaneMouseLeave: s,
		onPaneContextMenu: c,
		onPaneScroll: l,
		panOnDrag: G,
		autoPanOnSelection: O,
		isSelecting: ne,
		selectionMode: m,
		selectionKeyPressed: H,
		paneDragThreshold: u,
		selectionOnDrag: J,
		children: [r, re]
	}), n[13] = J, n[14] = O, n[15] = r, n[16] = i, n[17] = c, n[18] = a, n[19] = s, n[20] = o, n[21] = l, n[22] = g, n[23] = h, n[24] = G, n[25] = u, n[26] = H, n[27] = m, n[28] = ne, n[29] = re, n[30] = ie) : ie = n[30];
	let ae;
	return n[31] !== k || n[32] !== b || n[33] !== ee || n[34] !== M || n[35] !== j || n[36] !== I || n[37] !== F || n[38] !== c || n[39] !== R || n[40] !== W || n[41] !== K || n[42] !== T || n[43] !== w || n[44] !== u || n[45] !== N || n[46] !== te || n[47] !== ie || n[48] !== A || n[49] !== y || n[50] !== E || n[51] !== S || n[52] !== x ? (ae = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Fn, {
		onPaneContextMenu: c,
		elementsSelectable: b,
		zoomOnScroll: x,
		zoomOnPinch: S,
		panOnScroll: K,
		panActivationKeyPressed: W,
		panOnScrollSpeed: w,
		panOnScrollMode: T,
		zoomOnDoubleClick: E,
		panOnDrag: te,
		defaultViewport: k,
		translateExtent: A,
		minZoom: j,
		maxZoom: M,
		zoomActivationKeyCode: y,
		preventScrolling: N,
		noWheelClassName: F,
		noPanClassName: I,
		onViewportChange: R,
		isControlledViewport: ee,
		paneDragThreshold: u,
		children: ie
	}), n[31] = k, n[32] = b, n[33] = ee, n[34] = M, n[35] = j, n[36] = I, n[37] = F, n[38] = c, n[39] = R, n[40] = W, n[41] = K, n[42] = T, n[43] = w, n[44] = u, n[45] = N, n[46] = te, n[47] = ie, n[48] = A, n[49] = y, n[50] = E, n[51] = S, n[52] = x, n[53] = ae) : ae = n[53], ae;
}
function Er(e) {
	return e.userSelectionActive;
}
function Dr(e) {
	return e.nodesSelectionActive;
}
Tr.displayName = `FlowRenderer`;
var Or = Tr;
var kr = (e, t) => (n) => e ? getNodesInside(n.nodeLookup, {
	x: 0,
	y: 0,
	width: t.width,
	height: t.height
}, t.transform, !0).map((e) => e.id) : Array.from(n.nodeLookup.keys());
function Ar(t) {
	let n = (0, import_dist.c)(5), r;
	n[0] === t ? r = n[1] : (r = (e) => t ? e : void 0, n[0] = t, n[1] = r);
	let i = wt(r), a;
	return n[2] !== t || n[3] !== i ? (a = kr(t, i), n[2] = t, n[3] = i, n[4] = a) : a = n[4], Et(xt(a));
}
function jr() {
	let t = (0, import_dist.c)(5), { optionsStore: n } = $(), r;
	t[0] === n ? r = t[1] : (r = () => typeof ResizeObserver > `u` ? null : new ResizeObserver((e) => {
		let t = /* @__PURE__ */ new Map();
		e.forEach((e) => {
			let n = e.target.getAttribute(`data-id`);
			t.set(n, {
				id: n,
				nodeElement: e.target,
				force: !0
			});
		}), n.getState().updateNodeInternals(t);
	}), t[0] = n, t[1] = r);
	let [i] = (0, import_react.useState)(r), a, o;
	return t[2] === i ? (a = t[3], o = t[4]) : (a = () => () => {
		i?.disconnect();
	}, o = [i], t[2] = i, t[3] = a, t[4] = o), (0, import_react.useEffect)(a, o), i;
}
function Pr(t) {
	let n = (0, import_dist.c)(6), { optionsStore: r, nodesStore: i } = $(), a;
	n[0] !== t || n[1] !== r ? (a = (e) => r.getState().pubSub.subscribeToNode(t, e), n[0] = t, n[1] = r, n[2] = a) : a = n[2];
	let o = a, s;
	n[3] !== t || n[4] !== i ? (s = () => i.getState().nodeLookup.get(t), n[3] = t, n[4] = i, n[5] = s) : s = n[5];
	let c = s;
	return (0, import_react.useSyncExternalStore)(o, c, c);
}
function Lr(t) {
	let n = (0, import_dist.c)(23), { node: r, nodeType: i, hasDimensions: a, resizeObserver: o } = t, { optionsStore: s } = $(), c = (0, import_react.useRef)(null), l = (0, import_react.useRef)(null), u = (0, import_react.useRef)(r.sourcePosition), d = (0, import_react.useRef)(r.targetPosition), f = (0, import_react.useRef)(i), p = a && !!r.internals.handleBounds, m;
	n[0] !== p || n[1] !== r.hidden || n[2] !== o ? (m = () => {
		!c.current || r.hidden || p && l.current === c.current || (l.current && o?.unobserve(l.current), o?.observe(c.current), l.current = c.current);
	}, n[0] = p, n[1] = r.hidden, n[2] = o, n[3] = m) : m = n[3];
	let h;
	n[4] !== p || n[5] !== r.hidden || n[6] !== r.measured.height || n[7] !== r.measured.width ? (h = [
		p,
		r.hidden,
		r.measured.width,
		r.measured.height
	], n[4] = p, n[5] = r.hidden, n[6] = r.measured.height, n[7] = r.measured.width, n[8] = h) : h = n[8], (0, import_react.useEffect)(m, h);
	let g;
	n[9] === o ? g = n[10] : (g = () => () => {
		l.current && (o?.unobserve(l.current), l.current = null);
	}, n[9] = o, n[10] = g);
	let _;
	n[11] === Symbol.for(`react.memo_cache_sentinel`) ? (_ = [], n[11] = _) : _ = n[11], (0, import_react.useEffect)(g, _);
	let v;
	n[12] !== r.id || n[13] !== r.sourcePosition || n[14] !== r.targetPosition || n[15] !== i || n[16] !== s ? (v = () => {
		if (c.current) {
			let e = f.current !== i, t = u.current !== r.sourcePosition, n = d.current !== r.targetPosition;
			(e || t || n) && (f.current = i, u.current = r.sourcePosition, d.current = r.targetPosition, s.getState().updateNodeInternals(/* @__PURE__ */ new Map([[r.id, {
				id: r.id,
				nodeElement: c.current,
				force: !0
			}]])));
		}
	}, n[12] = r.id, n[13] = r.sourcePosition, n[14] = r.targetPosition, n[15] = i, n[16] = s, n[17] = v) : v = n[17];
	let y;
	return n[18] !== r.id || n[19] !== r.sourcePosition || n[20] !== r.targetPosition || n[21] !== i ? (y = [
		r.id,
		i,
		r.sourcePosition,
		r.targetPosition
	], n[18] = r.id, n[19] = r.sourcePosition, n[20] = r.targetPosition, n[21] = i, n[22] = y) : y = n[22], (0, import_react.useEffect)(v, y), c;
}
function Rr(n) {
	let r = (0, import_dist.c)(119), { id: i, onClick: a, onMouseEnter: o, onMouseMove: s, onMouseLeave: c, onContextMenu: l, onDoubleClick: u, nodesDraggable: d, elementsSelectable: f, nodesConnectable: p, nodesFocusable: m, resizeObserver: h, noDragClassName: g, noPanClassName: _, disableKeyboardA11y: v, rfId: y, nodeTypes: b, onError: x } = n, S = Pr(i), { internals: C } = S, w = S.type || `default`, T = b?.[w] || vr[w];
	T === void 0 && (x?.(`003`, errorMessages.error003(w)), w = `default`, T = b?.default || vr.default);
	let E = !!(S.draggable || d && S.draggable === void 0), D = !!(S.selectable || f && S.selectable === void 0), O = !!(S.connectable || p && S.connectable === void 0), k = !!(S.focusable || m && S.focusable === void 0), { optionsStore: A, viewportStore: j, nodesStore: M } = $(), N;
	r[0] === S ? N = r[1] : (N = nodeHasDimensions(S), r[0] = S, r[1] = N);
	let P = N, F;
	r[2] !== P || r[3] !== S || r[4] !== w || r[5] !== h ? (F = {
		node: S,
		nodeType: w,
		hasDimensions: P,
		resizeObserver: h
	}, r[2] = P, r[3] = S, r[4] = w, r[5] = h, r[6] = F) : F = r[6];
	let I = Lr(F), L = S.hidden || !E, R;
	r[7] !== i || r[8] !== D || r[9] !== g || r[10] !== S.dragHandle || r[11] !== I || r[12] !== L ? (R = {
		nodeRef: I,
		disabled: L,
		noDragClassName: g,
		handleSelector: S.dragHandle,
		nodeId: i,
		isSelectable: D
	}, r[7] = i, r[8] = D, r[9] = g, r[10] = S.dragHandle, r[11] = I, r[12] = L, r[13] = R) : R = r[13];
	let B = Zn(R), V = $n();
	if (S.hidden) return null;
	let H;
	r[14] === S ? H = r[15] : (H = getNodeDimensions(S), r[14] = S, r[15] = H);
	let U = H, W;
	r[16] === S ? W = r[17] : (W = yr(S), r[16] = S, r[17] = W);
	let G = W, K = D || E || a || o || s || c, q;
	r[18] !== C.userNode || r[19] !== o ? (q = o ? (e) => o(e, { ...C.userNode }) : void 0, r[18] = C.userNode, r[19] = o, r[20] = q) : q = r[20];
	let J = q, Y;
	r[21] !== C.userNode || r[22] !== s ? (Y = s ? (e) => s(e, { ...C.userNode }) : void 0, r[21] = C.userNode, r[22] = s, r[23] = Y) : Y = r[23];
	let X = Y, te;
	r[24] !== C.userNode || r[25] !== c ? (te = c ? (e) => c(e, { ...C.userNode }) : void 0, r[24] = C.userNode, r[25] = c, r[26] = te) : te = r[26];
	let ne = te, re;
	r[27] !== C.userNode || r[28] !== l ? (re = l ? (e) => l(e, { ...C.userNode }) : void 0, r[27] = C.userNode, r[28] = l, r[29] = re) : re = r[29];
	let ie = re, ae;
	r[30] !== C.userNode || r[31] !== u ? (ae = u ? (e) => u(e, { ...C.userNode }) : void 0, r[30] = C.userNode, r[31] = u, r[32] = ae) : ae = r[32];
	let oe = ae, se;
	r[33] !== i || r[34] !== C.userNode || r[35] !== E || r[36] !== D || r[37] !== I || r[38] !== M || r[39] !== a || r[40] !== A ? (se = (e) => {
		let { selectNodesOnDrag: t, nodeDragThreshold: n } = A.getState();
		D && (!t || !E || n > 0) && Xn({
			id: i,
			optionsStore: A,
			nodesStore: M,
			nodeRef: I
		}), a && a(e, { ...C.userNode });
	}, r[33] = i, r[34] = C.userNode, r[35] = E, r[36] = D, r[37] = I, r[38] = M, r[39] = a, r[40] = A, r[41] = se) : se = r[41];
	let ce = se, le;
	r[42] !== v || r[43] !== i || r[44] !== C.positionAbsolute || r[45] !== E || r[46] !== D || r[47] !== V || r[48] !== S.selected || r[49] !== I || r[50] !== M || r[51] !== A ? (le = (e) => {
		if (!(isInputDOMNode(e.nativeEvent) || v)) {
			if (elementSelectionKeys.includes(e.key) && D) {
				let t = e.key === `Escape`;
				Xn({
					id: i,
					optionsStore: A,
					nodesStore: M,
					unselect: t,
					nodeRef: I
				});
			} else if (E && S.selected && Object.prototype.hasOwnProperty.call(_r, e.key)) {
				e.preventDefault(), V({
					direction: _r[e.key],
					factor: e.shiftKey ? 4 : 1
				});
				let { ariaLabelConfig: t } = A.getState(), { nodeLookup: n } = M.getState(), r = n.get(i)?.internals.positionAbsolute ?? C.positionAbsolute;
				A.setState({ ariaLiveMessage: t[`node.a11yDescription.ariaLiveMessage`]({
					direction: e.key.replace(`Arrow`, ``).toLowerCase(),
					x: ~~r.x,
					y: ~~r.y
				}) });
			}
		}
	}, r[42] = v, r[43] = i, r[44] = C.positionAbsolute, r[45] = E, r[46] = D, r[47] = V, r[48] = S.selected, r[49] = I, r[50] = M, r[51] = A, r[52] = le) : le = r[52];
	let ue = le, de;
	r[53] !== v || r[54] !== i || r[55] !== S || r[56] !== U || r[57] !== I || r[58] !== A || r[59] !== j ? (de = () => {
		if (v || !I.current?.matches(`:focus-visible`)) return;
		let { transform: e, width: t, height: n } = j.getState(), { autoPanOnNodeFocus: r, setCenter: a } = A.getState();
		r && (getNodesInside(/* @__PURE__ */ new Map([[i, S]]), {
			x: 0,
			y: 0,
			width: t,
			height: n
		}, e, !0).length > 0 || a(S.position.x + U.width / 2, S.position.y + U.height / 2, { zoom: e[2] }));
	}, r[53] = v, r[54] = i, r[55] = S, r[56] = U, r[57] = I, r[58] = A, r[59] = j, r[60] = de) : de = r[60];
	let fe = de, me = `react-flow__node-${w}`, he;
	r[61] !== B || r[62] !== C.isParent || r[63] !== E || r[64] !== D || r[65] !== _ || r[66] !== S.className || r[67] !== S.selected || r[68] !== me ? (he = cc([
		`react-flow__node`,
		me,
		{ [_]: E },
		S.className,
		{
			selected: S.selected,
			selectable: D,
			parent: C.isParent,
			draggable: E,
			dragging: B
		}
	]), r[61] = B, r[62] = C.isParent, r[63] = E, r[64] = D, r[65] = _, r[66] = S.className, r[67] = S.selected, r[68] = me, r[69] = he) : he = r[69];
	let ge = `translate(${C.positionAbsolute.x}px,${C.positionAbsolute.y}px)`, ve = K ? `all` : `none`, ye = P ? `visible` : `hidden`, be;
	r[70] !== G || r[71] !== C.z || r[72] !== S.style || r[73] !== ge || r[74] !== ve || r[75] !== ye ? (be = {
		zIndex: C.z,
		transform: ge,
		pointerEvents: ve,
		visibility: ye,
		...S.style,
		...G
	}, r[70] = G, r[71] = C.z, r[72] = S.style, r[73] = ge, r[74] = ve, r[75] = ye, r[76] = be) : be = r[76];
	let xe = `rf__node-${i}`, Se = k ? ue : void 0, Ce = k ? 0 : void 0, we = k ? fe : void 0, Te = S.ariaRole ?? (k ? `group` : void 0), Ee = v ? void 0 : `${Mt}-${y}`, De = S.selected ?? !1, Oe = S.deletable ?? !0, ke;
	r[77] !== T || r[78] !== B || r[79] !== i || r[80] !== C.positionAbsolute.x || r[81] !== C.positionAbsolute.y || r[82] !== C.z || r[83] !== O || r[84] !== E || r[85] !== D || r[86] !== S.data || r[87] !== S.dragHandle || r[88] !== S.parentId || r[89] !== S.sourcePosition || r[90] !== S.targetPosition || r[91] !== U || r[92] !== w || r[93] !== De || r[94] !== Oe ? (ke = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(T, {
		id: i,
		data: S.data,
		type: w,
		positionAbsoluteX: C.positionAbsolute.x,
		positionAbsoluteY: C.positionAbsolute.y,
		selected: De,
		selectable: D,
		draggable: E,
		deletable: Oe,
		isConnectable: O,
		sourcePosition: S.sourcePosition,
		targetPosition: S.targetPosition,
		dragging: B,
		dragHandle: S.dragHandle,
		zIndex: C.z,
		parentId: S.parentId,
		...U
	}), r[77] = T, r[78] = B, r[79] = i, r[80] = C.positionAbsolute.x, r[81] = C.positionAbsolute.y, r[82] = C.z, r[83] = O, r[84] = E, r[85] = D, r[86] = S.data, r[87] = S.dragHandle, r[88] = S.parentId, r[89] = S.sourcePosition, r[90] = S.targetPosition, r[91] = U, r[92] = w, r[93] = De, r[94] = Oe, r[95] = ke) : ke = r[95];
	let Ae;
	r[96] !== i || r[97] !== ke ? (Ae = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(tr, {
		value: i,
		children: ke
	}), r[96] = i, r[97] = ke, r[98] = Ae) : Ae = r[98];
	let je;
	return r[99] !== i || r[100] !== S.ariaLabel || r[101] !== S.domAttributes || r[102] !== I || r[103] !== ie || r[104] !== oe || r[105] !== J || r[106] !== ne || r[107] !== X || r[108] !== ce || r[109] !== he || r[110] !== be || r[111] !== xe || r[112] !== Se || r[113] !== Ce || r[114] !== we || r[115] !== Te || r[116] !== Ee || r[117] !== Ae ? (je = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`div`, {
		className: he,
		ref: I,
		style: be,
		"data-id": i,
		"data-testid": xe,
		onMouseEnter: J,
		onMouseMove: X,
		onMouseLeave: ne,
		onContextMenu: ie,
		onClick: ce,
		onDoubleClick: oe,
		onKeyDown: Se,
		tabIndex: Ce,
		onFocus: we,
		role: Te,
		"aria-roledescription": `node`,
		"aria-describedby": Ee,
		"aria-label": S.ariaLabel,
		...S.domAttributes,
		children: Ae
	}), r[99] = i, r[100] = S.ariaLabel, r[101] = S.domAttributes, r[102] = I, r[103] = ie, r[104] = oe, r[105] = J, r[106] = ne, r[107] = X, r[108] = ce, r[109] = he, r[110] = be, r[111] = xe, r[112] = Se, r[113] = Ce, r[114] = we, r[115] = Te, r[116] = Ee, r[117] = Ae, r[118] = je) : je = r[118], je;
}
var zr = (0, import_react.memo)(Rr);
function Br(t) {
	let n = (0, import_dist.c)(41), r = Q(Wr), i = Q(Ur), a = Q(Hr), o = Q(Vr), s = Ar(t.onlyRenderVisibleElements), c = jr(), l;
	if (n[0] !== a || n[1] !== s || n[2] !== r || n[3] !== i || n[4] !== o || n[5] !== t.disableKeyboardA11y || n[6] !== t.noDragClassName || n[7] !== t.noPanClassName || n[8] !== t.nodeExtent || n[9] !== t.nodeTypes || n[10] !== t.nodesDraggable || n[11] !== t.onNodeClick || n[12] !== t.onNodeContextMenu || n[13] !== t.onNodeDoubleClick || n[14] !== t.onNodeMouseEnter || n[15] !== t.onNodeMouseLeave || n[16] !== t.onNodeMouseMove || n[17] !== t.rfId || n[18] !== c) {
		let e;
		n[20] !== a || n[21] !== r || n[22] !== i || n[23] !== o || n[24] !== t.disableKeyboardA11y || n[25] !== t.noDragClassName || n[26] !== t.noPanClassName || n[27] !== t.nodeExtent || n[28] !== t.nodeTypes || n[29] !== t.nodesDraggable || n[30] !== t.onNodeClick || n[31] !== t.onNodeContextMenu || n[32] !== t.onNodeDoubleClick || n[33] !== t.onNodeMouseEnter || n[34] !== t.onNodeMouseLeave || n[35] !== t.onNodeMouseMove || n[36] !== t.rfId || n[37] !== c ? (e = (e) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(zr, {
			id: e,
			nodeTypes: t.nodeTypes,
			nodeExtent: t.nodeExtent,
			onClick: t.onNodeClick,
			onMouseEnter: t.onNodeMouseEnter,
			onMouseMove: t.onNodeMouseMove,
			onMouseLeave: t.onNodeMouseLeave,
			onContextMenu: t.onNodeContextMenu,
			onDoubleClick: t.onNodeDoubleClick,
			noDragClassName: t.noDragClassName,
			noPanClassName: t.noPanClassName,
			rfId: t.rfId,
			disableKeyboardA11y: t.disableKeyboardA11y,
			resizeObserver: c,
			nodesDraggable: t.nodesDraggable ?? !0,
			nodesConnectable: r,
			nodesFocusable: i,
			elementsSelectable: a,
			onError: o
		}, e), n[20] = a, n[21] = r, n[22] = i, n[23] = o, n[24] = t.disableKeyboardA11y, n[25] = t.noDragClassName, n[26] = t.noPanClassName, n[27] = t.nodeExtent, n[28] = t.nodeTypes, n[29] = t.nodesDraggable, n[30] = t.onNodeClick, n[31] = t.onNodeContextMenu, n[32] = t.onNodeDoubleClick, n[33] = t.onNodeMouseEnter, n[34] = t.onNodeMouseLeave, n[35] = t.onNodeMouseMove, n[36] = t.rfId, n[37] = c, n[38] = e) : e = n[38], l = s.map(e), n[0] = a, n[1] = s, n[2] = r, n[3] = i, n[4] = o, n[5] = t.disableKeyboardA11y, n[6] = t.noDragClassName, n[7] = t.noPanClassName, n[8] = t.nodeExtent, n[9] = t.nodeTypes, n[10] = t.nodesDraggable, n[11] = t.onNodeClick, n[12] = t.onNodeContextMenu, n[13] = t.onNodeDoubleClick, n[14] = t.onNodeMouseEnter, n[15] = t.onNodeMouseLeave, n[16] = t.onNodeMouseMove, n[17] = t.rfId, n[18] = c, n[19] = l;
	} else l = n[19];
	let u;
	return n[39] === l ? u = n[40] : (u = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`div`, {
		className: `react-flow__nodes`,
		style: Pn,
		children: l
	}), n[39] = l, n[40] = u), u;
}
function Vr(e) {
	return e.onError;
}
function Hr(e) {
	return e.elementsSelectable;
}
function Ur(e) {
	return e.nodesFocusable;
}
function Wr(e) {
	return e.nodesConnectable;
}
Br.displayName = `NodeRenderer`;
var Gr = (0, import_react.memo)(Br);
function Kr(t) {
	let n = (0, import_dist.c)(8), r;
	n[0] === t ? r = n[1] : (r = (e) => t ? e : void 0, n[0] = t, n[1] = r);
	let i = wt(r), a;
	n[2] === t ? a = n[3] : (a = (e) => t ? e : void 0, n[2] = t, n[3] = a);
	let o = Et(a), s;
	return n[4] !== o || n[5] !== t || n[6] !== i ? (s = (e) => {
		if (!t) return e.edges.map(qr);
		let n = [];
		if (i.width && i.height) for (let t of e.edges) {
			let e = o.nodeLookup.get(t.source), r = o.nodeLookup.get(t.target);
			e && r && isEdgeVisible({
				sourceNode: e,
				targetNode: r,
				width: i.width,
				height: i.height,
				transform: i.transform
			}) && n.push(t.id);
		}
		return n;
	}, n[4] = o, n[5] = t, n[6] = i, n[7] = s) : s = n[7], Dt(xt(s));
}
function qr(e) {
	return e.id;
}
var Jr = (t) => {
	let n = (0, import_dist.c)(5), { color: r, strokeWidth: i } = t, a = r === void 0 ? `none` : r, o = i === void 0 ? 1 : i, s;
	n[0] === a ? s = n[1] : (s = a && { stroke: a }, n[0] = a, n[1] = s);
	let c;
	if (n[2] !== o || n[3] !== s) {
		let e = {
			strokeWidth: o,
			...s
		};
		c = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`polyline`, {
			className: `arrow`,
			style: e,
			strokeLinecap: `round`,
			fill: `none`,
			strokeLinejoin: `round`,
			points: `-5,-4 0,0 -5,4`
		}), n[2] = o, n[3] = s, n[4] = c;
	} else c = n[4];
	return c;
};
var Yr = (t) => {
	let n = (0, import_dist.c)(5), { color: r, strokeWidth: i } = t, a = r === void 0 ? `none` : r, o = i === void 0 ? 1 : i, s;
	n[0] === a ? s = n[1] : (s = a && {
		stroke: a,
		fill: a
	}, n[0] = a, n[1] = s);
	let c;
	if (n[2] !== o || n[3] !== s) {
		let e = {
			strokeWidth: o,
			...s
		};
		c = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`polyline`, {
			className: `arrowclosed`,
			style: e,
			strokeLinecap: `round`,
			strokeLinejoin: `round`,
			points: `-5,-4 0,0 -5,4 -5,-4`
		}), n[2] = o, n[3] = s, n[4] = c;
	} else c = n[4];
	return c;
};
var Xr = {
	[MarkerType.Arrow]: Jr,
	[MarkerType.ArrowClosed]: Yr
};
var Zr = (t) => {
	let n = (0, import_dist.c)(11), { id: r, type: i, color: a, width: o, height: s, markerUnits: c, strokeWidth: l, orient: u, onError: d } = t, f = o === void 0 ? 12.5 : o, p = s === void 0 ? 12.5 : s, m = c === void 0 ? `strokeWidth` : c, h = u === void 0 ? `auto-start-reverse` : u;
	if (!Object.hasOwn(Xr, i)) return d?.(`009`, errorMessages.error009(i)), null;
	let g = Xr[i], _ = `${f}`, v = `${p}`, y;
	n[0] !== g || n[1] !== a || n[2] !== l ? (y = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(g, {
		color: a,
		strokeWidth: l
	}), n[0] = g, n[1] = a, n[2] = l, n[3] = y) : y = n[3];
	let b;
	return n[4] !== r || n[5] !== m || n[6] !== h || n[7] !== _ || n[8] !== v || n[9] !== y ? (b = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`marker`, {
		className: `react-flow__arrowhead`,
		id: r,
		markerWidth: _,
		markerHeight: v,
		viewBox: `-10 -10 20 20`,
		markerUnits: m,
		orient: h,
		refX: `0`,
		refY: `0`,
		children: y
	}), n[4] = r, n[5] = m, n[6] = h, n[7] = _, n[8] = v, n[9] = y, n[10] = b) : b = n[10], b;
};
var Qr = (t) => {
	let n = (0, import_dist.c)(18), { defaultColor: r, rfId: i, onError: a } = t, o = Q(ei), { edges: s } = Dt(), c, l, u, d;
	if (n[0] !== r || n[1] !== o?.markerEnd || n[2] !== o?.markerStart || n[3] !== s || n[4] !== a || n[5] !== i) {
		d = Symbol.for(`react.early_return_sentinel`);
		bb0: {
			let e = createMarkerIds(s, {
				id: i,
				defaultColor: r,
				defaultMarkerStart: o?.markerStart,
				defaultMarkerEnd: o?.markerEnd
			});
			if (!e.length) {
				d = null;
				break bb0;
			}
			l = `react-flow__marker`, u = `true`;
			let t;
			n[10] === a ? t = n[11] : (t = (e) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zr, {
				id: e.id,
				type: e.type,
				color: e.color,
				width: e.width,
				height: e.height,
				markerUnits: e.markerUnits,
				strokeWidth: e.strokeWidth,
				orient: e.orient,
				onError: a
			}, e.id), n[10] = a, n[11] = t), c = e.map(t);
		}
		n[0] = r, n[1] = o?.markerEnd, n[2] = o?.markerStart, n[3] = s, n[4] = a, n[5] = i, n[6] = c, n[7] = l, n[8] = u, n[9] = d;
	} else c = n[6], l = n[7], u = n[8], d = n[9];
	if (d !== Symbol.for(`react.early_return_sentinel`)) return d;
	let f;
	n[12] === c ? f = n[13] : (f = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`defs`, { children: c }), n[12] = c, n[13] = f);
	let p;
	return n[14] !== l || n[15] !== u || n[16] !== f ? (p = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`svg`, {
		className: l,
		"aria-hidden": u,
		children: f
	}), n[14] = l, n[15] = u, n[16] = f, n[17] = p) : p = n[17], p;
};
Qr.displayName = `MarkerDefinitions`;
var $r = (0, import_react.memo)(Qr);
function ei(e) {
	return e.defaultEdgeOptions;
}
function ni(t) {
	let n = (0, import_dist.c)(6), { optionsStore: r, edgesStore: i } = $(), a;
	n[0] !== t || n[1] !== r ? (a = (e) => r.getState().pubSub.subscribeToEdge(t, e), n[0] = t, n[1] = r, n[2] = a) : a = n[2];
	let o = a, s;
	n[3] !== i || n[4] !== t ? (s = () => i.getState().edgeLookup.get(t), n[3] = i, n[4] = t, n[5] = s) : s = n[5];
	let c = s;
	return (0, import_react.useSyncExternalStore)(o, c, c);
}
var ri = [2, 4];
function ii(n) {
	let r = (0, import_dist.c)(37), i, a, o, s, c, l, u, d, f, p, m;
	r[0] === n ? (i = r[1], a = r[2], o = r[3], s = r[4], c = r[5], l = r[6], u = r[7], d = r[8], f = r[9], p = r[10], m = r[11]) : ({x: p, y: m, label: o, labelStyle: c, labelShowBg: u, labelBgStyle: s, labelBgPadding: d, labelBgBorderRadius: f, children: i, className: a, ...l} = n, r[0] = n, r[1] = i, r[2] = a, r[3] = o, r[4] = s, r[5] = c, r[6] = l, r[7] = u, r[8] = d, r[9] = f, r[10] = p, r[11] = m);
	let h = u === void 0 || u, g = d === void 0 ? ri : d, _ = f === void 0 ? 2 : f, v;
	r[12] === Symbol.for(`react.memo_cache_sentinel`) ? (v = {
		x: 1,
		y: 0,
		width: 0,
		height: 0
	}, r[12] = v) : v = r[12];
	let [y, b] = (0, import_react.useState)(v), x;
	r[13] === a ? x = r[14] : (x = cc([`react-flow__edge-textwrapper`, a]), r[13] = a, r[14] = x);
	let S = x, C = (0, import_react.useRef)(null), w;
	r[15] === Symbol.for(`react.memo_cache_sentinel`) ? (w = () => {
		if (C.current) {
			let e = C.current.getBBox();
			b({
				x: e.x,
				y: e.y,
				width: e.width,
				height: e.height
			});
		}
	}, r[15] = w) : w = r[15];
	let T;
	if (r[16] === o ? T = r[17] : (T = [o], r[16] = o, r[17] = T), (0, import_react.useEffect)(w, T), !o) return null;
	let E = `translate(${p - y.width / 2} ${m - y.height / 2})`, D = y.width ? `visible` : `hidden`, O;
	r[18] !== y.height || r[19] !== y.width || r[20] !== _ || r[21] !== g || r[22] !== s || r[23] !== h ? (O = h && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`rect`, {
		width: y.width + 2 * g[0],
		x: -g[0],
		y: -g[1],
		height: y.height + 2 * g[1],
		className: `react-flow__edge-textbg`,
		style: s,
		rx: _,
		ry: _
	}), r[18] = y.height, r[19] = y.width, r[20] = _, r[21] = g, r[22] = s, r[23] = h, r[24] = O) : O = r[24];
	let k = y.height / 2, A;
	r[25] !== o || r[26] !== c || r[27] !== k ? (A = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`text`, {
		className: `react-flow__edge-text`,
		y: k,
		dy: `0.3em`,
		ref: C,
		style: c,
		children: o
	}), r[25] = o, r[26] = c, r[27] = k, r[28] = A) : A = r[28];
	let j;
	return r[29] !== i || r[30] !== S || r[31] !== l || r[32] !== O || r[33] !== A || r[34] !== E || r[35] !== D ? (j = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(`g`, {
		transform: E,
		className: S,
		visibility: D,
		...l,
		children: [
			O,
			A,
			i
		]
	}), r[29] = i, r[30] = S, r[31] = l, r[32] = O, r[33] = A, r[34] = E, r[35] = D, r[36] = j) : j = r[36], j;
}
ii.displayName = `EdgeText`;
var ai = (0, import_react.memo)(ii);
function oi(n) {
	let r = (0, import_dist.c)(36), i, a, o, s, c, l, u, d, f, p, m, h, g, _;
	if (r[0] !== n) {
		let { path: e, labelX: v, labelY: y, label: b, labelStyle: x, labelShowBg: S, labelBgStyle: C, labelBgPadding: w, labelBgBorderRadius: T, interactionWidth: E, ...D } = n;
		p = e, d = v, f = y, a = b, u = x, l = S, c = C, s = w, o = T, i = E === void 0 ? 20 : E, m = D, h = p, g = `none`, _ = cc([`react-flow__edge-path`, D.className]), r[0] = n, r[1] = i, r[2] = a, r[3] = o, r[4] = s, r[5] = c, r[6] = l, r[7] = u, r[8] = d, r[9] = f, r[10] = p, r[11] = m, r[12] = h, r[13] = g, r[14] = _;
	} else i = r[1], a = r[2], o = r[3], s = r[4], c = r[5], l = r[6], u = r[7], d = r[8], f = r[9], p = r[10], m = r[11], h = r[12], g = r[13], _ = r[14];
	let v;
	r[15] !== m || r[16] !== h || r[17] !== g || r[18] !== _ ? (v = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`path`, {
		...m,
		d: h,
		fill: g,
		className: _
	}), r[15] = m, r[16] = h, r[17] = g, r[18] = _, r[19] = v) : v = r[19];
	let y;
	r[20] !== i || r[21] !== p ? (y = i ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`path`, {
		d: p,
		fill: `none`,
		strokeOpacity: 0,
		strokeWidth: i,
		className: `react-flow__edge-interaction`
	}) : null, r[20] = i, r[21] = p, r[22] = y) : y = r[22];
	let b;
	r[23] !== a || r[24] !== o || r[25] !== s || r[26] !== c || r[27] !== l || r[28] !== u || r[29] !== d || r[30] !== f ? (b = a && isNumeric(d) && isNumeric(f) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ai, {
		x: d,
		y: f,
		label: a,
		labelStyle: u,
		labelShowBg: l,
		labelBgStyle: c,
		labelBgPadding: s,
		labelBgBorderRadius: o
	}) : null, r[23] = a, r[24] = o, r[25] = s, r[26] = c, r[27] = l, r[28] = u, r[29] = d, r[30] = f, r[31] = b) : b = r[31];
	let x;
	return r[32] !== v || r[33] !== y || r[34] !== b ? (x = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		v,
		y,
		b
	] }), r[32] = v, r[33] = y, r[34] = b, r[35] = x) : x = r[35], x;
}
function si({ pos: e, x1: t, y1: n, x2: r, y2: i }) {
	return e === Position.Left || e === Position.Right ? [.5 * (t + r), n] : [t, .5 * (n + i)];
}
function ci({ sourceX: e, sourceY: t, sourcePosition: n = Position.Bottom, targetX: r, targetY: i, targetPosition: a = Position.Top }) {
	let [o, s] = si({
		pos: n,
		x1: e,
		y1: t,
		x2: r,
		y2: i
	}), [c, l] = si({
		pos: a,
		x1: r,
		y1: i,
		x2: e,
		y2: t
	}), [u, d, f, p] = getBezierEdgeCenter({
		sourceX: e,
		sourceY: t,
		targetX: r,
		targetY: i,
		sourceControlX: o,
		sourceControlY: s,
		targetControlX: c,
		targetControlY: l
	});
	return [
		`M${e},${t} C${o},${s} ${c},${l} ${r},${i}`,
		u,
		d,
		f,
		p
	];
}
function li(t) {
	function n(n) {
		let r = (0, import_dist.c)(22), { id: i, sourceX: a, sourceY: o, targetX: s, targetY: c, sourcePosition: l, targetPosition: u, label: d, labelStyle: f, labelShowBg: p, labelBgStyle: m, labelBgPadding: h, labelBgBorderRadius: g, style: _, markerEnd: v, markerStart: y, interactionWidth: b } = n, x;
		r[0] !== l || r[1] !== a || r[2] !== o || r[3] !== u || r[4] !== s || r[5] !== c ? (x = ci({
			sourceX: a,
			sourceY: o,
			sourcePosition: l,
			targetX: s,
			targetY: c,
			targetPosition: u
		}), r[0] = l, r[1] = a, r[2] = o, r[3] = u, r[4] = s, r[5] = c, r[6] = x) : x = r[6];
		let [S, C, w] = x, T = t.isInternal ? void 0 : i, E;
		return r[7] !== T || r[8] !== b || r[9] !== d || r[10] !== g || r[11] !== h || r[12] !== m || r[13] !== p || r[14] !== f || r[15] !== C || r[16] !== w || r[17] !== v || r[18] !== y || r[19] !== S || r[20] !== _ ? (E = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(oi, {
			id: T,
			path: S,
			labelX: C,
			labelY: w,
			label: d,
			labelStyle: f,
			labelShowBg: p,
			labelBgStyle: m,
			labelBgPadding: h,
			labelBgBorderRadius: g,
			style: _,
			markerEnd: v,
			markerStart: y,
			interactionWidth: b
		}), r[7] = T, r[8] = b, r[9] = d, r[10] = g, r[11] = h, r[12] = m, r[13] = p, r[14] = f, r[15] = C, r[16] = w, r[17] = v, r[18] = y, r[19] = S, r[20] = _, r[21] = E) : E = r[21], E;
	}
	return n.displayName = t.isInternal ? `SimpleBezierEdgeInternal` : `SimpleBezierEdge`, (0, import_react.memo)(n);
}
li({ isInternal: !1 });
var di = li({ isInternal: !0 });
function fi(t) {
	function n(n) {
		let r = (0, import_dist.c)(25), { id: i, sourceX: a, sourceY: o, targetX: s, targetY: c, label: l, labelStyle: u, labelShowBg: d, labelBgStyle: f, labelBgPadding: p, labelBgBorderRadius: m, style: g, sourcePosition: _, targetPosition: v, markerEnd: y, markerStart: b, pathOptions: x, interactionWidth: S } = n, C = _ === void 0 ? Position.Bottom : _, w = v === void 0 ? Position.Top : v, T = x?.borderRadius, E = x?.offset, D = x?.stepPosition, O;
		r[0] !== C || r[1] !== a || r[2] !== o || r[3] !== T || r[4] !== E || r[5] !== D || r[6] !== w || r[7] !== s || r[8] !== c ? (O = getSmoothStepPath({
			sourceX: a,
			sourceY: o,
			sourcePosition: C,
			targetX: s,
			targetY: c,
			targetPosition: w,
			borderRadius: T,
			offset: E,
			stepPosition: D
		}), r[0] = C, r[1] = a, r[2] = o, r[3] = T, r[4] = E, r[5] = D, r[6] = w, r[7] = s, r[8] = c, r[9] = O) : O = r[9];
		let [k, A, j] = O, M = t.isInternal ? void 0 : i, N;
		return r[10] !== M || r[11] !== S || r[12] !== l || r[13] !== m || r[14] !== p || r[15] !== f || r[16] !== d || r[17] !== u || r[18] !== A || r[19] !== j || r[20] !== y || r[21] !== b || r[22] !== k || r[23] !== g ? (N = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(oi, {
			id: M,
			path: k,
			labelX: A,
			labelY: j,
			label: l,
			labelStyle: u,
			labelShowBg: d,
			labelBgStyle: f,
			labelBgPadding: p,
			labelBgBorderRadius: m,
			style: g,
			markerEnd: y,
			markerStart: b,
			interactionWidth: S
		}), r[10] = M, r[11] = S, r[12] = l, r[13] = m, r[14] = p, r[15] = f, r[16] = d, r[17] = u, r[18] = A, r[19] = j, r[20] = y, r[21] = b, r[22] = k, r[23] = g, r[24] = N) : N = r[24], N;
	}
	return n.displayName = t.isInternal ? `SmoothStepEdgeInternal` : `SmoothStepEdge`, (0, import_react.memo)(n);
}
var pi = fi({ isInternal: !1 });
var mi = fi({ isInternal: !0 });
function hi(t) {
	function n(n) {
		let r = (0, import_dist.c)(9), i, a;
		r[0] === n ? (i = r[1], a = r[2]) : ({id: i, ...a} = n, r[0] = n, r[1] = i, r[2] = a);
		let o = t.isInternal ? void 0 : i, s = a.pathOptions?.offset, c;
		r[3] === s ? c = r[4] : (c = {
			borderRadius: 0,
			offset: s
		}, r[3] = s, r[4] = c);
		let l;
		return r[5] !== o || r[6] !== a || r[7] !== c ? (l = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(pi, {
			...a,
			id: o,
			pathOptions: c
		}), r[5] = o, r[6] = a, r[7] = c, r[8] = l) : l = r[8], l;
	}
	return n.displayName = t.isInternal ? `StepEdgeInternal` : `StepEdge`, (0, import_react.memo)(n);
}
hi({ isInternal: !1 });
var _i = hi({ isInternal: !0 });
function vi(t) {
	function n(n) {
		let r = (0, import_dist.c)(20), { id: i, sourceX: a, sourceY: o, targetX: s, targetY: c, label: l, labelStyle: u, labelShowBg: d, labelBgStyle: f, labelBgPadding: p, labelBgBorderRadius: m, style: h, markerEnd: g, markerStart: _, interactionWidth: v } = n, y;
		r[0] !== a || r[1] !== o || r[2] !== s || r[3] !== c ? (y = getStraightPath({
			sourceX: a,
			sourceY: o,
			targetX: s,
			targetY: c
		}), r[0] = a, r[1] = o, r[2] = s, r[3] = c, r[4] = y) : y = r[4];
		let [b, x, S] = y, C = t.isInternal ? void 0 : i, w;
		return r[5] !== C || r[6] !== v || r[7] !== l || r[8] !== m || r[9] !== p || r[10] !== f || r[11] !== d || r[12] !== u || r[13] !== x || r[14] !== S || r[15] !== g || r[16] !== _ || r[17] !== b || r[18] !== h ? (w = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(oi, {
			id: C,
			path: b,
			labelX: x,
			labelY: S,
			label: l,
			labelStyle: u,
			labelShowBg: d,
			labelBgStyle: f,
			labelBgPadding: p,
			labelBgBorderRadius: m,
			style: h,
			markerEnd: g,
			markerStart: _,
			interactionWidth: v
		}), r[5] = C, r[6] = v, r[7] = l, r[8] = m, r[9] = p, r[10] = f, r[11] = d, r[12] = u, r[13] = x, r[14] = S, r[15] = g, r[16] = _, r[17] = b, r[18] = h, r[19] = w) : w = r[19], w;
	}
	return n.displayName = t.isInternal ? `StraightEdgeInternal` : `StraightEdge`, (0, import_react.memo)(n);
}
vi({ isInternal: !1 });
var bi = vi({ isInternal: !0 });
function xi(t) {
	function n(n) {
		let r = (0, import_dist.c)(23), { id: i, sourceX: a, sourceY: o, targetX: s, targetY: c, sourcePosition: l, targetPosition: u, label: d, labelStyle: f, labelShowBg: p, labelBgStyle: m, labelBgPadding: g, labelBgBorderRadius: _, style: v, markerEnd: y, markerStart: b, pathOptions: x, interactionWidth: S } = n, C = l === void 0 ? Position.Bottom : l, w = u === void 0 ? Position.Top : u, T = x?.curvature, E;
		r[0] !== C || r[1] !== a || r[2] !== o || r[3] !== T || r[4] !== w || r[5] !== s || r[6] !== c ? (E = getBezierPath({
			sourceX: a,
			sourceY: o,
			sourcePosition: C,
			targetX: s,
			targetY: c,
			targetPosition: w,
			curvature: T
		}), r[0] = C, r[1] = a, r[2] = o, r[3] = T, r[4] = w, r[5] = s, r[6] = c, r[7] = E) : E = r[7];
		let [D, O, k] = E, A = t.isInternal ? void 0 : i, j;
		return r[8] !== A || r[9] !== S || r[10] !== d || r[11] !== _ || r[12] !== g || r[13] !== m || r[14] !== p || r[15] !== f || r[16] !== O || r[17] !== k || r[18] !== y || r[19] !== b || r[20] !== D || r[21] !== v ? (j = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(oi, {
			id: A,
			path: D,
			labelX: O,
			labelY: k,
			label: d,
			labelStyle: f,
			labelShowBg: p,
			labelBgStyle: m,
			labelBgPadding: g,
			labelBgBorderRadius: _,
			style: v,
			markerEnd: y,
			markerStart: b,
			interactionWidth: S
		}), r[8] = A, r[9] = S, r[10] = d, r[11] = _, r[12] = g, r[13] = m, r[14] = p, r[15] = f, r[16] = O, r[17] = k, r[18] = y, r[19] = b, r[20] = D, r[21] = v, r[22] = j) : j = r[22], j;
	}
	return n.displayName = t.isInternal ? `BezierEdgeInternal` : `BezierEdge`, (0, import_react.memo)(n);
}
xi({ isInternal: !1 });
var Ci = {
	default: xi({ isInternal: !0 }),
	straight: bi,
	step: _i,
	smoothstep: mi,
	simplebezier: di
};
var wi = {
	sourceX: null,
	sourceY: null,
	targetX: null,
	targetY: null,
	sourcePosition: null,
	targetPosition: null,
	zIndex: void 0
};
var Ti = (e, t, n) => n === Position.Left ? e - t : n === Position.Right ? e + t : e;
var Ei = (e, t, n) => n === Position.Top ? e - t : n === Position.Bottom ? e + t : e;
var Di = `react-flow__edgeupdater`;
function Oi(n) {
	let r = (0, import_dist.c)(18), { position: i, centerX: a, centerY: o, radius: s, onMouseDown: c, onMouseEnter: l, onMouseOut: u, type: d } = n, f = s === void 0 ? 10 : s, p = `${Di}-${d}`, m;
	r[0] === p ? m = r[1] : (m = cc([Di, p]), r[0] = p, r[1] = m);
	let h;
	r[2] !== a || r[3] !== i || r[4] !== f ? (h = Ti(a, f, i), r[2] = a, r[3] = i, r[4] = f, r[5] = h) : h = r[5];
	let g;
	r[6] !== o || r[7] !== i || r[8] !== f ? (g = Ei(o, f, i), r[6] = o, r[7] = i, r[8] = f, r[9] = g) : g = r[9];
	let _;
	return r[10] !== c || r[11] !== l || r[12] !== u || r[13] !== f || r[14] !== m || r[15] !== h || r[16] !== g ? (_ = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`circle`, {
		onMouseDown: c,
		onMouseEnter: l,
		onMouseOut: u,
		className: m,
		cx: h,
		cy: g,
		r: f,
		stroke: `transparent`,
		fill: `transparent`
	}), r[10] = c, r[11] = l, r[12] = u, r[13] = f, r[14] = m, r[15] = h, r[16] = g, r[17] = _) : _ = r[17], _;
}
function ki(t) {
	let n = (0, import_dist.c)(43), { isReconnectable: r, reconnectRadius: i, edge: a, sourceX: o, sourceY: s, targetX: c, targetY: l, sourcePosition: u, targetPosition: d, onReconnect: f, onReconnectStart: p, onReconnectEnd: m, setReconnecting: h, setUpdateHover: g } = t, { optionsStore: _, viewportStore: v, connectionStore: y, nodesStore: b } = $(), S;
	n[0] !== y || n[1] !== a || n[2] !== b || n[3] !== f || n[4] !== m || n[5] !== p || n[6] !== _ || n[7] !== h || n[8] !== v ? (S = (e, t) => {
		if (e.button !== 0) return;
		let { autoPanOnConnect: n, domNode: r, connectionMode: i, connectionRadius: o, onConnectStart: s, cancelConnection: c, rfId: l, panBy: u, updateConnection: d } = _.getState(), { nodeLookup: g } = b.getState(), S = t.type === `target`;
		XYHandle.onPointerDown(e.nativeEvent, {
			autoPanOnConnect: n,
			connectionMode: i,
			connectionRadius: o,
			domNode: r,
			handleId: t.id,
			nodeId: t.nodeId,
			nodeLookup: g,
			isTarget: S,
			edgeUpdaterType: t.type,
			lib: `react`,
			flowId: l,
			cancelConnection: c,
			panBy: u,
			isValidConnection: (...e) => {
				let t = e;
				return _.getState().isValidConnection?.(...t) ?? !0;
			},
			onConnect: (e) => f?.(a, e),
			onConnectStart: (n, r) => {
				h(!0), p?.(e, a, t.type), s?.(n, r);
			},
			onConnectEnd: (...e) => {
				let t = e;
				return _.getState().onConnectEnd?.(...t);
			},
			onReconnectEnd: (e, n) => {
				h(!1), m?.(e, a, t.type, n);
			},
			updateConnection: d,
			getTransform: () => v.getState().transform,
			getFromHandle: () => y.getState().connection.fromHandle,
			dragThreshold: _.getState().connectionDragThreshold,
			handleDomNode: e.currentTarget
		});
	}, n[0] = y, n[1] = a, n[2] = b, n[3] = f, n[4] = m, n[5] = p, n[6] = _, n[7] = h, n[8] = v, n[9] = S) : S = n[9];
	let C = S, w;
	n[10] !== a.target || n[11] !== a.targetHandle || n[12] !== C ? (w = (e) => C(e, {
		nodeId: a.target,
		id: a.targetHandle ?? null,
		type: `target`
	}), n[10] = a.target, n[11] = a.targetHandle, n[12] = C, n[13] = w) : w = n[13];
	let T = w, E;
	n[14] !== a.source || n[15] !== a.sourceHandle || n[16] !== C ? (E = (e) => C(e, {
		nodeId: a.source,
		id: a.sourceHandle ?? null,
		type: `source`
	}), n[14] = a.source, n[15] = a.sourceHandle, n[16] = C, n[17] = E) : E = n[17];
	let D = E, O;
	n[18] === g ? O = n[19] : (O = () => g(!0), n[18] = g, n[19] = O);
	let k = O, A;
	n[20] === g ? A = n[21] : (A = () => g(!1), n[20] = g, n[21] = A);
	let j = A, M;
	n[22] !== r || n[23] !== k || n[24] !== j || n[25] !== T || n[26] !== i || n[27] !== u || n[28] !== o || n[29] !== s ? (M = (r === !0 || r === `source`) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Oi, {
		position: u,
		centerX: o,
		centerY: s,
		radius: i,
		onMouseDown: T,
		onMouseEnter: k,
		onMouseOut: j,
		type: `source`
	}), n[22] = r, n[23] = k, n[24] = j, n[25] = T, n[26] = i, n[27] = u, n[28] = o, n[29] = s, n[30] = M) : M = n[30];
	let N;
	n[31] !== r || n[32] !== k || n[33] !== j || n[34] !== D || n[35] !== i || n[36] !== d || n[37] !== c || n[38] !== l ? (N = (r === !0 || r === `target`) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Oi, {
		position: d,
		centerX: c,
		centerY: l,
		radius: i,
		onMouseDown: D,
		onMouseEnter: k,
		onMouseOut: j,
		type: `target`
	}), n[31] = r, n[32] = k, n[33] = j, n[34] = D, n[35] = i, n[36] = d, n[37] = c, n[38] = l, n[39] = N) : N = n[39];
	let P;
	return n[40] !== M || n[41] !== N ? (P = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [M, N] }), n[40] = M, n[41] = N, n[42] = P) : P = n[42], P;
}
function Ai(n) {
	let r = (0, import_dist.c)(110), { id: i, edgesFocusable: a, edgesReconnectable: o, elementsSelectable: s, onClick: c, onDoubleClick: l, onContextMenu: u, onMouseEnter: d, onMouseMove: f, onMouseLeave: p, reconnectRadius: m, onReconnect: h, onReconnectStart: g, onReconnectEnd: _, rfId: v, edgeTypes: y, noPanClassName: b, onError: x, disableKeyboardA11y: S, connectionMode: C, elevateEdgesOnSelect: w, zIndexMode: T, defaultEdgeOptions: E } = n, D = ni(i);
	D = E ? {
		...E,
		...D
	} : D;
	let O = D.type || `default`, k = y?.[O] || Ci[O];
	k === void 0 && (x?.(`011`, errorMessages.error011(O)), O = `default`, k = y?.default || Ci.default);
	let A = !!(D.focusable || a && D.focusable === void 0), j = h !== void 0 && (D.reconnectable || o && D.reconnectable === void 0), M = !!(D.selectable || s && D.selectable === void 0), N = (0, import_react.useRef)(null), [P, F] = (0, import_react.useState)(!1), [I, L] = (0, import_react.useState)(!1), { optionsStore: R } = $(), B = Pr(D.source), V = Pr(D.target), H = D.zIndex, U;
	bb0: {
		if (!B || !V) {
			U = wi;
			break bb0;
		}
		let e = D.sourceHandle || null, t = D.targetHandle || null, n;
		r[0] !== C || r[1] !== i || r[2] !== x || r[3] !== B || r[4] !== e || r[5] !== t || r[6] !== V ? (n = getEdgePosition({
			id: i,
			sourceNode: B,
			targetNode: V,
			sourceHandle: e,
			targetHandle: t,
			connectionMode: C,
			onError: x
		}), r[0] = C, r[1] = i, r[2] = x, r[3] = B, r[4] = e, r[5] = t, r[6] = V, r[7] = n) : n = r[7];
		let a = n, o;
		r[8] !== D.selected || r[9] !== D.zIndex || r[10] !== w || r[11] !== B || r[12] !== V || r[13] !== T ? (o = getElevatedEdgeZIndex({
			selected: D.selected,
			zIndex: D.zIndex,
			sourceNode: B,
			targetNode: V,
			elevateOnSelect: w,
			zIndexMode: T
		}), r[8] = D.selected, r[9] = D.zIndex, r[10] = w, r[11] = B, r[12] = V, r[13] = T, r[14] = o) : o = r[14];
		let s = o, c = a || wi, l;
		r[15] !== c || r[16] !== s ? (l = {
			...c,
			zIndex: s
		}, r[15] = c, r[16] = s, r[17] = l) : l = r[17], U = l;
	}
	let { zIndex: W, sourceX: G, sourceY: K, targetX: q, targetY: J, sourcePosition: Y, targetPosition: X } = U, te = W === void 0 ? H : W, ne;
	r[18] !== D.markerStart || r[19] !== v ? (ne = D.markerStart ? `url('#${getMarkerId(D.markerStart, v)}')` : void 0, r[18] = D.markerStart, r[19] = v, r[20] = ne) : ne = r[20];
	let ie = ne, ae;
	r[21] !== D.markerEnd || r[22] !== v ? (ae = D.markerEnd ? `url('#${getMarkerId(D.markerEnd, v)}')` : void 0, r[21] = D.markerEnd, r[22] = v, r[23] = ae) : ae = r[23];
	let se = ae;
	if (D.hidden || G === null || K === null || q === null || J === null) return null;
	let ce;
	r[24] !== D || r[25] !== i || r[26] !== M || r[27] !== c || r[28] !== R ? (ce = (e) => {
		let { addSelectedEdges: t, unselectNodesAndEdges: n, multiSelectionActive: r, nodesSelectionActive: a } = R.getState();
		M && (a && R.setState({ nodesSelectionActive: !1 }), D.selected && r ? (n({
			nodes: [],
			edges: [D]
		}), N.current?.blur()) : t([i])), c && c(e, D);
	}, r[24] = D, r[25] = i, r[26] = M, r[27] = c, r[28] = R, r[29] = ce) : ce = r[29];
	let le = ce, ue;
	r[30] !== D || r[31] !== l ? (ue = l ? (e) => {
		l(e, { ...D });
	} : void 0, r[30] = D, r[31] = l, r[32] = ue) : ue = r[32];
	let de = ue, pe;
	r[33] !== D || r[34] !== u ? (pe = u ? (e) => {
		u(e, { ...D });
	} : void 0, r[33] = D, r[34] = u, r[35] = pe) : pe = r[35];
	let me = pe, he;
	r[36] !== D || r[37] !== d ? (he = d ? (e) => {
		d(e, { ...D });
	} : void 0, r[36] = D, r[37] = d, r[38] = he) : he = r[38];
	let ge = he, _e;
	r[39] !== D || r[40] !== f ? (_e = f ? (e) => {
		f(e, { ...D });
	} : void 0, r[39] = D, r[40] = f, r[41] = _e) : _e = r[41];
	let ve = _e, ye;
	r[42] !== D || r[43] !== p ? (ye = p ? (e) => {
		p(e, { ...D });
	} : void 0, r[42] = D, r[43] = p, r[44] = ye) : ye = r[44];
	let be = ye, xe;
	r[45] !== S || r[46] !== D || r[47] !== i || r[48] !== M || r[49] !== R ? (xe = (e) => {
		if (!S && elementSelectionKeys.includes(e.key) && M) {
			let { unselectNodesAndEdges: t, addSelectedEdges: n } = R.getState();
			e.key === `Escape` ? (N.current?.blur(), t({ edges: [D] })) : n([i]);
		}
	}, r[45] = S, r[46] = D, r[47] = i, r[48] = M, r[49] = R, r[50] = xe) : xe = r[50];
	let Se = xe, Ce;
	r[51] === te ? Ce = r[52] : (Ce = { zIndex: te }, r[51] = te, r[52] = Ce);
	let we = `react-flow__edge-${O}`, Te = !M && !c, Ee;
	r[53] !== D.animated || r[54] !== D.className || r[55] !== D.selected || r[56] !== M || r[57] !== b || r[58] !== we || r[59] !== Te || r[60] !== P ? (Ee = cc([
		`react-flow__edge`,
		we,
		D.className,
		b,
		{
			selected: D.selected,
			animated: D.animated,
			inactive: Te,
			updating: P,
			selectable: M
		}
	]), r[53] = D.animated, r[54] = D.className, r[55] = D.selected, r[56] = M, r[57] = b, r[58] = we, r[59] = Te, r[60] = P, r[61] = Ee) : Ee = r[61];
	let De = A ? Se : void 0, Oe = A ? 0 : void 0, ke = D.ariaRole ?? (A ? `group` : `img`), Ae = `rf__edge-${i}`, je = D.ariaLabel === null ? void 0 : D.ariaLabel || `Edge from ${D.source} to ${D.target}`, Me = A ? `${Nt}-${v}` : void 0, Ne;
	r[62] !== k || r[63] !== D || r[64] !== i || r[65] !== M || r[66] !== se || r[67] !== ie || r[68] !== I || r[69] !== Y || r[70] !== G || r[71] !== K || r[72] !== X || r[73] !== q || r[74] !== J ? (Ne = !I && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(k, {
		id: i,
		source: D.source,
		target: D.target,
		type: D.type,
		selected: D.selected,
		animated: D.animated,
		selectable: M,
		deletable: D.deletable ?? !0,
		label: D.label,
		labelStyle: D.labelStyle,
		labelShowBg: D.labelShowBg,
		labelBgStyle: D.labelBgStyle,
		labelBgPadding: D.labelBgPadding,
		labelBgBorderRadius: D.labelBgBorderRadius,
		sourceX: G,
		sourceY: K,
		targetX: q,
		targetY: J,
		sourcePosition: Y,
		targetPosition: X,
		data: D.data,
		style: D.style,
		sourceHandleId: D.sourceHandle,
		targetHandleId: D.targetHandle,
		markerStart: ie,
		markerEnd: se,
		pathOptions: `pathOptions` in D ? D.pathOptions : void 0,
		interactionWidth: D.interactionWidth
	}), r[62] = k, r[63] = D, r[64] = i, r[65] = M, r[66] = se, r[67] = ie, r[68] = I, r[69] = Y, r[70] = G, r[71] = K, r[72] = X, r[73] = q, r[74] = J, r[75] = Ne) : Ne = r[75];
	let Pe;
	r[76] !== D || r[77] !== j || r[78] !== h || r[79] !== _ || r[80] !== g || r[81] !== m || r[82] !== Y || r[83] !== G || r[84] !== K || r[85] !== X || r[86] !== q || r[87] !== J ? (Pe = j && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ki, {
		edge: D,
		isReconnectable: j,
		reconnectRadius: m,
		onReconnect: h,
		onReconnectStart: g,
		onReconnectEnd: _,
		sourceX: G,
		sourceY: K,
		targetX: q,
		targetY: J,
		sourcePosition: Y,
		targetPosition: X,
		setUpdateHover: F,
		setReconnecting: L
	}), r[76] = D, r[77] = j, r[78] = h, r[79] = _, r[80] = g, r[81] = m, r[82] = Y, r[83] = G, r[84] = K, r[85] = X, r[86] = q, r[87] = J, r[88] = Pe) : Pe = r[88];
	let Fe;
	r[89] !== D.domAttributes || r[90] !== i || r[91] !== le || r[92] !== me || r[93] !== de || r[94] !== ge || r[95] !== be || r[96] !== ve || r[97] !== Ee || r[98] !== De || r[99] !== Oe || r[100] !== ke || r[101] !== Ae || r[102] !== je || r[103] !== Me || r[104] !== Ne || r[105] !== Pe ? (Fe = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(`g`, {
		className: Ee,
		onClick: le,
		onDoubleClick: de,
		onContextMenu: me,
		onMouseEnter: ge,
		onMouseMove: ve,
		onMouseLeave: be,
		onKeyDown: De,
		tabIndex: Oe,
		role: ke,
		"aria-roledescription": `edge`,
		"data-id": i,
		"data-testid": Ae,
		"aria-label": je,
		"aria-describedby": Me,
		ref: N,
		...D.domAttributes,
		children: [Ne, Pe]
	}), r[89] = D.domAttributes, r[90] = i, r[91] = le, r[92] = me, r[93] = de, r[94] = ge, r[95] = be, r[96] = ve, r[97] = Ee, r[98] = De, r[99] = Oe, r[100] = ke, r[101] = Ae, r[102] = je, r[103] = Me, r[104] = Ne, r[105] = Pe, r[106] = Fe) : Fe = r[106];
	let Ie;
	return r[107] !== Ce || r[108] !== Fe ? (Ie = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`svg`, {
		style: Ce,
		children: Fe
	}), r[107] = Ce, r[108] = Fe, r[109] = Ie) : Ie = r[109], Ie;
}
var ji = (0, import_react.memo)(Ai);
function Mi(t) {
	let n = (0, import_dist.c)(54), { defaultMarkerColor: r, onlyRenderVisibleElements: i, rfId: a, edgeTypes: o, noPanClassName: s, onReconnect: c, onEdgeContextMenu: l, onEdgeMouseEnter: u, onEdgeMouseMove: d, onEdgeMouseLeave: f, onEdgeClick: p, reconnectRadius: m, onEdgeDoubleClick: h, onReconnectStart: g, onReconnectEnd: _, disableKeyboardA11y: v } = t, y = Q(Bi), b = Q(zi), x = Q(Ri), S = Q(Li), C = Q(Ii), w = Q(Fi), T = Q(Pi), E = Q(Ni), D = Kr(i), O;
	n[0] !== r || n[1] !== S || n[2] !== a ? (O = /* @__PURE__ */ (0, import_jsx_runtime.jsx)($r, {
		defaultColor: r,
		rfId: a,
		onError: S
	}), n[0] = r, n[1] = S, n[2] = a, n[3] = O) : O = n[3];
	let k;
	if (n[4] !== C || n[5] !== E || n[6] !== v || n[7] !== D || n[8] !== o || n[9] !== y || n[10] !== b || n[11] !== x || n[12] !== w || n[13] !== s || n[14] !== p || n[15] !== l || n[16] !== h || n[17] !== u || n[18] !== f || n[19] !== d || n[20] !== S || n[21] !== c || n[22] !== _ || n[23] !== g || n[24] !== m || n[25] !== a || n[26] !== T) {
		let e;
		n[28] !== C || n[29] !== E || n[30] !== v || n[31] !== o || n[32] !== y || n[33] !== b || n[34] !== x || n[35] !== w || n[36] !== s || n[37] !== p || n[38] !== l || n[39] !== h || n[40] !== u || n[41] !== f || n[42] !== d || n[43] !== S || n[44] !== c || n[45] !== _ || n[46] !== g || n[47] !== m || n[48] !== a || n[49] !== T ? (e = (e) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ji, {
			id: e,
			edgesFocusable: y,
			edgesReconnectable: b,
			elementsSelectable: x,
			noPanClassName: s,
			onReconnect: c,
			onContextMenu: l,
			onMouseEnter: u,
			onMouseMove: d,
			onMouseLeave: f,
			onClick: p,
			reconnectRadius: m,
			onDoubleClick: h,
			onReconnectStart: g,
			onReconnectEnd: _,
			rfId: a,
			onError: S,
			edgeTypes: o,
			disableKeyboardA11y: v,
			connectionMode: C,
			elevateEdgesOnSelect: w,
			zIndexMode: T,
			defaultEdgeOptions: E
		}, e), n[28] = C, n[29] = E, n[30] = v, n[31] = o, n[32] = y, n[33] = b, n[34] = x, n[35] = w, n[36] = s, n[37] = p, n[38] = l, n[39] = h, n[40] = u, n[41] = f, n[42] = d, n[43] = S, n[44] = c, n[45] = _, n[46] = g, n[47] = m, n[48] = a, n[49] = T, n[50] = e) : e = n[50], k = D.map(e), n[4] = C, n[5] = E, n[6] = v, n[7] = D, n[8] = o, n[9] = y, n[10] = b, n[11] = x, n[12] = w, n[13] = s, n[14] = p, n[15] = l, n[16] = h, n[17] = u, n[18] = f, n[19] = d, n[20] = S, n[21] = c, n[22] = _, n[23] = g, n[24] = m, n[25] = a, n[26] = T, n[27] = k;
	} else k = n[27];
	let A;
	return n[51] !== O || n[52] !== k ? (A = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(`div`, {
		className: `react-flow__edges`,
		children: [O, k]
	}), n[51] = O, n[52] = k, n[53] = A) : A = n[53], A;
}
function Ni(e) {
	return e.defaultEdgeOptions;
}
function Pi(e) {
	return e.zIndexMode;
}
function Fi(e) {
	return e.elevateEdgesOnSelect;
}
function Ii(e) {
	return e.connectionMode;
}
function Li(e) {
	return e.onError;
}
function Ri(e) {
	return e.elementsSelectable;
}
function zi(e) {
	return e.edgesReconnectable;
}
function Bi(e) {
	return e.edgesFocusable;
}
Mi.displayName = `EdgeRenderer`;
var Vi = (0, import_react.memo)(Mi);
var Hi = (e) => `translate(${e[0]}px,${e[1]}px) scale(${e[2]})`;
function Ui(t) {
	let n = (0, import_dist.c)(12), { children: r } = t, { viewportStore: i } = $(), a = (0, import_react.useRef)(null), o;
	n[0] === i ? o = n[1] : (o = () => i.getState().transform, n[0] = i, n[1] = o);
	let [s] = (0, import_react.useState)(o), c, l;
	n[2] === i ? (c = n[3], l = n[4]) : (c = () => {
		let e = null, t = () => {
			let t = i.getState().transform;
			e && t[0] === e[0] && t[1] === e[1] && t[2] === e[2] || (e = t, a.current && (a.current.style.transform = Hi(t)));
		};
		return t(), i.subscribe(t);
	}, l = [i], n[2] = i, n[3] = c, n[4] = l), mn(c, l);
	let u;
	n[5] === s ? u = n[6] : (u = Hi(s), n[5] = s, n[6] = u);
	let d;
	n[7] === u ? d = n[8] : (d = { transform: u }, n[7] = u, n[8] = d);
	let f;
	return n[9] !== r || n[10] !== d ? (f = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`div`, {
		ref: a,
		className: `react-flow__viewport xyflow__viewport react-flow__container`,
		style: d,
		children: r
	}), n[9] = r, n[10] = d, n[11] = f) : f = n[11], f;
}
function Wi(t) {
	let n = (0, import_dist.c)(6), r = Sn(), i = (0, import_react.useRef)(!1), a;
	n[0] !== t || n[1] !== r ? (a = () => {
		!i.current && r.viewportInitialized && t && (setTimeout(() => t(r), 1), i.current = !0);
	}, n[0] = t, n[1] = r, n[2] = a) : a = n[2];
	let o;
	n[3] !== t || n[4] !== r.viewportInitialized ? (o = [t, r.viewportInitialized], n[3] = t, n[4] = r.viewportInitialized, n[5] = o) : o = n[5], (0, import_react.useEffect)(a, o);
}
function Gi(t) {
	let n = (0, import_dist.c)(5), r = Q(Ki)?.syncViewport, { viewportStore: i } = $(), a, o;
	return n[0] !== r || n[1] !== t || n[2] !== i ? (a = () => {
		t && (r?.(t), i.setState({ transform: [
			t.x,
			t.y,
			t.zoom
		] }));
	}, o = [
		t,
		r,
		i
	], n[0] = r, n[1] = t, n[2] = i, n[3] = a, n[4] = o) : (a = n[3], o = n[4]), (0, import_react.useEffect)(a, o), null;
}
function Ki(e) {
	return e.panZoom;
}
function qi(n) {
	let r = (0, import_dist.c)(15), { containerStyle: i, style: a, type: o, component: s } = n, c = Q(Xi), l = wt(Yi), u = wt(Ji), { connection: d } = Tt(), { isValid: f, inProgress: p } = d;
	if (!(l && c && p)) return null;
	let m;
	r[0] === f ? m = r[1] : (m = cc([`react-flow__connection`, getConnectionStatus(f)]), r[0] = f, r[1] = m);
	let h;
	r[2] !== s || r[3] !== f || r[4] !== a || r[5] !== o ? (h = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zi, {
		style: a,
		type: o,
		CustomComponent: s,
		isValid: f
	}), r[2] = s, r[3] = f, r[4] = a, r[5] = o, r[6] = h) : h = r[6];
	let g;
	r[7] !== m || r[8] !== h ? (g = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`g`, {
		className: m,
		children: h
	}), r[7] = m, r[8] = h, r[9] = g) : g = r[9];
	let _;
	return r[10] !== i || r[11] !== u || r[12] !== g || r[13] !== l ? (_ = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`svg`, {
		style: i,
		width: l,
		height: u,
		className: `react-flow__connectionline react-flow__container`,
		children: g
	}), r[10] = i, r[11] = u, r[12] = g, r[13] = l, r[14] = _) : _ = r[14], _;
}
function Ji(e) {
	return e.height;
}
function Yi(e) {
	return e.width;
}
function Xi(e) {
	return e.nodesConnectable;
}
var Zi = (t) => {
	let n = (0, import_dist.c)(29), { style: i, type: a, CustomComponent: o, isValid: s } = t, c = a === void 0 ? ConnectionLineType.Bezier : a, { inProgress: l, from: u, fromNode: d, fromHandle: f, fromPosition: p, to: m, toNode: h, toHandle: g, toPosition: _, pointer: v } = sr();
	if (!l) return;
	if (o) {
		let e = u.x, t = u.y, r = m.x, a = m.y, l;
		n[0] === s ? l = n[1] : (l = getConnectionStatus(s), n[0] = s, n[1] = l);
		let y;
		return n[2] !== o || n[3] !== u.x || n[4] !== u.y || n[5] !== f || n[6] !== d || n[7] !== p || n[8] !== v || n[9] !== i || n[10] !== l || n[11] !== m.x || n[12] !== m.y || n[13] !== g || n[14] !== h || n[15] !== _ || n[16] !== c ? (y = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(o, {
			connectionLineType: c,
			connectionLineStyle: i,
			fromNode: d,
			fromHandle: f,
			fromX: e,
			fromY: t,
			toX: r,
			toY: a,
			fromPosition: p,
			toPosition: _,
			connectionStatus: l,
			toNode: h,
			toHandle: g,
			pointer: v
		}), n[2] = o, n[3] = u.x, n[4] = u.y, n[5] = f, n[6] = d, n[7] = p, n[8] = v, n[9] = i, n[10] = l, n[11] = m.x, n[12] = m.y, n[13] = g, n[14] = h, n[15] = _, n[16] = c, n[17] = y) : y = n[17], y;
	}
	let y;
	if (n[18] !== u.x || n[19] !== u.y || n[20] !== p || n[21] !== m.x || n[22] !== m.y || n[23] !== _ || n[24] !== c) {
		let e = {
			sourceX: u.x,
			sourceY: u.y,
			sourcePosition: p,
			targetX: m.x,
			targetY: m.y,
			targetPosition: _
		};
		bb0: switch (c) {
			case ConnectionLineType.Bezier:
				[y] = getBezierPath(e);
				break bb0;
			case ConnectionLineType.SimpleBezier:
				[y] = ci(e);
				break bb0;
			case ConnectionLineType.Step:
				[y] = getSmoothStepPath({
					...e,
					borderRadius: 0
				});
				break bb0;
			case ConnectionLineType.SmoothStep:
				[y] = getSmoothStepPath(e);
				break bb0;
			default: [y] = getStraightPath(e);
		}
		n[18] = u.x, n[19] = u.y, n[20] = p, n[21] = m.x, n[22] = m.y, n[23] = _, n[24] = c, n[25] = y;
	} else y = n[25];
	let b;
	return n[26] !== y || n[27] !== i ? (b = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`path`, {
		d: y,
		fill: `none`,
		className: `react-flow__connection-path`,
		style: i
	}), n[26] = y, n[27] = i, n[28] = b) : b = n[28], b;
};
Zi.displayName = `ConnectionLine`;
var Qi = {};
function $i(t) {
	let n = (0, import_dist.c)(5), r = t === void 0 ? Qi : t;
	(0, import_react.useRef)(r);
	let { optionsStore: a } = $(), o;
	n[0] !== r || n[1] !== a ? (o = () => {}, n[0] = r, n[1] = a, n[2] = o) : o = n[2];
	let s;
	n[3] === r ? s = n[4] : (s = [r], n[3] = r, n[4] = s), (0, import_react.useEffect)(o, s);
}
function ea() {
	let t = (0, import_dist.c)(3), { optionsStore: n } = $();
	(0, import_react.useRef)(!1);
	let i;
	t[0] === n ? i = t[1] : (i = () => {}, t[0] = n, t[1] = i);
	let a;
	t[2] === Symbol.for(`react.memo_cache_sentinel`) ? (a = [], t[2] = a) : a = t[2], (0, import_react.useEffect)(i, a);
}
function ta(t) {
	let n = (0, import_dist.c)(82), { nodeTypes: r, edgeTypes: i, onInit: a, onNodeClick: o, onEdgeClick: s, onNodeDoubleClick: c, onEdgeDoubleClick: l, onNodeMouseEnter: u, onNodeMouseMove: d, onNodeMouseLeave: f, onNodeContextMenu: p, onSelectionContextMenu: m, onSelectionStart: h, onSelectionEnd: g, connectionLineType: _, connectionLineStyle: v, connectionLineComponent: y, connectionLineContainerStyle: b, selectionKeyCode: x, selectionOnDrag: S, selectionMode: C, multiSelectionKeyCode: w, panActivationKeyCode: T, zoomActivationKeyCode: E, deleteKeyCode: D, onlyRenderVisibleElements: O, elementsSelectable: k, defaultViewport: A, translateExtent: j, minZoom: M, maxZoom: N, preventScrolling: P, defaultMarkerColor: F, zoomOnScroll: I, zoomOnPinch: L, panOnScroll: R, panOnScrollSpeed: ee, panOnScrollMode: z, zoomOnDoubleClick: B, panOnDrag: V, autoPanOnSelection: H, onPaneClick: U, onPaneMouseEnter: W, onPaneMouseMove: G, onPaneMouseLeave: K, onPaneScroll: q, onPaneContextMenu: J, paneDragThreshold: Y, onEdgeContextMenu: X, onEdgeMouseEnter: te, onEdgeMouseMove: ne, onEdgeMouseLeave: re, reconnectRadius: ie, onReconnect: ae, onReconnectStart: oe, onReconnectEnd: se, noDragClassName: ce, noWheelClassName: le, noPanClassName: ue, disableKeyboardA11y: de, nodeExtent: fe, rfId: pe, viewport: me, onViewportChange: he, nodesDraggable: ge } = t;
	$i(r), $i(i), ea(), Wi(a), Gi(me);
	let _e = !!me, ve;
	n[0] !== F || n[1] !== de || n[2] !== i || n[3] !== ue || n[4] !== s || n[5] !== X || n[6] !== l || n[7] !== te || n[8] !== re || n[9] !== ne || n[10] !== ae || n[11] !== se || n[12] !== oe || n[13] !== O || n[14] !== ie || n[15] !== pe ? (ve = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Vi, {
		edgeTypes: i,
		onEdgeClick: s,
		onEdgeDoubleClick: l,
		onReconnect: ae,
		onReconnectStart: oe,
		onReconnectEnd: se,
		onlyRenderVisibleElements: O,
		onEdgeContextMenu: X,
		onEdgeMouseEnter: te,
		onEdgeMouseMove: ne,
		onEdgeMouseLeave: re,
		reconnectRadius: ie,
		defaultMarkerColor: F,
		noPanClassName: ue,
		disableKeyboardA11y: de,
		rfId: pe
	}), n[0] = F, n[1] = de, n[2] = i, n[3] = ue, n[4] = s, n[5] = X, n[6] = l, n[7] = te, n[8] = re, n[9] = ne, n[10] = ae, n[11] = se, n[12] = oe, n[13] = O, n[14] = ie, n[15] = pe, n[16] = ve) : ve = n[16];
	let ye;
	n[17] !== y || n[18] !== b || n[19] !== v || n[20] !== _ ? (ye = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(qi, {
		style: v,
		type: _,
		component: y,
		containerStyle: b
	}), n[17] = y, n[18] = b, n[19] = v, n[20] = _, n[21] = ye) : ye = n[21];
	let be;
	n[22] === Symbol.for(`react.memo_cache_sentinel`) ? (be = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`div`, { className: `react-flow__edgelabel-renderer` }), n[22] = be) : be = n[22];
	let xe;
	n[23] !== de || n[24] !== ce || n[25] !== ue || n[26] !== fe || n[27] !== r || n[28] !== ge || n[29] !== o || n[30] !== p || n[31] !== c || n[32] !== u || n[33] !== f || n[34] !== d || n[35] !== O || n[36] !== pe ? (xe = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Gr, {
		nodeTypes: r,
		onNodeClick: o,
		onNodeDoubleClick: c,
		onNodeMouseEnter: u,
		onNodeMouseMove: d,
		onNodeMouseLeave: f,
		onNodeContextMenu: p,
		onlyRenderVisibleElements: O,
		noPanClassName: ue,
		noDragClassName: ce,
		disableKeyboardA11y: de,
		nodeExtent: fe,
		rfId: pe,
		nodesDraggable: ge
	}), n[23] = de, n[24] = ce, n[25] = ue, n[26] = fe, n[27] = r, n[28] = ge, n[29] = o, n[30] = p, n[31] = c, n[32] = u, n[33] = f, n[34] = d, n[35] = O, n[36] = pe, n[37] = xe) : xe = n[37];
	let Se;
	n[38] === Symbol.for(`react.memo_cache_sentinel`) ? (Se = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`div`, { className: `react-flow__viewport-portal` }), n[38] = Se) : Se = n[38];
	let Ce;
	n[39] !== ve || n[40] !== ye || n[41] !== xe ? (Ce = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Ui, { children: [
		ve,
		ye,
		be,
		xe,
		Se
	] }), n[39] = ve, n[40] = ye, n[41] = xe, n[42] = Ce) : Ce = n[42];
	let we;
	return n[43] !== H || n[44] !== A || n[45] !== D || n[46] !== de || n[47] !== k || n[48] !== N || n[49] !== M || n[50] !== w || n[51] !== ce || n[52] !== ue || n[53] !== le || n[54] !== U || n[55] !== J || n[56] !== W || n[57] !== K || n[58] !== G || n[59] !== q || n[60] !== m || n[61] !== g || n[62] !== h || n[63] !== he || n[64] !== T || n[65] !== V || n[66] !== R || n[67] !== z || n[68] !== ee || n[69] !== Y || n[70] !== P || n[71] !== x || n[72] !== C || n[73] !== S || n[74] !== _e || n[75] !== Ce || n[76] !== j || n[77] !== E || n[78] !== B || n[79] !== L || n[80] !== I ? (we = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Or, {
		onPaneClick: U,
		onPaneMouseEnter: W,
		onPaneMouseMove: G,
		onPaneMouseLeave: K,
		onPaneContextMenu: J,
		onPaneScroll: q,
		paneDragThreshold: Y,
		deleteKeyCode: D,
		selectionKeyCode: x,
		selectionOnDrag: S,
		selectionMode: C,
		onSelectionStart: h,
		onSelectionEnd: g,
		multiSelectionKeyCode: w,
		panActivationKeyCode: T,
		zoomActivationKeyCode: E,
		elementsSelectable: k,
		zoomOnScroll: I,
		zoomOnPinch: L,
		zoomOnDoubleClick: B,
		panOnScroll: R,
		panOnScrollSpeed: ee,
		panOnScrollMode: z,
		panOnDrag: V,
		autoPanOnSelection: H,
		defaultViewport: A,
		translateExtent: j,
		minZoom: M,
		maxZoom: N,
		onSelectionContextMenu: m,
		preventScrolling: P,
		noDragClassName: ce,
		noWheelClassName: le,
		noPanClassName: ue,
		disableKeyboardA11y: de,
		onViewportChange: he,
		isControlledViewport: _e,
		children: Ce
	}), n[43] = H, n[44] = A, n[45] = D, n[46] = de, n[47] = k, n[48] = N, n[49] = M, n[50] = w, n[51] = ce, n[52] = ue, n[53] = le, n[54] = U, n[55] = J, n[56] = W, n[57] = K, n[58] = G, n[59] = q, n[60] = m, n[61] = g, n[62] = h, n[63] = he, n[64] = T, n[65] = V, n[66] = R, n[67] = z, n[68] = ee, n[69] = Y, n[70] = P, n[71] = x, n[72] = C, n[73] = S, n[74] = _e, n[75] = Ce, n[76] = j, n[77] = E, n[78] = B, n[79] = L, n[80] = I, n[81] = we) : we = n[81], we;
}
ta.displayName = `GraphView`;
var na = (0, import_react.memo)(ta);
function ra(e) {
	"@babel/helpers - typeof";
	return ra = typeof Symbol == `function` && typeof Symbol.iterator == `symbol` ? function(e) {
		return typeof e;
	} : function(e) {
		return e && typeof Symbol == `function` && e.constructor === Symbol && e !== Symbol.prototype ? `symbol` : typeof e;
	}, ra(e);
}
function ia(e, t) {
	if (ra(e) != `object` || !e) return e;
	var n;
	if (typeof Symbol < `u` && (n = e[Symbol.toPrimitive]) !== void 0) {
		var r = n.call(e, t || `default`);
		if (ra(r) != `object`) return r;
		throw TypeError(`@@toPrimitive must return a primitive value.`);
	}
	return (t === `string` ? String : Number)(e);
}
function aa(e) {
	var t = ia(e, `string`);
	return ra(t) == `symbol` ? t : t + ``;
}
function oa(e, t, n) {
	return (t = aa(t)) in e ? Object.defineProperty(e, t, {
		value: n,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[t] = n, e;
}
function sa(e) {
	return e ? `${e.nodeId}-${e.id}-${e.type}` : ``;
}
function ca(e, t) {
	return e === t || e && t && e.nodeId === t.nodeId && e.id === t.id && e.type === t.type;
}
var la = class {
	constructor() {
		oa(this, `nodeListeners`, /* @__PURE__ */ new Map()), oa(this, `edgeListeners`, /* @__PURE__ */ new Map()), oa(this, `handleListeners`, /* @__PURE__ */ new Map());
	}
	subscribeToNode(e, t) {
		return this.subscribe(this.nodeListeners, e, t);
	}
	subscribeToNodes(e, t) {
		let n = Array.from(new Set(e), (e) => this.subscribeToNode(e, t));
		return () => n.forEach((e) => e());
	}
	publishNodes(e) {
		this.notify(this.nodeListeners, e);
	}
	subscribeToEdge(e, t) {
		return this.subscribe(this.edgeListeners, e, t);
	}
	subscribeToEdges(e, t) {
		let n = Array.from(new Set(e), (e) => this.subscribeToEdge(e, t));
		return () => n.forEach((e) => e());
	}
	publishEdges(e) {
		this.notify(this.edgeListeners, e);
	}
	subscribeToConnectionForHandle(e, t) {
		return this.subscribe(this.handleListeners, sa(e), t);
	}
	publishConnectionClickStart() {
		this.notifyAll(this.handleListeners);
	}
	publishConnection(e, t) {
		let n = /* @__PURE__ */ new Set();
		ca(e.fromHandle, t.fromHandle) ? (n.add(sa(e.fromHandle)), n.add(sa(e.toHandle)), n.add(sa(t.fromHandle)), n.add(sa(t.toHandle)), n.delete(sa(null)), this.notify(this.handleListeners, n)) : this.notifyAll(this.handleListeners);
	}
	reset() {
		this.notifyAll(this.nodeListeners), this.notifyAll(this.edgeListeners), this.notifyAll(this.handleListeners);
	}
	subscribe(e, t, n) {
		let r = e.get(t);
		return r || (r = /* @__PURE__ */ new Set(), e.set(t, r)), r.add(n), () => {
			r.delete(n), r.size === 0 && e.delete(t);
		};
	}
	notify(e, t) {
		for (let n of t) {
			let t = e.get(n);
			if (t) for (let e of t) e();
		}
	}
	notifyAll(e) {
		for (let t of e.values()) for (let e of t) e();
	}
};
var ua = createDevWarn(`React Flow`, `https://reactflow.dev/`);
var da = ({ nodes: e, edges: t, defaultNodes: n, defaultEdges: r, width: i, height: o, fitView: s, fitViewOptions: c, minZoom: l = .5, maxZoom: u = 2, nodeOrigin: d, nodeExtent: f, zIndexMode: p = `basic` } = {}) => {
	let m = /* @__PURE__ */ new Map(), h = /* @__PURE__ */ new Map(), g = /* @__PURE__ */ new Map(), _ = /* @__PURE__ */ new Map(), v = r ?? t ?? [], y = n ?? e ?? [], b = d ?? [0, 0], x = f ?? infiniteExtent;
	updateConnectionLookup(g, _, v);
	let { nodesInitialized: S } = adoptUserNodes(y, m, h, {
		nodeOrigin: b,
		nodeExtent: x,
		zIndexMode: p
	}), C = [
		0,
		0,
		1
	];
	if (s && i && o) {
		let { x: t, y: n, zoom: r } = getViewportForBounds(getInternalNodesBounds(m, { filter: (e) => !(!e.width && !e.initialWidth || !e.height && !e.initialHeight) }), i, o, l, u, c?.padding ?? "5%");
		C = [
			t,
			n,
			r
		];
	}
	return {
		optionsStore: {
			rfId: `1`,
			onNodesChange: null,
			onEdgesChange: null,
			hasDefaultNodes: n !== void 0,
			hasDefaultEdges: r !== void 0,
			panZoom: null,
			minZoom: l,
			maxZoom: u,
			translateExtent: infiniteExtent,
			nodeExtent: x,
			nodesSelectionActive: !1,
			userSelectionActive: !1,
			connectionMode: ConnectionMode.Strict,
			domNode: null,
			noPanClassName: `nopan`,
			nodeOrigin: b,
			nodeDragThreshold: 1,
			connectionDragThreshold: 1,
			snapGrid: [15, 15],
			snapToGrid: !1,
			nodesDraggable: !0,
			nodesConnectable: !0,
			nodesFocusable: !0,
			edgesFocusable: !0,
			edgesReconnectable: !0,
			elementsSelectable: !0,
			elevateNodesOnSelect: !0,
			elevateEdgesOnSelect: !0,
			selectNodesOnDrag: !0,
			multiSelectionActive: !1,
			fitViewQueued: s ?? !1,
			fitViewOptions: c,
			fitViewResolver: null,
			connectOnClick: !0,
			ariaLiveMessage: ``,
			autoPanOnConnect: !0,
			autoPanOnNodeDrag: !0,
			autoPanOnNodeFocus: !0,
			autoPanSpeed: 15,
			connectionRadius: 20,
			onError: ua,
			isValidConnection: void 0,
			onSelectionChangeHandlers: [],
			debug: !1,
			ariaLabelConfig: defaultAriaLabelConfig,
			zIndexMode: p,
			onNodesChangeMiddlewareMap: /* @__PURE__ */ new Map(),
			onEdgesChangeMiddlewareMap: /* @__PURE__ */ new Map(),
			pubSub: new la(),
			defaultEdgeOptions: void 0,
			onNodesDelete: void 0,
			onEdgesDelete: void 0,
			onDelete: void 0,
			onBeforeDelete: void 0,
			onViewportChangeStart: void 0,
			onViewportChange: void 0,
			onViewportChangeEnd: void 0,
			onNodeDragStart: void 0,
			onNodeDrag: void 0,
			onNodeDragStop: void 0,
			onSelectionDragStart: void 0,
			onSelectionDrag: void 0,
			onSelectionDragStop: void 0,
			onMoveStart: void 0,
			onMove: void 0,
			onMoveEnd: void 0,
			onConnect: void 0,
			onConnectStart: void 0,
			onConnectEnd: void 0,
			onClickConnectStart: void 0,
			onClickConnectEnd: void 0
		},
		viewportStore: {
			paneDragging: !1,
			width: i ?? 0,
			height: o ?? 0,
			transform: C
		},
		connectionStore: {
			connection: { ...initialConnection },
			connectionClickStartHandle: null
		},
		nodesStore: {
			nodes: y,
			nodesInitialized: S,
			nodeLookup: m,
			parentLookup: h
		},
		edgesStore: {
			edges: v,
			edgeLookup: _,
			connectionLookup: g
		},
		selectionStore: { userSelectionRect: null }
	};
};
var fa = (e) => {
	let t = da(e), n = createStore(() => t.viewportStore), r = createStore(() => t.connectionStore), i = createStore(() => t.nodesStore), a = createStore(() => t.edgesStore), o = createStore(() => t.selectionStore), c = initialConnection;
	function l(e) {
		return c.inProgress ? {
			...c,
			to: pointToRendererPoint(c.to, e)
		} : c;
	}
	function u(e) {
		let { connection: t } = r.getState();
		c = e;
		let i = l(n.getState().transform);
		r.setState({ connection: i }), f.getState().pubSub.publishConnection(t, i);
	}
	n.subscribe(({ transform: e }, t) => {
		e !== t.transform && c.inProgress && r.setState({ connection: l(e) });
	});
	let f = createStore((e, l) => {
		let f = 0;
		async function p() {
			let { nodeLookup: t } = i.getState(), { panZoom: r, fitViewOptions: a, fitViewResolver: o, minZoom: s, maxZoom: c } = l(), { width: u, height: d } = n.getState();
			if (!r) return;
			let p = ++f, m = await fitViewport({
				nodes: t,
				width: u,
				height: d,
				panZoom: r,
				minZoom: s,
				maxZoom: c
			}, a);
			p === f && (o?.resolve(m), l().fitViewResolver === o && e({ fitViewResolver: null }));
		}
		return {
			...t.optionsStore,
			setNodes: (t) => {
				let { nodeLookup: n, parentLookup: r } = i.getState(), { nodeOrigin: a, nodeExtent: o, elevateNodesOnSelect: s, fitViewQueued: c, zIndexMode: u, nodesSelectionActive: d, pubSub: f } = l(), { nodesInitialized: m, hasSelectedNodes: h, updatedNodes: g } = adoptUserNodes(t, n, r, {
					nodeOrigin: a,
					nodeExtent: o,
					elevateNodesOnSelect: s,
					checkEquality: !0,
					zIndexMode: u
				}), _ = d && h;
				c && m ? (p(), e({
					fitViewQueued: !1,
					fitViewOptions: void 0,
					nodesSelectionActive: _
				})) : d !== _ && e({ nodesSelectionActive: _ }), i.setState({
					nodes: t,
					nodesInitialized: m
				}), f.publishNodes(g);
			},
			setEdges: (e) => {
				let { connectionLookup: t, edgeLookup: n } = a.getState(), { updatedEdges: r } = updateConnectionLookup(t, n, e);
				a.setState({ edges: e }), l().pubSub.publishEdges(r);
			},
			setDefaultNodesAndEdges: (t, n) => {
				if (t) {
					let { setNodes: n } = l();
					n(t), e({ hasDefaultNodes: !0 });
				}
				if (n) {
					let { setEdges: t } = l();
					t(n), e({ hasDefaultEdges: !0 });
				}
			},
			updateNodeInternals: (t) => {
				let { emitNodeChanges: n, domNode: r, nodeOrigin: a, nodeExtent: o, fitViewQueued: s, zIndexMode: c, pubSub: u } = l(), { nodeLookup: d, parentLookup: f } = i.getState(), { changes: m, updatedInternals: h, updatedNodes: g } = updateNodeInternals(t, d, f, r, a, o, c);
				h && (s && (p(), e({
					fitViewQueued: !1,
					fitViewOptions: void 0
				})), i.setState({}), u.publishNodes(g), n(m));
			},
			updateNodePositions: (e, t = !1) => {
				let n = [], r = [], { nodeLookup: a } = i.getState(), { emitNodeChanges: o, onNodesChangeMiddlewareMap: s } = l();
				for (let [i, o] of e) {
					let e = a.get(i), s = !!(e?.expandParent && e?.parentId && o?.position), l = {
						id: i,
						type: `position`,
						position: s ? {
							x: Math.max(0, o.position.x),
							y: Math.max(0, o.position.y)
						} : o.position,
						dragging: t
					};
					if (e && c.inProgress && c.fromNode.id === e.id) {
						let t = getHandlePosition(e, c.fromHandle, Position.Left, !0);
						u({
							...c,
							from: t
						});
					}
					s && e.parentId && n.push({
						id: i,
						parentId: e.parentId,
						rect: {
							...o.internals.positionAbsolute,
							width: o.measured.width ?? 0,
							height: o.measured.height ?? 0
						}
					}), r.push(l);
				}
				if (n.length > 0) {
					let { parentLookup: e } = i.getState(), { nodeOrigin: t } = l(), o = handleExpandParent(n, a, e, t);
					r.push(...o);
				}
				for (let e of s.values()) r = e(r);
				o(r);
			},
			emitNodeChanges: (e) => {
				if (e.length === 0) return;
				let { debug: t, onNodesChange: n, hasDefaultNodes: r } = l(), a = new NodeChangeset(e);
				if (t && console.log(`React Flow: queue node changes`, e), r) {
					let { nodes: e } = i.getState(), { setNodes: t } = l();
					t(a.applyTo(e));
				}
				n?.(a);
			},
			emitEdgeChanges: (e) => {
				if (e.length === 0) return;
				let { debug: t, hasDefaultEdges: n, onEdgesChange: r } = l(), i = new EdgeChangeset(e);
				if (t && console.log(`React Flow: queue edge changes`, e), n) {
					let { setEdges: e } = l(), { edges: t } = a.getState();
					e(i.applyTo(t));
				}
				r?.(i);
			},
			addSelectedNodes: (e) => {
				let { multiSelectionActive: t, emitNodeChanges: n, emitEdgeChanges: r } = l(), { edgeLookup: o } = a.getState(), { nodeLookup: s } = i.getState();
				t ? n(e.map((e) => selectionChange(e, !0))) : (n(getSelectionChanges(s, /* @__PURE__ */ new Set([...e]))), r(getSelectionChanges(o)));
			},
			addSelectedEdges: (e) => {
				let { multiSelectionActive: t, emitNodeChanges: n, emitEdgeChanges: r } = l(), { edgeLookup: o } = a.getState(), { nodeLookup: s } = i.getState();
				t ? r(e.map((e) => selectionChange(e, !0))) : (r(getSelectionChanges(o, /* @__PURE__ */ new Set([...e]))), n(getSelectionChanges(s, /* @__PURE__ */ new Set())));
			},
			unselectNodesAndEdges: ({ nodes: e, edges: t } = {}) => {
				let { edges: n } = a.getState(), { nodes: r } = i.getState(), { emitNodeChanges: o, emitEdgeChanges: s } = l(), c = e || r, u = t || n, d = [];
				for (let e of c) e.selected && d.push(selectionChange(e.id, !1));
				let f = [];
				for (let e of u) e.selected && f.push(selectionChange(e.id, !1));
				o(d), s(f);
			},
			setMinZoom: (t) => {
				let { panZoom: n, maxZoom: r } = l();
				n?.setScaleExtent([t, r]), e({ minZoom: t });
			},
			setMaxZoom: (t) => {
				let { panZoom: n, minZoom: r } = l();
				n?.setScaleExtent([r, t]), e({ maxZoom: t });
			},
			setTranslateExtent: (t) => {
				l().panZoom?.setTranslateExtent(t), e({ translateExtent: t });
			},
			resetSelectedElements: () => {
				let { edges: e } = a.getState(), { nodes: t } = i.getState(), { emitNodeChanges: n, emitEdgeChanges: r, elementsSelectable: o } = l();
				if (!o) return;
				let s = t.reduce((e, t) => t.selected ? [...e, selectionChange(t.id, !1)] : e, []), c = e.reduce((e, t) => t.selected ? [...e, selectionChange(t.id, !1)] : e, []);
				n(s), r(c);
			},
			setNodeExtent: (t) => {
				let { nodes: n, nodeLookup: r, parentLookup: a } = i.getState(), { nodeOrigin: o, elevateNodesOnSelect: s, nodeExtent: c, zIndexMode: u, pubSub: d } = l();
				if (t[0][0] === c[0][0] && t[0][1] === c[0][1] && t[1][0] === c[1][0] && t[1][1] === c[1][1]) return;
				let { updatedNodes: f } = adoptUserNodes(n, r, a, {
					nodeOrigin: o,
					nodeExtent: t,
					elevateNodesOnSelect: s,
					checkEquality: !1,
					zIndexMode: u
				});
				e({ nodeExtent: t }), i.setState({}), d.publishNodes(f);
			},
			panBy: (e) => {
				let { transform: t, width: r, height: i } = n.getState(), { panZoom: a, translateExtent: o } = l();
				return panBy({
					delta: e,
					panZoom: a,
					transform: t,
					translateExtent: o,
					width: r,
					height: i
				});
			},
			setCenter: async (e, t, r) => {
				let { width: i, height: a } = n.getState(), { maxZoom: o, panZoom: s } = l();
				if (!s) return !1;
				let c = r?.zoom === void 0 ? o : r.zoom;
				return s.setViewport({
					x: i / 2 - e * c,
					y: a / 2 - t * c,
					zoom: c
				}, {
					duration: r?.duration,
					ease: r?.ease,
					interpolate: r?.interpolate
				});
			},
			cancelConnection: () => u(initialConnection),
			updateConnection: (e) => u(e),
			updateConnectionClickStart: (e) => {
				r.setState({ connectionClickStartHandle: e }), l().pubSub.publishConnectionClickStart();
			},
			reset: () => {
				let t = da();
				n.setState(t.viewportStore), c = initialConnection, r.setState(t.connectionStore), i.setState(t.nodesStore), a.setState(t.edgesStore), o.setState(t.selectionStore);
				let { pubSub: s } = l();
				e({
					...t.optionsStore,
					pubSub: s
				}), s.reset();
			}
		};
	});
	return {
		optionsStore: f,
		viewportStore: n,
		connectionStore: r,
		nodesStore: i,
		edgesStore: a,
		selectionStore: o
	};
};
function pa(t) {
	let n = (0, import_dist.c)(19), { initialNodes: r, initialEdges: i, defaultNodes: a, defaultEdges: o, initialWidth: s, initialHeight: c, initialMinZoom: l, initialMaxZoom: u, initialFitViewOptions: d, fitView: f, nodeOrigin: p, nodeExtent: m, zIndexMode: h, children: g } = t, _;
	n[0] !== o || n[1] !== a || n[2] !== i || n[3] !== f || n[4] !== d || n[5] !== c || n[6] !== u || n[7] !== l || n[8] !== m || n[9] !== p || n[10] !== r || n[11] !== s || n[12] !== h ? (_ = () => fa({
		nodes: r,
		edges: i,
		defaultNodes: a,
		defaultEdges: o,
		width: s,
		height: c,
		fitView: f,
		minZoom: l,
		maxZoom: u,
		fitViewOptions: d,
		nodeOrigin: p,
		nodeExtent: m,
		zIndexMode: h
	}), n[0] = o, n[1] = a, n[2] = i, n[3] = f, n[4] = d, n[5] = c, n[6] = u, n[7] = l, n[8] = m, n[9] = p, n[10] = r, n[11] = s, n[12] = h, n[13] = _) : _ = n[13];
	let [v] = (0, import_react.useState)(_), y;
	n[14] === g ? y = n[15] : (y = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(yn, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ir, { children: g }) }), n[14] = g, n[15] = y);
	let b;
	return n[16] !== v || n[17] !== y ? (b = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(yt, {
		value: v,
		children: y
	}), n[16] = v, n[17] = y, n[18] = b) : b = n[18], b;
}
function ma(t) {
	let n = (0, import_dist.c)(17), { children: r, nodes: i, edges: a, defaultNodes: o, defaultEdges: s, width: c, height: l, fitView: u, fitViewOptions: d, minZoom: f, maxZoom: p, nodeOrigin: m, nodeExtent: h, zIndexMode: g } = t;
	if ((0, import_react.useContext)(vt)) {
		let e;
		return n[0] === r ? e = n[1] : (e = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: r }), n[0] = r, n[1] = e), e;
	}
	let _;
	return n[2] !== r || n[3] !== s || n[4] !== o || n[5] !== a || n[6] !== u || n[7] !== d || n[8] !== l || n[9] !== p || n[10] !== f || n[11] !== h || n[12] !== m || n[13] !== i || n[14] !== c || n[15] !== g ? (_ = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(pa, {
		initialNodes: i,
		initialEdges: a,
		defaultNodes: o,
		defaultEdges: s,
		initialWidth: c,
		initialHeight: l,
		fitView: u,
		initialFitViewOptions: d,
		initialMinZoom: f,
		initialMaxZoom: p,
		nodeOrigin: m,
		nodeExtent: h,
		zIndexMode: g,
		children: r
	}), n[2] = r, n[3] = s, n[4] = o, n[5] = a, n[6] = u, n[7] = d, n[8] = l, n[9] = p, n[10] = f, n[11] = h, n[12] = m, n[13] = i, n[14] = c, n[15] = g, n[16] = _) : _ = n[16], _;
}
var ha = {
	width: `100%`,
	height: `100%`,
	overflow: `hidden`,
	position: `relative`,
	zIndex: 0
};
function ga(n, i) {
	let a = (0, import_dist.c)(294), o, s, c, l, u, d, f, m, h, g, _, v, b, x, S, C, w, T, E, D, O, k, A, j, M, N, P, F, I, L, R, ee, z, B, V, H, U, W, G, K, q, J, Y, X, te, ne, re, ie, ae, oe, se, ce, le, ue, de, fe, pe, me, he, ge, _e, ve, ye, be, xe, Se, Ce, we, Te, Ee, De, Oe, ke, je, Me, Ne, Pe, Fe, Le, Re, ze, Be, Ve, He, Ue, We, Ge, Ke, qe, Je, Ye, Xe, Ze, Qe, $e, et, tt, nt, rt, it, at, ot, st, ct, lt, ut, dt, ft, pt, ht, gt, _t, vt, yt, bt, xt, St, Ct, Q, $, wt, Tt, Et, Dt, Ot, kt, At;
	a[0] === n ? (o = a[1], s = a[2], c = a[3], l = a[4], u = a[5], d = a[6], f = a[7], m = a[8], h = a[9], g = a[10], _ = a[11], v = a[12], b = a[13], x = a[14], S = a[15], C = a[16], w = a[17], T = a[18], E = a[19], D = a[20], O = a[21], k = a[22], A = a[23], j = a[24], M = a[25], N = a[26], P = a[27], F = a[28], I = a[29], L = a[30], R = a[31], ee = a[32], z = a[33], B = a[34], V = a[35], H = a[36], U = a[37], W = a[38], G = a[39], K = a[40], q = a[41], J = a[42], Y = a[43], X = a[44], te = a[45], ne = a[46], re = a[47], ie = a[48], ae = a[49], oe = a[50], se = a[51], ce = a[52], le = a[53], ue = a[54], de = a[55], fe = a[56], pe = a[57], me = a[58], he = a[59], ge = a[60], _e = a[61], ve = a[62], ye = a[63], be = a[64], xe = a[65], Se = a[66], Ce = a[67], we = a[68], Te = a[69], Ee = a[70], De = a[71], Oe = a[72], ke = a[73], je = a[74], Me = a[75], Ne = a[76], Pe = a[77], Fe = a[78], Le = a[79], Re = a[80], ze = a[81], Be = a[82], Ve = a[83], He = a[84], Ue = a[85], We = a[86], Ge = a[87], Ke = a[88], qe = a[89], Je = a[90], Ye = a[91], Xe = a[92], Ze = a[93], Qe = a[94], $e = a[95], et = a[96], tt = a[97], nt = a[98], rt = a[99], it = a[100], at = a[101], ot = a[102], st = a[103], ct = a[104], lt = a[105], ut = a[106], dt = a[107], ft = a[108], pt = a[109], ht = a[110], gt = a[111], _t = a[112], vt = a[113], yt = a[114], bt = a[115], xt = a[116], St = a[117], Ct = a[118], Q = a[119], $ = a[120], wt = a[121], Tt = a[122], Et = a[123], Dt = a[124], Ot = a[125], kt = a[126], At = a[127]) : ({nodes: z, edges: O, defaultNodes: E, defaultEdges: T, className: m, nodeTypes: ee, edgeTypes: D, onNodeClick: pe, onEdgeClick: X, onInit: le, onMove: ue, onMoveStart: fe, onMoveEnd: de, onConnect: K, onConnectStart: J, onConnectEnd: q, onClickConnectStart: G, onClickConnectEnd: W, onNodeMouseEnter: ye, onNodeMouseMove: xe, onNodeMouseLeave: be, onNodeContextMenu: me, onNodeDoubleClick: he, onNodeDragStart: _e, onNodeDrag: ge, onNodeDragStop: ve, onNodesDelete: Ce, onEdgesDelete: se, onDelete: Y, onSelectionChange: Fe, onSelectionDragStart: ze, onSelectionDrag: Re, onSelectionDragStop: Be, onSelectionContextMenu: Le, onSelectionStart: He, onSelectionEnd: Ve, onBeforeDelete: U, connectionMode: x, connectionLineType: Xe, connectionLineStyle: b, connectionLineComponent: _, connectionLineContainerStyle: v, deleteKeyCode: st, selectionKeyCode: yt, selectionOnDrag: $, selectionMode: wt, panActivationKeyCode: Tt, multiSelectionKeyCode: Et, zoomActivationKeyCode: Dt, snapToGrid: Je, snapGrid: qe, onlyRenderVisibleElements: Ot, selectNodesOnDrag: Ke, nodesDraggable: V, autoPanOnNodeFocus: u, nodesConnectable: B, nodesFocusable: H, nodeOrigin: Ze, edgesFocusable: k, edgesReconnectable: A, elementsSelectable: Qe, defaultViewport: $e, minZoom: et, maxZoom: tt, translateExtent: nt, preventScrolling: rt, nodeExtent: R, defaultMarkerColor: it, zoomOnScroll: at, zoomOnPinch: ot, panOnScroll: ct, panOnScrollSpeed: lt, panOnScrollMode: ut, zoomOnDoubleClick: dt, panOnDrag: ft, onPaneClick: we, onPaneMouseEnter: Ee, onPaneMouseMove: Oe, onPaneMouseLeave: De, onPaneScroll: ke, onPaneContextMenu: Te, paneDragThreshold: pt, children: f, onReconnect: je, onReconnectStart: Ne, onReconnectEnd: Me, onEdgeContextMenu: te, onEdgeDoubleClick: ne, onEdgeMouseEnter: re, onEdgeMouseMove: ae, onEdgeMouseLeave: ie, reconnectRadius: ht, onNodesChange: Se, onEdgesChange: oe, noDragClassName: gt, noWheelClassName: _t, noPanClassName: vt, fitView: j, fitViewOptions: M, connectOnClick: h, attributionPosition: s, proOptions: We, defaultEdgeOptions: w, elevateNodesOnSelect: bt, elevateEdgesOnSelect: xt, disableKeyboardA11y: St, autoPanOnConnect: c, autoPanOnNodeDrag: l, autoPanOnSelection: Ct, autoPanSpeed: d, connectionRadius: S, isValidConnection: I, onError: ce, style: Ye, id: F, nodeDragThreshold: L, connectionDragThreshold: g, viewport: kt, onViewportChange: Ue, width: At, height: P, forceColorMode: N, debug: C, onScroll: Pe, ariaLabelConfig: o, zIndexMode: Q, ...Ge} = n, a[0] = n, a[1] = o, a[2] = s, a[3] = c, a[4] = l, a[5] = u, a[6] = d, a[7] = f, a[8] = m, a[9] = h, a[10] = g, a[11] = _, a[12] = v, a[13] = b, a[14] = x, a[15] = S, a[16] = C, a[17] = w, a[18] = T, a[19] = E, a[20] = D, a[21] = O, a[22] = k, a[23] = A, a[24] = j, a[25] = M, a[26] = N, a[27] = P, a[28] = F, a[29] = I, a[30] = L, a[31] = R, a[32] = ee, a[33] = z, a[34] = B, a[35] = V, a[36] = H, a[37] = U, a[38] = W, a[39] = G, a[40] = K, a[41] = q, a[42] = J, a[43] = Y, a[44] = X, a[45] = te, a[46] = ne, a[47] = re, a[48] = ie, a[49] = ae, a[50] = oe, a[51] = se, a[52] = ce, a[53] = le, a[54] = ue, a[55] = de, a[56] = fe, a[57] = pe, a[58] = me, a[59] = he, a[60] = ge, a[61] = _e, a[62] = ve, a[63] = ye, a[64] = be, a[65] = xe, a[66] = Se, a[67] = Ce, a[68] = we, a[69] = Te, a[70] = Ee, a[71] = De, a[72] = Oe, a[73] = ke, a[74] = je, a[75] = Me, a[76] = Ne, a[77] = Pe, a[78] = Fe, a[79] = Le, a[80] = Re, a[81] = ze, a[82] = Be, a[83] = Ve, a[84] = He, a[85] = Ue, a[86] = We, a[87] = Ge, a[88] = Ke, a[89] = qe, a[90] = Je, a[91] = Ye, a[92] = Xe, a[93] = Ze, a[94] = Qe, a[95] = $e, a[96] = et, a[97] = tt, a[98] = nt, a[99] = rt, a[100] = it, a[101] = at, a[102] = ot, a[103] = st, a[104] = ct, a[105] = lt, a[106] = ut, a[107] = dt, a[108] = ft, a[109] = pt, a[110] = ht, a[111] = gt, a[112] = _t, a[113] = vt, a[114] = yt, a[115] = bt, a[116] = xt, a[117] = St, a[118] = Ct, a[119] = Q, a[120] = $, a[121] = wt, a[122] = Tt, a[123] = Et, a[124] = Dt, a[125] = Ot, a[126] = kt, a[127] = At);
	let jt = Xe === void 0 ? ConnectionLineType.Bezier : Xe, Mt = st === void 0 ? `Backspace` : st, Nt = yt === void 0 ? `Shift` : yt, Pt = $ !== void 0 && $, Ft = wt === void 0 ? SelectionMode.Full : wt, Lt = Tt === void 0 ? `Space` : Tt, Rt = Et === void 0 ? isMacOs() ? `Meta` : `Control` : Et, zt = Dt === void 0 ? isMacOs() ? `Meta` : `Control` : Dt, Vt = Ot !== void 0 && Ot, Ht = Ze === void 0 ? Yt : Ze, Ut = Qe === void 0 || Qe, Wt = $e === void 0 ? Xt : $e, Gt = et === void 0 ? .5 : et, Kt = tt === void 0 ? 2 : tt, qt = nt === void 0 ? infiniteExtent : nt, Zt = rt === void 0 || rt, Qt = it === void 0 ? `#b1b1b7` : it, en = at === void 0 || at, tn = ot === void 0 || ot, nn = ct !== void 0 && ct, rn = lt === void 0 ? .5 : lt, an = ut === void 0 ? PanOnScrollMode.Free : ut, on = dt === void 0 || dt, sn = ft === void 0 || ft, cn = pt === void 0 ? 1 : pt, ln = ht === void 0 ? 10 : ht, un = gt === void 0 ? `nodrag` : gt, dn = _t === void 0 ? `nowheel` : _t, fn = vt === void 0 ? `nopan` : vt, pn = bt === void 0 || bt, mn = xt === void 0 || xt, hn = St !== void 0 && St, gn = Ct === void 0 || Ct, _n = Q === void 0 ? `basic` : Q, vn = F || `1`, yn;
	a[128] === Pe ? yn = a[129] : (yn = (e) => {
		e.currentTarget.scrollTo({
			top: 0,
			left: 0,
			behavior: `instant`
		}), Pe?.(e);
	}, a[128] = Pe, a[129] = yn);
	let bn = yn, xn;
	a[130] === Ye ? xn = a[131] : (xn = {
		...Ye,
		...ha
	}, a[130] = Ye, a[131] = xn);
	let Sn;
	a[132] !== m || a[133] !== N ? (Sn = cc([
		`react-flow`,
		N,
		m
	]), a[132] = m, a[133] = N, a[134] = Sn) : Sn = a[134];
	let Cn;
	a[135] !== o || a[136] !== c || a[137] !== l || a[138] !== u || a[139] !== d || a[140] !== h || a[141] !== g || a[142] !== x || a[143] !== S || a[144] !== C || a[145] !== w || a[146] !== T || a[147] !== E || a[148] !== O || a[149] !== k || a[150] !== A || a[151] !== Ut || a[152] !== mn || a[153] !== pn || a[154] !== j || a[155] !== M || a[156] !== I || a[157] !== Kt || a[158] !== Gt || a[159] !== fn || a[160] !== L || a[161] !== R || a[162] !== Ht || a[163] !== z || a[164] !== B || a[165] !== V || a[166] !== H || a[167] !== U || a[168] !== W || a[169] !== G || a[170] !== K || a[171] !== q || a[172] !== J || a[173] !== Y || a[174] !== oe || a[175] !== se || a[176] !== ce || a[177] !== ue || a[178] !== de || a[179] !== fe || a[180] !== ge || a[181] !== _e || a[182] !== ve || a[183] !== Se || a[184] !== Ce || a[185] !== Re || a[186] !== ze || a[187] !== Be || a[188] !== vn || a[189] !== Ke || a[190] !== qe || a[191] !== Je || a[192] !== qt || a[193] !== _n ? (Cn = /* @__PURE__ */ (0, import_jsx_runtime.jsx)($t, {
		nodes: z,
		edges: O,
		defaultNodes: E,
		defaultEdges: T,
		onConnect: K,
		onConnectStart: J,
		onConnectEnd: q,
		onClickConnectStart: G,
		onClickConnectEnd: W,
		nodesDraggable: V,
		autoPanOnNodeFocus: u,
		nodesConnectable: B,
		nodesFocusable: H,
		edgesFocusable: k,
		edgesReconnectable: A,
		elementsSelectable: Ut,
		elevateNodesOnSelect: pn,
		elevateEdgesOnSelect: mn,
		minZoom: Gt,
		maxZoom: Kt,
		nodeExtent: R,
		onNodesChange: Se,
		onEdgesChange: oe,
		snapToGrid: Je,
		snapGrid: qe,
		connectionMode: x,
		translateExtent: qt,
		connectOnClick: h,
		defaultEdgeOptions: w,
		fitView: j,
		fitViewOptions: M,
		onNodesDelete: Ce,
		onEdgesDelete: se,
		onDelete: Y,
		onNodeDragStart: _e,
		onNodeDrag: ge,
		onNodeDragStop: ve,
		onSelectionDrag: Re,
		onSelectionDragStart: ze,
		onSelectionDragStop: Be,
		onMove: ue,
		onMoveStart: fe,
		onMoveEnd: de,
		noPanClassName: fn,
		nodeOrigin: Ht,
		rfId: vn,
		autoPanOnConnect: c,
		autoPanOnNodeDrag: l,
		autoPanSpeed: d,
		onError: ce,
		connectionRadius: S,
		isValidConnection: I,
		selectNodesOnDrag: Ke,
		nodeDragThreshold: L,
		connectionDragThreshold: g,
		onBeforeDelete: U,
		debug: C,
		ariaLabelConfig: o,
		zIndexMode: _n
	}), a[135] = o, a[136] = c, a[137] = l, a[138] = u, a[139] = d, a[140] = h, a[141] = g, a[142] = x, a[143] = S, a[144] = C, a[145] = w, a[146] = T, a[147] = E, a[148] = O, a[149] = k, a[150] = A, a[151] = Ut, a[152] = mn, a[153] = pn, a[154] = j, a[155] = M, a[156] = I, a[157] = Kt, a[158] = Gt, a[159] = fn, a[160] = L, a[161] = R, a[162] = Ht, a[163] = z, a[164] = B, a[165] = V, a[166] = H, a[167] = U, a[168] = W, a[169] = G, a[170] = K, a[171] = q, a[172] = J, a[173] = Y, a[174] = oe, a[175] = se, a[176] = ce, a[177] = ue, a[178] = de, a[179] = fe, a[180] = ge, a[181] = _e, a[182] = ve, a[183] = Se, a[184] = Ce, a[185] = Re, a[186] = ze, a[187] = Be, a[188] = vn, a[189] = Ke, a[190] = qe, a[191] = Je, a[192] = qt, a[193] = _n, a[194] = Cn) : Cn = a[194];
	let wn;
	a[195] !== gn || a[196] !== _ || a[197] !== v || a[198] !== b || a[199] !== jt || a[200] !== Qt || a[201] !== Wt || a[202] !== Mt || a[203] !== hn || a[204] !== D || a[205] !== Kt || a[206] !== Gt || a[207] !== Rt || a[208] !== un || a[209] !== fn || a[210] !== dn || a[211] !== R || a[212] !== ee || a[213] !== V || a[214] !== X || a[215] !== te || a[216] !== ne || a[217] !== re || a[218] !== ie || a[219] !== ae || a[220] !== le || a[221] !== pe || a[222] !== me || a[223] !== he || a[224] !== ye || a[225] !== be || a[226] !== xe || a[227] !== we || a[228] !== Te || a[229] !== Ee || a[230] !== De || a[231] !== Oe || a[232] !== ke || a[233] !== je || a[234] !== Me || a[235] !== Ne || a[236] !== Le || a[237] !== Ve || a[238] !== He || a[239] !== Ue || a[240] !== Vt || a[241] !== Lt || a[242] !== sn || a[243] !== nn || a[244] !== an || a[245] !== rn || a[246] !== cn || a[247] !== Zt || a[248] !== ln || a[249] !== vn || a[250] !== Nt || a[251] !== Ft || a[252] !== Pt || a[253] !== qt || a[254] !== kt || a[255] !== zt || a[256] !== on || a[257] !== tn || a[258] !== en ? (wn = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(na, {
		onInit: le,
		onNodeClick: pe,
		onEdgeClick: X,
		onNodeMouseEnter: ye,
		onNodeMouseMove: xe,
		onNodeMouseLeave: be,
		onNodeContextMenu: me,
		onNodeDoubleClick: he,
		nodeTypes: ee,
		edgeTypes: D,
		connectionLineType: jt,
		connectionLineStyle: b,
		connectionLineComponent: _,
		connectionLineContainerStyle: v,
		selectionKeyCode: Nt,
		selectionOnDrag: Pt,
		selectionMode: Ft,
		deleteKeyCode: Mt,
		multiSelectionKeyCode: Rt,
		panActivationKeyCode: Lt,
		zoomActivationKeyCode: zt,
		onlyRenderVisibleElements: Vt,
		defaultViewport: Wt,
		translateExtent: qt,
		minZoom: Gt,
		maxZoom: Kt,
		preventScrolling: Zt,
		zoomOnScroll: en,
		zoomOnPinch: tn,
		zoomOnDoubleClick: on,
		panOnScroll: nn,
		panOnScrollSpeed: rn,
		panOnScrollMode: an,
		panOnDrag: sn,
		autoPanOnSelection: gn,
		onPaneClick: we,
		onPaneMouseEnter: Ee,
		onPaneMouseMove: Oe,
		onPaneMouseLeave: De,
		onPaneScroll: ke,
		onPaneContextMenu: Te,
		paneDragThreshold: cn,
		onSelectionContextMenu: Le,
		onSelectionStart: He,
		onSelectionEnd: Ve,
		onReconnect: je,
		onReconnectStart: Ne,
		onReconnectEnd: Me,
		onEdgeContextMenu: te,
		onEdgeDoubleClick: ne,
		onEdgeMouseEnter: re,
		onEdgeMouseMove: ae,
		onEdgeMouseLeave: ie,
		reconnectRadius: ln,
		defaultMarkerColor: Qt,
		noDragClassName: un,
		noWheelClassName: dn,
		noPanClassName: fn,
		rfId: vn,
		disableKeyboardA11y: hn,
		nodeExtent: R,
		viewport: kt,
		onViewportChange: Ue,
		nodesDraggable: V
	}), a[195] = gn, a[196] = _, a[197] = v, a[198] = b, a[199] = jt, a[200] = Qt, a[201] = Wt, a[202] = Mt, a[203] = hn, a[204] = D, a[205] = Kt, a[206] = Gt, a[207] = Rt, a[208] = un, a[209] = fn, a[210] = dn, a[211] = R, a[212] = ee, a[213] = V, a[214] = X, a[215] = te, a[216] = ne, a[217] = re, a[218] = ie, a[219] = ae, a[220] = le, a[221] = pe, a[222] = me, a[223] = he, a[224] = ye, a[225] = be, a[226] = xe, a[227] = we, a[228] = Te, a[229] = Ee, a[230] = De, a[231] = Oe, a[232] = ke, a[233] = je, a[234] = Me, a[235] = Ne, a[236] = Le, a[237] = Ve, a[238] = He, a[239] = Ue, a[240] = Vt, a[241] = Lt, a[242] = sn, a[243] = nn, a[244] = an, a[245] = rn, a[246] = cn, a[247] = Zt, a[248] = ln, a[249] = vn, a[250] = Nt, a[251] = Ft, a[252] = Pt, a[253] = qt, a[254] = kt, a[255] = zt, a[256] = on, a[257] = tn, a[258] = en, a[259] = wn) : wn = a[259];
	let Tn;
	a[260] === Fe ? Tn = a[261] : (Tn = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Jt, { onSelectionChange: Fe }), a[260] = Fe, a[261] = Tn);
	let En;
	a[262] !== s || a[263] !== We ? (En = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bt, {
		proOptions: We,
		position: s
	}), a[262] = s, a[263] = We, a[264] = En) : En = a[264];
	let Dn;
	a[265] !== hn || a[266] !== vn ? (Dn = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(It, {
		rfId: vn,
		disableKeyboardA11y: hn
	}), a[265] = hn, a[266] = vn, a[267] = Dn) : Dn = a[267];
	let On;
	a[268] !== f || a[269] !== O || a[270] !== j || a[271] !== M || a[272] !== P || a[273] !== Kt || a[274] !== Gt || a[275] !== R || a[276] !== Ht || a[277] !== z || a[278] !== Cn || a[279] !== wn || a[280] !== Tn || a[281] !== En || a[282] !== Dn || a[283] !== At || a[284] !== _n ? (On = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ma, {
		nodes: z,
		edges: O,
		width: At,
		height: P,
		fitView: j,
		fitViewOptions: M,
		minZoom: Gt,
		maxZoom: Kt,
		nodeOrigin: Ht,
		nodeExtent: R,
		zIndexMode: _n,
		children: [
			Cn,
			wn,
			Tn,
			f,
			En,
			Dn
		]
	}), a[268] = f, a[269] = O, a[270] = j, a[271] = M, a[272] = P, a[273] = Kt, a[274] = Gt, a[275] = R, a[276] = Ht, a[277] = z, a[278] = Cn, a[279] = wn, a[280] = Tn, a[281] = En, a[282] = Dn, a[283] = At, a[284] = _n, a[285] = On) : On = a[285];
	let kn;
	return a[286] !== F || a[287] !== i || a[288] !== Ge || a[289] !== xn || a[290] !== Sn || a[291] !== On || a[292] !== bn ? (kn = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`div`, {
		"data-testid": `rf__wrapper`,
		...Ge,
		onScroll: bn,
		style: xn,
		ref: i,
		className: Sn,
		id: F,
		role: `application`,
		children: On
	}), a[286] = F, a[287] = i, a[288] = Ge, a[289] = xn, a[290] = Sn, a[291] = On, a[292] = bn, a[293] = kn) : kn = a[293], kn;
}
var _a = pn(ga);
function ba(t) {
	let n = (0, import_dist.c)(4), { children: r } = t, i = Q(xa), a, o;
	if (n[0] !== r || n[1] !== i) {
		o = Symbol.for(`react.early_return_sentinel`);
		bb0: {
			let e = i?.querySelector(`.react-flow__viewport-portal`);
			if (!e) {
				o = null;
				break bb0;
			}
			a = (0, import_react_dom.createPortal)(r, e);
		}
		n[0] = r, n[1] = i, n[2] = a, n[3] = o;
	} else a = n[2], o = n[3];
	return o === Symbol.for(`react.early_return_sentinel`) ? a : o;
}
function xa(e) {
	return e.domNode;
}
function Ca() {
	let t = (0, import_dist.c)(4), { transform: n } = wt(), [r, i, a] = n, o;
	return t[0] !== r || t[1] !== i || t[2] !== a ? (o = {
		x: r,
		y: i,
		zoom: a
	}, t[0] = r, t[1] = i, t[2] = a, t[3] = o) : o = t[3], o;
}
errorMessages.error014();
function Ia(n) {
	let r = (0, import_dist.c)(7), { dimensions: i, lineWidth: a, variant: o, className: s } = n, c = `M${i[0] / 2} 0 V${i[1]} M0 ${i[1] / 2} H${i[0]}`, l;
	r[0] !== s || r[1] !== o ? (l = cc([
		`react-flow__background-pattern`,
		o,
		s
	]), r[0] = s, r[1] = o, r[2] = l) : l = r[2];
	let u;
	return r[3] !== a || r[4] !== c || r[5] !== l ? (u = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`path`, {
		strokeWidth: a,
		d: c,
		className: l
	}), r[3] = a, r[4] = c, r[5] = l, r[6] = u) : u = r[6], u;
}
function La(n) {
	let r = (0, import_dist.c)(5), { radius: i, className: a } = n, o;
	r[0] === a ? o = r[1] : (o = cc([
		`react-flow__background-pattern`,
		`dots`,
		a
	]), r[0] = a, r[1] = o);
	let s;
	return r[2] !== i || r[3] !== o ? (s = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`circle`, {
		cx: i,
		cy: i,
		r: i,
		className: o
	}), r[2] = i, r[3] = o, r[4] = s) : s = r[4], s;
}
var za = {
	dots: 1,
	lines: 1,
	cross: 6
};
function Ba(n) {
	let r = (0, import_dist.c)(42), { id: i, variant: a, gap: o, size: s, lineWidth: c, offset: l, color: u, bgColor: d, style: f, className: p, patternClassName: m } = n, h = a === void 0 ? `dots` : a, g = o === void 0 ? 20 : o, _ = c === void 0 ? 1 : c, v = l === void 0 ? 0 : l, y = (0, import_react.useRef)(null), b = `pattern-${Q(Ha)}`, x = wt(Va), S = s || za[h], C = h === `dots`, w = h === `cross`, T;
	r[0] === g ? T = r[1] : (T = Array.isArray(g) ? g : [g, g], r[0] = g, r[1] = T);
	let E = T, D = E[0] * x[2] || 1, O = E[1] * x[2] || 1, k;
	r[2] !== D || r[3] !== O ? (k = [D, O], r[2] = D, r[3] = O, r[4] = k) : k = r[4];
	let A = k, j = S * x[2], M;
	r[5] === v ? M = r[6] : (M = Array.isArray(v) ? v : [v, v], r[5] = v, r[6] = M);
	let N = M, P;
	r[7] !== w || r[8] !== A || r[9] !== j ? (P = w ? [j, j] : A, r[7] = w, r[8] = A, r[9] = j, r[10] = P) : P = r[10];
	let F = P, I = N[0] * x[2] + F[0] / 2, L = N[1] * x[2] + F[1] / 2, R;
	r[11] !== I || r[12] !== L ? (R = [I, L], r[11] = I, r[12] = L, r[13] = R) : R = r[13];
	let ee = R, z = `${b}${i || ``}`, B;
	r[14] === p ? B = r[15] : (B = cc([`react-flow__background`, p]), r[14] = p, r[15] = B);
	let V;
	r[16] !== d || r[17] !== u || r[18] !== f ? (V = {
		...f,
		...Pn,
		"--xy-background-color-props": d,
		"--xy-background-pattern-color-props": u
	}, r[16] = d, r[17] = u, r[18] = f, r[19] = V) : V = r[19];
	let H = V, U = x[0] % A[0], W = x[1] % A[1], G = `translate(-${ee[0]},-${ee[1]})`, K;
	r[20] !== C || r[21] !== _ || r[22] !== m || r[23] !== F || r[24] !== j || r[25] !== h ? (K = C ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(La, {
		radius: j / 2,
		className: m
	}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ia, {
		dimensions: F,
		lineWidth: _,
		variant: h,
		className: m
	}), r[20] = C, r[21] = _, r[22] = m, r[23] = F, r[24] = j, r[25] = h, r[26] = K) : K = r[26];
	let q;
	r[27] !== z || r[28] !== A[0] || r[29] !== A[1] || r[30] !== U || r[31] !== W || r[32] !== G || r[33] !== K ? (q = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`pattern`, {
		id: z,
		x: U,
		y: W,
		width: A[0],
		height: A[1],
		patternUnits: `userSpaceOnUse`,
		patternTransform: G,
		children: K
	}), r[27] = z, r[28] = A[0], r[29] = A[1], r[30] = U, r[31] = W, r[32] = G, r[33] = K, r[34] = q) : q = r[34];
	let J = `url(#${z})`, Y;
	r[35] === J ? Y = r[36] : (Y = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`rect`, {
		x: `0`,
		y: `0`,
		width: `100%`,
		height: `100%`,
		fill: J
	}), r[35] = J, r[36] = Y);
	let X;
	return r[37] !== B || r[38] !== H || r[39] !== q || r[40] !== Y ? (X = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(`svg`, {
		className: B,
		style: H,
		ref: y,
		"data-testid": `rf__background`,
		children: [q, Y]
	}), r[37] = B, r[38] = H, r[39] = q, r[40] = Y, r[41] = X) : X = r[41], X;
}
function Va(e) {
	return e.transform;
}
function Ha(e) {
	return e.rfId;
}
Ba.displayName = `Background`;
var Ua = (0, import_react.memo)(Ba);
function Wa() {
	let t = (0, import_dist.c)(1), n;
	return t[0] === Symbol.for(`react.memo_cache_sentinel`) ? (n = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`svg`, {
		xmlns: `http://www.w3.org/2000/svg`,
		viewBox: `0 0 32 32`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`path`, { d: `M32 18.133H18.133V32h-4.266V18.133H0v-4.266h13.867V0h4.266v13.867H32z` })
	}), t[0] = n) : n = t[0], n;
}
function Ga() {
	let t = (0, import_dist.c)(1), n;
	return t[0] === Symbol.for(`react.memo_cache_sentinel`) ? (n = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`svg`, {
		xmlns: `http://www.w3.org/2000/svg`,
		viewBox: `0 0 32 5`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`path`, { d: `M0 0h32v4.2H0z` })
	}), t[0] = n) : n = t[0], n;
}
function Ka() {
	let t = (0, import_dist.c)(1), n;
	return t[0] === Symbol.for(`react.memo_cache_sentinel`) ? (n = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`svg`, {
		xmlns: `http://www.w3.org/2000/svg`,
		viewBox: `0 0 32 30`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`path`, { d: `M3.692 4.63c0-.53.4-.938.939-.938h5.215V0H4.708C2.13 0 0 2.054 0 4.63v5.216h3.692V4.631zM27.354 0h-5.2v3.692h5.17c.53 0 .984.4.984.939v5.215H32V4.631A4.624 4.624 0 0027.354 0zm.954 24.83c0 .532-.4.94-.939.94h-5.215v3.768h5.215c2.577 0 4.631-2.13 4.631-4.707v-5.139h-3.692v5.139zm-23.677.94c-.531 0-.939-.4-.939-.94v-5.138H0v5.139c0 2.577 2.13 4.707 4.708 4.707h5.138V25.77H4.631z` })
	}), t[0] = n) : n = t[0], n;
}
function qa() {
	let t = (0, import_dist.c)(1), n;
	return t[0] === Symbol.for(`react.memo_cache_sentinel`) ? (n = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`svg`, {
		xmlns: `http://www.w3.org/2000/svg`,
		viewBox: `0 0 25 32`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`path`, { d: `M21.333 10.667H19.81V7.619C19.81 3.429 16.38 0 12.19 0 8 0 4.571 3.429 4.571 7.619v3.048H3.048A3.056 3.056 0 000 13.714v15.238A3.056 3.056 0 003.048 32h18.285a3.056 3.056 0 003.048-3.048V13.714a3.056 3.056 0 00-3.048-3.047zM12.19 24.533a3.056 3.056 0 01-3.047-3.047 3.056 3.056 0 013.047-3.048 3.056 3.056 0 013.048 3.048 3.056 3.056 0 01-3.048 3.047zm4.724-13.866H7.467V7.619c0-2.59 2.133-4.724 4.723-4.724 2.591 0 4.724 2.133 4.724 4.724v3.048z` })
	}), t[0] = n) : n = t[0], n;
}
function Ja() {
	let t = (0, import_dist.c)(1), n;
	return t[0] === Symbol.for(`react.memo_cache_sentinel`) ? (n = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`svg`, {
		xmlns: `http://www.w3.org/2000/svg`,
		viewBox: `0 0 25 32`,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`path`, { d: `M21.333 10.667H19.81V7.619C19.81 3.429 16.38 0 12.19 0c-4.114 1.828-1.37 2.133.305 2.438 1.676.305 4.42 2.59 4.42 5.181v3.048H3.047A3.056 3.056 0 000 13.714v15.238A3.056 3.056 0 003.048 32h18.285a3.056 3.056 0 003.048-3.048V13.714a3.056 3.056 0 00-3.048-3.047zM12.19 24.533a3.056 3.056 0 01-3.047-3.047 3.056 3.056 0 013.047-3.048 3.056 3.056 0 013.048 3.048 3.056 3.056 0 01-3.048 3.047z` })
	}), t[0] = n) : n = t[0], n;
}
function Ya(n) {
	let r = (0, import_dist.c)(10), i, a, o;
	r[0] === n ? (i = r[1], a = r[2], o = r[3]) : ({children: i, className: a, ...o} = n, r[0] = n, r[1] = i, r[2] = a, r[3] = o);
	let s;
	r[4] === a ? s = r[5] : (s = cc([`react-flow__controls-button`, a]), r[4] = a, r[5] = s);
	let c;
	return r[6] !== i || r[7] !== o || r[8] !== s ? (c = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`button`, {
		type: `button`,
		className: s,
		...o,
		children: i
	}), r[6] = i, r[7] = o, r[8] = s, r[9] = c) : c = r[9], c;
}
function Xa(n) {
	let r = (0, import_dist.c)(46), { style: i, showZoom: a, showFitView: o, showInteractive: s, fitViewOptions: c, onZoomIn: l, onZoomOut: u, onFitView: d, onInteractiveChange: f, className: p, children: m, position: h, orientation: g, "aria-label": _ } = n, v = a === void 0 || a, y = o === void 0 || o, b = s === void 0 || s, x = h === void 0 ? `bottom-left` : h, S = g === void 0 ? `vertical` : g, { optionsStore: C } = $(), w = Q(no), T = Q(to), E = Q(eo), D = Q($a), O = Q(Qa), k = Q(Za), A = w || T || E, j;
	r[0] === D ? j = r[1] : (j = (e) => e.transform[2] <= D, r[0] = D, r[1] = j);
	let M = wt(j), N;
	r[2] === O ? N = r[3] : (N = (e) => e.transform[2] >= O, r[2] = O, r[3] = N);
	let P = wt(N), { zoomIn: F, zoomOut: I, fitView: L } = Sn(), R;
	r[4] !== l || r[5] !== F ? (R = () => {
		F(), l?.();
	}, r[4] = l, r[5] = F, r[6] = R) : R = r[6];
	let ee = R, z;
	r[7] !== u || r[8] !== I ? (z = () => {
		I(), u?.();
	}, r[7] = u, r[8] = I, r[9] = z) : z = r[9];
	let B = z, V;
	r[10] !== L || r[11] !== c || r[12] !== d ? (V = () => {
		L(c), d?.();
	}, r[10] = L, r[11] = c, r[12] = d, r[13] = V) : V = r[13];
	let H = V, U;
	r[14] !== A || r[15] !== f || r[16] !== C ? (U = () => {
		C.setState({
			nodesDraggable: !A,
			nodesConnectable: !A,
			elementsSelectable: !A
		}), f?.(!A);
	}, r[14] = A, r[15] = f, r[16] = C, r[17] = U) : U = r[17];
	let W = U, G = S === `horizontal` ? `horizontal` : `vertical`, K;
	r[18] !== p || r[19] !== G ? (K = cc([
		`react-flow__controls`,
		G,
		p
	]), r[18] = p, r[19] = G, r[20] = K) : K = r[20];
	let q = _ ?? k[`controls.ariaLabel`], J;
	r[21] !== k || r[22] !== P || r[23] !== M || r[24] !== ee || r[25] !== B || r[26] !== v ? (J = v && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ya, {
		onClick: ee,
		className: `react-flow__controls-zoomin`,
		title: k[`controls.zoomIn.ariaLabel`],
		"aria-label": k[`controls.zoomIn.ariaLabel`],
		disabled: P,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wa, {})
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ya, {
		onClick: B,
		className: `react-flow__controls-zoomout`,
		title: k[`controls.zoomOut.ariaLabel`],
		"aria-label": k[`controls.zoomOut.ariaLabel`],
		disabled: M,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ga, {})
	})] }), r[21] = k, r[22] = P, r[23] = M, r[24] = ee, r[25] = B, r[26] = v, r[27] = J) : J = r[27];
	let Y;
	r[28] !== k || r[29] !== H || r[30] !== y ? (Y = y && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ya, {
		className: `react-flow__controls-fitview`,
		onClick: H,
		title: k[`controls.fitView.ariaLabel`],
		"aria-label": k[`controls.fitView.ariaLabel`],
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ka, {})
	}), r[28] = k, r[29] = H, r[30] = y, r[31] = Y) : Y = r[31];
	let X;
	r[32] !== k || r[33] !== A || r[34] !== W || r[35] !== b ? (X = b && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ya, {
		className: `react-flow__controls-interactive`,
		onClick: W,
		title: k[`controls.interactive.ariaLabel`],
		"aria-label": k[`controls.interactive.ariaLabel`],
		children: (0, import_jsx_runtime.jsx)(A ? Ja : qa, {})
	}), r[32] = k, r[33] = A, r[34] = W, r[35] = b, r[36] = X) : X = r[36];
	let te;
	return r[37] !== m || r[38] !== x || r[39] !== i || r[40] !== K || r[41] !== q || r[42] !== J || r[43] !== Y || r[44] !== X ? (te = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Rt, {
		className: K,
		position: x,
		style: i,
		"data-testid": `rf__controls`,
		"aria-label": q,
		children: [
			J,
			Y,
			X,
			m
		]
	}), r[37] = m, r[38] = x, r[39] = i, r[40] = K, r[41] = q, r[42] = J, r[43] = Y, r[44] = X, r[45] = te) : te = r[45], te;
}
function Za(e) {
	return e.ariaLabelConfig;
}
function Qa(e) {
	return e.maxZoom;
}
function $a(e) {
	return e.minZoom;
}
function eo(e) {
	return e.elementsSelectable;
}
function to(e) {
	return e.nodesConnectable;
}
function no(e) {
	return e.nodesDraggable;
}
Xa.displayName = `Controls`;
(0, import_react.memo)(Xa);
function io(n) {
	let r = (0, import_dist.c)(22), { id: i, x: a, y: o, width: s, height: c, style: l, color: u, strokeColor: d, strokeWidth: f, className: p, borderRadius: m, shapeRendering: h, selected: g, onClick: _ } = n, v;
	r[0] === l ? v = r[1] : (v = l || {}, r[0] = l, r[1] = v);
	let { background: y, backgroundColor: b } = v, x = u || y || b, S;
	r[2] !== p || r[3] !== g ? (S = cc([
		`react-flow__minimap-node`,
		{ selected: g },
		p
	]), r[2] = p, r[3] = g, r[4] = S) : S = r[4];
	let C;
	r[5] !== x || r[6] !== d || r[7] !== f ? (C = {
		fill: x,
		stroke: d,
		strokeWidth: f
	}, r[5] = x, r[6] = d, r[7] = f, r[8] = C) : C = r[8];
	let w;
	r[9] !== i || r[10] !== _ ? (w = _ ? (e) => _(e, i) : void 0, r[9] = i, r[10] = _, r[11] = w) : w = r[11];
	let T;
	return r[12] !== m || r[13] !== c || r[14] !== h || r[15] !== S || r[16] !== C || r[17] !== w || r[18] !== s || r[19] !== a || r[20] !== o ? (T = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`rect`, {
		className: S,
		x: a,
		y: o,
		rx: m,
		ry: m,
		width: s,
		height: c,
		style: C,
		shapeRendering: h,
		onClick: w
	}), r[12] = m, r[13] = c, r[14] = h, r[15] = S, r[16] = C, r[17] = w, r[18] = s, r[19] = a, r[20] = o, r[21] = T) : T = r[21], T;
}
var ao = (0, import_react.memo)(io);
var oo = (e) => e.nodes.map((e) => e.id);
var so = (e) => e instanceof Function ? e : () => e;
function co(t) {
	let n = (0, import_dist.c)(25), { nodeStrokeColor: r, nodeColor: i, nodeClassName: a, nodeBorderRadius: o, nodeStrokeWidth: s, nodeComponent: c, onClick: l } = t, u = a === void 0 ? `` : a, d = o === void 0 ? 5 : o, f = c === void 0 ? ao : c, p = Et(xt(oo)), m;
	n[0] === i ? m = n[1] : (m = so(i), n[0] = i, n[1] = m);
	let h = m, g;
	n[2] === r ? g = n[3] : (g = so(r), n[2] = r, n[3] = g);
	let _ = g, v;
	n[4] === u ? v = n[5] : (v = so(u), n[4] = u, n[5] = v);
	let y = v, b = typeof window > `u` || `chrome` in window && window.chrome ? `crispEdges` : `geometricPrecision`, x;
	if (n[6] !== f || n[7] !== d || n[8] !== y || n[9] !== h || n[10] !== p || n[11] !== _ || n[12] !== s || n[13] !== l) {
		let e;
		n[15] !== f || n[16] !== d || n[17] !== y || n[18] !== h || n[19] !== _ || n[20] !== s || n[21] !== l ? (e = (e) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(uo, {
			id: e,
			nodeColorFunc: h,
			nodeStrokeColorFunc: _,
			nodeClassNameFunc: y,
			nodeBorderRadius: d,
			nodeStrokeWidth: s,
			NodeComponent: f,
			onClick: l,
			shapeRendering: b
		}, e), n[15] = f, n[16] = d, n[17] = y, n[18] = h, n[19] = _, n[20] = s, n[21] = l, n[22] = e) : e = n[22], x = p.map(e), n[6] = f, n[7] = d, n[8] = y, n[9] = h, n[10] = p, n[11] = _, n[12] = s, n[13] = l, n[14] = x;
	} else x = n[14];
	let S;
	return n[23] === x ? S = n[24] : (S = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: x }), n[23] = x, n[24] = S), S;
}
function lo(t) {
	let n = (0, import_dist.c)(27), { id: r, nodeColorFunc: i, nodeStrokeColorFunc: a, nodeClassNameFunc: o, nodeBorderRadius: s, nodeStrokeWidth: c, shapeRendering: l, NodeComponent: u, onClick: d } = t, f = Pr(r);
	if (!f || f.hidden) return null;
	let p;
	n[0] === f ? p = n[1] : (p = getNodeDimensions(f), n[0] = f, n[1] = p);
	let { width: m, height: h } = p;
	if (m === 0 || h === 0) return null;
	let g = f.internals.userNode, { x: _, y: v } = f.internals.positionAbsolute, y = g.style, b = !!g.selected, x;
	n[2] !== g || n[3] !== o ? (x = o(g), n[2] = g, n[3] = o, n[4] = x) : x = n[4];
	let S;
	n[5] !== g || n[6] !== i ? (S = i(g), n[5] = g, n[6] = i, n[7] = S) : S = n[7];
	let C;
	n[8] !== g || n[9] !== a ? (C = a(g), n[8] = g, n[9] = a, n[10] = C) : C = n[10];
	let w;
	return n[11] !== u || n[12] !== h || n[13] !== g.id || n[14] !== g.style || n[15] !== s || n[16] !== c || n[17] !== d || n[18] !== l || n[19] !== b || n[20] !== x || n[21] !== S || n[22] !== C || n[23] !== m || n[24] !== _ || n[25] !== v ? (w = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(u, {
		x: _,
		y: v,
		width: m,
		height: h,
		style: y,
		selected: b,
		className: x,
		color: S,
		borderRadius: s,
		strokeColor: C,
		strokeWidth: c,
		shapeRendering: l,
		onClick: d,
		id: g.id
	}), n[11] = u, n[12] = h, n[13] = g.id, n[14] = g.style, n[15] = s, n[16] = c, n[17] = d, n[18] = l, n[19] = b, n[20] = x, n[21] = S, n[22] = C, n[23] = m, n[24] = _, n[25] = v, n[26] = w) : w = n[26], w;
}
var uo = (0, import_react.memo)(lo);
var fo = (0, import_react.memo)(co);
var po = (e) => !e.hidden;
var mo = ({ transform: e, width: t, height: n }) => ({
	transform: e,
	width: t,
	height: n
});
var ho = (e, t) => {
	let n = {
		x: -t.transform[0] / t.transform[2],
		y: -t.transform[1] / t.transform[2],
		width: t.width / t.transform[2],
		height: t.height / t.transform[2]
	}, r = !1;
	for (let t of e.nodeLookup.values()) if (!t.hidden) {
		r = !0;
		break;
	}
	return {
		viewBB: n,
		boundingRect: r ? getBoundsOfRects(getInternalNodesBounds(e.nodeLookup, { filter: po }), n) : n,
		flowWidth: t.width,
		flowHeight: t.height
	};
};
var go = (e, t) => e.x === t.x && e.y === t.y && e.width === t.width && e.height === t.height;
var _o = (e, t) => go(e.viewBB, t.viewBB) && go(e.boundingRect, t.boundingRect) && e.flowWidth === t.flowWidth && e.flowHeight === t.flowHeight;
function vo(n) {
	let r = (0, import_dist.c)(64), { style: i, className: a, nodeStrokeColor: o, nodeColor: s, nodeClassName: c, nodeBorderRadius: l, nodeStrokeWidth: u, nodeComponent: d, bgColor: f, maskColor: p, maskStrokeColor: m, maskStrokeWidth: h, position: g, onClick: _, onNodeClick: v, pannable: y, zoomable: b, ariaLabel: x, inversePan: C, zoomStep: w, offsetScale: T } = n, E = c === void 0 ? `` : c, D = l === void 0 ? 5 : l, O = g === void 0 ? `bottom-right` : g, k = y !== void 0 && y, A = b !== void 0 && b, j = w === void 0 ? 1 : w, M = T === void 0 ? 5 : T, { optionsStore: N, viewportStore: P, nodesStore: F } = $(), I = (0, import_react.useRef)(null), L = Q(So), R = Q(xo), ee = Q(bo), z = Q(yo), B = wt(xt(mo)), V;
	r[0] === B ? V = r[1] : (V = (e) => ho(e, B), r[0] = B, r[1] = V);
	let { viewBB: H, boundingRect: U, flowWidth: W, flowHeight: G } = Et(kt(V, _o)), K = i?.width ?? 200, q = i?.height ?? 150, J = U.width / K, Y = U.height / q, X = Math.max(J, Y), te = X * K, ne = X * q, re = M * X, ie = U.x - (te - U.width) / 2 - re, ae = U.y - (ne - U.height) / 2 - re, oe = te + re * 2, se = ne + re * 2, ce = `react-flow__minimap-desc-${L}`, le = (0, import_react.useRef)(), ue = (0, import_react.useRef)(X), de, fe;
	r[2] === X ? (de = r[3], fe = r[4]) : (fe = () => {
		ue.current = X;
	}, de = [X], r[2] = X, r[3] = de, r[4] = fe), mn(fe, de);
	let pe;
	r[5] !== N || r[6] !== P ? (pe = () => {
		let e = N.getState().panZoom;
		if (I.current && e) return le.current = XYMinimap({
			domNode: I.current,
			panZoom: e,
			getTransform: () => P.getState().transform,
			getViewScale: () => ue.current
		}), () => {
			le.current?.destroy();
		};
	}, r[5] = N, r[6] = P, r[7] = pe) : pe = r[7];
	let me;
	r[8] !== N || r[9] !== R || r[10] !== P ? (me = [
		R,
		N,
		P
	], r[8] = N, r[9] = R, r[10] = P, r[11] = me) : me = r[11], (0, import_react.useEffect)(pe, me);
	let he, ge;
	r[12] !== G || r[13] !== W || r[14] !== C || r[15] !== k || r[16] !== ee || r[17] !== j || r[18] !== A ? (he = () => {
		le.current?.update({
			translateExtent: ee,
			width: W,
			height: G,
			inversePan: C,
			pannable: k,
			zoomStep: j,
			zoomable: A
		});
	}, ge = [
		k,
		A,
		C,
		j,
		ee,
		W,
		G
	], r[12] = G, r[13] = W, r[14] = C, r[15] = k, r[16] = ee, r[17] = j, r[18] = A, r[19] = he, r[20] = ge) : (he = r[19], ge = r[20]), (0, import_react.useEffect)(he, ge);
	let _e;
	r[21] === _ ? _e = r[22] : (_e = _ ? (e) => {
		let [t, n] = le.current?.pointer(e) || [0, 0];
		_(e, {
			x: t,
			y: n
		});
	} : void 0, r[21] = _, r[22] = _e);
	let ve = _e, ye;
	r[23] !== F || r[24] !== v ? (ye = (e, t) => {
		let n = F.getState().nodeLookup.get(t);
		n && v && v(e, n.internals.userNode);
	}, r[23] = F, r[24] = v, r[25] = ye) : ye = r[25];
	let be = v ? ye : void 0, xe = x ?? z[`minimap.ariaLabel`], Se = typeof f == `string` ? f : void 0, Ce = typeof p == `string` ? p : void 0, we = typeof m == `string` ? m : void 0, Te = typeof h == `number` ? h * X : void 0, Ee = typeof s == `string` ? s : void 0, De = typeof o == `string` ? o : void 0, Oe = typeof u == `number` ? u : void 0, ke;
	r[26] !== i || r[27] !== Se || r[28] !== Ce || r[29] !== we || r[30] !== Te || r[31] !== Ee || r[32] !== De || r[33] !== Oe ? (ke = {
		...i,
		"--xy-minimap-background-color-props": Se,
		"--xy-minimap-mask-background-color-props": Ce,
		"--xy-minimap-mask-stroke-color-props": we,
		"--xy-minimap-mask-stroke-width-props": Te,
		"--xy-minimap-node-background-color-props": Ee,
		"--xy-minimap-node-stroke-color-props": De,
		"--xy-minimap-node-stroke-width-props": Oe
	}, r[26] = i, r[27] = Se, r[28] = Ce, r[29] = we, r[30] = Te, r[31] = Ee, r[32] = De, r[33] = Oe, r[34] = ke) : ke = r[34];
	let Ae = ke, je;
	r[35] === a ? je = r[36] : (je = cc([`react-flow__minimap`, a]), r[35] = a, r[36] = je);
	let Me = `${ie} ${ae} ${oe} ${se}`, Ne;
	r[37] !== xe || r[38] !== ce ? (Ne = xe && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`title`, {
		id: ce,
		children: xe
	}), r[37] = xe, r[38] = ce, r[39] = Ne) : Ne = r[39];
	let Pe = v ? be : void 0, Fe;
	r[40] !== D || r[41] !== E || r[42] !== s || r[43] !== d || r[44] !== o || r[45] !== u || r[46] !== Pe ? (Fe = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(fo, {
		onClick: Pe,
		nodeColor: s,
		nodeStrokeColor: o,
		nodeBorderRadius: D,
		nodeClassName: E,
		nodeStrokeWidth: u,
		nodeComponent: d
	}), r[40] = D, r[41] = E, r[42] = s, r[43] = d, r[44] = o, r[45] = u, r[46] = Pe, r[47] = Fe) : Fe = r[47];
	let Ie = `M${ie - re},${ae - re}h${oe + re * 2}v${se + re * 2}h${-oe - re * 2}z
        M${H.x},${H.y}h${H.width}v${H.height}h${-H.width}z`, Le;
	r[48] === Ie ? Le = r[49] : (Le = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`path`, {
		className: `react-flow__minimap-mask`,
		d: Ie,
		fillRule: `evenodd`,
		pointerEvents: `none`
	}), r[48] = Ie, r[49] = Le);
	let Re;
	r[50] !== q || r[51] !== K || r[52] !== ce || r[53] !== ve || r[54] !== Me || r[55] !== Ne || r[56] !== Fe || r[57] !== Le ? (Re = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(`svg`, {
		width: K,
		height: q,
		viewBox: Me,
		className: `react-flow__minimap-svg`,
		role: `img`,
		"aria-labelledby": ce,
		ref: I,
		onClick: ve,
		children: [
			Ne,
			Fe,
			Le
		]
	}), r[50] = q, r[51] = K, r[52] = ce, r[53] = ve, r[54] = Me, r[55] = Ne, r[56] = Fe, r[57] = Le, r[58] = Re) : Re = r[58];
	let ze;
	return r[59] !== O || r[60] !== Ae || r[61] !== je || r[62] !== Re ? (ze = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Rt, {
		position: O,
		style: Ae,
		className: je,
		"data-testid": `rf__minimap`,
		children: Re
	}), r[59] = O, r[60] = Ae, r[61] = je, r[62] = Re, r[63] = ze) : ze = r[63], ze;
}
function yo(e) {
	return e.ariaLabelConfig;
}
function bo(e) {
	return e.translateExtent;
}
function xo(e) {
	return e.panZoom;
}
function So(e) {
	return e.rfId;
}
vo.displayName = `MiniMap`;
var Co = (0, import_react.memo)(vo);
var wo = {
	[ResizeControlVariant.Line]: `right`,
	[ResizeControlVariant.Handle]: `bottom-right`
};
function To(n) {
	let r = (0, import_dist.c)(37), { nodeId: i, position: a, variant: o, className: s, style: c, children: l, color: u, minWidth: d, minHeight: f, maxWidth: p, maxHeight: m, keepAspectRatio: h, resizeDirection: g, autoScale: v, shouldResize: y, onResizeStart: b, onResize: x, onResizeEnd: S } = n, C = o === void 0 ? ResizeControlVariant.Handle : o, T = c === void 0 ? void 0 : c, E = d === void 0 ? 10 : d, D = f === void 0 ? 10 : f, O = p === void 0 ? Number.MAX_VALUE : p, k = m === void 0 ? Number.MAX_VALUE : m, A = h !== void 0 && h, j = v === void 0 || v, M = nr(), N = typeof i == `string` ? i : M, { optionsStore: P, viewportStore: F, nodesStore: I } = $(), L = (0, import_react.useRef)(null), R = C === ResizeControlVariant.Handle, ee;
	r[0] !== j || r[1] !== R ? (ee = (e) => R && j ? `${Math.max(1 / e.transform[2], 1)}` : void 0, r[0] = j, r[1] = R, r[2] = ee) : ee = r[2];
	let z = wt(ee), V = (0, import_react.useRef)(null), H = a ?? wo[C], U, W;
	r[3] !== H || r[4] !== N || r[5] !== A || r[6] !== k || r[7] !== O || r[8] !== D || r[9] !== E || r[10] !== I || r[11] !== x || r[12] !== S || r[13] !== b || r[14] !== P || r[15] !== g || r[16] !== y || r[17] !== F ? (U = () => {
		if (L.current && N) return V.current || (V.current = XYResizer({
			domNode: L.current,
			nodeId: N,
			getStoreItems: () => {
				let { nodeLookup: e } = I.getState(), { transform: t } = F.getState(), { snapGrid: n, snapToGrid: r, nodeOrigin: i, domNode: a } = P.getState();
				return {
					nodeLookup: e,
					transform: t,
					snapGrid: n,
					snapToGrid: r,
					nodeOrigin: i,
					paneDomNode: a
				};
			},
			onChange: (e, t) => {
				let { emitNodeChanges: n, nodeOrigin: r } = P.getState(), { nodeLookup: i, parentLookup: a } = I.getState(), o = [], s = {
					x: e.x,
					y: e.y
				}, c = i.get(N);
				if (c && c.expandParent && c.parentId) {
					let t = c.origin ?? r, n = e.width ?? c.measured.width ?? 0, l = e.height ?? c.measured.height ?? 0, d = handleExpandParent([{
						id: c.id,
						parentId: c.parentId,
						rect: {
							width: n,
							height: l,
							...evaluateAbsolutePosition({
								x: e.x ?? c.position.x,
								y: e.y ?? c.position.y
							}, {
								width: n,
								height: l
							}, c.parentId, i, t)
						}
					}], i, a, r);
					o.push(...d), s.x = e.x ? Math.max(t[0] * n, e.x) : void 0, s.y = e.y ? Math.max(t[1] * l, e.y) : void 0;
				}
				if (s.x !== void 0 && s.y !== void 0 && o.push(positionChange(N, s)), e.width !== void 0 && e.height !== void 0) {
					let t = {
						id: N,
						type: `dimensions`,
						resizing: !0,
						setAttributes: g ? g === `horizontal` ? `width` : `height` : !0,
						dimensions: {
							width: e.width,
							height: e.height
						}
					};
					o.push(t);
				}
				for (let e of t) {
					let t = {
						...e,
						type: `position`
					};
					o.push(t);
				}
				n(o);
			},
			onEnd: (e) => {
				let { width: t, height: n } = e, r = {
					id: N,
					type: `dimensions`,
					resizing: !1,
					dimensions: {
						width: t,
						height: n
					}
				};
				P.getState().emitNodeChanges([r]);
			}
		})), V.current.update({
			controlPosition: H,
			boundaries: {
				minWidth: E,
				minHeight: D,
				maxWidth: O,
				maxHeight: k
			},
			keepAspectRatio: A,
			resizeDirection: g,
			onResizeStart: b,
			onResize: x,
			onResizeEnd: S,
			shouldResize: y
		}), () => {
			V.current?.destroy();
		};
	}, W = [
		H,
		E,
		D,
		O,
		k,
		A,
		b,
		x,
		S,
		y,
		N,
		g,
		P,
		I,
		F
	], r[3] = H, r[4] = N, r[5] = A, r[6] = k, r[7] = O, r[8] = D, r[9] = E, r[10] = I, r[11] = x, r[12] = S, r[13] = b, r[14] = P, r[15] = g, r[16] = y, r[17] = F, r[18] = U, r[19] = W) : (U = r[18], W = r[19]), (0, import_react.useEffect)(U, W);
	let G, K;
	if (r[20] !== s || r[21] !== H || r[22] !== R || r[23] !== C) {
		let e = H.split(`-`);
		G = R ? `backgroundColor` : `borderColor`, K = cc([
			`react-flow__resize-control`,
			`nodrag`,
			...e,
			C,
			s
		]), r[20] = s, r[21] = H, r[22] = R, r[23] = C, r[24] = G, r[25] = K;
	} else G = r[24], K = r[25];
	let q;
	r[26] !== u || r[27] !== G ? (q = u && { [G]: u }, r[26] = u, r[27] = G, r[28] = q) : q = r[28];
	let J;
	r[29] !== z || r[30] !== T || r[31] !== q ? (J = {
		...T,
		scale: z,
		...q
	}, r[29] = z, r[30] = T, r[31] = q, r[32] = J) : J = r[32];
	let Y;
	return r[33] !== l || r[34] !== K || r[35] !== J ? (Y = /* @__PURE__ */ (0, import_jsx_runtime.jsx)(`div`, {
		className: K,
		ref: L,
		style: J,
		children: l
	}), r[33] = l, r[34] = K, r[35] = J, r[36] = Y) : Y = r[36], Y;
}
(0, import_react.memo)(To);
// src/app/ui.ts
/** Tiny local (per-tab) UI store: not synced. */
var state = {
	tool: "select",
	editingId: null,
	instruction: null,
	applied: [],
	fullId: null,
	reelOpen: false,
	trayOpen: false,
	runRequests: [],
	runOutcomes: []
};
var subs = /* @__PURE__ */ new Set();
var ui = {
	get: () => state,
	set(patch) {
		state = {
			...state,
			...typeof patch === "function" ? patch(state) : patch
		};
		for (const s of subs) s();
	},
	subscribe(cb) {
		subs.add(cb);
		return () => subs.delete(cb);
	}
};
function useUi(sel) {
	return (0, import_react.useSyncExternalStore)(ui.subscribe, () => sel(state));
}
// node_modules/perfect-freehand/dist/esm/index.mjs
var { PI: e } = Math, t = e + 1e-4, n = .5, r = [1, 1];
function i(e, t, n, r = (e) => e) {
	return e * r(.5 - t * (.5 - n));
}
var { min: a } = Math;
function o$1(e, t, n) {
	let r = a(1, t / n);
	return a(1, e + (a(1, 1 - r) - e) * (r * .275));
}
function s(e) {
	return [-e[0], -e[1]];
}
function c(e, t) {
	return [e[0] + t[0], e[1] + t[1]];
}
function l(e, t, n) {
	return e[0] = t[0] + n[0], e[1] = t[1] + n[1], e;
}
function u(e, t) {
	return [e[0] - t[0], e[1] - t[1]];
}
function d(e, t, n) {
	return e[0] = t[0] - n[0], e[1] = t[1] - n[1], e;
}
function f(e, t) {
	return [e[0] * t, e[1] * t];
}
function p(e, t, n) {
	return e[0] = t[0] * n, e[1] = t[1] * n, e;
}
function m(e, t) {
	return [e[0] / t, e[1] / t];
}
function h(e) {
	return [e[1], -e[0]];
}
function g(e, t) {
	let n = t[0];
	return e[0] = t[1], e[1] = -n, e;
}
function ee(e, t) {
	return e[0] * t[0] + e[1] * t[1];
}
function _(e, t) {
	return e[0] === t[0] && e[1] === t[1];
}
function v(e) {
	return Math.hypot(e[0], e[1]);
}
function y(e, t) {
	let n = e[0] - t[0], r = e[1] - t[1];
	return n * n + r * r;
}
function b(e) {
	return m(e, v(e));
}
function x(e, t) {
	return Math.hypot(e[1] - t[1], e[0] - t[0]);
}
function S(e, t, n) {
	let r = Math.sin(n), i = Math.cos(n), a = e[0] - t[0], o = e[1] - t[1], s = a * i - o * r, c = a * r + o * i;
	return [s + t[0], c + t[1]];
}
function C(e, t, n, r) {
	let i = Math.sin(r), a = Math.cos(r), o = t[0] - n[0], s = t[1] - n[1], c = o * a - s * i, l = o * i + s * a;
	return e[0] = c + n[0], e[1] = l + n[1], e;
}
function w(e, t, n) {
	return c(e, f(u(t, e), n));
}
function te(e, t, n, r) {
	let i = n[0] - t[0], a = n[1] - t[1];
	return e[0] = t[0] + i * r, e[1] = t[1] + a * r, e;
}
function T(e, t, n) {
	return c(e, f(t, n));
}
var E = [0, 0];
var D = [0, 0];
var O = [0, 0];
function k(e, n) {
	let r = T(e, b(h(u(e, c(e, [1, 1])))), -n), i = [], a = 1 / 13;
	for (let n = a; n <= 1; n += a) i.push(S(r, e, t * 2 * n));
	return i;
}
function A(e, n, r) {
	let i = [], a = 1 / r;
	for (let r = a; r <= 1; r += a) i.push(S(n, e, t * r));
	return i;
}
function j(e, t, n) {
	let r = u(t, n), i = f(r, .5), a = f(r, .51);
	return [
		u(e, i),
		u(e, a),
		c(e, a),
		c(e, i)
	];
}
function M(e, n, r, i) {
	let a = [], o = T(e, n, r), s = 1 / i;
	for (let n = s; n < 1; n += s) a.push(S(o, e, t * 3 * n));
	return a;
}
function ne(e, t, n) {
	return [
		c(e, f(t, n)),
		c(e, f(t, n * .99)),
		u(e, f(t, n * .99)),
		u(e, f(t, n))
	];
}
function N(e, t, n) {
	return e === !1 || e === void 0 ? 0 : e === !0 ? Math.max(t, n) : e;
}
function re(e, t, n) {
	return e.slice(0, 10).reduce((e, r) => {
		let i = r.pressure;
		return t && (i = o$1(e, r.distance, n)), (e + i) / 2;
	}, e[0].pressure);
}
function P(e, n = {}) {
	let { size: r = 16, smoothing: a = .5, thinning: f = .5, simulatePressure: m = !0, easing: _ = (e) => e, start: v = {}, end: b = {}, last: x = !1 } = n, { cap: S = !0, easing: w = (e) => e * (2 - e) } = v, { cap: T = !0, easing: P = (e) => --e * e * e + 1 } = b;
	if (e.length === 0 || r <= 0) return [];
	let F = e[e.length - 1].runningLength, I = N(v.taper, r, F), L = N(b.taper, r, F), R = (r * a) ** 2, z = [], B = [], V = re(e, m, r), H = i(r, f, e[e.length - 1].pressure, _), U, W = e[0].vector, G = e[0].point, K = G, q = G, J = K, Y = !1;
	for (let n = 0; n < e.length; n++) {
		let { pressure: a } = e[n], { point: s, vector: h, distance: v, runningLength: b } = e[n], x = n === e.length - 1;
		if (!x && F - b < 3) continue;
		f ? (m && (a = o$1(V, v, r)), H = i(r, f, a, _)) : H = r / 2, U === void 0 && (U = H);
		let S = b < I ? w(b / I) : 1, T = F - b < L ? P((F - b) / L) : 1;
		H = Math.max(.01, H * Math.min(S, T));
		let k = (x ? e[n] : e[n + 1]).vector, A = x ? 1 : ee(h, k), j = ee(h, W) < 0 && !Y, M = A !== null && A < 0;
		if (j || M) {
			g(E, W), p(E, E, H);
			for (let e = 0; e <= 1; e += .07692307692307693) d(D, s, E), C(D, D, s, t * e), q = [D[0], D[1]], z.push(q), l(O, s, E), C(O, O, s, t * -e), J = [O[0], O[1]], B.push(J);
			G = q, K = J, M && (Y = !0);
			continue;
		}
		if (Y = !1, x) {
			g(E, h), p(E, E, H), z.push(u(s, E)), B.push(c(s, E));
			continue;
		}
		te(E, k, h, A), g(E, E), p(E, E, H), d(D, s, E), q = [D[0], D[1]], (n <= 1 || y(G, q) > R) && (z.push(q), G = q), l(O, s, E), J = [O[0], O[1]], (n <= 1 || y(K, J) > R) && (B.push(J), K = J), V = a, W = h;
	}
	let X = [e[0].point[0], e[0].point[1]], Z = e.length > 1 ? [e[e.length - 1].point[0], e[e.length - 1].point[1]] : c(e[0].point, [1, 1]), Q = [], $ = [];
	if (e.length === 1) {
		if (!(I || L) || x) return k(X, U || H);
	} else {
		I || L && e.length === 1 || (S ? Q.push(...A(X, B[0], 13)) : Q.push(...j(X, z[0], B[0])));
		let t = h(s(e[e.length - 1].vector));
		L || I && e.length === 1 ? $.push(Z) : T ? $.push(...M(Z, t, H, 29)) : $.push(...ne(Z, t, H));
	}
	return z.concat($, B.reverse(), Q);
}
var F = [0, 0];
function I(e) {
	return e != null && e >= 0;
}
function L(e, t = {}) {
	let { streamline: i = .5, size: a = 16, last: o = !1 } = t;
	if (e.length === 0) return [];
	let s = .15 + (1 - i) * .85, l = Array.isArray(e[0]) ? e : e.map(({ x: e, y: t, pressure: r = n }) => [
		e,
		t,
		r
	]);
	if (l.length === 2) {
		let e = l[1];
		l = l.slice(0, -1);
		for (let t = 1; t < 5; t++) l.push(w(l[0], e, t / 4));
	}
	l.length === 1 && (l = [...l, [...c(l[0], r), ...l[0].slice(2)]]);
	let u = [{
		point: [l[0][0], l[0][1]],
		pressure: I(l[0][2]) ? l[0][2] : .25,
		vector: [...r],
		distance: 0,
		runningLength: 0
	}], f = !1, p = 0, m = u[0], h = l.length - 1;
	for (let e = 1; e < l.length; e++) {
		let t = o && e === h ? [l[e][0], l[e][1]] : w(m.point, l[e], s);
		if (_(m.point, t)) continue;
		let r = x(t, m.point);
		if (p += r, e < h && !f) {
			if (p < a) continue;
			f = !0;
		}
		d(F, m.point, t), m = {
			point: t,
			pressure: I(l[e][2]) ? l[e][2] : n,
			vector: b(F),
			distance: r,
			runningLength: p
		}, u.push(m);
	}
	return u[0].vector = u[1]?.vector || [0, 0], u;
}
function R(e, t = {}) {
	return P(L(e, t), t);
}
// src/cards/ink.ts
/** perfect-freehand outline of `[x, y, pressure]` points as an SVG path. */
function strokePath(points, size) {
	const outline = R(points, {
		size,
		thinning: .6,
		smoothing: .5,
		streamline: .5,
		simulatePressure: points.every((p) => p[2] === .5)
	});
	if (!outline.length) return "";
	return outline.reduce((acc, [x0, y0], i, arr) => {
		const [x1, y1] = arr[(i + 1) % arr.length];
		acc.push(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
		return acc;
	}, [
		"M",
		...outline[0],
		"Q"
	]).join(" ") + " Z";
}
// src/cards/shell.tsx
function AuthorBadge({ card }) {
	const a = card.author;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
		className: `badge ${a.kind}`,
		title: `${a.kind} ${a.peerId}`,
		children: [a.kind === "agent" ? "◆ " : "", a.name]
	});
}
var CardShell = (0, import_react.memo)(function CardShell(props) {
	const { card, selected } = props;
	const cls = [
		"card",
		`card-${card.type}`,
		`state-${card.state}`,
		card.author.kind === "agent" ? "by-agent" : "",
		selected ? "selected" : "",
		props.className ?? ""
	].join(" ");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cls,
		"data-card-id": card.id,
		"data-card-type": card.type,
		"data-state": card.state,
		style: props.style,
		children: [
			props.header,
			props.children,
			Array.isArray(card.data.ink) && card.data.ink.length > 0 && !card.data.patchOf && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InkLayer, {
				ink: card.data.ink,
				w: card.w,
				h: card.h
			})
		]
	});
});
/** Ripple annotation ink drawn over a card (`data.ink`, card-relative pixels). */
function InkLayer({ ink, w, h, fresh }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
		className: "ink-layer",
		"data-testid": "ink-layer",
		width: w,
		height: h,
		viewBox: `0 0 ${w} ${h}`,
		"aria-hidden": true,
		children: ink.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
			"data-ink-id": s.id,
			className: fresh?.has(s.id) ? "ink-fresh" : void 0,
			d: strokePath(s.points, s.size),
			fill: s.color
		}, s.id))
	});
}
// src/cards/artifact.tsx
/** The only sandbox we ever give artifacts. Never add allow-same-origin. */
var ARTIFACT_SANDBOX = "allow-scripts";
/** True while the card's rect intersects the React Flow viewport. */
function useInViewport(card, margin = 0) {
	return wt((s) => {
		const [tx, ty, z] = s.transform;
		const x0 = card.x * z + tx, y0 = card.y * z + ty;
		const x1 = x0 + card.w * z, y1 = y0 + card.h * z;
		return x1 >= -margin && y1 >= -margin && x0 <= s.width + margin && y0 <= s.height + margin;
	});
}
function ArtifactFrame({ data, title, full }) {
	const html = useBlobText(data.bundle);
	if (html === null) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "placeholder",
		children: "loading bundle…"
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
		className: `artifact-frame nodrag nowheel ${full ? "full" : ""}`,
		title,
		sandbox: ARTIFACT_SANDBOX,
		referrerPolicy: "no-referrer",
		srcDoc: html
	});
}
function Snapshot({ data }) {
	const url = useBlobUrl(data.snapshot);
	if (!data.snapshot) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "artifact-snapshot placeholder",
		"data-snapshot": "none",
		children: [
			data.title,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "off-screen · no snapshot" })
		]
	});
	return url ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
		className: "artifact-snapshot",
		"data-snapshot": "img",
		src: url,
		alt: `${data.title} snapshot`,
		draggable: false
	}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "artifact-snapshot placeholder",
		children: "snapshot…"
	});
}
var ArtifactNode = (0, import_react.memo)(function ArtifactNode({ data, selected }) {
	const c = data.card;
	const ctx = useRoom();
	const d = c.data;
	const live = useInViewport(c);
	const [, tick] = (0, import_react.useState)(0);
	(0, import_react.useEffect)(() => {
		const t = setInterval(() => tick((x) => x + 1), 3e4);
		return () => clearInterval(t);
	}, []);
	const owner = c.author.kind === "agent" ? c.author.ownerPeerId ? nameOf(ctx.presences, c.author.ownerPeerId) ?? c.author.name : c.author.name : c.author.name;
	const done = isDone(c.checks);
	const fork = () => tryRule(ctx, () => ctx.room.create(ctx.me, {
		type: "artifact",
		x: c.x + 40,
		y: c.y + c.h + 40,
		w: c.w,
		h: c.h,
		data: {
			...d,
			title: `${d.title} (fork)`
		}
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardShell, {
		card: c,
		selected,
		header: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "card-head artifact-head",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "title",
					title: d.title,
					children: d.title
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "owner",
					children: owner
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "machine",
					children: d.machine
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "ago",
					children: d.builtAt ? timeAgo(d.builtAt) : ""
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: `checks ${done ? "done" : ""}`,
					"data-testid": "checks",
					children: checksLabel(c.checks)
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "actions",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "nodrag",
							onClick: () => {
								ui.set({ fullId: c.id });
								ctx.setOpen(c.id, true);
							},
							children: "Open full"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "nodrag",
							onClick: fork,
							children: "Fork"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: "nodrag",
							title: "Promote is a stub in v0",
							onClick: () => ctx.toast("Promote: not wired in v0 (stub)"),
							children: "Promote"
						})
					]
				})
			]
		}),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "artifact-body",
			"data-live": live ? "1" : "0",
			children: live ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArtifactFrame, {
				data: d,
				title: d.title
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Snapshot, { data: d })
		})
	});
});
function nameOf(ps, id) {
	return ps.find((p) => p.peerId === id)?.name;
}
// src/model/playback.ts
/** Expected media position (seconds) at local time `nowMs`. */
function expectedPosition(pb, nowMs, clockOffsetMs = 0) {
	if (!pb.playing) return pb.positionSec;
	const elapsed = (nowMs + clockOffsetMs - pb.setAt) / 1e3;
	return Math.max(0, pb.positionSec + Math.max(0, elapsed) * (pb.rate || 1));
}
function youtubeId(url) {
	try {
		const u = new URL(url);
		if (u.hostname === "youtu.be") return u.pathname.slice(1) || null;
		if (/(^|\.)youtube(-nocookie)?\.com$/.test(u.hostname)) {
			if (u.pathname === "/watch") return u.searchParams.get("v");
			const m = u.pathname.match(/^\/(embed|shorts|live)\/([^/?#]+)/);
			if (m) return m[2];
		}
	} catch {}
	return null;
}
/** Only http(s) URLs from the doc are ever used as links/media (doc content is untrusted). */
function safeUrl(url) {
	if (typeof url !== "string") return null;
	try {
		const u = new URL(url);
		return u.protocol === "https:" || u.protocol === "http:" ? u.href : null;
	} catch {
		return null;
	}
}
// src/cards/basic.tsx
function EditableText({ card, field = "text", multiline = true, placeholder }) {
	const ctx = useRoom();
	const editing = useUi((s) => s.editingId === card.id);
	const ref = (0, import_react.useRef)(null);
	const value = String(card.data[field] ?? "");
	(0, import_react.useEffect)(() => {
		if (editing && ref.current) {
			ref.current.focus();
			const n = ref.current.value.length;
			ref.current.setSelectionRange(n, n);
		}
	}, [editing]);
	const commit = (v) => {
		if (v !== value) tryRule(ctx, () => ctx.room.update(ctx.me, card.id, { data: { [field]: v } }));
	};
	if (!editing) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "text-view",
		onDoubleClick: () => ui.set({ editingId: card.id }),
		children: value || /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "placeholder",
			children: placeholder ?? "double-click to edit"
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
		ref,
		className: "text-edit nodrag nowheel",
		defaultValue: value,
		rows: multiline ? void 0 : 1,
		onBlur: (e) => {
			commit(e.currentTarget.value);
			ui.set({ editingId: null });
		},
		onKeyDown: (e) => {
			e.stopPropagation();
			if (e.key === "Escape" || e.key === "Enter" && (e.metaKey || e.ctrlKey || !multiline)) e.currentTarget.blur();
		}
	});
}
var StickyNode = (0, import_react.memo)(function StickyNode({ data, selected }) {
	const c = data.card;
	const d = c.data;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardShell, {
		card: c,
		selected,
		style: { background: d.color ?? (c.type === "sticky" ? "#fff3a6" : "transparent") },
		children: [c.author.kind === "agent" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthorBadge, { card: c }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditableText, { card: c })]
	});
});
var FrameNode = (0, import_react.memo)(function FrameNode({ data, selected }) {
	const c = data.card;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardShell, {
		card: c,
		selected,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "frame-title",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditableText, {
				card: c,
				field: "title",
				multiline: false,
				placeholder: "Frame"
			})
		})
	});
});
var StrokeNode = (0, import_react.memo)(function StrokeNode({ data, selected }) {
	const c = data.card;
	const d = c.data;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: `card card-stroke ${selected ? "selected" : ""}`,
		"data-card-id": c.id,
		"data-card-type": "stroke",
		"data-state": c.state,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
			width: c.w,
			height: c.h,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: strokePath(d.points ?? [], d.size ?? 6),
				fill: d.color ?? "#222"
			})
		})
	});
});
var ImageNode = (0, import_react.memo)(function ImageNode({ data, selected }) {
	const c = data.card;
	const d = c.data;
	const url = useBlobUrl(d.blob);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardShell, {
		card: c,
		selected,
		children: url ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
			src: url,
			alt: d.alt ?? "",
			draggable: false
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "placeholder",
			children: "loading image…"
		})
	});
});
var LinkNode = (0, import_react.memo)(function LinkNode({ data, selected }) {
	const c = data.card;
	const ctx = useRoom();
	const d = c.data;
	const href = safeUrl(d.url);
	const yt = href ? youtubeId(href) : null;
	const watch = () => tryRule(ctx, () => ctx.room.create(ctx.me, {
		type: "video",
		x: c.x + c.w + 30,
		y: c.y,
		data: {
			src: href,
			playback: {
				playing: false,
				positionSec: 0,
				rate: 1,
				setAt: Date.now(),
				setBy: ctx.me.peerId
			}
		}
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardShell, {
		card: c,
		selected,
		header: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "card-head",
			children: [href ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
				href,
				target: "_blank",
				rel: "noopener noreferrer",
				className: "nodrag",
				children: d.title ?? href
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				title: "blocked: not an http(s) URL",
				children: d.title ?? String(d.url)
			}), yt && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: "nodrag",
				onClick: watch,
				children: "Watch together"
			})]
		}),
		children: yt ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
			className: "nodrag",
			title: d.title ?? "YouTube",
			src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(yt)}`,
			allow: "encrypted-media; picture-in-picture",
			referrerPolicy: "strict-origin-when-cross-origin"
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "link-url",
			children: d.url
		})
	});
});
/** Minimal line diff (LCS) for code cards with diffBase. */
function lineDiff(a, b) {
	const A = a.split("\n"), B = b.split("\n");
	const n = A.length, m = B.length;
	const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
	for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = A[i] === B[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
	const out = [];
	let i = 0, j = 0;
	while (i < n && j < m) if (A[i] === B[j]) {
		out.push({
			op: " ",
			line: A[i]
		});
		i++;
		j++;
	} else if (dp[i + 1][j] >= dp[i][j + 1]) out.push({
		op: "-",
		line: A[i++]
	});
	else out.push({
		op: "+",
		line: B[j++]
	});
	while (i < n) out.push({
		op: "-",
		line: A[i++]
	});
	while (j < m) out.push({
		op: "+",
		line: B[j++]
	});
	return out;
}
var CodeNode = (0, import_react.memo)(function CodeNode({ data, selected }) {
	const c = data.card;
	const d = c.data;
	const editing = useUi((s) => s.editingId === c.id);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardShell, {
		card: c,
		selected,
		header: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "card-head",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "lang",
				children: d.lang
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthorBadge, { card: c })]
		}),
		children: d.diffBase !== void 0 && !editing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", {
			className: "code diff nowheel",
			onDoubleClick: () => ui.set({ editingId: c.id }),
			children: lineDiff(d.diffBase, d.text).map((l, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: `diff-${l.op === "+" ? "add" : l.op === "-" ? "del" : "ctx"}`,
				children: [
					l.op,
					" ",
					l.line
				]
			}, i))
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "code nowheel",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditableText, { card: c })
		})
	});
});
var ReceiptNode = (0, import_react.memo)(function ReceiptNode({ data, selected }) {
	const c = data.card;
	const ctx = useRoom();
	const d = c.data;
	const src = ctx.room.card(d.sourceCardId);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardShell, {
		card: c,
		selected,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "receipt-line",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
				"🧾 ",
				d.summary,
				" · ",
				d.ranOn,
				" · ",
				Math.round(d.durationMs),
				" ms",
				d.sha256 ? ` · ${d.sha256.slice(0, 8)}` : ""
			] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				className: "nodrag",
				disabled: !src,
				onClick: () => ctx.focusCard(d.sourceCardId),
				title: src && src.rev !== d.revision ? `card is now rev ${src.rev}; receipt is rev ${d.revision}` : "reopen exact revision",
				children: [
					"reopen r",
					d.revision,
					src && src.rev !== d.revision ? ` (now r${src.rev})` : ""
				]
			})]
		})
	});
});
var FoldedNode = (0, import_react.memo)(function FoldedNode({ data, selected }) {
	const c = data.card;
	const ctx = useRoom();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `card card-folded ${selected ? "selected" : ""}`,
		"data-card-id": c.id,
		"data-card-type": c.type,
		"data-state": "folded",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "receipt-line",
			children: ["↳ ", receiptLine(c)]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			className: "nodrag",
			onClick: () => tryRule(ctx, () => ctx.room.unfold(ctx.me, c.id)),
			children: "reopen"
		})]
	});
});
var PollNode = (0, import_react.memo)(function PollNode({ data, selected }) {
	const c = data.card;
	const ctx = useRoom();
	const d = c.data;
	const votes = d.votes ?? {};
	const counts = (d.options ?? []).map((_, i) => Object.values(votes).filter((v) => v === i).length);
	const mine = votes[ctx.me.peerId];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardShell, {
		card: c,
		selected,
		header: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "card-head",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "Poll" }),
				" ",
				d.question
			]
		}),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
			className: "poll",
			children: (d.options ?? []).map((o, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: `nodrag ${mine === i ? "on" : ""}`,
					onClick: () => tryRule(ctx, () => ctx.room.vote(ctx.me, c.id, i)),
					children: o
				}),
				" ",
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "count",
					children: counts[i]
				})
			] }, i))
		})
	});
});
var DecisionNode = (0, import_react.memo)(function DecisionNode({ data, selected }) {
	const c = data.card;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardShell, {
		card: c,
		selected,
		header: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "card-head",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "Decision" })
		}),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EditableText, { card: c })
	});
});
// src/cards/echo.tsx
/**
* Echo: what was heard, shown <= 500 ms after end of speech. "no" deletes it.
* The tab that saw end-of-speech keeps the timestamp (ctx.eos) and logs
* `eos_to_card_paint_ms` after the first paint of the card.
*/
var EchoNode = (0, import_react.memo)(function EchoNode({ data, selected }) {
	const c = data.card;
	const ctx = useRoom();
	const d = c.data;
	(0, import_react.useLayoutEffect)(() => {
		const eos = ctx.eos.get(c.id);
		if (eos === void 0) return;
		ctx.eos.delete(c.id);
		requestAnimationFrame(() => {
			const ms = Math.round(performance.timeOrigin + performance.now() - eos);
			ctx.room.logEvent("eos_to_card_paint_ms", ctx.me.peerId, {
				cardId: c.id,
				ms
			});
		});
	}, [c.id, ctx]);
	const n = d.target?.cardIds?.length ?? 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardShell, {
		card: c,
		selected,
		header: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "card-head",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "Heard" }),
				" ",
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "intent",
					children: d.intent
				}),
				" ",
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "target",
					children: [
						n,
						" card",
						n === 1 ? "" : "s"
					]
				})
			]
		}),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "echo-heard",
			children: [
				"“",
				d.heard,
				"”"
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			className: "nodrag echo-no",
			onClick: () => tryRule(ctx, () => ctx.room.remove(ctx.me, [c.id])),
			children: "no"
		})]
	});
});
// src/cards/patch.tsx
/** A staged patch proposal beside its target: preview + Apply / Discard. */
var PatchNode = (0, import_react.memo)(function PatchNode({ data, selected }) {
	const c = data.card;
	const ctx = useRoom();
	const po = c.data.patchOf;
	const target = useCard(po.cardId);
	const stale = !target || target.rev !== po.baseRev;
	const changed = Object.entries(c.data).filter(([k, v]) => k !== "patchOf" && JSON.stringify(target?.data[k]) !== JSON.stringify(v));
	const apply = () => {
		const tok = tryRule(ctx, () => ctx.room.applyPatch(ctx.me, c.id));
		if (tok) ui.set((s) => ({ applied: [...s.applied, tok] }));
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CardShell, {
		card: c,
		selected,
		className: "patch",
		header: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "card-head",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "Patch" }),
				" ",
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthorBadge, { card: c }),
				" ",
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "hint",
					children: ["→ ", target ? `rev ${po.baseRev}` : "missing target"]
				})
			]
		}),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "patch-diff",
			children: [changed.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "placeholder",
				children: "no changes"
			}), changed.map(([k, v]) => k === "ink" && Array.isArray(v) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InkPreview, {
				ink: v,
				before: target?.data.ink ?? [],
				w: target?.w ?? c.w,
				h: target?.h ?? c.h,
				label: target ? previewLabel(target.data) : ""
			}, k) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "patch-field",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "k",
						children: k
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("del", { children: String(target?.data[k] ?? "") }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ins", { children: typeof v === "string" ? v : JSON.stringify(v) })
				]
			}, k))]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "patch-actions nodrag",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				disabled: stale,
				onClick: apply,
				"data-testid": "apply-patch",
				children: stale ? "stale" : "Apply"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				onClick: () => tryRule(ctx, () => ctx.room.remove(ctx.me, [c.id])),
				children: "Discard"
			})]
		})]
	});
});
var previewLabel = (d) => String(d.text ?? d.title ?? d.question ?? d.prompt ?? d.heard ?? d.url ?? "").slice(0, 120);
/** Ripple annotation proposed by an agent: the target in miniature with the new ink highlighted. */
function InkPreview({ ink, before, w, h, label }) {
	const had = new Set(before.map((s) => s.id));
	const fresh = new Set(ink.filter((s) => !had.has(s.id)).map((s) => s.id));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "patch-ink",
		"data-testid": "patch-ink",
		"data-fresh": fresh.size,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "k",
			children: ["ink +", fresh.size]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "patch-ink-target",
			style: { aspectRatio: `${w} / ${h}` },
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "patch-ink-label",
				children: label
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InkLayer, {
				ink,
				w,
				h,
				fresh
			})]
		})]
	});
}
// src/cards/variants.tsx
var LETTERS = [
	"A",
	"B",
	"C"
];
function VariantBody({ v, setCard }) {
	const live = useInViewport(setCard);
	const d = v.data;
	if (v.type === "artifact") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "variant-body",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "checks",
			children: checksLabel(v.checks)
		}), live ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArtifactFrame, {
			data: d,
			title: String(d.title)
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "placeholder",
			children: String(d.title)
		})]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "variant-body text-view",
		children: String(d.text ?? d.title ?? d.prompt ?? v.type)
	});
}
function Variant({ id, idx, set, marks, picked, onPick }) {
	const ctx = useRoom();
	const v = useCard(id);
	const mine = marks?.[ctx.me.peerId]?.[id];
	const others = Object.entries(marks ?? {}).filter(([p]) => p !== ctx.me.peerId).map(([p, m]) => [p, m[id]]).filter(([, m]) => m !== void 0);
	const name = (p) => ctx.presences.find((x) => x.peerId === p)?.name ?? p.slice(0, 6);
	const mark = (m) => tryRule(ctx, () => ctx.room.setMark(ctx.me, set.id, id, m));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "variant",
		"data-variant": LETTERS[idx],
		"data-variant-id": id,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "variant-head",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "nodrag",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "checkbox",
							checked: picked,
							onChange: onPick
						}),
						" ",
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: LETTERS[idx] })
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: "assumption linklike",
					title: "the one assumption this variant changes (click to edit)",
					onClick: () => {
						if (!v) return;
						const a = prompt(`Assumption ${LETTERS[idx]} changes`, v.assumption ?? "");
						if (a !== null) tryRule(ctx, () => ctx.room.update(ctx.me, v.id, { assumption: a }));
					},
					children: v?.assumption || "(label the assumption)"
				})]
			}),
			v ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VariantBody, {
				v,
				setCard: set
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "placeholder",
				children: ["missing card ", id]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "marks nodrag",
				children: [[
					-1,
					0,
					1
				].map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: mine === m ? "on" : "",
					"aria-pressed": mine === m,
					"data-mark": m,
					onClick: () => mark(m),
					children: m === -1 ? "−1" : m === 0 ? "0" : "+1"
				}, m)), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "other-marks",
					children: others.map(([p, m]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "mark-chip",
						children: [
							name(p),
							" ",
							m > 0 ? "+1" : m
						]
					}, p))
				})]
			})
		]
	});
}
var VariantSetNode = (0, import_react.memo)(function VariantSetNode({ data, selected }) {
	const c = data.card;
	const ctx = useRoom();
	const d = c.data;
	const [picked, setPicked] = (0, import_react.useState)([]);
	const ids = (d.variantIds ?? []).slice(0, 3);
	const markedAll = ids.every((id) => d.marks?.[ctx.me.peerId]?.[id] !== void 0);
	const toggle = (id) => setPicked((p) => p.includes(id) ? p.filter((x) => x !== id) : [...p, id].slice(-2));
	const cross = () => {
		const [a, b] = picked;
		const la = LETTERS[ids.indexOf(a)], lb = LETTERS[ids.indexOf(b)];
		const msg = {
			v: 0,
			type: "propose_request",
			kind: "cross",
			cardId: c.id,
			variantIds: [a, b],
			prompt: `cross ${la} with ${lb}: ${d.prompt}`
		};
		if (ctx.transport.bridge) {
			ctx.transport.bridge.send(msg);
			ctx.toast(`asked your agent to cross ${la} with ${lb}`);
		} else ctx.toast(`cross ${la} with ${lb}: no agent connected (stub)`);
		window.__lastCross = msg;
	};
	const pl = picked.map((p) => LETTERS[ids.indexOf(p)]).sort();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardShell, {
		card: c,
		selected,
		header: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "card-head",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "Variants" }),
				" ",
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "prompt",
					children: d.prompt
				}),
				" ",
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthorBadge, { card: c }),
				!markedAll && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "hint",
					children: "mark all three before refining"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: "nodrag",
					disabled: picked.length !== 2,
					onClick: cross,
					"data-testid": "cross",
					children: picked.length === 2 ? `cross ${pl[0]} with ${pl[1]}` : "cross…"
				})
			]
		}),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "variants",
			children: ids.map((id, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Variant, {
				id,
				idx: i,
				set: c,
				marks: d.marks,
				picked: picked.includes(id),
				onPick: () => toggle(id)
			}, id))
		})
	});
});
// src/cards/video.tsx
function htmlPlayer(v) {
	return {
		play: () => {
			v.play().catch(() => {});
		},
		pause: () => v.pause(),
		seek: (s) => {
			v.currentTime = s;
		},
		time: () => v.currentTime,
		playing: () => !v.paused,
		setRate: (r) => {
			v.playbackRate = r;
		},
		destroy: () => {}
	};
}
var ytLoading = null;
function loadYouTubeApi() {
	if (window.YT?.Player) return Promise.resolve(window.YT);
	if (ytLoading) return ytLoading;
	ytLoading = new Promise((resolve) => {
		const prev = window.onYouTubeIframeAPIReady;
		window.onYouTubeIframeAPIReady = () => {
			prev?.();
			resolve(window.YT);
		};
		const s = document.createElement("script");
		s.src = "https://www.youtube.com/iframe_api";
		document.head.appendChild(s);
	});
	return ytLoading;
}
function ytPlayer(p) {
	return {
		play: () => p.playVideo(),
		pause: () => p.pauseVideo(),
		seek: (s) => p.seekTo(s, true),
		time: () => p.getCurrentTime() ?? 0,
		playing: () => p.getPlayerState() === 1,
		setRate: (r) => p.setPlaybackRate(r),
		destroy: () => p.destroy()
	};
}
/** Drive a local player toward the doc's playback state. Exported for tests. */
function reconcile(player, pb, nowMs, offsetMs, tolSec = .15) {
	const want = expectedPosition(pb, nowMs, offsetMs);
	if (pb.playing && !player.playing()) player.play();
	if (!pb.playing && player.playing()) player.pause();
	if (Math.abs(player.time() - want) > tolSec) {
		player.seek(want);
		return "seek";
	}
	return "ok";
}
function useSync(card, player) {
	const ctx = useRoom();
	const pb = card.data.playback;
	(0, import_react.useEffect)(() => {
		if (!player || !pb) return;
		const off = ctx.transport.clockOffsetMs?.() ?? 0;
		player.setRate(pb.rate || 1);
		reconcile(player, pb, Date.now(), off);
		const t = setInterval(() => reconcile(player, pb, Date.now(), off), 250);
		return () => clearInterval(t);
	}, [
		player,
		pb?.playing,
		pb?.positionSec,
		pb?.setAt,
		pb?.rate,
		ctx.transport
	]);
}
function Controls({ card, player }) {
	const ctx = useRoom();
	const pb = card.data.playback ?? {
		playing: false,
		positionSec: 0,
		rate: 1,
		setAt: 0,
		setBy: ""
	};
	const [, tick] = (0, import_react.useState)(0);
	(0, import_react.useEffect)(() => {
		const t = setInterval(() => tick((x) => x + 1), 500);
		return () => clearInterval(t);
	}, []);
	const now = () => Date.now() + (ctx.transport.clockOffsetMs?.() ?? 0);
	const set = (playing, positionSec) => tryRule(ctx, () => ctx.room.setPlayback(ctx.me, card.id, {
		playing,
		positionSec: Math.max(0, positionSec),
		rate: pb.rate || 1
	}, now()));
	const pos = player ? player.time() : expectedPosition(pb, Date.now(), ctx.transport.clockOffsetMs?.() ?? 0);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "video-controls nodrag",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				"data-testid": "vplay",
				onClick: () => set(!pb.playing, player ? player.time() : expectedPosition(pb, Date.now())),
				children: pb.playing ? "Pause" : "Play"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				onClick: () => set(pb.playing, pos - 10),
				children: "−10s"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				onClick: () => set(pb.playing, pos + 10),
				children: "+10s"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "pos",
				"data-testid": "vpos",
				children: [pos.toFixed(1), "s"]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "who",
				children: pb.setBy ? `by ${ctx.presences.find((p) => p.peerId === pb.setBy)?.name ?? pb.setBy.slice(0, 6)}` : ""
			})
		]
	});
}
function BlobOrUrlVideo({ card, src }) {
	const ref = (0, import_react.useRef)(null);
	const [player, setPlayer] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (ref.current) setPlayer(htmlPlayer(ref.current));
	}, [src]);
	useSync(card, player);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("video", {
		ref,
		src,
		muted: true,
		playsInline: true,
		preload: "auto",
		className: "nodrag",
		"data-testid": "video-el"
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Controls, {
		card,
		player
	})] });
}
function YouTubeVideo({ card, id }) {
	const host = (0, import_react.useRef)(null);
	const [player, setPlayer] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		let p = null, dead = false;
		loadYouTubeApi().then((YT) => {
			if (dead || !host.current) return;
			const el = document.createElement("div");
			host.current.appendChild(el);
			p = new YT.Player(el, {
				videoId: id,
				width: "100%",
				height: "100%",
				playerVars: {
					controls: 0,
					disablekb: 1,
					playsinline: 1,
					mute: 1,
					rel: 0
				},
				events: { onReady: () => {
					if (!dead) setPlayer(ytPlayer(p));
				} }
			});
		});
		return () => {
			dead = true;
			p?.destroy();
		};
	}, [id]);
	useSync(card, player);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		ref: host,
		className: "yt-host nodrag",
		"data-testid": "yt-host"
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Controls, {
		card,
		player
	})] });
}
// src/cards/index.ts
/** One custom React Flow node per card type, plus "folded" and "patch" renderings. */
var nodeTypes = {
	sticky: StickyNode,
	text: StickyNode,
	frame: FrameNode,
	stroke: StrokeNode,
	image: ImageNode,
	video: (0, import_react.memo)(function VideoNode({ data, selected }) {
		const c = data.card;
		const d = c.data;
		const isRef = typeof d.src === "object" && d.src !== null;
		const blobUrl = useBlobUrl(isRef ? d.src : null);
		const url = !isRef ? safeUrl(d.src) : null;
		const yt = url ? youtubeId(url) : null;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardShell, {
			card: c,
			selected,
			children: yt ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(YouTubeVideo, {
				card: c,
				id: yt
			}) : isRef ? blobUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BlobOrUrlVideo, {
				card: c,
				src: blobUrl
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "placeholder",
				children: "loading video…"
			}) : url ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BlobOrUrlVideo, {
				card: c,
				src: url
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "placeholder",
				children: "blocked: not an http(s) URL"
			})
		});
	}),
	link: LinkNode,
	code: CodeNode,
	artifact: ArtifactNode,
	variant_set: VariantSetNode,
	receipt: ReceiptNode,
	poll: PollNode,
	decision: DecisionNode,
	echo: EchoNode,
	folded: FoldedNode,
	patch: PatchNode,
	app: AppNode
};
/** Cards rendered inside a (non-folded) variant_set instead of on their own. */
function variantMemberIds(cards) {
	return variantMembers([...cards].filter((c) => c.state !== "folded"));
}
/** Which cards render on the canvas. Ghosts live in the Agent Tray; in diverge they stay hidden until Drop. */
function canvasCards(cards, phase) {
	const members = variantMemberIds(cards.values());
	const ghostOk = /* @__PURE__ */ new Set();
	if (phase !== "diverge") {
		const agents = /* @__PURE__ */ new Set();
		for (const c of cards.values()) if (c.state === "ghost") agents.add(c.author.peerId);
		for (const a of agents) for (const g of visibleGhosts(cards.values(), a)) ghostOk.add(g.id);
	}
	const out = [];
	for (const c of cards.values()) {
		if (members.has(c.id)) continue;
		if (c.state === "ghost" && !c.data.patchOf && !ghostOk.has(c.id)) continue;
		out.push(c);
	}
	out.sort((a, b) => (a.type === "frame" ? 0 : 1) - (b.type === "frame" ? 0 : 1) || a.createdAt - b.createdAt);
	return out;
}
function nodeTypeOf(c) {
	if (c.state === "folded") return "folded";
	if (c.data.patchOf) return "patch";
	return c.type;
}
function buildNodes(list, selected, overrides, cache, editingId) {
	const visible = new Set(list.map((c) => c.id));
	const byId = new Map(list.map((c) => [c.id, c]));
	const out = [];
	const seen = /* @__PURE__ */ new Set();
	for (const c of list) {
		const parent = c.parentId && visible.has(c.parentId) ? byId.get(c.parentId) : void 0;
		const ov = overrides.get(c.id);
		const abs = {
			x: c.x,
			y: c.y
		};
		const pabs = parent ? {
			x: parent.x,
			y: parent.y
		} : {
			x: 0,
			y: 0
		};
		const position = ov ?? {
			x: abs.x - pabs.x,
			y: abs.y - pabs.y
		};
		const sel = selected.has(c.id);
		const posKey = `${position.x},${position.y},${parent?.id ?? ""},${editingId === c.id}`;
		const hit = cache.get(c.id);
		seen.add(c.id);
		if (hit && hit.card === c && hit.sel === sel && hit.pos === posKey) {
			out.push(hit.node);
			continue;
		}
		const folded = c.state === "folded";
		const node = {
			id: c.id,
			type: nodeTypeOf(c),
			position,
			data: { card: c },
			width: folded ? Math.max(260, Math.min(c.w, 420)) : c.w,
			height: folded ? 36 : c.h,
			selected: sel,
			draggable: editingId !== c.id,
			...parent ? { parentId: parent.id } : {},
			...c.type === "frame" ? { zIndex: -1 } : {},
			className: c.state === "ghost" && !c.data.patchOf ? "rf-ghost" : void 0
		};
		cache.set(c.id, {
			card: c,
			sel,
			pos: posKey,
			node
		});
		out.push(node);
	}
	for (const id of cache.keys()) if (!seen.has(id)) cache.delete(id);
	return out;
}
/** Absolute positions + reparenting after a drag. */
function dragMoves(dragged, cards) {
	const moves = /* @__PURE__ */ new Map();
	const draggedIds = new Set(dragged.map((d) => d.id));
	const absOf = (d) => {
		if (!d.parentId) return { ...d.position };
		const p = dragged.find((x) => x.id === d.parentId);
		const pa = p ? absOf(p) : {
			x: cards.get(d.parentId)?.x ?? 0,
			y: cards.get(d.parentId)?.y ?? 0
		};
		return {
			x: pa.x + d.position.x,
			y: pa.y + d.position.y
		};
	};
	for (const d of dragged) {
		const c = cards.get(d.id);
		if (!c) continue;
		const a = absOf(d);
		moves.set(d.id, {
			id: d.id,
			x: Math.round(a.x),
			y: Math.round(a.y)
		});
		if (c.type === "frame") {
			const dx = Math.round(a.x) - c.x, dy = Math.round(a.y) - c.y;
			for (const ch of cards.values()) if (ch.parentId === c.id && !draggedIds.has(ch.id)) moves.set(ch.id, {
				id: ch.id,
				x: ch.x + dx,
				y: ch.y + dy
			});
		} else if (!d.parentId || !draggedIds.has(d.parentId)) {
			const cx = a.x + c.w / 2, cy = a.y + c.h / 2;
			let best;
			for (const f of cards.values()) {
				if (f.type !== "frame" || f.id === c.id || f.state === "folded") continue;
				if (cx >= f.x && cx <= f.x + f.w && cy >= f.y && cy <= f.y + f.h && (!best || f.w * f.h < best.w * best.h)) best = f;
			}
			const m = moves.get(d.id);
			if (best?.id !== c.parentId) m.parentId = best ? best.id : null;
		}
	}
	return [...moves.values()];
}
// src/canvas/Canvas.tsx
var isTyping = (t) => {
	const el = t;
	return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
};
function Canvas({ apiRef, cull: cullProp }) {
	const ctx = useRoom();
	const { room, me } = ctx;
	const ver = useCardsVersion(room);
	const phase = useMeta(room).phase ?? "diverge";
	const { edges: docEdges } = useDocLists(room);
	const rf = Sn();
	const tool = useUi((s) => s.tool);
	const editingId = useUi((s) => s.editingId);
	const [selected, setSelected] = (0, import_react.useState)(/* @__PURE__ */ new Set());
	const [overrides, setOverrides] = (0, import_react.useState)(/* @__PURE__ */ new Map());
	const cache = (0, import_react.useRef)(/* @__PURE__ */ new Map());
	const cursor = (0, import_react.useRef)(null);
	const wrap = (0, import_react.useRef)(null);
	const appCards = useAppCards(ctx.apps?.room);
	const list = (0, import_react.useMemo)(() => [...canvasCards(room.cards(), phase), ...appCards], [
		room,
		ver,
		phase,
		appCards
	]);
	const cull = cullProp ?? list.length > 400;
	const nodes = (0, import_react.useMemo)(() => buildNodes(list, selected, overrides, cache.current, editingId), [
		list,
		selected,
		overrides,
		editingId
	]);
	const edges = (0, import_react.useMemo)(() => docEdges.map((e) => ({
		id: e.id,
		source: e.from,
		target: e.to,
		label: e.label,
		className: e.kind === "proposal" ? "edge-proposal" : "edge-link",
		animated: e.kind === "proposal"
	})), [docEdges]);
	const center = (0, import_react.useCallback)(() => {
		const r = wrap.current?.getBoundingClientRect();
		if (!r) return {
			x: 0,
			y: 0
		};
		return rf.screenToFlowPosition({
			x: r.left + r.width / 2,
			y: r.top + r.height / 2
		});
	}, [rf]);
	const createAt = (0, import_react.useCallback)((type, data, at, extra) => {
		const p = at ?? cursor.current ?? center();
		return tryRule(ctx, () => room.create(me, {
			type,
			x: Math.round(p.x),
			y: Math.round(p.y),
			data,
			...extra
		}));
	}, [
		ctx,
		room,
		me,
		center
	]);
	(0, import_react.useEffect)(() => {
		apiRef.current = {
			createAt,
			center,
			selection: () => [...selected]
		};
	}, [
		apiRef,
		createAt,
		center,
		selected
	]);
	(0, import_react.useEffect)(() => {
		let changed = false;
		const next = /* @__PURE__ */ new Set();
		for (const id of selected) if (room.card(id)) next.add(id);
		else changed = true;
		if (changed) setSelected(next);
	}, [ver]);
	const pub = (0, import_react.useRef)(() => {});
	pub.current = () => ctx.publish({
		selection: [...selected, ...editingId ? [editingId] : []],
		cursor: cursor.current,
		viewport: rf.getViewport()
	});
	(0, import_react.useEffect)(() => {
		pub.current();
	}, [selected, editingId]);
	const lastCursorPub = (0, import_react.useRef)(0);
	const pubCursor = () => {
		const t = performance.now();
		if (t - lastCursorPub.current > 60) {
			lastCursorPub.current = t;
			pub.current();
		}
	};
	const onNodesChange = (0, import_react.useCallback)((changes) => {
		let sel = null;
		let ov = null;
		for (const ch of changes) if (ch.type === "select") {
			sel ??= new Set(selected);
			if (ch.selected) sel.add(ch.id);
			else sel.delete(ch.id);
		} else if (ch.type === "position" && ch.position) {
			ov ??= new Map(overrides);
			ov.set(ch.id, ch.position);
		}
		if (sel) setSelected(sel);
		if (ov) setOverrides(ov);
	}, [selected, overrides]);
	const onNodeDragStop = (0, import_react.useCallback)((_e, _n, dragged) => {
		const apps = ctx.apps?.room;
		const isApp = (id) => !!apps?.card(id);
		for (const d of dragged) {
			const c = isApp(d.id) ? apps.card(d.id) : null;
			if (c) tryRule(ctx, () => apps.putCard({
				...c,
				x: Math.round(d.position.x),
				y: Math.round(d.position.y)
			}));
		}
		const moves = dragMoves(dragged.filter((d) => !isApp(d.id)).map((d) => ({
			id: d.id,
			position: d.position,
			parentId: d.parentId
		})), room.cards());
		if (moves.length) tryRule(ctx, () => room.move(me, moves));
		setOverrides(/* @__PURE__ */ new Map());
	}, [
		ctx,
		room,
		me
	]);
	const onSelectionEnd = (0, import_react.useCallback)(() => {
		const ids = rf.getNodes().filter((n) => n.selected).map((n) => n.id);
		if (ids.length) openInstruction(ids);
	}, [rf]);
	const openInstruction = (0, import_react.useCallback)((ids, draft) => {
		const cards = ids.map((id) => room.card(id)).filter(Boolean);
		if (!cards.length) return;
		const right = Math.max(...cards.map((c) => c.x + c.w));
		const top = Math.min(...cards.map((c) => c.y));
		ui.set({ instruction: {
			cardIds: cards.map((c) => c.id),
			revs: Object.fromEntries(cards.map((c) => [c.id, c.rev])),
			anchor: {
				x: right + 24,
				y: top
			},
			draft
		} });
	}, [room]);
	(0, import_react.useEffect)(() => {
		const onKey = (e) => {
			if (ctx.hidden || isTyping(e.target) || ui.get().editingId) return;
			if (e.ctrlKey || e.metaKey) {
				if (e.key.toLowerCase() === "z") {
					e.preventDefault();
					ctx.undo(e.shiftKey);
				}
				return;
			}
			if (e.altKey) return;
			if (e.key === "Escape") {
				setSelected(/* @__PURE__ */ new Set());
				ui.set({
					instruction: null,
					tool: "select"
				});
				return;
			}
			if ((e.key === "Delete" || e.key === "Backspace") && selected.size) {
				e.preventDefault();
				tryRule(ctx, () => room.remove(me, [...selected]));
				setSelected(/* @__PURE__ */ new Set());
				return;
			}
			if (e.key.length !== 1 || e.key === " ") return;
			e.preventDefault();
			if (selected.size && e.key !== "n" && e.key !== "N") {
				openInstruction([...selected], e.key);
				return;
			}
			const text = e.key === "n" || e.key === "N" ? "" : e.key;
			const c = createAt("sticky", { text });
			if (c) {
				setSelected(/* @__PURE__ */ new Set([c.id]));
				ui.set({ editingId: c.id });
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [
		ctx,
		room,
		me,
		selected,
		createAt,
		openInstruction
	]);
	(0, import_react.useEffect)(() => {
		ctx.registerFocus((id) => {
			const c = room.card(id);
			if (!c) return;
			requestAnimationFrame(() => setSelected(/* @__PURE__ */ new Set([id])));
			rf.fitBounds({
				x: c.x,
				y: c.y,
				width: c.w,
				height: c.h
			}, {
				padding: .5,
				duration: 250
			});
		});
	}, [
		rf,
		room,
		ctx
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		ref: wrap,
		className: `canvas tool-${tool}`,
		"data-testid": "canvas",
		onWheelCapture: (e) => {
			if (!ctx.collapse || !e.ctrlKey || e.deltaY >= 0 || rf.getViewport().zoom < 3.9) return;
			const id = (document.elementFromPoint(e.clientX, e.clientY)?.closest(".react-flow__node"))?.dataset.id;
			if (id) ctx.collapse(id);
		},
		onPointerMove: (e) => {
			cursor.current = rf.screenToFlowPosition({
				x: e.clientX,
				y: e.clientY
			});
			pubCursor();
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(_a, {
			nodes,
			edges,
			nodeTypes,
			onNodesChange,
			onNodeDragStop,
			onSelectionEnd,
			onPaneClick: () => {
				setSelected(/* @__PURE__ */ new Set());
				ui.set({ instruction: null });
			},
			onNodeDoubleClick: (_e, n) => {
				if ([
					"sticky",
					"text",
					"code",
					"decision"
				].includes(n.type ?? "")) ui.set({ editingId: n.id });
			},
			onMoveEnd: () => pub.current(),
			selectionOnDrag: tool === "select",
			selectionMode: SelectionMode.Partial,
			panOnDrag: tool === "hand" ? true : [1, 2],
			panOnScroll: true,
			zoomOnDoubleClick: false,
			panActivationKeyCode: "Space",
			deleteKeyCode: null,
			selectionKeyCode: null,
			multiSelectionKeyCode: "Shift",
			minZoom: .05,
			maxZoom: 4,
			onlyRenderVisibleElements: cull,
			proOptions: { hideAttribution: false },
			fitView: false,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ua, { gap: 24 }),
				!cull && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Co, {
					pannable: true,
					zoomable: true
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RemoteCursors, {}),
				tool === "pen" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLayer, {})
			]
		})
	});
}
function RemoteCursors() {
	const { presences, me } = useRoom();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ba, { children: presences.filter((p) => p.peerId !== me.peerId && p.cursor && p.kind === "human").map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "remote-cursor",
		style: {
			transform: `translate(${p.cursor.x}px, ${p.cursor.y}px)`,
			color: p.color
		},
		children: ["▲", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: p.name })]
	}, p.peerId)) });
}
/** Freehand pen: perfect-freehand points in flow coordinates → `stroke` card. */
function PenLayer() {
	const ctx = useRoom();
	const rf = Sn();
	const [pts, setPts] = (0, import_react.useState)([]);
	const screen = (0, import_react.useRef)([]);
	const flow = (0, import_react.useRef)([]);
	const drawing = (0, import_react.useRef)(false);
	const size = 6;
	const add = (e) => {
		const r = e.currentTarget.getBoundingClientRect();
		const pr = e.pressure || .5;
		screen.current.push([
			e.clientX - r.left,
			e.clientY - r.top,
			pr
		]);
		const f = rf.screenToFlowPosition({
			x: e.clientX,
			y: e.clientY
		});
		flow.current.push([
			f.x,
			f.y,
			pr
		]);
		setPts([...screen.current]);
	};
	const finish = () => {
		if (!drawing.current) return;
		drawing.current = false;
		const p = flow.current;
		if (p.length > 1) {
			const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
			const x0 = Math.min(...xs) - size, y0 = Math.min(...ys) - size;
			const w = Math.max(...xs) - x0 + size, h = Math.max(...ys) - y0 + size;
			const rel = p.map(([x, y, pr]) => [
				Math.round((x - x0) * 10) / 10,
				Math.round((y - y0) * 10) / 10,
				pr
			]);
			tryRule(ctx, () => ctx.room.create(ctx.me, {
				type: "stroke",
				x: Math.round(x0),
				y: Math.round(y0),
				w: Math.max(1, Math.round(w)),
				h: Math.max(1, Math.round(h)),
				data: {
					points: rel,
					color: "#1d1d1f",
					size
				}
			}));
		}
		screen.current = [];
		flow.current = [];
		setPts([]);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "pen-layer",
		"data-testid": "pen-layer",
		onPointerDown: (e) => {
			e.currentTarget.setPointerCapture(e.pointerId);
			drawing.current = true;
			add(e);
		},
		onPointerMove: (e) => {
			if (drawing.current) add(e);
		},
		onPointerUp: finish,
		onPointerCancel: finish,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
			width: "100%",
			height: "100%",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
				d: strokePath(pts, size),
				fill: "#1d1d1f"
			})
		})
	});
}
// src/model/agentWrite.ts
var AgentRejected = class extends Error {
	reason;
	constructor(reason) {
		super(`host rejected the agent update: ${reason}`);
		this.reason = reason;
		this.name = "AgentRejected";
	}
};
async function agentWrite(room, transport, agent, fn) {
	if (!transport.agentCommit) return fn(room);
	let out;
	const verdict = await transport.agentCommit(agent, (doc) => {
		const fork = new Room(doc, { now: room.now });
		try {
			out = fn(fork);
		} finally {
			fork.dispose();
		}
	});
	if (!verdict.ok) throw new AgentRejected(verdict.reason);
	return out;
}
// src/model/reel.ts
/**
* Reel export: JSON Canvas 1.0 (https://jsoncanvas.org/spec/1.0/) + decisions markdown.
*/
var int = (n) => Math.round(n);
function cardText(c) {
	const d = c.data;
	switch (c.type) {
		case "sticky":
		case "text":
		case "decision": return String(d.text ?? "");
		case "code": return "```" + String(d.lang ?? "") + "\n" + String(d.text ?? "") + "\n```";
		case "artifact": {
			const ch = c.checks ? ` (checks ${c.checks.passed}/${c.checks.total})` : "";
			return `**${String(d.title ?? "artifact")}**${ch}\nbuilt on ${String(d.machine ?? "?")}`;
		}
		case "variant_set": return `**${String(d.prompt ?? "variants")}**`;
		case "receipt": return `Receipt: ${String(d.summary ?? "")} (ran on ${String(d.ranOn ?? "?")}, ${String(d.durationMs ?? "?")} ms)`;
		case "poll": return `**Poll:** ${String(d.question ?? "")}\n` + (d.options ?? []).map((o) => `- ${o}`).join("\n");
		case "echo": return `Heard: "${String(d.heard ?? "")}" → ${String(d.intent ?? "")}`;
		case "stroke": return "(drawing)";
		case "image": return `Image ${d.blob?.sha256?.slice(0, 12) ?? ""}${d.alt ? `: ${String(d.alt)}` : ""}`;
		case "video": return typeof d.src === "string" ? String(d.src) : "(video)";
		default: return receiptLine(c);
	}
}
/** Ghost cards are not exported (they were never revealed). Folded cards export as one line. */
function toJSONCanvas(cards, edges) {
	const list = [...cards].filter((c) => c.state !== "ghost");
	list.sort((a, b) => (a.type === "frame" ? 0 : 1) - (b.type === "frame" ? 0 : 1) || a.createdAt - b.createdAt);
	const ids = new Set(list.map((c) => c.id));
	return {
		nodes: list.map((c) => {
			const base = {
				id: c.id,
				x: int(c.x),
				y: int(c.y),
				width: Math.max(1, int(c.w)),
				height: Math.max(1, int(c.h))
			};
			const color = typeof c.data.color === "string" ? { color: c.data.color } : {};
			if (c.state === "folded") return {
				...base,
				height: 40,
				type: "text",
				text: receiptLine(c)
			};
			if (c.type === "frame") return {
				...base,
				type: "group",
				label: String(c.data.title ?? "") || void 0,
				...color
			};
			if (c.type === "link") return {
				...base,
				type: "link",
				url: String(c.data.url),
				...color
			};
			if (c.type === "video" && typeof c.data.src === "string") return {
				...base,
				type: "link",
				url: c.data.src
			};
			return {
				...base,
				type: "text",
				text: cardText(c),
				...color
			};
		}),
		edges: edges.filter((e) => ids.has(e.from) && ids.has(e.to) && e.kind === "link").map((e) => ({
			id: e.id,
			fromNode: e.from,
			toNode: e.to,
			toEnd: "arrow",
			...e.label ? { label: e.label } : {}
		}))
	};
}
function decisionsMarkdown(meta, decisions, nameOf = (p) => p) {
	const lines = [];
	lines.push(`# ${meta.title ?? "Room"}: decisions`, "");
	if (meta.finishLine) lines.push(`**Finish line:** ${meta.finishLine.question}`, `**Done when:** ${meta.finishLine.doneWhen}`, "");
	if (decisions.length === 0) lines.push("_No decisions logged._");
	for (const d of [...decisions].sort((a, b) => a.at - b.at)) {
		const when = new Date(d.at).toISOString();
		const cards = d.cardIds.length ? ` (cards: ${d.cardIds.join(", ")})` : "";
		lines.push(`- ${when} — **${d.text}** — ${nameOf(d.by)}${cards}`);
	}
	return lines.join("\n") + "\n";
}
// src/app/Panels.tsx
function ToolRail({ api }) {
	const ctx = useRoom();
	const tool = useUi((s) => s.tool);
	const file = (0, import_react.useRef)(null);
	const mk = (type, data, extra) => {
		const c = api.current?.createAt(type, data, api.current.center(), extra);
		if (c && [
			"sticky",
			"text",
			"code",
			"frame"
		].includes(type)) ui.set({ editingId: c.id });
		return c;
	};
	const tools = [
		[
			"select",
			"Sel",
			"Select / lasso"
		],
		[
			"hand",
			"Pan",
			"Pan"
		],
		[
			"pen",
			"Pen",
			"Pen"
		]
	];
	const sel = () => api.current?.selection() ?? [];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("nav", {
		className: "toolrail",
		"aria-label": "tools",
		children: [
			tools.map(([t, icon, label]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: tool === t ? "on" : "",
				title: label,
				"aria-label": label,
				"aria-pressed": tool === t,
				onClick: () => ui.set({ tool: t }),
				children: icon
			}, t)),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("hr", {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				title: "Sticky (N)",
				"aria-label": "Sticky",
				onClick: () => mk("sticky", { text: "" }),
				children: "Stk"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				title: "Text",
				"aria-label": "Text",
				onClick: () => mk("text", { text: "" }),
				children: "T"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				title: "Frame",
				"aria-label": "Frame",
				onClick: () => mk("frame", { title: "" }),
				children: "Frm"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				title: "Code",
				"aria-label": "Code",
				onClick: () => mk("code", {
					lang: "ts",
					text: ""
				}),
				children: "{}"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				title: "Link / YouTube",
				"aria-label": "Link",
				onClick: () => {
					const url = prompt("Link URL (YouTube links embed)");
					if (url && /^https?:\/\//.test(url)) mk("link", {
						url,
						embed: /youtu\.?be/.test(url) ? "youtube" : void 0
					});
				},
				children: "Lnk"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				title: "Poll",
				"aria-label": "Poll",
				onClick: () => {
					const q = prompt("Poll question");
					if (!q) return;
					const opts = (prompt("Options, comma separated", "yes, no") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
					mk("poll", {
						question: q,
						options: opts,
						votes: {}
					});
				},
				children: "Pol"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				title: "Decision (logs selection)",
				"aria-label": "Decision",
				onClick: () => {
					const t = prompt("Decision");
					if (!t) return;
					const ids = sel();
					const c = mk("decision", { text: t });
					if (c) tryRule(ctx, () => ctx.room.addDecision(ctx.me, t, [c.id, ...ids]));
				},
				children: "Dec"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				title: "Variants from 3 selected cards",
				"aria-label": "Variants",
				onClick: () => {
					const ids = sel().filter((id) => ctx.room.card(id)?.type !== "variant_set");
					if (ids.length !== 3) {
						ctx.toast("select exactly 3 cards to make a variant set");
						return;
					}
					const p = prompt("What are these variants answering?") ?? "variants";
					const first = ctx.room.card(ids[0]);
					api.current?.createAt("variant_set", {
						prompt: p,
						variantIds: ids,
						marks: {}
					}, {
						x: first.x,
						y: first.y
					});
				},
				children: "Var"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				title: "Upload image / video / HTML artifact",
				"aria-label": "Upload",
				onClick: () => file.current?.click(),
				children: "Up"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				ref: file,
				type: "file",
				hidden: true,
				"data-testid": "upload",
				accept: "image/*,video/*,.html,text/html",
				onChange: async (e) => {
					const f = e.target.files?.[0];
					e.target.value = "";
					if (f) await addFile(ctx, api, f);
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("hr", {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				title: "Reel export",
				"aria-label": "Reel",
				onClick: () => ui.set({ reelOpen: true }),
				children: "Reel"
			})
		]
	});
}
async function addFile(ctx, api, f, at) {
	if (f.size > 26214400) {
		ctx.toast(`${f.name} is over 25 MiB: share it as a link card instead`, "error");
		return;
	}
	const bytes = new Uint8Array(await f.arrayBuffer());
	const mime = f.type || (f.name.endsWith(".html") ? "text/html" : "application/octet-stream");
	const ref = await ctx.transport.putBlob(bytes, mime);
	const p = at ?? api.current?.center();
	if (mime.startsWith("image/")) return api.current?.createAt("image", {
		blob: ref,
		alt: f.name
	}, p);
	if (mime.startsWith("video/")) return api.current?.createAt("video", {
		src: ref,
		playback: {
			playing: false,
			positionSec: 0,
			rate: 1,
			setAt: Date.now(),
			setBy: ctx.me.peerId
		}
	}, p);
	if (mime === "text/html") {
		const data = {
			bundle: ref,
			title: f.name,
			machine: "uploaded",
			builtAt: Date.now()
		};
		return api.current?.createAt("artifact", data, p);
	}
	ctx.toast(`unsupported file type ${mime}`, "error");
}
function AgentTray() {
	const ctx = useRoom();
	const { room, presences, me } = ctx;
	const ver = useCardsVersion(room);
	const meta = useMeta(room);
	const runs = useUi((s) => s.runRequests);
	const trayOpen = useUi((s) => s.trayOpen);
	const agents = (0, import_react.useMemo)(() => {
		const m = /* @__PURE__ */ new Map();
		for (const p of presences) if (p.kind === "agent") m.set(p.peerId, {
			peerId: p.peerId,
			name: p.name,
			status: p.status?.text
		});
		for (const c of room.cards().values()) if (c.state === "ghost" && !m.has(c.author.peerId)) m.set(c.author.peerId, {
			peerId: c.author.peerId,
			name: c.author.name
		});
		return [...m.values()];
	}, [
		presences,
		room,
		ver
	]);
	const closeTray = () => ui.set({ trayOpen: false });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [trayOpen && !ctx.hidden && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "tray-backdrop",
		"aria-hidden": "true",
		onClick: closeTray
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
		id: "agent-tray",
		className: `tray${trayOpen ? " is-open" : ""}`,
		"data-testid": "tray",
		"data-open": trayOpen ? "true" : "false",
		"aria-label": "Agent Tray",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "tray-head",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "Agent Tray" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					className: "tray-close",
					"data-testid": "tray-close",
					"aria-label": "Close Agent Tray",
					onClick: closeTray,
					children: "✕"
				})]
			}),
			(meta.phase ?? "diverge") === "diverge" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "hint",
				children: "Ghosts stay off the board until Drop."
			}),
			runs.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "run-request",
				children: [
					"Run request: ",
					r.summary,
					" (~",
					r.estSec,
					"s) ",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: "approve on your phone / Hermes" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => ui.set((s) => ({ runRequests: s.runRequests.filter((x) => x.id !== r.id) })),
						children: "dismiss"
					})
				]
			}, r.id)),
			agents.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "hint",
				children: "No agents yet."
			}),
			agents.map((a) => {
				const shown = visibleGhosts(room.cards().values(), a.peerId);
				const total = ghostCount(room.cards().values(), a.peerId);
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "tray-agent",
					"data-agent": a.peerId,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("b", { children: ["◆ ", a.name] }),
							" ",
							a.status && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("small", { children: a.status })
						] }),
						shown.map((g) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "ghost",
							"data-ghost-id": g.id,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "ghost-text",
								children: [g.data.patchOf ? "patch → " : "", receiptLine(g)]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "ghost-actions",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => {
										if (!g.data.patchOf) {
											tryRule(ctx, () => room.accept(me, g.id));
											return;
										}
										const tok = tryRule(ctx, () => room.applyPatch(me, g.id));
										if (tok) ui.set((s) => ({ applied: [...s.applied, tok] }));
									},
									children: g.data.patchOf ? "Apply" : "Accept"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => tryRule(ctx, () => room.remove(me, [g.id])),
									children: "Dismiss"
								})]
							})]
						}, g.id)),
						total > shown.length && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("small", {
							className: "more",
							children: [
								"+",
								total - shown.length,
								" queued"
							]
						})
					]
				}, a.peerId);
			})
		]
	})] });
}
function ResumeChip() {
	const ctx = useRoom();
	const meta = useMeta(ctx.room);
	const { decisions } = useDocLists(ctx.room);
	const ver = useCardsVersion(ctx.room);
	const last = decisions.length ? [...decisions].sort((a, b) => a.at - b.at)[decisions.length - 1] : void 0;
	const jumpId = (0, import_react.useMemo)(() => {
		const fromDecision = last?.cardIds.find((id) => ctx.room.card(id));
		if (fromDecision) return fromDecision;
		let best;
		for (const c of ctx.room.cards().values()) if (c.state !== "ghost" && (!best || c.createdAt > best.createdAt)) best = c;
		return best?.id;
	}, [
		last,
		ver,
		ctx.room
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "resume-chip",
		"data-testid": "resume",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "Resume here" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["last decision: ", last ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { children: last.text }) : "none yet"] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["open: ", meta.finishLine?.question ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("i", { children: meta.finishLine.question }) : "no finish line"] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				disabled: !jumpId,
				onClick: () => jumpId && ctx.focusCard(jumpId),
				children: "jump →"
			})
		]
	});
}
function InstructionBox({ onSubmit }) {
	const ins = useUi((s) => s.instruction);
	const rf = Sn();
	Ca();
	const [text, setText] = (0, import_react.useState)("");
	const [listening, setListening] = (0, import_react.useState)(false);
	const input = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		setText(ins?.draft ?? "");
		setTimeout(() => input.current?.focus(), 0);
	}, [ins?.cardIds.join(","), ins?.draft]);
	if (!ins) return null;
	const pos = rf.flowToScreenPosition(ins.anchor);
	const submit = (t, eosAt = Date.now()) => {
		if (!t.trim()) return;
		onSubmit(t.trim(), ins.cardIds, ins.revs, eosAt);
		ui.set({ instruction: null });
	};
	const SR = window;
	const Rec = SR.SpeechRecognition ?? SR.webkitSpeechRecognition;
	const speak = () => {
		if (!Rec) return;
		const r = new Rec();
		r.interimResults = true;
		r.onresult = (e) => {
			const res = e.results[e.results.length - 1];
			setText(res[0].transcript);
			if (res.isFinal) submit(res[0].transcript, Date.now());
		};
		r.onend = () => setListening(false);
		setListening(true);
		r.start();
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "instruction",
		"data-testid": "instruction",
		style: {
			left: pos.x,
			top: pos.y
		},
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "ins-head",
			children: [
				ins.cardIds.length,
				" card",
				ins.cardIds.length === 1 ? "" : "s",
				" frozen at ",
				ins.cardIds.map((id) => `r${ins.revs[id]}`).join(", ")
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			onSubmit: (e) => {
				e.preventDefault();
				submit(text);
			},
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					ref: input,
					value: text,
					placeholder: "say or type what to change…",
					"aria-label": "instruction",
					onChange: (e) => setText(e.target.value),
					onKeyDown: (e) => {
						e.stopPropagation();
						if (e.key === "Escape") ui.set({ instruction: null });
					}
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					disabled: !Rec,
					title: Rec ? "speak" : "speech recognition unavailable",
					onClick: speak,
					children: listening ? "rec" : "mic"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "submit",
					children: "Send"
				})
			]
		})]
	});
}
function download(name, text, mime) {
	const a = document.createElement("a");
	a.href = URL.createObjectURL(new Blob([text], { type: mime }));
	a.download = name;
	a.click();
	setTimeout(() => URL.revokeObjectURL(a.href), 1e3);
}
function Reel() {
	const ctx = useRoom();
	const open = useUi((s) => s.reelOpen);
	const ver = useCardsVersion(ctx.room);
	const { decisions, edges } = useDocLists(ctx.room);
	const meta = useMeta(ctx.room);
	const out = (0, import_react.useMemo)(() => {
		if (!open) return null;
		const canvas = JSON.stringify(toJSONCanvas(ctx.room.cards().values(), edges), null, 2);
		const names = (id) => ctx.presences.find((p) => p.peerId === id)?.name ?? id;
		return {
			canvas,
			md: decisionsMarkdown(meta, decisions, names)
		};
	}, [
		open,
		ver,
		edges,
		decisions,
		meta,
		ctx
	]);
	if (!open || !out) return null;
	const slug = (meta.title ?? "room").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "modal",
		role: "dialog",
		"aria-label": "Reel export",
		"data-testid": "reel",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "modal-body",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "Reel" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				onClick: () => ui.set({ reelOpen: false }),
				children: "close"
			})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "reel-cols",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", { children: "JSON Canvas" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => download(`${slug}.canvas`, out.canvas, "application/json"),
						children: "Download .canvas"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", {
						"data-testid": "reel-canvas",
						children: out.canvas
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", { children: "Decisions" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: () => download(`${slug}-decisions.md`, out.md, "text/markdown"),
						children: "Download .md"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("pre", {
						"data-testid": "reel-md",
						children: out.md
					})
				] })]
			})]
		})
	});
}
function FullArtifact() {
	const ctx = useRoom();
	const id = useUi((s) => s.fullId);
	const c = id ? ctx.room.card(id) : void 0;
	if (!c) return null;
	const close = () => {
		ctx.setOpen(c.id, false);
		ui.set({ fullId: null });
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "modal",
		role: "dialog",
		"aria-label": "artifact",
		onKeyDown: (e) => e.key === "Escape" && close(),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "modal-body full",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: String(c.data.title) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				onClick: close,
				children: "close"
			})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArtifactFrame, {
				data: c.data,
				title: String(c.data.title),
				full: true
			})]
		})
	});
}
function Toasts({ toasts }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "toasts",
		"aria-live": "polite",
		children: toasts.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: `toast ${t.kind ?? ""}`,
			children: t.text
		}, t.id))
	});
}
function UndoPatchBar() {
	const ctx = useRoom();
	const applied = useUi((s) => s.applied);
	const last = applied[applied.length - 1];
	if (!last) return null;
	const drop = () => ui.set((s) => ({ applied: s.applied.slice(0, -1) }));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "undo-bar",
		"data-testid": "undo-patch",
		children: [
			"Patch applied to ",
			receiptLine(ctx.room.card(last.targetId) ?? {
				type: "sticky",
				author: { name: "?" },
				data: {}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				onClick: () => {
					if (tryRule(ctx, () => ctx.room.undoPatch(ctx.me, last))) drop();
				},
				children: "Undo"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				onClick: drop,
				children: "keep"
			})
		]
	});
}
// src/app/TopBar.tsx
function Halo({ p }) {
	const st = p.headsDown ? "heads-down" : p.status?.text ? "working" : "idle";
	const ch = p.status?.checks;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: `person halo-${st} kind-${p.kind}`,
		"data-peer": p.peerId,
		title: `${p.name} (${p.kind})`,
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "avatar",
				style: { borderColor: p.color },
				children: p.kind === "agent" ? "◆" : (p.name[0] ?? "?").toUpperCase()
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "pname",
				children: p.name
			}),
			(p.status?.text || ch) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "pstatus",
				"data-testid": "pstatus",
				children: [p.status?.text, ch ? ` · checks ${ch.passed}/${ch.total}` : ""]
			})
		]
	});
}
function FinishLine() {
	const ctx = useRoom();
	const fl = useMeta(ctx.room).finishLine ?? {
		question: "",
		doneWhen: ""
	};
	const [q, setQ] = (0, import_react.useState)(fl.question);
	const [d, setD] = (0, import_react.useState)(fl.doneWhen);
	(0, import_react.useEffect)(() => {
		setQ(fl.question);
		setD(fl.doneWhen);
	}, [fl.question, fl.doneWhen]);
	const save = () => {
		if (q !== fl.question || d !== fl.doneWhen) tryRule(ctx, () => ctx.room.setFinishLine(ctx.me, {
			question: q,
			doneWhen: d
		}));
	};
	const human = ctx.me.kind === "human";
	const keys = (e) => {
		e.stopPropagation();
		if (e.key === "Enter") e.currentTarget.blur();
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "finish-line",
		"data-testid": "finish-line",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "fl-label",
				children: "Finish line"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				"aria-label": "finish line question",
				placeholder: "the one question we are answering",
				value: q,
				readOnly: !human,
				onChange: (e) => setQ(e.target.value),
				onBlur: save,
				onKeyDown: keys
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "fl-label",
				children: "done when"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				"aria-label": "done when",
				placeholder: "observable done-when",
				value: d,
				readOnly: !human,
				onChange: (e) => setD(e.target.value),
				onBlur: save,
				onKeyDown: keys
			})
		]
	});
}
function TopBar() {
	const ctx = useRoom();
	const { room, me, presences } = ctx;
	const meta = useMeta(room);
	const trayOpen = useUi((s) => s.trayOpen);
	useCardsVersion(room);
	const phase = meta.phase ?? "diverge";
	let ghosts = 0;
	for (const c of room.cards().values()) if (c.state === "ghost") ghosts++;
	const people = [...presences].sort((a, b) => a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === "human" ? -1 : 1);
	const end = () => {
		tryRule(ctx, () => room.foldAll(me, presences));
		ui.set({ reelOpen: true });
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
		className: "topbar",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "title",
				children: meta.title ?? "Room"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "people",
				"data-testid": "people",
				children: people.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Halo, { p }, p.peerId))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FinishLine, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "phase",
				role: "group",
				"aria-label": "phase",
				"data-testid": "phase",
				children: PHASES.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: `chip ${p === phase ? "on" : ""}`,
					"aria-pressed": p === phase,
					onClick: () => p !== phase && tryRule(ctx, () => room.setPhase(me, p, presences)),
					children: p
				}, p))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				className: "drop",
				"data-testid": "drop",
				disabled: ghosts === 0,
				onClick: () => {
					const n = tryRule(ctx, () => room.drop(me));
					if (n) ctx.toast(`Dropped ${n} card${n === 1 ? "" : "s"}`);
				},
				children: ["Drop", ghosts ? ` (${ghosts})` : ""]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: "end",
				"data-testid": "end",
				onClick: end,
				children: "End"
			}),
			ctx.inviteLink && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: "invite",
				"data-testid": "invite",
				title: ctx.inviteLink,
				onClick: () => {
					navigator.clipboard?.writeText(ctx.inviteLink).catch(() => {});
					ctx.toast("invite link copied");
				},
				children: "Invite"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				className: `tray-toggle ${trayOpen ? "on" : ""}`,
				"data-testid": "tray-toggle",
				"aria-expanded": trayOpen,
				"aria-controls": "agent-tray",
				onClick: () => ui.set((s) => ({ trayOpen: !s.trayOpen })),
				children: ["Agents", ghosts ? ` (${ghosts})` : ""]
			}),
			ctx.collapse && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				className: "ripple-collapse",
				"data-testid": "ripple-collapse",
				title: "Zoom into the selected card (or the newest) and dock",
				onClick: () => ctx.collapse(),
				children: "⤓ Dock"
			})
		]
	});
}
// src/app/App.tsx
/** The canvas without its own ReactFlowProvider (<Ripple> provides one so the dock transition can drive the viewport). */
var RoomApp = (props) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Inner, { ...props });
function b64ToBytes(b64) {
	const s = atob(b64);
	const out = new Uint8Array(s.length);
	for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
	return out;
}
function Inner({ room, transport, me, agent, cull, test, hidden = false, collapse, inviteLink, apps }) {
	const [presences, setPresences] = (0, import_react.useState)([]);
	const [toasts, setToasts] = (0, import_react.useState)([]);
	const api = (0, import_react.useRef)(null);
	const open = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	const last = (0, import_react.useRef)({
		selection: [],
		cursor: null,
		viewport: {
			x: 0,
			y: 0,
			zoom: 1
		}
	});
	const focusFn = (0, import_react.useRef)(() => {});
	const eos = (0, import_react.useMemo)(() => /* @__PURE__ */ new Map(), []);
	const lastEos = (0, import_react.useRef)(null);
	const undoMgr = (0, import_react.useMemo)(() => new UndoManager(room.doc, {
		mergeInterval: 500,
		maxUndoSteps: 200
	}), [room]);
	const rf = Sn();
	(0, import_react.useEffect)(() => transport.onPresence((ps) => setPresences(ps)), [transport]);
	const pushPresence = (0, import_react.useCallback)(() => {
		const l = last.current;
		transport.setPresence({
			peerId: me.peerId,
			kind: "human",
			name: me.name,
			color: me.color,
			cursor: l.cursor,
			viewport: l.viewport,
			selection: [.../* @__PURE__ */ new Set([...l.selection, ...open.current])],
			headsDown: false
		});
	}, [transport, me]);
	(0, import_react.useEffect)(() => {
		pushPresence();
	}, [pushPresence]);
	const toast = (0, import_react.useCallback)((text, kind) => {
		const id = Math.random();
		setToasts((t) => [...t.slice(-3), {
			id,
			text,
			kind
		}]);
		setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4e3);
	}, []);
	const ctx = (0, import_react.useMemo)(() => ({
		room,
		transport,
		me,
		agent,
		presences,
		toast,
		eos,
		hidden,
		collapse,
		inviteLink,
		apps,
		setOpen: (id, o) => {
			if (o) open.current.add(id);
			else open.current.delete(id);
			pushPresence();
		},
		focusCard: (id) => focusFn.current(id),
		registerFocus: (fn) => {
			focusFn.current = fn;
		},
		publish: (p) => {
			last.current = p;
			pushPresence();
		},
		undo: (redo) => {
			if (redo) undoMgr.redo();
			else undoMgr.undo();
		}
	}), [
		room,
		transport,
		me,
		agent,
		presences,
		toast,
		eos,
		pushPresence,
		undoMgr,
		hidden,
		collapse,
		inviteLink,
		apps
	]);
	const stageEcho = (0, import_react.useCallback)((heard, cardIds, revs, intent, eosAt) => {
		const cards = cardIds.map((id) => room.card(id)).filter(Boolean);
		const right = cards.length ? Math.max(...cards.map((c) => c.x + c.w)) : api.current?.center().x ?? 0;
		const bottom = cards.length ? Math.max(...cards.map((c) => c.y + c.h)) : api.current?.center().y ?? 0;
		const rev = cardIds.length === 1 ? revs[cardIds[0]] : revs;
		try {
			const id = newId$1("ec");
			eos.set(id, eosAt);
			const size = defaultSize("echo");
			const at = freeSpot(room.cards().values(), Math.round(right + 24), Math.round(bottom + 16), size.w, size.h);
			return room.create(me, {
				id,
				type: "echo",
				...at,
				data: {
					heard,
					target: {
						cardIds,
						rev
					},
					intent
				}
			});
		} catch (e) {
			toast(e.message, "error");
			return;
		}
	}, [
		room,
		me,
		eos,
		toast
	]);
	const onInstruction = (0, import_react.useCallback)((text, ids, revs, eosAt) => {
		stageEcho(text, ids, revs, "patch", eosAt);
		const b = transport.bridge;
		if (b) {
			b.send({
				v: 0,
				type: "transcript",
				speakerPeerId: me.peerId,
				isOwner: true,
				text,
				final: true,
				ts: eosAt
			});
			sendContext(ids);
		}
	}, [
		stageEcho,
		transport,
		me
	]);
	const sendContext = (0, import_react.useCallback)((ids) => {
		const b = transport.bridge;
		if (!b) return;
		const vp = rf.getViewport();
		const meta = room.meta();
		b.send({
			v: 0,
			type: "context",
			selection: ids.map((id) => room.card(id)).filter(Boolean),
			viewport: vp,
			offscreen: [...room.cards().values()].filter((c) => !ids.includes(c.id)).slice(0, 200).map((c) => ({
				id: c.id,
				type: c.type,
				bounds: {
					x: c.x,
					y: c.y,
					w: c.w,
					h: c.h
				}
			})),
			finishLine: meta.finishLine,
			phase: meta.phase,
			decisions: room.decisions()
		});
	}, [
		transport,
		rf,
		room
	]);
	(0, import_react.useEffect)(() => {
		const b = transport.bridge;
		if (!b || !agent) return;
		const agentPresence = (status) => transport.setPresence({
			peerId: agent.peerId,
			kind: "agent",
			name: agent.name,
			color: "#7a5af8",
			ownerPeerId: me.peerId,
			selection: [],
			headsDown: false,
			status
		});
		let lastStatus;
		agentPresence();
		const t = setInterval(() => agentPresence(lastStatus), 1500);
		const off = b.onMessage(async (m) => {
			try {
				switch (m.type) {
					case "status":
						lastStatus = {
							text: m.text,
							...m.checks ? { checks: m.checks } : {}
						};
						agentPresence(lastStatus);
						break;
					case "echo": {
						const ids = m.target?.cardIds ?? [];
						const revs = typeof m.target?.rev === "number" ? Object.fromEntries(ids.map((id) => [id, m.target.rev])) : m.target?.rev ?? {};
						stageEcho(m.heard, ids, revs, m.intent, lastEos.current ?? Date.now());
						break;
					}
					case "propose":
						if (m.patch) {
							const tgt = room.card(m.patch.cardId);
							if (!tgt) throw new Error("patch target missing");
							if (tgt.rev !== m.patch.baseRev) {
								toast(`agent patch is stale (rev ${m.patch.baseRev} → ${tgt.rev})`, "error");
								break;
							}
							await agentWrite(room, transport, agent, (r) => r.proposePatch(agent, m.patch));
						} else if (m.card) {
							const { author: _a, createdAt: _c, rev: _r, ...rest } = m.card;
							await agentWrite(room, transport, agent, (r) => r.create(agent, {
								...rest,
								state: "ghost"
							}));
						}
						break;
					case "artifact": {
						for (const [sha, b64] of Object.entries(m.blobs ?? {})) {
							const bytes = b64ToBytes(b64);
							if (bytes.byteLength > 26214400) throw new Error("artifact blob over 25 MiB");
							if (await sha256Hex(bytes) !== sha) throw new Error("artifact blob hash mismatch");
							const mime = sha === m.card.data.snapshot?.sha256 ? "image/png" : "text/html";
							await transport.putBlob(bytes, mime);
						}
						const { author: _a, createdAt: _c, rev: _r, ...rest } = m.card;
						await agentWrite(room, transport, agent, (r) => r.create(agent, {
							...rest,
							type: "artifact",
							state: "ghost"
						}));
						break;
					}
					case "run_request":
						ui.set((s) => ({ runRequests: [...s.runRequests, {
							id: m.id,
							summary: m.summary,
							estSec: m.estSec,
							cardId: m.cardId
						}] }));
						break;
					case "consent": if (!m.granted) toast("agent pairing declined");
				}
			} catch (e) {
				toast(`agent: ${e.message}`, "error");
			}
		});
		return () => {
			off();
			clearInterval(t);
		};
	}, [
		transport,
		agent,
		me,
		room,
		stageEcho,
		toast
	]);
	(0, import_react.useEffect)(() => {
		if (!test) return;
		window.__room = {
			room,
			transport,
			me,
			agent,
			bridge: transport.bridge,
			ui,
			rf,
			api,
			eos,
			apps: apps?.room,
			transcript: (text, final, ts = Date.now()) => {
				if (final) lastEos.current = ts;
				transport.bridge?.send({
					v: 0,
					type: "transcript",
					speakerPeerId: me.peerId,
					isOwner: true,
					text,
					final,
					ts
				});
			}
		};
	}, [
		test,
		room,
		transport,
		me,
		agent,
		rf,
		eos,
		apps
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ctx.Provider, {
		value: ctx,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "app",
			"data-hidden": hidden || void 0,
			onDragOver: (e) => e.preventDefault(),
			onDrop: async (e) => {
				e.preventDefault();
				const f = e.dataTransfer.files?.[0];
				if (f) await addFile(ctx, api, f, rf.screenToFlowPosition({
					x: e.clientX,
					y: e.clientY
				}));
			},
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TopBar, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "main",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ToolRail, { api }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Canvas, {
							apiRef: api,
							cull
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AgentTray, {})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResumeChip, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(InstructionBox, { onSubmit: onInstruction }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UndoPatchBar, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Reel, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FullArtifact, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toasts, { toasts })
			]
		})
	});
}
Object.freeze({
	crop: Object.freeze({
		x: 0,
		y: 0,
		w: 1,
		h: 1
	}),
	rotation: 0,
	flipX: false
});
Object.freeze({
	zoom: 1,
	cx: .5,
	cy: .5
});
/** Validate a transform arriving over the wire. Returns null if invalid. */
function parseCropTransform(raw) {
	if (!raw || typeof raw !== "object") return null;
	const r = raw;
	const c = r.crop;
	const rot = r.rotation;
	if (!c || typeof c !== "object") return null;
	const nums = [
		c.x,
		c.y,
		c.w,
		c.h
	];
	if (!nums.every((n) => typeof n === "number" && Number.isFinite(n))) return null;
	const [x, y, w, h] = nums;
	if (w <= 0 || h <= 0 || x < 0 || y < 0 || x + w > 1 + 1e-9 || y + h > 1 + 1e-9) return null;
	if (rot !== 0 && rot !== 90 && rot !== 180 && rot !== 270) return null;
	return {
		crop: {
			x,
			y,
			w,
			h
		},
		rotation: rot,
		flipX: r.flipX === true
	};
}
// ../src/review/events.ts
/**
* Ripple visual-review wire events.
*
* Envelope follows kvnloo/ripple#2 (proposal, reviewed with z0live#29):
* {schema_version, session_id, capture_id, source_device, origin, image_ref,
*  image_sha256, dimensions, orientation, crop_transform, sequence, generation,
*  timestamp, event_type, payload}
*
* Event types: the issue's capture_open | annotation_delta | annotation_undo |
* annotation_commit | capture_close | handoff, plus three this surface needs:
* decision_pick (option selector), utterance (speech + restatement) and
* object_focus (what the owner is talking about), and card_intent (the owner acted
* inside a hosted ephemeral-ui card; see cards.ts). Every event also names the
* Ripple intent action it records: annotation | gate | declare.
*
* Coordinates in payloads are SOURCE-normalized (see geometry.ts).
*/
var SCHEMA_VERSION = "ripple.review/v1";
var EVENT_TYPES = [
	"capture_open",
	"annotation_delta",
	"annotation_undo",
	"annotation_commit",
	"capture_close",
	"handoff",
	"decision_pick",
	"utterance",
	"object_focus",
	"card_intent"
];
var ACTION_OF = {
	capture_open: null,
	annotation_delta: "annotation",
	annotation_undo: "annotation",
	annotation_commit: "annotation",
	capture_close: null,
	handoff: null,
	decision_pick: "gate",
	utterance: "declare",
	object_focus: "declare",
	card_intent: "declare"
};
var MAX_POINTS = 4096;
var MAX_TEXT = 2e3;
var isStr = (v) => typeof v === "string" && v.length > 0 && v.length <= 256;
var isInt = (v) => typeof v === "number" && Number.isInteger(v) && v >= 0;
function parsePts(raw) {
	if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_POINTS) return null;
	const out = [];
	for (const p of raw) {
		if (!p || typeof p !== "object") return null;
		const { x, y } = p;
		if (typeof x !== "number" || typeof y !== "number" || !Number.isFinite(x) || !Number.isFinite(y)) return null;
		if (x < -.5 || x > 1.5 || y < -.5 || y > 1.5) return null;
		out.push({
			x,
			y
		});
	}
	return out;
}
/**
* Boundary parser: takes `unknown` (AGENTS.md: parsers take unknown at the
* boundary). Returns a typed envelope or an error string. Rejects stale
* schema, invalid transforms, oversized strokes and unknown event types.
*/
function parseEnvelope(raw) {
	if (!raw || typeof raw !== "object") return {
		ok: false,
		error: "not an object"
	};
	const r = raw;
	if (r.schema_version !== SCHEMA_VERSION) return {
		ok: false,
		error: "schema_version"
	};
	for (const k of [
		"session_id",
		"capture_id",
		"source_device"
	]) if (!isStr(r[k])) return {
		ok: false,
		error: k
	};
	if (!isInt(r.sequence) || !isInt(r.generation)) return {
		ok: false,
		error: "sequence/generation"
	};
	if (typeof r.timestamp !== "number" || !Number.isFinite(r.timestamp)) return {
		ok: false,
		error: "timestamp"
	};
	if (!EVENT_TYPES.includes(r.event_type)) return {
		ok: false,
		error: "event_type"
	};
	if (r.origin !== "user" && r.origin !== "agent") return {
		ok: false,
		error: "origin"
	};
	let crop = null;
	if (r.crop_transform != null) {
		crop = parseCropTransform(r.crop_transform);
		if (!crop) return {
			ok: false,
			error: "crop_transform"
		};
	}
	const et = r.event_type;
	const p = r.payload ?? {};
	if (typeof p !== "object") return {
		ok: false,
		error: "payload"
	};
	if (et === "annotation_delta") {
		const s = p.stroke;
		if (!s || !isStr(s.stroke_id) || !parsePts(s.points)) return {
			ok: false,
			error: "stroke"
		};
		if (typeof s.text === "string" && s.text.length > MAX_TEXT) return {
			ok: false,
			error: "stroke.text"
		};
		if (r.origin === "agent" && p.suggested !== true) return {
			ok: false,
			error: "agent mark must be suggested"
		};
	}
	if (et === "annotation_undo" && (!isStr(p.stroke_id) || typeof p.undone !== "boolean")) return {
		ok: false,
		error: "undo"
	};
	if (et === "decision_pick" && (!isStr(p.card_id) || !isStr(p.pick))) return {
		ok: false,
		error: "pick"
	};
	if (et === "utterance") {
		if (!isStr(p.utterance_id) || typeof p.text !== "string" || p.text.length > MAX_TEXT) return {
			ok: false,
			error: "utterance"
		};
		if (!Array.isArray(p.words) || p.words.length > 2e3) return {
			ok: false,
			error: "utterance.words"
		};
	}
	if (et === "card_intent") {
		if (r.origin !== "user") return {
			ok: false,
			error: "card_intent origin"
		};
		if (!isDocName(p.doc) || !isStr(p.kind) || !isStr(p.app) || !isStr(p.eui_action)) return {
			ok: false,
			error: "card_intent"
		};
		if (typeof p.label !== "string" || p.label.length > LIMITS.label) return {
			ok: false,
			error: "card_intent.label"
		};
		if (!Array.isArray(p.ids) || p.ids.length > LIMITS.ids || !p.ids.every((x) => typeof x === "string" && x.length <= 200)) return {
			ok: false,
			error: "card_intent.ids"
		};
		if (p.authority !== "none") return {
			ok: false,
			error: "card_intent.authority"
		};
	}
	const dims = r.dimensions;
	return {
		ok: true,
		event: {
			schema_version: SCHEMA_VERSION,
			session_id: r.session_id,
			capture_id: r.capture_id,
			source_device: r.source_device,
			origin: r.origin,
			image_ref: typeof r.image_ref === "string" ? r.image_ref : null,
			image_sha256: typeof r.image_sha256 === "string" ? r.image_sha256 : null,
			dimensions: dims && isInt(dims.w) && isInt(dims.h) ? {
				w: dims.w,
				h: dims.h
			} : null,
			orientation: [
				0,
				90,
				180,
				270
			].includes(r.orientation) ? r.orientation : 0,
			crop_transform: crop,
			sequence: r.sequence,
			generation: r.generation,
			timestamp: r.timestamp,
			event_type: et,
			action: ACTION_OF[et],
			payload: p
		}
	};
}
/** Client-side sequencer: monotonic sequence within a generation. */
var Sequencer = class {
	session_id;
	source_device;
	generation;
	seq;
	constructor(session_id, source_device, generation, start = 0) {
		this.session_id = session_id;
		this.source_device = source_device;
		this.generation = generation;
		this.seq = start;
	}
	next() {
		this.seq += 1;
		return this.seq;
	}
	make(event_type, capture_id, payload, img, now = Date.now()) {
		return {
			schema_version: SCHEMA_VERSION,
			session_id: this.session_id,
			capture_id,
			source_device: this.source_device,
			origin: "user",
			image_ref: img?.ref ?? null,
			image_sha256: img?.sha256 ?? null,
			dimensions: img ? {
				w: img.w,
				h: img.h
			} : null,
			orientation: 0,
			crop_transform: img?.crop ?? null,
			sequence: this.next(),
			generation: this.generation,
			timestamp: now,
			event_type,
			action: ACTION_OF[event_type],
			payload
		};
	}
};
// src/ripple/events.ts
/**
* Ripple's own events, applied to the room. No second UI protocol: the wire
* format is ripple's visual-review envelope (`src/review/events.ts`,
* `ripple.review/v1`), parsed at the boundary by its own `parseEnvelope`, and
* the mapping is keyed on the Ripple intent action each event already carries:
*
*   annotation  annotation_delta  user  → ink on the target card (`data.ink`, a direct human edit)
*                                 agent → a patch proposal staging that ink beside the target
*                                          (`suggested: true` is required by the parser; host-checked)
*               annotation_undo   user  → removes that stroke from the target's ink
*   gate        decision_pick     card_id = a pending run_request id → approve (pick "approve") or
*                                          decline (any other pick); logs `hand_outcome`
*                                 card_id = a variant_set → pick marks that variant +1
*                                 card_id = a poll → pick is the option index → vote
*   declare     utterance         confirmed only; capture_id "finish-line" → the Finish Line
*                                 ("<question> done when <observable>"), otherwise → a decision
*                                 (decision card + the shared decision log), linked to capture_id
*                                 when that is a card
*               object_focus      no doc change: the canvas focuses that card
*               card_intent       no doc change (context for the agent only; never an approval)
*
* Agent-origin gate/declare events are refused: an agent never approves its
* own run, sets the Finish Line or logs a decision.
*/
var FINISH_LINE_CAPTURE = "finish-line";
var norm = (v) => Math.min(1, Math.max(0, v));
/** Source-normalized stroke (0..1 of the target) → ink in the target card's own pixels. */
function inkFromStroke(s, target, by) {
	const pts = s.points.map((p, i) => [
		Math.round(norm(p.x) * target.w * 10) / 10,
		Math.round(norm(p.y) * target.h * 10) / 10,
		s.pressure?.[i] ?? .5
	]);
	return {
		id: s.stroke_id,
		points: pts,
		color: s.color || "#e5484d",
		size: Math.max(1, Math.min(24, s.width || 4)),
		by
	};
}
/** "Ship the beta — done when 3 people finish onboarding" → {question, doneWhen}. */
function splitFinishLine(text) {
	const m = /^(.*?)[\s—–-]*\bdone when\b[:\s]*(.*)$/is.exec(text.trim());
	if (!m) return {
		question: text.trim(),
		doneWhen: ""
	};
	return {
		question: m[1].trim().replace(/[\s—–-]+$/, ""),
		doneWhen: m[2].trim()
	};
}
async function applyRippleEvent(t, raw) {
	const parsed = parseEnvelope(raw);
	if (!parsed.ok) return {
		ok: false,
		error: `ripple event rejected: ${parsed.error}`
	};
	const e = parsed.event;
	const p = e.payload;
	const { room, me } = t;
	try {
		switch (e.event_type) {
			case "annotation_delta": {
				const target = room.card(e.capture_id);
				if (!target) return {
					ok: false,
					error: `annotation target ${e.capture_id} not on the board`
				};
				if (e.origin === "agent") {
					const agent = t.agent;
					if (!agent) return {
						ok: false,
						error: "agent annotation but no agent is paired on this tab"
					};
					const ink = [...target.data.ink ?? [], inkFromStroke(p.stroke, target, agent.peerId)];
					const prop = await agentWrite(room, t.transport, agent, (r) => r.proposePatch(agent, {
						cardId: target.id,
						baseRev: target.rev,
						data: { ink }
					}));
					return {
						ok: true,
						action: e.action,
						effect: "patch",
						cardId: prop.id
					};
				}
				const ink = [...(target.data.ink ?? []).filter((s) => s.id !== p.stroke.stroke_id), inkFromStroke(p.stroke, target, me.peerId)];
				room.update(me, target.id, { data: { ink } });
				return {
					ok: true,
					action: e.action,
					effect: "ink",
					cardId: target.id
				};
			}
			case "annotation_undo": {
				if (e.origin !== "user") return {
					ok: false,
					error: "only the owner undoes annotations"
				};
				const target = room.card(e.capture_id);
				if (!target) return {
					ok: false,
					error: `annotation target ${e.capture_id} not on the board`
				};
				if (p.undone !== true) return {
					ok: true,
					action: e.action,
					effect: "none",
					cardId: target.id
				};
				const ink = (target.data.ink ?? []).filter((s) => s.id !== p.stroke_id);
				room.update(me, target.id, { data: { ink } });
				return {
					ok: true,
					action: e.action,
					effect: "ink_undo",
					cardId: target.id
				};
			}
			case "decision_pick": {
				if (e.origin !== "user") return {
					ok: false,
					error: "gate events come from the owner only"
				};
				const id = p.card_id, pick = p.pick;
				const run = ui.get().runRequests.find((r) => r.id === id);
				if (run) {
					const approved = pick === "approve";
					ui.set((s) => ({
						runRequests: s.runRequests.filter((r) => r.id !== id),
						runOutcomes: [...s.runOutcomes, {
							id,
							summary: run.summary,
							approved
						}]
					}));
					room.logEvent("hand_outcome", me.peerId, {
						runId: id,
						approved,
						via: "ripple",
						...run.cardId ? { cardId: run.cardId } : {}
					});
					return {
						ok: true,
						action: e.action,
						effect: approved ? "run_approved" : "run_declined",
						runId: id
					};
				}
				const card = room.card(id);
				if (card?.type === "variant_set") {
					if (!(card.data.variantIds ?? []).includes(pick)) return {
						ok: false,
						error: `${pick} is not a variant of ${id}`
					};
					room.setMark(me, id, pick, 1);
					return {
						ok: true,
						action: e.action,
						effect: "mark",
						cardId: id
					};
				}
				if (card?.type === "poll") {
					const i = Number(pick);
					if (!Number.isInteger(i) || i < 0 || i >= (card.data.options ?? []).length) return {
						ok: false,
						error: `bad poll option ${pick}`
					};
					room.vote(me, id, i);
					return {
						ok: true,
						action: e.action,
						effect: "vote",
						cardId: id
					};
				}
				return {
					ok: false,
					error: `nothing to gate for ${id}`
				};
			}
			case "utterance": {
				if (e.origin !== "user") return {
					ok: false,
					error: "declarations come from the owner only"
				};
				if (p.confirmed !== true) return {
					ok: true,
					action: e.action,
					effect: "none"
				};
				const text = String(p.restatement || p.text || "").trim();
				if (!text) return {
					ok: false,
					error: "empty declaration"
				};
				if (e.capture_id === "finish-line") {
					room.setFinishLine(me, splitFinishLine(text));
					return {
						ok: true,
						action: e.action,
						effect: "finish_line"
					};
				}
				const near = room.card(e.capture_id);
				const size = defaultSize("decision");
				const at = near ? freeSpot(room.cards().values(), near.x + near.w + 24, near.y, size.w, size.h) : freeSpot(room.cards().values(), 0, 0, size.w, size.h);
				const card = room.transact(() => {
					const c = room.create(me, {
						type: "decision",
						...at,
						data: { text }
					});
					room.addDecision(me, text, near ? [c.id, near.id] : [c.id]);
					return c;
				});
				return {
					ok: true,
					action: e.action,
					effect: "decision",
					cardId: card.id
				};
			}
			case "object_focus": return {
				ok: true,
				action: e.action,
				effect: room.card(e.capture_id) ? "focus" : "none",
				cardId: e.capture_id
			};
			default: return {
				ok: true,
				action: e.action,
				effect: "none"
			};
		}
	} catch (err) {
		return {
			ok: false,
			error: err.message
		};
	}
}
/** Builds the dock's own events with ripple's sequencer (one per tab). */
function rippleSequencer(sessionId, device) {
	return new Sequencer(sessionId, device, Date.now() % 0x7fffffff >>> 0, 0);
}
function declareEvent(seq, captureId, text) {
	const id = `u_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
	return seq.make("utterance", captureId, {
		utterance_id: id,
		card_id: captureId,
		candidate_id: null,
		t0: Date.now(),
		text,
		words: [],
		focus: null,
		restatement: text,
		confirmed: true,
		rule: false
	});
}
function gateEvent(seq, cardId, pick) {
	return seq.make("decision_pick", cardId, {
		card_id: cardId,
		pick
	});
}
function nextDepth(d) {
	return d === 0 ? 1 : d === 1 ? 2 : 0;
}
function depthLabel(d) {
	return d === 0 ? "unit" : d === 1 ? "pattern" : "node";
}
/** Same limits as the canvas's <ReactFlow minZoom maxZoom>. */
var MIN_ZOOM = .05;
var clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
/** Bounding box of cards (flow coordinates); null for none. */
function bbox(cards) {
	let x0 = 1e400, y0 = 1e400, x1 = -1e400, y1 = -1e400;
	for (const c of cards) {
		x0 = Math.min(x0, c.x);
		y0 = Math.min(y0, c.y);
		x1 = Math.max(x1, c.x + c.w);
		y1 = Math.max(y1, c.y + c.h);
	}
	return Number.isFinite(x0) ? {
		x: x0,
		y: y0,
		w: Math.max(1, x1 - x0),
		h: Math.max(1, y1 - y0)
	} : null;
}
/** Viewport that shows flow rect `b` centred inside screen rect `s` (stage coordinates). */
function viewportFor(b, s, pad = .1, maxZoom = 4) {
	const zoom = clamp(Math.min(s.w / (b.w * (1 + 2 * pad)), s.h / (b.h * (1 + 2 * pad))), MIN_ZOOM, maxZoom);
	return {
		zoom,
		x: s.x + s.w / 2 - (b.x + b.w / 2) * zoom,
		y: s.y + s.h / 2 - (b.y + b.h / 2) * zoom
	};
}
/** Flow point at the centre of screen rect `s` under viewport `v`. */
function flowCenter(v, s) {
	return {
		x: (s.x + s.w / 2 - v.x) / v.zoom,
		y: (s.y + s.h / 2 - v.y) / v.zoom
	};
}
var ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
/**
* Viewport at eased time `e` of a zoom from (`a` seen in screen rect `sa`) to (`b` seen in `sb`):
* zoom is interpolated in log space and the anchored flow point moves with the screen anchor,
* so the motion reads as one continuous zoom rather than a pan plus a scale.
*/
function lerpViewport(a, sa, b, sb, e) {
	const ca = flowCenter(a, sa), cb = flowCenter(b, sb);
	const zoom = Math.exp(Math.log(a.zoom) + (Math.log(b.zoom) - Math.log(a.zoom)) * e);
	const c = {
		x: ca.x + (cb.x - ca.x) * e,
		y: ca.y + (cb.y - ca.y) * e
	};
	const s = {
		x: sa.x + sa.w / 2 + (sb.x + sb.w / 2 - sa.x - sa.w / 2) * e,
		y: sa.y + sa.h / 2 + (sb.y + sb.h / 2 - sa.y - sa.h / 2) * e
	};
	return {
		zoom,
		x: s.x - c.x * zoom,
		y: s.y - c.y * zoom
	};
}
/** CSS inset() that clips a W×H stage to rect `r`, interpolated toward the full stage by `e` (0 = r, 1 = full). */
function clipInset(r, W, H, e, radius = 14) {
	const k = 1 - e;
	const top = r.y * k, left = r.x * k, right = (W - r.x - r.w) * k, bottom = (H - r.y - r.h) * k;
	return `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(1)}px ${left.toFixed(1)}px round ${(radius * k).toFixed(1)}px)`;
}
/**
* Expand target: the whole board in the full stage at most at 100%, and always farther out than
* where we start (the dock view is one card fitted into the dock), so expanding is a zoom out.
*/
function expandTarget(board, focus, stage, start) {
	const b = board ?? focus;
	const z = Math.max(MIN_ZOOM, Math.min(b ? viewportFor(b, stage, .08, 1).zoom : start.zoom, start.zoom * .85));
	if (!b) return {
		zoom: z,
		x: start.x,
		y: start.y
	};
	return {
		zoom: z,
		x: stage.x + stage.w / 2 - (b.x + b.w / 2) * z,
		y: stage.y + stage.h / 2 - (b.y + b.h / 2) * z
	};
}
/** Two-finger distance tracker: `true` once fingers close by `ratio` (a pinch = zoom out). */
function pinchedOut(start, now, ratio = .75) {
	return start > 0 && now / start <= ratio;
}
// src/ripple/Dock.tsx
/**
* Ripple at its smallest size: the docked intent surface Dash mounts, plus a
* live view of the room it belongs to.
*
* Strip (DOM port of the IntentSurface, incomplete/cursor/intent-surface-e30f
* src/Ripple.tsx @ 4579bd9): unresolved-intent chips · the intent node (tap:
* unit → pattern → node) · declare field · expand. Below it: Finish Line, phase
* chip, the last 3 cards, agent halos with `checks p/t`, and pending run
* requests the owner can gate from here.
*
* Everything the dock does is a Ripple event (`declare`, `gate`), applied to the
* same room the canvas shows. Pinch (two fingers closing, or ctrl+wheel out) or
* the ⤢ button expands to the canvas.
*/
/** What the dock lists: the newest cards the canvas shows (focus first), at most 3. */
function dockCards(cards, phase, focusId) {
	const list = canvasCards(cards, phase).filter((c) => c.type !== "stroke" && c.state !== "folded" && !c.data.patchOf);
	list.sort((a, b) => b.createdAt - a.createdAt || (a.id < b.id ? 1 : -1));
	const focus = focusId ? list.find((c) => c.id === focusId) : void 0;
	return (focus ? [focus, ...list.filter((c) => c !== focus)] : list).slice(0, 3);
}
function cardLine(c) {
	return receiptLine(c).replace(/^[a-z_]+ · /, "");
}
function Dock({ boot, focusId, onExpand, onDeclare, onGate, status }) {
	const { room, transport } = boot;
	const meta = useMeta(room);
	const ver = useCardsVersion(room);
	const [presences, setPresences] = (0, import_react.useState)([]);
	(0, import_react.useEffect)(() => transport.onPresence(setPresences), [transport]);
	const [roomStatus, setRoomStatus] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => transport.onStatus?.(setRoomStatus), [transport]);
	const runs = useUi((s) => s.runRequests);
	const outcomes = useUi((s) => s.runOutcomes);
	const phase = meta.phase ?? "diverge";
	const cards = (0, import_react.useMemo)(() => dockCards(room.cards(), phase, focusId), [
		room,
		ver,
		phase,
		focusId
	]);
	const appCards = useAppCards(boot.apps?.room);
	const agents = presences.filter((p) => p.kind === "agent");
	const fl = meta.finishLine;
	const chips = [];
	if (!fl?.question) chips.push({
		id: "fl",
		text: "finish line?",
		target: "question"
	});
	else if (!fl.doneWhen) chips.push({
		id: "dw",
		text: "done when?",
		target: "doneWhen"
	});
	const [target, setTarget] = (0, import_react.useState)(!fl?.question ? "question" : "decision");
	(0, import_react.useEffect)(() => {
		setTarget((t) => !fl?.question ? "question" : t === "question" ? "decision" : t);
	}, [fl?.question]);
	const [depth, setDepth] = (0, import_react.useState)(2);
	const [draft, setDraft] = (0, import_react.useState)("");
	const input = (0, import_react.useRef)(null);
	const declare = () => {
		const text = draft.trim();
		if (!text) return;
		if (target === "question") onDeclare(FINISH_LINE_CAPTURE, text);
		else if (target === "doneWhen") onDeclare(FINISH_LINE_CAPTURE, `${fl?.question ?? ""} done when ${text}`);
		else onDeclare(cards[0]?.id ?? "room", text);
		setDraft("");
		setTarget("decision");
	};
	const touches = (0, import_react.useRef)(/* @__PURE__ */ new Map());
	const pinchStart = (0, import_react.useRef)(0);
	const dist = () => {
		const [a, b] = [...touches.current.values()];
		return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
	};
	const placeholder = target === "question" ? "What is the one question? (Finish Line)" : target === "doneWhen" ? "Done when… (observable)" : "Declare intent (logs a decision)";
	const preview = fl?.question ? fl.question : "Declare intent";
	const ro = roomStatus?.readOnly;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "ripple-dock-body",
		"data-testid": "ripple-dock",
		"aria-label": "Ripple",
		onPointerDown: (e) => {
			if (e.pointerType !== "touch") return;
			touches.current.set(e.pointerId, {
				x: e.clientX,
				y: e.clientY
			});
			if (touches.current.size === 2) pinchStart.current = dist();
		},
		onPointerMove: (e) => {
			if (!touches.current.has(e.pointerId)) return;
			touches.current.set(e.pointerId, {
				x: e.clientX,
				y: e.clientY
			});
			if (touches.current.size === 2 && pinchedOut(pinchStart.current, dist())) {
				touches.current.clear();
				pinchStart.current = 0;
				onExpand();
			}
		},
		onPointerUp: (e) => {
			touches.current.delete(e.pointerId);
		},
		onPointerCancel: (e) => {
			touches.current.delete(e.pointerId);
		},
		onWheel: (e) => {
			if (e.ctrlKey && e.deltaY > 0) onExpand();
		},
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "ripple-strip",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: "ripple-node",
					"data-testid": "ripple-node",
					"data-depth": depthLabel(depth),
					"aria-label": `Intent node ${depthLabel(depth)}`,
					onClick: () => setDepth(nextDepth),
					children: depth === 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "pattern",
						children: [
							0,
							1,
							2
						].map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dot" }, i))
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `unit ${depth === 2 ? "node" : ""}` })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "ripple-declare",
					children: [
						chips.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "ripple-chips",
							"aria-label": "Unresolved intent",
							children: chips.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								className: `ripple-chip ${target === c.target ? "on" : ""}`,
								"data-testid": `chip-${c.id}`,
								onClick: () => {
									setTarget(c.target);
									input.current?.focus();
								},
								children: c.text
							}, c.id))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							ref: input,
							"data-testid": "ripple-declare",
							"aria-label": "Declare intent",
							placeholder,
							value: draft,
							disabled: !!ro,
							onChange: (e) => setDraft(e.target.value),
							onKeyDown: (e) => {
								e.stopPropagation();
								if (e.key === "Enter") declare();
							}
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "ripple-preview",
							title: preview,
							children: preview
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: "ripple-expand",
					"data-testid": "ripple-expand",
					"aria-label": "Open the canvas",
					title: "Open the canvas (pinch out)",
					onClick: onExpand,
					children: "⤢"
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "ripple-live",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "ripple-fl",
					"data-testid": "dock-finish-line",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "fl-label",
							children: "Finish line"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: fl?.question || "—" }),
						fl?.doneWhen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "dw",
							children: [" · done when ", fl.doneWhen]
						}) : null
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "ripple-row",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "chip on ripple-phase",
							"data-testid": "dock-phase",
							children: phase
						}),
						ro && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "ripple-ro",
							"data-testid": "dock-readonly",
							children: "host offline · read-only"
						}),
						status && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "ripple-status",
							"data-testid": "dock-status",
							children: status
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "ripple-halos",
							children: agents.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `ripple-halo ${a.headsDown ? "heads-down" : a.status?.text ? "working" : "idle"}`,
								"data-testid": "dock-halo",
								"data-peer": a.peerId,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "avatar",
										children: "◆"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "pname",
										children: a.name
									}),
									a.status?.text ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "pstatus",
										children: [" ", a.status.text]
									}) : null,
									a.status?.checks ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "checks",
										"data-testid": "dock-checks",
										children: [" ", checksLabel(a.status.checks)]
									}) : null
								]
							}, a.peerId))
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
					className: "ripple-cards",
					"aria-label": "Latest cards",
					children: [
						cards.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							"data-testid": "dock-card",
							"data-card-id": c.id,
							"data-card-type": c.type,
							className: c.id === focusId ? "focus" : void 0,
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "type",
									children: c.type
								}),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "line",
									children: cardLine(c)
								}),
								c.checks ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "checks",
									children: [" · ", checksLabel(c.checks)]
								}) : null
							]
						}, c.id)),
						appCards.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
							"data-testid": "dock-card",
							"data-card-id": c.id,
							"data-card-type": "app",
							className: "app",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "type",
									children: "app"
								}),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "line",
									"data-testid": "dock-app-line",
									children: appLine(c)
								})
							]
						}, c.id)),
						cards.length + appCards.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
							className: "empty",
							children: "No cards yet"
						})
					]
				}),
				runs.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "ripple-run",
					"data-testid": "dock-run",
					"data-run-id": r.id,
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							"Run: ",
							r.summary,
							" (~",
							r.estSec,
							"s)"
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							"data-testid": "dock-run-approve",
							onClick: () => onGate(r.id, "approve"),
							children: "Approve"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							"data-testid": "dock-run-decline",
							onClick: () => onGate(r.id, "decline"),
							children: "Not now"
						})
					]
				}, r.id)),
				outcomes.slice(-1).map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "ripple-run-outcome",
					"data-testid": "dock-run-outcome",
					children: [
						"run ",
						o.id,
						": ",
						o.approved ? "approved" : "not approved"
					]
				}, o.id))
			]
		})]
	});
}
// src/ripple/Ripple.tsx
/**
* <Ripple mode="dock" | "canvas" roomLink? />: one object, two sizes.
*
* One room per Ripple: the transport, the LoroDoc and the `Room` are opened once
* (`openRoom`) and both sizes render them. The canvas stays mounted while
* docked (inert and invisible, so the owner's agent bridge and presence keep
* running); the dock is drawn over it. Switching size is a continuous zoom on
* one clock: the stage's clip grows from the dock's rect to the full stage while
* the React Flow viewport zooms out from the cards the dock was showing to the
* whole board, and the reverse for "zoom into card". No page swap, no reload.
*
* Host integration (Dash): Dash opens Ripple as a stage link served by bin/ripple-review; events
* reach the agent through that server (`onRippleEvent` → /api/events, see ./served.ts), and
* `fit` makes the dock fill the stage, which Dash does not resize. For a native host that
* listens (Dash's ArtifactStage sets no onMessage today), size changes and Ripple events are
* also posted to `window.ReactNativeWebView` when present ({ripple: "mode", mode} and
* {ripple: "event", event}); a native host injects events into the page with
* `window.postMessage({ripple: "event", event}, location.origin)` (same window
* and origin only), an embedding React host with `handle.ingest(raw)`.
* No React Native import: RN stays an optional peer of the package.
*/
var native = () => globalThis.ReactNativeWebView;
function Ripple(props) {
	const [boot, setBoot] = (0, import_react.useState)(props.boot ?? null);
	const [err, setErr] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (props.boot) {
			setBoot(props.boot);
			return;
		}
		let dead = false;
		openRoom({
			...props.options,
			roomLink: props.roomLink
		}).then((b) => {
			if (!dead) setBoot(b);
		}, (e) => setErr(String(e?.message ?? e)));
		return () => {
			dead = true;
		};
	}, [props.boot, props.roomLink]);
	if (err) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "ripple-error",
		role: "alert",
		children: ["Ripple could not open the room: ", err]
	});
	if (!boot) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "ripple-loading",
		"data-testid": "ripple-loading",
		children: "joining…"
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(pa, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sized, {
		...props,
		boot
	}) });
}
function Sized(props) {
	const { boot } = props;
	const rf = Sn();
	const [mode, setMode] = (0, import_react.useState)(props.mode ?? "canvas");
	const [anim, setAnim] = (0, import_react.useState)(null);
	const [focusId, setFocusId] = (0, import_react.useState)(props.focus ?? null);
	const [status, setStatus] = (0, import_react.useState)(null);
	const root = (0, import_react.useRef)(null);
	const stage = (0, import_react.useRef)(null);
	const dock = (0, import_react.useRef)(null);
	const modeRef = (0, import_react.useRef)(mode);
	modeRef.current = mode;
	const busy = (0, import_react.useRef)(false);
	const seq = (0, import_react.useMemo)(() => props.sequencer ?? rippleSequencer(boot.transport.roomId || "room", `${/Android|iPhone/.test(navigator.userAgent) ? "phone" : "web"}-${boot.me.peerId}`.slice(0, 64)), [boot, props.sequencer]);
	const announce = (0, import_react.useCallback)((m) => {
		props.onModeChange?.(m);
		native()?.postMessage(JSON.stringify({
			ripple: "mode",
			mode: m
		}));
	}, [props.onModeChange]);
	const rects = (0, import_react.useCallback)(() => {
		const r = root.current.getBoundingClientRect();
		const d = dock.current?.getBoundingClientRect();
		return {
			full: {
				x: 0,
				y: 0,
				w: r.width,
				h: r.height
			},
			dockR: d ? {
				x: d.left - r.left,
				y: d.top - r.top,
				w: d.width,
				h: d.height
			} : {
				x: 0,
				y: r.height - 200,
				w: r.width,
				h: 200
			}
		};
	}, []);
	const run = (0, import_react.useCallback)((from, sFrom, to, sTo, clip, dockOpacity, done) => {
		const t0 = performance.now();
		const st = stage.current, dk = dock.current;
		const frame = (now) => {
			const t = Math.min(1, (now - t0) / 520);
			const e = ease(t);
			st.style.clipPath = clip(e);
			rf.setViewport(lerpViewport(from, sFrom, to, sTo, e));
			if (dk) dk.style.opacity = String(dockOpacity(e));
			if (t < 1) requestAnimationFrame(frame);
			else done();
		};
		requestAnimationFrame(frame);
	}, [rf]);
	const expand = (0, import_react.useCallback)(() => new Promise((resolve) => {
		if (modeRef.current === "canvas" || busy.current) return resolve();
		busy.current = true;
		setAnim({
			dir: "out",
			resolve
		});
	}), []);
	const collapse = (0, import_react.useCallback)((cardId) => new Promise((resolve) => {
		if (modeRef.current === "dock" || busy.current) return resolve();
		const sel = rf.getNodes().filter((n) => n.selected).map((n) => n.id);
		const phase = boot.room.phase();
		const id = cardId ?? sel[0] ?? dockCards(boot.room.cards(), phase)[0]?.id;
		busy.current = true;
		setAnim({
			dir: "in",
			cardId: id,
			resolve
		});
	}), [rf, boot]);
	(0, import_react.useEffect)(() => {
		if (!anim) return;
		const { full, dockR } = rects();
		const finish = (m) => {
			stage.current.style.clipPath = m === "canvas" ? "" : clipInset(dockR, full.w, full.h, 0);
			if (dock.current) dock.current.style.opacity = "";
			setMode(m);
			setAnim(null);
			busy.current = false;
			announce(m);
			anim.resolve();
		};
		if (anim.dir === "out") {
			const focus = dockCards(boot.room.cards(), boot.room.phase(), focusId)[0] ?? null;
			const board = bbox([...boot.room.cards().values()].filter((c) => c.state !== "folded"));
			const from = focus ? viewportFor(focus, dockR, .05) : rf.getViewport();
			const to = expandTarget(board, focus, full, from);
			rf.setViewport(from);
			run(from, dockR, to, full, (e) => clipInset(dockR, full.w, full.h, e), (e) => Math.max(0, 1 - e * 2.2), () => {
				setFocusId(null);
				finish("canvas");
			});
		} else {
			const card = anim.cardId ? boot.room.card(anim.cardId) : void 0;
			const from = rf.getViewport();
			const to = card ? viewportFor(card, dockR, .05) : {
				...from,
				zoom: from.zoom * 2
			};
			setFocusId(card?.id ?? null);
			run(from, full, to, dockR, (e) => clipInset(dockR, full.w, full.h, 1 - e), (e) => Math.max(0, e * 2.2 - 1.2), () => finish("dock"));
		}
	}, [anim]);
	const lastPropMode = (0, import_react.useRef)(props.mode);
	(0, import_react.useEffect)(() => {
		if (props.mode === lastPropMode.current) return;
		lastPropMode.current = props.mode;
		if (!props.mode || props.mode === modeRef.current) return;
		props.mode === "canvas" ? expand() : collapse();
	}, [
		props.mode,
		expand,
		collapse
	]);
	(0, import_react.useEffect)(() => {
		if (mode !== "dock" || anim) return;
		let raf = 0;
		const apply = () => {
			cancelAnimationFrame(raf);
			raf = requestAnimationFrame(() => {
				if (busy.current) return;
				const { full, dockR } = rects();
				if (stage.current) stage.current.style.clipPath = clipInset(dockR, full.w, full.h, 0);
				const focus = dockCards(boot.room.cards(), boot.room.phase(), focusId)[0];
				if (focus) rf.setViewport(viewportFor(focus, dockR, .05));
			});
		};
		apply();
		const ro = new ResizeObserver(apply);
		if (root.current) ro.observe(root.current);
		if (dock.current) ro.observe(dock.current);
		const off = boot.room.subscribe(apply);
		return () => {
			ro.disconnect();
			off();
			cancelAnimationFrame(raf);
		};
	}, [
		mode,
		anim,
		rects,
		boot,
		focusId,
		rf
	]);
	const ingest = (0, import_react.useCallback)(async (raw) => {
		const r = await applyRippleEvent({
			room: boot.room,
			transport: boot.transport,
			me: boot.me,
			agent: boot.agent
		}, raw);
		setStatus(r.ok ? null : r.error);
		if (r.ok && r.effect === "focus" && r.cardId) {
			const c = boot.room.card(r.cardId);
			if (c && modeRef.current === "dock") setFocusId(c.id);
			else if (c) rf.fitBounds({
				x: c.x,
				y: c.y,
				width: c.w,
				height: c.h
			}, {
				padding: .5,
				duration: 250
			});
		}
		return r;
	}, [boot, rf]);
	const emit = (0, import_react.useCallback)(async (env) => {
		const r = await ingest(env);
		if (r.ok) {
			props.onRippleEvent?.(env);
			native()?.postMessage(JSON.stringify({
				ripple: "event",
				event: env
			}));
		}
		return r;
	}, [ingest, props.onRippleEvent]);
	(0, import_react.useEffect)(() => {
		const onMsg = (ev) => {
			if (ev.source !== window || ev.origin !== location.origin) return;
			const d = ev.data;
			if (!d || typeof d !== "object" || d.ripple !== "event") return;
			ingest(d.event);
		};
		window.addEventListener("message", onMsg);
		return () => window.removeEventListener("message", onMsg);
	}, [ingest]);
	const handle = (0, import_react.useMemo)(() => ({
		mode: () => modeRef.current,
		expand,
		collapse,
		ingest,
		boot
	}), [
		expand,
		collapse,
		ingest,
		boot
	]);
	(0, import_react.useEffect)(() => {
		props.onReady?.(handle);
	}, [handle]);
	(0, import_react.useEffect)(() => {
		if (!props.test) return;
		window.__ripple = {
			...handle,
			room: boot.room,
			transport: boot.transport,
			doc: boot.room.doc,
			ui,
			seq
		};
	}, [
		props.test,
		handle,
		boot,
		seq
	]);
	const showDock = mode === "dock" || !!anim;
	const hidden = mode === "dock" && !anim;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		ref: root,
		className: `ripple ripple--${mode}${anim ? ` ripple--anim-${anim.dir}` : ""}${props.fit ? " ripple--fit" : ""}`,
		"data-testid": "ripple",
		"data-mode": mode,
		"data-anim": anim?.dir ?? "",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			ref: stage,
			className: "ripple-stage",
			"data-testid": "ripple-stage",
			"aria-hidden": hidden || void 0,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RoomApp, {
				room: boot.room,
				transport: boot.transport,
				me: boot.me,
				agent: boot.agent,
				cull: props.cull ?? null,
				test: !!props.test,
				hidden,
				collapse: (id) => void collapse(id),
				apps: boot.apps,
				inviteLink: boot.inviteLink?.(location.origin + location.pathname + location.search)
			})
		}), showDock && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			ref: dock,
			className: "ripple-dock",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dock, {
				boot,
				focusId,
				status,
				onExpand: () => void expand(),
				onDeclare: (capture, text) => void emit(declareEvent(seq, capture, text)),
				onGate: (id, pick) => void emit(gateEvent(seq, id, pick))
			})
		})]
	});
}
// src/host/frame.ts
/**
* The canvas's side of the host protocol (./protocol.ts): ask the framing host, hear its replies.
* Only the direct parent is trusted, and only through parseHostReply. A canvas opened in a plain
* tab has no host: `framed()` is false and callers fall back to doing it themselves.
*/
var framed = () => typeof window !== "undefined" && window.parent !== window;
/** Post to the host. Target "*" because the host's origin varies (app://, the web shell, a WebView);
*  nothing secret is ever in a request. */
function ask(msg) {
	if (framed()) window.parent.postMessage(msg, "*");
}
function onHost(fn) {
	const on = (ev) => {
		if (ev.source !== window.parent) return;
		const m = parseHostReply(ev.data);
		if (m) fn(m);
	};
	window.addEventListener("message", on);
	return () => window.removeEventListener("message", on);
}
/** Push-to-talk on the host's mic: `start()`, then `stop()` resolves to what was said. */
function hostMic() {
	let id = "";
	const answer = () => new Promise((resolve, reject) => {
		const want = id;
		const off = onHost((m) => {
			if (m.ripple !== "heard" || m.id !== want) return;
			off();
			if ("error" in m) reject(new Error(m.error));
			else resolve(m.text);
		});
	});
	return {
		start() {
			id = `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
			const failed = answer();
			ask({
				ripple: "mic",
				op: "start",
				id
			});
			return failed;
		},
		stop() {
			const said = answer();
			ask({
				ripple: "mic",
				op: "stop",
				id
			});
			return said;
		}
	};
}
// src/ripple/hermes.ts
function hostedByHermes(doc = document) {
	return doc.querySelector("meta[name=\"ripple-host\"]")?.getAttribute("content") === "hermes";
}
var write = {
	"content-type": "application/json",
	"x-ripple": "1"
};
var W = 320;
var GAP = 24;
/** Text cards grow with their text (no auto-height in the canvas yet). */
var heightOf = (text) => Math.min(480, 56 + 20 * Math.ceil(text.length / 38));
/** Below everything on the board, at its left edge: talk reads top to bottom. */
function nextRow(cards) {
	let x = 1e400, y = 0;
	for (const c of cards.values()) {
		if (c.state === "ghost" || c.parentId) continue;
		x = Math.min(x, c.x);
		y = Math.max(y, c.y + c.h + GAP);
	}
	return {
		x: Number.isFinite(x) ? x : 0,
		y
	};
}
function linkHermes(boot, channel) {
	const { room, transport, me, agent } = boot;
	let after = -1;
	let busy = false;
	let hidden = false;
	const offHost = onHost((m) => {
		if (m.ripple === "visible") {
			hidden = !m.on;
			if (m.on) poll();
		}
	});
	const place = async (r) => {
		const id = `te-hermes-${r.seq}`;
		if (room.card(id) || !agent) return;
		const turn = r.turn ? room.card(`te-turn-${r.turn}`) : void 0;
		const at = turn ? {
			x: turn.x + turn.w + GAP,
			y: turn.y
		} : nextRow(room.cards());
		await agentWrite(room, transport, agent, (rm) => rm.create(agent, {
			id,
			type: "text",
			...at,
			w: W,
			h: heightOf(r.text),
			state: "ghost",
			data: { text: r.text }
		}));
		room.accept(me, id);
	};
	const poll = async () => {
		if (busy || hidden) return;
		busy = true;
		try {
			const res = await fetch(`/api/agent?after=${after}`);
			if (!res.ok) return;
			const { items } = await res.json();
			for (const r of items) {
				await place(r).catch((e) => console.warn("ripple: reply not placed", e));
				after = Math.max(after, r.seq);
			}
		} catch {} finally {
			busy = false;
		}
	};
	poll();
	const timer = window.setInterval(() => void poll(), 1e3);
	const onKey = (e) => {
		if (e.key === "Escape") ask({ ripple: "close" });
	};
	window.addEventListener("keydown", onKey);
	return {
		async talk(text) {
			const turn = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
			room.create(me, {
				id: `te-turn-${turn}`,
				type: "text",
				...nextRow(room.cards()),
				w: W,
				h: heightOf(text),
				data: { text }
			});
			const r = await fetch("/api/turn", {
				method: "POST",
				headers: write,
				body: JSON.stringify({
					id: turn,
					text,
					channel
				})
			});
			if (!r.ok) throw new Error(`could not reach Hermes: HTTP ${r.status}`);
		},
		stop() {
			window.clearInterval(timer);
			window.removeEventListener("keydown", onKey);
			offHost();
		}
	};
}
// ../web/auth.ts
/**
* Review token on the client (tailnet mode; see server/serve.ts --host).
*
* Dash opens Ripple as an artifact-stage link, `http://100.x.y.z:<port>/#t=<token>`, inside a
* WebView. The token rides in the fragment (never sent in the request line or Referer), is kept
* in sessionStorage, removed from the address bar, and sent as a bearer header on every fetch.
* Images use `?t=` because they cannot carry headers. Card frames never get this token: each doc
* gets its own read-only token from GET /api/cards. On loopback there is no token and this is a no-op.
*/
var token = "";
function initToken() {
	const t = new URLSearchParams(location.hash.slice(1)).get("t");
	if (t) {
		try {
			sessionStorage.setItem("ripple_t", t);
		} catch {}
		history.replaceState(null, "", location.pathname + location.search);
	}
	try {
		token = t ?? sessionStorage.getItem("ripple_t") ?? "";
	} catch {
		token = t ?? "";
	}
	if (token) {
		const raw = window.fetch.bind(window);
		window.fetch = ((input, init = {}) => {
			const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
			if (!(url.startsWith("/") || url.startsWith(location.origin + "/"))) return raw(input, init);
			const headers = new Headers(init.headers ?? (input instanceof Request ? input.headers : void 0));
			headers.set("authorization", `Bearer ${token}`);
			return raw(input, {
				...init,
				headers
			});
		});
	}
	return token;
}
/** Same-origin path + token, for URLs that cannot carry a header (img src). */
function withT(u) {
	if (!token || !u.startsWith("/")) return u;
	return `${u}${u.includes("?") ? "&" : "?"}t=${token}`;
}
/** Device ids: localStorage may be missing in a WebView or sandbox; never crash on it. */
function stored(key, make) {
	try {
		const v = localStorage.getItem(key);
		if (v) return v;
		const n = make();
		localStorage.setItem(key, n);
		return n;
	} catch {
		return make();
	}
}
// src/ripple/served.ts
/**
* Ripple served by `bin/ripple-review` (server/serve.ts): one server, one token model with the
* visual review (ripple #8). The server marks the page (`<meta name="ripple-review">`), and then:
*
* - Token: `web/auth.ts`, the review page's own module. `#t=<hex>` (Dash's stage link) goes to
*   sessionStorage, leaves the address bar, and rides as a bearer header on same-origin fetches.
*   Loopback mode has no token, and this is a no-op.
* - Room: `GET /api/room` (a data route, so it needs the token) gives the session's invite
*   secret and relays. With no room yet, this page creates one (this tab hosts) and registers
*   it with `POST /api/room`. The first registration wins, and a page that loses the race joins
*   the winner. The secret never goes in the URL.
* - Events: the same `ripple.review/v1` envelopes as the review page, from the same device id
*   (`ripple.device.<channel>`, so `dash-…` under `?channel=dash`), with the manifest's
*   session id and the next generation for that device, POSTed in batches to `/api/events`.
*   The agent loop reads them from `data/events.jsonl`.
* - https: the room keys use WebCrypto, which plain-http pages off loopback do not get; such a
*   page says so (the server writes the dock/canvas links only when it runs with TLS).
*/
function servedByReview(doc = document) {
	return !!doc.querySelector("meta[name=\"ripple-review\"]");
}
function channelOf(search) {
	const c = new URLSearchParams(search).get("channel");
	return c === "dash" || c === "hermes" || c === "web" ? c : "desktop";
}
async function getJson(path) {
	const r = await fetch(path);
	if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`);
	return await r.json();
}
var writeHeaders = {
	"content-type": "application/json",
	"x-ripple": "1"
};
async function openServed(o) {
	initToken();
	if (!globalThis.isSecureContext || !globalThis.crypto?.subtle) throw new Error("the canvas needs https here (plain http on the tailnet is not a secure context): start bin/ripple-review with --tls-cert/--tls-key, e.g. from `tailscale cert`");
	const channel = channelOf(location.search);
	const device = stored(`ripple.device.${channel}`, () => `${channel}-${Math.random().toString(36).slice(2, 8)}`);
	const [manifest, prior, room] = await Promise.all([
		getJson("/manifest.json"),
		getJson("/api/events"),
		getJson("/api/room")
	]);
	const generation = prior.filter((e) => e.source_device === device).reduce((g, e) => Math.max(g, e.generation), 0) + 1;
	const sequencer = new Sequencer(manifest.session_id, device, generation);
	const opts = {
		...o,
		relayUrls: o.relayUrls ?? (room.relay.length ? room.relay : void 0)
	};
	let boot = await openRoom({
		...opts,
		roomLink: room.secret ? `#${room.secret}` : void 0
	});
	if (!room.secret && boot.session) {
		const r = await fetch("/api/room", {
			method: "POST",
			headers: writeHeaders,
			body: JSON.stringify({ secret: boot.session.secret })
		});
		const won = await r.json().catch(() => null);
		if (!r.ok || !won?.secret) throw new Error(`could not register the room: HTTP ${r.status}`);
		if (won.secret !== boot.session.secret) {
			boot.session.close();
			boot = await openRoom({
				...opts,
				roomLink: `#${won.secret}`
			});
		}
	}
	boot = {
		...boot,
		inviteLink: void 0
	};
	const outbox = [];
	let timer = 0;
	const flush = async () => {
		timer = 0;
		if (!outbox.length) return;
		const batch = outbox.splice(0, outbox.length);
		try {
			const r = await fetch("/api/events", {
				method: "POST",
				headers: writeHeaders,
				body: JSON.stringify(batch)
			});
			if (!r.ok) throw new Error(String(r.status));
		} catch {
			outbox.unshift(...batch);
			timer = window.setTimeout(() => void flush(), 1500);
		}
	};
	const post = (e) => {
		outbox.push(e);
		if (!timer) timer = window.setTimeout(() => void flush(), 250);
	};
	return {
		boot,
		channel,
		device,
		sequencer,
		post
	};
}
// src/ripple/TalkBar.tsx
var Rec = () => {
	const w = window;
	return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
/** "Talk to Hermes": typed or spoken. Fullscreen canvas only; the dock stays a glance.
*  Framed, the mic is the host's (Hermes Desktop records under the app's grant and transcribes on
*  the backend; the web shell uses the browser's speech recognition): click to talk, click to send.
*  In a bare tab, the browser's speech recognition directly. */
function TalkBar({ link }) {
	const [text, setText] = (0, import_react.useState)("");
	const [listening, setListening] = (0, import_react.useState)(false);
	const [err, setErr] = (0, import_react.useState)(null);
	const mic = (0, import_react.useMemo)(() => framed() ? hostMic() : null, []);
	const send = (t) => {
		if (!t.trim()) return;
		setText("");
		setErr(null);
		link.talk(t.trim()).catch((e) => setErr(String(e?.message ?? e)));
	};
	const fail = (e) => {
		setListening(false);
		setErr(String(e?.message ?? e));
	};
	const R = Rec();
	const speak = () => {
		setErr(null);
		if (mic) {
			if (!listening) {
				setListening(true);
				mic.start().catch(fail);
				return;
			}
			setListening(false);
			mic.stop().then(send, fail);
			return;
		}
		if (!R) return;
		const r = new R();
		r.interimResults = true;
		r.onresult = (e) => {
			const res = e.results[e.results.length - 1];
			setText(res[0].transcript);
			if (res.isFinal) send(res[0].transcript);
		};
		r.onend = () => setListening(false);
		setListening(true);
		r.start();
	};
	const can = !!mic || !!R;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
		className: "talk-bar",
		"data-testid": "talk-bar",
		onSubmit: (e) => {
			e.preventDefault();
			send(text);
		},
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				value: text,
				placeholder: "talk to Hermes…",
				"aria-label": "talk to Hermes",
				onChange: (e) => setText(e.target.value),
				onKeyDown: (e) => e.stopPropagation()
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				"data-testid": "talk-mic",
				"aria-pressed": listening,
				disabled: !can,
				title: can ? listening ? "stop and send" : "speak" : "speech recognition unavailable",
				onClick: speak,
				children: listening ? "rec" : "mic"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "submit",
				children: "Send"
			}),
			err && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "talk-err",
				role: "alert",
				children: err
			})
		]
	});
}
// \0vite/preload-helper.js
var scriptRel = "modulepreload";
var assetsURL = function(dep) {
	return "/" + dep;
};
var seen = {};
var failedCssLinks = {};
var isCssPreloadUrl = function isCssPreloadUrl(url) {
	return url.pathname.endsWith(".css");
};
var preloadOnce = function preloadOnce(seen, href, preload) {
	if (href in seen) return seen[href];
	const promise = preload();
	if (!promise) {
		seen[href] = void 0;
		return;
	}
	const preloadPromise = promise.then(() => {
		seen[href] = void 0;
	}, (err) => {
		delete seen[href];
		throw err;
	});
	seen[href] = preloadPromise;
	return preloadPromise;
};
var __vitePreload = function preload(baseModule, deps, importerUrl) {
	let promise = Promise.resolve();
	if (deps && deps.length > 0) {
		let preloadedHrefs;
		const cspNonceMeta = document.querySelector("meta[property=csp-nonce]");
		const cspNonce = cspNonceMeta?.nonce || cspNonceMeta?.getAttribute("nonce");
		function allSettled(promises) {
			return Promise.all(promises.map((p) => Promise.resolve(p).then((value) => ({
				status: "fulfilled",
				value
			}), (reason) => ({
				status: "rejected",
				reason
			}))));
		}
		function importMetaResolve(specifier) {
			if (import.meta.resolve) return new URL(import.meta.resolve(specifier));
			return new URL(
				specifier,
				/** #__KEEP__ */
				import.meta.url
			);
		}
		promise = allSettled(deps.map((depString) => {
			depString = assetsURL(depString, importerUrl);
			const dep = importMetaResolve(depString);
			const isCss = isCssPreloadUrl(dep);
			return preloadOnce(seen, dep.href, () => {
				if (preloadedHrefs === void 0) {
					preloadedHrefs = {
						all: /* @__PURE__ */ new Set(),
						styles: /* @__PURE__ */ new Set()
					};
					const links = document.getElementsByTagName("link");
					for (let i = links.length - 1; i >= 0; i--) {
						const link = links[i];
						preloadedHrefs.all.add(link.href);
						if (link.rel === "stylesheet") preloadedHrefs.styles.add(link.href);
					}
				}
				const preloadedHrefSet = isCss ? preloadedHrefs.styles : preloadedHrefs.all;
				const failedCssLink = isCss ? failedCssLinks[dep.href] : void 0;
				if (!failedCssLink && preloadedHrefSet.has(dep.href)) return;
				const link = document.createElement("link");
				link.rel = isCss ? "stylesheet" : scriptRel;
				if (!isCss) link.as = "script";
				link.crossOrigin = "";
				link.href = dep.href;
				if (cspNonce) link.setAttribute("nonce", cspNonce);
				if (failedCssLink) delete failedCssLinks[dep.href];
				if (failedCssLink?.isConnected) failedCssLink.replaceWith(link);
				else document.head.appendChild(link);
				if (isCss) return new Promise((res, rej) => {
					const handleSettle = (e) => {
						link.removeEventListener("load", handleSettle);
						link.removeEventListener("error", handleSettle);
						if (e.type === "error") {
							failedCssLinks[dep.href] = link;
							rej(/* @__PURE__ */ new Error(`Unable to preload CSS for ${dep}`));
						} else res(e);
					};
					link.addEventListener("load", handleSettle);
					link.addEventListener("error", handleSettle);
				});
			});
		}).filter((p) => p !== void 0));
	}
	function handlePreloadError(err) {
		const e = new Event("vite:preloadError", { cancelable: true });
		e.payload = err;
		window.dispatchEvent(e);
		if (!e.defaultPrevented) throw err;
	}
	return promise.then((res) => {
		for (const item of res || []) {
			if (item.status !== "rejected") continue;
			handlePreloadError(item.reason);
		}
		return baseModule().catch(handlePreloadError);
	});
};
// src/main.tsx
/**
* The Ripple page. Default transport: sync's RoomSession (P2P, host authority).
* Served by bin/ripple-review (stage links `/?mode=dock|canvas#t=<token>`): see ./ripple/served.ts
* (review token, the session's room from /api/room, events to /api/events).
*   /?mode=desk&board=<id>        the spatial desk (src/desk): tiling workspaces on an infinite canvas, no room
*   /?mode=dock|canvas            which size to start at (default canvas; docked under ?channel=dash)
*   ?channel=dash                 opened in Dash's stage (Dash's forDash adds it): starts docked, the dock
*                                 fills the stage viewport, events are recorded from a `dash-…` device
*   /#<secret>                    join that room; without a secret a new room is created (this tab hosts)
*   ?relay=ws://…                 Nostr relay(s) for signalling (default: Trystero's public list)
*   ?turn=https://…               turn-worker base URL
*   ?t=bc|mem&room=<id>&peer=<id> local BroadcastChannel / in-memory transports (tests, one machine)
*   ?bridge=mock                  a stand-in for the owner's Hermes; ?test=1 exposes window.__room/__ripple
*/
var q = new URLSearchParams(location.search);
var o = optionsFromUrl();
var rootEl = document.getElementById("root");
var cullParam = q.get("cull");
var mode = o.mode ?? "canvas";
var fit = o.channel === "dash";
var cull = cullParam === null ? null : cullParam === "1";
var role = mode === "dock" || fit ? "dock" : "room";
var withApps = async (boot, plugin = true) => {
	boot.apps = await attachApps(boot, role, plugin);
	return boot;
};
(q.get("mode") === "desk" ? __vitePreload(() => import("./boot-DK_AsaAu.js").then((m) => m.mountDesk(rootEl)), __vite__mapDeps([0,1,2])) : servedByReview() ? openServed({
	...o,
	roomLink: void 0,
	agent: hostedByHermes() ? "hermes" : void 0
}).then(async (s) => {
	await withApps(s.boot, false);
	const link = hostedByHermes() ? linkHermes(s.boot, channelOf(location.search)) : null;
	const post = link ? (e) => {
		s.post(e);
		if (e.event_type === "utterance" || e.event_type === "decision_pick") ask({
			ripple: "resolved",
			kind: e.event_type
		});
	} : s.post;
	(0, import_client.createRoot)(rootEl).render(/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ripple, {
		boot: s.boot,
		mode,
		fit,
		focus: o.focus,
		sequencer: s.sequencer,
		onRippleEvent: post,
		test: q.has("test"),
		cull
	}), link && mode === "canvas" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TalkBar, { link })] }));
}) : openRoom(o).then(withApps).then((boot) => {
	if (boot.session && !location.hash) history.replaceState(history.state, "", `${location.pathname}${location.search}#${boot.session.secret}`);
	(0, import_client.createRoot)(rootEl).render(/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ripple, {
		boot,
		mode,
		fit,
		test: q.has("test"),
		cull
	}));
})).catch((e) => {
	rootEl.setAttribute("role", "alert");
	rootEl.textContent = `Ripple could not open the room: ${String(e?.message ?? e)}`;
});
export { parseEnvelope as a, Sequencer as i, initToken as n, strokePath as o, withT as r, AppCardNode as s, __vitePreload as t };

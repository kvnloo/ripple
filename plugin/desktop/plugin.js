// Built from canvas/src/hosts/desktop.tsx by `npm run build:plugin` in canvas/. Do not edit.
import { Button, PALETTE_AREA, ROUTES_AREA, SIDEBAR_NAV_AREA, STATUSBAR_AREAS, TRANSCRIPT_DIRECTIVE_AREA, host } from "@hermes/plugin-sdk";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
// src/host/protocol.ts
/** A doc is a canvas server's session id; a card is a card id in that doc's room. */
var ID = /^[A-Za-z0-9_-]{1,64}$/;
var isId = (v) => typeof v === "string" && ID.test(v);
var MAX_TEXT = 8e3;
var text = (v, max = MAX_TEXT) => typeof v === "string" && v.length > 0 && v.length <= max;
var isObj = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
function parseFrameRequest(raw) {
	if (!isObj(raw)) return null;
	switch (raw.ripple) {
		case "close": return { ripple: "close" };
		case "resolved": return {
			ripple: "resolved",
			...text(raw.kind, 32) ? { kind: raw.kind } : {}
		};
		case "split": return raw.focus === void 0 ? { ripple: "split" } : isId(raw.focus) ? {
			ripple: "split",
			focus: raw.focus
		} : null;
		case "fullscreen": return typeof raw.on === "boolean" ? {
			ripple: "fullscreen",
			on: raw.on
		} : null;
		case "mic": return (raw.op === "start" || raw.op === "stop") && isId(raw.id) ? {
			ripple: "mic",
			op: raw.op,
			id: raw.id
		} : null;
		case "save": return /^[A-Za-z0-9_.-]{1,64}$/.test(String(raw.name)) && !String(raw.name).startsWith(".") && text(raw.text, 1 << 20) ? {
			ripple: "save",
			name: raw.name,
			text: raw.text
		} : null;
		case "notify": return text(raw.text, 280) ? {
			ripple: "notify",
			text: raw.text
		} : null;
		default: return null;
	}
}
/** `::ripple{doc="…" card="…"}`: model output, so anything off renders nothing rather than a guess. */
function parseDirective(attrs) {
	if (!isObj(attrs)) return null;
	const out = {};
	for (const [k, v] of Object.entries(attrs)) {
		if (k !== "doc" && k !== "card" || !isId(v)) return null;
		out[k] = v;
	}
	return out;
}
/** Split pane ids, `ripple:<doc>:<n>`; the fullscreen canvas is `ripple:<doc>`. */
var paneId = (doc, n) => `ripple:${doc}:${n}`;
var canvasId = (doc) => `ripple:${doc}`;
/** The canvas page a pane frames. The token rides in the fragment, never in a request line. */
function frameUrl(origin, token, mode, o = {}) {
	const u = new URL("/", origin);
	u.searchParams.set("mode", mode === "widget" ? "dock" : "canvas");
	u.searchParams.set("channel", o.channel ?? "hermes");
	if (o.focus) u.searchParams.set("focus", o.focus);
	if (o.test) u.searchParams.set("test", "1");
	return `${u}#t=${token}`;
}
function createCore(host, doc) {
	const panes = /* @__PURE__ */ new Map();
	const shown = /* @__PURE__ */ new Map();
	const listeners = /* @__PURE__ */ new Set();
	let micBy = null;
	const changed = () => {
		for (const f of listeners) f();
	};
	/** Widgets put away while the fullscreen canvas is open; they come back, in order, when it closes. */
	let parked = [];
	const widgets = () => [...panes.values()].filter((p) => p.mode === "widget");
	const nextN = () => Math.max(0, ...[...widgets(), ...parked].map((p) => Number(p.id.split(":").pop()))) + 1;
	const show = (p) => {
		panes.set(p.id, p);
		host.open(p);
		changed();
		return p.id;
	};
	function openWidget(focus) {
		const same = widgets().find((p) => p.focus === focus);
		if (same) {
			host.open(same);
			return same.id;
		}
		if (widgets().length === 0) return show({
			id: paneId(doc, nextN()),
			mode: "widget",
			focus,
			dock: { edge: "right" }
		});
		return split(focus);
	}
	function split(focus) {
		const ws = widgets();
		if (ws.length === 0) return openWidget(focus);
		if (ws.length >= 6) {
			host.notify(`Ripple shows at most 6 widgets`);
			return null;
		}
		return show({
			id: paneId(doc, nextN()),
			mode: "widget",
			focus,
			dock: {
				edge: "bottom",
				after: ws.at(-1).id
			}
		});
	}
	function setFullscreen(on) {
		const id = canvasId(doc);
		if (on === panes.has(id)) {
			if (on) host.open(panes.get(id));
			return;
		}
		if (!on) return close(id);
		const ws = widgets();
		for (const p of ws) close(p.id);
		parked = ws;
		show({
			id,
			mode: "canvas",
			dock: { edge: "right" }
		});
		host.fullscreen(true);
	}
	/** The pane is gone: the user closed it, the host tore it down, or Ripple asked. Idempotent. */
	function close(id) {
		const p = panes.get(id);
		if (!p) return;
		panes.delete(id);
		shown.delete(id);
		if (micBy?.pane === id) {
			micBy = null;
			host.mic.stop().catch(() => {});
		}
		host.close(id);
		if (p.mode === "canvas") {
			host.fullscreen(false);
			for (const w of parked.splice(0)) if (!panes.has(w.id)) show(w);
		}
		changed();
	}
	function closeAll() {
		for (const id of [...panes.keys()]) close(id);
	}
	/** A host-observed visibility change (tab switched away, zone minimized, zero size). */
	function visible(id, on) {
		if (!panes.has(id) || shown.get(id) === on) return;
		shown.set(id, on);
		host.post(id, {
			ripple: "visible",
			on
		});
	}
	async function mic(pane, op, id) {
		const reply = (m) => host.post(pane, {
			ripple: "heard",
			id,
			...m
		});
		if (op === "start") {
			if (micBy) return reply({ error: "the mic is in use by another Ripple pane" });
			micBy = {
				pane,
				id
			};
			try {
				await host.mic.start();
			} catch (e) {
				micBy = null;
				reply({ error: msg(e) });
			}
			return;
		}
		if (micBy?.pane !== pane || micBy.id !== id) return reply({ error: "not listening" });
		micBy = null;
		try {
			reply({ text: await host.mic.stop() });
		} catch (e) {
			reply({ error: msg(e) });
		}
	}
	/** One message from a pane's canvas. Unknown panes and malformed messages are dropped. */
	async function receive(from, raw) {
		const pane = panes.get(from);
		const m = parseFrameRequest(raw);
		if (!pane || !m) return;
		switch (m.ripple) {
			case "close": return close(from);
			case "resolved":
				if (pane.mode === "widget") close(from);
				return;
			case "split":
				split(m.focus);
				return;
			case "fullscreen": return setFullscreen(m.on);
			case "mic": return mic(from, m.op, m.id);
			case "save":
				if (!await host.files.save(m.name, m.text)) host.notify(`Ripple could not save ${m.name}`);
				return;
			case "notify": return host.notify(m.text);
		}
	}
	return {
		doc,
		panes: () => [...panes.values()],
		isFullscreen: () => panes.has(canvasId(doc)),
		openWidget,
		split,
		setFullscreen,
		close,
		closeAll,
		visible,
		receive,
		subscribe(f) {
			listeners.add(f);
			return () => {
				listeners.delete(f);
			};
		}
	};
}
var msg = (e) => String(e?.message ?? e).slice(0, 280) || "failed";
// src/hosts/desktop.tsx
/**
* Ripple's Hermes Desktop host: the `Host` (../host/core.ts) on the desktop plugin SDK. Built by
* `npm run build:plugin` into ONE readable ESM file, plugin/desktop/plugin.js, importing only
* `@hermes/plugin-sdk`, `react` and `react/jsx-runtime` (the app's own copies).
*
*   ::ripple{doc card}  an assistant message shows the canvas inline (TRANSCRIPT_DIRECTIVE_AREA)
*   widget              ⌘K "Ripple: open widget": a pane docked right of the chat
*   split               another widget under the last one, on the same doc
*   fullscreen          the canvas you talk to, in the main zone; the sidebar, right side and
*                       status bar fold away and come back when it closes
*
* Every pane frames the canvas this plugin's backend serves (plugin/canvas_server.py). Why a plain
* <iframe> and not <SandboxedFrame>: the canvas is the plugin's own first-party page on loopback,
* not generated content, and it needs its origin (module scripts, IndexedDB for the room, the token
* in sessionStorage); SandboxedFrame's opaque origin stops its scripts (measured). The frame is
* still sandboxed (scripts, same-origin, forms) and gets no mic or camera: the mic is recorded
* here, in the renderer under the app's grant, and transcribed by the backend.
*/
var ROUTE = "/ripple";
var SANDBOX = "allow-scripts allow-same-origin allow-forms";
var MAX_AUDIO = 6 << 20;
var ctx;
var launch = null;
var core = null;
/** The package switch turns both halves on at once, but this half loads in the renderer while the
*  agent half's enable is still a gateway round trip, so the first /launch can meet the backend's
*  "Plugin not found" gate (measured: a fresh install, switch clicked, inline card asked at once).
*  Wait that out, bounded; any other failure is real. */
var ENABLE_WAIT_MS = 3e4;
async function fetchLaunch() {
	for (const until = Date.now() + ENABLE_WAIT_MS;;) try {
		return await ctx.rest("/launch");
	} catch (e) {
		if (!/^404\b/.test(String(e?.message ?? e)) || Date.now() > until) throw e;
		await new Promise((r) => setTimeout(r, 500));
	}
}
var loadLaunch = () => launch ??= fetchLaunch().catch((e) => {
	launch = null;
	throw e;
});
var getCore = async () => core ??= createCore(desktopHost, (await loadLaunch()).session_id);
var workspaceId = (id) => `plugin-workspace:${id}`;
var frames = /* @__PURE__ */ new Map();
var disposers = /* @__PURE__ */ new Map();
/** The chrome fullscreen folds, each with how to tell it is on screen. Actions are toggles, so
*  only what was showing is folded, and exactly that is unfolded on close.
*  Each read names the core panes its toggle flips. The tree id of the sessions column is `sessions`
*  in both shells. The right toggle folds the tool panel in the redesigned shell (Overview, files,
*  review, terminal) and the file tree in the classic one; when nothing is there it OPENS one, so
*  it must not run on Ripple's own widgets. */
var anyShown = (...ids) => ids.some((id) => host.paneVisibility?.(id).get() ?? false);
var CHROME = [
	{
		action: "view.toggleSidebar",
		showing: () => anyShown("sessions", "chat-sidebar")
	},
	{
		action: "view.toggleRightSidebar",
		showing: () => anyShown("portal-overview", "files", "review", "terminal", "file-browser")
	},
	{
		action: "view.toggleStatusbar",
		showing: () => statusbarMounts > 0 || document.documentElement.hasAttribute("data-portal-status-bar")
	}
];
/** The status bar has no public visibility read. The classic bar mounts its items only while it
*  shows, so an item that renders nothing counts that. The redesigned shell's bar keeps its frame
*  and drops the probe item, but marks <html data-portal-status-bar> while open (an app attribute,
*  not SDK: a missing attribute only leaves the bar unfolded). */
var statusbarMounts = 0;
function StatusbarProbe() {
	useEffect(() => {
		statusbarMounts++;
		return () => {
			statusbarMounts--;
		};
	}, []);
	return null;
}
var folded = [];
function fullscreen(on) {
	if (!ctx.runAction) return;
	if (on) {
		if (folded.length) return;
		folded = CHROME.filter((c) => c.showing()).map((c) => c.action).filter((a) => ctx.runAction(a).ok);
	} else for (const a of folded.splice(0)) ctx.runAction(a);
}
var rec = null;
var mic = {
	async start() {
		const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
		const recorder = new MediaRecorder(stream);
		rec = {
			stream,
			recorder,
			chunks: []
		};
		recorder.ondataavailable = (e) => rec?.chunks.push(e.data);
		recorder.start();
	},
	async stop() {
		const r = rec;
		rec = null;
		if (!r) throw new Error("not listening");
		const done = new Promise((res) => {
			r.recorder.onstop = () => res();
		});
		if (r.recorder.state !== "inactive") r.recorder.stop();
		await done;
		for (const t of r.stream.getTracks()) t.stop();
		const blob = new Blob(r.chunks, { type: r.recorder.mimeType || "audio/webm" });
		const audio = await base64(blob);
		if (audio.length > MAX_AUDIO) throw new Error("that was too long to send; keep a turn under a minute");
		const out = await ctx.rest("/transcribe", {
			method: "POST",
			body: {
				audio,
				mime: blob.type
			}
		});
		if (!out?.text) throw new Error(out?.error || "nothing was heard");
		return out.text;
	}
};
var base64 = (b) => new Promise((res, rej) => {
	const fr = new FileReader();
	fr.onload = () => res(String(fr.result).split(",", 2)[1] ?? "");
	fr.onerror = () => rej(fr.error);
	fr.readAsDataURL(b);
});
var desktopHost = {
	open(pane) {
		if (typeof host.openWorkspace !== "function") return host.navigate(ROUTE);
		const dock = pane.mode === "canvas" ? void 0 : pane.dock.after ? {
			pane: workspaceId(pane.dock.after),
			pos: "bottom"
		} : {
			pane: "workspace",
			pos: "right"
		};
		disposers.set(pane.id, host.openWorkspace(pane.id, {
			title: pane.mode === "canvas" ? "Ripple" : pane.focus ? `Ripple · ${pane.focus}` : "Ripple widget",
			dock,
			minWidth: pane.mode === "widget" ? "18rem" : void 0,
			render: () => /* @__PURE__ */ jsx(PaneView, { id: pane.id }),
			onClose: () => {
				disposers.delete(pane.id);
				core?.close(pane.id);
			}
		}));
	},
	close(id) {
		const d = disposers.get(id);
		disposers.delete(id);
		d?.();
	},
	fullscreen,
	mic,
	files: { save: async (name, text) => (await ctx.files.writeText("data", `exports/${name}`, text)).ok },
	notify: (message) => host.notify({
		kind: "info",
		message
	}),
	post(id, msg) {
		loadLaunch().then((l) => frames.get(id)?.contentWindow?.postMessage(msg, l.origin));
	}
};
var S = {
	shell: {
		display: "flex",
		flexDirection: "column",
		height: "100%",
		minHeight: 0
	},
	bar: {
		display: "flex",
		gap: 4,
		alignItems: "center",
		padding: "2px 6px",
		borderBottom: "1px solid var(--ui-stroke-secondary)"
	},
	label: {
		flex: 1,
		fontSize: 12,
		color: "var(--ui-text-secondary)",
		overflow: "hidden",
		textOverflow: "ellipsis",
		whiteSpace: "nowrap"
	},
	frame: {
		flex: 1,
		width: "100%",
		border: 0,
		minHeight: 0,
		display: "block"
	},
	msg: {
		padding: 12,
		fontSize: 12,
		color: "var(--ui-text-tertiary)"
	}
};
function useCore() {
	const [c, setC] = useState(core);
	const [err, setErr] = useState(null);
	useEffect(() => {
		if (!c) getCore().then(setC, (e) => setErr(String(e?.message ?? e)));
	}, [c]);
	useSyncExternalStore((f) => c?.subscribe(f) ?? (() => {}), () => c?.panes().length ?? 0);
	if (err) throw new Error(`Ripple's canvas server did not start: ${err}`);
	return c;
}
/** One framed canvas. Hears only its own frame; tells the core when it is (not) on screen. */
function Frame({ mode, focus, paneId, title }) {
	const ref = useRef(null);
	const [src, setSrc] = useState(null);
	const [err, setErr] = useState(null);
	useEffect(() => {
		let live = true;
		loadLaunch().then((l) => live && setSrc(frameUrl(l.origin, l.token, mode, { focus })), (e) => live && setErr(String(e?.message ?? e)));
		return () => {
			live = false;
		};
	}, [mode, focus]);
	useEffect(() => {
		const el = ref.current;
		if (!paneId || !el || !core) return;
		const c = core;
		frames.set(paneId, el);
		const onMsg = (ev) => {
			if (ev.source === el.contentWindow) c.receive(paneId, ev.data);
		};
		window.addEventListener("message", onMsg);
		let sized = true;
		const atom = host.paneVisibility?.(workspaceId(paneId));
		const report = () => c.visible(paneId, sized && (atom?.get() ?? true));
		const offAtom = atom?.subscribe(report);
		const ro = new ResizeObserver(([e]) => {
			sized = e.contentRect.width > 0 && e.contentRect.height > 0;
			report();
		});
		ro.observe(el);
		return () => {
			frames.delete(paneId);
			window.removeEventListener("message", onMsg);
			offAtom?.();
			ro.disconnect();
		};
	}, [paneId, src]);
	if (err) return /* @__PURE__ */ jsxs("div", {
		style: S.msg,
		children: ["Ripple's canvas server did not start: ", err]
	});
	if (!src) return /* @__PURE__ */ jsx("div", {
		style: S.msg,
		children: "Opening Ripple…"
	});
	return /* @__PURE__ */ jsx("iframe", {
		ref,
		src,
		title,
		sandbox: SANDBOX,
		style: S.frame,
		"data-ripple-pane": paneId
	});
}
function PaneView({ id }) {
	const c = useCore();
	const pane = c?.panes().find((p) => p.id === id);
	if (!c || !pane) return /* @__PURE__ */ jsx("div", {
		style: S.msg,
		children: "Opening Ripple…"
	});
	return /* @__PURE__ */ jsxs("div", {
		style: S.shell,
		"data-testid": "ripple-pane",
		"data-mode": pane.mode,
		children: [/* @__PURE__ */ jsxs("div", {
			style: S.bar,
			children: [
				/* @__PURE__ */ jsx("span", {
					style: S.label,
					children: pane.mode === "canvas" ? "Ripple · talk to Hermes below" : pane.focus ? `card ${pane.focus}` : "Ripple"
				}),
				pane.mode === "widget" && /* @__PURE__ */ jsx(Button, {
					variant: "ghost",
					size: "xs",
					title: "another widget on the same canvas",
					onClick: () => c.split(),
					children: "Split"
				}),
				/* @__PURE__ */ jsx(Button, {
					variant: "ghost",
					size: "xs",
					title: pane.mode === "canvas" ? "back to the chat" : "the canvas you talk to",
					onClick: () => c.setFullscreen(pane.mode !== "canvas"),
					children: pane.mode === "canvas" ? "Exit fullscreen" : "Fullscreen"
				}),
				/* @__PURE__ */ jsx(Button, {
					variant: "ghost",
					size: "xs",
					title: "close (Esc)",
					onClick: () => c.close(id),
					children: "Close"
				})
			]
		}), /* @__PURE__ */ jsx(Frame, {
			mode: pane.mode,
			focus: pane.focus,
			paneId: id,
			title: pane.mode === "canvas" ? "Ripple canvas" : "Ripple widget"
		})]
	});
}
/** `::ripple{doc="…" card="…"}` in an assistant message. */
function InlineCard({ attrs }) {
	const a = parseDirective(attrs);
	const c = useCore();
	if (!a) return null;
	if (c && a.doc && a.doc !== c.doc) return /* @__PURE__ */ jsxs("div", {
		style: S.msg,
		children: [
			"That Ripple canvas (",
			a.doc,
			") is not open here."
		]
	});
	return /* @__PURE__ */ jsxs("div", {
		style: {
			...S.shell,
			height: 280,
			border: "1px solid var(--ui-stroke-secondary)"
		},
		"data-testid": "ripple-inline",
		children: [/* @__PURE__ */ jsxs("div", {
			style: S.bar,
			children: [
				/* @__PURE__ */ jsx("span", {
					style: S.label,
					children: a.card ? `Ripple · card ${a.card}` : "Ripple"
				}),
				/* @__PURE__ */ jsx(Button, {
					variant: "ghost",
					size: "xs",
					onClick: () => c?.openWidget(a.card),
					children: "Open widget"
				}),
				/* @__PURE__ */ jsx(Button, {
					variant: "ghost",
					size: "xs",
					onClick: () => c?.setFullscreen(true),
					children: "Fullscreen"
				})
			]
		}), /* @__PURE__ */ jsx(Frame, {
			mode: "widget",
			focus: a.card,
			title: "Ripple card"
		})]
	});
}
/** Older desktops (no openWorkspace): the fullscreen canvas as a page. */
function RipplePage() {
	useEffect(() => {
		fullscreen(true);
		return () => fullscreen(false);
	}, []);
	return /* @__PURE__ */ jsx("div", {
		style: S.shell,
		children: /* @__PURE__ */ jsx(Frame, {
			mode: "canvas",
			title: "Ripple canvas"
		})
	});
}
/** A canvas turn the backend could not deliver itself → the chat on screen, once. With no chat on
*  screen (the fullscreen canvas) say what would let it through. */
var sent = /* @__PURE__ */ new Set();
var UNDELIVERED = {
	ungranted: "Ripple can't start a turn without a chat on screen until you allow it: run `hermes config set plugins.entries.ripple.allow_gateway_injection true`, or talk from a chat beside the canvas.",
	unbound: "Ripple has no chat yet: open a chat beside the canvas and talk there once."
};
function sendTurn({ payload }) {
	const id = String(payload?.id ?? ""), text = payload?.text;
	if (typeof text !== "string" || !text || payload?.delivered || sent.has(id) || !core?.panes().length) return;
	sent.add(id);
	if (host.composer.submit(null, text)) return;
	host.notify({
		kind: "warning",
		message: payload?.reason === "ungranted" ? UNDELIVERED.ungranted : UNDELIVERED.unbound
	});
}
var withCore = (f) => () => void getCore().then(f, (e) => host.notify({
	kind: "error",
	message: `Ripple could not open: ${e?.message ?? e}`
}));
var str = (v) => typeof v === "string" ? v : void 0;
var desktop_default = {
	id: "ripple",
	name: "Ripple",
	defaultEnabled: false,
	register(c) {
		ctx = c;
		c.registerMany([
			{
				id: "directive",
				area: TRANSCRIPT_DIRECTIVE_AREA,
				data: {
					name: "ripple",
					render: ({ attrs }) => /* @__PURE__ */ jsx(InlineCard, { attrs })
				}
			},
			{
				id: "page",
				area: ROUTES_AREA,
				data: { path: ROUTE },
				render: () => /* @__PURE__ */ jsx(RipplePage, {})
			},
			{
				id: "statusbar-probe",
				area: STATUSBAR_AREAS.right,
				render: () => /* @__PURE__ */ jsx(StatusbarProbe, {})
			},
			{
				id: "nav",
				area: SIDEBAR_NAV_AREA,
				data: {
					path: ROUTE,
					label: "Ripple",
					codicon: "symbol-event"
				}
			},
			{
				id: "open",
				area: PALETTE_AREA,
				data: {
					id: "ripple.open",
					label: "Ripple: open widget",
					keywords: [
						"ripple",
						"canvas",
						"widget"
					],
					run: withCore((k) => k.openWidget())
				}
			},
			{
				id: "split",
				area: PALETTE_AREA,
				data: {
					id: "ripple.split",
					label: "Ripple: split widget",
					keywords: ["ripple", "split"],
					run: withCore((k) => k.split())
				}
			},
			{
				id: "full",
				area: PALETTE_AREA,
				data: {
					id: "ripple.fullscreen",
					label: "Ripple: fullscreen canvas",
					keywords: [
						"ripple",
						"canvas",
						"talk"
					],
					run: withCore((k) => k.setFullscreen(true))
				}
			},
			{
				id: "close",
				area: PALETTE_AREA,
				data: {
					id: "ripple.close",
					label: "Ripple: close",
					keywords: ["ripple"],
					run: withCore((k) => k.closeAll())
				}
			}
		]);
		c.onEvent("plugin.ripple.open", ({ payload }) => withCore((k) => payload?.mode === "canvas" ? k.setFullscreen(true) : k.openWidget(str(payload?.focus)))());
		c.onEvent("plugin.ripple.split", ({ payload }) => withCore((k) => {
			const ids = Array.isArray(payload?.card_ids) ? payload.card_ids : [void 0];
			for (const card of ids) k.split(str(card));
		})());
		c.onEvent("plugin.ripple.close", () => core?.closeAll());
		c.onEvent("plugin.ripple.turn", sendTurn);
		c.onDispose(() => {
			core?.closeAll();
			core = null;
			launch = null;
		});
	}
};
export { desktop_default as default };

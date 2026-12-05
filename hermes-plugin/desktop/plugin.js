/**
 * Ripple inside the Hermes desktop app. Every surface frames the SAME built canvas, served by
 * this plugin's backend (dashboard/plugin_api.py → canvas_server.py), all on one room:
 *
 *   widget      a small tab beside the chat (`?mode=dock`). Ephemeral: it closes itself when its
 *               question is answered (a declare or a gate pick) or on Esc, and leaves no tab behind.
 *   split       more widgets docked under each other, each focused on one card (`&focus=<id>`).
 *   fullscreen  the `/ripple` page (`?mode=canvas`) with a talk bar; a typed or spoken turn goes
 *               to the session in focus, and the answer lands on the canvas as a card.
 *
 * The agent opens the same shapes with its ripple_open / ripple_split / ripple_close tools; they
 * reach this file as `plugin.ripple.<open|split|close>` events, and canvas turns as `.turn`.
 *
 * Why a plain <iframe> and not <SandboxedFrame>: the canvas is this plugin's own first-party
 * page on loopback, not guest web content, and it needs its origin (module scripts, IndexedDB for
 * the room snapshot and identity, the token in sessionStorage). SandboxedFrame forces an opaque
 * origin, under which the canvas's own scripts fail CORS and nothing renders (measured). The
 * frame is still sandboxed: scripts, same-origin and forms only; no top navigation, no popups.
 */
import { host, PALETTE_AREA, ROUTES_AREA, SIDEBAR_NAV_AREA } from '@hermes/plugin-sdk'
import { useEffect, useRef, useState } from 'react'
import { jsx, jsxs } from 'react/jsx-runtime'

const ID = 'ripple'
const ROUTE = '/ripple'
const SANDBOX = 'allow-scripts allow-same-origin allow-forms'
const MAX_SPLITS = 6

let launch = null // { origin, token, canvas, dock, web, dash } from GET /launch
let rest = null
const loadLaunch = async () => (launch ??= await rest('/launch'))

const canvasUrl = (mode, focus) => {
  const u = new URL(launch.origin + '/')
  u.searchParams.set('mode', mode)
  u.searchParams.set('channel', 'hermes')
  if (focus) u.searchParams.set('focus', focus)
  return `${u}#t=${launch.token}`
}

/** Widgets and splits open now: id → disposer. Turns are sent only by a window that shows Ripple. */
const open = new Map()
let routeMounted = false
const visible = () => open.size > 0 || routeMounted

const btn = (label, onClick, title) =>
  jsx('button', { type: 'button', onClick, title: title ?? label, style: S.btn, children: label })

const S = {
  shell: { display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 },
  bar: { display: 'flex', gap: 6, alignItems: 'center', padding: '4px 8px', fontSize: 12, borderBottom: '1px solid var(--border, #8883)' },
  btn: { font: 'inherit', fontSize: 12, padding: '2px 8px', borderRadius: 6, border: '1px solid var(--border, #8885)', background: 'transparent', color: 'inherit', cursor: 'pointer' },
  frame: { flex: 1, width: '100%', border: 0, minHeight: 0, background: '#fafafa' },
  msg: { padding: 16, fontSize: 13, opacity: 0.8 }
}

/** One framed canvas. `onMessage` hears the page's `{ripple: …}` posts (close / resolved). */
function Canvas({ mode, focus, onMessage, title }) {
  const ref = useRef(null)
  const [src, setSrc] = useState(null)
  const [err, setErr] = useState(null)
  useEffect(() => {
    let live = true
    loadLaunch().then(() => live && setSrc(canvasUrl(mode, focus)), (e) => live && setErr(String(e?.message ?? e)))
    return () => { live = false }
  }, [mode, focus])
  useEffect(() => {
    if (!onMessage) return
    const on = (ev) => {
      if (ev.source !== ref.current?.contentWindow || !ev.data || typeof ev.data.ripple !== 'string') return
      onMessage(ev.data)
    }
    window.addEventListener('message', on)
    return () => window.removeEventListener('message', on)
  }, [onMessage])
  if (err) return jsx('div', { style: S.msg, children: `Ripple's canvas server did not start: ${err}` })
  if (!src) return jsx('div', { style: S.msg, children: 'Opening Ripple…' })
  return jsx('iframe', { ref, src, title, sandbox: SANDBOX, allow: 'microphone', style: S.frame })
}

/** The widget: dock-size canvas, with split / fullscreen / close. */
function Widget({ id, focus }) {
  const close = () => open.get(id)?.()
  return jsxs('div', {
    style: S.shell,
    children: [
      jsxs('div', {
        style: S.bar,
        children: [
          jsx('span', { style: { flex: 1, opacity: 0.7 }, children: focus ? `card ${focus}` : 'Ripple' }),
          btn('Split', () => splitWidgets([null]), 'another widget on the same room'),
          btn('Fullscreen', fullscreen, 'the canvas you talk to'),
          btn('✕', close, 'close (Esc)')
        ]
      }),
      jsx(Canvas, {
        mode: 'dock', focus, title: 'Ripple widget',
        onMessage: (m) => { if (m.ripple === 'close' || m.ripple === 'resolved') close() }
      })
    ]
  })
}

let seq = 0
function openWidget(focus, dock) {
  try { return openWidgetNow(focus, dock) } catch (e) {
    console.error('[ripple] open failed', e)
    host.notify?.({ kind: 'error', message: `Ripple could not open: ${e?.message ?? e}` })
    return null
  }
}
function openWidgetNow(focus, dock) {
  if (typeof host.openWorkspace !== 'function') {
    host.navigate(ROUTE) // older desktop: no docked tabs, the page still works
    return null
  }
  const id = `ripple-${++seq}`
  const dispose = host.openWorkspace(id, {
    title: focus ? `Ripple · ${focus}` : 'Ripple',
    dock: dock ?? { pane: 'workspace', pos: 'right' },
    minWidth: '18rem',
    render: () => jsx(Widget, { id, focus }),
    onClose: () => open.delete(id)
  })
  open.set(id, dispose)
  return id
}

/** Each card gets its own widget; the first docks right of the chat, the rest stack under it. */
function splitWidgets(cardIds) {
  const ids = cardIds.slice(0, MAX_SPLITS)
  let anchor = [...open.keys()].at(-1)
  for (const card of ids) {
    const pane = anchor ? `plugin-workspace:${anchor}` : 'workspace'
    anchor = openWidget(card ?? undefined, { pane, pos: anchor ? 'bottom' : 'right' }) ?? anchor
  }
}

function closeAll() {
  for (const dispose of [...open.values()]) dispose()
  open.clear()
}

/** Widgets fold into the full canvas: route first, then close them (closing a tab re-focuses the chat). */
function fullscreen() {
  host.navigate(ROUTE)
  setTimeout(() => { closeAll(); host.navigate(ROUTE) }, 0)
}

function RipplePage() {
  useEffect(() => { routeMounted = true; return () => { routeMounted = false } }, [])
  return jsxs('div', {
    style: S.shell,
    children: [
      jsxs('div', {
        style: S.bar,
        children: [
          jsx('span', { style: { flex: 1, opacity: 0.7 }, children: 'Ripple · talk to Hermes below' }),
          btn('Widget', () => { openWidget(); history.back() }, 'back to the chat with a widget'),
          btn('Open in browser', () => loadLaunch().then((l) => host.os?.openExternal?.(l.web) ?? window.open(l.web)))
        ]
      }),
      jsx(Canvas, { mode: 'canvas', title: 'Ripple canvas' })
    ]
  })
}

/** A turn spoken or typed on the canvas → the session in focus (the reply comes back via the hook). */
const sent = new Set()
function sendTurn({ payload }) {
  if (!payload?.text || payload.delivered || sent.has(payload.id) || !visible()) return
  sent.add(payload.id)
  const ok = host.composer.submit(null, payload.text)
  if (!ok) host.notify?.({ kind: 'warning', message: 'Ripple has no chat yet: ask a chat to "open ripple", or open the widget beside one and talk there.' })
}

export default {
  id: ID,
  name: 'Ripple',
  defaultEnabled: false,
  register(ctx) {
    rest = ctx.rest
    ctx.registerMany([
      { id: 'page', area: ROUTES_AREA, data: { path: ROUTE }, render: () => jsx(RipplePage, {}) },
      { id: 'nav', area: SIDEBAR_NAV_AREA, data: { path: ROUTE, label: 'Ripple', codicon: 'symbol-event' } },
      { id: 'open', area: PALETTE_AREA, data: { id: 'ripple.open', label: 'Ripple: open', keywords: ['ripple', 'canvas', 'widget'], run: () => openWidget() } },
      { id: 'split', area: PALETTE_AREA, data: { id: 'ripple.split', label: 'Ripple: split', keywords: ['ripple', 'split'], run: () => splitWidgets([null]) } },
      { id: 'full', area: PALETTE_AREA, data: { id: 'ripple.fullscreen', label: 'Ripple: fullscreen canvas', keywords: ['ripple', 'canvas', 'talk'], run: fullscreen } },
      { id: 'close', area: PALETTE_AREA, data: { id: 'ripple.close', label: 'Ripple: close', keywords: ['ripple'], run: closeAll } }
    ])
    ctx.onEvent('plugin.ripple.open', ({ payload }) => {
      if (payload?.mode === 'canvas') fullscreen()
      else openWidget(payload?.focus || undefined)
    })
    ctx.onEvent('plugin.ripple.split', ({ payload }) => splitWidgets(payload?.card_ids ?? [null, null]))
    ctx.onEvent('plugin.ripple.close', closeAll)
    ctx.onEvent('plugin.ripple.turn', sendTurn)
    ctx.onDispose(closeAll)
  }
}

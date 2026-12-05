/**
 * Host-side enforcement of the CONTRACT §2 agent rules.
 *
 * The rules themselves are the canvas's (`./model/rules.ts`, the same functions
 * the page runs before a local write); this file only adapts a Loro update to
 * them. An agent update is applied to a fork of the current doc, the
 * before/after JSON is diffed, and every changed card / edge / container is
 * checked as a change by this agent:
 *  - cards: `checkCardChange` (ghost-only creates authored by this agent and its
 *    owner, <= 3 counted ghosts, own cards only, no state changes);
 *  - edges: `checkEdgeChange` (new "proposal" edges with a reason only);
 *  - meta: `checkMetaChange`; decisions, events and any other container:
 *    `checkContainerChange` (human-only).
 * Plus what only the host can see: the update must import cleanly, ids must
 * equal their map keys, and cards/edges must be objects.
 */
import type { LoroDoc } from 'loro-crdt'
import {
  checkCardChange, checkContainerChange, checkEdgeChange, checkMetaChange, deepEqual, isObj,
  MAX_VISIBLE_GHOSTS_PER_AGENT, RuleViolation, type Author, type Card, type Edge,
  APP_CALLS, APP_CARDS, checkCall, checkCard, type AppCall, type AppCard,
} from './model'

export { deepEqual }
export const MAX_GHOSTS_PER_AGENT = MAX_VISIBLE_GHOSTS_PER_AGENT
export const MAX_AGENT_UPDATE_BYTES = 1 << 20

export type AgentRef = { peerId: string; ownerPeerId: string }
export type RuleResult = { ok: true; fork: LoroDoc } | { ok: false; reason: string }

type J = Record<string, unknown>

const actorOf = (agent: AgentRef): Author => ({ peerId: agent.peerId, kind: 'agent', ownerPeerId: agent.ownerPeerId, name: '' })

/** Run one shared rule; a `RuleViolation` becomes the rejection reason. */
function rule(prefix: string, fn: () => void): string | null {
  try { fn(); return null } catch (e) {
    if (e instanceof RuleViolation) return `${prefix}${e.message}`
    throw e
  }
}

const changedKeys = (before: J, after: J) =>
  [...new Set([...Object.keys(before), ...Object.keys(after)])].sort().filter((k) => !deepEqual(before[k], after[k]))

export function checkCards(before: J, after: J, agent: AgentRef): string | null {
  const actor = actorOf(agent)
  for (const id of changedKeys(before, after)) {
    const b = before[id], a = after[id]
    if (a !== undefined && !isObj(a)) return `card ${id}: not an object`
    if (isObj(a) && a.id !== id) return `card ${id}: id field must equal its key`
    // every other card after the whole update: a batch of creates counts together against the ghost limit
    const others = Object.entries(after).filter(([k, v]) => k !== id && isObj(v)).map(([, v]) => v as Card)
    const r = rule(`card ${id}: `, () => checkCardChange(actor, isObj(b) ? (b as Card) : undefined, a as Card | undefined, others))
    if (r) return r
  }
  return null
}

export function checkEdges(before: J, after: J, agent?: AgentRef): string | null {
  const actor = agent ? actorOf(agent) : actorOf({ peerId: '?', ownerPeerId: '?' })
  for (const id of changedKeys(before, after)) {
    const b = before[id], a = after[id]
    if (a !== undefined && (!isObj(a) || a.id !== id || typeof a.from !== 'string' || typeof a.to !== 'string'))
      return `edge ${id}: agents may only add edges of kind "proposal" with string from/to and id equal to its key`
    const r = rule(`edge ${id}: `, () => checkEdgeChange(actor, a as Edge | undefined, b === undefined ? undefined : (b as Edge)))
    if (r) return r
  }
  return null
}

export function checkAgentUpdate(doc: LoroDoc, update: Uint8Array, agent: AgentRef): RuleResult {
  if (update.byteLength > MAX_AGENT_UPDATE_BYTES) return { ok: false, reason: 'update too large' }
  const before = doc.toJSON() as J
  const fork = doc.fork()
  try {
    const st = fork.import(update)
    if (st.pending) return { ok: false, reason: 'update depends on history the host does not have' }
  } catch (e) {
    return { ok: false, reason: `malformed update: ${String(e).slice(0, 120)}` }
  }
  const after = fork.toJSON() as J
  const actor = actorOf(agent)
  for (const k of changedKeys(before, after)) {
    if (k === 'cards' || k === 'edges') continue
    const reason = k === 'meta'
      ? rule('', () => checkMetaChange(actor, changedKeys(isObj(before.meta) ? before.meta : {}, isObj(after.meta) ? after.meta : {})[0] ?? '?'))
      : rule('', () => checkContainerChange(actor, k))
    return { ok: false, reason: reason ?? `agents may not change "${k}"` }
  }
  const asObj = (v: unknown) => (v === undefined ? {} : isObj(v) ? v : null)
  const bc = asObj(before.cards), ac = asObj(after.cards), be = asObj(before.edges), ae = asObj(after.edges)
  if (!bc || !ac || !be || !ae) return { ok: false, reason: 'cards/edges must be maps' }
  const reason = checkCards(bc, ac, agent) ?? checkEdges(be, ae, agent)
  return reason ? { ok: false, reason } : { ok: true, fork }
}

// ---------------------------------------------------------------- app cards and calls (CONTRACT v2, docs/APPS.md §3)
const APP_CONTAINERS = new Set<string>([APP_CARDS, APP_CALLS])

/** Does importing `update` change `appCards` or `appCalls`? (Peers drop such updates unless the host signed them.) */
export function touchesApps(doc: LoroDoc, update: Uint8Array): boolean {
  const before = doc.toJSON() as J
  const fork = doc.fork()
  try { fork.import(update) } catch { return false } // malformed: the normal import path drops it
  const after = fork.toJSON() as J
  return [...APP_CONTAINERS].some((k) => !deepEqual(before[k], after[k]))
}

/**
 * Host: one human's app write (`appup`). Only `appCards`/`appCalls` may change, nothing is deleted, and
 * every changed card and call passes the v2 rules with `writer` = the peer whose key signed the update.
 */
export function checkAppUpdate(doc: LoroDoc, update: Uint8Array, writer: string): RuleResult {
  if (update.byteLength > MAX_AGENT_UPDATE_BYTES) return { ok: false, reason: 'update too large' }
  const before = doc.toJSON() as J
  const fork = doc.fork()
  try {
    if (fork.import(update).pending) return { ok: false, reason: 'update depends on history the host does not have' }
  } catch (e) {
    return { ok: false, reason: `malformed update: ${String(e).slice(0, 120)}` }
  }
  const after = fork.toJSON() as J
  for (const k of changedKeys(before, after)) if (!APP_CONTAINERS.has(k)) return { ok: false, reason: `an app write may not change "${k}"` }
  const asObj = (v: unknown) => (v === undefined ? {} : isObj(v) ? v : null)
  const bc = asObj(before[APP_CARDS]), ac = asObj(after[APP_CARDS]), bl = asObj(before[APP_CALLS]), al = asObj(after[APP_CALLS])
  if (!bc || !ac || !bl || !al) return { ok: false, reason: 'appCards/appCalls must be maps' }
  for (const id of changedKeys(bc, ac)) {
    const next = ac[id] as AppCard | undefined
    if (!isObj(next)) return { ok: false, reason: `app card ${id}: cards are not deleted` }
    if (next.id !== id) return { ok: false, reason: `app card ${id}: id field must equal its key` }
    const v = checkCard(bc[id] as AppCard | undefined, next, writer)
    if (!v.ok) return { ok: false, reason: `app card ${id}: ${v.why}` }
  }
  for (const id of changedKeys(bl, al)) {
    const next = al[id] as AppCall | undefined
    if (!isObj(next)) return { ok: false, reason: `call ${id}: calls are not deleted` }
    if (next.id !== id) return { ok: false, reason: `call ${id}: id field must equal its key` }
    const v = checkCall(bl[id] as AppCall | undefined, next, writer, ac[String(next.cardId)] as AppCard | undefined)
    if (!v.ok) return { ok: false, reason: `call ${id}: ${v.why}` }
  }
  return { ok: true, fork }
}

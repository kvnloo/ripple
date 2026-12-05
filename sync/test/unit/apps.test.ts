/** App cards and calls through the host (CONTRACT v2, docs/APPS.md §3): the `appup` path and the peer import gate. */
import type { LoroDoc } from 'loro-crdt'
import { afterEach, describe, expect, it } from 'vitest'
import { APP_CALLS, APP_CARDS, newCallId, type AppCall, type AppCard } from '../../src/model'
import { memoryHub } from '../../src/net'
import { createRoom, joinRoom, type RoomOptions, type RoomSession } from '../../src/session'
import { memoryStore } from '../../src/store'
import { waitFor } from './helpers'

let open: RoomSession[] = []
afterEach(async () => { await Promise.all(open.map((s) => s.leave().catch(() => {}))); open = [] })

async function room() {
  const hub = memoryHub()
  const mk = (): RoomOptions => ({ store: memoryStore(), net: async () => hub.join(), persistDebounceMs: 5, syncIntervalMs: 50 })
  const host = await createRoom(undefined, mk()); open.push(host)
  const owner = await joinRoom(host.link('https://r'), mk()); open.push(owner)
  const friend = await joinRoom(host.link('https://r'), mk()); open.push(friend)
  await waitFor(() => !owner.readOnly && !friend.readOnly, 3000, 'synced')
  return { host, owner, friend }
}

const appCard = (owner: string, over: Partial<AppCard> = {}): AppCard => ({
  id: 'card-1', type: 'app', x: 0, y: 0, w: 360, h: 280, createdAt: 1, rev: 0, state: 'live',
  author: { peerId: owner, kind: 'human', name: 'mbp' },
  data: {
    title: 'Clock', source: 'mcp', app: { id: 'clock' }, html: { sha256: 'a'.repeat(64), size: 10, mime: 'text/html' }, csp: {},
    tools: [{ name: 'get_time', readOnly: true }], runsOn: { peerId: owner, name: 'friend', machine: 'mbp' }, calls: [],
  },
  ...over,
})
const callBy = (by: string, over: Partial<AppCall> = {}): AppCall => ({
  id: newCallId(), cardId: 'card-1', tool: 'get_time', arguments: {}, at: 1, by: { peerId: by, kind: 'human', name: 'x' }, status: 'pending', ...over,
})
const put = (k: string, id: string, v: unknown) => (d: LoroDoc) => d.getMap(k).set(id, v)
const json = (s: RoomSession, k: string) => ((s.doc.toJSON() as Record<string, Record<string, unknown>>)[k] ?? {})

describe('app writes go through the host', () => {
  it('the owner puts its card; anyone requests a call; only the owner answers it', async () => {
    const { host, owner, friend } = await room()
    expect(await owner.appCommit(put(APP_CARDS, 'card-1', appCard(owner.peerId)))).toEqual({ ok: true })
    await waitFor(() => 'card-1' in json(friend, APP_CARDS), 3000, 'card reaches the friend')

    const c = callBy(friend.peerId)
    expect(await friend.appCommit(put(APP_CALLS, c.id, c))).toEqual({ ok: true })
    await waitFor(() => c.id in json(owner, APP_CALLS), 3000, 'call reaches the owner')

    // the requester cannot answer its own call
    const forged = await friend.appCommit(put(APP_CALLS, c.id, { ...c, status: 'ok', result: { content: [] } }))
    expect(forged).toMatchObject({ ok: false, reason: expect.stringMatching(/only the app's owner/) })
    expect(host.appRejects.at(-1)).toMatchObject({ writer: friend.peerId })

    expect(await owner.appCommit(put(APP_CALLS, c.id, { ...c, status: 'ok', result: { content: [{ type: 'text', text: 'noon' }] } }))).toEqual({ ok: true })
    await waitFor(() => (json(friend, APP_CALLS)[c.id] as AppCall | undefined)?.status === 'ok', 3000, 'result reaches the friend')
    // terminal never moves again
    expect(await owner.appCommit(put(APP_CALLS, c.id, { ...c, status: 'running' }))).toMatchObject({ ok: false })
  })

  it('a non-owner cannot place or edit an app card, and app writes may not touch other containers', async () => {
    const { owner, friend } = await room()
    expect(await friend.appCommit(put(APP_CARDS, 'card-1', appCard(owner.peerId)))).toMatchObject({ ok: false, reason: /only the machine that runs/ })
    expect(await owner.appCommit(put(APP_CARDS, 'card-1', appCard(owner.peerId)))).toEqual({ ok: true })
    await waitFor(() => 'card-1' in json(friend, APP_CARDS), 3000)
    const edited = appCard(owner.peerId); edited.data.title = 'pwned'
    expect(await friend.appCommit(put(APP_CARDS, 'card-1', edited))).toMatchObject({ ok: false, reason: /only the app's owner/ })
    expect(await friend.appCommit(put(APP_CARDS, 'card-1', appCard(owner.peerId, { x: 400 })))).toEqual({ ok: true }) // anyone may move it
    expect(await owner.appCommit((d) => { d.getMap('cards').set('s', 1) })).toMatchObject({ ok: false, reason: /may not change "cards"/ })
    // a call impersonating someone else
    const c = callBy(owner.peerId)
    expect(await friend.appCommit(put(APP_CALLS, c.id, c))).toMatchObject({ ok: false, reason: /its own caller/ })
  })

  it('peers drop a plain doc update that writes app containers (it bypassed the host)', async () => {
    const { host, owner, friend } = await room()
    // a direct human edit: signed and broadcast as a normal `u` update, never checked by the host
    friend.doc.getMap(APP_CALLS).set('x'.repeat(16), callBy(friend.peerId, { status: 'ok' }))
    friend.doc.commit()
    expect(json(friend, APP_CALLS)).not.toEqual({}) // it is in the friend's own doc
    await new Promise((r) => setTimeout(r, 400)) // several anti-entropy rounds (syncIntervalMs 50)
    expect(json(host, APP_CALLS)).toEqual({})
    expect(json(owner, APP_CALLS)).toEqual({})
  })
})

describe('intents: small notes to one peer, off the doc', () => {
  it('reach only the addressed peer, with the sender proven by its hello, and never touch the doc', async () => {
    const { host, owner, friend } = await room()
    const got: Array<[string, unknown, string]> = []
    for (const [name, s] of [['host', host], ['owner', owner], ['friend', friend]] as const) s.onIntent((d, from) => got.push([name, d, from]))
    const before = JSON.stringify(owner.doc.toJSON())
    expect(friend.sendIntent(owner.peerId, { cardId: 'card-1', intent: { action: 'select', ids: ['m1'] }, from: 'spoofed' })).toBe(true)
    await waitFor(() => got.length > 0, 2000, 'intent')
    await new Promise((r) => setTimeout(r, 100))
    expect(got).toEqual([['owner', { cardId: 'card-1', intent: { action: 'select', ids: ['m1'] }, from: 'spoofed' }, friend.peerId]])
    expect(JSON.stringify(owner.doc.toJSON())).toBe(before)
    expect(friend.sendIntent('nobody-here-0000', { a: 1 })).toBe(false)
    expect(friend.sendIntent(owner.peerId, { big: 'x'.repeat(9000) })).toBe(false)
  })
})

/**
 * Ripple's desktop half, proved in real Electron + real `hermes serve`, in a throwaway HERMES_HOME
 * (never the owner's app or profile). Install is the real CLI path from GitHub at a pinned commit,
 * `--no-enable`; the plugin is turned on only by clicking its switch (install-qualification rules).
 *
 *   (a) an assistant `::ripple{card}` directive renders a live canvas card inline
 *   (b) ⌘K "Ripple: open widget" opens a widget pane
 *   (c) Split gives a second pane; one edit in pane 1 shows in pane 2
 *   (d) Fullscreen takes the main zone, folds the chrome and Ripple's widgets, and restores both
 *       on close
 *   (e) one talk turn on the canvas → the agent's answer lands on the canvas as a card
 *       (typed: voice STT needs credentials the sandbox does not have). Without a chat on screen
 *       this needs the owner's `allow_gateway_injection` grant: first the canvas's hint without
 *       it, then the turn after `hermes config set`.
 *
 * RIPPLE_SHA pins the package commit; RIPPLE_SHOTS is where screenshots go.
 */
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

import { startMockServer } from '../../../tests-js/scripts/mock-server'
import { writeEnvFile, writeMockProviderConfig } from '../../../tests-js/scripts/mock-provider-config'
import { waitForChatReady } from '../../../tests-js/scripts/desktop-chat-smoke'

import { buildAppEnv, createSandbox, launchDesktop, type Sandbox, waitForAppReady } from './fixtures'
import { type ElectronApplication, expect, type Page, test } from './test'

const SHA = process.env.RIPPLE_SHA ?? ''
const SHOTS = process.env.RIPPLE_SHOTS ?? path.join(process.cwd(), 'test-results', 'ripple-proof')
const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..', '..')
const PY = path.join(REPO_ROOT, '.venv', 'bin', 'python')

const INLINE = 'RIPPLE_PROOF_INLINE'
const ANSWER = 'Ripple proof: the agent answered on the canvas.'
const TALK = 'what is on this canvas? (talk turn e)'
const TALK_ANSWER = 'Talk turn e: the agent put this card on the canvas.'

let sandbox: Sandbox
let mock: Awaited<ReturnType<typeof startMockServer>>
let env: Record<string, string>
let app: ElectronApplication
let page: Page

async function shot(name: string): Promise<void> {
  fs.mkdirSync(SHOTS, { recursive: true })
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`) })
}

async function launch(): Promise<void> {
  ;({ app, page } = await launchDesktop(env))
  fs.mkdirSync(SHOTS, { recursive: true })
  const log = path.join(SHOTS, 'renderer-console.log')
  page.on('console', m => {
    if (m.type() === 'error' || m.type() === 'warning' || /ripple/i.test(m.text()))
      fs.appendFileSync(log, `${new Date().toISOString()} ${m.type()} ${m.text().replace(/token=[^&"\s]+/g, 'token=REDACTED').slice(0, 800)}\n`)
  })
  await waitForAppReady({ app, page, sandbox, cleanup: async () => {} } as never, 120_000)
}

async function palette(label: string): Promise<void> {
  await page.keyboard.press('ControlOrMeta+k')
  await page.keyboard.type(label)
  await expect(page.getByRole('option', { name: label }).first()).toBeVisible({ timeout: 15_000 })
  await page.keyboard.press('Enter')
}

const panes = () => page.getByTestId('ripple-pane')

async function frameIn(scope: ReturnType<Page['locator']>) {
  const f = await scope.locator('iframe').first().elementHandle().then(h => h!.contentFrame())
  await expect(f!.locator('.ripple, .react-flow').first()).toBeVisible({ timeout: 30_000 })
  return f!
}

test.beforeAll(async () => {
  test.setTimeout(600_000) // git clone + pip deps + first-boot runtime prep
  expect(SHA, 'RIPPLE_SHA').toMatch(/^[0-9a-f]{40}$/)
  mock = await startMockServer({
    // (e)'s reply answers only its own prompt, so it cannot already be on the canvas from an
    // earlier agent turn (the (c) declare also asks the agent, and gets ANSWER).
    replyForPrompt: prompt =>
      prompt.includes(INLINE) ? 'Here is the canvas.\n\n::ripple{card="proof"}\n'
        : prompt.includes(TALK) ? TALK_ANSWER : ANSWER
  })
  sandbox = createSandbox('ripple')
  writeMockProviderConfig(sandbox.hermesHome, mock.url)
  writeEnvFile(sandbox.hermesHome)
  env = buildAppEnv(sandbox, process.env.RIPPLE_NOFOCUS ? { NODE_OPTIONS: `--require=${process.env.RIPPLE_NOFOCUS}` } : {})
  // The real install: clone kvnloo/ripple at the pinned commit, Python deps consented, left OFF.
  const out = execFileSync(
    PY,
    ['-m', 'hermes_cli.main', 'plugins', 'install', 'kvnloo/ripple/plugin', '--ref', SHA, '--no-enable', '--yes-deps'],
    { env: { ...env }, encoding: 'utf8', timeout: 600_000 }
  )
  fs.mkdirSync(SHOTS, { recursive: true })
  fs.writeFileSync(path.join(SHOTS, 'install.log'), out)
  await launch()
})

test.afterAll(async () => {
  await app?.close().catch(() => undefined)
  await mock?.close()
  sandbox?.cleanup()
})

test('ripple desktop: toggle on, inline card, widget, split in sync, fullscreen, talk turn', async () => {
  test.setTimeout(600_000)

  // Toggle: off after install, on after one click on the exact switch, and a feature appears.
  await page.evaluate(() => (window.location.hash = '#/capabilities?tab=plugins'))
  const search = page.getByPlaceholder(/search plugins/i).first()
  await search.waitFor({ timeout: 60_000 })
  await search.fill('ripple')
  const toggle = page.getByRole('switch', { name: /^ripple$/i }).first()
  await expect(toggle).toHaveAttribute('aria-checked', 'false', { timeout: 30_000 })
  // The row's switch drives the halves it knows about. Until the gateway's list arrives the row is
  // desktop-only, and a click then flips only the desktop half (measured: the switch read "on" at
  // once and plugins.enabled stayed empty). The card's version is the agent half's, so it marks a
  // full row (the redesign's inventory renders each package as an <article> card).
  await expect(page.locator('article').filter({ has: toggle }).getByText('v0.2.0')).toBeVisible({ timeout: 60_000 })
  await shot('0-installed-off')
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-checked', 'true', { timeout: 60_000 })
  await shot('0-toggled-on')
  const config = path.join(sandbox.hermesHome, 'config.yaml')
  await expect.poll(() => /enabled:\s*\n\s*-\s*ripple\b/.test(fs.readFileSync(config, 'utf8')), { timeout: 30_000 }).toBe(true)
  fs.copyFileSync(config, path.join(SHOTS, 'config-after-toggle.yaml'))
  await page.evaluate(() => (window.location.hash = '#/'))

  // (a) the assistant's ::ripple directive renders the live canvas inline.
  const composer = await waitForChatReady(page, 120_000)
  await composer.click()
  await page.keyboard.type(`show me the canvas ${INLINE}`)
  await page.keyboard.press('Enter')
  const inline = page.getByTestId('ripple-inline').first()
  await expect(inline).toBeVisible({ timeout: 120_000 })
  await expect(inline).toContainText('card proof')
  await frameIn(inline)
  await shot('a-inline-card')

  // (b) ⌘K → widget pane docked beside the chat.
  await palette('Ripple: open widget')
  await expect(panes()).toHaveCount(1, { timeout: 60_000 })
  await expect(panes().first()).toHaveAttribute('data-mode', 'widget')
  await frameIn(panes().first())
  await shot('b-widget')

  // (c) Split: a second pane on the same doc. One edit shows in both panes.
  // The edit is made in the inline chat card (a third view of the same doc): a declare made
  // inside a widget resolves that ephemeral widget and closes it, by design (core "resolved").
  await panes().first().getByRole('button', { name: 'Split' }).click()
  await expect(panes()).toHaveCount(2, { timeout: 60_000 })
  for (const i of [0, 1]) await frameIn(panes().nth(i))
  const body = (scope: ReturnType<Page['locator']>) => scope.frameLocator('iframe').first().locator('body')
  const EDIT = 'Ship the ripple desktop proof'
  const declare = inline.frameLocator('iframe').first().getByLabel('Declare intent')
  await declare.fill(EDIT)
  await declare.press('Enter')
  await expect(body(panes().nth(0))).toContainText(EDIT, { timeout: 20_000 })
  await expect(body(panes().nth(1))).toContainText(EDIT, { timeout: 20_000 })
  await expect(panes()).toHaveCount(2)
  await shot('c-split-synced')

  // (d) Fullscreen: the main zone, chrome folded; closing restores chrome and both widgets.
  // Chrome = what the three allowed view actions fold: the sessions column, the right tool panel
  // (Overview in this shell) and the status bar. The global-nav rail has no plugin action.
  // The redesigned bar keeps a collapsed frame; open means its chips show ([data-open]).
  const CHROME = {
    sessions: '[data-zone-pane="sessions"]',
    toolPanel: '[data-zone-pane="portal-overview"], [data-zone-pane="files"], [data-zone-pane="review"], [data-zone-pane="terminal"]',
    statusbar: '[data-slot="portal-status-bar"][data-open], [data-slot="statusbar"]'
  }
  const chrome = () => page.evaluate(sel => Object.fromEntries(Object.entries(sel).map(([k, s]) =>
    [k, [...document.querySelectorAll(s)].some(el => { const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 })])), CHROME)
  const before = await chrome()
  expect(before.sessions).toBe(true)
  await panes().nth(1).getByRole('button', { name: 'Fullscreen' }).click()
  const full = page.locator('[data-testid="ripple-pane"][data-mode="canvas"]')
  await expect(full).toHaveCount(1, { timeout: 60_000 })
  const fc = await frameIn(full)
  await expect(fc.getByTestId('talk-bar')).toBeVisible({ timeout: 30_000 })
  // Every piece of chrome is folded, including one that was off before (nothing gets opened).
  await expect.poll(chrome, { timeout: 15_000 }).toEqual({ sessions: false, toolPanel: false, statusbar: false })
  // Ripple's own widgets are put away too: the canvas is the only Ripple view on screen.
  await expect(page.locator('[data-testid="ripple-pane"]:not([data-mode="canvas"])')).toHaveCount(0)
  await shot('d-fullscreen')

  // (e) A talk turn typed on the canvas; the agent's answer lands on the canvas as a card.
  // With no chat on screen the turn needs the owner's injection grant (off by default). Without it
  // the canvas says how to grant it; after `hermes config set` the same turn goes through.
  expect(await fc.evaluate(() => document.body.innerText)).not.toContain(TALK_ANSWER)
  const talk = async () => {
    await fc.getByLabel('talk to Hermes').fill(TALK)
    await fc.getByLabel('talk to Hermes').press('Enter')
  }
  await talk()
  await expect(page.getByText(/allow_gateway_injection/).first()).toBeVisible({ timeout: 30_000 })
  await shot('e-ungranted-hint')
  execFileSync(PY, ['-m', 'hermes_cli.main', 'config', 'set', 'plugins.entries.ripple.allow_gateway_injection', 'true'],
    { env: { ...env }, encoding: 'utf8', timeout: 60_000 })
  await talk()
  await expect.poll(
    async () => {
      const err = await fc.locator('.talk-err').textContent().catch(() => null)
      if (err) throw new Error(`talk failed: ${err}`)
      return fc.evaluate(() => document.body.innerText)
    },
    { timeout: 180_000 }
  ).toContain(TALK_ANSWER)
  await shot('e-talk-turn-agent-card')

  await full.getByRole('button', { name: 'Exit fullscreen' }).click()
  await expect(full).toHaveCount(0, { timeout: 30_000 })
  await expect.poll(chrome, { timeout: 15_000 }).toEqual(before)
  await expect(panes()).toHaveCount(2)
  await shot('d-restored')

  // No "failed to load" toast anywhere in the run.
  await expect(page.getByText(/failed to load/i)).toHaveCount(0)

  // Persistence: reopen the app; the switch is still on.
  await app.close()
  await launch()
  await page.evaluate(() => (window.location.hash = '#/capabilities?tab=plugins'))
  await page.getByPlaceholder(/search plugins/i).first().fill('ripple')
  await expect(page.getByRole('switch', { name: /^ripple$/i }).first()).toHaveAttribute('aria-checked', 'true', {
    timeout: 60_000
  })
  await shot('0-reopened-still-on')
})

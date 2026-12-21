// Izspēlē paraugu no sākuma līdz diplomam, arī bez interneta, un pārbauda redaktoru.
// python3 spele/test/serve.py 8090 &   node spele/test/play.mjs http://localhost:8090 [mape ekrānattēliem]
import { createRequire } from 'node:module'
import { mkdirSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const { chromium, devices } = createRequire('/')('playwright')
const base = process.argv[2] || 'http://localhost:8090', shots = process.argv[3], url = `${base}/jelgava/`
if (shots) mkdirSync(shots, { recursive: true })
const quest = JSON.parse(readFileSync(new URL('../quests/jelgava/quest.json', import.meta.url)))
const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] })

for (const lang of ['lv', 'en']) {
  const { defaultBrowserType, ...phone } = devices['iPhone SE'] // mazākais ekrāns
  const ctx = await browser.newContext({ ...phone, serviceWorkers: 'allow' })
  const p = await ctx.newPage(), errors = []
  p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  const snap = async (n) => {
    const over = await p.evaluate(() => document.documentElement.scrollWidth - screen.width)
    assert.ok(over <= 0, `${n}: lapa ir ${over}px par platu`)
    if (shots) { await p.waitForTimeout(700); await p.screenshot({ path: `${shots}/${lang}-${n}.png`, fullPage: true }) }
  }
  await p.goto(`${url}?lang=${lang}`)
  await p.waitForSelector('#ready:not([hidden])'); await snap('0-sakums')
  await p.click('.go'); await p.waitForSelector('.hub'); await snap('1-karte')
  await ctx.setOffline(true)

  for (const t of quest.tasks) {
    await p.goto(`${url}#${t.id}`); await p.waitForSelector(`.task-${t.type}`); await snap(`2-${t.id}`)
    await p.click('.task>.go'); assert.ok(await p.textContent('.msg'), 'tukša atbilde dod paziņojumu')
    if (t.options) {
      const wrong = t.options.findIndex((o) => !o.right), right = t.options.findIndex((o) => o.right)
      const btn = p.locator(t.type === 'pick' ? '.pic' : '.opt')
      await btn.nth(wrong).click(); await p.click('.task>.go'); await p.waitForSelector('.msg.bad')
      await p.click('.help .soft'); await p.waitForSelector('.hint'); await snap(`3-${t.id}-majiens`)
      await btn.nth(right).click()
    } else if (t.type === 'map') {
      const m = await p.locator('.map-in').boundingBox()
      await p.locator('.map-in').click({ position: { x: m.width * t.target.x / 100, y: m.height * t.target.y / 100 } })
    } else await p.fill('input[type=text]', (t.type === 'code' ? t.code : t.answers)[lang].toLowerCase())
    await p.click('.task>.go'); await p.waitForSelector('.won'); await snap(`4-${t.id}-atrisinats`)
  }
  await p.goto(`${url}#karte`); await p.reload(); await p.waitForSelector('.hub'); await snap('5-visi')
  await p.goto(`${url}#vards`); await p.waitForSelector('.word')
  const target = [...quest.word[lang].toUpperCase()]
  for (const c of [...target].reverse()) await p.locator('.tile:not(:disabled)', { hasText: c }).first().click()
  await p.waitForTimeout(1000); await snap('6-vards')
  for (const c of target) await p.locator('.tile:not(:disabled)', { hasText: c }).first().click()
  await p.waitForSelector('.end'); await p.waitForTimeout(900); await p.fill('#team', 'Ozolu ģimene'); await snap('7-beigas')
  const offline = errors.filter((e) => !/ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(e))
  assert.deepEqual(offline, [])
  await ctx.setOffline(false); await p.reload(); await p.waitForSelector('.end')
  // QR saite no parastās kameras atver un atrisina īsto uzdevumu.
  const q = await (await browser.newContext()).newPage()
  await q.goto(`${url}?k=nagla7`); await q.waitForSelector('.won')
  await q.setViewportSize({ width: 1280, height: 800 })
  if (shots) {
    await q.goto(`${url}?lang=${lang}`); await q.waitForTimeout(1800); await q.screenshot({ path: `${shots}/${lang}-8-dators.png` })
    const w = p.waitForEvent('download').catch(() => null)
    await p.evaluate(() => { navigator.canShare = undefined }); await p.click('.diploma .go'); await (await w)?.saveAs(`${shots}/${lang}-9-diploms.png`)
  }
  console.log(lang, 'ok'); await ctx.close()
}

const e = await (await browser.newContext({ viewport: { width: 1360, height: 900 } })).newPage(), bad = []
e.on('pageerror', (x) => bad.push(x.message))
await e.goto(`${url}redaktors.html`); await e.waitForSelector('.nav')
await e.fill('[aria-label="Nosaukums (LV)"]', 'Mana spēle'); await e.waitForTimeout(1200)
assert.equal(await e.frameLocator('iframe').locator('h1').textContent(), 'Mana spēle')
for (const [i, t] of quest.tasks.entries()) {
  await e.locator('.nav').nth(i + 1).click(); await e.frameLocator('iframe').locator(`.task-${t.type}`).waitFor()
  if (shots) await e.screenshot({ path: `${shots}/red-${t.type}.png`, fullPage: true })
}
await e.click('text=Pievienot uzdevumu'); await e.locator('.nav').nth(quest.tasks.length + 2).click()
assert.ok(await e.isVisible('.warn'), 'brīdina, ka vārds ir par īsu')
assert.equal((await (await e.request.get(`${url}quest.json`)).json()).title.lv, quest.title.lv, 'paraugu publicēt nevar')
assert.equal((await e.request.put(`${base}/api/jelgava/quest`, { data: quest })).status(), 403)
assert.deepEqual(bad, []); console.log('redaktors ok')
await browser.close()

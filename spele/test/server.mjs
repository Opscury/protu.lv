// Publicēšana ar paroli, statistika, versijas un QR skenēšana ar kameru (attēls no img/zime.svg).
// node spele/build.mjs && node spele/test/server.mjs
import { createRequire } from 'node:module'
import { spawn, execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
const { chromium } = createRequire('/')('playwright')
const here = join(dirname(fileURLToPath(import.meta.url)), '..'), root = mkdtempSync(join(tmpdir(), 'spele-')), env = { ...process.env, SPELE_ROOT: root }
const key = execFileSync('python3', [join(here, 'server/spele_api.py'), 'key', 'jelgava'], { env }).toString().trim()
const srv = spawn('python3', [join(here, 'test/serve.py'), '8196'], { env, stdio: 'inherit' }), base = 'http://localhost:8196'
for (let i = 0; i < 50; i++) { try { await fetch(`${base}/jelgava/`); break } catch { await new Promise((r) => setTimeout(r, 100)) } }
let browser
try {
  const quest = JSON.parse(readFileSync(join(here, 'quests/jelgava/quest.json'))), api = `${base}/api/jelgava/`
  const put = (q, k) => fetch(`${api}quest`, { method: 'PUT', body: typeof q === 'string' ? q : JSON.stringify(q), headers: { 'X-Key': k } })
  assert.equal((await put(quest, 'nepareiza')).status, 403)
  assert.equal((await put('{', key)).status, 400)
  assert.equal((await put({ ...quest, hero: 'data:image/png;base64,PHN2Zz4=' }, key)).status, 400, 'viltots attēls')
  assert.equal((await fetch(`${base}/api/cita/start`, { method: 'POST' })).status, 404)
  const px = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
  const saved = await (await put({ ...quest, title: { lv: 'Jauns nosaukums' }, hero: px }, key)).json()
  assert.match(saved.hero, /^img\/u-[0-9a-f]{16}\.png$/)
  assert.equal((await fetch(`${base}/jelgava/${saved.hero}`)).status, 200)
  assert.equal((await (await fetch(`${base}/jelgava/quest.json`)).json()).title.lv, 'Jauns nosaukums')
  await put(quest, key); assert.equal(readdirSync(join(root, 'private/jelgava/versions')).length, 1)
  await fetch(`${api}start`, { method: 'POST' }); await fetch(`${api}finish`, { method: 'POST' })
  assert.equal((await fetch(`${api}stats`)).status, 403)
  assert.deepEqual(Object.values(await (await fetch(`${api}stats`, { headers: { 'X-Key': key } })).json()), [{ start: 1, finish: 1 }])
  console.log('publicēšana un skaits ok')

  // Kamera: zīme kā y4m kadrs.
  const b0 = await chromium.launch(), p0 = await b0.newPage({ viewport: { width: 640, height: 480 } })
  await p0.setContent(`<style>body{margin:0;background:#777;display:grid;place-items:center;height:100vh}img{width:400px;transform:rotate(7deg)}</style><img src="data:image/svg+xml;base64,${readFileSync(join(here, 'quests/jelgava/img/zime.svg')).toString('base64')}">`)
  const y = Buffer.from(await p0.evaluate(async (b64) => {
    const i = new Image(); i.src = `data:image/png;base64,${b64}`; await i.decode()
    const c = new OffscreenCanvas(640, 480).getContext('2d'); c.drawImage(i, 0, 0); const d = c.getImageData(0, 0, 640, 480).data
    return Array.from({ length: 640 * 480 }, (_, k) => Math.round(16 + 0.859 * (0.299 * d[k * 4] + 0.587 * d[k * 4 + 1] + 0.114 * d[k * 4 + 2])))
  }, (await p0.screenshot()).toString('base64')))
  await b0.close()
  const frame = Buffer.concat([Buffer.from('FRAME\n'), y, Buffer.alloc(640 * 240, 128)])
  writeFileSync(join(root, 'cam.y4m'), Buffer.concat([Buffer.from('YUV4MPEG2 W640 H480 F10:1 Ip A1:1 C420jpeg\n'), frame, frame]))
  browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${join(root, 'cam.y4m')}`] })
  const p = await browser.newPage(); await p.goto(`${base}/jelgava/#${quest.tasks.find((t) => t.type === 'code').id}`)
  await p.click('.scan'); await p.waitForSelector('.won', { timeout: 15000 }); console.log('QR skenēšana ok')
} finally { await browser?.close(); srv.kill() }

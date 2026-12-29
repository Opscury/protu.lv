// node --test stiki/server/server.test.mjs: no kases līdz apmaksai ar izdomātu MakeCommerce serveri
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test, { after, before } from 'node:test'
import { catalog, deals, shop as real } from '../shop.mjs'
import { makeCommerce } from './maksajums.mjs'
import { veikals } from './veikals.mjs'

const shop = { ...real, open: true, sendDays: 3, seller: { name: 'Anna Paraugs', regNo: '000000-00000', address: 'Parauga iela 1, Jelgava', email: 'veikals@example.com' } }
const lockers = [{ id: 'omniva-1', carrier: 'Omniva', name: 'Jelgavas RIMI', address: 'Parauga iela 2, Jelgava' }]
const secret = 'noslepums'
const dir = mkdtempSync(join(tmpdir(), 'stiki-'))
const sent = []
const asked = []
let mailDown = false
let bankDown = false
let app
let bank
let base
const listen = (s) => new Promise((ok) => s.listen(0, '127.0.0.1', () => ok(`http://127.0.0.1:${s.address().port}`)))
const make = (host, over = {}) => veikals({ shop, catalog, deals, lockers, dir, log: () => {}, payment: makeCommerce({ host, shopId: 'sh', secret, site: shop.site }),
  send: async (m) => { if (mailDown) throw new Error('nav'); sent.push(m) }, ...over })

before(async () => {
  bank = createServer(async (req, res) => {
    let t = ''
    for await (const c of req) t += c
    asked.push({ auth: req.headers.authorization, ...JSON.parse(t) })
    if (bankDown) return res.writeHead(500).end('{}')
    const id = `trx${asked.length}`
    res.writeHead(201).end(JSON.stringify({ id, _links: { Pay: { href: 'https://api.example.com/nav-lapa' } }, payment_methods: { other: [{ name: 'redirect', url: `https://pay.example.com/?trx=${id}` }] } }))
  })
  app = make(await listen(bank))
  base = await listen(app.server)
})
after(() => { app.server.close(); bank.close() })

let ip = 0
const post = (path, body, headers = {}) => fetch(base + path, { method: 'POST', redirect: 'manual', headers: { 'content-type': 'application/json', 'x-real-ip': `10.0.0.${++ip}`, ...headers }, body: JSON.stringify(body) })
const good = { how: 'pakomats', locker: 'omniva-1', name: 'Pircēja Paraugs', email: 'pirceja@example.com', phone: '+371 20000000', ok: 'on', items: { varoni: 1, s01: 1, s04: 1, s06: 1 } }
const file = (nr) => JSON.parse(readFileSync(join(dir, 'pasutijumi', `${nr}.json`), 'utf8'))
async function place(extra) {
  const r = await post('/api/pasutijums', { ...good, ...extra })
  const { pay } = await r.json()
  assert.equal(r.status, 200)
  const nr = asked.at(-1).transaction.reference
  return { nr, pay, ...file(nr) }
}
function message(o, status, over = {}, key = secret) {
  const json = JSON.stringify({ amount: String(o.total / 100), currency: 'EUR', message_type: 'payment_return', reference: o.nr, shop: 'sh', status, transaction: o.trx, ...over })
  return new URLSearchParams({ json, mac: createHash('sha512').update(json + key).digest('hex').toUpperCase() })
}
const tell = (body, path = 'zina') => fetch(`${base}/api/maksajums/${path}`, { method: 'POST', redirect: 'manual', body })
const settle = async () => { await new Promise((r) => setTimeout(r, 30)); await app.flush() }

test('pasūtījums: summu rēķina serveris, pircējs nonāk maksājumu lapā (nevis API adresē)', async () => {
  const o = await place({ total: 1, items: { ...good.items, zzz: 5 } })
  assert.equal(o.pay, `https://pay.example.com/?trx=${o.trx}`)
  assert.equal(o.total, 1200 + 500 + 300)
  const { transaction: t, auth } = asked.at(-1)
  assert.equal(t.amount, '20.00')
  assert.equal(auth, `Basic ${Buffer.from(`sh:${secret}`).toString('base64')}`)
  assert.equal(o.state, 'waiting')
})
test('apmaksa: viena vēstule pircējam un viena veikalam, arī ja ziņa atnāk trīs reizes vienlaikus', async () => {
  sent.length = 0
  const o = await place()
  const [back] = await Promise.all([tell(message(o, 'COMPLETED'), 'atpakal'), tell(message(o, 'COMPLETED')), tell(message(o, 'COMPLETED'))])
  assert.equal(back.status, 303)
  assert.equal(back.headers.get('location'), `/paldies/?nr=${o.nr}&k=${o.key}`)
  await tell(message(o, 'CANCELLED')) // novēlota ziņa apmaksātu pasūtījumu nemaina
  await settle()
  assert.deepEqual(sent.map((m) => m.to), ['pirceja@example.com', 'veikals@example.com'])
  for (const part of [o.nr, '20,00', 'Jelgavas RIMI', '14 dienu', '/atteikties/', 'Parauga iela 1', '3 darba dienu']) assert.ok(sent[0].text.includes(part), part)
  assert.ok(!sent[0].text.match(/undefined|null|\[object/))
  const s = await (await fetch(`${base}/api/pasutijums?nr=${o.nr}&k=${o.key}`)).json()
  assert.deepEqual(s, { nr: o.nr, state: 'paid' })
})
test('viltots paraksts, cita summa, cits veikals vai darījums: pasūtījums paliek neapmaksāts', async () => {
  const o = await place()
  for (const m of [message(o, 'COMPLETED', {}, 'cits'), message(o, 'COMPLETED', { amount: '0.01' }), message(o, 'COMPLETED', { shop: 'x' }), message(o, 'COMPLETED', { transaction: 'x' }), new URLSearchParams({ json: '{}' })])
    assert.ok((await tell(m)).status >= 400)
  assert.equal(file(o.nr).state, 'waiting')
})
test('bez slepenās atslēgas nevienai ziņai netic', () => {
  const m = Object.fromEntries(message({ total: 100, nr: 'S1', trx: 't' }, 'COMPLETED', {}, 'undefined'))
  for (const secret of [undefined, '']) assert.equal(makeCommerce({ shopId: 'sh', secret, site: '' }).read(m), null)
})
test('atcelts maksājums, pēc tam tomēr samaksā', async () => {
  const o = await place()
  await tell(message(o, 'CANCELLED'), 'atpakal')
  assert.equal(file(o.nr).state, 'cancelled')
  await tell(message(o, 'COMPLETED'))
  assert.equal(file(o.nr).state, 'paid')
  await tell(message(o, 'REFUNDED'))
  assert.equal(file(o.nr).state, 'refunded')
})
test('kļūdas pie laukiem; tukšs grozs; vēstules adrese', async () => {
  const r = await post('/api/pasutijums', { how: 'vestule', items: { varoni: 1 } })
  assert.equal(r.status, 400)
  assert.deepEqual(Object.keys((await r.json()).problems).sort(), ['city', 'email', 'name', 'ok', 'phone', 'street', 'zip'])
  assert.ok((await (await post('/api/pasutijums', { ...good, locker: 'izdomats' })).json()).problems.locker)
  assert.equal((await post('/api/pasutijums', { ...good, items: {} })).status, 400)
  assert.equal((await place({ how: 'vestule', street: 'Lielā 1', city: 'Jelgava', zip: '3001' })).to.zip, 'LV-3001')
})
test('rindu pārnesumi vārdā neveido jaunas e-pasta galvenes', async () => {
  assert.equal((await place({ name: 'Anna\r\nBcc: x@example.com' })).name, 'Anna Bcc: x@example.com')
  assert.equal((await post('/api/pasutijums', { ...good, email: 'a@example.com,b@example.com' })).status, 400)
})
test('svešu pasūtījumu neredz, un ceļus nevar izlauzt', async () => {
  const o = await place()
  for (const q of [`nr=${o.nr}`, `nr=${o.nr}&k=${'0'.repeat(32)}`, `nr=..%2F..%2Fx&k=1`]) assert.equal((await fetch(`${base}/api/pasutijums?${q}`)).status, 404)
})
test('atteikums: tikai ar īsto e-pastu, apstiprinājums abiem ar datumu', async () => {
  const o = await place()
  const v = { name: 'Pircēja Paraugs', order: o.nr.toLowerCase(), email: 'Pirceja@example.com', what: '' }
  assert.equal((await post('/api/atteikums', v)).status, 400) // vēl nav apmaksāts
  await tell(message(o, 'COMPLETED'))
  await settle()
  sent.length = 0
  assert.equal((await post('/api/atteikums', { ...v, email: 'cits@example.com' })).status, 400)
  const r = await (await post('/api/atteikums', v)).json()
  assert.match(r.at, /\d{2}\.\d{2}\.\d{4}/)
  await settle()
  assert.deepEqual(sent.map((m) => m.to), ['pirceja@example.com', 'veikals@example.com'])
  assert.ok(sent[0].text.includes(r.at) && sent[0].text.includes('no visa pasūtījuma'))
})
test('pasts neatbild: vēstule paliek rindā un aiziet vēlāk', async () => {
  const o = await place()
  sent.length = 0
  mailDown = true
  await tell(message(o, 'COMPLETED'))
  await settle()
  assert.equal(readdirSync(join(dir, 'pasts')).length, 2)
  mailDown = false
  await app.flush()
  assert.equal(sent.length, 2)
  assert.equal(readdirSync(join(dir, 'pasts')).length, 0)
})
test('maksājumu pakalpojums neatbild: saprotama kļūda', async () => {
  bankDown = true
  const r = await post('/api/pasutijums', good)
  bankDown = false
  assert.equal(r.status, 502)
  assert.match((await r.json()).error, /Nauda nav noņemta/)
})
test('pēc pārstartēšanas numuri turpinās; slēgtā veikalā pasūtīt nevar; ir ierobežojums', async () => {
  const before = Number((await place()).nr.slice(1))
  const again = make(`http://127.0.0.1:${bank.address().port}`)
  const u = await listen(again.server)
  await fetch(`${u}/api/pasutijums`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(good) })
  assert.equal(asked.at(-1).transaction.reference, `S${before + 1}`)
  let r
  for (let i = 0; i < 15; i++) r = await fetch(`${u}/api/pasutijums`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })
  assert.equal(r.status, 429)
  again.server.close()
  const shut = make('http://127.0.0.1:1', { shop: { ...shop, open: false } })
  assert.equal((await fetch(`${await listen(shut.server)}/api/pasutijums`, { method: 'POST', body: '{}' })).status, 503)
  shut.server.close()
})

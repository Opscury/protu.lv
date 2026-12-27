// Pasūtījumu serveris: kase, maksājuma ziņas, atteikumi. Bez bibliotēkām, dati ir JSON faili mapē `dir`.
// Palaiž server/start.mjs. Testi (server.test.mjs) dod savu veikalu, maksājumu un pastu.
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { mkdirSync, readdirSync } from 'node:fs'
import { readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { clean, lines, totals } from '../src/cart.mjs'
import { paidBuyer, paidSeller, withdrawn } from './vestules.mjs'

const EMAIL = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/
const NR = /^S\d{4,9}$/
const MAX_BODY = 20000
const PER_IP = 15 // pieprasījumi stundā no vienas adreses

const line = (v, max = 120) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f\s]+/g, ' ').trim().slice(0, max) : '')
const riga = (d) => new Intl.DateTimeFormat('lv-LV', { timeZone: 'Europe/Riga', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(d)
class Bad extends Error { constructor(status, error, problems) { super(error); Object.assign(this, { status, problems }) } }

export function veikals({ shop, catalog, deals, lockers, payment, send, dir, log = console.error }) {
  const orders = join(dir, 'pasutijumi')
  const outbox = join(dir, 'pasts')
  for (const d of [orders, outbox]) mkdirSync(d, { recursive: true, mode: 0o700 })
  let last = Math.max(1000, ...readdirSync(orders).map((f) => Number(f.match(/^S(\d+)\.json$/)?.[1] ?? 0)))
  const lockerBy = new Map(lockers.map((l) => [l.id, l]))

  // Faili: vispirms blakus, tad pārsauc, lai pēc strāvas pārrāvuma nepaliktu puse.
  const save = async (file, data) => { await writeFile(`${file}.tmp`, JSON.stringify(data, null, 1), { mode: 0o600 }); await rename(`${file}.tmp`, file) }
  const load = async (nr) => (NR.test(nr) ? JSON.parse(await readFile(join(orders, `${nr}.json`), 'utf8').catch(() => 'null')) : null)
  let chain = Promise.resolve()
  /** Izmaiņas pa vienai: pircēja atgriešanās un bankas ziņa mēdz atnākt vienlaikus. */
  const one = (run) => { const p = chain.then(run); chain = p.catch(() => {}); return p }

  // Pasts: vēstule vispirms failā, dzēš tikai pēc nosūtīšanas. Neizdevās = mēģina vēlreiz.
  let mailing = null
  const flush = () => (mailing ??= (async () => {
    for (const f of (await readdir(outbox)).filter((x) => x.endsWith('.json')).sort()) {
      try { await send(JSON.parse(await readFile(join(outbox, f), 'utf8'))); await unlink(join(outbox, f)) } catch (e) { log(`pasts ${f}: ${e.message}`) }
    }
  })().finally(() => { mailing = null }))
  const mail = async (id, ...all) => { for (const [i, m] of all.entries()) await save(join(outbox, `${id}-${i}.json`), m) }

  function check(v) {
    const p = {}
    const to = {}
    if (v.how === 'pakomats') {
      to.locker = lockerBy.get(v.locker)
      if (!to.locker) p.locker = 'Izvēlies pakomātu no saraksta.'
    } else {
      Object.assign(to, { street: line(v.street), city: line(v.city), zip: line(v.zip).toUpperCase().replace(/^(?:LV-?)?(\d{4})$/, 'LV-$1') })
      if (!to.street) p.street = 'Ieraksti ielu, māju un dzīvokli.'
      if (!to.city) p.city = 'Ieraksti pilsētu vai pagastu.'
      if (!/^LV-\d{4}$/.test(to.zip)) p.zip = 'Pasta indekss ir formā LV-3001.'
    }
    const o = { to, name: line(v.name), email: line(v.email, 200), phone: line(v.phone, 30) }
    if (!o.name) p.name = 'Ieraksti vārdu un uzvārdu.'
    if (!EMAIL.test(o.email)) p.email = 'Pārbaudi e-pasta adresi.'
    if (o.phone.replace(/\D/g, '').length < 8) p.phone = 'Tālruņa numurā jābūt vismaz 8 cipariem.'
    if (!v.ok) p.ok = 'Lai pasūtītu, jāpiekrīt noteikumiem.'
    if (Object.keys(p).length) throw new Bad(400, 'Pārbaudi atzīmētos laukus.', p)
    return o
  }

  async function order(v, ip) {
    const who = check(v)
    const items = clean(v.items, catalog)
    const t = totals(items, catalog, { post: shop.post, freeFrom: shop.freeFrom, deals })
    if (!t.count) throw new Bad(400, 'Grozs ir tukšs.')
    // Cenas vienmēr no kataloga, nekad no pārlūka.
    const o = { nr: `S${++last}`, key: randomBytes(16).toString('hex'), state: 'waiting', at: new Date().toISOString(), ...who, items,
      rows: lines(items, catalog), saved: t.saved, ship: t.ship, gift: t.free, total: t.total }
    const file = join(orders, `${o.nr}.json`)
    await save(file, o)
    let pay
    try { pay = await payment.create({ nr: o.nr, total: o.total, email: o.email, ip }) } catch (e) {
      log(`maksājums ${o.nr}: ${e.message}`)
      throw new Bad(502, 'Maksājumu lapa šobrīd neatbild. Nauda nav noņemta, pamēģini vēlreiz pēc brīža.')
    }
    await save(file, { ...o, trx: pay.id })
    return { pay: pay.url }
  }

  /** Ziņa no maksājumu pakalpojuma. Droši saņemt vairākas reizes un jebkurā secībā. */
  const paid = (msg) => one(async () => {
    const o = await load(msg.nr)
    if (!o || o.trx !== msg.trx) throw new Bad(404, 'Nav tāda pasūtījuma.')
    if (msg.cents !== o.total) { log(`SUMMA NESAKRĪT ${o.nr}: ${msg.cents} pret ${o.total}`); throw new Bad(400, 'Summa nesakrīt.') }
    const next = o.state === 'paid' ? (msg.state === 'refunded' ? 'refunded' : 'paid') : o.state === 'refunded' ? 'refunded' : msg.state
    if (next === o.state) return o
    // Vēstules pirms statusa: ja serveris nokrīt pa vidu, nākamā ziņa tās uzraksta no jauna.
    if (next === 'paid') await mail(o.nr, paidBuyer(o, shop), paidSeller(o, shop))
    const now = { ...o, state: next, [`${next}At`]: new Date().toISOString() }
    await save(join(orders, `${o.nr}.json`), now)
    flush()
    return now
  })

  const withdraw = (v) => one(async () => {
    const nr = line(v.order).toUpperCase().replace(/^(NR\.?\s*)?S?\s*(\d+)$/, 'S$2')
    const name = line(v.name)
    if (!name) throw new Bad(400, 'Pārbaudi atzīmētos laukus.', { name: 'Ieraksti vārdu un uzvārdu.' })
    const o = await load(nr)
    if (!o || !['paid', 'refunded'].includes(o.state) || o.email.toLowerCase() !== line(v.email, 200).toLowerCase()) {
      throw new Bad(400, `Pasūtījums ar šādu numuru un e-pastu nav atrasts. Abi ir apstiprinājuma e-pastā. Ja neizdodas, atsūti atteikumu uz ${shop.seller.email}.`)
    }
    const all = o.withdrawals ?? []
    if (all.length >= 5) throw new Bad(400, `Par šo pasūtījumu jau ir saņemti vairāki atteikumi. Raksti uz ${shop.seller.email}.`)
    const w = { at: riga(new Date()), name, what: line(v.what, 1000) }
    await mail(`${nr}-atteikums${all.length + 1}`, ...withdrawn(o, w, shop))
    await save(join(orders, `${nr}.json`), { ...o, withdrawals: [...all, w] })
    flush()
    return { at: w.at }
  })

  const hits = new Map()
  function limit(ip) {
    const now = Date.now()
    if (hits.size > 5000) hits.clear()
    const mine = (hits.get(ip) ?? []).filter((t) => now - t < 3600e3)
    if (mine.length >= PER_IP) throw new Bad(429, 'Pārāk daudz mēģinājumu. Pamēģini pēc stundas.')
    hits.set(ip, [...mine, now])
  }
  async function body(req) {
    let text = ''
    req.setEncoding('utf8')
    for await (const c of req) if ((text += c).length > MAX_BODY) throw new Bad(413, 'Pārāk daudz datu.')
    const type = req.headers['content-type'] ?? ''
    if (type.startsWith('application/x-www-form-urlencoded')) return Object.fromEntries(new URLSearchParams(text))
    if (!type.startsWith('application/json')) throw new Bad(415, 'Nederīgs formāts.')
    let v = null
    try { v = JSON.parse(text) } catch { /* zemāk */ }
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Bad(400, 'Nederīgi dati.')
    return v
  }

  async function answer(req, url) {
    const ip = req.headers['x-real-ip'] ?? req.socket.remoteAddress
    const route = `${req.method} ${url.pathname}`
    if (route === 'GET /api/pasutijums') {
      const o = await load(url.searchParams.get('nr') ?? '')
      const k = Buffer.from(url.searchParams.get('k') ?? '')
      if (!o || k.length !== o.key.length || !timingSafeEqual(k, Buffer.from(o.key))) throw new Bad(404, 'Nav tāda pasūtījuma.')
      return { json: { nr: o.nr, state: o.state } }
    }
    if (route === 'POST /api/maksajums/atpakal' || route === 'POST /api/maksajums/zina') {
      const msg = payment.read(await body(req))
      if (!msg) throw new Bad(400, 'Nederīgs paraksts.')
      const o = await paid(msg)
      return route.endsWith('zina') ? { json: { ok: true } } : { to: `/paldies/?nr=${o.nr}&k=${o.key}` }
    }
    if (route === 'POST /api/pasutijums' || route === 'POST /api/atteikums') {
      if (!shop.open) throw new Bad(503, 'Veikals vēl nav atvērts.')
      const v = await body(req)
      limit(ip)
      return { json: await (route.endsWith('atteikums') ? withdraw(v) : order(v, ip)) }
    }
    throw new Bad(404, 'Nav tādas adreses.')
  }

  const server = createServer(async (req, res) => {
    let status = 200
    let out
    try {
      const r = await answer(req, new URL(req.url, 'http://x'))
      if (r.to) return void res.writeHead(303, { location: r.to, 'cache-control': 'no-store' }).end()
      out = r.json
    } catch (e) {
      status = e instanceof Bad ? e.status : 500
      if (status === 500) log(e)
      out = { error: status === 500 ? 'Kaut kas nogāja greizi. Pamēģini vēlreiz pēc brīža.' : e.message, problems: e.problems }
    }
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(JSON.stringify(out))
  })
  return { server, flush }
}

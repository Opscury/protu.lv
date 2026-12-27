// node --test stiki/test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { MAX_QTY, bump, clean, eur, lines, totals } from './src/cart.mjs'
import { catalog, deals, products, series, shop } from './shop.mjs'

const cat = [{ id: 'a', price: 750 }, { id: 'b', price: 600 }, { id: 'c', price: 200, group: 'g' }, { id: 'd', price: 200, group: 'g' }]
const rules = { post: 300, freeFrom: 2000, deals: { g: { every: 3, price: 500, label: 'trīs' } } }
const real = { post: shop.post, freeFrom: shop.freeFrom, deals }

test('cena latviski: komats un nedalāma atstarpe', () => {
  assert.equal(eur(0), '0,00\u00a0€')
  assert.equal(eur(305), '3,05\u00a0€')
  assert.equal(eur(123456), '1234,56\u00a0€')
})
test('tukšs grozs: nav piegādes maksas un nav joslas', () => {
  const t = totals({}, cat, rules)
  assert.deepEqual([t.count, t.sum, t.ship, t.total, t.pct, t.free], [0, 0, 0, 0, 0, false])
})
test('zem sliekšņa pieskaita piegādi, tieši 20 € jau ir bez maksas', () => {
  const low = totals({ a: 1, b: 1 }, cat, rules)
  assert.deepEqual([low.sum, low.ship, low.total, low.left, low.free], [1350, 300, 1650, 650, false])
  const edge = totals({ x: 1 }, [{ id: 'x', price: 2000 }], rules)
  assert.deepEqual([edge.ship, edge.total, edge.left, edge.pct, edge.free], [0, 2000, 0, 100, true])
})
test('akcija: katras trīs grupas preces, dažādas vai vienādas; atlikums par pilnu cenu', () => {
  assert.equal(totals({ c: 2 }, cat, rules).sum, 400)
  assert.equal(totals({ c: 2, d: 1 }, cat, rules).sum, 500)
  assert.equal(totals({ c: 3 }, cat, rules).sum, 500)
  const seven = totals({ c: 4, d: 3, a: 1 }, cat, rules)
  assert.equal(seven.sum, 2 * 500 + 200 + 750)
  assert.deepEqual(seven.saved, [{ label: 'trīs', times: 2, cents: 200 }])
})
test('bezmaksas slieksni rēķina pēc akcijas', () => {
  const t = totals({ c: 10 }, cat, { ...rules, freeFrom: 1800 })
  assert.equal(t.full, 2000)
  assert.equal(t.sum, 1700)
  assert.equal(t.free, false)
})
test('sabojāti saglabātie dati nesalauž grozu', () => {
  for (const bad of [null, 'x', [1, 2], 5]) assert.deepEqual(clean(bad, cat), {})
  assert.deepEqual(clean({ a: 2.9, b: '3', c: 1e9, d: -1, zzz: 5, constructor: 2 }, cat), { a: 2, b: 3, c: MAX_QTY })
})
test('pielikt un noņemt: nulle izmet rindu, ir augšējā robeža, veco objektu nemaina', () => {
  const start = { a: 1 }
  assert.deepEqual(bump(start, 'a', 1, cat), { a: 2 })
  assert.deepEqual(start, { a: 1 })
  assert.deepEqual(bump(start, 'a', -1, cat), {})
  assert.deepEqual(bump({}, 'a', -1, cat), {})
  assert.deepEqual(bump({ a: MAX_QTY }, 'a', 1, cat), { a: MAX_QTY })
  assert.deepEqual(bump(start, 'nav', 1, cat), { a: 1 })
})
test('groza rindas iet kataloga secībā', () => {
  assert.deepEqual(lines({ c: 2, a: 1 }, cat).map((r) => [r.id, r.total]), [['a', 750], ['c', 400]])
})
test('veikala dati: unikāli id, veselas cenas, retās atsevišķi nepārdod, virsraksti ietilpst', () => {
  const ids = catalog.map((p) => p.id)
  assert.equal(new Set(ids).size, ids.length)
  for (const p of catalog) assert.ok(Number.isInteger(p.price) && p.price > 0 && p.title && p.detail, p.id)
  for (const s of series.items.filter((s) => s.rare)) assert.ok(!ids.includes(`s${s.no}`))
  for (const p of products) {
    assert.ok(p.title.length <= 16, `${p.title}: ${p.title.length} zīmes`)
    assert.ok(p.label.length <= 16, `${p.label}: ${p.label.length} zīmes`)
  }
  assert.ok(ids.includes(series.rareIn))
})
test('akciju grupās visām precēm viena cena, un akcija tiešām ir lētāka', () => {
  for (const [group, d] of Object.entries(deals)) {
    const set = new Set(catalog.filter((p) => p.group === group).map((p) => p.price))
    assert.equal(set.size, 1, group)
    assert.ok(d.price < d.every * [...set][0], group)
  }
})
test('īstās cenas: trīs numuri 5,00; trīs Sīkumi 8,00; visa sērija komplektā lētāk nekā pa vienai', () => {
  assert.equal(totals({ s01: 1, s04: 1, s09: 1 }, catalog, real).sum, 500)
  assert.equal(totals({ sikumi1: 1, sikumi2: 2 }, catalog, real).sum, 800)
  const all = Object.fromEntries(series.items.filter((s) => !s.rare).map((s) => [`s${s.no}`, 1]))
  assert.ok(totals(all, catalog, real).sum > totals({ varoni: 1 }, catalog, real).sum)
})

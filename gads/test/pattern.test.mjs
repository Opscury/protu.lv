// node --test gads/test/pattern.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import * as P from '../site/pattern.js'
import { make } from '../server/factory.mjs'

const place = (n, f = (i) => Math.round(-120 * Math.cos(i / 58.1))) => ({ start: '2023-01-01', lo: -12, hi: 12, borrowed: [], t: Array.from({ length: n }, (_, i) => f(i)) })

test('one row per day, also in a leap year and from 29 February', () => {
  assert.equal(P.yearRows(place(1200), '2023-01-01').length, 365)
  const r = P.yearRows(place(1200), '2024-01-01')
  assert.equal(r.length, 366); assert.equal(r[59].date, '2024-02-29'); assert.equal(r.at(-1).date, '2024-12-31')
  assert.equal(P.yearRows(place(1200), '2024-02-29').at(-1).date, '2025-02-28')
})
test('a hole is filled between its neighbours and marked, the future stays empty', () => {
  const p = place(300, () => 0); p.t[10] = null; p.t[9] = 0; p.t[11] = 40
  const r = P.yearRows(p, '2023-01-01')
  assert.equal(r[10].t, 2); assert.ok(r[10].filled); assert.ok(!r[9].filled)
  for (let i = 100; i < 120; i++) p.t[i] = null
  assert.equal(P.yearRows(p, '2023-01-01')[110].v, null)
  assert.equal(r[300].v, null); assert.equal(P.stitch(r[300], 0), -1)
})
test('warmer days never use a colder yarn', () => {
  const row = (v) => ({ v, date: '2023-07-15' })
  for (let s = -11; s <= 11; s++) for (let v = 0, last = 0; v < 3; v += .01) { const y = P.stitch(row(v), s); assert.ok(y >= last && y <= 3); last = y }
})
test('a row never needs more than two yarns, and mirrored signs stay symmetrical', () => {
  const rows = P.yearRows(place(800), '2023-01-01'), W = 253, g = P.grid(rows, W)
  rows.forEach((r, i) => {
    const line = [...g.slice(i * W, (i + 1) * W)]
    assert.ok(new Set(line).size <= 2)
    if (+r.date.slice(5, 7) !== 5) assert.deepEqual(line, [...line].reverse(), r.date) // May is the grass snake, which has a direction
  })
})
test('factory file: four parts in pure yarn colours, and no unfinished years', () => {
  const { files, order } = make({ place: place(800), start: '2023-03-05', yarns: 'ogles', size: 'L' })
  assert.deepEqual(Object.keys(files), ['front', 'back', 'sleeve_left', 'sleeve_right'])
  assert.equal(files.front.readUInt32BE(16), 253 * 13); assert.equal(files.front.readUInt32BE(20), 366 * 10)
  assert.equal(order.items[0].variant_id, 22449); assert.equal(order.items[0].options[0].value.length, 4)
  assert.throws(() => make({ place: place(200), start: '2023-01-01', yarns: 'jura', size: 'M' }), /no reading/)
})

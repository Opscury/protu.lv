import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decode, googleLinks, legs, optimise, pairIndex } from '../src/route.ts'
import { parseState, toSearch } from '../src/state.ts'
import type { Matrix } from '../src/types.ts'

const pts: Record<string, [number, number]> = {}
for (let i = 0; i < 7; i++) pts[`p${i}`] = [(i * 37) % 11, (i * 53) % 13]
const dist = (a: string, b: string) => Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1])
const total = (ids: string[], loop: boolean) =>
  (loop ? [...ids, ids[0]] : ids).slice(1).reduce((sum, id, i) => sum + dist(ids[i], id), 0)
const permute = (a: string[]): string[][] =>
  a.length < 2 ? [a] : a.flatMap((x, i) => permute([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r]))

test('optimise atrod to pašu, ko pilnā pārlase, un nepārvieto sākumu', () => {
  const ids = Object.keys(pts)
  for (const loop of [false, true]) {
    const found = optimise(ids, loop, dist)
    const least = Math.min(...permute(ids.slice(1)).map((r) => total([ids[0], ...r], loop)))
    assert.equal(found[0], ids[0])
    assert.deepEqual([...found].sort(), [...ids].sort())
    assert.ok(Math.abs(total(found, loop) - least) < 1e-9)
  }
})

test('15 pieturas aprēķina ātri', () => {
  const ids = Array.from({ length: 15 }, (_, i) => `q${i}`)
  const t = performance.now()
  const out = optimise(ids, true, (a, b) => Math.abs(Number(a.slice(1)) * 7 % 15 - Number(b.slice(1)) * 7 % 15))
  assert.equal(new Set(out).size, 15)
  assert.ok(performance.now() - t < 1500)
})

test('pāru indeksi ir blīvi un simetriski; aplis pieliek pēdējo posmu', () => {
  const seen: number[] = []
  for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) seen.push(pairIndex(5, i, j))
  assert.deepEqual(seen, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
  assert.equal(pairIndex(5, 3, 1), pairIndex(5, 1, 3))
  const row = { m: [10, 20, 30], s: [1, 2, 3] }
  const m: Matrix = { ids: ['a', 'b', 'c'], car: row, bike: row, foot: row }
  assert.deepEqual(legs(m, 'car', ['c', 'a', 'b'], true).map((l) => l.m), [20, 10, 30])
})

test('Google Maps saites pārklājas pieturā, kur viena beidzas', () => {
  const p = Array.from({ length: 16 }, (_, i) => ({ lat: 56 + i / 100, lon: 26 }))
  const links = googleLinks(p, 'bike').map((l) => new URL(l).searchParams)
  assert.equal(links.length, 2)
  assert.equal(links[0].get('destination'), links[1].get('origin'))
  assert.equal(links[0].get('waypoints')!.split('|').length, 9)
  assert.equal(links[1].get('destination'), '56.15,26')
  assert.equal(links[0].get('travelmode'), 'bicycling')
})

test('polyline', () => {
  assert.deepEqual(decode('_p~iF~ps|U_ulLnnqC_mqNvxq`@'), [[-120.2, 38.5], [-120.95, 40.7], [-126.453, 43.252]])
})

test('adrese ↔ stāvoklis; nezināmas vērtības atmet', () => {
  const s = parseState('?novads=livani,x&marsruts=a,zz,b,a&veids=velo&aplis=1&lang=en', (id) => id.length === 1)
  assert.deepEqual(s, { lang: 'en', novadi: ['livani'], cats: [], stops: ['a', 'b'], mode: 'bike', loop: true })
  assert.deepEqual(parseState(toSearch(s), () => true), s)
})

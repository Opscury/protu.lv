import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { decode } from '../src/dati.ts'
import { buildIndex, fold, match, pattern, shortestPath, stem, tokens } from '../src/vardi.ts'

const bin = readFileSync(new URL('../public/dati/majas.bin', import.meta.url))
const sky = decode(JSON.parse(readFileSync(new URL('../public/dati/vardi.json', import.meta.url), 'utf8')), bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength) as ArrayBuffer)
const ix = buildIndex(sky.names)
const best = (w: string) => sky.names.list[match(ix, w)[0].name]

test('data: every house has a name and a parish', () => {
  assert.equal(sky.names.first[sky.names.list.length], sky.n)
  assert.ok(sky.place.every((p) => p < sky.places.length))
  assert.ok(sky.names.list.every((n) => n.length > 1 && !/\d/.test(n)))
})
test('stems join the endings of one word', () => {
  assert.equal(stem(fold('sniegi')), stem(fold('sniegā')))
  assert.equal(stem(fold('Laimes')), stem(fold('laimi')))
})
test('words find their houses', () => {
  assert.equal(best('Vilki'), 'Vilki')
  assert.equal(best('vilki'), 'Vilki')
  assert.equal(best('sniegs'), 'Sniegi')
  assert.match(best('laimi'), /^Laim(a|e|as|es)$/)
  assert.match(best('mīlu'), /^Mī[lļ]/)
  assert.match(best('kaķis'), /^Kaķ/)
  assert.equal(best('cerīb'), 'Cerības')
  assert.equal(best('ozoliņu'), 'Ozoliņi')
  for (const w of 'mīlestība xqzw Ziemassvētkus nāve programmētājs'.split(' ')) assert.ok(match(ix, w).length > 0, w)
})
test('patterns', () => {
  assert.equal(pattern(ix, 'Vilki'), null)
  const e = pattern(ix, '-ēni')!
  assert.ok(e.length > 100 && e.every((i) => sky.names.list[i].endsWith('ēni')))
  assert.ok(pattern(ix, 'Vec-')!.length > 1000)
})
test('path is the shortest one, checked by brute force', () => {
  const names = { list: ['A', 'B', 'C'], first: new Uint32Array([0, 3, 6, 9]) }
  const x = new Float32Array([0, 50, 90, 10, 55, 99, 0, 60, 30])
  const y = new Float32Array([0, 40, 5, 80, 42, 60, 9, 50, 70])
  const p = shortestPath([0, 1, 2], names, x, y, 0)
  const d = (a: number, b: number) => Math.hypot(x[a] - x[b], y[a] - y[b])
  let m = Infinity
  for (let a = 0; a < 3; a++) for (let b = 3; b < 6; b++) for (let c = 6; c < 9; c++) m = Math.min(m, d(a, b) + d(b, c))
  assert.equal(d(p[0], p[1]) + d(p[1], p[2]), m)
})
test('the same word twice gives two houses', () => {
  const v = match(ix, 'Vilki')[0].name
  const [a, b] = shortestPath([v, v], sky.names, sky.x, sky.y, 6)
  assert.notEqual(a, b)
})
test('a name of two words stays together', () => {
  assert.deepEqual(tokens('pūt vējiņi, dzen laiviņu', ix.known).map((t) => t.text), ['pūt vējiņi', 'dzen', 'laiviņu'])
})
test('small words', () => {
  assert.deepEqual(tokens('Saule un Pērkons, ej!').map((t) => t.small), [false, true, false, false])
})

import test from 'node:test';
import assert from 'node:assert/strict';
import { CAST, customerFor, lineFor } from '../shared/cast.js';
import { growHair, freshCut, applySnip, preview, cleanSnip, lengthLeft, packCut, unpackCut, rng, MAX_BLADE } from '../shared/hair.js';

test('every customer has hair that can be cut, and it grows the same twice', () => {
  for (const [id, c] of Object.entries(CAST)) {
    const a = growHair(id, c), b = growHair(id, c);
    assert.deepEqual(a.px, b.px, id);
    assert.ok(a.px.every(Number.isFinite) && a.py.every(Number.isFinite), id);
    assert.ok(c.name.lv && c.wish.lv && c.name.en && c.wish.en);
    assert.ok(lineFor(id, 3, 0.9).lv && lineFor(id, 3, 0.2).en);
  }
});
test('a snip shortens only what it crosses, and the same line again does nothing', () => {
  const H = growHair('dace', CAST.dace), cut = freshCut(H);
  const s = cleanSnip({ x1: 200, y1: 700, x2: 420, y2: 700 });
  const { hits, removed } = applySnip(H, cut, s);
  assert.ok(hits.length > 20 && removed > 0);
  assert.equal(cut.filter((v) => v < 1).length, hits.length);
  assert.ok(preview(H, cut, s).length <= hits.length * 0.02);
});
test('however many barbers come, there is hair left to cut', () => {
  for (const id of Object.keys(CAST)) {
    const H = growHair(id, CAST[id]), cut = freshCut(H), r = rng('crowd');
    for (let k = 0; k < 3000; k++) {
      const a = r() * 6.28, x = 150 + r() * 700, y = 60 + r() * 900;
      applySnip(H, cut, cleanSnip({ x1: x, y1: y, x2: x + Math.cos(a) * 210, y2: y + Math.sin(a) * 210 }));
    }
    assert.ok(lengthLeft(H, cut) > 0.15, `${id} ${lengthLeft(H, cut)}`);
    assert.ok(cut.every((v) => v > 0 && v <= 1));
  }
});
test('lines from outside are cleaned', () => {
  assert.equal(cleanSnip(null), null);
  assert.equal(cleanSnip({ x1: 1, y1: 1, x2: 2, y2: 2 }), null);
  assert.equal(cleanSnip({ x1: '1', y1: 1, x2: 200, y2: 2 }), null);
  assert.equal(cleanSnip({ x1: 0, y1: 0, x2: Infinity, y2: 2 }), null);
  const s = cleanSnip({ x1: 0, y1: 0, x2: 2000, y2: 0 });
  assert.equal(s.x2, MAX_BLADE);
});
test('state survives packing', () => {
  const c = Float32Array.from([1, 0.5, 0.03]);
  unpackCut(packCut(c)).forEach((v, i) => assert.ok(Math.abs(v - c[i]) < 0.003));
});
test('the diary', () => {
  assert.equal(customerFor('2026-12-22'), 'gunars');
  assert.equal(customerFor('2026-12-24'), 'santa');
  assert.equal(customerFor('2027-12-24'), 'santa');
  assert.ok(CAST[customerFor('2031-05-05')]);
});

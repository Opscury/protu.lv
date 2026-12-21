import assert from 'node:assert/strict'
import test from 'node:test'
import { AU_KM, HILLFORT, JANI, LIGHT_MS, MILL, PLANETS, distanceKm, modelMetres, nextPass, planet, whereIs } from '../src/sky.ts'

test('Jāņos Zeme ir Vilces pilskalnā', () => {
  assert.ok(distanceKm(whereIs(planet('zeme').body, JANI), HILLFORT) < 0.005)
})
test('gaisma no Saules līdz Zemei iet 499 sekundes', () => {
  assert.ok(Math.abs((AU_KM * 1000) / LIGHT_MS - 499.005) < 0.01)
})
test('planētas kartē iet pretēji pulksteņrādītājam', () => {
  for (const p of PLANETS) {
    const a = whereIs(p.body, new Date('2027-01-01')).bearing
    const b = whereIs(p.body, new Date('2027-01-11')).bearing
    assert.ok(((a - b + 540) % 360) - 180 > 0, p.id)
  }
})
test('Saule ietilpst starp dzirnavu sienām (16 m)', () => {
  const sun = modelMetres(1392700)
  assert.ok(sun > 9 && sun < 16)
})
test('Zemes tuvākais gājiens gar pilskalnu ir Jāņos', () => {
  const pass = nextPass(planet('zeme'), HILLFORT, new Date('2027-01-01'))
  assert.equal(pass.date.toISOString().slice(0, 10), '2027-06-24')
  assert.ok(pass.km < 0.01)
})
test('planētu garumi pret zināmām opozīcijām: Marss 2027-02-19, Jupiters 2027-02-10', () => {
  // Opozīcijā Zeme un planēta ir vienā virzienā no Saules.
  for (const [id, day] of [['marss', '2027-02-19'], ['jupiters', '2027-02-10']] as const) {
    const a = whereIs(planet('zeme').body, new Date(day + 'T12:00Z')).bearing
    const b = whereIs(planet(id).body, new Date(day + 'T12:00Z')).bearing
    assert.ok(Math.abs(a - b) < 1.5, `${id} ${a} ${b}`)
  }
  assert.ok(distanceKm(MILL, HILLFORT) > 1.1)
})

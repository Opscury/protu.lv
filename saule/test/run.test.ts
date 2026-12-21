import assert from 'node:assert/strict'
import test from 'node:test'
import { Odometer } from '../src/run.ts'
import { MILL, travel } from '../src/sky.ts'

const noise = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * 2 })()
const run = (ms: number, seconds: number, jitter: number, accuracy = 8) => {
  const o = new Odometer()
  for (let t = 0; t <= seconds; t++) {
    const p = travel(travel(MILL, 40, (ms * t) / 1000), noise() * 180, Math.abs(noise() * jitter) / 1000)
    o.add({ ...p, accuracy, time: t * 1000 })
  }
  return o.metres
}
test('1200 m skrējiens ar GPS troksni nomēra 4 % robežās', () => {
  const m = run(2.6, 1200 / 2.6, 3)
  assert.ok(Math.abs(m - 1200) < 48, String(m))
})
test('stāvot uz vietas metri nekrājas', () => assert.ok(run(0, 600, 3) < 25))
test('neprecīzus punktus neskaita', () => assert.equal(run(3, 300, 3, 80), 0))
test('lēciens par kilometru netiek ieskaitīts', () => {
  const o = new Odometer()
  o.add({ ...MILL, accuracy: 5, time: 0 })
  o.add({ ...travel(MILL, 0, 1), accuracy: 5, time: 2000 })
  assert.equal(o.metres, 0)
})
test('lēna pastaiga un ātrs skrējiens arī sanāk', () => {
  for (const [ms, m] of [[1.3, 800], [4.5, 3000]]) {
    const got = run(ms, m / ms, 3)
    assert.ok(Math.abs(got - m) < m * 0.05, `${ms} m/s: ${got} no ${m}`)
  }
})

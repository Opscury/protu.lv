import assert from 'node:assert/strict'
import { test } from 'node:test'
import { hours } from '../src/i18n.ts'

test('darba laiks cilvēkam lasāmā pierakstā', () => {
  assert.deepEqual(hours('Mo-Su 09:00-22:00', 'lv'), ['Katru dienu 9.00–22.00'])
  assert.deepEqual(hours('Tu-Sa 11:00-22:00, Su 12:00-20:00', 'en'), ['Tue–Sat 11:00–22:00', 'Sun 12:00–20:00'])
  assert.deepEqual(hours('Mo, We-Th 11:00-19:00; Tu, Su 10:00-19:00; Fr 11:00-21:00, Sa 10:00-21:00', 'lv'), [
    'P, T–C 11.00–19.00', 'O, Sv 10.00–19.00', 'Pk 11.00–21.00', 'S 10.00–21.00',
  ])
})

// node --test viesunams/test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { addDays, demoBookings, freeWeekends, latestDeparture, monthDays, nightRate, quote, rangeIsFree, takenNights, todayIn, weekday } from './src/booking.mjs'

const room = { id: 'a', price: { base: 50, weekend: 60, season: 70 } }
const season = { from: '06-01', to: '08-31' }

test('nedēļas diena un pāreja uz vasaras laiku', () => {
  assert.equal(weekday('2026-12-21'), 0)
  assert.equal(addDays('2027-03-27', 2), '2027-03-29')
})
test('izbraukšanas diena ir brīva nākamajam viesim', () => {
  const taken = takenNights([{ from: '2027-01-08', to: '2027-01-10' }])
  assert.ok(taken.has('2027-01-09'))
  assert.ok(!taken.has('2027-01-10'))
  assert.ok(rangeIsFree(taken, '2027-01-10', '2027-01-12'))
  assert.ok(rangeIsFree(taken, '2027-01-06', '2027-01-08'))
  assert.ok(!rangeIsFree(taken, '2027-01-07', '2027-01-09'))
  assert.equal(latestDeparture(taken, '2027-01-05', 30), '2027-01-08')
})
test('cenas: darbdiena, nedēļas nogale, sezona', () => {
  assert.equal(nightRate(room, '2027-01-07', season), 50)
  assert.equal(nightRate(room, '2027-01-08', season), 60)
  assert.equal(nightRate(room, '2027-01-10', season), 50)
  assert.equal(nightRate(room, '2027-07-09', season), 70)
  const winter = { from: '12-20', to: '01-06' }
  assert.equal(nightRate(room, '2027-01-02', winter), 70)
})
test('kopsumma ar brokastīm', () => {
  const q = quote({ room, from: '2027-01-07', to: '2027-01-10', guests: 2, season,
    extras: [{ id: 'b', price: 9, per: 'guest-night' }, { id: 'p', price: 45, per: 'stay' }] })
  assert.equal(q.nights, 3)
  assert.equal(q.total, 50 + 120 + 54 + 45)
})
test('brīvās nedēļas nogales izlaiž aizņemtās', () => {
  const takenByRoom = { a: takenNights([{ from: '2027-01-09', to: '2027-01-10' }]) }
  const [w] = freeWeekends({ rooms: [room], takenByRoom, today: '2027-01-04', season, count: 1 })
  assert.equal(w.from, '2027-01-15')
  assert.equal(w.total, 120)
})
test('parauga dati nepārklājas un ir stabili', () => {
  const a = demoBookings([room], '2026-12-21').a
  const b = demoBookings([room], '2026-12-23').a
  assert.deepEqual(a, b)
  for (let i = 1; i < a.length; i++) assert.ok(a[i].from >= a[i - 1].to)
})
test('mēneša režģis un šodiena Rīgā', () => {
  assert.equal(monthDays(2027, 2).days.length, 28)
  assert.equal(monthDays(2027, 1).blanks, 4)
  assert.equal(todayIn('Europe/Riga', new Date('2026-12-21T22:30:00Z')), '2026-12-22')
})

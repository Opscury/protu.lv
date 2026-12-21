// Datumu, cenu un brīvo nakšu loģika. Bez DOM, tāpēc to pašu lieto lapa, būvēšana un testi.
// Datums visur ir teksts GGGG-MM-DD. Rezervācija {from, to}: to ir izbraukšanas diena, tā nakts vairs nav aizņemta.

const DAY = 86400000
const toMs = (iso) => Date.parse(`${iso}T00:00:00Z`)
export const addDays = (iso, n) => new Date(toMs(iso) + n * DAY).toISOString().slice(0, 10)
export const nightsBetween = (from, to) => Math.round((toMs(to) - toMs(from)) / DAY)
/** 0 = pirmdiena … 6 = svētdiena. */
export const weekday = (iso) => (new Date(toMs(iso)).getUTCDay() + 6) % 7

/** Šodiena viesu nama laika joslā, nevis viesa. */
export function todayIn(timeZone, now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now)
}

/** Nakts → kas to aizņēmis (avots vai true). */
export function takenNights(bookings) {
  const nights = new Map()
  for (const b of bookings) {
    for (let d = b.from; d < b.to; d = addDays(d, 1)) nights.set(d, b.source ?? true)
  }
  return nights
}

export function rangeIsFree(taken, from, to) {
  for (let d = from; d < to; d = addDays(d, 1)) if (taken.has(d)) return false
  return true
}

/** Pēdējā iespējamā izbraukšanas diena, ja iebrauc šajā datumā. */
export function latestDeparture(taken, from, maxNights) {
  let d = from
  for (let n = 0; n < maxNights && !taken.has(d); n++) d = addDays(d, 1)
  return d
}

const inSeason = (iso, { from, to }) => {
  const md = iso.slice(5)
  return from <= to ? md >= from && md <= to : md >= from || md <= to
}

/** Vienas nakts cena: vasarā sezonas cena, piektdienas un sestdienas naktī nedēļas nogales cena. */
export function nightRate(room, iso, season) {
  if (season && inSeason(iso, season)) return room.price.season
  return weekday(iso) === 4 || weekday(iso) === 5 ? room.price.weekend : room.price.base
}

/** Kopsumma ar rindām, ko rādīt viesim un saimniekam. */
export function quote({ room, from, to, guests, extras = [], season }) {
  const nights = nightsBetween(from, to)
  const byRate = new Map()
  for (let d = from; d < to; d = addDays(d, 1)) {
    const rate = nightRate(room, d, season)
    byRate.set(rate, (byRate.get(rate) ?? 0) + 1)
  }
  const lines = [...byRate].map(([rate, count]) => ({ kind: 'nights', count, rate, sum: rate * count }))
  for (const extra of extras) {
    const count = (extra.per === 'guest-night' ? guests * nights : 1)
    lines.push({ kind: 'extra', id: extra.id, count, rate: extra.price, sum: extra.price * count })
  }
  return { nights, lines, total: lines.reduce((sum, l) => sum + l.sum, 0) }
}

/** Nākamās nedēļas nogales (piektdiena–svētdiena), kurās ir vismaz viena brīva istaba; lētākā pirmā. */
export function freeWeekends({ rooms, takenByRoom, today, season, count, weeks = 26 }) {
  const found = []
  let friday = addDays(today, (4 - weekday(today) + 7) % 7)
  for (let i = 0; i < weeks && found.length < count; i++, friday = addDays(friday, 7)) {
    const to = addDays(friday, 2)
    const free = rooms
      .filter((r) => rangeIsFree(takenByRoom[r.id], friday, to))
      .map((r) => ({ room: r, total: quote({ room: r, from: friday, to, guests: 1, season }).total }))
      .sort((a, b) => a.total - b.total)
    if (free.length) found.push({ from: friday, to, room: free[0].room, total: free[0].total, freeRooms: free.length })
  }
  return found
}

/** Mēneša režģis: tukšumi līdz pirmdienai, tad dienas. */
export function monthDays(year, month) {
  const first = `${year}-${String(month).padStart(2, '0')}-01`
  const length = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return { blanks: weekday(first), days: Array.from({ length }, (_, i) => addDays(first, i)) }
}

/** Parauga aizņemtība: izdomāta, bet stabila (tā pati nedēļa vienmēr izskatās vienādi) un nekad nav pagātnē iestrēgusi. */
export function demoBookings(rooms, today, weeks = 60) {
  const patterns = [[4, 6], [3, 6], [0, 3], [4, 7], [1, 4], [5, 6]]
  const sources = ['booking', 'airbnb', 'tiesi', 'booking', 'booking']
  const start = addDays(today, -weekday(today) - 7)
  return Object.fromEntries(
    rooms.map((room, r) => {
      const list = []
      for (let w = 0; w < weeks; w++) {
        const monday = addDays(start, w * 7)
        let h = Math.floor(toMs(monday) / DAY / 7) * 2654435761 + (r + 1) * 40503
        h = Math.imul((h ^ (h >>> 15)) >>> 0, 2246822519) >>> 0
        h = (h ^ (h >>> 13)) >>> 0
        const month = Number(monday.slice(5, 7))
        const busy = month >= 5 && month <= 8 ? 80 : 64
        if (h % 100 >= busy) continue
        const [a, b] = patterns[(h >>> 8) % patterns.length]
        list.push({ from: addDays(monday, a), to: addDays(monday, b), source: sources[(h >>> 16) % sources.length] })
      }
      return [room.id, list]
    }),
  )
}

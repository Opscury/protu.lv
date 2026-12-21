import { addDays, demoBookings, freeWeekends, latestDeparture, monthDays, nightsBetween, quote, rangeIsFree, takenNights, todayIn } from './booking.mjs'

const cfg = JSON.parse(document.getElementById('dati').textContent)
const { t, rooms, season } = cfg
const lv = cfg.lang === 'lv'
const $ = (s) => document.querySelector(s)
const form = $('[data-form]')
const today = todayIn(cfg.timeZone)

const eur = (n) => (lv ? `${n} €` : `€${n}`)
const el = (tag, props = {}, ...kids) => {
  const node = Object.assign(document.createElement(tag), props)
  node.append(...kids)
  return node
}

// Ne visās ierīcēs ir latviešu Intl dati, tāpēc latviskie nosaukumi ir šeit.
const MONTHS = lv
  ? ['janvāris', 'februāris', 'marts', 'aprīlis', 'maijs', 'jūnijs', 'jūlijs', 'augusts', 'septembris', 'oktobris', 'novembris', 'decembris']
  : ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const DAYS = lv ? ['P', 'O', 'T', 'C', 'P', 'S', 'Sv'] : ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
const dayOf = (iso) => Number(iso.slice(8))
const monthOf = (iso) => MONTHS[Number(iso.slice(5, 7)) - 1]
const longDate = (iso) => (lv ? `${dayOf(iso)}. ${monthOf(iso)}` : `${dayOf(iso)} ${monthOf(iso)}`)
const range = (a, b) =>
  a.slice(0, 7) === b.slice(0, 7)
    ? lv ? `${dayOf(a)}.–${dayOf(b)}. ${monthOf(b)}` : `${dayOf(a)}–${dayOf(b)} ${monthOf(b)}`
    : `${longDate(a)} – ${longDate(b)}`
/** 1 nakts, 2 naktis, 21 nakts, 11 naktis. */
const count = (n, one, many) => `${n} ${(lv ? n % 10 === 1 && n % 100 !== 11 : n === 1) ? one : many}`
const nightsWord = (n) => (lv ? count(n, 'nakts', 'naktis') : count(n, 'night', 'nights'))

const state = { room: rooms[0], from: null, to: null, month: today.slice(0, 7), taken: null, focus: null, sending: false }

async function loadBookings() {
  if (cfg.demo) return demoBookings(rooms, today)
  const res = await fetch(cfg.availabilityUrl, { cache: 'no-cache' })
  if (!res.ok) throw new Error(String(res.status))
  return (await res.json()).rooms
}

const shiftMonth = (ym, n) => {
  const [y, m] = ym.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7)
}
const lastMonth = shiftMonth(today.slice(0, 7), 12)

/* Kalendārs */

const taken = () => state.taken[state.room.id]
/** Vai uz šo dienu var klikšķināt: kā ierašanos vai, ja tā jau izvēlēta, kā izbraukšanu. */
const canLeave = (d) => state.from && !state.to && d > state.from && d <= latestDeparture(taken(), state.from, cfg.maxNights)
const canArrive = (d) => d >= today && !taken().has(d)

function drawMonth(ym) {
  const [y, m] = ym.split('-').map(Number)
  const { blanks, days } = monthDays(y, m)
  const grid = el('div', { className: 'days' })
  grid.append(...DAYS.map((d) => el('span', { className: 'wd', textContent: d, ariaHidden: 'true' })))
  days.forEach((d, i) => {
    const am = taken().get(addDays(d, -1))
    const pm = taken().get(d)
    const past = d < today
    const b = el('button', { type: 'button', textContent: dayOf(d) })
    b.dataset.day = d
    if (!i) b.style.gridColumnStart = blanks + 1
    const cls = ['day']
    if (past) cls.push('past')
    else {
      if (am) cls.push('am', `am-${am}`)
      if (pm) cls.push('pm', `pm-${pm}`)
      if (am && pm) cls.push('full')
    }
    if (state.from === d) cls.push('sel', 'start')
    if (state.to === d) cls.push('sel', 'end')
    if (state.to && d > state.from && d < state.to) cls.push('in')
    b.className = cls.join(' ')
    const ok = canArrive(d) || canLeave(d)
    b.disabled = !ok
    b.tabIndex = -1
    b.setAttribute('aria-label', `${longDate(d)}, ${ok ? t.legendFree : t.legendTaken}`)
    if (state.from === d || state.to === d) b.setAttribute('aria-pressed', 'true')
    grid.append(b)
  })
  const title = `${MONTHS[m - 1]} ${y}`
  const box = el('div', { className: 'month' }, el('h3', { textContent: lv ? `${y}. gada ${MONTHS[m - 1]}` : title }), grid)
  box.setAttribute('role', 'group')
  box.setAttribute('aria-label', title)
  return box
}

function drawCalendar(keepFocus) {
  const box = $('[data-months]')
  box.replaceChildren(drawMonth(state.month), drawMonth(shiftMonth(state.month, 1)))
  $('[data-prev]').disabled = state.month <= today.slice(0, 7)
  $('[data-next]').disabled = state.month >= lastMonth
  const enabled = [...box.querySelectorAll('.day:not(:disabled)')]
  const target = enabled.find((b) => b.dataset.day === state.focus) ?? enabled[0]
  if (target) {
    target.tabIndex = 0
    if (keepFocus) target.focus({ preventScroll: true })
  }
  $('[data-hint]').textContent = state.to
    ? `${range(state.from, state.to)} · ${nightsWord(nightsBetween(state.from, state.to))}`
    : state.from ? `${longDate(state.from)}. ${t.pickDeparture}` : t.pickArrival
}

function pickDay(d) {
  if (canLeave(d)) state.to = d
  else {
    state.from = d
    state.to = null
  }
  state.focus = d
  drawCalendar(true)
  drawSummary()
}

/** Izbraukšanu var redzēt pirms klikšķa: iekrāso naktis līdz dienai zem peles. */
function preview(d) {
  const on = d && canLeave(d)
  document.querySelectorAll('.day').forEach((b) => b.classList.toggle('maybe', Boolean(on && b.dataset.day > state.from && b.dataset.day <= d)))
}

/* Kopsavilkums */

const picked = () => cfg.extras.filter((e) => form.querySelector(`[name=extra][value=${e.id}]`).checked)
const currentQuote = () => quote({ room: state.room, from: state.from, to: state.to, guests: Number(form.elements.guests.value), extras: picked(), season })
const lineText = (line) =>
  line.kind === 'nights' ? `${nightsWord(line.count)} × ${eur(line.rate)}`
    : `${cfg.extras.find((e) => e.id === line.id).name}${line.count > 1 ? ` ${line.count} × ${eur(line.rate)}` : ''}`

function drawSummary() {
  const box = $('[data-summary]')
  if (!state.to) {
    box.replaceChildren(el('p', { textContent: state.from ? t.pickDeparture : t.needDates }))
    return
  }
  $('[data-error]').textContent = ''
  const q = currentQuote()
  box.replaceChildren(
    el('p', { className: 'sum-room', textContent: state.room.name }),
    el('p', { className: 'sum-dates', textContent: `${range(state.from, state.to)}, ${nightsWord(q.nights)}` }),
    el('ul', {}, ...q.lines.map((l) => el('li', {}, el('span', { textContent: lineText(l) }), el('span', { textContent: eur(l.sum) })))),
    el('p', { className: 'sum-total' }, el('span', { textContent: t.total }), el('span', { textContent: eur(q.total) })),
  )
}

function setRoom(room, keepDates) {
  state.room = room
  form.querySelector(`[name=room][value=${room.id}]`).checked = true
  const guests = form.elements.guests
  const before = Number(guests.value) || 2
  guests.replaceChildren(...Array.from({ length: room.guests }, (_, i) => el('option', { value: i + 1, textContent: i + 1 })))
  guests.value = Math.min(before, room.guests)
  // Datumi paliek, ja tie brīvi arī jaunajā istabā.
  if (!keepDates && state.from && !rangeIsFree(taken(), state.from, state.to ?? addDays(state.from, 1))) state.from = state.to = null
  drawCalendar()
  drawSummary()
}

const goToDates = () => $('#datumi').scrollIntoView()

function drawWeekends() {
  const list = freeWeekends({ rooms, takenByRoom: state.taken, today, season, count: 3 })
  $('[data-weekends]').replaceChildren(
    ...list.map((w) => {
      const b = el('button', { type: 'button' }, el('b', { textContent: range(w.from, w.to) }), el('span', { textContent: `${t.weekendFrom} ${eur(w.total)}` }))
      b.addEventListener('click', () => {
        Object.assign(state, { from: w.from, to: w.to, month: w.from.slice(0, 7), focus: w.from })
        setRoom(w.room, true)
        goToDates()
      })
      return b
    }),
  )
}

/* Pieprasījums */

function mailText(v, q) {
  const l = lv
    ? { subject: 'Rezervācijas pieprasījums', who: 'Viesis', guests: 'Viesu skaits', note: 'Ziņa', reply: 'Atbildiet uz šo e-pastu, un viesis saņems jūsu apstiprinājumu.' }
    : { subject: 'Booking request', who: 'Guest', guests: 'Guests', note: 'Message', reply: 'Reply to this email and the guest gets your confirmation.' }
  return {
    subject: `${l.subject}: ${state.room.name}, ${range(state.from, state.to)}`,
    body: [
      `${l.who}: ${v.name}, ${[v.email, v.phone].filter(Boolean).join(', ')}`,
      `${l.guests}: ${v.guests}`,
      '',
      ...q.lines.map((x) => `${lineText(x)} = ${eur(x.sum)}`),
      `${t.total}: ${eur(q.total)}`,
      ...(v.message ? ['', `${l.note}: ${v.message}`] : []),
      '',
      l.reply,
    ].join('\n'),
  }
}

function showSent(v, mail) {
  const box = $('[data-sent]')
  if (cfg.demo) {
    const again = el('button', { type: 'button', className: 'send', textContent: t.demoAgain })
    again.addEventListener('click', () => {
      box.hidden = true
      form.hidden = false
      goToDates()
    })
    box.replaceChildren(
      el('h3', { textContent: t.demoSentTitle }),
      el('div', { className: 'mail' }, el('p', { className: 'mail-subject', textContent: mail.subject }), el('pre', { textContent: mail.body })),
      el('p', { textContent: t.demoSentText }),
      again,
    )
  } else box.replaceChildren(el('h3', { textContent: t.sentTitle }), el('p', { textContent: `${t.sentText} ${v.email}.` }))
  form.hidden = true
  box.hidden = false
  box.focus({ preventScroll: true })
  goToDates()
}

form.addEventListener('submit', async (e) => {
  e.preventDefault()
  if (state.sending) return
  const v = Object.fromEntries(['name', 'email', 'phone', 'message', 'guests'].map((k) => [k, form.elements[k].value.trim()]))
  const problem = !state.to ? [t.needDates] : !v.name ? [t.needName, 'name'] : !form.elements.email.validity.valid ? [t.needEmail, 'email'] : null
  form.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'))
  $('[data-error]').textContent = problem?.[0] ?? ''
  if (problem) {
    const field = problem[1] && form.elements[problem[1]]
    if (field) {
      field.setAttribute('aria-invalid', 'true')
      field.focus()
    } else if (!state.to) $('[data-hint]').scrollIntoView({ block: 'center' })
    return
  }
  const q = currentQuote()
  const mail = mailText(v, q)
  if (cfg.demo) return showSent(v, mail)
  const button = form.querySelector('.send')
  state.sending = true
  button.textContent = t.sending
  try {
    const res = await fetch(cfg.formEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...v, ...mail, room: state.room.id, from: state.from, to: state.to, total: q.total }),
    })
    if (!res.ok) throw new Error(String(res.status))
    showSent(v, mail)
  } catch {
    $('[data-error]').textContent = `${t.failed} ${cfg.email}`
  } finally {
    state.sending = false
    button.textContent = t.send
  }
})

/* Notikumi */

const months = $('[data-months]')
months.addEventListener('click', (e) => {
  const b = e.target.closest('.day')
  if (b && !b.disabled) pickDay(b.dataset.day)
})
months.addEventListener('pointerover', (e) => preview(e.target.closest?.('.day')?.dataset.day))
months.addEventListener('pointerleave', () => preview(null))
months.addEventListener('focusin', (e) => preview(e.target.dataset.day))
months.addEventListener('keydown', (e) => {
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]
  const from = e.target.dataset?.day
  if (!step || !from) return
  e.preventDefault()
  // Nākamā brīvā diena tajā virzienā, arī pāri mēnesim.
  for (let d = addDays(from, step), i = 0; i < 60; d = addDays(d, step), i++) {
    if (d < today || d.slice(0, 7) > shiftMonth(lastMonth, 1)) return
    if (!canArrive(d) && !canLeave(d)) continue
    state.focus = d
    const m = d.slice(0, 7)
    if (m < state.month) state.month = m
    else if (m > shiftMonth(state.month, twoMonths.matches ? 1 : 0)) state.month = twoMonths.matches ? shiftMonth(m, -1) : m
    return drawCalendar(true)
  }
})
const twoMonths = matchMedia('(min-width: 640px)')
$('[data-prev]').addEventListener('click', () => { state.month = shiftMonth(state.month, -1); drawCalendar() })
$('[data-next]').addEventListener('click', () => { state.month = shiftMonth(state.month, 1); drawCalendar() })
form.addEventListener('change', (e) => {
  if (e.target.name === 'room') setRoom(rooms.find((r) => r.id === e.target.value))
  else if (e.target.name === 'guests' || e.target.name === 'extra') drawSummary()
})
document.querySelectorAll('[data-pick-room]').forEach((a) => a.addEventListener('click', () => setRoom(rooms.find((r) => r.id === a.dataset.pickRoom))))
$('[data-owner]')?.addEventListener('change', (e) => {
  months.classList.toggle('show-src', e.target.checked)
  $('[data-owner-legend]').hidden = !e.target.checked
})

try {
  const bookings = await loadBookings()
  state.taken = Object.fromEntries(rooms.map((r) => [r.id, takenNights(bookings[r.id] ?? [])]))
  setRoom(state.room)
  drawWeekends()
} catch {
  // Bez kalendāra lapa nedrīkst rādīt, ka viss ir brīvs.
  form.replaceChildren(el('p', {}, `${t.noDates} `, el('a', { href: `mailto:${cfg.email}`, textContent: cfg.email })))
  $('#nogales').hidden = true
}

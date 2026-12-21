import { YARN, SETS, REPEAT, tile, yearRows, yearEnd, stitch, addDays, daysBetween, toDate, iso } from './pattern.js'

const T = JSON.parse(document.getElementById('t').textContent), $ = (id) => document.getElementById(id)
const EN = document.documentElement.lang === 'en'
const W = REPEAT * 11, CW = 4, CH = 3                 // stitches across the body, pixels per stitch
const VW = 1640, VH = 1250, CX = VW / 2, TOP = 70     // drawing space of the sweater
const rgb = (h) => h.match(/\w\w/g).map((x) => parseInt(x, 16))
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const track = (n, d) => { try { window.umami?.track(n, d) } catch { /* statistics must never break the page */ } }
const S = { place: null, id: 'riga', start: '', set: 'jura', rows: [], row: 0, full: null, run: 0 }
let places = [], anim = 0
const files = new Map()

const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
const yarns = () => SETS[S.set].map((n) => YARN[n])
const deg = (t) => `${new Intl.NumberFormat(T.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(t).replace('-', '−')}°`
const day = (d) => new Intl.DateTimeFormat(T.locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(toDate(d))
const nameOf = (id) => { const p = places.find((x) => x.id === id); return p ? p[EN ? 'en' : 'lv'] : id }

// ---- knitting -------------------------------------------------------------
// Light on one stitch: two legs of a V.
const V = [[1.07, .9, .9, 1.07], [1.01, 1.06, 1.06, 1.01], [.84, 1.02, 1.02, .84]]
function knit(rows, colors) {
  const n = rows.length, c = canvas(W * CW, n * CH), x = c.getContext('2d'), im = x.createImageData(c.width, c.height), d = im.data
  const half = (W - 1) >> 1
  const shade = colors.map((h) => V.map((r) => r.map((k) => rgb(h).map((v) => Math.max(0, Math.min(255, v * k + (k - 1) * 46))))))
  for (let r = 0; r < n; r++) {
    if (rows[r].v == null) continue
    for (let s = 0; s < W; s++) {
      const q = shade[stitch(rows[r], s - half)]
      for (let y = 0; y < CH; y++) for (let i = 0; i < CW; i++) {
        const o = (((n - 1 - r) * CH + y) * c.width + s * CW + i) * 4, p = q[y][i]
        d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = 255
      }
    }
  }
  x.putImageData(im, 0, 0)
  return c
}

const reach = (rows) => { let i = rows.length; while (i && rows[i - 1].v == null) i--; return i } // rows up to the needle, holes included
const mirror = (x, s) => CX + s * x
function bodyPath(H) {
  const p = new Path2D(), b = TOP + H
  p.moveTo(CX - 168, TOP); p.quadraticCurveTo(CX, TOP + 215, CX + 168, TOP)
  for (const s of [1, -1]) {
    const pts = [[455, TOP + 92], [432, TOP + 250, 446, TOP + 440], [452, b]]
    if (s === 1) { p.lineTo(mirror(pts[0][0], 1), pts[0][1]); p.quadraticCurveTo(mirror(425, 1), pts[1][1], mirror(446, 1), pts[1][3]); p.lineTo(mirror(452, 1), b) }
    else { p.lineTo(mirror(452, -1), b); p.lineTo(mirror(446, -1), pts[1][3]); p.quadraticCurveTo(mirror(425, -1), pts[1][1], mirror(455, -1), TOP + 92) }
  }
  p.closePath()
  return p
}
const ARM = 0.235 // radians away from the body
const armFrame = (x, s) => { x.translate(CX + s * 452, TOP + 88); x.rotate(-s * ARM) }
function armPath(s, L) { // in the arm's own frame, y runs down the sleeve
  const p = new Path2D(), k = (v) => s * v
  p.moveTo(k(-8), 2); p.bezierCurveTo(k(70), 20, k(128), 80, k(140), 190); p.lineTo(k(94), L); p.lineTo(k(-82), L); p.lineTo(k(-104), 330); p.quadraticCurveTo(k(-70), 170, k(-8), 2); p.closePath()
  return p
}

function ribs(x, x0, y0, w, h, color, step = 9) {
  x.fillStyle = color; x.fillRect(x0, y0, w, h)
  for (let i = 0; i < w; i += step) { x.fillStyle = 'rgba(0,0,0,.26)'; x.fillRect(x0 + i, y0, 2.5, h); x.fillStyle = 'rgba(255,255,255,.1)'; x.fillRect(x0 + i + 4.5, y0, 2, h) }
}

/** The whole garment. `upto`: how many rows are on the needles so far. */
function garment(tex, rows, colors, upto = rows.length) {
  const n = rows.length, H = 1095, sy = H / (n * CH), done = Math.min(upto, reach(rows))
  const c = canvas(VW, VH), x = c.getContext('2d'), trim = colors[0], ink = getComputedStyle(document.documentElement).getPropertyValue('--ink')
  const top = H * (1 - done / n), L = 905, whole = done === n
  const ghost = (path) => { x.save(); x.setLineDash([3, 9]); x.lineWidth = 3; x.lineCap = 'round'; x.strokeStyle = ink; x.globalAlpha = .5; x.stroke(path); x.restore() }

  for (const s of [-1, 1]) {
    x.save(); armFrame(x, s)
    const p = armPath(s, L)
    // The sleeve hangs at the body's height, so the same day sits at the same level on both.
    const cut = Math.max(0, top - 88)
    if (!whole) ghost(p)
    x.save(); x.beginPath(); x.rect(-300, cut, 600, VH); x.clip(); x.clip(p)
    x.drawImage(tex, -tex.width / 2 + s * 18, -88, tex.width, H)
    const g = x.createLinearGradient(s * -110, 0, s * 145, 0)
    g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(.28, 'rgba(0,0,0,.06)'); g.addColorStop(.7, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.3)')
    x.fillStyle = g; x.fillRect(-300, 0, 600, L); x.restore()
    x.beginPath(); x.moveTo(s * 95, L - 2); x.lineTo(s * 84, L + 78); x.quadraticCurveTo(0, L + 86, s * -72, L + 78); x.lineTo(s * -83, L - 2); x.closePath(); x.clip()
    ribs(x, -110, L - 2, 220, 92, trim); x.restore()
  }
  const p = bodyPath(H)
  if (!whole) ghost(p)
  // Inside of the back, seen through the neck.
  if (whole) {
    x.save(); x.beginPath(); x.moveTo(CX - 168, TOP); x.quadraticCurveTo(CX, TOP - 34, CX + 168, TOP); x.quadraticCurveTo(CX, TOP + 215, CX - 168, TOP); x.clip()
    ribs(x, CX - 180, TOP - 40, 360, 200, trim); x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(CX - 180, TOP - 40, 360, 200); x.restore()
  }
  x.save(); x.beginPath(); x.rect(0, TOP + top, VW, VH); x.clip(); x.clip(p)
  x.drawImage(tex, CX - tex.width / 2, TOP, tex.width, H)
  const g = x.createLinearGradient(CX - 455, 0, CX + 455, 0)
  g.addColorStop(0, 'rgba(0,0,0,.34)'); g.addColorStop(.1, 'rgba(0,0,0,.05)'); g.addColorStop(.5, 'rgba(255,255,255,.04)'); g.addColorStop(.9, 'rgba(0,0,0,.05)'); g.addColorStop(1, 'rgba(0,0,0,.34)')
  x.fillStyle = g; x.fillRect(0, TOP, VW, H); x.restore()
  // Hem
  x.save(); x.beginPath(); x.moveTo(CX - 452, TOP + H - 1); x.lineTo(CX + 452, TOP + H - 1); x.quadraticCurveTo(CX + 440, TOP + H + 40, CX + 430, TOP + H + 74); x.lineTo(CX - 430, TOP + H + 74); x.quadraticCurveTo(CX - 440, TOP + H + 40, CX - 452, TOP + H - 1); x.clip()
  ribs(x, CX - 456, TOP + H - 1, 912, 78, trim); x.restore()
  if (whole) { // Collar
    const arc = (o) => { x.beginPath(); x.moveTo(CX - 172, TOP - 4 + o); x.quadraticCurveTo(CX, TOP + 218 + o * 1.4, CX + 172, TOP - 4 + o) }
    x.save(); x.lineCap = 'butt'; x.strokeStyle = trim; x.lineWidth = 44; arc(0); x.stroke()
    x.setLineDash([2.5, 6.5]); x.strokeStyle = 'rgba(0,0,0,.3)'; x.stroke(); x.setLineDash([2, 7]); x.lineDashOffset = -4.5; x.strokeStyle = 'rgba(255,255,255,.1)'; x.stroke(); x.restore()
  } else if (done) { // Live loops on the needle
    x.save(); x.strokeStyle = colors[0]; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(CX - 520, TOP + top - 3); x.lineTo(CX + 520, TOP + top - 3); x.stroke()
    x.beginPath(); x.fillStyle = colors[0]; x.arc(CX + 526, TOP + top - 3, 13, 0, 7); x.fill(); x.restore()
  }
  return c
}

const main = $('sweater')
function show() {
  const w = Math.round(main.clientWidth * Math.min(devicePixelRatio || 1, 2)) || VW
  main.width = Math.min(w, VW); main.height = Math.round((main.width * VH) / VW)
  const x = main.getContext('2d'), k = main.width / VW
  x.imageSmoothingQuality = 'high'; x.drawImage(S.full, 0, 0, main.width, main.height)
  const r = S.rows[S.row]; if (!r || anim) return
  const y = TOP + 1095 * (1 - (S.row + .5) / S.rows.length)
  x.scale(k, k); x.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--ink')
  // A stitch marker on each side of the row.
  for (const s of [-1, 1]) { x.beginPath(); x.moveTo(CX + s * 456, y); x.lineTo(CX + s * 492, y - 17); x.lineTo(CX + s * 492, y + 17); x.fill() }
  x.strokeStyle = '#fff'; x.lineWidth = 7; x.strokeRect(CX - 456, y - 5, 912, 10); x.strokeStyle = '#000'; x.lineWidth = 2.5; x.strokeRect(CX - 460, y - 9, 920, 18)
}

function stitches(cv, cols, rowsN, at, cw, ch) { // big stitches; at(col, rowFromTop) -> colour or null
  const dpr = 2; cv.width = cols * cw * dpr; cv.height = rowsN * ch * dpr
  const x = cv.getContext('2d'); x.scale(dpr, dpr); x.fillStyle = '#0003'; x.fillRect(0, 0, cols * cw, rowsN * ch)
  x.lineWidth = ch * .78; x.lineCap = 'round'
  for (let r = 0; r < rowsN; r++) for (let c = 0; c < cols; c++) {
    const q = at(c, r); if (!q) continue
    const X = c * cw, Y = r * ch
    x.fillStyle = q; x.globalAlpha = .82; x.fillRect(X, Y, cw, ch); x.globalAlpha = 1; x.strokeStyle = q
    x.beginPath(); x.moveTo(X + cw * .2, Y + ch * .08); x.lineTo(X + cw * .43, Y + ch * .95); x.moveTo(X + cw * .8, Y + ch * .08); x.lineTo(X + cw * .57, Y + ch * .95); x.stroke()
  }
}

function read() {
  const r = S.rows[S.row]; if (!r) return
  const col = yarns(), i = daysBetween(S.place.start, r.date), b = S.place.borrowed.find(([a, n]) => i >= a && i < a + n)
  $('read').textContent = `${day(r.date)}: ${r.t == null ? T.none : deg(r.t)}`
  if (r.filled) $('read').textContent += ` (${T.gap})`
  else if (b) $('read').textContent += ` (${T.from} ${nameOf(b[2])})`
  $('row').value = S.row; $('row').setAttribute('aria-valuetext', $('read').textContent)
  stitches($('lens'), REPEAT, 11, (c, y) => { const q = S.rows[S.row + 5 - y]; return q && q.v != null ? col[stitch(q, c - 11)] : null }, 14, 14 / 1.3)
  const x = $('lens').getContext('2d'); x.strokeStyle = '#fff'; x.lineWidth = 2; x.strokeRect(1, 5 * 14 / 1.3, REPEAT * 14 - 2, 14 / 1.3)
  show()
}

function signsArt() {
  const c = yarns(), n = 14
  // December's star through the whole range, cold to warm.
  const t = tile(11, 31)
  stitches($('grow'), REPEAT * n, 31, (x, y) => {
    const v = (((x / REPEAT) | 0) / (n - 1)) * 2.98, b = Math.floor(v)
    return c[b + (t[(30 - y) * REPEAT + (x % REPEAT)] < .1 + (v - b) * .8 ? 1 : 0)]
  }, 4, 3)
  document.querySelectorAll('#months canvas').forEach((cv) => { const k = tile(+cv.dataset.m, 30); stitches(cv, REPEAT, 30, (x, y) => c[k[(29 - y) * REPEAT + x] < .3 ? 1 : 0], 8, 8 / 1.3) })
}

function dye() {
  const [cold, , , ] = yarns(), light = { jura: 'Powder', mezs: 'Mellow', ogles: 'Bone', ogas: 'Light Pink', ledus: 'Powder' }[S.set]
  const r = document.documentElement.style, mix = (a, b, k) => `rgb(${rgb(a).map((v, i) => Math.round(v * k + rgb(b)[i] * (1 - k)))})`
  r.setProperty('--ground', YARN[light]); r.setProperty('--ink', mix(cold, '#000000', .62)); r.setProperty('--paper', mix(YARN[light], '#ffffff', .5))
  r.setProperty('--year', Math.max(1979, Math.min(2050, +S.start.slice(0, 4))))
}

const query = () => `?v=${S.id}&no=${S.start}&d=${S.set}`
async function render(animate) {
  const mine = ++S.run
  if (!files.has(S.id)) files.set(S.id, fetch(`/dati/${S.id}.json`).then((r) => { if (!r.ok) throw Error(r.status); return r.json() }))
  let p; try { p = await files.get(S.id) } catch { files.delete(S.id); $('note').textContent = T.fail; return }
  if (mine !== S.run) return
  S.place = p
  const last = addDays(p.start, p.t.length - 1), latestStart = addDays(last, -30)
  $('start').min = p.start; $('start').max = latestStart
  // Asked for a time before this station's record: say so and offer the neighbour that did measure then.
  let early = null
  if (S.start < p.start) { early = S.start; S.start = `${+p.start.slice(0, 4) + (S.start.slice(5) < p.start.slice(5) ? 1 : 0)}${S.start.slice(4)}` }
  if (S.start > latestStart) S.start = latestStart.slice(0, 4) + '-01-01'
  if (S.start > latestStart) S.start = +latestStart.slice(0, 4) - 1 + '-01-01'
  // A year with hardly any readings can't be knitted: take the nearest one that can. This year is always allowed.
  let empty = false
  const measured = (at) => { const i = daysBetween(p.start, at); return p.t.slice(i, i + 365).filter((t) => t != null).length }
  if (shift(1) <= last && measured(S.start) < 180) {
    empty = true
    for (let k = 1; k < 90; k++) { const at = [shift(k), shift(-k)].find((x) => x >= p.start && shift(1, x) <= last && measured(x) >= 300); if (at) { S.start = at; break } }
  }
  $('start').value = S.start
  $('prev').disabled = shift(-1) < p.start; $('next').disabled = shift(1) > latestStart
  S.rows = yearRows(p, S.start); dye()
  const done = S.rows.filter((r) => r.v != null), n = S.rows.length, upto = reach(S.rows)
  const real = done.filter((r) => !r.filled)
  const cold = real.reduce((a, r) => (r.t < a.t ? r : a)), hot = real.reduce((a, r) => (r.t > a.t ? r : a))
  for (const [id, r] of [['cold', cold], ['hot', hot]]) { $(id).textContent = `${day(r.date)}, ${deg(r.t)}`; $(id).onclick = () => { S.row = S.rows.indexOf(r); read() } }
  $('meanrow').hidden = done.length < n
  if (done.length === n) $('mean').textContent = deg(done.reduce((a, r) => a + r.t, 0) / n)
  const a = daysBetween(p.start, S.start), lent = p.borrowed.map(([i, k, id]) => [Math.min(i + k, a + n) - Math.max(i, a), id]).filter(([k]) => k > 0)
  const notes = []
  if (empty) notes.push(T.empty)
  if (early) notes.push(T.early.replace('{d}', p.start.slice(0, 4)))
  if (lent.length) notes.push(T.borrowed.replace('{n}', lent.reduce((s, [k]) => s + k, 0)).replace('{p}', [...new Set(lent.map(([, id]) => nameOf(id)))].join(', ')))
  if (done.length < upto) notes.push(T.hole.replace('{n}', upto - done.length))
  if (upto < n) notes.push(T.unfinished.replace('{a}', upto).replace('{b}', n))
  $('note').textContent = notes.join(' ')
  if (early) {
    const near = [places.find((x) => x.id === S.id)?.near, 'riga'].find((id) => id && id !== S.id && places.find((x) => x.id === id && x.from <= early))
    if (near) {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: T.earlier.replace('{p}', nameOf(near)).replace('{d}', day(early)) })
      b.onclick = () => { S.id = near; S.start = early; $('place').value = near; render(true) }
      $('note').append(b)
    }
  }
  $('row').max = upto - 1; S.row = S.rows.indexOf(hot)
  history.replaceState(null, '', query())
  const tex = knit(S.rows, yarns()), col = yarns()
  cancelAnimationFrame(anim); anim = 0
  if (animate && !still) {
    const t0 = performance.now(), ms = 1500
    const tick = (now) => {
      const k = Math.min(1, (now - t0) / ms), e = 1 - (1 - k) ** 3
      S.full = garment(tex, S.rows, col, Math.round(e * upto)); anim = k < 1 ? requestAnimationFrame(tick) : 0
      if (anim) show(); else read()
    }
    S.full = garment(tex, S.rows, col, 0); anim = requestAnimationFrame(tick)
  } else { S.full = garment(tex, S.rows, col); read() }
  signsArt()
}
function shift(y, from = S.start) { const d = toDate(from); d.setUTCFullYear(d.getUTCFullYear() + y); return iso(d) }

// ---- downloads --------------------------------------------------------------
const save = (cv, name) => cv.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3) }, 'image/png')
const file = (k) => `${EN ? 'year-knitted' : 'gada-raksts'}-${S.id}-${S.start}${k}.png`
const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v)
async function picture() {
  await document.fonts.load('60px CC', T.h1)
  const c = canvas(1640, 1640), x = c.getContext('2d')
  x.fillStyle = css('--ground'); x.fillRect(0, 0, 1640, 1640); x.drawImage(S.full, 0, 60)
  x.fillStyle = css('--ink'); x.textAlign = 'center'; x.font = '800 64px SG'; x.fillText(nameOf(S.id), 820, 1420)
  x.font = '500 44px SG'; x.fillText(`${day(S.start)} – ${day(yearEnd(S.start))}`, 820, 1490); x.font = '600 32px SG'; x.fillText('gads.protu.lv', 820, 1580)
  return c
}
async function chart() {
  await document.fonts.load('600 20px SG', 'āžš')
  const names = SETS[S.set], col = yarns(), n = S.rows.length, per = Math.ceil(n / 3), cw = 16, ch = 13, colW = REPEAT * cw + 190, H = per * ch
  const c = canvas(colW * 3 + 80, H + 330), x = c.getContext('2d')
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#111'; x.font = '800 44px SG'; x.fillText(`${T.chartTitle}: ${nameOf(S.id)}`, 50, 80)
  x.font = '500 26px SG'; x.fillText(`${day(S.start)} – ${day(yearEnd(S.start))}. ${T.chartRead}`, 50, 122)
  names.forEach((nm, i) => { const X = 50 + i * 330; x.fillStyle = col[i]; x.fillRect(X, 150, 56, 40); x.strokeStyle = '#111'; x.strokeRect(X, 150, 56, 40); x.fillStyle = '#111'; x.font = '600 24px SG'; x.fillText(`${i + 1}. ${T.yarnNames[nm] || nm}`, X + 70, 179) })
  for (let i = 0; i < n; i++) {
    const k = Math.floor(i / per), X = 50 + k * colW + 130, Y = 220 + H - ((i % per) + 1) * ch, r = S.rows[i]
    if (r.v != null) for (let s = 0; s < REPEAT; s++) { x.fillStyle = col[stitch(r, s - 11)]; x.fillRect(X + s * cw, Y, cw, ch) }
    x.strokeStyle = 'rgba(128,128,128,.55)'; x.lineWidth = 1
    for (let s = 0; s < REPEAT; s++) x.strokeRect(X + s * cw + .5, Y + .5, cw, ch)
    x.fillStyle = '#111'; x.font = '500 12px SG'; x.textAlign = 'right'; x.fillText(`${r.date.slice(8)}.${r.date.slice(5, 7)}.${r.t == null ? '' : '  ' + deg(r.t)}`, X - 8, Y + 11)
    x.textAlign = 'left'; if ((i + 1) % 5 === 0) x.fillText(i + 1, X + REPEAT * cw + 6, Y + 11)
  }
  x.font = '500 22px SG'; x.fillText('gads.protu.lv', 50, H + 290)
  return c
}

// ---- controls ---------------------------------------------------------------
$('yarns').innerHTML = Object.keys(SETS).map((k) => `<label><input type="radio" name="d" value="${k}"><span>${[3, 2, 1, 0].map((i) => `<i style="background:${YARN[SETS[k][i]]}"></i>`).join('')}</span>${T.sets[k]}</label>`).join('')
$('form').addEventListener('submit', (e) => e.preventDefault())
$('place').addEventListener('change', (e) => { S.id = e.target.value; render(true); track('gads-vieta', { vieta: S.id }) })
$('start').addEventListener('change', (e) => { if (e.target.value && e.target.checkValidity()) { S.start = e.target.value; render(true); track('gads-datums') } else e.target.value = S.start })
$('prev').addEventListener('click', () => { S.start = shift(-1); render() })
$('next').addEventListener('click', () => { S.start = shift(1); render() })
$('yarns').addEventListener('change', (e) => { S.set = e.target.value; render() })
$('row').addEventListener('input', (e) => { S.row = +e.target.value; read() })
const pick = (e) => {
  if (!S.rows.length || anim) return
  const b = main.getBoundingClientRect(), X = ((e.clientX - b.left) / b.width) * VW - CX, Y = ((e.clientY - b.top) / b.height) * VH - TOP
  let y = Y
  if (Math.abs(X) > 452) { const s = Math.sign(X), dx = X - s * 452, dy = Y - 88; y = dy * Math.cos(ARM) + s * dx * Math.sin(ARM) + 88 }
  const i = Math.floor((1 - y / 1095) * S.rows.length)
  S.row = Math.max(0, Math.min(+$('row').max, i)); read()
}
main.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || e.buttons) pick(e) })
main.addEventListener('pointerdown', pick)
for (const id of ['chart', 'chart2']) $(id).addEventListener('click', async () => { save(await chart(), file(EN ? '-chart' : '-adisanai')); track('gads-raksts', { vieta: S.id, gads: S.start.slice(0, 4) }) })
$('pic').addEventListener('click', async () => { save(await picture(), file('')); track('gads-attels', { vieta: S.id }) })
$('link').addEventListener('click', async () => { try { await navigator.clipboard.writeText(location.href); $('link').textContent = T.copied; setTimeout(() => { $('link').textContent = T.link }, 2500) } catch { prompt(T.link, location.href) } })
$('want').addEventListener('click', () => { track('gads-gribu', { izmers: $('size').value, dzija: S.set, vieta: S.id }); $('wanted').textContent = T.wanted; $('want').disabled = true })
let rw; addEventListener('resize', () => { clearTimeout(rw); rw = setTimeout(() => S.full && show(), 120) })
document.querySelector('.lang').addEventListener('click', (e) => { e.currentTarget.href = T.other + query() })

fetch('/dati/places.json').then((r) => r.json()).then((list) => {
  places = list
  const by = (g) => list.filter((p) => p.group === g).sort((a, b) => nameOf(a.id).localeCompare(nameOf(b.id), T.locale)).map((p) => `<option value="${p.id}">${nameOf(p.id)} (${T.since.replace('{y}', p.from.slice(0, 4))})</option>`).join('')
  $('place').innerHTML = `<optgroup label="${T.lvGroup}">${by('LV')}</optgroup><optgroup label="${T.wGroup}">${by('W')}</optgroup>`
  const q = new URLSearchParams(location.search)
  if (list.some((p) => p.id === q.get('v'))) S.id = q.get('v')
  if (SETS[q.get('d')]) S.set = q.get('d')
  S.start = /^\d{4}-\d\d-\d\d$/.test(q.get('no') || '') && !isNaN(toDate(q.get('no'))) ? q.get('no') : list.reduce((a, p) => (p.to > a ? p.to : a), '').slice(0, 4) + '-01-01'
  $('place').value = S.id; document.querySelector(`#yarns [value=${S.set}]`).checked = true
  $('latest').textContent = day(list.reduce((a, p) => (p.to > a ? p.to : a), ''))
  render(true)
}).catch(() => { $('note').textContent = T.fail })

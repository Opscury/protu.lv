import '@fontsource-variable/grenze-gotisch'
import '@fontsource/grenze/400.css'
import '@fontsource/grenze/400-italic.css'
import '@fontsource/grenze/500.css'
import '@fontsource/grenze/600.css'
import './style.css'
import { loadGone, loadSky, type Gone, type Sky } from './dati.ts'
import { createStars, knobs, type Edge, type Stars, type View } from './gl.ts'
import { bounds, drawInk, fit, picture, toMap, toScreen, type Scene } from './karte.ts'
import { pluck, sound, wake } from './skana.ts'
import { buildIndex, match, pattern, shortestPath, tokens, type Index, type Match, type Token } from './vardi.ts'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const skyCanvas = $<HTMLCanvasElement>('sky')
const inkCanvas = $<HTMLCanvasElement>('ink')
const ink = inkCanvas.getContext('2d')!
const input = $<HTMLInputElement>('text')
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const nf = new Intl.NumberFormat('lv')
const track = (e: string) => (window as unknown as { umami?: { track(e: string): void } }).umami?.track(e)

let sky: Sky
let ix: Index
let stars: Stars | null
let gone: Gone[] = []
let W = 0, H = 0, dpr = 1
let view: View = { cx: 0, cy: 0, scale: 1, ox: 0, oy: 0 }
let flight: { from: View; to: View; t0: number; ms: number } | null = null
const scene: Scene = { path: [], words: [], drawn: 0, picked: -1, gone: null, foot: 1e5, plate: 0 }
let lit: number[] = []
let pen: { t0: number; ms: number; next: number } | null = null
let plateTo = 0
let active = 0
let dirty = true
let edge: Edge = { top: 0, foot: 1e5 }

interface Word { token: Token; options: Match[]; pick: number }
let words: Word[] = []
let mode: 'none' | 'path' | 'all' = 'none'
let statsText = ''

// ---------- Latvian counting

/** 1, 21, 101 mājai / 2, 11 mājām */
const one = (n: number) => n % 10 === 1 && n % 100 !== 11
const houses = (n: number) => `${nf.format(n)} ${one(n) ? 'māja' : 'mājas'}`

// ---------- camera

function area(): { x: number; y: number; w: number; h: number } {
  const head = document.querySelector('header')!.getBoundingClientRect()
  const top = head.bottom + 12
  const bottom = document.querySelector('main')!.getBoundingClientRect().top - 12
  const side = W < 600 ? 14 : 56
  edge = { top, foot: bottom + 30 }
  scene.foot = bottom + 8
  scene.head = [0, 0, head.right, head.bottom]
  return { x: side, y: top, w: W - side * 2, h: Math.max(140, bottom - top) }
}
const whole = () => fit(area(), 0, 0, sky.w, sky.h)
function look(ids: number[]): View {
  if (ids.length < 2) return whole()
  const [a, b, c, d] = bounds(ids, sky)
  const cx = (a + c) / 2, cy = (b + d) / 2
  const hw = Math.max((c - a) / 2, 40), hh = Math.max((d - b) / 2, 40)
  const box = area()
  const m = Math.min(70, box.w * 0.12) // room for the names beside the outer stars
  return fit({ x: box.x + m, y: box.y + 22, w: box.w - m * 2, h: box.h - 44 }, cx - hw, cy - hh, cx + hw, cy + hh)
}
function fly(to: View, ms = 1500) {
  if (calm || ms === 0) {
    view = to
    flight = null
  } else flight = { from: { ...view }, to, t0: performance.now(), ms }
  dirty = true
}
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

function resize() {
  const nw = innerWidth, nh = innerHeight
  dpr = Math.min(devicePixelRatio || 1, 2)
  const first = !W
  const old = { W, H }
  W = nw
  H = nh
  inkCanvas.width = Math.round(W * dpr)
  inkCanvas.height = Math.round(H * dpr)
  if (!sky) return
  // The phone keyboard changes only the height: keep the picture still then.
  if (first || old.W !== W) fly(mode === 'path' ? look(scene.path) : whole(), 0)
  dirty = true
}

// ---------- frame

let last = 0
function frame(now: number) {
  requestAnimationFrame(frame)
  if (!sky || document.hidden) return
  if (flight) {
    const k = Math.min(1, (now - flight.t0) / flight.ms)
    const e = ease(k)
    const { from: a, to: b } = flight
    const mix = (p: number, q: number) => p + (q - p) * e
    view = { cx: mix(a.cx, b.cx), cy: mix(a.cy, b.cy), scale: Math.exp(mix(Math.log(a.scale), Math.log(b.scale))), ox: mix(a.ox, b.ox), oy: mix(a.oy, b.oy) }
    if (k === 1) flight = null
    dirty = true
  }
  if (pen && now >= pen.t0) {
    scene.drawn = (now - pen.t0) / pen.ms
    while (pen.next < scene.path.length && scene.drawn >= pen.next) pluck(sky.y[scene.path[pen.next++]] / sky.h)
    if (scene.drawn >= scene.path.length) pen = null
    dirty = true
  }
  const wantActive = mode === 'none' ? 0 : 1
  if (scene.plate !== plateTo || active !== wantActive) {
    const step = calm ? 1 : 0.06
    const go = (a: number, b: number) => (Math.abs(a - b) <= step ? b : a + Math.sign(b - a) * step)
    scene.plate = go(scene.plate, plateTo)
    active = go(active, wantActive)
    dirty = true
  }
  // Twinkling alone does not need 60 frames a second.
  const twinkling = !calm && plateTo === 0 && now - last > 45
  if (!dirty && !twinkling) return
  last = now
  stars?.draw(view, W, H, dpr, calm ? 0 : now / 1000, scene.plate, active, edge)
  if (dirty) {
    ink.setTransform(dpr, 0, 0, dpr, 0, 0)
    ink.clearRect(0, 0, W, H)
    drawInk(ink, sky, view, scene, W, H)
  }
  dirty = false
}

// ---------- writing

function run(text: string, picks: number[] = [], quiet = false) {
  text = text.trim()
  if (!text || !sky) return
  if (plateTo) flip(false)
  closeCard()
  const pat = pattern(ix, text)
  words = []
  if (pat) {
    mode = 'all'
    lit = pat.flatMap(housesOf)
    scene.path = []
    const n = lit.length
    say([{ text: text.replace(/[–—*…]/g, '-') }], n ? `${nf.format(pat.length)} ${one(pat.length) ? 'vārds' : 'dažādi vārdi'}, ${houses(n)}` : 'Tādu māju nav. Pamēģini citu galotni vai sākumu.')
  } else {
    const all = tokens(text, ix.known)
    if (!all.length) return
    // Only small words, "es un tu": then they count too.
    if (all.every((t) => t.small)) all.forEach((t) => (t.small = false))
    words = all.map((token) => ({ token, options: token.small ? [] : match(ix, token.text, 7), pick: 0 }))
    words.filter((w) => !w.token.small).forEach((w, i) => (w.pick = Math.min(picks[i] ?? 0, w.options.length - 1)))
    solve()
  }
  history.replaceState(null, '', hash(text))
  apply(quiet)
}
const housesOf = (name: number) => Array.from({ length: sky.names.first[name + 1] - sky.names.first[name] }, (_, k) => sky.names.first[name] + k)
const real = () => words.filter((w) => !w.token.small)

function solve() {
  const r = real()
  if (r.length === 1) {
    mode = 'all'
    scene.path = []
    lit = housesOf(r[0].options[r[0].pick].name)
    const o = r[0].options[r[0].pick]
    const same = sky.names.list[o.name]
    sayWords(lit.length === 1 ? `Vienīgā māja Latvijā ar vārdu «${same}», ${sky.places[sky.place[lit[0]]]}` : `Ar vārdu «${same}» Latvijā ir ${houses(lit.length)}`)
    if (lit.length === 1) scene.path = [...lit]
    return
  }
  mode = 'path'
  scene.path = shortestPath(r.map((w) => w.options[w.pick].name), sky.names, sky.x, sky.y, 8)
  lit = scene.path
  let km = 0
  for (let i = 1; i < scene.path.length; i++) km += Math.hypot(sky.x[scene.path[i]] - sky.x[scene.path[i - 1]], sky.y[scene.path[i]] - sky.y[scene.path[i - 1]]) * sky.km
  sayWords(`${houses(scene.path.length)}, ${nf.format(Math.round(km))} km no pirmās līdz pēdējai`)
}
const hash = (text: string) => {
  const v = real().map((w) => w.pick)
  return `#t=${encodeURIComponent(text)}${v.some(Boolean) ? `&v=${v.join('.')}` : ''}`
}

function apply(quiet: boolean) {
  stars?.highlight(lit)
  document.body.classList.add('busy')
  scene.picked = -1
  scene.gone = null
  requestAnimationFrame(() => {
    fly(mode === 'path' ? look(scene.path) : whole(), quiet ? 0 : 1500)
    if (scene.path.length && !calm && !quiet) {
      scene.drawn = 0
      pen = { t0: performance.now() + (mode === 'path' ? 900 : 300), ms: 520, next: 0 }
      scene.drawn = -1
    } else {
      pen = null
      scene.drawn = 1e9
    }
    dirty = true
  })
}

function say(parts: { text: string }[], stats: string) {
  $('line').replaceChildren(...parts.map((p) => Object.assign(document.createElement('span'), { textContent: p.text })))
  finish(stats)
}
function finish(stats: string) {
  statsText = stats
  $('stats').textContent = stats
  $('out').hidden = false
  $('tips').hidden = true
}
function sayWords(stats: string) {
  const line = $('line')
  line.replaceChildren()
  words.forEach((w) => {
    if (line.childNodes.length) line.append(' ')
    if (w.token.small) {
      line.append(Object.assign(document.createElement('span'), { className: 'small', textContent: w.token.text }))
      return
    }
    const o = w.options[w.pick]
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: (o.exact ? '' : '≈ ') + sky.names.list[o.name] })
    b.setAttribute('aria-label', `${sky.names.list[o.name]}. Vārda «${w.token.text}» vietā. Izvēlēties citu māju`)
    b.onclick = () => choose(w, b)
    line.append(b)
  })
  finish(stats)
}

function choose(w: Word, from: HTMLElement) {
  const card = $('card')
  card.replaceChildren(Object.assign(document.createElement('p'), { textContent: `Vārda «${w.token.text}» vietā` }))
  const list = document.createElement('ul')
  w.options.forEach((o, i) => {
    const n = sky.names.first[o.name + 1] - sky.names.first[o.name]
    const b = Object.assign(document.createElement('button'), { type: 'button' })
    b.append(sky.names.list[o.name], Object.assign(document.createElement('small'), { textContent: houses(n) }))
    if (i === w.pick) b.setAttribute('aria-current', 'true')
    b.onclick = () => {
      wake()
      w.pick = i
      solve()
      history.replaceState(null, '', hash(input.value || words.map((q) => q.token.text).join(' ')))
      closeCard()
      apply(false)
    }
    const li = document.createElement('li')
    li.append(b)
    list.append(li)
  })
  card.append(list, closer(from))
  card.hidden = false
  ;(list.querySelector('[aria-current]') as HTMLElement | null)?.focus({ preventScroll: true })
}
function closer(back?: HTMLElement) {
  const x = Object.assign(document.createElement('button'), { type: 'button', className: 'x', textContent: 'Aizvērt' })
  x.onclick = () => {
    closeCard()
    back?.focus()
  }
  return x
}
function closeCard() {
  $('card').hidden = true
  if (scene.picked >= 0) {
    scene.picked = -1
    dirty = true
  }
}

function clear() {
  mode = 'none'
  words = []
  lit = []
  scene.path = []
  pen = null
  stars?.highlight(null)
  closeCard()
  $('out').hidden = true
  $('tips').hidden = false
  input.value = ''
  document.body.classList.remove('busy')
  history.replaceState(null, '', location.pathname + location.search)
  requestAnimationFrame(() => fly(whole(), 1000))
}

// ---------- a tap on a star

function tap(px: number, py: number) {
  const reach = 18
  let best = -1, bd = reach * reach
  if (plateTo) {
    gone.forEach((g, i) => {
      const [x, y] = toScreen(view, g.x, g.y)
      const d = (x - px) ** 2 + (y - py) ** 2
      if (d < bd) { bd = d; best = i }
    })
    if (best < 0) return
    stopRoll()
    showGone(gone[best])
    return
  }
  const test = (i: number, bonus: number) => {
    const d = ((sky.x[i] - view.cx) * view.scale + view.ox - px) ** 2 + ((view.cy - sky.y[i]) * view.scale + view.oy - py) ** 2
    if (d * bonus < bd) { bd = d * bonus; best = i }
  }
  if (lit.length) for (const i of lit) test(i, 0.1)
  if (best < 0) for (let i = 0; i < sky.n; i++) test(i, 1)
  if (best < 0) return closeCard()
  const name = sky.nameOf[best]
  const n = sky.names.first[name + 1] - sky.names.first[name]
  const word = sky.names.list[name]
  const card = $('card')
  const h = Object.assign(document.createElement('h2'), { textContent: word })
  const p = Object.assign(document.createElement('p'), { textContent: sky.places[sky.place[best]] })
  const q = Object.assign(document.createElement('p'), { textContent: n === 1 ? 'Vienīgā māja Latvijā ar šādu vārdu.' : `Latvijā ir ${houses(n)} ar šādu vārdu.` })
  card.replaceChildren(h, p, q)
  if (n > 1 && !(mode === 'all' && lit.includes(best))) {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'main', textContent: 'Parādīt visas' })
    b.onclick = () => {
      wake()
      input.value = word
      run(word)
    }
    card.append(b)
  }
  card.append(closer())
  card.hidden = false
  scene.picked = best
  wake()
  pluck(sky.y[best] / sky.h)
  dirty = true
}

// ---------- glass negative: the houses that went out

let roll = 0
let lost: Gone[] = []
function showGone(g: Gone) {
  scene.gone = g
  $('line').textContent = g.name
  $('stats').textContent = `${g.place}, no reģistra dzēsta ${g.year}. gadā.${g.last ? ' Mājas ar tādu vārdu Latvijā vairs nav.' : ''}`
  dirty = true
}
function stopRoll() {
  clearInterval(roll)
  roll = 0
}
async function flip(on: boolean) {
  const b = $<HTMLButtonElement>('flip')
  if (on && !gone.length) {
    b.disabled = true
    try {
      gone = await loadGone()
    } catch {
      b.disabled = false
      b.textContent = 'Neielādējās, mēģini vēlreiz'
      return
    }
    b.disabled = false
    stars?.setGone(gone)
    lost = gone.filter((g) => g.last).sort((p, q) => ((p.x * 7919 + p.y * 104729) % 1009) - ((q.x * 7919 + q.y * 104729) % 1009))
  }
  plateTo = on ? 1 : 0
  document.body.classList.toggle('plate', on)
  b.setAttribute('aria-pressed', String(on))
  b.textContent = on ? 'Atpakaļ debesīs' : 'Nodzisušās'
  stopRoll()
  scene.gone = null
  closeCard()
  if (on) {
    track('debesis-nodzisusas')
    clear()
    $('lead').textContent = `Sarkanie aplīši ir ${nf.format(gone.length)} māju vārdi, kas kopš 2010. gada dzēsti no adrešu reģistra. ${nf.format(lost.length)} no tiem vairs nav nevienai mājai Latvijā.`
    $('tips').hidden = true
    $('out').hidden = false
    let i = 0
    showGone(lost[0])
    // A new name takes over every few seconds; not announced, screen readers would never stop.
    $('out').setAttribute('aria-live', 'off')
    if (!calm) roll = window.setInterval(() => showGone(lost[(i = (i + 1) % lost.length)]), 3600)
  } else {
    $('out').setAttribute('aria-live', 'polite')
    $('lead').textContent = LEAD
    $('out').hidden = true
    $('tips').hidden = false
  }
  dirty = true
}
const LEAD = $('lead').textContent!

// ---------- pointer

const fingers = new Map<number, [number, number]>()
let moved = 0
let pinch = 0
function zoomAt(px: number, py: number, k: number) {
  flight = null
  const scale = Math.max(whole().scale * 0.7, Math.min(60, view.scale * k))
  const [mx, my] = toMap(view, px, py)
  view = { ...view, scale, cx: mx - (px - view.ox) / scale, cy: my + (py - view.oy) / scale }
  dirty = true
}
inkCanvas.addEventListener('pointerdown', (e) => {
  inkCanvas.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId, [e.clientX, e.clientY])
  if (fingers.size === 1) moved = 0
  pinch = 0
  input.blur()
})
inkCanvas.addEventListener('pointermove', (e) => {
  const was = fingers.get(e.pointerId)
  if (!was || !sky) return
  const dx = e.clientX - was[0], dy = e.clientY - was[1]
  fingers.set(e.pointerId, [e.clientX, e.clientY])
  moved += Math.abs(dx) + Math.abs(dy)
  if (moved < 6) return
  flight = null
  const n = fingers.size
  view = { ...view, cx: view.cx - dx / view.scale / n, cy: view.cy + dy / view.scale / n }
  if (n === 2) {
    const [a, b] = [...fingers.values()]
    const d = Math.hypot(a[0] - b[0], a[1] - b[1])
    if (pinch) zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d / pinch)
    pinch = d
  }
  dirty = true
})
const lift = (e: PointerEvent) => {
  const n = fingers.size
  if (!fingers.delete(e.pointerId)) return
  pinch = 0
  if (e.type === 'pointerup' && n === 1 && moved < 6 && sky) tap(e.clientX, e.clientY)
}
inkCanvas.addEventListener('pointerup', lift)
inkCanvas.addEventListener('pointercancel', lift)
inkCanvas.addEventListener('wheel', (e) => {
  e.preventDefault()
  if (sky) zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016)))
}, { passive: false })

// ---------- buttons

$('form').addEventListener('submit', (e) => {
  e.preventDefault()
  wake()
  track('debesis-rakstits')
  input.blur()
  run(input.value)
})
const TIPS = ['Saule, Pērkons, Daugava', 'Lai sniegi, eglītes, laime un miers', 'Pūt, vējiņi, dzen laiviņu', 'Vilki', '-ēni', '-iški']
$('tips').append(...TIPS.map((t) => {
  const b = Object.assign(document.createElement('button'), { type: 'button', textContent: t })
  b.onclick = () => {
    wake()
    track('debesis-paraugs')
    input.value = t
    run(t)
  }
  return b
}))
$('clear').onclick = clear
$('flip').onclick = () => void flip(!plateTo)
$('mute').onclick = () => {
  sound.on = !sound.on
  $('mute').textContent = sound.on ? 'Bez skaņas' : 'Ar skaņu'
  if (sound.on) wake()
}
const flash = (b: HTMLElement, text: string) => {
  const was = b.dataset.was ?? (b.dataset.was = b.textContent!)
  b.textContent = text
  setTimeout(() => (b.textContent = was), 2200)
}
$('link').onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href)
    flash($('link'), 'Saite nokopēta')
    track('debesis-saite')
  } catch {
    flash($('link'), 'Nokopē no adreses joslas')
  }
}
$('save').onclick = async () => {
  const b = $<HTMLButtonElement>('save')
  b.disabled = true
  try {
    const title = $('line').textContent!.replace(/≈ /g, '').split(' ')
    const blob = await picture(sky, scene, lit, title, statsText)
    const file = new File([blob], 'maju-debesis.png', { type: 'image/png' })
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] })
    else {
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name })
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 10000)
      flash(b, 'Attēls saglabāts')
    }
    track('debesis-attels')
  } catch (e) {
    if ((e as Error).name !== 'AbortError') flash(b, 'Neizdevās, mēģini vēlreiz')
  } finally {
    b.disabled = false
  }
}
addEventListener('keydown', (e) => e.key === 'Escape' && closeCard())
addEventListener('resize', resize)

function fromHash(quiet = false) {
  const h = new URLSearchParams(location.hash.slice(1))
  const t = h.get('t')?.slice(0, 140)
  if (!t) return
  input.value = t
  run(t, (h.get('v') ?? '').split('.').map((v) => Math.max(0, Math.min(6, parseInt(v) || 0))), quiet)
}
addEventListener('hashchange', () => fromHash())

// ---------- start

async function start() {
  resize()
  try {
    sky = await loadSky()
  } catch {
    $('lead').textContent = 'Zvaigznes neielādējās. Pārbaudi savienojumu un atver lapu vēlreiz.'
    return
  }
  ix = buildIndex(sky.names)
  stars = createStars(skyCanvas, sky)
  if (!stars) $('lead').textContent = 'Šī pārlūkprogramma nerāda WebGL, tāpēc zvaigžņu nebūs. Teikumi un līnijas strādā.'
  await Promise.race([Promise.all(['500', '400', 'italic 400'].map((f) => document.fonts.load(`${f} 20px "Grenze"`, 'aāž'))), new Promise((r) => setTimeout(r, 1500))])
  view = whole()
  $<HTMLButtonElement>('go').disabled = false
  $<HTMLButtonElement>('flip').disabled = false
  document.body.classList.add('ready')
  requestAnimationFrame(frame)
  fromHash()
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('panelis')) void import('./panelis.ts').then((m) => m.panel(knobs, () => (dirty = true)))
}
void start()

import 'maplibre-gl/dist/maplibre-gl.css'
import './style.css'
import * as maplibregl from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { Protocol } from 'pmtiles'
import { $, clock, day, esc, km, metres, num, size, span } from './format.ts'
import { CATCH_M, addLog, readLog } from './log.ts'
import { mapStyle } from './mapStyle.ts'
import { AU_KM, LIGHT_MS, MILL, PLANETS, SCALE, distanceKm, modelMetres, nextPass, planet, whereIs, type Planet, type PlanetId, type Point } from './sky.ts'
import { millstone } from './stone.ts'

type Stops = { from: string; names: string[]; days: Record<PlanetId, [number, number, number, number, string][]> }
type NamedPlace = [string, number, number, number]
const GROUND: Record<string, string> = { l: 'laukā', m: 'mežā', u: 'ūdenī', p: 'purvā', c: 'starp mājām', e: 'starp mājām' }
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const phone = matchMedia('(max-width: 760px)')
const tune = { intro: 5200, spin: 40, speed: 24 }

const get = <T,>(file: string) => fetch(`/data/${file}.json`).then((r) => { if (!r.ok) throw new Error(file); return r.json() as Promise<T> })
const [stops, rings, places] = await Promise.all([
  get<Stops>('stops').catch(() => null),
  get<Record<PlanetId, [number, number][]>>('rings'),
  get<NamedPlace[]>('places').catch(() => [] as NamedPlace[]),
])

const start = new Date()
let offset = 0
let chosen: PlanetId | null = null
const now = () => new Date(start.getTime() + offset * 864e5)

function nearestPlace(p: Point) {
  let best: { name: string; km: number } | null = null
  for (const [name, lat, lon, rank] of places) {
    if (rank < 1) continue
    const d = distanceKm(p, { lat, lon })
    if (!best || d < best.km) best = { name, km: d }
  }
  return best
}
function stopFor(p: Planet, date: Date) {
  if (!stops) return null
  const i = Math.round((date.getTime() - Date.parse(stops.from + 'T10:00Z')) / 864e5)
  const row = stops.days[p.id][i]
  if (!row) return null
  return { point: { lat: row[0] / 1e5, lon: row[1] / 1e5 }, metres: row[2], road: stops.names[row[3]], ground: GROUND[row[4]] }
}

/* ---------- karte ---------- */
maplibregl.setWorkerUrl(workerUrl)
maplibregl.addProtocol('pmtiles', new Protocol().tile)
const map = new maplibregl.Map({
  container: 'map',
  style: mapStyle(),
  center: [MILL.lon, MILL.lat],
  zoom: 13.4,
  minZoom: 7.5,
  maxZoom: 16.5,
  dragRotate: false,
  pitchWithRotate: false,
  cooperativeGestures: true,
  attributionControl: { compact: false },
  locale: {
    'CooperativeGesturesHandler.WindowsHelpText': 'Lai tuvinātu, turi Ctrl un ritini',
    'CooperativeGesturesHandler.MacHelpText': 'Lai tuvinātu, turi ⌘ un ritini',
    'CooperativeGesturesHandler.MobileHelpText': 'Karti bīdi ar diviem pirkstiem',
  },
})
map.touchZoomRotate.disableRotation()
if (import.meta.env.DEV) Object.assign(window, { map })

const sunEl = document.createElement('div')
sunEl.className = 'sun'
sunEl.innerHTML = millstone()
new maplibregl.Marker({ element: sunEl }).setLngLat([MILL.lon, MILL.lat]).addTo(map)

const BALL: Record<PlanetId, number> = { merkurs: 12, venera: 17, zeme: 18, marss: 14, jupiters: 38, saturns: 32, urans: 25, neptuns: 25, plutons: 10 }
function ball(p: Planet, k = 1) {
  const d = BALL[p.id] * k
  if (p.id === 'saturns') return `<svg class="saturn" width="${d * 1.9}" height="${d}" viewBox="-19 -10 38 20" style="overflow:visible" aria-hidden="true"><ellipse rx="18" ry="5" fill="none" stroke="var(--coal)" stroke-width="2.4"/><circle r="9.4" fill="${p.color}" stroke="var(--coal)" stroke-width="1.3"/><path d="M-18 0a18 5 0 0 0 36 0" fill="none" stroke="var(--coal)" stroke-width="2.4"/></svg>`
  return `<span class="ball" style="--c:${p.color};width:${d}px;height:${d}px"></span>`
}
const pins = PLANETS.map((p) => {
  const el = document.createElement('button')
  el.type = 'button'
  el.className = 'pin'
  el.setAttribute('aria-label', p.name)
  el.style.setProperty('--r', `${BALL[p.id] / 2}px`)
  el.innerHTML = `${ball(p)}<i>${p.name}</i>`
  el.addEventListener('click', (e) => { e.stopPropagation(); choose(p.id) })
  const at = whereIs(p.body, start)
  return { p, el, at, marker: new maplibregl.Marker({ element: el }).setLngLat([at.lon, at.lat]).addTo(map) }
})

/** Tuvplānā saule ir dzirnavu ēkas platumā, tālplānā paliek redzama. Zīmes, kas uzgultu saulei, paslēpjas. */
function declutter() {
  const mpp = (40075016 * Math.cos((MILL.lat * Math.PI) / 180)) / (512 * 2 ** map.getZoom())
  const sun = Math.max(phone.matches ? 38 : 54, modelMetres(1392700) / mpp)
  sunEl.style.setProperty('--s', `${sun}px`)
  const c = map.project([MILL.lon, MILL.lat])
  const shown: { x: number; y: number }[] = []
  for (const pin of [...pins].reverse()) {
    const q = map.project([pin.at.lon, pin.at.lat])
    const hide = pin.p.id !== chosen && (Math.hypot(q.x - c.x, q.y - c.y) < sun / 2 + (phone.matches ? 6 : 14) || shown.some((s) => Math.abs(s.x - q.x) < 52 && Math.abs(s.y - q.y) < 30))
    if (!hide) shown.push(q)
    pin.el.classList.toggle('tight', hide)
  }
}
map.on('move', declutter)
declutter()

const padding = () => (phone.matches ? { top: 170, bottom: 290, left: 34, right: 34 } : { top: 70, bottom: 130, left: 70, right: 390 })
let wide = true
function showAll(duration = 1600) {
  wide = true
  $('zoom').textContent = 'Pie dzirnavām'
  const b = new maplibregl.LngLatBounds()
  rings.neptuns.forEach((q) => b.extend(q))
  map.fitBounds(b, { padding: padding(), duration: calm ? 0 : duration })
}
function showInner() {
  wide = false
  $('zoom').textContent = 'Visa sistēma'
  const b = new maplibregl.LngLatBounds()
  rings.marss.forEach((q) => b.extend(q))
  map.fitBounds(b, { padding: phone.matches ? padding() : { ...padding(), left: 480 }, duration: calm ? 0 : 1600 })
}
$('zoom').addEventListener('click', () => (wide ? showInner() : showAll()))

map.on('load', () => {
  for (const p of PLANETS) {
    map.addSource(`o-${p.id}`, { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: rings[p.id] } } })
    map.addLayer({ id: `o-${p.id}`, type: 'line', source: `o-${p.id}`, paint: { 'line-color': '#1d1a16', 'line-width': 1.8, 'line-opacity': 0.8, ...(p.id === 'plutons' ? { 'line-dasharray': [2, 3] } : {}) } })
  }
  // Pirmais skats: no dzirnavām ārā līdz Neptūnam.
  if (chosen) return
  if (calm) showAll(0)
  else setTimeout(() => { if (!chosen && wide) showAll(tune.intro) }, 900)
})
map.on('error', (e) => console.warn(e.error?.message))

/* ---------- saraksts un kartīte ---------- */
function drawRail() {
  const rail = $('rail')
  const log = readLog()
  if (!chosen) {
    rail.className = 'rail list'
    rail.innerHTML = pins.map(({ p, at }) => `<button class="row${log[p.id] ? ' got' : ''}" type="button" data-id="${p.id}">${ball(p, p.id === 'saturns' ? 0.62 : 0.8)}<b>${p.name}</b><small>${km(at.km)}</small></button>`).join('')
    return
  }
  const { p, at } = pins.find((x) => x.p.id === chosen)!
  const date = now()
  const stop = stopFor(p, date)
  const near = nearestPlace(at)
  const today = offset === 0
  const abroad = p.id === 'plutons'
  const dest = stop?.point
  rail.className = 'rail'
  rail.innerHTML = `<div class="card">
    <button class="back" type="button" aria-label="Aizvērt">✕</button>
    <h2>${p.name}</h2>
    <dl>
      <dt>${today ? 'Šodien' : day(date)}</dt><dd>${stop ? stop.ground : ''}${abroad ? `${stop ? ', ' : ''}Lietuvā` : ''}${!stop && !abroad ? `${num(at.lat, 4)}, ${num(at.lon, 4)}` : ''}</dd>
      ${near ? `<dt>Tuvumā</dt><dd>${esc(near.name)}, ${km(near.km)}</dd>` : ''}
      <dt>No dzirnavām</dt><dd>${km(at.km)}, gaismai ${span((at.km * 1000) / LIGHT_MS)}</dd>
      <dt>Izmērs</dt><dd>${size(modelMetres(p.diameterKm))}</dd>
      ${stop ? `<dt>Ceļš</dt><dd>${stop.metres < 30 ? 'tieši blakus' : `${metres(stop.metres)} no planētas`}${stop.road ? ` (${esc(stop.road)})` : ''}</dd>` : ''}
    </dl>
    ${today && dest ? `<div class="acts"><a class="btn" target="_blank" rel="noreferrer" href="https://www.google.com/maps/dir/?api=1&destination=${dest.lat},${dest.lon}">Braukt turp</a><button class="btn line" type="button" id="catch">Esmu klāt</button></div>` : ''}
    <p class="note" id="msg" role="status">${log[p.id] ? `Noķerts ${day(new Date(log[p.id]!))}.` : ''}</p>
  </div>`
  rail.querySelector('.back')!.addEventListener('click', () => choose(null))
  rail.querySelector('#catch')?.addEventListener('click', () => tryCatch(p, at, dest!))
}
$('rail').addEventListener('click', (e) => {
  const id = (e.target as HTMLElement).closest<HTMLElement>('.row')?.dataset.id
  if (id) choose(id as PlanetId)
})

function choose(id: PlanetId | null) {
  chosen = id
  pins.forEach((x) => x.el.classList.toggle('on', x.p.id === id))
  drawRail()
  if (id) {
    halt()
    const { at, p } = pins.find((x) => x.p.id === id)!
    const inner = at.km < 3
    map.stop()
    if (inner) {
      const b = new maplibregl.LngLatBounds([at.lon, at.lat], [at.lon, at.lat]).extend([MILL.lon, MILL.lat])
      map.fitBounds(b, { padding: phone.matches ? { top: 200, bottom: 480, left: 70, right: 70 } : { top: 130, bottom: 190, left: 480, right: 440 }, maxZoom: 15, duration: calm ? 0 : 2200 })
    } else map.flyTo({ center: [at.lon, at.lat], zoom: p.id === 'plutons' ? 11 : 12.4, offset: phone.matches ? [0, -150] : [-170, -10], duration: calm ? 0 : 2200, essential: false })
  } else showAll()
  declutter()
}

function locate(): Promise<GeolocationPosition> {
  return new Promise((ok, no) => {
    if (!navigator.geolocation) return no(new Error('none'))
    navigator.geolocation.getCurrentPosition(ok, no, { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 })
  })
}
const GEO_FAIL = 'Telefons neiedeva atrašanās vietu. Atļauj to pārlūka iestatījumos un mēģini vēlreiz.'

async function tryCatch(p: Planet, at: Point, stop: Point) {
  const msg = $('msg')
  msg.textContent = 'Meklēju tevi…'
  try {
    const { coords } = await locate()
    const me = { lat: coords.latitude, lon: coords.longitude }
    const m = Math.min(distanceKm(me, at), distanceKm(me, stop)) * 1000
    if (chosen !== p.id) return
    if (m - Math.min(coords.accuracy, 80) > CATCH_M) { msg.textContent = `Līdz planētai vēl ${metres(m)}.`; return }
    addLog(p.id, new Date())
    drawRail()
    drawStamps()
    $('msg').textContent = `Tu esi noķēris ${p.acc}. Zīmogs ir lapas apakšā.`
  } catch { msg.textContent = GEO_FAIL }
}

/* ---------- laiks ---------- */
function setDay(n: number, light = false) {
  offset = n
  const date = now()
  for (const pin of pins) {
    pin.at = whereIs(pin.p.body, date)
    pin.marker.setLngLat([pin.at.lon, pin.at.lat])
  }
  $('date').textContent = Math.round(n) === 0 ? `Šodien, ${day(date)}` : day(date)
  $<HTMLInputElement>('day').value = String(Math.round(n))
  declutter()
  if (!light) drawRail()
}
let raf = 0
let last = 0
let railAt = 0
function halt() {
  cancelAnimationFrame(raf)
  raf = 0
  $('play').textContent = 'Griezt laiku'
}
function tick(t: number) {
  const dt = Math.min(100, t - last)
  last = t
  const next = offset + (dt / 1000) * tune.speed
  if (next >= 730) { setDay(730); halt(); return }
  const redraw = t - railAt > 250
  if (redraw) railAt = t
  setDay(next, !redraw)
  raf = requestAnimationFrame(tick)
}
$('play').addEventListener('click', () => {
  if (raf) { halt(); setDay(Math.round(offset)); return }
  if (offset >= 730) offset = 0
  $('play').textContent = 'Apturēt'
  last = performance.now()
  raf = requestAnimationFrame(tick)
})
$('day').addEventListener('input', (e) => { halt(); setDay(Number((e.target as HTMLInputElement).value)) })
document.addEventListener('visibilitychange', () => { if (document.hidden && raf) halt() })

/* ---------- tava māja ---------- */
const FAR: NamedPlace[] = [
  ['Rīga', 56.9496, 24.1052, 3], ['Liepāja', 56.5047, 21.0108, 3], ['Ventspils', 57.3894, 21.5644, 3], ['Daugavpils', 55.8714, 26.5161, 3], ['Rēzekne', 56.5103, 27.3405, 3], ['Valmiera', 57.5411, 25.4275, 3], ['Jēkabpils', 56.499, 25.8574, 3], ['Ogre', 56.8162, 24.6143, 2], ['Jūrmala', 56.968, 23.7704, 3], ['Cēsis', 57.3119, 25.2746, 2], ['Kuldīga', 56.9677, 21.9615, 2], ['Talsi', 57.2446, 22.5866, 2], ['Tukums', 56.9669, 23.1531, 2], ['Saldus', 56.6636, 22.4881, 2], ['Sigulda', 57.1537, 24.8595, 2], ['Madona', 56.8533, 26.217, 2], ['Gulbene', 57.1777, 26.7529, 2], ['Alūksne', 57.4224, 27.0469, 2], ['Balvi', 57.1313, 27.2658, 2], ['Ludza', 56.5468, 27.7194, 2], ['Preiļi', 56.2944, 26.7246, 2], ['Līvāni', 56.3543, 26.1757, 2], ['Krāslava', 55.8951, 27.1688, 2], ['Aizkraukle', 56.6048, 25.2551, 2], ['Limbaži', 57.5129, 24.7194, 2], ['Salacgrīva', 57.7533, 24.3589, 2], ['Smiltene', 57.4244, 25.9016, 2], ['Valka', 57.7752, 26.0101, 2], ['Aizpute', 56.7211, 21.6017, 2], ['Kandava', 57.0358, 22.7747, 2],
]
const known = [...places, ...FAR.filter((f) => !places.some((q) => q[0] === f[0]))].sort((a, b) => b[3] - a[3])
const listed = new Set<string>()
$('places').innerHTML = known.filter((q) => (listed.has(q[0]) ? false : listed.add(q[0]))).map((q) => `<option value="${esc(q[0])}">`).join('')
const plain = (s: string) => s.trim().toLocaleLowerCase('lv').normalize('NFD').replace(/\p{M}/gu, '')

let home: maplibregl.Marker | null = null
function neighbourhood(au: number) {
  const order = PLANETS.map((p) => ({ p, km: distanceKm(MILL, whereIs(p.body, start)) / AU_KM }))
  if (au < order[0].km) return 'starp Sauli un Merkuru'
  for (let i = 1; i < 8; i++) if (au < order[i].km) return `starp ${order[i - 1].p.acc} un ${order[i].p.acc}`
  if (au < 55) return 'aiz Neptūna, Koipera joslā'
  if (au < 120) return 'tālu aiz Neptūna, kur vairs ir tikai Saules vējš'
  return 'starpzvaigžņu telpā, kur līdz šim tikuši tikai abi Voyager'
}
function showHome(point: Point, name: string, pin = true) {
  const d = distanceKm(MILL, point)
  const au = d / AU_KM
  const passes = PLANETS.filter((p) => p.id !== 'plutons').map((p) => ({ p, ...nextPass(p, point, start) }))
  const close = passes.filter((x) => x.km < Math.max(3, d * 0.12)).sort((a, b) => a.date.getTime() - b.date.getTime()).slice(0, 4)
  // Starp divām orbītām var nebūt neviena tuva gājiena; tad rāda abus kaimiņus, kad tie ir vistuvāk.
  const soon = close.length || au > 45 ? close : [...passes].sort((a, b) => a.km - b.km).slice(0, 2)
  const near = PLANETS.map((p) => ({ p, km: distanceKm(point, whereIs(p.body, start)) })).sort((a, b) => a.km - b.km)[0]
  $('result').innerHTML = `
    <p class="big">${esc(name)} ir ${neighbourhood(au)}</p>
    <p>Līdz Saulei ${km(d)}. Gaisma no dzirnavām līdz šejienei iet ${span((d * 1000) / LIGHT_MS)}. Šodien tuvākā planēta ir ${near.p.name}, ${km(near.km)}.</p>
    ${soon.length ? `<table><caption>${close.length ? 'Kad kāda paies garām' : 'Kad kaimiņi būs vistuvāk'}</caption>${soon.map((x) => `<tr><th scope="row">${x.p.name}</th><td>${day(x.date)}</td><td>${km(x.km)}</td></tr>`).join('')}</table>` : `<p>Tik tālu neviena planēta neatnāk. Pie tām būs jābrauc ciemos pašam.</p>`}`
  if (!pin) return
  home?.remove()
  const el = document.createElement('div')
  el.className = 'homepin'
  home = new maplibregl.Marker({ element: el }).setLngLat([point.lon, point.lat]).addTo(map)
}
$('homeform').addEventListener('submit', (e) => {
  e.preventDefault()
  const q = plain($<HTMLInputElement>('place').value)
  const hit = known.find((k) => plain(k[0]) === q) ?? known.find((k) => plain(k[0]).startsWith(q))
  if (hit) showHome({ lat: hit[1], lon: hit[2] }, hit[0])
  else $('result').innerHTML = '<p class="big">Tādas vietas sarakstā nav</p><p>Pamēģini tuvāko pilsētu vai lielāku ciemu, vai spied «Esmu šeit».</p>'
})
$('here').addEventListener('click', async () => {
  $('result').innerHTML = '<p>Meklēju tevi…</p>'
  try {
    const { coords } = await locate()
    showHome({ lat: coords.latitude, lon: coords.longitude }, 'Šī vieta')
  } catch { $('result').innerHTML = `<p>${GEO_FAIL}</p>` }
})

/* ---------- teksti un zīmogi ---------- */
function drawStamps() {
  const log = readLog()
  $('stamps').innerHTML = PLANETS.map((p, i) => `<div class="stamp${log[p.id] ? ' got' : ''}" style="--t:${((i * 37) % 21) - 10}deg"><span>${p.name}${log[p.id] ? `<small>${new Date(log[p.id]!).toLocaleDateString('lv-LV')}</small>` : ''}</span></div>`).join('')
}
const earthKm = whereIs(planet('zeme').body, start).km
$('lightms').textContent = num(LIGHT_MS, 2)
$('racefact').textContent = `Līdz Zemei šodien ir ${km(earthKm)}. Gaismai tas prasa ${clock((earthKm * 1000) / LIGHT_MS)}. Skriet vari jebkur, telefons skaita metrus.`
const facts: [string, string][] = [
  ['Saule', `${num(modelMetres(1392700), 1)} metri. Tā tieši ietilpst starp dzirnavu sienām, jo drupas ir 16 metrus platas.`],
  ['Zeme', `${size(modelMetres(12742))}, apmēram kā greipfrūts. Mēness ir ${size(modelMetres(3475))} liels un karājas ${num(modelMetres(384400), 1)} metrus tālāk.`],
  ['Jāņi', 'Zemes ceļš ir nolikts tā, lai 24. jūnijā tā būtu Vilces pilskalnā. No šīs vienas izvēles izriet visas pārējās vietas.'],
  ['Saturns', 'Pilnu apli tas veic 29 gados. 2032. gada jūlijā tas ies cauri Zaļeniekiem, 2035. gada decembrī būs Tērvetē.'],
  ['Plutons', 'Pašlaik ir emigrējis uz Lietuvu.'],
  ['Tuvākā zvaigzne', `Proksima šajā mērogā būtu ${num(Math.round(4.0175e13 / SCALE / 1000) * 1000)} kilometru tālu. Tas ir trīs ceturtdaļas ceļa līdz īstajam Mēnesim.`],
]
$('facts').innerHTML = facts.map(([h, t]) => `<div><h3>${h}</h3><p>${t}</p></div>`).join('')

setDay(0)
drawStamps()
const sample = known.find((q) => q[0] === 'Zaļenieki')
if (sample) showHome({ lat: sample[1], lon: sample[2] }, sample[0], false)

/* Izstrādes slīdņi: npm run dev, ?panelis */
if (import.meta.env.DEV && new URLSearchParams(location.search).has('panelis')) {
  const box = document.createElement('div')
  box.style.cssText = 'position:fixed;left:8px;top:50%;z-index:99;background:#fff;padding:10px;font:12px monospace'
  const add = (label: string, min: number, max: number, value: number, set: (n: number) => void) => {
    const l = document.createElement('label')
    l.style.display = 'block'
    const i = Object.assign(document.createElement('input'), { type: 'range', min: String(min), max: String(max), value: String(value) })
    const s = document.createElement('span')
    s.textContent = `${label} ${value}`
    i.addEventListener('input', () => { set(+i.value); s.textContent = `${label} ${i.value}` })
    l.append(s, document.createElement('br'), i)
    box.append(l)
  }
  add('ievads ms', 500, 12000, tune.intro, (n) => { tune.intro = n; map.jumpTo({ center: [MILL.lon, MILL.lat], zoom: 13.4 }); showAll(n) })
  add('akmens apgrieziens s', 5, 120, tune.spin, (n) => { tune.spin = n; sunEl.style.setProperty('--spin', `${n}s`) })
  add('dienas sekundē', 1, 120, tune.speed, (n) => { tune.speed = n })
  document.body.append(box)
}

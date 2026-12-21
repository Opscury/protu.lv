import './style.css'
import { $, clock, km, metres, num, span } from './format.ts'
import { Odometer } from './run.ts'
import { LIGHT_MS, PLANETS, planet, whereIs, type PlanetId } from './sky.ts'

const today = PLANETS.map((p) => ({ p, m: whereIs(p.body, new Date()).km * 1000 }))
const LIGHT_KMH = LIGHT_MS * 3.6
$('pace').textContent = clock(1000 / LIGHT_MS)
$('targets').insertAdjacentHTML('beforeend', today.filter((t) => t.p.id !== 'plutons').map((t) => `<label><input type="radio" name="t" value="${t.p.id}"${t.p.id === 'zeme' ? ' checked' : ''}><span><b>${t.p.name}</b>${km(t.m / 1000)}, gaisma ${span(t.m / LIGHT_MS)}</span></label>`).join(''))

let watch = 0
let timer = 0
let lock: WakeLockSentinel | null = null
let startAt = 0
let odo = new Odometer()
let goal = today[2]
let passed = new Set<PlanetId>()

const keepAwake = async () => { try { lock = await navigator.wakeLock?.request('screen') ?? null } catch { lock = null } }
document.addEventListener('visibilitychange', () => { if (watch && !document.hidden) void keepAwake() })

$('race').addEventListener('submit', (e) => {
  e.preventDefault()
  if (!navigator.geolocation) { $('racemsg').textContent = 'Šī ierīce nezina, kur tā atrodas. Atver lapu telefonā.'; return }
  const id = new FormData(e.target as HTMLFormElement).get('t') as PlanetId
  goal = today.find((t) => t.p.id === id)!
  odo = new Odometer()
  passed = new Set()
  startAt = 0
  $('done').hidden = true
  $('live').hidden = false
  $('lwho').textContent = 'Gaidu GPS signālu'
  $('lgap').textContent = '…'
  $('lnext').textContent = 'Sāksim, tiklīdz telefons tevi atradīs.'
  $('ltime').textContent = '0:00'
  $('ldist').textContent = '0 m'
  const inner = today.filter((t) => t.m <= goal.m && (goal.m < 3000 || t.m > goal.m * 0.1))
  $('track').innerHTML = inner.map((t) => `<span class="stop" style="left:${(t.m / goal.m) * 100}%"></span>`).join('') + '<span class="who light" id="wl" style="--x:0%">Gaisma</span><span class="who you" id="wy" style="--x:0%">Tu</span>'
  $('stop').focus()
  void keepAwake()
  watch = navigator.geolocation.watchPosition(
    (pos) => {
      const c = pos.coords
      if (!startAt) {
        if (c.accuracy > 35) return
        startAt = Date.now()
        navigator.vibrate?.(200)
        timer = window.setInterval(draw, 250)
      }
      odo.add({ lat: c.latitude, lon: c.longitude, accuracy: c.accuracy, time: pos.timestamp })
      draw()
    },
    (err) => {
      if (startAt && err.code !== err.PERMISSION_DENIED) return
      close()
      $('racemsg').textContent = 'Telefons neiedeva atrašanās vietu. Atļauj to pārlūka iestatījumos un mēģini vēlreiz.'
    },
    { enableHighAccuracy: true, maximumAge: 0, timeout: 60000 },
  )
})

function draw() {
  if (!startAt) return
  const sec = (Date.now() - startAt) / 1000
  const you = odo.metres
  const light = sec * LIGHT_MS
  const gap = you - light
  $('ltime').textContent = clock(sec)
  $('ldist').textContent = `${num(you)} no ${num(goal.m)} m`
  $('lwho').textContent = gap >= 0 ? 'Tu esi priekšā par' : 'Gaisma ir priekšā par'
  $('lgap').textContent = `${num(Math.abs(gap))} m`
  const next = today.find((t) => t.m > you)
  $('lnext').textContent = next ? `Līdz ${next.p.dat} vēl ${metres(next.m - you)}` : ''
  $('wl').style.setProperty('--x', `${Math.min(100, (light / goal.m) * 100)}%`)
  $('wy').style.setProperty('--x', `${Math.min(100, (you / goal.m) * 100)}%`)
  for (const t of today) if (you >= t.m && !passed.has(t.p.id)) { passed.add(t.p.id); navigator.vibrate?.([120, 80, 120]) }
  if (you >= goal.m) finish(sec, true)
}
function close() {
  navigator.geolocation.clearWatch(watch)
  clearInterval(timer)
  watch = 0
  void lock?.release()
  lock = null
  $('live').hidden = true
}
function finish(sec: number, arrived: boolean) {
  close()
  const m = arrived ? goal.m : odo.metres
  const c = m / sec / LIGHT_MS
  const box = $('done')
  box.hidden = false
  if (m < 100) {
    box.innerHTML = '<p class="big">Skrējiens beidzās pašā sākumā</p><p>Līdz 100 metriem ātrumu nerēķinām.</p>'
  } else {
    const diff = Math.abs(m / LIGHT_MS - sec)
    const head = c >= 1 ? 'Tu apsteidzi gaismu' : 'Gaisma bija ātrāka'
    const text = arrived
      ? `Līdz ${goal.p.dat} tu tiki ${span(sec)}, gaisma ${span(m / LIGHT_MS)} laikā. Starpība ${span(diff)}.`
      : `Tu noskrēji ${metres(m)} un kustējies ar ${num(c, 2)} no gaismas ātruma.`
    box.innerHTML = `<p class="big">${head}</p><p>${text}</p><button class="btn" type="button">Nosūtīt draugam</button>`
    box.querySelector('button')!.addEventListener('click', (e) => share(`${head}: ${num(c, 2)} no gaismas ātruma Zemgales Saules sistēmā. Pārbaudi sevi.`, e.currentTarget as HTMLButtonElement))
  }
  box.scrollIntoView({ block: 'center' })
}
$('stop').addEventListener('click', () => {
  if (!startAt) { close(); return }
  finish((Date.now() - startAt) / 1000, false)
})

async function share(text: string, button: HTMLButtonElement) {
  const url = `${location.origin}/skrien.html`
  try {
    if (navigator.share) await navigator.share({ text, url })
    else {
      await navigator.clipboard.writeText(`${text} ${url}`)
      const was = button.textContent
      button.textContent = 'Nokopēts'
      setTimeout(() => { button.textContent = was }, 1800)
    }
  } catch { /* atcelta dalīšanās */ }
}

/* Kalkulators */
const read = (id: string) => Number($<HTMLInputElement>(id).value.replace(',', '.'))
let calcText = ''
function calc() {
  const kmh = read('ckm') / (read('cmin') / 60)
  if (!(kmh > 0 && kmh < 2000)) { $('cx').textContent = '–'; $('ctext').textContent = 'Ieraksti kilometrus un minūtes.'; calcText = ''; return }
  const c = kmh / LIGHT_KMH
  const nep = (whereIs(planet('neptuns').body, new Date()).km / kmh) * 3600
  $('cx').textContent = `${num(c, 2)} c`
  const verdict = Math.abs(c - 1) < 0.02 ? 'Tieši gaismas ātrums' : c > 1 ? `Tu esi ${num(c, 2)} reizes ātrāks par gaismu` : `Tu kustētos ar ${num(c * 100)} % no gaismas ātruma`
  $('ctext').textContent = `${verdict}. Tādā tempā līdz Neptūnam tu tiktu ${span(Math.round(nep / 60) * 60)}.`
  calcText = `${verdict} Zemgales Saules sistēmā. Un tu?`.replace('Tu esi', 'Es esmu').replace('Tu kustētos', 'Es kustētos')
}
$('ckm').addEventListener('input', calc)
$('cmin').addEventListener('input', calc)
$('cshare').addEventListener('click', (e) => { if (calcText) void share(calcText, e.currentTarget as HTMLButtonElement) })
calc()

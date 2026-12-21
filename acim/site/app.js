import { Graudi, share, melt } from './graudi.js'
import { convert, GRAINS } from './parvert.js'

const C = 'https://commons.wikimedia.org/wiki/File:'
const WORKS = [
  { id: 'nave', c: ['#ffffff', '#1a2cff'], who: 'Janis Rozentāls', what: 'Nāve', year: 1897, src: 'Rozentals_Nave.jpg',
    text: 'Balti ģērbta sieviete ar sirpi rokā noliecas pār bērnu mātes klēpī.' },
  { id: 'cirks', c: ['#ffe94d', '#b0007c'], who: 'Jēkabs Kazaks', what: 'Cirks', year: 1918, src: 'Jēkabs_Kazaks_Circus.jpg',
    text: 'Divi cirka mākslinieki sarkanās smailcepurēs.' },
  { id: 'suns', c: ['#fff4e8', '#b3261a'], who: 'Janis Rozentāls', what: 'Suns', year: 1908, src: 'A_Dog_by_Janis_Rozentals,_1908.jpg',
    text: 'Melnbalts suns sēž un gaida. Melnās ausis šeit saplūst ar sienu, tāpēc skaties uz krūtīm un ķepām.' },
  { id: 'princese', c: ['#effff6', '#006b57'], who: 'Janis Rozentāls', what: 'Princese ar pērtiķi', year: 1913, src: 'Janis_Rozentāls_-_The_Princess_and_the_Monkey_-_Google_Art_Project.jpg',
    text: 'Princese garā sudrabotā tērpā, pie kājām viņai pērtiķis. To atrast ir grūtāk.' },
  { id: 'strelnieks', c: ['#f3ffd2', '#2f6b00'], who: 'Janis Rozentāls', what: 'Strēlnieks', year: 1915, src: 'Rozentals_Strelnieks.jpg',
    text: 'Vīrs izstieptā rokā tur loku. Šeit palikušas tikai līnijas un lapas.' },
  { id: 'udeni', c: ['#e8f4ff', '#6d1f5c'], who: 'Vilhelms Purvītis', what: 'Pavasara ūdeņi (Maestoso)', year: 1910, src: 'Vilhelms_Purvītis_-_Spring_Waters_(Maestoso)_-_Google_Art_Project.jpg',
    text: 'Bērzu mala un tās atspulgs palos. Pakāpies soli atpakaļ.' },
  { id: 'smiekli', c: ['#ffffff', '#e4002b'], who: 'Kārlis Padegs', what: 'Sarkanie smiekli', year: 1931, src: 'Kārlis_Padegs_-_Red_Laughter_-_Google_Art_Project.jpg',
    text: 'Seja, kas smejas pa visu sienu. Pēdējais vārds šajā zālē pieder Padegam.' },
]
const $ = (s, r = document) => r.querySelector(s)
const DEV = /[?&]panelis/.test(location.search)
const views = [] // everything that moves: { g, el, on() }
let opened = false
const track = (name, data) => window.umami?.track(name, data)

const seen = new IntersectionObserver((es) => {
  for (const e of es) {
    const v = views.find((q) => q.el === e.target)
    v.visible = e.isIntersecting
    if (e.isIntersecting) v.boot()
    pulse(v)
  }
}, { rootMargin: '15% 0px' })
const pulse = (v) => { if (!v.g) return; opened && v.visible && !document.hidden && !$('#photo').open ? v.g.start() : v.g.stop() }
const pulseAll = () => views.forEach(pulse)
document.addEventListener('visibilitychange', pulseAll)

const wide = () => innerWidth > 820
const cache = {}
const pair = (id, s) => (cache[id + s] ??= Promise.all(['a', 'b'].map((n) => share(`zale/${id}-${s}-${n}.png`))))

const sizes = fetch('zale/izmeri.json').then((r) => r.json())

/** Grains are whole device pixels, so each grid only fits some walls well. Take the one that fills the wall best. */
function pickSize(list, W, H, dpr) {
  let best = '0', top = -1
  for (const [s, [w, h]] of Object.entries(list)) {
    const cell = Math.floor(Math.min(W / w, H / h))
    if (cell / dpr < 1.3 && s !== '0') continue
    const area = cell * cell * w * h
    if (area >= top * 0.85) { top = Math.max(top, area); best = s } // finer grain wins unless the picture gets much smaller
  }
  return best
}

/** A picture from zale/. */
function hang(el, work, opt = {}) {
  const v = { el, boot() {
    if (v.g) return
    const g = (v.g = new Graudi(el, { colors: work.c, ...opt }))
    if (g.dead) return nogl(el)
    let shown
    g.watch(async () => {
      const roomy = opt.wall && wide()
      g.room = roomy ? 0.66 : 0.94
      g.align = roomy ? 0.92 : 0.5
      const dpr = devicePixelRatio || 1
      const [W, H] = [el.clientWidth * dpr * g.room, el.clientHeight * dpr * g.fill]
      const s = pickSize((await sizes)[work.id], W, H, dpr)
      if (s === shown) return
      shown = s
      try { g.load(...(await pair(work.id, s))) } catch { shown = null }
    })
  } }
  views.push(v)
  seen.observe(el)
  return v
}
function nogl(el) {
  const p = document.createElement('p')
  p.className = 'cols'
  p.textContent = 'Šis pārlūks neatbalsta WebGL2, tāpēc zāle te palika tumša. Pamēģini citā pārlūkā.'
  el.replaceWith(p)
}

/** An empty picture frame made of still grain. */
function emptyFrame() {
  const [w, h, t] = [230, 270, 13]
  const key = crypto.getRandomValues(new Uint8Array(w * h)).map((v) => v & 1)
  const b = key.map((v, i) => { const x = i % w, y = (i / w) | 0; return v ^ (x < t || y < t || x >= w - t || y >= h - t ? 1 : 0) })
  return [{ w, h, bits: key }, { w, h, bits: b }]
}

// the walls
const first = $('#nave')
const plate = (w) => `<h2>${w.what}</h2><p class="who">${w.who}, ${w.year}</p><p>${w.text}</p><button type="button" data-shot>Nobildēt</button>`
WORKS.slice(1).forEach((w) => {
  const s = document.createElement('section')
  s.className = 'wall'
  s.id = w.id
  s.innerHTML = `<canvas role="img"></canvas><div class="plate">${plate(w)}</div>`
  $('#works').append(s)
})
WORKS.forEach((w) => {
  const s = document.getElementById(w.id)
  s.style.setProperty('--deep', w.c[1])
  s.style.setProperty('--pale', '#fff')
  s.style.setProperty('--wall', melt(...w.c))
  const el = $('canvas', s)
  el.setAttribute('aria-label', `${w.who}, ${w.what}, ${w.year}. ${w.text}`)
  w.view = hang(el, w, { wall: true })
  const li = document.createElement('li')
  li.innerHTML = `<a href="${C + encodeURI(w.src)}">${w.who}, ${w.what}, ${w.year}</a>`
  $('#credits').append(li)
})

$('#open').addEventListener('click', () => {
  opened = true
  pulseAll()
  const w = WORKS[0]
  $('#intro').innerHTML = plate(w).replace('Nobildēt', 'Pamēģini nobildēt') + '<p class="small">Vai uztaisi ekrānuzņēmumu pa īstam. Tālāk uz leju ir vēl seši darbi.</p>'
  $('#intro button').focus({ preventScroll: true })
  track('acim-atvert')
})

// one frame, printed
document.addEventListener('click', (e) => {
  if (!e.target.closest('[data-shot]')) return
  if (!opened) { opened = true; pulseAll() }
  const w = WORKS.find((q) => q.id === e.target.closest('section').id)
  const g = w.view.g
  if (!g || g.dead) return
  g.draw()
  const c = document.createElement('canvas')
  const [gw, gh] = g.grid
  const n = Math.max(1, Math.round(900 / gw))
  const s = g.snapshot()
  c.width = gw
  c.height = gh
  const x = c.getContext('2d')
  const im = x.createImageData(gw, gh)
  const rgb = w.c.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)))
  s.forEach((b, i) => im.data.set([...rgb[b], 255], i * 4))
  x.putImageData(im, 0, 0)
  const big = document.createElement('canvas')
  big.width = gw * n
  big.height = gh * n
  const y = big.getContext('2d')
  y.imageSmoothingEnabled = false
  y.drawImage(c, 0, 0, big.width, big.height)
  $('#shot').src = big.toDataURL('image/png')
  const pct = (g.leak() * 100).toFixed(1).replace('.', ',')
  $('#photoP').textContent = `${w.who.split(' ')[1]} palika pie sienas. Sakritība starp šo kadru un gleznu: ${pct} %. Tik daudz sakrīt arī nejaušs troksnis.`
  document.documentElement.style.setProperty('--wall', melt(...w.c))
  $('#photo').showModal()
  pulseAll()
  track('acim-nobildet', { darbs: w.id })
})
$('#photo').addEventListener('close', pulseAll)

// slow it down
const dog = hang($('#demo'), WORKS[2], { fill: 1 })
$('#pace').addEventListener('input', (e) => {
  if (!opened) { opened = true; pulseAll() }
  const p = (e.target.value / 100) ** 2.2
  if (dog.g) { dog.g.pace = p; dog.g.life = p > 0.9 ? 2.5 : 0 }
  $('#paceOut').textContent = p === 0 ? 'Apturēts. Suņa nav.' : p === 1 ? 'Pilnā ātrumā' : `${Math.round(p * 100)} % ātruma`
})

// the visitor's own picture
const mine = { el: $('#mine'), boot() {
  if (this.g) return
  this.g = new Graudi(this.el, { colors: WORKS[0].c, fill: 1 })
  if (this.g.dead) return nogl(this.el)
  this.g.load(...emptyFrame())
  this.g.watch()
} }
views.push(mine)
seen.observe(mine.el)
let bmp
const redraw = () => {
  if (!bmp || !mine.g || mine.g.dead) return
  const dpr = devicePixelRatio || 1
  const [W, H] = [mine.el.clientWidth * dpr, mine.el.clientHeight * dpr]
  const grids = Object.fromEntries(Object.entries(GRAINS).map(([s, n]) => { const k = Math.sqrt(n / (bmp.width * bmp.height)); return [s, [bmp.width * k, bmp.height * k]] }))
  mine.g.load(...convert(bmp, { grains: GRAINS[pickSize(grids, W, H, dpr)], invert: $('#invert').checked, gamma: $('#gamma').value / 100 }))
}
async function take(file) {
  if (!file) return
  try {
    bmp = await createImageBitmap(file)
  } catch {
    $('#fileMsg').textContent = 'Šo failu neizdevās atvērt. Der JPG, PNG vai WebP.'
    return
  }
  $('#fileMsg').textContent = ''
  $('#ownCtl').hidden = false
  mine.boot()
  redraw()
  if (!opened) opened = true
  pulseAll()
  track('acim-savs')
}
$('#file').addEventListener('change', (e) => take(e.target.files[0]))
$('#mine').addEventListener('dragover', (e) => e.preventDefault())
$('#mine').addEventListener('drop', (e) => { e.preventDefault(); take(e.dataTransfer.files[0]) })
$('#gamma').addEventListener('input', () => { cancelAnimationFrame(redraw.t); redraw.t = requestAnimationFrame(redraw) })
$('#invert').addEventListener('change', redraw)
WORKS.forEach((w, i) => {
  const b = document.createElement('button')
  b.type = 'button'
  b.style.background = `linear-gradient(135deg,${w.c[0]} 50%,${w.c[1]} 50%)`
  b.style.boxShadow = 'inset 0 0 0 1px #0b0f3d55'
  b.setAttribute('aria-label', `Krāsas kā darbam «${w.what}»`)
  b.setAttribute('aria-pressed', i === 0)
  b.onclick = () => {
    for (const q of $('#pairs').children) q.setAttribute('aria-pressed', q === b)
    mine.g.colors = w.c
    mine.g.draw()
  }
  $('#pairs').append(b)
})

// the second room: an empty frame made of still grain
const second = $('#otra')
const sc = ['#fff6d8', '#7a4b00']
second.style.setProperty('--deep', sc[1])
second.style.setProperty('--wall', melt(...sc))
const frame = { el: $('#empty'), boot() {
  if (this.g) return
  const g = (this.g = new Graudi(this.el, { colors: sc, fill: 0.8, align: 0.5 }))
  if (g.dead) return nogl(this.el)
  g.load(...emptyFrame())
  g.watch(() => { g.align = wide() ? 0.82 : 0.5 })
} }
views.push(frame)
seen.observe(frame.el)

if (DEV) { window.views = views; import('./panelis.js').then((m) => m.default(views, WORKS)) }

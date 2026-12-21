import { h, pick, pieces, slug, draft, TYPES } from './common.js'
import qrcode from './lib/qrcode.mjs'

// Redaktors muzeja darbiniekam. Katrs labojums uzreiz nonāk melnrakstā (šajā pārlūkā) un priekšskatījumā;
// apmeklētāji to redz tikai pēc «Publicēt».
const root = document.getElementById('ed')
const KEY = `spele:${slug}:atslega`
let quest, live, dirty = false, open = 'spele', saveTimer

const lv = (v) => pick(v, 'lv')
const copy = (x) => JSON.parse(JSON.stringify(x))

function changed(redraw) {
  dirty = true
  clearTimeout(saveTimer)
  saveTimer = setTimeout(async () => { await draft.set(quest); refresh(); status() }, 500)
  if (redraw) draw()
}

// ---------- Lauki ----------
let uid = 0
function field(label, obj, key, { long, note, single } = {}) {
  const langs = single ? [null] : quest.langs
  if (!single && (typeof obj[key] !== 'object' || obj[key] == null)) obj[key] = { [quest.langs[0]]: obj[key] || '' }
  return h('div', { class: 'f' }, h('span', { class: 'f-l' }, label), note && h('small', {}, note),
    h('div', { class: langs.length > 1 ? 'two' : '' }, langs.map((l) => {
      const id = `f${uid++}`
      const el = h(long ? 'textarea' : 'input', { id, rows: long ? 4 : null, value: (l ? obj[key][l] : obj[key]) ?? '', 'aria-label': `${label}${l ? ` (${l.toUpperCase()})` : ''}`,
        oninput: () => { if (l) obj[key][l] = el.value; else obj[key] = el.value; changed() } })
      return h('div', { class: 'f-in' }, l && langs.length > 1 && h('b', { 'aria-hidden': 'true' }, l.toUpperCase()), el)
    })))
}

async function shrink(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k)
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
  const webp = c.toDataURL('image/webp', 0.82)
  return { src: webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/jpeg', 0.85), width: c.width, height: c.height }
}

function image(label, get, set, extra) {
  const cur = get()
  const input = h('input', { type: 'file', accept: 'image/*', 'aria-label': `${label}: izvēlēties attēlu`, onchange: async () => {
    if (!input.files[0]) return
    try { const im = await shrink(input.files[0]); set({ ...(get() || {}), src: im.src }, im); changed(true) } catch { alertBox('Šo failu neizdevās atvērt. Der JPG, PNG un WebP attēli.') }
  } })
  return h('div', { class: 'f img' }, h('span', { class: 'f-l' }, label),
    h('div', { class: 'img-row' }, cur?.src ? h('img', { src: cur.src, alt: '' }) : h('span', { class: 'none' }, 'Nav attēla'),
      h('div', {}, h('label', { class: 'btn' }, cur?.src ? 'Nomainīt attēlu' : 'Pievienot attēlu', input),
        extra !== 'must' && cur?.src && h('button', { class: 'btn plain', onclick: () => { set(null); changed(true) } }, 'Noņemt'))),
    cur?.src && field('Attēla apraksts', cur, 'alt', { note: 'Ko redz attēlā. To nolasa ekrāna lasītājs neredzīgiem apmeklētājiem.' }))
}

function mapPoint(label, get, set, radius) {
  if (!quest.map?.image) return null
  const p = get()
  const dot = h('span', { class: radius ? 'dot area' : 'dot' })
  const place = (q) => { dot.hidden = !q; if (q) dot.style.cssText = `left:${q.x}%;top:${q.y}%;${radius ? `width:${q.r * 2}%;` : ''}` }
  place(p)
  return h('div', { class: 'f' }, h('span', { class: 'f-l' }, label), h('small', {}, 'Nospiediet uz vietas kartē.'),
    h('div', { class: 'mini', onclick: (e) => {
      const r = e.currentTarget.getBoundingClientRect(), one = (n) => Math.round(n * 10) / 10
      const q = { ...(get() || (radius ? { r: 7 } : {})), x: one(((e.clientX - r.left) / r.width) * 100), y: one(((e.clientY - r.top) / r.height) * 100) }
      set(q); place(q); changed()
    } }, h('img', { src: quest.map.image, alt: '' }), dot),
    radius && h('label', { class: 'range' }, 'Cik precīzi jātrāpa', h('input', { type: 'range', min: 2, max: 20, step: 0.5, value: p?.r || 7, oninput: (e) => { const q = { ...(get() || { x: 50, y: 50 }), r: +e.target.value }; set(q); place(q); changed() } })))
}

// ---------- Sadaļas ----------
const sections = {
  spele: () => h('section', {}, h('h2', {}, 'Spēle'),
    field('Nosaukums', quest, 'title'), field('Ievads', quest, 'intro', { long: true }),
    h('div', { class: 'f' }, h('label', {}, h('span', { class: 'f-l' }, 'Cik minūšu aizņem'), h('input', { type: 'number', min: 1, max: 300, value: quest.minutes || 10, oninput: (e) => { quest.minutes = +e.target.value; changed() } }))),
    h('div', { class: 'f' }, h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: quest.langs.length > 1, onchange: (e) => { quest.langs = e.target.checked ? ['lv', 'en'] : ['lv']; changed(true) } }), 'Spēle ir arī angliski')),
    image('Varonis noslēgumā', () => (quest.hero ? { src: quest.hero, alt: quest.heroAlt } : null), (v) => { quest.hero = v?.src || ''; if (v?.alt) quest.heroAlt = v.alt })),
  vards: () => {
    const warn = quest.langs.filter((l) => [...(quest.word[l] || '').replace(/\s/g, '')].length < quest.tasks.length)
    return h('section', {}, h('h2', {}, 'Atslēgas vārds un noslēgums'),
      field('Atslēgas vārds', quest, 'word', { note: `Burtus pa uzdevumiem sadala spēle pati. Vārdā vajag vismaz ${quest.tasks.length} burtus, jo ir ${quest.tasks.length} uzdevumi.` }),
      warn.length > 0 && h('p', { class: 'warn' }, `Vārds ir par īsu (${warn.join(', ').toUpperCase()}).`),
      field('Jautājums pirms vārda salikšanas', quest.finale, 'question'), field('Noslēguma virsraksts', quest.finale, 'title'), field('Noslēguma teksts', quest.finale, 'text', { long: true }),
      field('Saite noslēgumā: teksts', (quest.finale.link ??= { url: '', label: {} }), 'label', { note: 'Piemēram, nākamais pasākums vai muzeja lapa. Var atstāt tukšu.' }), field('Saite noslēgumā: adrese', quest.finale.link, 'url', { single: true }))
  },
  karte: () => h('section', {}, h('h2', {}, 'Karte'), h('p', { class: 'help' }, 'Der jebkurš attēls: pilsētas karte, parka shēma vai stāva plāns.'),
    image('Kartes attēls', () => (quest.map ? { src: quest.map.image, alt: quest.map.alt } : null), (v, im) => {
      if (!v) { quest.map = null; return }
      quest.map = { ...(quest.map || {}), image: v.src, alt: v.alt || { lv: 'Karte' } }
      if (im) { quest.map.width = im.width; quest.map.height = im.height; delete quest.map.bbox; quest.map.credit = { lv: '' } }
    }), quest.map && field('Kartes autors', quest.map, 'credit')),
  avoti: () => h('section', {}, h('h2', {}, 'Avoti un attēlu autori'),
    (quest.credits ??= []).map((c, i) => h('fieldset', {}, field('Teksts', c, 'text'), field('Saite', c, 'url', { single: true }), field('Licences saite', c, 'license', { single: true }),
      h('button', { class: 'btn plain', onclick: () => { quest.credits.splice(i, 1); changed(true) } }, 'Dzēst'))),
    h('button', { class: 'btn', onclick: () => { quest.credits.push({ text: { lv: '' }, url: '' }); changed(true) } }, 'Pievienot avotu')),
}

const options = (t, withImage) => h('div', { class: 'f' }, h('span', { class: 'f-l' }, 'Atbilžu varianti'), h('small', {}, 'Atzīmējiet pareizo.'),
  t.options.map((o, k) => h('fieldset', {},
    h('label', { class: 'check' }, h('input', { type: 'radio', name: `r-${t.id}`, checked: !!o.right, onchange: () => { t.options.forEach((x, j) => { if (j === k) x.right = true; else delete x.right }); changed() } }), `${k + 1}. variants ir pareizais`),
    withImage ? image(`${k + 1}. attēls`, () => o, (v) => Object.assign(o, v || { src: '' }), 'must') : field('Teksts', o, 'label'),
    t.options.length > 2 && h('button', { class: 'btn plain', onclick: () => { t.options.splice(k, 1); changed(true) } }, 'Dzēst variantu'))),
  t.options.length < 6 && h('button', { class: 'btn', onclick: () => { t.options.push(withImage ? { src: '', alt: { lv: '' } } : { label: { lv: '' } }); changed(true) } }, 'Pievienot variantu'))

const byType = {
  answer: (t) => [field('Pareizās atbildes', t, 'answers', { note: 'Ja der vairākas, atdaliet ar semikolu. Lielos burtus un garumzīmes spēle neņem vērā.' }),
    h('label', { class: 'check f' }, h('input', { type: 'checkbox', checked: !!t.numeric, onchange: (e) => { t.numeric = e.target.checked; changed() } }), 'Atbilde ir skaitlis (telefonā atvērsies ciparu tastatūra)')],
  pick: (t) => options(t, true),
  compare: (t) => [image('Attēls: toreiz', () => t.then, (v) => { t.then = v }, 'must'), image('Attēls: tagad', () => t.now, (v) => { t.now = v }, 'must'), options(t, false)],
  code: (t) => [field('Kods uz zīmes', t, 'code', { note: 'Īss vārds vai skaitlis. To pašu kodu satur QR.' }), sign(t)],
  map: (t) => [mapPoint('Pareizā vieta', () => t.target, (v) => { t.target = v }, true),
    field('Platums (GPS)', (t.gps ??= { lat: '', lon: '' }), 'lat', { single: true, note: 'Ja ieraksta koordinātas, spēlētājs var arī aiziet uz vietu un nospiest «Esmu tur klāt».' }), field('Garums (GPS)', t.gps, 'lon', { single: true })],
}

function sign(t) {
  const code = lv(t.code).split(/[;,\n]/)[0].trim()
  if (!code) return h('p', { class: 'warn' }, 'Ierakstiet kodu, un šeit parādīsies QR zīme drukāšanai.')
  const q = qrcode(0, 'M'); q.addData(`${location.origin}/${slug}/?k=${encodeURIComponent(code)}`); q.make()
  const src = `data:image/svg+xml,${encodeURIComponent(q.createSvgTag({ cellSize: 8, margin: 16, scalable: true }))}`
  return h('div', { class: 'f sign' }, h('img', { src, alt: `QR kods ${code}` }), h('div', {}, h('b', {}, code), h('small', {}, 'Nodrukājiet un nolieciet pie eksponāta. Kodu var skenēt ar parasto telefona kameru vai ierakstīt.'),
    h('button', { class: 'btn', onclick: () => {
      const p = h('div', { class: 'print' }, h('h1', {}, lv(quest.title)), h('img', { src, alt: '' }), h('p', {}, code))
      document.body.append(p); addEventListener('afterprint', () => p.remove(), { once: true }); print()
    } }, 'Drukāt zīmi')))
}

function taskForm(t) {
  const i = quest.tasks.indexOf(t)
  const move = (d) => { quest.tasks.splice(i, 1); quest.tasks.splice(i + d, 0, t); changed(true) }
  return h('section', {}, h('h2', {}, `${i + 1}. uzdevums`),
    h('div', { class: 'f' }, h('label', {}, h('span', { class: 'f-l' }, 'Uzdevuma veids'), h('select', { onchange: (e) => {
      t.type = e.target.value
      if (t.type === 'pick' && !t.options?.[0]?.src) t.options = [{ src: '', alt: { lv: '' }, right: true }, { src: '', alt: { lv: '' } }]
      if (t.type === 'compare') { t.then ??= { src: '' }; t.now ??= { src: '' }; if (!t.options?.[0]?.label) t.options = [{ label: { lv: '' }, right: true }, { label: { lv: '' } }] }
      if (t.type === 'map') t.target ??= { x: 50, y: 50, r: 7 }
      changed(true)
    } }, Object.entries(TYPES).map(([k, v]) => { const o = h('option', { value: k }, v); o.selected = k === t.type; return o })))),
    field('Virsraksts', t, 'title'), field('Vieta', t, 'where'), t.type !== 'compare' && image('Attēls', () => t.photo, (v) => { t.photo = v }),
    field('Teksts pirms jautājuma', t, 'text', { long: true }), field('Jautājums', t, 'question'),
    byType[t.type](t),
    h('div', { class: 'f' }, h('span', { class: 'f-l' }, 'Mājieni'), h('small', {}, 'Pirmais var būt vispārīgs, otrais konkrētāks. Pēc pēdējā spēlētājs var apskatīt atbildi, tāpēc neviens neiestrēgst.')),
    (t.hints ??= []).map((_, k) => field(`${k + 1}. mājiens`, t.hints, k)),
    h('div', { class: 'btns' }, t.hints.length < 3 && h('button', { class: 'btn', onclick: () => { t.hints.push({ lv: '' }); changed(true) } }, 'Pievienot mājienu'), t.hints.length > 0 && h('button', { class: 'btn plain', onclick: () => { t.hints.pop(); changed(true) } }, 'Dzēst pēdējo')),
    field('Atbilde pilnā teikumā vai vārdā', t, 'answerText', { note: 'Pēc izvēles. Ja tukšs, spēle parāda pareizo atbildi, ja tai ir teksts.' }),
    field('Fakts pēc atrisināšanas', t, 'fact', { long: true, note: 'Ko spēlētājs uzzina kā balvu.' }),
    mapPoint('Numurs kartē', () => t.place, (v) => { t.place = v }),
    h('div', { class: 'btns end' }, i > 0 && h('button', { class: 'btn', onclick: () => move(-1) }, 'Pārcelt augstāk'), i < quest.tasks.length - 1 && h('button', { class: 'btn', onclick: () => move(1) }, 'Pārcelt zemāk'),
      quest.tasks.length > 1 && h('button', { class: 'btn plain', onclick: () => confirmBox(`Dzēst uzdevumu «${lv(t.title)}»?`, 'Dzēst uzdevumu', () => { quest.tasks.splice(i, 1); open = 'spele'; changed(true) }) }, 'Dzēst uzdevumu')))
}

// ---------- Pārbaude pirms publicēšanas ----------
function problems() {
  const out = []
  const need = (v, what) => { for (const l of quest.langs) if (!(typeof v === 'object' && v ? v[l] : v)) out.push(`${what} (${l.toUpperCase()})`) }
  need(quest.title, 'Nav nosaukuma'); need(quest.word, 'Nav atslēgas vārda')
  for (const l of quest.langs) if (quest.word?.[l] && pieces(quest.word[l], quest.tasks.length).parts.some((p) => !p)) out.push(`Atslēgas vārds ir par īsu (${l.toUpperCase()})`)
  quest.tasks.forEach((t, i) => {
    const n = `${i + 1}. uzdevums`
    need(t.title, `${n}: nav virsraksta`); need(t.question, `${n}: nav jautājuma`)
    if (t.type === 'answer') need(t.answers, `${n}: nav atbildes`)
    if (t.type === 'code') need(t.code, `${n}: nav koda`)
    if (t.options && (t.type === 'pick' || t.type === 'compare') && !t.options.some((o) => o.right)) out.push(`${n}: nav atzīmēts pareizais variants`)
    if (t.type === 'pick' && t.options.some((o) => !o.src)) out.push(`${n}: kādam variantam trūkst attēla`)
    if (t.type === 'compare' && (!t.then?.src || !t.now?.src)) out.push(`${n}: vajag abus attēlus`)
    if (t.type === 'map' && !quest.map) out.push(`${n}: spēlei nav kartes`)
  })
  return out
}

// ---------- Publicēšana ----------
const alertBox = (text, extra) => { const d = h('dialog', { onclose: () => d.remove() }, h('p', {}, text), extra, h('button', { class: 'btn', onclick: () => d.close() }, 'Labi')); document.body.append(d); d.showModal() }
const confirmBox = (text, yes, fn) => { const d = h('dialog', { onclose: () => d.remove() }, h('p', {}, text), h('div', { class: 'btns' }, h('button', { class: 'btn main', onclick: () => { d.close(); fn() } }, yes), h('button', { class: 'btn', onclick: () => d.close() }, 'Atcelt'))); document.body.append(d); d.showModal() }

function publish() {
  const bad = problems()
  if (bad.length) return alertBox('Pirms publicēšanas vēl jāaizpilda:', h('ul', {}, bad.map((b) => h('li', {}, b))))
  const key = h('input', { type: 'password', autocomplete: 'current-password', value: localStorage.getItem(KEY) || '', 'aria-label': 'Redaktora parole' })
  const msg = h('p', { role: 'status' })
  const send = h('button', { class: 'btn main', onclick: async () => {
    send.disabled = true; msg.textContent = 'Publicēju…'
    try {
      const r = await fetch(`/api/${slug}/quest`, { method: 'PUT', headers: { 'X-Key': key.value, 'Content-Type': 'application/json' }, body: JSON.stringify(quest) })
      if (r.status === 403) { msg.textContent = 'Parole neder.'; send.disabled = false; return }
      if (!r.ok) throw new Error(String(r.status))
      localStorage.setItem(KEY, key.value)
      quest = await r.json(); live = copy(quest); dirty = false; await draft.clear()
      d.close(); draw(); refresh(); alertBox('Publicēts. Apmeklētāji jauno versiju redz uzreiz, iepriekšējā ir saglabāta.')
    } catch { msg.textContent = 'Neizdevās publicēt. Labojumi ir saglabāti melnrakstā, mēģiniet vēlreiz pēc brīža.'; send.disabled = false }
  } }, 'Publicēt')
  const d = h('dialog', { onclose: () => d.remove() }, h('label', {}, 'Redaktora parole', key), msg, h('div', { class: 'btns' }, send, h('button', { class: 'btn', onclick: () => d.close() }, 'Atcelt')))
  document.body.append(d); d.showModal()
}

async function stats() {
  const key = localStorage.getItem(KEY)
  if (!key) return alertBox('Skaitu var redzēt pēc pirmās publicēšanas ar paroli.')
  try {
    const r = await fetch(`/api/${slug}/stats`, { headers: { 'X-Key': key } })
    if (!r.ok) throw 0
    const days = Object.entries(await r.json()).sort().reverse()
    const sum = (k) => days.reduce((a, [, v]) => a + (v[k] || 0), 0)
    alertBox(`Kopā sākta ${sum('start')} reizes, pabeigta ${sum('finish')}.`, h('table', {}, h('tr', {}, ['Diena', 'Sākta', 'Pabeigta'].map((x) => h('th', {}, x))), days.slice(0, 31).map(([d, v]) => h('tr', {}, h('td', {}, d.split('-').reverse().map(Number).join('.')), h('td', {}, v.start || 0), h('td', {}, v.finish || 0)))))
  } catch { alertBox('Skaitu neizdevās ielādēt.') }
}

function download() {
  const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(quest, null, 1)], { type: 'application/json' })), download: `${slug}-quest.json` })
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}

// ---------- Ekrāns ----------
const frame = h('iframe', { title: 'Spēles priekšskatījums' })
function refresh() {
  const t = quest.tasks.find((x) => x.id === open)
  const at = t ? t.id : open === 'karte' ? 'karte' : ''
  frame.src = `./?melnraksts=${Date.now()}${at && `#${at}`}` // tukšs «#» patītu visu redaktoru uz leju
}
const st = h('p', { class: 'state', role: 'status' })
function status() { st.textContent = dirty ? 'Labojumi saglabāti šajā pārlūkā.' : 'Redzat to pašu, ko apmeklētāji.' }

function draw() {
  const item = (id, text, sub) => h('button', { class: open === id ? 'nav on' : 'nav', 'aria-current': open === id ? 'true' : null, onclick: () => { open = id; draw(); refresh(); scrollTo(0, 0) } }, text, sub && h('small', {}, sub))
  const t = quest.tasks.find((x) => x.id === open)
  const top = root.querySelector('.form')?.scrollTop
  root.replaceChildren(
    h('header', { class: 'top' }, h('strong', {}, lv(quest.title)), st,
      h('div', { class: 'btns' }, h('button', { class: 'btn', onclick: download }, 'Lejupielādēt'),
        dirty && h('button', { class: 'btn', onclick: () => confirmBox('Atmest visus labojumus?', 'Atmest labojumus', async () => { await draft.clear(); quest = copy(live); dirty = false; open = 'spele'; draw(); refresh() }) }, 'Atmest labojumus'),
        !quest.sample && h('button', { class: 'btn', onclick: stats }, 'Spēļu skaits'),
        !quest.sample && h('button', { class: 'btn main', onclick: publish }, 'Publicēt'))),
    quest.sample && h('p', { class: 'note' }, 'Šis ir paraugs, tāpēc droši mainiet jebko. Labojumus redzat tikai jūs šajā pārlūkā. Īstā spēlē šeit ir poga «Publicēt».'),
    h('div', { class: 'cols' },
      h('nav', { 'aria-label': 'Sadaļas' }, item('spele', 'Spēle'),
        quest.tasks.map((x, i) => item(x.id, `${i + 1}. ${lv(x.title) || 'Bez virsraksta'}`, TYPES[x.type])),
        h('button', { class: 'btn', onclick: () => {
          const id = `u${Date.now().toString(36)}`
          quest.tasks.push({ id, type: 'answer', title: { lv: '' }, where: { lv: '' }, text: { lv: '' }, question: { lv: '' }, answers: { lv: '' }, hints: [{ lv: '' }], fact: { lv: '' } })
          open = id; changed(true)
        } }, 'Pievienot uzdevumu'),
        item('vards', 'Vārds un noslēgums'), item('karte', 'Karte'), item('avoti', 'Avoti')),
      h('div', { class: 'form' }, t ? taskForm(t) : sections[open]()),
      h('aside', {}, h('div', { class: 'phone' }, frame), h('button', { class: 'btn plain', onclick: () => { localStorage.removeItem(`spele:${slug}:melnraksts`); refresh() } }, 'Spēlēt priekšskatījumu no sākuma'))))
  const f = root.querySelector('.form'); if (top) f.scrollTop = top
  status()
}

live = await (await fetch('quest.json', { cache: 'no-cache' })).json()
const saved = await draft.get().catch(() => null)
quest = saved || copy(live); dirty = !!saved
quest.langs ??= ['lv']
draw(); refresh()

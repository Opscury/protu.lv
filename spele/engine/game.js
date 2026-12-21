import { h, pick, isRight, norm, pieces, slug, draft } from './common.js'
import { UI } from './strings.js'
import { hoof, shield, SHIELD } from './art.js'
import { diploma } from './diploma.js'

const params = new URLSearchParams(location.search)
const PREVIEW = params.has('melnraksts')
const KEY = `spele:${slug}${PREVIEW ? ':melnraksts' : ''}`
const app = document.getElementById('app')
const say = (t) => { document.getElementById('say').textContent = t }

let quest, lang, state, split, cached = false
let cleanup = () => {}

const store = {
  read() { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } },
  write() { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* privātais režīms: spēle iet, tikai neatceras */ } },
}
const fresh = () => ({ started: false, tasks: {}, finished: false, lang, team: '' })
const ts = (id) => (state.tasks[id] ??= { hints: 0, misses: 0, done: '' })
const L = (v) => pick(v, lang)
const u = () => UI[lang]
const doneCount = () => quest.tasks.filter((t) => state.tasks[t.id]?.done).length
const letterOf = (i) => { const p = split(); return p.parts[p.order[i]] }

// ---------- Skaitītājs: tikai «sākta» un «pabeigta» reize dienā, bez identifikatoriem ----------
function count(what) {
  if (PREVIEW) return
  const q = JSON.parse(localStorage.getItem(`${KEY}:skaits`) || '[]')
  q.push(what)
  try { localStorage.setItem(`${KEY}:skaits`, JSON.stringify(q)) } catch { /* skaits nav svarīgāks par spēli */ }
  flush()
}
let flushing = false
async function flush() {
  if (PREVIEW || flushing || !navigator.onLine) return
  flushing = true
  try {
    for (;;) {
      const q = JSON.parse(localStorage.getItem(`${KEY}:skaits`) || '[]')
      if (!q.length) break
      const r = await fetch(`/api/${slug}/${q[0]}`, { method: 'POST', keepalive: true })
      if (!r.ok && r.status >= 500) break
      localStorage.setItem(`${KEY}:skaits`, JSON.stringify(q.slice(1)))
    }
  } catch { /* paliek rindā līdz nākamajai reizei ar internetu */ }
  flushing = false
}
addEventListener('online', flush)

// ---------- Ekrāni ----------
function show(...nodes) {
  cleanup(); cleanup = () => {}
  app.replaceChildren(...nodes.flat().filter(Boolean))
  scrollTo(0, 0)
  if (!PREVIEW) app.querySelector('h1')?.focus({ preventScroll: true }) // redaktorā fokuss paliek laukā, ko raksta
}
const title = (text, cls) => h('h1', { tabindex: '-1', class: cls }, text)
const go = (hash) => { if (location.hash === hash) route(); else location.hash = hash }

function langButton() {
  if ((quest.langs || ['lv']).length < 2) return null
  return h('button', { class: 'lang', 'aria-label': u().otherLabel, onclick: () => {
    lang = state.lang = lang === 'lv' ? 'en' : 'lv'
    store.write(); document.documentElement.lang = lang; document.title = L(quest.title); route()
  } }, u().other)
}
const bar = (left) => h('div', { class: 'bar' }, left || h('span'), langButton())
const backButton = () => h('button', { class: 'back', onclick: () => go('#karte') }, h('span', { 'aria-hidden': 'true' }, '←'), ' ', u().back)

const heroFigure = (cls) => h('div', { class: `crest ${cls}` }, shield(), quest.hero && h('img', { src: quest.hero, alt: cls.includes('home') ? L(quest.heroAlt) : '' }))

function start() {
  const n = quest.tasks.length
  show(h('main', { class: 'start' },
    h('div', { class: 'start-top' },
      bar(quest.sample && h('span', { class: 'tag' }, u().sample)),
      h('div', { class: 'crest empty' }, shield(), h('div', { class: 'trail' }, [0, 1, 2, 3, 4].map(() => hoof()))),
    ),
    h('div', { class: 'start-body' },
      title(L(quest.title)),
      h('p', { class: 'lead' }, L(quest.intro)),
      h('button', { class: 'go', onclick: () => {
        if (!state.started) { state.started = true; store.write(); count('start') }
        go('#karte')
      } }, state.started ? u().resume : u().start),
      h('p', { class: 'small' }, u().meta(n, quest.minutes || n * 3)),
      h('p', { class: 'small ready', id: 'ready', hidden: !cached }, u().offline),
      quest.sample && h('aside', { class: 'about' }, h('p', {}, L(quest.sample)), h('a', { href: 'redaktors.html' }, u().editor)),
      creditsBlock(),
    )))
}

const slots = () => h('div', { class: 'slots', role: 'img', 'aria-label': u().progress(doneCount(), quest.tasks.length) },
  quest.tasks.map((t, i) => h('span', { class: state.tasks[t.id]?.done ? 'slot on' : 'slot' }, state.tasks[t.id]?.done ? letterOf(i) : hoof())))

function hub() {
  const all = doneCount() === quest.tasks.length
  show(h('main', { class: 'hub' },
    bar(h('button', { class: 'back', onclick: () => go('') }, L(quest.title))),
    h('div', { class: 'hub-head' },
      title(all ? u().toFinale : u().progress(doneCount(), quest.tasks.length)),
      slots(),
      all && h('button', { class: 'go', onclick: () => go('#vards') }, state.finished ? L(quest.finale.title) : u().toFinale),
    ),
    quest.map && mapView(quest.tasks.map((t, i) => t.place && marker(t, i))),
    h('section', { class: 'list', 'aria-label': u().tasks },
      !all && h('p', { class: 'small' }, u().order),
      h('ol', {}, quest.tasks.map((t, i) => {
        const done = state.tasks[t.id]?.done
        return h('li', {}, h('a', { href: `#${t.id}`, class: done ? 'row done' : 'row' },
          h('span', { class: 'num' }, done ? letterOf(i) : i + 1),
          h('span', { class: 'row-text' }, h('strong', {}, L(t.title)), h('span', {}, done ? u().done : L(t.where))),
        ))
      })),
    ),
  ))
}

const pos = (p) => `left:${p.x}%;top:${p.y}%`
function marker(t, i) {
  const done = state.tasks[t.id]?.done
  return h('a', { class: done ? 'mark done' : 'mark', href: `#${t.id}`, style: pos(t.place), 'aria-label': `${i + 1}. ${L(t.title)}${done ? `, ${u().done}` : ''}` }, done ? letterOf(i) : i + 1)
}
function mapView(kids, props = {}) {
  return h('figure', { class: 'map' },
    h('div', { class: 'map-in', ...props }, h('img', { src: quest.map.image, alt: L(quest.map.alt), width: quest.map.width, height: quest.map.height, draggable: 'false' }), kids),
    quest.map.credit && h('figcaption', {}, L(quest.map.credit)))
}

function photo(p, cls = '') {
  if (!p?.src) return null
  const open = () => {
    const img = h('img', { src: p.src, alt: L(p.alt) })
    const d = h('dialog', { class: 'zoom', onclose: () => d.remove() },
      h('button', { class: 'zoom-x', onclick: () => d.close() }, u().close),
      h('div', { class: 'zoom-in', onclick: (e) => {
        const box = e.currentTarget, r = img.getBoundingClientRect()
        const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height
        box.classList.toggle('big')
        box.scrollTo(fx * box.scrollWidth - box.clientWidth / 2, fy * box.scrollHeight - box.clientHeight / 2)
      } }, img))
    document.body.append(d); d.showModal()
  }
  return h('button', { class: `photo ${cls}`, 'aria-label': `${u().zoom}: ${L(p.alt)}`, onclick: open }, h('img', { src: p.src, alt: L(p.alt) }))
}

// ---------- Uzdevums ----------
function task(t, i, given) {
  const s = ts(t.id)
  if (s.done) return solved(t, i)
  const msg = h('p', { class: 'msg', role: 'status' })
  const tell = (text, bad) => { msg.textContent = text; msg.classList.toggle('bad', !!bad); if (bad) { msg.classList.remove('shake'); void msg.offsetWidth; msg.classList.add('shake') } }
  const win = () => { s.done = s.hints ? 'hint' : 'self'; store.write(); solved(t, i, true) }
  const miss = (text) => {
    s.misses++; store.write()
    tell(text || (L(t.wrong) && s.misses === 1 ? L(t.wrong) : u().wrong[Math.min(s.misses, 3) - 1]), true)
    drawHelp()
  }

  const help = h('div', { class: 'help' })
  const hints = (t.hints || []).filter((x) => L(x))
  function drawHelp() {
    const left = s.hints < hints.length
    const canReveal = !left && (s.misses >= 1 || s.hints > 0 || !hints.length)
    help.replaceChildren(
      ...hints.slice(0, s.hints).map((x) => h('p', { class: 'hint' }, h('strong', {}, u().hintTitle), ' ', L(x))),
      left ? h('button', { class: s.misses > 1 ? 'soft nudge' : 'soft', onclick: () => { s.hints++; store.write(); drawHelp() } }, u().hint(s.hints + 1, hints.length)) : '',
      canReveal ? h('button', { class: 'soft', onclick: () => { s.done = 'shown'; store.write(); solved(t, i, true) } }, u().reveal) : '',
    )
  }
  drawHelp()

  const body = KINDS[t.type]({ t, s, win, miss, tell, given })
  show(h('main', { class: `task task-${t.type}` },
    bar(backButton()),
    h('header', {}, h('p', { class: 'where' }, h('span', { class: 'num' }, i + 1), L(t.where)), title(L(t.title))),
    t.type !== 'compare' && photo(t.photo),
    L(t.text) && h('p', { class: 'text' }, L(t.text)),
    h('p', { class: 'question' }, L(t.question)),
    body.main,
    msg,
    body.check && h('button', { class: 'go', onclick: body.check }, u().check),
    help,
  ))
  if (body.stop) cleanup = body.stop
  if (given) body.check?.()
}

const KINDS = {
  answer({ t, win, miss, tell, given }) {
    const input = h('input', { id: 'atb', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'done', inputmode: t.numeric ? 'numeric' : null, value: given || '', onkeydown: (e) => e.key === 'Enter' && check() })
    const check = () => (!norm(input.value) ? tell(u().empty) : isRight(input.value, L(t.answers)) ? win() : miss())
    return { main: h('div', { class: 'field-row' }, h('label', { for: 'atb' }, u().answer), input), check }
  },

  pick({ t, win, miss, tell }) {
    let chosen = -1
    const kids = t.options.map((o, k) => h('button', { class: 'pic', 'aria-pressed': 'false', onclick: () => {
      chosen = k; kids.forEach((b, j) => b.setAttribute('aria-pressed', String(j === k))); tell('')
    } }, h('img', { src: o.src, alt: L(o.alt) }), L(o.label) && h('span', {}, L(o.label))))
    return { main: h('div', { class: 'pics' }, kids), check: () => (chosen < 0 ? tell(u().emptyPick) : t.options[chosen].right ? win() : miss()) }
  },

  compare({ t, win, miss, tell }) {
    let chosen = -1
    const box = h('div', { class: 'cmp', style: '--at:50%' },
      h('img', { src: t.now.src, alt: L(t.now.alt) }), h('img', { class: 'then', src: t.then.src, alt: L(t.then.alt) }),
      h('span', { class: 'cap l' }, L(t.then.label) || u().then), h('span', { class: 'cap r' }, L(t.now.label) || u().now),
      h('span', { class: 'cut', 'aria-hidden': 'true' }),
      h('input', { type: 'range', min: 0, max: 100, value: 50, 'aria-label': u().slide, oninput: (e) => box.style.setProperty('--at', `${e.target.value}%`) }))
    const kids = t.options.map((o, k) => h('button', { class: 'opt', 'aria-pressed': 'false', onclick: () => {
      chosen = k; kids.forEach((b, j) => b.setAttribute('aria-pressed', String(j === k))); tell('')
    } }, L(o.label)))
    // Salīdzināšanas attēls stāv virs jautājuma, tāpēc to ievieto pēc ekrāna uzzīmēšanas.
    queueMicrotask(() => app.querySelector('.task header')?.after(h('figure', { class: 'cmp-wrap' }, box, h('figcaption', { class: 'small' }, u().slide))))
    return { main: h('div', { class: 'opts' }, kids), check: () => (chosen < 0 ? tell(u().emptyPick) : t.options[chosen].right ? win() : miss()) }
  },

  code({ t, win, miss, tell, given }) {
    const input = h('input', { id: 'kods', type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'done', value: given || '', onkeydown: (e) => e.key === 'Enter' && check() })
    const check = () => (!norm(input.value) ? tell(u().empty) : isRight(input.value, L(t.code)) ? win() : miss(u().wrongCode))
    let stream, on = false, raf = 0
    const video = h('video', { playsinline: true, muted: true, hidden: true })
    const stop = () => { on = false; clearTimeout(raf); stream?.getTracks().forEach((x) => x.stop()); stream = null; video.hidden = true; btn.textContent = u().scan }
    const read = (raw) => {
      const code = codeFrom(raw)
      stop()
      if (isRight(code, L(t.code))) return win()
      const other = quest.tasks.findIndex((x) => x.type === 'code' && isRight(code, L(x.code)))
      if (other >= 0) { tell(u().elsewhere); openCode(code) } else miss(u().wrongCode)
    }
    const btn = h('button', { class: 'soft scan', onclick: async () => {
      if (on) { stop(); return tell('') }
      on = true
      try {
        if (!window.jsQR) await new Promise((ok, no) => document.head.append(h('script', { src: 'lib/jsQR.js', onload: ok, onerror: no })))
        const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
        if (!on || !video.isConnected) { st.getTracks().forEach((x) => x.stop()); return }
        stream = st; video.srcObject = st; video.hidden = false; await video.play()
        btn.textContent = u().stopScan; tell(u().scanning)
      } catch { stop(); return tell(u().noCamera) }
      const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })
      const look = () => {
        if (!on) return
        if (video.videoWidth) {
          const k = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight))
          c.width = video.videoWidth * k; c.height = video.videoHeight * k
          g.drawImage(video, 0, 0, c.width, c.height)
          const hit = window.jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'dontInvert' })
          if (hit?.data) return read(hit.data)
        }
        raf = setTimeout(look, 160)
      }
      look()
    } }, u().scan)
    return { main: h('div', { class: 'code' }, video, btn, h('div', { class: 'field-row' }, h('label', { for: 'kods' }, u().code), input)), check, stop }
  },

  map({ t, win, miss, tell }) {
    let at = null
    const pin = h('span', { class: 'pin', hidden: true })
    const put = (x, y) => { at = { x: Math.min(100, Math.max(0, x)), y: Math.min(100, Math.max(0, y)) }; pin.hidden = false; pin.style.cssText = pos(at); tell('') }
    // Karte var nebūt kvadrātiska, tāpēc attālumu mēra kartes platuma procentos.
    const ratio = quest.map.height / quest.map.width
    const near = (p) => Math.hypot(p.x - t.target.x, (p.y - t.target.y) * ratio) <= t.target.r
    const view = mapView([pin], { tabindex: '0', role: 'application', 'aria-label': u().mapKeys,
      onclick: (e) => { const r = e.currentTarget.getBoundingClientRect(); put(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100) },
      onkeydown: (e) => {
        const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key]
        if (d) { e.preventDefault(); const p = at || { x: 50, y: 50 }; put(p.x + d[0], p.y + d[1]) } else if (e.key === 'Enter') check()
      } })
    const check = () => (!at ? tell(u().emptyMap) : near(at) ? win() : miss())
    const gps = quest.map.bbox && t.gps && h('button', { class: 'soft', onclick: () => {
      tell(u().gpsWait)
      if (!navigator.geolocation) return tell(u().gpsNo)
      navigator.geolocation.getCurrentPosition(({ coords: c }) => {
        const d = metres(c.latitude, c.longitude, t.gps.lat, t.gps.lon)
        if (d <= (t.gps.m || 50) + Math.min(c.accuracy || 0, 40)) win()
        else tell(u().gpsFar(d < 1000 ? `${Math.round(d / 10) * 10} m` : `${(d / 1000).toFixed(1).replace('.', lang === 'lv' ? ',' : '.')} km`))
      }, () => tell(u().gpsNo), { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 })
    } }, u().gps)
    return { main: h('div', {}, view, gps), check }
  },
}

const metres = (a, b, c, d) => {
  const r = Math.PI / 180, x = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2
  return 12742000 * Math.asin(Math.sqrt(x))
}
const codeFrom = (raw) => { try { return new URL(raw).searchParams.get('k') || raw } catch { return raw } }

function openCode(code) {
  const i = quest.tasks.findIndex((t) => t.type === 'code' && isRight(code, L(t.code)))
  if (i < 0) return false
  if (!state.started) { state.started = true; store.write(); count('start') }
  pendingCode = code
  go(`#${quest.tasks[i].id}`)
  return true
}
let pendingCode = ''

function solved(t, i, just) {
  const s = ts(t.id)
  const firstOf = (v) => String(L(v)).split(/[;,\n]/)[0].trim()
  const right = t.options?.find((o) => o.right)
  const answer = L(t.answerText) || (t.type === 'answer' ? firstOf(t.answers) : t.type === 'code' ? firstOf(t.code) : L(right?.label))
  const all = doneCount() === quest.tasks.length
  if (just) say(`${s.done === 'shown' ? u().shown : u().solved} ${answer}. ${u().letter}: ${letterOf(i)}`)
  if (just && navigator.vibrate) navigator.vibrate(30)
  show(h('main', { class: just ? 'won just' : 'won' },
    bar(backButton()),
    h('div', { class: 'prize' }, h('p', {}, u().letter), h('div', { class: 'big-letter' }, shield(), h('span', {}, letterOf(i)))),
    title(s.done === 'shown' ? u().shown : u().solved),
    answer && h('p', { class: t.type === 'code' ? 'answer code' : 'answer' }, answer),
    photo(t.after || (t.type === 'pick' ? right : null)),
    h('p', { class: 'text' }, L(t.fact)),
    h('button', { class: 'go', onclick: () => go(all ? '#vards' : '#karte') }, all ? u().toFinale : u().next),
  ))
}

// ---------- Noslēgums ----------
function word() {
  if (doneCount() < quest.tasks.length) return go('#karte')
  if (state.finished) return end()
  const { parts, order } = split()
  const tiles = quest.tasks.map((_, i) => ({ text: parts[order[i]], i })).filter((x) => x.text)
  let placed = [], misses = 0
  const target = parts.filter(Boolean)
  const row = h('div', { class: 'slots big' }), pool = h('div', { class: 'pool' })
  const msg = h('p', { class: 'msg', role: 'status' }), extra = h('div', { class: 'help' })
  const draw = () => {
    row.replaceChildren(...target.map((_, k) => h('span', { class: placed[k] ? 'slot on' : 'slot' }, placed[k]?.text || '')))
    pool.replaceChildren(...tiles.map((x) => h('button', { class: 'tile', disabled: placed.includes(x), onclick: () => put(x) }, x.text)))
    extra.replaceChildren(
      placed.length ? h('button', { class: 'soft', onclick: () => { placed.pop(); msg.textContent = ''; draw() } }, u().undo) : '',
      misses ? h('button', { class: 'soft', onclick: () => {
        // Patur pareizo sākumu un pieliek vienu burtu.
        let k = 0
        while (placed[k]?.text === target[k]) k++
        placed = placed.slice(0, k)
        const x = tiles.find((y) => !placed.includes(y) && y.text === target[k])
        draw(); put(x)
      } }, u().help) : '')
  }
  const put = (x) => {
    placed.push(x); msg.textContent = ''; draw()
    if (placed.length < target.length) return
    if (placed.map((y) => y.text).join('') === target.join('')) {
      state.finished = true; store.write(); count('finish'); setTimeout(() => end(true), 450)
    } else {
      misses++; msg.textContent = u().wordWrong
      row.classList.add('shake'); setTimeout(() => { row.classList.remove('shake'); placed = []; draw() }, 900)
    }
  }
  draw()
  show(h('main', { class: 'word' }, bar(backButton()), title(L(quest.finale.question)), h('p', { class: 'text' }, u().arrange), row, msg, pool, extra))
}

function end(just) {
  const by = (k) => quest.tasks.filter((t) => state.tasks[t.id]?.done === k).length
  const team = h('input', { id: 'team', type: 'text', maxlength: 60, placeholder: u().teamPh, value: state.team || '', oninput: (e) => { state.team = e.target.value; store.write() } })
  if (just) say(`${L(quest.word)}. ${L(quest.finale.title)}`)
  show(h('main', { class: just ? 'end just' : 'end' },
    h('div', { class: 'start-top' }, bar(backButton()), heroFigure('home')),
    h('div', { class: 'start-body' },
      title(L(quest.finale.title)),
      h('p', { class: 'lead' }, L(quest.finale.text)),
      h('p', { class: 'text' }, u().result(by('self'), by('hint'), by('shown'))),
      h('section', { class: 'diploma' }, h('h2', {}, u().diploma), h('label', { for: 'team' }, u().team), team,
        h('button', { class: 'go', onclick: () => diploma({ quest, lang, team: state.team, u: u(), SHIELD }) }, u().save)),
      quest.finale.link?.url && h('p', { class: 'cta' }, h('a', { href: quest.finale.link.url }, L(quest.finale.link.label))),
      restartBlock(), creditsBlock(),
    )))
}

function restartBlock() {
  const box = h('div', { class: 'restart' })
  const ask = () => box.replaceChildren(h('p', {}, u().restartAsk), h('button', { class: 'soft', onclick: () => { state = { ...fresh(), started: true }; store.write(); count('start'); go('#karte') } }, u().yes), h('button', { class: 'soft', onclick: idle }, u().no))
  const idle = () => box.replaceChildren(h('button', { class: 'soft', onclick: ask }, u().restart))
  idle(); return box
}
const creditsBlock = () => quest.credits?.length ? h('details', { class: 'credits' }, h('summary', {}, u().credits), h('ul', {}, quest.credits.map((c) => h('li', {}, c.url ? h('a', { href: c.url, rel: 'noreferrer', target: '_blank' }, L(c.text)) : L(c.text), c.license && [' · ', h('a', { href: c.license, rel: 'license noreferrer', target: '_blank' }, u().license)])))) : null

// ---------- Maršruti un ielāde ----------
function route() {
  const id = decodeURIComponent(location.hash.slice(1))
  if (!id) return start()
  if (id === 'vards') return word()
  const i = quest.tasks.findIndex((t) => t.id === id)
  if (i < 0) return hub()
  const code = pendingCode; pendingCode = ''
  task(quest.tasks[i], i, code)
}

function theme(t = {}) {
  for (const [k, v] of Object.entries(t)) if (/^#[0-9a-f]{3,8}$/i.test(v)) document.documentElement.style.setProperty(`--${k}`, v)
}

const images = (q) => {
  const out = new Set()
  const walk = (v) => { if (typeof v === 'string') { if (/^img\/[\w.-]+$/.test(v)) out.add(v) } else if (v && typeof v === 'object') Object.values(v).forEach(walk) }
  walk(q); return [...out]
}

async function keepOffline() {
  if (PREVIEW || !('serviceWorker' in navigator)) return
  try {
    await navigator.serviceWorker.register('sw.js')
    const reg = await navigator.serviceWorker.ready
    const ch = new MessageChannel()
    ch.port1.onmessage = (e) => { if (e.data === 'ok') { cached = true; const el = document.getElementById('ready'); if (el) el.hidden = false } }
    reg.active.postMessage({ images: images(quest) }, [ch.port2])
  } catch { /* bez bezsaistes režīma spēle iet tāpat */ }
}

async function load() {
  try {
    quest = PREVIEW ? (await draft.get()) || (await (await fetch('quest.json')).json()) : await (await fetch('quest.json')).json()
  } catch {
    const t = UI[(navigator.language || 'lv').startsWith('lv') ? 'lv' : 'en']
    return show(h('main', { class: 'fail' }, title(t.fail), h('button', { class: 'go', onclick: load }, t.retry)))
  }
  const langs = quest.langs || ['lv']
  lang = langs[0]
  state = Object.assign(fresh(), store.read())
  const want = params.get('lang') || state.lang
  lang = state.lang = langs.includes(want) ? want : langs[0]
  split = () => pieces(L(quest.word), quest.tasks.length)
  document.documentElement.lang = lang
  document.title = L(quest.title)
  theme(quest.theme)
  if (PREVIEW) document.body.prepend(h('p', { class: 'draft' }, u().preview))
  addEventListener('hashchange', route)
  const code = params.get('k')
  if (code) history.replaceState(null, '', location.pathname + (PREVIEW ? '?melnraksts' : '') + location.hash)
  if (!code || !openCode(code)) route()
  keepOffline(); flush()
}
load()

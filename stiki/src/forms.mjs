// Kase, atteikuma forma un "Paldies" lapa. Serveris: stiki/server/veikals.mjs
import { cart, emptyCart } from './app.mjs'

const { open } = JSON.parse(document.getElementById('dati').textContent)
const $ = (s, el = document) => el.querySelector(s)
const NOT_YET = 'Veikals vēl nav atvērts, tāpēc pasūtījums netika nosūtīts. Viss pārējais kasē strādā.'

/** Kļūda pie lauka, ko var izlasīt arī ekrānlasītājs. Atgriež true, ja kaut kas nav labi. */
function complain(form, problems) {
  form.querySelectorAll('.err[data-for]').forEach((e) => e.remove())
  form.querySelectorAll('[aria-invalid]').forEach((e) => { e.removeAttribute('aria-invalid'); e.removeAttribute('aria-describedby') })
  for (const [name, text] of Object.entries(problems)) {
    const box = $(`[data-f="${name}"]`, form)
    const input = $(`[name="${name}"]`, form)
    const p = Object.assign(document.createElement('p'), { className: 'err', id: `err-${name}`, textContent: text })
    p.dataset.for = name
    box.after(p)
    input.setAttribute('aria-invalid', 'true')
    input.setAttribute('aria-describedby', p.id)
  }
  const first = Object.keys(problems)[0]
  if (first) $(`[name="${first}"]`, form).focus()
  return Boolean(first)
}
const fail = (form, text) => { const e = $('[data-error]', form); e.textContent = text; e.hidden = !text }
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

async function post(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const data = await r.json().catch(() => ({}))
  if (!r.ok) throw Object.assign(new Error(data.error || 'Neizdevās nosūtīt. Pamēģini vēlreiz pēc brīža.'), { problems: data.problems })
  return data
}
async function busy(form, run) {
  const b = $('[type=submit]', form)
  b.disabled = true
  fail(form, '')
  try { await run() } catch (e) {
    if (e.problems) complain(form, e.problems)
    fail(form, e instanceof TypeError ? 'Nav savienojuma. Pārbaudi internetu un pamēģini vēlreiz.' : e.message)
  } finally { b.disabled = false }
}

const order = $('[data-order]')
if (order) {
  const how = () => order.elements.how.value
  const sync = () => order.querySelectorAll('[data-how]').forEach((el) => { el.hidden = el.dataset.how !== how() })
  order.addEventListener('change', (e) => { if (e.target.name === 'how') sync() })
  sync()

  // Pakomātu saraksts ielādējas tikai tad, kad to vajag.
  const input = order.elements.locker
  const list = $('#lockers')
  const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  let all = null
  let at = -1
  let picked = null
  const close = () => { list.hidden = true; at = -1; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant') }
  const pick = (l) => { picked = l; input.value = `${l.name}, ${l.address}`; close() }
  async function suggest() {
    try { all ??= (await (await fetch('/pakomati.json')).json()).map((l) => ({ ...l, find: plain(`${l.name} ${l.address}`) })) } catch { all = null; return close() }
    const words = plain(input.value).split(/[\s,]+/).filter(Boolean)
    const hits = all.filter((l) => words.every((w) => l.find.includes(w))).slice(0, 30)
    list.replaceChildren(...hits.map((l, i) => {
      const li = Object.assign(document.createElement('li'), { id: `l${i}`, role: 'option' })
      li.append(l.name, Object.assign(document.createElement('small'), { textContent: `${l.carrier}, ${l.address}` }))
      li.addEventListener('mousedown', (e) => { e.preventDefault(); pick(l) })
      li.locker = l
      return li
    }))
    if (!hits.length) return close()
    list.hidden = false
    at = -1
    input.setAttribute('aria-expanded', 'true')
  }
  input.addEventListener('input', () => { picked = null; suggest() })
  input.addEventListener('focus', () => { if (!picked) suggest() })
  input.addEventListener('blur', close)
  input.addEventListener('keydown', (e) => {
    const opts = [...list.children]
    if (e.key === 'Escape') return close()
    if (list.hidden || !opts.length) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      at = (at + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length
      opts.forEach((o, i) => o.setAttribute('aria-selected', i === at))
      opts[at].scrollIntoView({ block: 'nearest' })
      input.setAttribute('aria-activedescendant', opts[at].id)
    }
    if (e.key === 'Enter') { e.preventDefault(); pick(opts[Math.max(0, at)].locker) }
  })

  order.addEventListener('submit', (e) => {
    e.preventDefault()
    const v = Object.fromEntries(new FormData(order))
    const p = {}
    if (v.how === 'pakomats') { if (!picked) p.locker = 'Izvēlies pakomātu no saraksta.' } else {
      if (!v.street.trim()) p.street = 'Ieraksti ielu, māju un dzīvokli.'
      if (!v.city.trim()) p.city = 'Ieraksti pilsētu vai pagastu.'
      if (!/^(LV-?)?\d{4}$/i.test(v.zip.trim())) p.zip = 'Pasta indekss ir formā LV-3001.'
    }
    if (!v.name.trim()) p.name = 'Ieraksti vārdu un uzvārdu.'
    if (!EMAIL.test(v.email.trim())) p.email = 'Pārbaudi e-pasta adresi.'
    if (v.phone.replace(/\D/g, '').length < 8) p.phone = 'Tālruņa numurā jābūt vismaz 8 cipariem.'
    if (!v.ok) p.ok = 'Lai pasūtītu, jāpiekrīt noteikumiem.'
    if (complain(order, p)) return fail(order, '')
    if (!open) return fail(order, NOT_YET)
    busy(order, async () => {
      const { pay } = await post('/api/pasutijums', { ...v, locker: picked?.id, items: cart() })
      location.href = pay
    })
  })
}

const withdraw = $('[data-withdraw]')
withdraw?.addEventListener('submit', (e) => {
  e.preventDefault()
  const v = Object.fromEntries(new FormData(withdraw))
  const p = {}
  if (!v.name.trim()) p.name = 'Ieraksti vārdu un uzvārdu.'
  if (!v.order.trim()) p.order = 'Ieraksti pasūtījuma numuru no e-pasta.'
  if (!EMAIL.test(v.email.trim())) p.email = 'Pārbaudi e-pasta adresi.'
  if (complain(withdraw, p)) return
  if (!open) return fail(withdraw, 'Veikals vēl nav atvērts, tāpēc nav arī pasūtījumu, no kuriem atteikties.')
  busy(withdraw, async () => {
    const { at } = await post('/api/atteikums', v)
    const done = $('[data-done]')
    done.append(Object.assign(document.createElement('p'), { textContent: `Atteikums saņemts ${at}. Apstiprinājumu nosūtīju uz ${v.email.trim()}.` }))
    withdraw.hidden = true
    done.hidden = false
    done.focus()
  })
})

const status = $('[data-status]')
if (status) {
  const q = new URLSearchParams(location.search)
  const say = (...lines) => status.replaceChildren(...lines.map((t) => Object.assign(document.createElement('p'), { textContent: t })))
  const look = async (tries) => {
    const r = await fetch(`/api/pasutijums?nr=${encodeURIComponent(q.get('nr') || '')}&k=${encodeURIComponent(q.get('k') || '')}`).then((x) => (x.ok ? x.json() : null)).catch(() => null)
    if (r?.state === 'paid') { emptyCart(); return say(`Pasūtījums ${r.nr} ir apmaksāts. Apstiprinājums ir tavā e-pastā.`) }
    if (r?.state === 'cancelled') return say('Maksājums netika pabeigts, un nauda nav noņemta. Grozs ir saglabāts, vari mēģināt vēlreiz kasē.')
    if (r && tries > 0) return setTimeout(look, 2500, tries - 1)
    say(r ? 'Banka maksājumu vēl apstrādā. Kad tas pienāks, saņemsi e-pastu.' : 'Šo pasūtījumu neatradu. Ja samaksāji, apstiprinājums atnāks e-pastā.')
  }
  if (open) look(8)
  else say('Šeit pircējs redzēs, ka maksājums ir saņemts.')
}

// Kopīgs spēlei un redaktoram: teksti pa valodām, burtu sadale, melnraksts pārlūkā.

export const h = (tag, props = {}, ...kids) => {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue
    if (k === 'class') el.className = v
    else if (k === 'style') el.style.cssText = v
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v)
    else if (k === 'value' || k === 'checked' || k === 'disabled' || k === 'open') el[k] = v
    else el.setAttribute(k, v === true ? '' : v)
  }
  el.append(...kids.flat(9).filter((x) => x != null && x !== false))
  return el
}

/** Lauks ir vai nu vienkāršs teksts, vai { lv, en }. Ja tulkojuma nav, rāda pirmo valodu. */
export const pick = (v, lang) =>
  v == null ? '' : typeof v === 'object' && !Array.isArray(v) ? (v[lang] || Object.values(v).find(Boolean) || '') : v

/** Atbildi salīdzina bez lielajiem burtiem, garumzīmēm un pieturzīmēm: «Lielā iela» = «liela iela». */
export const norm = (s) =>
  String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

export const isRight = (given, answers) => {
  const g = norm(given)
  return g !== '' && String(answers).split(/[;,\n]/).some((a) => norm(a) === g)
}

/** Sadala atslēgas vārdu pa uzdevumiem un sajauc kārtību, lai vārds neatklājas pēc kārtas.
 *  Kārtība ir atkarīga tikai no uzdevumu skaita, tāpēc visiem spēlētājiem un abās valodās tā ir vienāda. */
export function pieces(word, count) {
  const chars = [...String(word).toUpperCase().replace(/\s+/g, '')]
  const parts = []
  for (let i = 0; i < count; i++) {
    const from = Math.floor((i * chars.length) / count)
    const to = Math.floor(((i + 1) * chars.length) / count)
    parts.push(chars.slice(from, to).join(''))
  }
  // Solis, kas ir savstarpējs pirmskaitlis ar skaitu, apstaigā visus burtus tieši vienreiz.
  const gcd = (a, b) => (b ? gcd(b, a % b) : a)
  let step = Math.max(2, Math.floor(count / 2))
  while (count > 2 && gcd(step, count) !== 1) step++
  const order = parts.map((_, i) => (count > 2 ? (i * step + 1) % count : count - 1 - i))
  return { parts, order } // uzdevums i dod parts[order[i]]
}

export const TYPES = {
  answer: 'Atrodi un atbildi',
  pick: 'Izvēlies attēlu',
  code: 'Skenē vai ievadi kodu',
  compare: 'Toreiz un tagad',
  map: 'Atrodi vietu kartē',
}

export const slug = location.pathname.split('/').filter(Boolean)[0] || 'spele'

// Melnraksts dzīvo IndexedDB, jo attēli localStorage nesatilpst.
const db = () => new Promise((ok, no) => {
  const r = indexedDB.open('spele-redaktors', 1)
  r.onupgradeneeded = () => r.result.createObjectStore('melnraksti')
  r.onsuccess = () => ok(r.result)
  r.onerror = () => no(r.error)
})
const tx = async (mode, fn) => {
  const d = await db()
  return new Promise((ok, no) => {
    const t = d.transaction('melnraksti', mode)
    const r = fn(t.objectStore('melnraksti'))
    t.oncomplete = () => { d.close(); ok(r.result) }
    t.onerror = () => { d.close(); no(t.error) }
  })
}
export const draft = {
  get: () => tx('readonly', (s) => s.get(slug)),
  set: (q) => tx('readwrite', (s) => s.put(q, slug)),
  clear: () => tx('readwrite', (s) => s.delete(slug)),
}

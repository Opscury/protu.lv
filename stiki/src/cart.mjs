// Grozs: daudzumi, akcijas, summas un piegāde. Bez DOM: tas pats kods rēķina pārlūkā un serverī.
// Visas summas ir centos (veseli skaitļi).

export const MAX_QTY = 20

/** 245 → "2,45 €" (ar nedalāmu atstarpi pirms zīmes) */
export const eur = (cents) => `${Math.trunc(cents / 100)},${String(Math.abs(cents) % 100).padStart(2, '0')}\u00a0€`

const byId = (catalog) => new Map(catalog.map((p) => [p.id, p]))

/** Atstāj tikai zināmas preces ar veselu daudzumu 1..MAX_QTY. Der arī sabojātiem saglabātajiem datiem. */
export function clean(items, catalog) {
  const out = {}
  if (!items || typeof items !== 'object' || Array.isArray(items)) return out
  const known = byId(catalog)
  for (const [id, q] of Object.entries(items)) {
    if (!known.has(id)) continue
    const n = Math.min(MAX_QTY, Math.floor(Number(q)))
    if (n >= 1) out[id] = n
  }
  return out
}

/** Pieliek (d = 1) vai noņem (d = -1) vienu gabalu. Atgriež jaunu objektu, veco nemaina. */
export const bump = (items, id, d, catalog) => clean({ ...items, [id]: (items[id] || 0) + d }, catalog)

/** Groza rindas kataloga secībā (nevis kādā preces pieliktas). */
export function lines(items, catalog) {
  const safe = clean(items, catalog)
  return catalog.filter((p) => safe[p.id]).map((p) => ({ id: p.id, title: p.title, detail: p.detail, group: p.group, qty: safe[p.id], price: p.price, total: safe[p.id] * p.price }))
}

/**
 * Groza summas. Akcijas: katras `every` vienas grupas preces kopā maksā `price` (grupā visām viena cena).
 * sum = preces pēc akcijām; left = cik pietrūkst līdz bezmaksas piegādei; pct = joslas platums.
 */
export function totals(items, catalog, { post, freeFrom, deals }) {
  const rows = lines(items, catalog)
  const count = rows.reduce((n, r) => n + r.qty, 0)
  const full = rows.reduce((n, r) => n + r.total, 0)
  const saved = []
  for (const [group, deal] of Object.entries(deals)) {
    const mine = rows.filter((r) => r.group === group)
    const times = Math.floor(mine.reduce((n, r) => n + r.qty, 0) / deal.every)
    if (times) saved.push({ label: deal.label, times, cents: times * (deal.every * mine[0].price - deal.price) })
  }
  const sum = full - saved.reduce((n, s) => n + s.cents, 0)
  const free = count > 0 && sum >= freeFrom
  const ship = count === 0 || free ? 0 : post
  const pct = count === 0 ? 0 : Math.max(5, Math.min(100, Math.round((sum / freeFrom) * 100)))
  return { count, full, saved, sum, free, ship, total: sum + ship, left: Math.max(0, freeFrom - sum), pct }
}

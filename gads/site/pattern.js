// The pattern itself. No DOM here: the page and the factory file (server/factory.mjs) use the same code.
//
// One knitted row = one day. The temperature becomes a number between 0 and 3 on a scale of four yarns.
// The whole part picks two neighbouring yarns, the fraction says how much of the row the warmer one takes.
// Which stitches it takes is decided by the month's sign: they are ranked by distance from the sign's lines,
// so a warmer day draws a thicker sign.

export const REPEAT = 23      // stitches in one sign
export const ASPECT = 1.3     // a knitted stitch is wider than it is tall

// Printful's knitwear yarns (catalogue product 860, read 22 Dec 2026).
export const YARN = {
  Black: '#090909', Charcoal: '#404040', Soil: '#563c33', Chili: '#d52213', Toffee: '#6e5242', Peanut: '#7f6a53',
  'Burnt Orange': '#cd5e38', Rust: '#b57648', Orange: '#d1773b', Coral: '#d68785', Coco: '#c6b5a7', Taupe: '#d6c6b4',
  Sand: '#dcd3cc', 'Light Pink': '#edd9d9', Bone: '#e2dfdc', Bleach: '#fdfafa', Grey: '#999996', Mustard: '#dda032',
  Beige: '#d1c6ae', Mellow: '#eddea4', Olive: '#48542e', Grass: '#6e8c4b', 'Light Grey': '#c0c1bd', Pine: '#243f33',
  Powder: '#c5d1d0', 'Yale Blue': '#175387', Cyan: '#237d96', 'Dark Grey': '#787979', Navy: '#343d55', Royal: '#4e59be',
  Denim: '#566e99', Violet: '#504372', Burgundy: '#4c1c29', 'Hot Pink': '#f66274', Pink: '#eda6b4', Lilac: '#ddabc8',
}

// Cold to hot.
export const SETS = {
  jura: ['Navy', 'Powder', 'Mustard', 'Chili'],
  mezs: ['Pine', 'Grass', 'Mellow', 'Burnt Orange'],
  ogles: ['Black', 'Dark Grey', 'Bone', 'Chili'],
  ogas: ['Burgundy', 'Coral', 'Light Pink', 'Mustard'],
  ledus: ['Yale Blue', 'Cyan', 'Powder', 'Bleach'],
}

// Signs as line segments on a square from -14 to 14, y pointing up. [x1, y1, x2, y2]; `m` mirrors left to right.
const m = (s) => s.concat(s.map(([a, b, c, d]) => [-a, b, -c, d]))
const q = (s) => m(s.concat(s.map(([a, b, c, d]) => [a, -b, c, -d])))
export const SIGNS = [
  /* Krustu krusts */ q([[0, 0, 0, 13], [0, 0, 13, 0], [0, 8, 4, 8], [8, 0, 8, 4], [0, 0, 9, 9]]),
  /* Krusts        */ q([[0, 0, 0, 12], [0, 0, 12, 0], [0, 12, 5, 12], [12, 0, 12, 5]]),
  /* Skujiņa       */ m([[0, 13, 12, 1], [0, 6, 12, -6], [0, -1, 12, -13], [0, -8, 6, -14], [6, 14, 12, 8]]),
  /* Ūsiņš         */ m([[3, 13, 3, -13], [3, 13, 12, 13], [3, 0, 12, 0], [3, -13, 12, -13], [12, 13, 12, 8], [12, 0, 12, -5]]),
  /* Zalktis       */ [[-12, -3, -5, -11], [-5, -11, 4, -3], [4, -3, -4, 4], [-4, 4, 4, 12], [4, 12, 12, 4], [-12, -3, -9, 0], [12, 4, 9, 1]],
  /* Saule         */ q([[0, 7, 7, 0], [0, 13, 4, 9], [0, 7, 4, 11], [13, 0, 9, 4], [7, 0, 11, 4], [6, 6, 11, 11]]),
  /* Dieva zīme    */ m([[0, 13, 13, 0], [0, 6, 7, -1], [0, -3, 12, -13], [0, 0, 0, -1]]),
  /* Jumis         */ m([[-9, -13, 6, 5], [6, 5, 6, 12], [6, 12, 12, 6], [12, 6, 12, 1]]),
  /* Māra          */ [-12, -4, 4, 12].flatMap((y) => m([[0, y - 3, 6, y + 3], [6, y + 3, 12, y - 3]])),
  /* Mēness        */ m([[0, -4, 9, 5], [9, 5, 9, 12], [0, -11, 13, 2], [0, 4, 0, 9]]),
  /* Akas zīme     */ q([[5, 0, 5, 12], [0, 5, 12, 5], [12, 5, 5, 12]]),
  /* Auseklis      */ q([[5, 0, 5, 12], [0, 5, 12, 5], [5, 12, 0, 7], [12, 5, 7, 0], [0, 7, 7, 0]]),
]

const seg = (px, py, [a, b, c, d]) => {
  const dx = c - a, dy = d - b, l = dx * dx + dy * dy
  const t = l ? Math.max(0, Math.min(1, ((px - a) * dx + (py - b) * dy) / l)) : 0
  return Math.hypot(px - a - t * dx, py - b - t * dy)
}
const cache = new Map()
/** For each stitch of a month's tile: its rank from 0 (on the sign's line) to 1 (farthest from it). */
export function tile(month, days) {
  const key = month * 100 + days
  if (cache.has(key)) return cache.get(key)
  const n = REPEAT * days, d = new Float64Array(n), sx = 28 / REPEAT, sy = 29 / days
  for (let r = 0; r < days; r++) for (let s = 0; s < REPEAT; s++) {
    const x = (s - (REPEAT - 1) / 2) * sx, y = (r - (days - 1) / 2) * sy
    // Repeats sit side by side, so lines of the neighbours count too.
    let best = 99
    for (const g of SIGNS[month]) for (const o of [-28, 0, 28]) best = Math.min(best, seg(x + o, y, g))
    d[r * REPEAT + s] = best
  }
  const order = [...d.keys()].sort((a, b) => d[a] - d[b] || a - b)
  const rank = new Float32Array(n)
  // Equal distances share a rank, otherwise a sign would lose its symmetry.
  for (let i = 0; i < n;) { let j = i; while (j < n && d[order[j]] - d[order[i]] < 1e-6) j++; for (let k = i; k < j; k++) rank[order[k]] = (i + j) / 2 / n; i = j }
  cache.set(key, rank)
  return rank
}

const DAY = 864e5, MAX_GAP = 10
export const toDate = (iso) => new Date(iso + 'T00:00:00Z')
export const iso = (d) => d.toISOString().slice(0, 10)
export const addDays = (s, n) => iso(new Date(+toDate(s) + n * DAY))
export const daysBetween = (a, b) => Math.round((toDate(b) - toDate(a)) / DAY)
export const yearEnd = (start) => { const d = toDate(start); d.setUTCFullYear(d.getUTCFullYear() + 1); return addDays(iso(d), -1) }

/** One year from `start`: [{date, t (°C or null), v 0..3 or null, filled}] in knitting order, first day first. */
export function yearRows(place, start) {
  const n = daysBetween(start, yearEnd(start)) + 1, off = daysBetween(place.start, start), rows = []
  for (let i = 0; i < n; i++) {
    const t = place.t[off + i]
    rows.push({ date: addDays(start, i), t: t == null ? null : t / 10, filled: false })
  }
  let last = n - 1
  while (last >= 0 && rows[last].t == null) last--
  // A short hole gets the straight line between its neighbours, and is marked. A longer one stays a hole.
  for (let i = 0; i <= last; i++) if (rows[i].t == null) {
    let b = i; while (rows[b].t == null) b++
    if (b - i > MAX_GAP) { i = b; continue }
    const A = i ? rows[i - 1].t : rows[b].t, B = rows[b].t
    for (let k = i; k < b; k++) { rows[k].t = A + ((B - A) * (k - i + 1)) / (b - i + 1); rows[k].filled = true }
    i = b
  }
  for (const r of rows) r.v = r.t == null ? null : Math.max(0, Math.min(2.999, ((r.t - place.lo) / (place.hi - place.lo)) * 3))
  return rows
}

/** Yarn number 0..3 for stitch `s` (0 is the middle of a sign) of a row. */
export function stitch(row, s) {
  if (row.v == null) return -1
  const y = +row.date.slice(0, 4), mo = +row.date.slice(5, 7) - 1, d = +row.date.slice(8) - 1
  const days = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate()
  const base = Math.floor(row.v), f = 0.1 + (row.v - base) * 0.8
  const c = (((s + (REPEAT - 1) / 2) % REPEAT) + REPEAT) % REPEAT
  return base + (tile(mo, days)[d * REPEAT + c] < f ? 1 : 0)
}

/** rows x width yarn numbers, first day in the first row. */
export function grid(rows, width) {
  const g = new Int8Array(rows.length * width), half = (width - 1) >> 1
  rows.forEach((r, i) => { for (let x = 0; x < width; x++) g[i * width + x] = stitch(r, x - half) })
  return g
}

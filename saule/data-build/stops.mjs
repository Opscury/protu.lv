// Katrai dienai un planētai: kas tur ir (lauks, mežs, ūdens) un tuvākais publiskais ceļš, kur apstāties.
// node data-build/stops.mjs <zemgale.pmtiles> <places.json> [no] [līdz]
import { open } from 'node:fs/promises'
import { writeFileSync, readFileSync } from 'node:fs'
import { PMTiles } from 'pmtiles'
import { VectorTile } from '@mapbox/vector-tile'
import * as pbf from 'pbf'
import { PLANETS, whereIs, distanceKm, orbitRing } from '../src/sky.ts'
const Pbf = pbf.PbfReader ?? pbf.default
const [, , file, placesFile, from = '2026-12-20', to = '2027-12-31'] = process.argv
const fh = await open(file)
const pm = new PMTiles({ getKey: () => file, getBytes: async (o, l) => { const b = Buffer.alloc(l); await fh.read(b, 0, l, o); return { data: b.buffer.slice(b.byteOffset, b.byteOffset + l) } } })
const Z = 14, N = 2 ** Z, cache = new Map()
const tx = (lon) => ((lon + 180) / 360) * N
const ty = (lat) => ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * N
const unY = (y) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / N))) * 180) / Math.PI
const ROAD = new Set(['primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'trunk'])
async function tile(x, y) {
  const k = x + '/' + y
  if (!cache.has(k)) {
    const r = await pm.getZxy(Z, x, y)
    const out = { roads: [], areas: [] }
    if (r) {
      const t = new VectorTile(new Pbf(new Uint8Array(r.data)))
      const read = (name, fn) => { const l = t.layers[name]; if (l) for (let i = 0; i < l.length; i++) { const f = l.feature(i); fn(f, f.loadGeometry().map((ring) => ring.map((p) => [x + p.x / l.extent, y + p.y / l.extent]))) } }
      read('roads', (f, g) => { if (f.type === 2 && ROAD.has(f.properties.kind_detail)) out.roads.push({ g, name: f.properties['name'] ?? f.properties.ref ?? '' }) })
      for (const n of ['landcover', 'landuse', 'water', 'buildings']) read(n, (f, g) => { if (f.type === 3) out.areas.push({ g, kind: n === 'buildings' ? 'building' : f.properties.kind }) })
    }
    cache.set(k, out)
  }
  return cache.get(k)
}
const inside = (px, py, g) => { let c = false; for (const r of g) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > py !== r[j][1] > py && px < ((r[j][0] - r[i][0]) * (py - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c }
async function look(p) {
  const px = tx(p.lon), py = ty(p.lat), X = Math.floor(px), Y = Math.floor(py)
  const here = await tile(X, Y)
  const kinds = here.areas.filter((a) => inside(px, py, a.g)).map((a) => a.kind)
  let best = null
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const r of (await tile(X + dx, Y + dy)).roads) for (const line of r.g) for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i], vx = bx - ax, vy = by - ay
    const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy || 1)))
    const qx = ax + t * vx, qy = ay + t * vy, d = (qx - px) ** 2 + (qy - py) ** 2
    if (!best || d < best.d) best = { d, qx, qy, name: r.name }
  }
  const stop = best && { lon: (best.qx / N) * 360 - 180, lat: unY(best.qy), name: best.name }
  return { kinds, stop }
}
const GROUND = [['building', 'e'], ['lake|reservoir|river|water|pond|basin|stream|canal', 'u'], ['forest|wood|scrub', 'm'], ['wetland', 'p'], ['residential|allotments|village_green|school|park|cemetery|industrial|farmyard|commercial', 'c'], ['farmland|grassland|grass|meadow|orchard|barren', 'l']]
const seen = {}
const out = { from, names: [''], days: {} }
for (const p of PLANETS) {
  const rows = []
  for (let t = Date.parse(from + 'T10:00Z'); t <= Date.parse(to + 'T10:00Z'); t += 864e5) {
    const w = whereIs(p.body, new Date(t)); const l = await look(w)
    l.kinds.forEach((k) => (seen[k] = (seen[k] ?? 0) + 1))
    const g = GROUND.find(([re]) => l.kinds.some((k) => new RegExp(`^(${re})$`).test(k)))?.[1] ?? 'l'
    let n = out.names.indexOf(l.stop?.name ?? ''); if (n < 0) n = out.names.push(l.stop.name) - 1
    rows.push(l.stop ? [Math.round(l.stop.lat * 1e5), Math.round(l.stop.lon * 1e5), Math.round(distanceKm(w, l.stop) * 1000), n, g] : [0, 0, -1, 0, g])
  }
  out.days[p.id] = rows
  console.log(p.id, 'ceļš līdz', Math.max(...rows.map((r) => r[2])), 'm; vidēji', Math.round(rows.reduce((a, r) => a + r[2], 0) / rows.length), [...rows.reduce((m, r) => m.set(r[4], (m.get(r[4]) ?? 0) + 1), new Map())].join(' '), 'šodien', JSON.stringify(rows[2]), out.names[rows[2][3]])
}
console.log(seen)
writeFileSync('public/data/stops.json', JSON.stringify(out))
writeFileSync('public/data/rings.json', JSON.stringify(Object.fromEntries(PLANETS.map((p) => [p.id, orbitRing(p)]))))
const places = JSON.parse(readFileSync(placesFile, 'utf8')).elements.filter((e) => e.tags['name:lv'] || e.tags.name).map((e) => [e.tags['name:lv'] ?? e.tags.name, +e.lat.toFixed(4), +e.lon.toFixed(4), { city: 3, town: 2, village: 1, hamlet: 0 }[e.tags.place]])
writeFileSync('public/data/places.json', JSON.stringify(places))
console.log(places.length, 'vietas')

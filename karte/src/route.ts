import type { Leg, Matrix, Mode, Place } from './types.ts'

export const MIN_STOPS = 2
export const MAX_STOPS = 15
/** Google Maps saitē: sākums, 9 pieturas pa vidu un galapunkts. */
const GOOGLE_POINTS = 11

/** Vieta augšējā trijstūra masīvā. */
export const pairIndex = (n: number, a: number, b: number) => {
  const [i, j] = a < b ? [a, b] : [b, a]
  return i * n - (i * (i + 1)) / 2 + (j - i - 1)
}

export function leg(matrix: Matrix, mode: Mode, from: string, to: string): Leg {
  if (from === to) return { m: 0, s: 0 }
  const at = pairIndex(matrix.ids.length, matrix.ids.indexOf(from), matrix.ids.indexOf(to))
  return { m: matrix[mode].m[at], s: matrix[mode].s[at] }
}

/** Pieturas pēc kārtas; apļa maršrutā beigās vēlreiz sākums. */
export const path = (stops: string[], loop: boolean) =>
  loop && stops.length >= MIN_STOPS ? [...stops, stops[0]] : stops

export function legs(matrix: Matrix, mode: Mode, stops: string[], loop: boolean): Leg[] {
  const p = path(stops, loop)
  return p.slice(1).map((id, i) => leg(matrix, mode, p[i], id))
}

/** Īsākā secība pēc laika. Pirmā pietura paliek pirmā. Precīzs risinājums (Held-Karp), līdz 15 pieturām. */
export function optimise(stops: string[], loop: boolean, cost: (a: string, b: string) => number): string[] {
  const [start, ...rest] = stops
  const n = rest.length
  if (n < 2) return stops
  const full = 1 << n
  const best = new Float64Array(full * n).fill(Infinity)
  const prev = new Int8Array(full * n).fill(-1)
  const between = rest.map((a) => rest.map((b) => cost(a, b)))
  rest.forEach((id, i) => (best[(1 << i) * n + i] = cost(start, id)))
  for (let set = 1; set < full; set++) {
    for (let last = 0; last < n; last++) {
      const here = best[set * n + last]
      if (here === Infinity) continue
      for (let next = 0; next < n; next++) {
        if (set & (1 << next)) continue
        const at = (set | (1 << next)) * n + next
        const total = here + between[last][next]
        if (total < best[at]) {
          best[at] = total
          prev[at] = last
        }
      }
    }
  }
  let last = 0
  let least = Infinity
  for (let i = 0; i < n; i++) {
    const total = best[(full - 1) * n + i] + (loop ? cost(rest[i], start) : 0)
    if (total < least) {
      least = total
      last = i
    }
  }
  const order: string[] = []
  for (let set = full - 1; last >= 0; ) {
    order.unshift(rest[last])
    const before = prev[set * n + last]
    set ^= 1 << last
    last = before
  }
  return [start, ...order]
}

const GOOGLE_MODE: Record<Mode, string> = { car: 'driving', bike: 'bicycling', foot: 'walking' }

/** Garu maršrutu sadala vairākās saitēs: nākamā sākas tur, kur beidzas iepriekšējā. */
export function googleLinks(points: Pick<Place, 'lat' | 'lon'>[], mode: Mode): string[] {
  const at = (p: Pick<Place, 'lat' | 'lon'>) => `${p.lat},${p.lon}`
  const links: string[] = []
  for (let i = 0; i < points.length - 1; i += GOOGLE_POINTS - 1) {
    const part = points.slice(i, i + GOOGLE_POINTS)
    const q = new URLSearchParams({
      api: '1',
      origin: at(part[0]),
      destination: at(part[part.length - 1]),
      travelmode: GOOGLE_MODE[mode],
    })
    if (part.length > 2) q.set('waypoints', part.slice(1, -1).map(at).join('|'))
    links.push(`https://www.google.com/maps/dir/?${q}`)
  }
  return links
}

/** Google "encoded polyline" ar 5 zīmēm aiz komata → [lon, lat]. */
export function decode(line: string): [number, number][] {
  const out: [number, number][] = []
  let at = 0
  let lat = 0
  let lon = 0
  const read = () => {
    let shift = 0
    let value = 0
    let byte: number
    do {
      byte = line.charCodeAt(at++) - 63
      value |= (byte & 31) << shift
      shift += 5
    } while (byte >= 32)
    return value & 1 ? ~(value >> 1) : value >> 1
  }
  while (at < line.length) {
    lat += read()
    lon += read()
    out.push([lon / 1e5, lat / 1e5])
  }
  return out
}

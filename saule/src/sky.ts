import { Body, HelioVector, RotateVector, Rotation_EQJ_ECL } from 'astronomy-engine'

/**
 * Saules sistēma Zemgalē. Saule ir nodegušās Mūrmuižas ūdensdzirnavas Vilcē.
 * Mērogu un pagriezienu nosaka viena izvēle: 24. jūnijā (Jāņos) Zeme ir Vilces pilskalnā.
 * Tālāk viss ir astronomija: garums ekliptikā dod virzienu, attālums no Saules dod kilometrus.
 * Skats ir no ziemeļiem, tāpēc planētas kartē iet pretēji pulksteņrādītājam.
 */
export const MILL = { lat: 56.43223, lon: 23.52484 }
export const HILLFORT = { lat: 56.4223398, lon: 23.5291346 }
export const JANI = new Date('2027-06-24T09:00:00Z')

const R = 6371.0088
const D = Math.PI / 180
const AU_REAL_KM = 149597870.7
const C_KMS = 299792.458

export type Point = { lat: number; lon: number }
export type PlanetId = 'merkurs' | 'venera' | 'zeme' | 'marss' | 'jupiters' | 'saturns' | 'urans' | 'neptuns' | 'plutons'
export type Planet = {
  id: PlanetId
  body: Body
  name: string
  /** akuzatīvs: «noķert Marsu» */
  acc: string
  /** datīvs: «līdz Marsam» */
  dat: string
  diameterKm: number
  color: string
}

export const PLANETS: Planet[] = [
  { id: 'merkurs', body: Body.Mercury, name: 'Merkurs', acc: 'Merkuru', dat: 'Merkuram', diameterKm: 4879, color: '#7d766c' },
  { id: 'venera', body: Body.Venus, name: 'Venera', acc: 'Veneru', dat: 'Venerai', diameterKm: 12104, color: '#fff6d6' },
  { id: 'zeme', body: Body.Earth, name: 'Zeme', acc: 'Zemi', dat: 'Zemei', diameterKm: 12742, color: '#2456c7' },
  { id: 'marss', body: Body.Mars, name: 'Marss', acc: 'Marsu', dat: 'Marsam', diameterKm: 6779, color: '#c93b22' },
  { id: 'jupiters', body: Body.Jupiter, name: 'Jupiters', acc: 'Jupiteru', dat: 'Jupiteram', diameterKm: 139820, color: '#b5713a' },
  { id: 'saturns', body: Body.Saturn, name: 'Saturns', acc: 'Saturnu', dat: 'Saturnam', diameterKm: 116460, color: '#e9dcae' },
  { id: 'urans', body: Body.Uranus, name: 'Urāns', acc: 'Urānu', dat: 'Urānam', diameterKm: 50724, color: '#8fd0d3' },
  { id: 'neptuns', body: Body.Neptune, name: 'Neptūns', acc: 'Neptūnu', dat: 'Neptūnam', diameterKm: 49244, color: '#2b3f9e' },
  { id: 'plutons', body: Body.Pluto, name: 'Plutons', acc: 'Plutonu', dat: 'Plutonam', diameterKm: 2377, color: '#b9a48d' },
]
export const planet = (id: PlanetId) => PLANETS.find((p) => p.id === id)!

export function distanceKm(a: Point, b: Point) {
  const s = Math.sin(((b.lat - a.lat) * D) / 2) ** 2 + Math.cos(a.lat * D) * Math.cos(b.lat * D) * Math.sin(((b.lon - a.lon) * D) / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(s))
}
export function bearing(a: Point, b: Point) {
  const dl = (b.lon - a.lon) * D
  const y = Math.sin(dl) * Math.cos(b.lat * D)
  const x = Math.cos(a.lat * D) * Math.sin(b.lat * D) - Math.sin(a.lat * D) * Math.cos(b.lat * D) * Math.cos(dl)
  return (Math.atan2(y, x) / D + 360) % 360
}
export function travel(from: Point, bearingDeg: number, km: number): Point {
  const d = km / R
  const la = from.lat * D
  const lat = Math.asin(Math.sin(la) * Math.cos(d) + Math.cos(la) * Math.sin(d) * Math.cos(bearingDeg * D))
  const lon = from.lon * D + Math.atan2(Math.sin(bearingDeg * D) * Math.sin(d) * Math.cos(la), Math.cos(d) - Math.sin(la) * Math.sin(lat))
  return { lat: lat / D, lon: lon / D }
}

const toEcliptic = Rotation_EQJ_ECL()
/** Heliocentriskais garums grādos un attālums astronomiskajās vienībās. */
export function helio(body: Body, date: Date) {
  const v = RotateVector(toEcliptic, HelioVector(body, date))
  return { longitude: (Math.atan2(v.y, v.x) / D + 360) % 360, au: Math.hypot(v.x, v.y, v.z) }
}

const jani = helio(Body.Earth, JANI)
/** Cik kilometru dabā ir viena astronomiskā vienība. */
export const AU_KM = distanceKm(MILL, HILLFORT) / jani.au
export const SCALE = AU_REAL_KM / AU_KM
const TURN = bearing(MILL, HILLFORT) + jani.longitude
/** Gaismas ātrums modelī, metri sekundē. */
export const LIGHT_MS = (C_KMS / SCALE) * 1000
/** Īsts izmērs kilometros → modeļa izmērs metros. */
export const modelMetres = (realKm: number) => (realKm / SCALE) * 1000

export type Place = Point & { km: number; bearing: number; au: number }
export function whereIs(body: Body, date: Date): Place {
  const h = helio(body, date)
  const b = (TURN - h.longitude + 720) % 360
  const km = h.au * AU_KM
  return { ...travel(MILL, b, km), km, bearing: b, au: h.au }
}

const YEARS: Record<PlanetId, number> = { merkurs: 0.2408, venera: 0.6152, zeme: 1, marss: 1.8808, jupiters: 11.862, saturns: 29.457, urans: 84.02, neptuns: 164.8, plutons: 247.9 }
export const orbitYears = (id: PlanetId) => YEARS[id]
export function orbitRing(p: Planet, steps = 240): [number, number][] {
  const t0 = Date.UTC(2027, 0, 1)
  const span = YEARS[p.id] * 365.25 * 864e5
  const ring: [number, number][] = []
  for (let i = 0; i < steps; i++) {
    const w = whereIs(p.body, new Date(t0 + (span * (i - steps / 2)) / steps))
    ring.push([+w.lon.toFixed(5), +w.lat.toFixed(5)])
  }
  ring.push(ring[0])
  return ring
}

/** Tuvākā reize, kad planēta paiet garām punktam: soļo pa dienām, tad precizē. */
export function nextPass(p: Planet, point: Point, from: Date): { date: Date; km: number } {
  const horizon = Math.min(YEARS[p.id] * 1.02, 170) * 365.25
  const step = Math.max(0.5, (YEARS[p.id] * 365.25) / 720)
  const dist = (days: number) => distanceKm(point, whereIs(p.body, new Date(from.getTime() + days * 864e5)))
  let best = 0
  let bestKm = Infinity
  for (let d = 0; d <= horizon; d += step) {
    const km = dist(d)
    if (km < bestKm) { bestKm = km; best = d }
  }
  let a = Math.max(0, best - step)
  let b = best + step
  for (let i = 0; i < 24; i++) {
    const m1 = a + (b - a) / 3
    const m2 = b - (b - a) / 3
    if (dist(m1) < dist(m2)) b = m2
    else a = m1
  }
  const d = (a + b) / 2
  return { date: new Date(from.getTime() + d * 864e5), km: dist(d) }
}

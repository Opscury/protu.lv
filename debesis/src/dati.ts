import type { Names } from './vardi.ts'

export interface Gone {
  name: string
  x: number
  y: number
  place: string
  year: number
  last: boolean // no house in Latvia has this name any more
}
export interface Sky {
  n: number
  w: number
  h: number
  km: number // one map unit in kilometres
  x: Float32Array
  y: Float32Array
  place: Uint16Array
  places: string[]
  names: Names
  nameOf: Uint32Array
  cities: [string, number, number][]
}
interface Meta {
  grid: number
  w: number
  h: number
  n: number
  pagasti: string[]
  skaits: number[]
  vardi: string
  pilsetas: [string, number, number][]
}

// Same house, same place in its square, on every visit.
const hash = (i: number, k: number) => {
  let h = Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(k, 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296 - 0.5
}

export function decode(meta: Meta, buf: ArrayBuffer): Sky {
  const n = meta.n
  const raw = new Uint16Array(buf)
  const x = new Float32Array(n)
  const y = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    x[i] = raw[i] + hash(i, 1)
    y[i] = raw[n + i] + hash(i, 2)
  }
  const list = meta.vardi.split('|')
  const first = new Uint32Array(list.length + 1)
  const nameOf = new Uint32Array(n)
  for (let i = 0, at = 0; i < list.length; i++) {
    const c = meta.skaits[i] ?? 1
    first[i] = at
    nameOf.fill(i, at, at + c)
    at += c
    first[i + 1] = at
  }
  return { n, w: meta.w, h: meta.h, km: meta.grid / 1000, x, y, place: raw.subarray(n * 2, n * 3), places: meta.pagasti, names: { list, first }, nameOf, cities: meta.pilsetas }
}

const url = (f: string) => (window as unknown as { DATI?: Record<string, string> }).DATI?.[f] ?? `./dati/${f}`
async function get(f: string): Promise<Response> {
  const r = await fetch(url(f))
  if (!r.ok) throw new Error(`${f}: ${r.status}`)
  return r
}

export async function loadSky(): Promise<Sky> {
  const [m, b] = await Promise.all([get('vardi.json').then((r) => r.json()), get('majas.bin').then((r) => r.arrayBuffer())])
  return decode(m, b)
}
export async function loadGone(): Promise<Gone[]> {
  const rows: [string, number, number, string, number, number][] = await (await get('dzestie.json')).json()
  return rows.map(([name, x, y, place, year, last]) => ({ name, x, y, place, year, last: !!last }))
}

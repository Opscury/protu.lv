import { decode, path } from './route.ts'
import type { Matrix, Mode, Place, Text } from './types.ts'

export type ReadyRoute = { id: string; name: Text; text: Text; stops: string[]; mode: Mode; loop: boolean }
export type Data = { places: Place[]; matrix: Matrix; ready: ReadyRoute[]; updated: string }

async function json<T>(url: string): Promise<T> {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`${url}: ${r.status}`)
  return r.json()
}

export async function loadData(): Promise<Data> {
  const [objects, matrix] = await Promise.all([
    json<Omit<Data, 'matrix'>>('/data/objects.json'),
    json<Matrix>('/data/matrix.json'),
  ])
  return { ...objects, matrix }
}

/** Ceļa līnijas glabājas pa failam katrai vietai (tikai pāri ar mazāko indeksu); ielādē tikai vajadzīgos. */
const files = new Map<string, Promise<Record<string, string>>>()
const file = (mode: Mode, id: string) => {
  const url = `/data/lines/${mode}/${id}.json`
  let p = files.get(url)
  if (!p) {
    p = json<Record<string, string>>(url)
    p.catch(() => files.delete(url))
    files.set(url, p)
  }
  return p
}

export async function routeLine(matrix: Matrix, mode: Mode, stops: string[], loop: boolean): Promise<[number, number][]> {
  const p = path(stops, loop)
  const parts = await Promise.all(
    p.slice(1).map(async (to, i) => {
      const from = p[i]
      const forward = matrix.ids.indexOf(from) < matrix.ids.indexOf(to)
      const [a, b] = forward ? [from, to] : [to, from]
      const line = decode((await file(mode, a))[b])
      return forward ? line : line.reverse()
    }),
  )
  return parts.flat()
}


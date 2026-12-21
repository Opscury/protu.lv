import { MAX_STOPS } from './route.ts'
import type { Category, Lang, Mode, Novads } from './types.ts'

export const NOVADI: Novads[] = ['preili', 'livani', 'augsdaugava']
export const CATEGORIES: Category[] = ['daba', 'mantojums', 'baznicas', 'muzeji', 'amatnieki', 'edinasana', 'naktsmitnes']
const MODES: Record<string, Mode> = { auto: 'car', velo: 'bike', kajam: 'foot' }

export type State = {
  lang: Lang
  novadi: Novads[]
  cats: Category[]
  stops: string[]
  mode: Mode
  loop: boolean
}

const pick = <T extends string>(value: string | null, allowed: T[]) =>
  allowed.filter((a) => (value ?? '').split(',').includes(a))

/** ?novads=livani&kategorija=daba&marsruts=a,b,c&veids=velo&aplis=1&lang=en */
export function parseState(search: string, known: (id: string) => boolean): State {
  const q = new URLSearchParams(search)
  const stops = (q.get('marsruts') ?? '').split(',').filter(known)
  return {
    lang: q.get('lang') === 'en' ? 'en' : 'lv',
    novadi: pick(q.get('novads'), NOVADI),
    cats: pick(q.get('kategorija'), CATEGORIES),
    stops: [...new Set(stops)].slice(0, MAX_STOPS),
    mode: MODES[q.get('veids') ?? ''] ?? 'car',
    loop: q.get('aplis') === '1',
  }
}

export function toSearch(s: State): string {
  const parts: string[] = []
  if (s.lang === 'en') parts.push('lang=en')
  if (s.novadi.length) parts.push(`novads=${s.novadi.join(',')}`)
  if (s.cats.length) parts.push(`kategorija=${s.cats.join(',')}`)
  if (s.stops.length) parts.push(`marsruts=${s.stops.join(',')}`)
  if (s.mode !== 'car') parts.push(`veids=${Object.keys(MODES).find((k) => MODES[k] === s.mode)}`)
  if (s.loop) parts.push('aplis=1')
  return parts.length ? `?${parts.join('&')}` : ''
}

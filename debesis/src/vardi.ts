// Words -> house names. Pure functions, no DOM (tested in test/).

export interface Names {
  list: string[] // most common first
  first: Uint32Array // index of the first house with this name; first[i + 1] is the end
}

export interface Match {
  name: number // index in Names.list
  exact: boolean // the same word, perhaps with another ending
  score: number
}

export interface Token {
  text: string
  small: boolean // un, ir, ar... : written between the stars unless a house has that name
}

const SMALL = new Set(
  'un ir ar uz no lai ka kas es tu mēs jūs viņš viņa viņi tas tā tie tās to tos šis šī par pie pa pēc pirms bez kā kur kad ja jo jā nē ne nav bet vai arī vēl jau tik tikai mans mana mani tavs tava tevi tev man mums jums sev sevi vien gan būs bija esi esmu esam ap caur zem virs starp līdz the a of and'.split(' '),
)

const FOLD: Record<string, string> = { ā: 'a', č: 'c', ē: 'e', ģ: 'g', ī: 'i', ķ: 'k', ļ: 'l', ņ: 'n', š: 's', ū: 'u', ž: 'z', ō: 'o', ŗ: 'r' }
export const lower = (s: string) => s.normalize('NFC').toLocaleLowerCase('lv')
export const fold = (s: string) => lower(s).replace(/[āčēģīķļņšūžōŗ]/g, (c) => FOLD[c])

// Longest first. Works on folded text, so ā/a and š/s are already the same.
const ENDINGS = 'ajiem ajam ajai ajas ajos iem ais aja ies iet am as os us is es em im um at it a e i o s u'.split(' ')
export function stem(folded: string): string {
  for (const e of ENDINGS) {
    if (folded.length - e.length >= 3 && folded.endsWith(e)) return folded.slice(0, -e.length)
  }
  return folded
}
// Long and short vowels, s/š make different words (suns, sūnas); l/ļ, n/ņ are often the same word in another case.
const soft = (s: string) => s.replace(/[ļņķģ]/g, (c) => FOLD[c])
const small = (st: string) => (st.length >= 5 ? st.replace(/(in|it)$/, '') : st)

/** Words of the text. With `known`, neighbours that are together one house name ("Pūt vējiņi") stay together. */
export function tokens(text: string, known?: Set<string>): Token[] {
  const words = (text.normalize('NFC').match(/[\p{L}'’]+(?:-[\p{L}]+)*/gu) ?? []).slice(0, MAX_WORDS)
  const out: Token[] = []
  for (let i = 0; i < words.length; i++) {
    let take = 1
    for (const k of [3, 2]) {
      if (i + k <= words.length && known?.has(lower(words.slice(i, i + k).join(' ')))) {
        take = k
        break
      }
    }
    out.push({ text: words.slice(i, i + take).join(' '), small: take === 1 && SMALL.has(lower(words[i])) })
    i += take - 1
  }
  return out
}
export const MAX_WORDS = 14

export interface Index {
  names: Names
  low: string[]
  folded: string[]
  known: Set<string> // names of two or three words, lower case
  stems: string[][] // one stem per word of the name
}

export function buildIndex(names: Names): Index {
  const low = names.list.map(lower)
  const folded = names.list.map(fold)
  return { names, low, folded, known: new Set(low.filter((n) => n.includes(' '))), stems: folded.map((f) => f.split(/[ -]/).map(stem)) }
}

function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    let best = i
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
      row.push(v)
      if (v < best) best = v
    }
    if (best > max) return max + 1
    prev = row
  }
  return prev[b.length]
}

/** Best house names for a word, best first. Lower score is closer; under 1 it is the same word. */
export function match(ix: Index, word: string, limit = 9): Match[] {
  const w = lower(word)
  const f = fold(word)
  const st = stem(f)
  const sm = small(st)
  const out: Match[] = []
  const { first } = ix.names
  const own = soft(w).slice(0, st.length)
  for (let i = 0; i < ix.low.length; i++) {
    const n = ix.folded[i]
    const stems = ix.stems[i]
    let s = Infinity
    if (ix.low[i] === w) s = 0
    else if (n === f) s = 0.2
    else if (stems.length === 1) {
      const t = stems[0]
      if (t === st) s = 0.4 + (soft(ix.low[i]).startsWith(own) ? 0 : 0.3)
      else if (st.length >= 3 && small(t) === sm) s = 1.1 + (soft(ix.low[i]).startsWith(own.slice(0, sm.length)) ? 0 : 0.3)
      else if (sm.length >= 4 && t.startsWith(sm)) s = 1.5 + (t.length - sm.length) * 0.12
      else if (t.length >= 4 && st.startsWith(t)) s = 1.6 + (st.length - t.length) * 0.22
      else if (sm.length >= 4 && t.endsWith(sm)) s = 1.9 + (t.length - sm.length) * 0.08
      else if (t.length >= 4 && st.endsWith(t)) s = 2.1 + (st.length - t.length) * 0.05
      else {
        const max = st.length <= 3 ? 1 : st.length <= 6 ? 2 : 3
        const d = editDistance(st, t, max)
        // A different first letter sounds more wrong than a different middle.
        if (d <= max) s = 2 + (d / Math.max(st.length, 3)) * 3 + (t[0] === st[0] ? 0 : 0.6)
      }
    } else if (stems.includes(st)) s = 1.3 + 0.1 * stems.length
    if (s === Infinity) continue
    // Equal matches: the common name wins, it gives the path more houses to choose from.
    s -= Math.min(0.09, Math.log2(first[i + 1] - first[i]) * 0.01)
    if (out.length < limit || s < out[out.length - 1].score) {
      let k = out.length
      while (k > 0 && out[k - 1].score > s) k--
      out.splice(k, 0, { name: i, exact: s < 1, score: s })
      if (out.length > limit) out.pop()
    }
  }
  if (!out.length) {
    // Nothing sounds like it: take the names that begin the same way.
    for (let k = Math.min(f.length, 5); k > 0 && !out.length; k--) {
      ix.folded.forEach((n, i) => out.length < limit && n.startsWith(f.slice(0, k)) && out.push({ name: i, exact: false, score: 6 }))
    }
  }
  // Not even the first letter: the most common names of all.
  if (!out.length) for (let k = 0; k < limit; k++) out.push({ name: k, exact: false, score: 9 })
  return out
}

/** "-ēni", "Vec-", "-muiž-": every name with that ending, beginning or part. null when it is not a pattern. */
export function pattern(ix: Index, text: string): number[] | null {
  const t = text.trim().replace(/[–—*…]/g, '-')
  if (!/^-?[\p{L}]{2,}-?$/u.test(t) || !t.includes('-')) return null
  const core = lower(t.replace(/-/g, ''))
  const a = t.startsWith('-')
  const b = t.endsWith('-')
  const test = a && b ? (n: string) => n.includes(core) : a ? (n: string) => n.endsWith(core) : (n: string) => n.startsWith(core)
  const out: number[] = []
  ix.low.forEach((n, i) => test(n) && out.push(i))
  return out
}

/**
 * One house per word so that the whole way from the first to the last is as short as possible.
 * Neighbours closer than `gap` cost extra, otherwise the constellation collapses into one point.
 */
export function shortestPath(words: number[], names: Names, x: Float32Array, y: Float32Array, gap: number): number[] {
  if (!words.length) return []
  const cost: Float64Array[] = []
  const from: Int32Array[] = []
  const lo = (k: number) => names.first[words[k]]
  const len = (k: number) => names.first[words[k] + 1] - lo(k)
  cost.push(new Float64Array(len(0)))
  from.push(new Int32Array(len(0)))
  for (let k = 1; k < words.length; k++) {
    const c = new Float64Array(len(k)).fill(Infinity)
    const f = new Int32Array(len(k))
    for (let j = 0; j < c.length; j++) {
      const b = lo(k) + j
      for (let i = 0; i < cost[k - 1].length; i++) {
        const a = lo(k - 1) + i
        const d = Math.hypot(x[a] - x[b], y[a] - y[b])
        const v = cost[k - 1][i] + d + (a === b ? 1e4 : d < gap ? (gap - d) * 4 : 0)
        if (v < c[j]) {
          c[j] = v
          f[j] = i
        }
      }
    }
    cost.push(c)
    from.push(f)
  }
  let at = cost[cost.length - 1].reduce((best, v, i, all) => (v < all[best] ? i : best), 0)
  const path: number[] = []
  for (let k = words.length - 1; k >= 0; k--) {
    path.unshift(lo(k) + at)
    at = from[k][at]
  }
  return path
}

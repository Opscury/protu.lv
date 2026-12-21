import {
  ArrowLeft, Bike, Car, Check, Church, Footprints, GripVertical, Hammer, Landmark, Link, List, Map as MapIcon,
  Navigation, Plus, Printer, Castle, Search, Trees, UtensilsCrossed, BedDouble, Wand2, X, type IconNode,
} from 'lucide'
import type { Category } from './types.ts'

const nodes = {
  back: ArrowLeft, bike: Bike, car: Car, check: Check, foot: Footprints, grip: GripVertical, link: Link, list: List,
  map: MapIcon, go: Navigation, plus: Plus, print: Printer, search: Search, magic: Wand2, close: X,
  daba: Trees, mantojums: Castle, baznicas: Church, muzeji: Landmark, amatnieki: Hammer,
  edinasana: UtensilsCrossed, naktsmitnes: BedDouble,
} satisfies Record<string, IconNode>

export type IconName = keyof typeof nodes

/** Kategorijas krāsa: tā pati kartē un sarakstā. Sarkanais ir tikai "mans maršruts". */
export const CAT_COLOR: Record<Category, string> = {
  daba: '#2f7a4b',
  mantojums: '#6a4a8c',
  baznicas: '#8a6414',
  muzeji: '#1f6f86',
  amatnieki: '#94501f',
  edinasana: '#5b6b1d',
  naktsmitnes: '#36519b',
}

export const inner = (name: IconName) =>
  nodes[name]
    .map(([tag, attrs]) => `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`)
    .join('')

/** Kategorijas zīme kartei: krāsains aplis ar baltu malu un ikonu. */
export function pinSvg(cat: Category) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="68" height="68" viewBox="0 0 34 34"><circle cx="17" cy="17" r="15" fill="${CAT_COLOR[cat]}" stroke="#fff" stroke-width="2.5"/><g transform="translate(8.6 8.6) scale(.7)" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${inner(cat)}</g></svg>`
}

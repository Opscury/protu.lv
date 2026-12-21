import type { PlanetId } from './sky.ts'

/** Noķertās planētas stāv tikai pārlūkā. */
const KEY = 'saule-nokerts'
export type Log = Partial<Record<PlanetId, string>>
export function readLog(): Log {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') } catch { return {} }
}
export function addLog(id: PlanetId, when: Date) {
  const log = readLog()
  log[id] ??= when.toISOString()
  try { localStorage.setItem(KEY, JSON.stringify(log)) } catch { /* privātais režīms: zīmogs paliek līdz lapas aizvēršanai */ }
  return log
}
export const CATCH_M = 150

import { distanceKm, type Point } from './sky.ts'

export type Fix = Point & { accuracy: number; time: number }
/**
 * Metru skaitītājs no GPS punktiem. Stāvot uz vietas GPS lēkā, tāpēc solis skaitās tikai tad,
 * kad tas ir lielāks par kustības slieksni; neticami ātri lēcieni tiek atmesti.
 */
export class Odometer {
  metres = 0
  private last: Fix | null = null
  private smooth: Point | null = null
  add(raw: Fix) {
    if (raw.accuracy > 35) return this.metres
    // GPS trokšņa dēļ taisne kļūst par zigzagu un skrējējam uzdāvina metrus, tāpēc punktus nolīdzina.
    const jumped = this.last && distanceKm(this.last, raw) * 1000 > 12 * Math.max(1, (raw.time - this.last.time) / 1000)
    const s = this.smooth
    const fix: Fix = { ...raw }
    if (s && !jumped) { fix.lat = s.lat + (raw.lat - s.lat) * 0.4; fix.lon = s.lon + (raw.lon - s.lon) * 0.4 }
    if (!jumped) this.smooth = { lat: fix.lat, lon: fix.lon }
    if (!this.last) { this.last = fix; return 0 }
    const m = distanceKm(this.last, fix) * 1000
    const dt = (fix.time - this.last.time) / 1000
    if (dt <= 0) return this.metres
    if (m / dt > 12) {
      // Pēc ilgāka pārrāvuma sākam no jaunās vietas, bet nedāvinām metrus.
      if (dt > 20) { this.last = fix; this.smooth = { lat: raw.lat, lon: raw.lon } }
      return this.metres
    }
    if (m < Math.max(8, Math.min(15, fix.accuracy))) return this.metres
    this.metres += m
    this.last = fix
    return this.metres
  }
}

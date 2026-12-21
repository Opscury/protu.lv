const nf = (d: number) => new Intl.NumberFormat('lv-LV', { minimumFractionDigits: d, maximumFractionDigits: d })
export const num = (n: number, d = 0) => nf(d).format(n)
export const km = (n: number) => (n < 1 ? `${num(Math.round(n * 100) * 10)} m` : n < 10 ? `${num(n, 2)} km` : `${num(n, 1)} km`)
export const metres = (m: number) => (m < 950 ? `${num(Math.round(m / 10) * 10)} m` : `${num(m / 1000, 1)} km`)
export const size = (m: number) => (m >= 1 ? `${num(m, 2)} m` : `${num(m * 100, 1)} cm`)
export const day = (d: Date) => d.toLocaleDateString('lv-LV', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Riga' })
export function clock(sec: number) {
  const s = Math.round(sec)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`
}
export function span(sec: number) {
  const s = Math.round(sec)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (h) return m ? `${h} h ${m} min` : `${h} h`
  if (m >= 10) return `${Math.round(s / 60)} min`
  return s % 60 ? `${m} min ${s % 60} s` : `${m} min`
}
export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

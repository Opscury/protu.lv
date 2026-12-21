/** Dzirnakmens kā Saule: rievas ir stari. */
export function millstone(size = 100) {
  const lines: string[] = []
  for (let h = 0; h < 8; h++) {
    const a = (h * Math.PI) / 4
    for (let k = 0; k < 4; k++) {
      // Katrā no astoņām daļām viena garā rieva un trīs īsākas, paralēlas tai, kā īstam dzirnakmenim.
      const off = k * 8.6
      const start = k === 0 ? 12 : 14 + k * 9
      const end = Math.sqrt(47 ** 2 - off ** 2)
      const pt = (r: number) => [50 + r * Math.cos(a) - off * Math.sin(a), 50 + r * Math.sin(a) + off * Math.cos(a)].map((n) => n.toFixed(1)).join(' ')
      if (end > start) lines.push(`M${pt(start)}L${pt(end)}`)
    }
  }
  return `<svg class="stone" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="var(--coal)"/><path d="${lines.join('')}" stroke="var(--field)" stroke-width="2.1" stroke-linecap="butt"/><circle cx="50" cy="50" r="7.5" fill="var(--field)"/></svg>`
}

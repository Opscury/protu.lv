// Diploms ir PNG, ko uzzīmē pašā telefonā; vārds nekur netiek sūtīts.
const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src })
const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim()

function lines(g, text, max) {
  const out = ['']
  for (const w of text.split(' ')) {
    const t = `${out.at(-1)} ${w}`.trim()
    if (g.measureText(t).width > max && out.at(-1)) out.push(w); else out[out.length - 1] = t
  }
  return out
}

export async function diploma({ quest, lang, team, u, SHIELD }) {
  const L = (v) => (v && typeof v === 'object' ? v[lang] || Object.values(v)[0] : v || '')
  const W = 1200, H = 1600, c = document.createElement('canvas'), g = c.getContext('2d')
  c.width = W; c.height = H
  await Promise.all([document.fonts.load('700 100px Grenze', 'Aāž'), document.fonts.load('600 40px Atkinson', 'Aāž')])
  g.fillStyle = css('--ground'); g.fillRect(0, 0, W, H)
  g.fillStyle = css('--field'); g.fillRect(0, 0, W, 760)
  g.save(); g.translate(W / 2 - 250, 90); g.scale(2.5, 2.5)
  const p = new Path2D(SHIELD)
  g.fillStyle = css('--ground'); g.fill(p); g.lineWidth = 5; g.strokeStyle = css('--gold'); g.stroke(p); g.restore()
  const hero = quest.hero && (await load(quest.hero))
  if (hero) { const w = 400, hh = w * (hero.naturalHeight / hero.naturalWidth || 1); g.drawImage(hero, W / 2 - w / 2, 330 - hh / 2, w, hh) }
  g.textAlign = 'center'; g.fillStyle = css('--ink')
  const text = (s, y, font, step, max = 1040) => { g.font = font; for (const l of lines(g, s, max)) { g.fillText(l, W / 2, y); y += step } return y }
  let y = text(L(quest.title), 900, '700 96px Grenze', 96)
  y = text(u.dipFor, y + 40, '500 38px Atkinson', 50)
  if (team?.trim()) y = text(team.trim(), y + 50, '700 104px Grenze', 100)
  const d = new Date()
  text(`${u.dipWord}: ${L(quest.word)}`, H - 170, '700 44px Atkinson', 50)
  text(lang === 'lv' ? `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}.` : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }), H - 100, '500 36px Atkinson', 44)
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'))
  const name = lang === 'lv' ? 'diploms.png' : 'diploma.png'
  const file = new File([blob], name, { type: 'image/png' })
  // Telefonā atver kopīgošanas izvēlni (no tās var saglabāt galerijā), datorā lejupielādē.
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return } catch (e) { if (e.name === 'AbortError') return }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}

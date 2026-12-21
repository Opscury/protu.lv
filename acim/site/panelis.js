// Tuning panel, only with ?panelis in the address. Copy the values you like into app.js / graudi.js.
export default function (views) {
  const d = document.createElement('div')
  d.id = 'panel'
  const knobs = [
    ['life', 'Stāvošo graudu mūžs, s (0 = mūžīgi)', 0, 10, 0.1, 2.5],
    ['pace', 'Kadru temps', 0.05, 1, 0.05, 1],
    ['fill', 'Darba izmērs uz sienas', 0.4, 1, 0.01, 0.92],
    ['align', 'Vieta uz sienas', 0, 1, 0.01, 0.82],
  ]
  for (const [k, label, min, max, step, val] of knobs) {
    const l = document.createElement('label')
    const i = Object.assign(document.createElement('input'), { type: 'range', min, max, step, value: val })
    const say = () => (l.firstChild.textContent = `${label}: ${i.value}`)
    l.append('', i)
    say()
    i.oninput = () => { say(); views.forEach((v) => { if (v.g && !v.g.dead) { v.g[k] = +i.value; v.g.resize() } }) }
    d.append(l)
  }
  const c = ['Gaišā krāsa', 'Tumšā krāsa'].map((t, n) => {
    const l = document.createElement('label')
    const i = Object.assign(document.createElement('input'), { type: 'color', value: n ? '#1a2cff' : '#ffffff' })
    i.oninput = () => views.forEach((v) => { if (v.g && v.visible) { v.g.colors = c.map((q) => q.value); v.g.draw() } })
    l.append(t + ' ', i)
    d.append(l)
    return i
  })
  document.body.append(d)
}

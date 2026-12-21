// Dev only: ?panelis on the dev server. Copy the values into `knobs` in gl.ts.
const RANGE: Record<string, [number, number]> = { size: [0.4, 4], glow: [0, 1.5], faint: [0.02, 1], twinkle: [0, 1], zoom: [0, 1], dim: [0, 1], light: [0.05, 2] }
export function panel(knobs: Record<string, number>, changed: () => void) {
  const box = document.createElement('div')
  box.style.cssText = 'position:fixed;right:12px;top:70px;z-index:9;background:#0009;color:#fff;padding:12px;font:13px monospace;display:grid;gap:6px'
  const out = document.createElement('code')
  const show = () => (out.textContent = JSON.stringify(knobs))
  for (const k of Object.keys(knobs)) {
    const l = document.createElement('label')
    const r = Object.assign(document.createElement('input'), { type: 'range', min: String(RANGE[k][0]), max: String(RANGE[k][1]), step: '0.01', value: String(knobs[k]) })
    r.oninput = () => {
      knobs[k] = +r.value
      show()
      changed()
    }
    l.append(k, r)
    box.append(l)
  }
  show()
  out.style.cssText = 'max-width:220px;overflow-wrap:anywhere;user-select:all'
  box.append(out)
  document.body.append(box)
}

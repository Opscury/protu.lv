// Camera and everything drawn with ink over the stars: lines, names, towns. Also the picture people save.
import type { Gone, Sky } from './dati.ts'
import { magnitudes, type View } from './gl.ts'

export interface Scene {
  path: number[] // houses of the sentence, in order
  words: string[] // what the visitor wrote for each house
  drawn: number // how many houses the pen has reached, may be a fraction
  picked: number // tapped house or -1
  gone: Gone | null
  foot: number // below this the writing begins, no town names there
  head?: Rect // the title: no names under it
  plate: number // 0 night, 1 glass negative
}
export const FACE = '"Grenze", "Times New Roman", serif'

export const toScreen = (v: View, x: number, y: number): [number, number] => [(x - v.cx) * v.scale + v.ox, (v.cy - y) * v.scale + v.oy]
export const toMap = (v: View, px: number, py: number): [number, number] => [(px - v.ox) / v.scale + v.cx, v.cy - (py - v.oy) / v.scale]

export interface Box { x: number; y: number; w: number; h: number }
/** View that shows the map area [x0,y0,x1,y1] inside a screen box. */
export function fit(b: Box, x0: number, y0: number, x1: number, y1: number, maxScale = 9): View {
  const scale = Math.min(b.w / Math.max(x1 - x0, 1), b.h / Math.max(y1 - y0, 1), maxScale)
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, scale, ox: b.x + b.w / 2, oy: b.y + b.h / 2 }
}
export function bounds(ids: number[], sky: Sky): [number, number, number, number] {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity
  for (const i of ids) {
    a = Math.min(a, sky.x[i]); c = Math.max(c, sky.x[i])
    b = Math.min(b, sky.y[i]); d = Math.max(d, sky.y[i])
  }
  return [a, b, c, d]
}

export type Rect = [number, number, number, number]
const hits = (r: Rect, all: Rect[]) => all.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])

export function drawInk(g: CanvasRenderingContext2D, sky: Sky, v: View, s: Scene, w: number, h: number, k = 1) {
  const ink = s.plate > 0.5 ? '#16263a' : '#e9f0fb'
  const soft = s.plate > 0.5 ? 'rgba(22,38,58,.72)' : 'rgba(190,210,240,.72)'
  const taken: Rect[] = s.head ? [s.head] : []
  // The sky colour around the letters keeps them readable over dense stars.
  const halo = (text: string, x: number, y: number, size: number) => {
    g.strokeStyle = s.plate > 0.5 ? 'rgba(203,214,214,.85)' : 'rgba(17,40,74,.85)'
    g.lineWidth = size * 0.24
    g.lineJoin = 'round'
    g.strokeText(text, x, y)
  }
  const label = (text: string, x: number, y: number, size: number, colour: string, always: boolean, weight = 400, alpha = 1) => {
    g.font = `${weight} ${size}px ${FACE}`
    const tw = g.measureText(text).width
    const spots: [number, number][] = [[13 * k, size * 0.32], [-tw - 13 * k, size * 0.32], [-tw / 2, -12 * k], [-tw / 2, size + 8 * k]]
    let best: [number, number] | null = null
    for (const [dx, dy] of spots) {
      const r: Rect = [x + dx - 2, y + dy - size * 0.8, x + dx + tw + 2, y + dy + size * 0.25]
      if (r[0] < 4 || r[2] > w - 4 || hits(r, taken)) continue
      best = [dx, dy]
      break
    }
    if (!best) {
      if (!always) return
      best = [Math.min(10 * k, w - 6 - tw - x), size * 0.32]
    }
    taken.push([x + best[0] - 2, y + best[1] - size * 0.8, x + best[0] + tw + 2, y + best[1] + size * 0.25])
    g.globalAlpha = alpha
    halo(text, x + best[0], y + best[1], size)
    g.fillStyle = colour
    g.fillText(text, x + best[0], y + best[1])
    g.globalAlpha = 1
  }

  // Lines stop short of the stars, as on printed star charts.
  const pts = s.path.map((i) => toScreen(v, sky.x[i], sky.y[i]))
  g.strokeStyle = s.plate > 0.5 ? 'rgba(22,38,58,.8)' : 'rgba(160,192,232,.85)'
  g.lineWidth = 1.3 * k
  g.lineCap = 'round'
  for (let i = 1; i < pts.length && i - 1 < s.drawn; i++) {
    const [ax, ay] = pts[i - 1]
    const [bx, by] = pts[i]
    const d = Math.hypot(bx - ax, by - ay)
    const pad = Math.min(12 * k, d / 4)
    const f = Math.min(1, s.drawn - (i - 1))
    const e = pad + (d - pad * 2) * f
    if (d < 2) continue
    g.beginPath()
    g.moveTo(ax + ((bx - ax) * pad) / d, ay + ((by - ay) * pad) / d)
    g.lineTo(ax + ((bx - ax) * e) / d, ay + ((by - ay) * e) / d)
    g.stroke()
  }
  pts.forEach(([x, y]) => taken.push([x - 8 * k, y - 8 * k, x + 8 * k, y + 8 * k]))
  pts.forEach(([x, y], i) => i <= s.drawn && label(sky.names.list[sky.nameOf[s.path[i]]], x, y, (w < 560 * k ? 19 : 23) * k, ink, true, 500))

  if (s.picked >= 0) {
    const [x, y] = toScreen(v, sky.x[s.picked], sky.y[s.picked])
    g.strokeStyle = ink
    g.lineWidth = 1.2 * k
    g.beginPath()
    g.arc(x, y, 11 * k, 0, 7)
    g.stroke()
    label(sky.names.list[sky.nameOf[s.picked]], x + 4, y, 22 * k, ink, true, 500)
  }
  if (s.gone) {
    const [x, y] = toScreen(v, s.gone.x, s.gone.y)
    g.strokeStyle = '#b3261e'
    g.lineWidth = 1.6 * k
    g.beginPath()
    g.arc(x, y, 12 * k, 0, 7)
    g.stroke()
    label(s.gone.name, x + 4, y, 26 * k, '#8f1d17', true, 600)
  }

  // Town names help to find your way while the whole country is in view, house names once it is not.
  if (v.scale < 5 * k) for (const [n, x, y] of w < 560 * k ? sky.cities.filter((c) => 'Rīga Liepāja Ventspils Daugavpils Valmiera Rēzekne'.includes(c[0])) : sky.cities) {
    const [sx, sy] = toScreen(v, x, y)
    if (sy < 0 || sy > Math.min(h, s.foot)) continue
    g.font = `italic 400 ${15 * k}px ${FACE}`
    const tw = g.measureText(n).width
    if (sx - tw / 2 < 4 || sx + tw / 2 > w - 4) continue
    const r: Rect = [sx - tw / 2 - 2, sy - 10 * k, sx + tw / 2 + 2, sy + 6 * k]
    if (hits(r, taken)) continue
    taken.push(r)
    halo(n, sx - tw / 2, sy + 5 * k, 15 * k)
    g.fillStyle = soft
    g.fillText(n, sx - tw / 2, sy + 5 * k)
  }
  if (v.scale > 5 * k) {
    const [x0, y1] = toMap(v, 0, 0)
    const [x1, y0] = toMap(v, w, Math.min(h, s.foot))
    let left = Math.round((w * h) / (9000 * k * k))
    for (let i = 0; i < sky.n && left > 0; i++) {
      if (sky.x[i] < x0 || sky.x[i] > x1 || sky.y[i] < y0 || sky.y[i] > y1) continue
      const before = taken.length
      const [x, y] = toScreen(v, sky.x[i], sky.y[i])
      label(sky.names.list[sky.nameOf[i]], x - 4 * k, y, 15 * k, soft, false)
      if (taken.length > before) left--
    }
  }
}

/** 1080 x 1350 picture: the sentence as a constellation, the words under it. */
export async function picture(sky: Sky, s: Scene, lit: number[], title: string[], stats: string): Promise<Blob> {
  await Promise.all([document.fonts.load(`500 40px ${FACE}`, 'aāž'), document.fonts.load('600 40px "Grenze Gotisch Variable"', 'aāž')])
  const W = 1080, H = 1350
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  const bg = g.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#0d1f3d')
  bg.addColorStop(1, '#1f4266')
  g.fillStyle = bg
  g.fillRect(0, 0, W, H)

  // The words take what they need at the bottom, the sky gets the rest.
  let size = 84
  let rows: string[] = []
  for (; size > 40; size -= 4) {
    g.font = `500 ${size}px ${FACE}`
    rows = ['']
    for (const word of title) {
      const next = `${rows[rows.length - 1]} ${word}`.trim()
      if (g.measureText(next).width > W - 128 && rows[rows.length - 1]) rows.push(word)
      else rows[rows.length - 1] = next
    }
    if (rows.length <= 3) break
  }
  const textTop = H - 150 - rows.length * size * 1.02
  const box = { x: 90, y: 90, w: W - 180, h: textTop - 200 }
  let v = fit(box, 0, 0, sky.w, sky.h)
  if (s.path.length > 1) {
    const [a, b, d, e] = bounds(s.path, sky)
    const cx = (a + d) / 2, cy = (b + e) / 2
    const hw = Math.max((d - a) / 2, 60), hh = Math.max((e - b) / 2, 60)
    v = fit(box, cx - hw, cy - hh, cx + hw, cy + hh)
  }
  const mag = magnitudes(sky)
  const hot = new Set(lit)
  const zoom = Math.max(v.scale, 0.5) ** 0.45
  const dot = (i: number, on: boolean) => {
    const [x, y] = toScreen(v, sky.x[i], sky.y[i])
    if (x < 0 || y < 0 || x > W || y > textTop) return
    const m = mag[i]
    g.globalAlpha = on ? 1 : (0.16 + 0.42 * m) * (hot.size ? 0.6 : 1) * Math.min(1, (textTop - y) / 120)
    g.fillStyle = on ? '#ffe2a6' : m > 0.75 ? '#efe0c0' : '#b9cfee'
    g.beginPath()
    g.arc(x, y, on ? Math.max(3, 9 - hot.size / 60) : (0.7 + 1.5 * m * m) * zoom, 0, 7)
    g.fill()
  }
  for (let i = 0; i < sky.n; i++) if (!hot.has(i)) dot(i, false)
  for (const i of lit) dot(i, true)
  g.globalAlpha = 1
  drawInk(g, sky, v, { ...s, drawn: 1e9, picked: -1, gone: null, plate: 0, foot: textTop - 40, head: undefined }, W, textTop, 1.7)

  g.textAlign = 'left'
  g.fillStyle = '#fff6e2'
  g.font = `500 ${size}px ${FACE}`
  rows.forEach((r, i) => g.fillText(r, 64, textTop + size * 0.8 + i * size * 1.02))
  g.fillStyle = '#b9d0ec'
  g.font = `400 33px ${FACE}`
  g.fillText(stats, 64, H - 62)
  g.textAlign = 'right'
  g.font = `600 40px "Grenze Gotisch Variable", ${FACE}`
  g.fillText('debesis.protu.lv', W - 64, H - 62)
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('toBlob'))), 'image/png'))
}

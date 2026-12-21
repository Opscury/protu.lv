// Turns the visitor's own picture into two noise shares, in the browser. Same steps as tools/build-works.py.
export const GRAINS = { 0: 30000, 1: 62000, 2: 90000, 3: 125000, 4: 170000 }

function blur(a, w, h, r) {
  // three box passes, good enough for a wide gaussian
  let src = a
  for (let pass = 0; pass < 3; pass++) {
    const t = new Float32Array(w * h)
    for (let y = 0; y < h; y++) {
      let s = 0
      for (let i = -r; i <= r; i++) s += src[y * w + Math.min(w - 1, Math.max(0, i))]
      for (let x = 0; x < w; x++) {
        t[y * w + x] = s / (2 * r + 1)
        s += src[y * w + Math.min(w - 1, x + r + 1)] - src[y * w + Math.max(0, x - r)]
      }
    }
    const o = new Float32Array(w * h)
    for (let x = 0; x < w; x++) {
      let s = 0
      for (let i = -r; i <= r; i++) s += t[Math.min(h - 1, Math.max(0, i)) * w + x]
      for (let y = 0; y < h; y++) {
        o[y * w + x] = s / (2 * r + 1)
        s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]
      }
    }
    src = o
  }
  return src
}

export function convert(bitmap, { grains = GRAINS[4], invert = false, gamma = 1.6, local = 0.2 } = {}) {
  const k = Math.sqrt(grains / (bitmap.width * bitmap.height))
  const w = Math.max(2, Math.round(bitmap.width * k))
  const h = Math.max(2, Math.round(bitmap.height * k))
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const x = c.getContext('2d', { willReadFrequently: true })
  x.fillStyle = '#fff'
  x.fillRect(0, 0, w, h)
  x.imageSmoothingQuality = 'high'
  x.drawImage(bitmap, 0, 0, w, h)
  const d = x.getImageData(0, 0, w, h).data
  const a = new Float32Array(w * h)
  for (let i = 0; i < a.length; i++) a[i] = (d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) / 255
  const base = blur(a, w, h, Math.max(2, Math.round(Math.max(w, h) * 0.05)))
  for (let i = 0; i < a.length; i++) a[i] -= local * (base[i] - 0.5)
  const sorted = Float32Array.from(a).sort()
  const lo = sorted[Math.floor(a.length * 0.03)]
  const hi = sorted[Math.floor(a.length * 0.97)]
  for (let i = 0; i < a.length; i++) {
    const v = Math.min(1, Math.max(0, (a[i] - lo) / (hi - lo || 1)))
    a[i] = (invert ? 1 - v : v) ** gamma
  }
  const key = new Uint8Array(w * h)
  for (let i = 0; i < key.length; i += 65536) crypto.getRandomValues(key.subarray(i, i + 65536))
  const A = new Uint8Array(w * h)
  const B = new Uint8Array(w * h)
  for (let y = 0; y < h; y++) {
    const dir = y % 2 ? -1 : 1
    for (let n = 0, q = dir > 0 ? 0 : w - 1; n < w; n++, q += dir) {
      const i = y * w + q
      const bit = a[i] > 0.5 ? 1 : 0
      const e = a[i] - bit
      const ahead = q + dir >= 0 && q + dir < w
      const behind = q - dir >= 0 && q - dir < w
      if (ahead) a[i + dir] += (e * 7) / 16
      if (y + 1 < h) {
        if (behind) a[i + w - dir] += (e * 3) / 16
        a[i + w] += (e * 5) / 16
        if (ahead) a[i + w + dir] += e / 16
      }
      A[i] = key[i] & 1
      B[i] = A[i] ^ bit
    }
  }
  return [{ w, h, bits: A }, { w, h, bits: B }]
}

// The grain engine. Every frame it draws is fair coin tosses, one per grain.
// A "still" grain keeps its toss, a "moving" grain flips it on every frame, so
// moving areas melt into one flat colour in the eye and still areas stay grainy.
// The picture is only in that difference, never in a single frame.

const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`

const FS = `#version 300 es
precision highp float; precision highp int; precision highp usampler2D;
uniform usampler2D A, B;
uniform vec2 res;        // canvas size in device pixels
uniform vec2 org;        // top left of the picture, device pixels
uniform ivec2 grid;      // picture size in grains
uniform float cell;      // grain size, device pixels
uniform uint seed; uniform uint tick; uniform float life; uniform float time;
uniform vec3 c0, c1;
out vec4 o;
uint h(uvec3 v){ v = v*1664525u + 1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v.z; }
void main(){
  vec2 px = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y);
  ivec2 g = ivec2(floor((px - org) / cell));
  uint still = 0u;
  if (g.x>=0 && g.y>=0 && g.x<grid.x && g.y<grid.y) still = (texelFetch(A,g,0).r ^ texelFetch(B,g,0).r) & 1u;
  uvec2 u = uvec2(g + 8192);
  uint r = h(uvec3(u, seed));
  // still grains are tossed again now and then, each on its own clock
  uint age = life > 0. ? uint(floor(time/life + float(r>>8u)/16777216.)) : 0u;
  uint coin = h(uvec3(u, seed + 7919u*(age + 1u))) >> 13u & 1u;
  uint bit = coin ^ ((1u - still) & (tick & 1u));
  o = vec4(bit == 1u ? c1 : c0, 1.);
}`

export const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255)
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const gam = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)
/** The colour two grain colours melt into: their average in linear light. */
export const melt = (a, b) => {
  const [x, y] = [hex(a), hex(b)]
  return '#' + x.map((v, i) => Math.round(gam((lin(v) + lin(y[i])) / 2) * 255).toString(16).padStart(2, '0')).join('')
}

/** Reads a 1 bit noise picture into bytes (0 or 1). */
export async function share(url) {
  const r = await fetch(url)
  if (!r.ok) throw new Error(url + ' ' + r.status)
  const im = await createImageBitmap(await r.blob())
  const c = document.createElement('canvas')
  c.width = im.width
  c.height = im.height
  const x = c.getContext('2d', { willReadFrequently: true })
  x.drawImage(im, 0, 0)
  const d = x.getImageData(0, 0, c.width, c.height).data
  const bits = new Uint8Array(c.width * c.height)
  for (let i = 0; i < bits.length; i++) bits[i] = d[i * 4] > 127 ? 1 : 0
  return { w: c.width, h: c.height, bits }
}

export class Graudi {
  constructor(canvas, { colors, life = 2.5, fill = 0.92, align = 0.5, pace = 1 }) {
    this.canvas = canvas
    this.colors = colors
    this.life = life
    this.fill = fill
    this.align = align // where the picture sits across the wall, 0 to 1
    this.pace = pace // 1 = a new frame on every screen refresh, 0 = stopped
    this.debt = 0
    this.tick = 0
    this.seed = crypto.getRandomValues(new Uint32Array(1))[0]
    this.running = false
    this.grid = [0, 0]
    this.boot()
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.dead = true })
    canvas.addEventListener('webglcontextrestored', () => { this.dead = false; this.boot(); if (this.pair) this.load(...this.pair); this.draw() })
  }

  boot() {
    const gl = (this.gl = this.canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'low-power' }))
    if (!gl) { this.dead = true; return }
    const p = (this.p = gl.createProgram())
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const sh = gl.createShader(t)
      gl.shaderSource(sh, s)
      gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh))
      gl.attachShader(p, sh)
    }
    gl.linkProgram(p)
    gl.useProgram(p)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(gl.getAttribLocation(p, 'p'), 2, gl.FLOAT, false, 0, 0)
    this.u = (n) => gl.getUniformLocation(p, n)
    gl.uniform1i(this.u('A'), 0)
    gl.uniform1i(this.u('B'), 1)
    this.load({ w: 1, h: 1, bits: new Uint8Array(1) }, { w: 1, h: 1, bits: new Uint8Array(1) })
  }

  load(a, b) {
    if (this.dead) return
    this.pair = [a, b]
    this.grid = [a.w, a.h]
    const gl = this.gl
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    ;[a, b].forEach((s, i) => {
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8UI, s.w, s.h, 0, gl.RED_INTEGER, gl.UNSIGNED_BYTE, s.bits)
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST)
    })
    this.resize()
  }

  /** Follow the canvas box in exact device pixels, also on 125% and 150% displays. */
  watch(pick) {
    const ro = new ResizeObserver(([e]) => {
      const d = e.devicePixelContentBoxSize?.[0]
      const near = d && Math.abs(d.inlineSize - this.canvas.clientWidth * (window.devicePixelRatio || 1)) < 2
      this.box = near ? [d.inlineSize, d.blockSize] : null // emulated screens report CSS pixels here
      pick?.()
      this.resize()
    })
    try { ro.observe(this.canvas, { box: 'device-pixel-content-box' }) } catch { ro.observe(this.canvas) }
  }

  /** Whole device pixels per grain, always, or the grains would shimmer by themselves. */
  resize() {
    if (this.dead) return
    const c = this.canvas
    const dpr = window.devicePixelRatio || 1
    const w = this.box ? this.box[0] : Math.round(c.clientWidth * dpr)
    const h = this.box ? this.box[1] : Math.round(c.clientHeight * dpr)
    if (!w || !h) return
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
    const [gw, gh] = this.grid
    this.cell = Math.max(1, Math.floor(Math.min((w * (this.room ?? 0.94)) / gw, (h * this.fill) / gh)))
    if (gw <= 1) this.cell = Math.max(1, Math.round(1.5 * dpr))
    this.org = [Math.round((w - gw * this.cell) * this.align), Math.round((h - gh * this.cell) / 2)]
    this.draw()
  }

  draw(now = performance.now()) {
    if (this.dead || !this.cell) return
    const { gl, u, canvas: c } = this
    gl.viewport(0, 0, c.width, c.height)
    gl.uniform2f(u('res'), c.width, c.height)
    gl.uniform2f(u('org'), ...this.org)
    gl.uniform2i(u('grid'), ...this.grid)
    gl.uniform1f(u('cell'), this.cell)
    gl.uniform1ui(u('seed'), this.seed)
    gl.uniform1ui(u('tick'), this.tick >>> 0)
    gl.uniform1f(u('life'), this.life)
    gl.uniform1f(u('time'), (now / 1000) % 3600)
    gl.uniform3f(u('c0'), ...hex(this.colors[0]))
    gl.uniform3f(u('c1'), ...hex(this.colors[1]))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  start() {
    if (this.running || this.dead) return
    this.running = true
    const f = (t) => {
      if (!this.running) return
      this.debt += this.pace
      if (this.debt >= 1) { this.debt %= 1; this.tick++; this.draw(t) }
      this.raf = requestAnimationFrame(f)
    }
    this.raf = requestAnimationFrame(f)
  }

  stop() {
    this.running = false
    cancelAnimationFrame(this.raf)
  }

  /** The frame on screen as grains (0/1), straight from the canvas. */
  snapshot() {
    const { gl, canvas: c, cell, org, grid } = this
    const px = new Uint8Array(c.width * c.height * 4)
    gl.readPixels(0, 0, c.width, c.height, gl.RGBA, gl.UNSIGNED_BYTE, px)
    const [a, b] = this.colors.map((v) => hex(v).map((q) => q * 255))
    const out = new Uint8Array(grid[0] * grid[1])
    const d = (i, k) => Math.abs(px[i] - k[0]) + Math.abs(px[i + 1] - k[1]) + Math.abs(px[i + 2] - k[2])
    for (let y = 0; y < grid[1]; y++) for (let x = 0; x < grid[0]; x++) {
      const X = org[0] + x * cell
      const Y = c.height - 1 - (org[1] + y * cell)
      if (X < 0 || Y < 0 || X >= c.width || Y >= c.height) continue
      const i = (Y * c.width + X) * 4
      out[y * grid[0] + x] = d(i, b) < d(i, a) ? 1 : 0
    }
    return out
  }

  /** How much of the picture one frame gives away: |correlation| of grains with the still/moving map. */
  leak() {
    const s = this.snapshot()
    const [A, B] = this.pair
    let n = s.length, sx = 0, sy = 0, sxy = 0
    for (let i = 0; i < n; i++) { const m = A.bits[i] ^ B.bits[i]; sx += s[i]; sy += m; sxy += s[i] & m }
    const mx = sx / n, my = sy / n
    return Math.abs((sxy / n - mx * my) / Math.sqrt(mx * (1 - mx) * my * (1 - my)))
  }
}

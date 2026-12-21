// Star field: one WebGL point per house. No library: one buffer set, one program.
import type { Gone, Sky } from './dati.ts'

export const knobs = { size: 0.95, glow: 0.55, faint: 0.2, twinkle: 0.35, zoom: 0.4, dim: 0.3, light: 0.42 }

export interface View {
  cx: number
  cy: number
  scale: number // css px per map unit
  ox: number // where the camera centre sits on screen, css px
  oy: number
}
export interface Edge { top: number; foot: number }

const VERT = `
attribute vec2 p; attribute float m; attribute float hl; attribute float seed;
uniform vec2 c; uniform vec2 o; uniform vec2 res; uniform float s, dpr, t, size, zoom, twinkle, faint, active, dim, plate, gone, light, top, foot, few;
varying float a; varying float big; varying float lit;
void main(){
  vec2 q = vec2(p.x - c.x, c.y - p.y) * s + o;
  gl_Position = vec4(q / res * 2. - 1., 0., 1.); gl_Position.y *= -1.;
  float z = pow(max(s, .2), zoom);
  float tw = 1. + twinkle * sin(t * (.6 + seed * 1.7) + seed * 40.) * (.35 + m);
  float r = size * (.55 + 2.1 * m * m) * z;
  lit = max(hl, m * m);
  if (hl > .5) r = max(r, size * mix(2.6, 6., few) * pow(max(s, .6), .25));
  if (gone > .5) r = size * 1.5 * z;
  a = mix(faint, 1., m) * tw;
  // Far away the stars lie on top of each other, so each gives less light.
  a *= clamp(light * pow(s, .8), .1, 1.) * mix(1., dim, active);
  if (hl > .5) a = .95 + .25 * few * (tw - 1.);
  // The sky ends where the writing begins, like a horizon.
  a *= 1. - smoothstep(foot - 70., foot + 10., q.y);
  a *= mix(1., smoothstep(top - 60., top + 60., q.y), active * .75);
  if (gone > .5) a = plate * .85;
  // Under one pixel a point can only get fainter, not smaller.
  float px = r * dpr * 2.; if (px < 1.5) { a *= px / 1.5; px = 1.5; }
  big = clamp((px - 5.) / 8., 0., 1.);
  gl_PointSize = min(px * mix(1., 2.6, big), 120.);
}`
const FRAG = `
precision highp float;
varying float a; varying float big; varying float lit;
uniform float plate, glow, gone; uniform vec3 warm, cool, ink, mark;
void main(){
  vec2 d = (gl_PointCoord - .5) * 2.;
  float r = length(d);
  float k = mix(1., 2.6, big);
  float core = 1. - smoothstep(.55, 1., r * k);
  // The soft skirt and the four rays of a star seen through a lens; only stars big enough to show them.
  float halo = glow * big * pow(max(0., 1. - r), 3.);
  float ray = big * glow * (max(0., 1. - abs(d.x) * 14.) * pow(max(0., 1. - abs(d.y)), 3.) + max(0., 1. - abs(d.y) * 14.) * pow(max(0., 1. - abs(d.x)), 3.));
  float v = clamp(max(core, halo + ray) * a, 0., 1.);
  if (gone > .5) { float ring = smoothstep(.62, .74, r) * (1. - smoothstep(.88, 1., r)); v = max(ring, 1. - smoothstep(.16, .3, r)) * a; gl_FragColor = vec4(mark * v, v); return; }
  vec3 night = mix(cool, warm, clamp(lit * 1.3, 0., 1.)) * v;
  // A white-hot heart keeps the few big stars from looking like flat dots.
  night += vec3(.0, .12, .4) * core * big * lit * a;
  vec3 neg = ink * v;
  gl_FragColor = vec4(mix(night, neg, plate), mix(lit >= 1. ? v * .8 : 0., v, plate));
}`

export interface Stars {
  draw(v: View, w: number, h: number, dpr: number, t: number, plate: number, active: number, edge: Edge): void
  highlight(ids: Iterable<number> | null): void
  setGone(g: Gone[]): void
}

export function magnitudes(sky: Sky): Float32Array {
  const m = new Float32Array(sky.n)
  const top = Math.log2(sky.names.first[1])
  for (let i = 0; i < sky.names.list.length; i++) {
    const a = sky.names.first[i]
    const b = sky.names.first[i + 1]
    m.fill(Math.log2(b - a) / top, a, b)
  }
  return m
}

export function createStars(canvas: HTMLCanvasElement, sky: Sky): Stars | null {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: false })
  if (!gl) return null
  const prog = gl.createProgram()!
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const sh = gl.createShader(type)!
    gl.shaderSource(sh, src)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'shader')
    gl.attachShader(prog, sh)
  }
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? 'link')
  gl.useProgram(prog)
  const loc = new Map<string, WebGLUniformLocation | null>()
  const u = (n: string) => loc.get(n) ?? (loc.set(n, gl.getUniformLocation(prog, n)), loc.get(n)!)
  const at = (n: string) => gl.getAttribLocation(prog, n)

  const buffer = (data: Float32Array | Uint8Array, usage: number) => {
    const b = gl.createBuffer()!
    gl.bindBuffer(gl.ARRAY_BUFFER, b)
    gl.bufferData(gl.ARRAY_BUFFER, data, usage)
    return b
  }
  const pos = new Float32Array(sky.n * 2)
  const seed = new Float32Array(sky.n)
  for (let i = 0; i < sky.n; i++) {
    pos[i * 2] = sky.x[i]
    pos[i * 2 + 1] = sky.y[i]
    seed[i] = (i * 0.618034) % 1
  }
  let few = 0
  const hl = new Uint8Array(sky.n)
  const bPos = buffer(pos, gl.STATIC_DRAW)
  const bMag = buffer(magnitudes(sky), gl.STATIC_DRAW)
  const bSeed = buffer(seed, gl.STATIC_DRAW)
  const bHl = buffer(hl, gl.DYNAMIC_DRAW)
  let bGone: WebGLBuffer | null = null
  let nGone = 0

  const bind = (name: string, b: WebGLBuffer, size: number, type: number = gl.FLOAT) => {
    const l = at(name)
    gl.bindBuffer(gl.ARRAY_BUFFER, b)
    gl.enableVertexAttribArray(l)
    gl.vertexAttribPointer(l, size, type, false, 0, 0)
  }
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  const rgb = (n: string, h: string) => gl.uniform3f(u(n), ...([1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number]))
  rgb('warm', '#ffd98f')
  rgb('cool', '#b9d2f5')
  rgb('ink', '#16263a')
  rgb('mark', '#b3261e')

  return {
    draw(v, w, h, dpr, t, plate, active, edge) {
      const W = Math.round(w * dpr)
      const H = Math.round(h * dpr)
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W
        canvas.height = H
      }
      gl.viewport(0, 0, W, H)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      const f = (n: string, x: number) => gl.uniform1f(u(n), x)
      gl.uniform2f(u('c'), v.cx, v.cy)
      gl.uniform2f(u('o'), v.ox, v.oy)
      gl.uniform2f(u('res'), w, h)
      f('s', v.scale)
      f('dpr', dpr)
      f('t', t)
      f('plate', plate)
      f('active', active)
      f('gone', 0)
      f('few', few)
      f('top', edge.top)
      f('foot', edge.foot)
      for (const k of ['size', 'glow', 'faint', 'twinkle', 'zoom', 'dim', 'light'] as const) f(k, knobs[k])
      bind('p', bPos, 2)
      bind('m', bMag, 1)
      bind('seed', bSeed, 1)
      bind('hl', bHl, 1, gl.UNSIGNED_BYTE)
      gl.drawArrays(gl.POINTS, 0, sky.n)
      if (plate > 0 && bGone) {
        f('gone', 1)
        bind('p', bGone, 2)
        for (const a of ['m', 'seed', 'hl']) {
          gl.disableVertexAttribArray(at(a))
          gl.vertexAttrib1f(at(a), 0)
        }
        gl.drawArrays(gl.POINTS, 0, nGone)
      }
    },
    highlight(ids) {
      hl.fill(0)
      let n = 0
      if (ids) for (const i of ids) {
        hl[i] = 1
        n++
      }
      few = n ? Math.max(0, Math.min(1, 1 - Math.log10(n / 20) / 2)) : 0
      gl.bindBuffer(gl.ARRAY_BUFFER, bHl)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, hl)
    },
    setGone(g) {
      const d = new Float32Array(g.length * 2)
      g.forEach((q, i) => {
        d[i * 2] = q.x
        d[i * 2 + 1] = q.y
      })
      bGone = buffer(d, gl.STATIC_DRAW)
      nGone = g.length
    },
  }
}

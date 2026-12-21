// The live hair on the graphics card: every strand is one instance of a thin ribbon that follows its points.
// Same shapes and order as hairLayer() in shared/draw.js, which the server and saved pictures use.
import { K } from '../shared/hair.js';

const VERT = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
in vec2 a_v; in float a_left; in float a_off; in float a_doom; in float a_step; in vec3 a_col;
uniform sampler2D u_pts; uniform int u_first; uniform vec4 u_view; uniform vec2 u_size; uniform vec3 u_wind; uniform float u_width;
out float v_u; out float v_side; flat out float v_left; flat out float v_doom; flat out vec3 v_col; flat out float v_half;
float bend; int id;
vec2 P(int k) { k = clamp(k, 0, ${K - 1}); float d = float(k) * a_step / 420.0; return texelFetch(u_pts, ivec2(k, id), 0).xy + vec2(bend * d * sqrt(d), 0.0); }
vec2 Q(int s) {
  s = clamp(s, 0, ${2 * (K - 1)}); int k = s / 2;
  if (s % 2 == 1) return 0.5 * (P(k) + P(k + 1));
  if (k == 0 || k == ${K - 1}) return P(k);
  return 0.125 * P(k - 1) + 0.75 * P(k) + 0.125 * P(k + 1);
}
void main() {
  id = u_first + gl_InstanceID;
  float rootX = texelFetch(u_pts, ivec2(0, id), 0).x;
  bend = a_off * u_wind.z + u_wind.x * sin(u_wind.y + rootX * 0.012 + float(id % 7) * 0.12);
  int s = int(a_v.x);
  vec2 t = Q(s + 1) - Q(s - 1); t = t / max(length(t), 0.001);
  float px = u_view.z, h = u_width * 0.5 * px;
  vec2 p = (Q(s) * px + u_view.xy) + vec2(-t.y, t.x) * a_v.y * (h + 0.75);
  v_half = h; v_side = a_v.y * (h + 0.75); v_u = a_v.x / ${2 * (K - 1)}.0; v_left = a_left; v_doom = a_doom; v_col = a_col;
  gl_Position = vec4(p.x / u_size.x * 2.0 - 1.0, 1.0 - p.y / u_size.y * 2.0, 0.0, 1.0);
}`;
const FRAG = `#version 300 es
precision highp float;
in float v_u; in float v_side; flat in float v_left; flat in float v_doom; flat in vec3 v_col; flat in float v_half;
uniform vec3 u_mark; out vec4 o;
void main() {
  float e = max(fwidth(v_u), 1e-5);
  float a = clamp(v_half - abs(v_side) + 0.5, 0.0, 1.0) * clamp((v_left - v_u) / e + 0.5, 0.0, 1.0);
  if (a <= 0.0) discard;
  o = vec4(mix(v_col, u_mark, 0.6 * step(v_doom, v_u)), 1.0) * a;
}`;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

/** null when the browser can't do it; the page then draws with canvas strokes. */
export function makeStrands(H, c) {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, failIfMajorPerformanceCaveat: !/gl=soft/.test(location.search) });
  if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < H.n || gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS) < 1) return null;
  const pr = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s); }
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(pr)); return null; }
  gl.useProgram(pr);
  const U = Object.fromEntries(['pts', 'first', 'view', 'size', 'wind', 'width', 'mark'].map((n) => [n, gl.getUniformLocation(pr, 'u_' + n)]));

  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  const pts = new Float32Array(H.n * K * 2);
  for (let i = 0; i < H.n * K; i++) { pts[i * 2] = H.px[i]; pts[i * 2 + 1] = H.py[i]; }
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, K, H.n, 0, gl.RG, gl.FLOAT, pts);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  const shape = [], N = (2 * (K - 1) + 1) * 2;
  for (let s = 0; s <= 2 * (K - 1); s++) shape.push(s, -1, s, 1);
  const attr = (name) => gl.getAttribLocation(pr, name);
  const fill = (data, usage) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage); return b; };
  fill(new Float32Array(shape), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(attr('a_v')); gl.vertexAttribPointer(attr('a_v'), 2, gl.FLOAT, false, 0, 0);
  const col = new Float32Array(H.n * 3);
  for (const b of H.batches) { const v = rgb(c.shades[b.shade]); for (let i = b.from; i < b.to; i++) col.set(v, i * 3); }
  const doom = new Float32Array(H.n);
  const per = [
    { at: attr('a_col'), size: 3, buf: fill(col, gl.STATIC_DRAW) }, { at: attr('a_step'), size: 1, buf: fill(H.step, gl.STATIC_DRAW) },
    { at: attr('a_left'), size: 1, buf: fill(new Float32Array(H.n), gl.DYNAMIC_DRAW) }, { at: attr('a_off'), size: 1, buf: fill(new Float32Array(H.n), gl.DYNAMIC_DRAW) },
    { at: attr('a_doom'), size: 1, buf: fill(doom, gl.DYNAMIC_DRAW) },
  ];
  for (const a of per) { gl.enableVertexAttribArray(a.at); gl.vertexAttribDivisor(a.at, 1); }
  const split = H.batches.find((b) => b.layer > 0)?.from ?? H.n;
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const update = (k, data) => { gl.bindBuffer(gl.ARRAY_BUFFER, per[k].buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data); };

  return {
    lost: () => gl.isContextLost(),
    /** Call once a frame before paint(). `doomed` is the preview list. view is in canvas pixels. */
    begin({ cut, off, doomed, mark, w, h, x, y, s, wind, phase, loose, width }) {
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      doom.fill(2); for (const [i, f] of doomed) doom[i] = f;
      update(2, cut); update(3, off); update(4, doom);
      gl.uniform2f(U.size, w, h); gl.uniform3f(U.wind, wind, phase, loose); gl.uniform1f(U.width, width); gl.uniform3fv(U.mark, rgb(mark));
      this.view = [x, y, s];
    },
    /** Hair behind the head (front = false) or over it. Returns the canvas to copy from. */
    paint(front, dy) {
      const from = front ? split : 0, n = (front ? H.n : split) - from, [x, y, s] = this.view;
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (!n) return canvas;
      gl.uniform4f(U.view, x, y + dy * s, s, 0); gl.uniform1i(U.first, from);
      for (const a of per) { gl.bindBuffer(gl.ARRAY_BUFFER, a.buf); gl.vertexAttribPointer(a.at, a.size, gl.FLOAT, false, 0, from * a.size * 4); }
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, N, n);
      return canvas;
    },
  };
}

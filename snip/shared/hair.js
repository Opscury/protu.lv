// Hair: grown from a seed, so the browser and the server always grow the same head.
// A strand is K points at equal distances. `cut[i]` is how much of it is left (0..1).
// A snip is a straight line; every strand it crosses ends there.

export const K = 12;
const SUB = 4;
export const CX = 500, CY = 430;
export const MAX_BLADE = 160, MIN_BLADE = 40;
const STUBBLE = 0.03;

export function rng(seed) {
  let a = 2166136261;
  for (let i = 0; i < seed.length; i++) a = Math.imul(a ^ seed.charCodeAt(i), 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Lowest point of the hairline above x (temples come further down than the forehead).
const hairline = (h, dx) => CY - h.ry * 0.46 + h.ry * 0.5 * Math.pow(Math.min(1, Math.abs(dx) / h.rx), 3);
const outlineTop = (h, dx) => CY - h.ry * Math.sqrt(Math.max(0, 1 - (dx / h.rx) ** 2));

function root(g, h, r) {
  const { rx, ry } = h;
  const side = r() < 0.5 ? -1 : 1;
  switch (g.at) {
    case 'cap': {
      const dx = (r() * 2 - 1) * rx * 0.985;
      const top = outlineTop(h, dx), low = hairline(h, dx);
      const v = Math.sqrt(r());
      const y = top + (low - top) * v;
      if (g.stand) {
        const nx = dx / rx, ny = (y - CY - ry * 0.25) / ry, m = Math.hypot(nx, ny) || 1;
        const up = 1 - g.stand;
        return { x: CX + dx, y, dx: nx / m, dy: ny / m - up, grav: 0.012, depth: v };
      }
      const s = dx / rx < g.part ? -1 : 1;
      return { x: CX + dx, y, dx: s * 0.95, dy: -g.lift * (0.5 + r()), grav: 0.11, side: s, depth: 1 - v, keep: true };
    }
    case 'back': {
      const a = (r() * 2 - 1) * 1.9;
      const s = a < 0 ? -1 : 1;
      const w = g.spread ?? 1;
      return { x: CX + Math.sin(a) * rx * 0.9 * (0.75 + 0.25 * w), y: CY - Math.cos(a) * ry * 0.88, dx: s * (0.5 + 0.5 * r()) * w, dy: -0.1, grav: 0.13, depth: r() };
    }
    case 'halo': {
      const a = (r() * 2 - 1) * (g.full ? 2.5 : 2.0);
      return { x: CX + Math.sin(a) * rx * 0.92, y: CY - Math.cos(a) * ry * 0.92, dx: Math.sin(a), dy: -Math.cos(a), grav: g.droop ? 0.1 : 0.006, depth: r() };
    }
    case 'fringe': {
      const dx = (r() * 2 - 1) * rx * 0.8;
      const y = hairline(h, dx) - r() * ry * 0.32;
      return { x: CX + dx, y, dx: g.sweep ? g.sweep * 1.2 : dx / rx * 0.5, dy: 0.25, grav: g.sweep ? 0.07 : 0.16, depth: r() };
    }
    case 'sides': {
      const y = CY - ry * 0.42 + r() * ry * 0.62;
      const e = Math.sqrt(Math.max(0, 1 - ((y - CY) / ry) ** 2));
      return { x: CX + side * rx * e * (0.93 + r() * 0.07), y, dx: side, dy: -0.35 + r() * 0.3, grav: 0.045, depth: r() };
    }
    case 'top':
      return { x: CX + (r() - 0.5) * 40, y: CY - ry * 0.98, dx: (r() - 0.5) * 0.9, dy: -1, grav: 0.05, depth: r() };
    case 'beard': {
      const a = (r() * 2 - 1) * 1.45;
      const v = r();
      const k = 0.66 + 0.34 * v;
      return { x: CX + Math.sin(a) * rx * k, y: CY + Math.max(Math.cos(a) * ry * k, ry * 0.1 + Math.abs(Math.sin(a)) * 8), dx: Math.sin(a) * 0.55, dy: 0.6, grav: 0.12, depth: 1 - v };
    }
    case 'stache': {
      const u = r();
      return { x: CX + side * u * rx * 0.3, y: CY + ry * 0.4 + u * 6 + r() * 12, dx: side, dy: 0.18 + r() * 0.25, grav: 0.06, depth: r() };
    }
  }
  throw new Error('unknown hair group ' + g.at);
}

const LAYER = { back: 0, halo: 0, sides: 0, beard: 1, stache: 2, cap: 3, top: 3, fringe: 4 };
export const LAYERS = 5, BINS = 3;

export function growHair(id, c) {
  const n = c.hair.reduce((s, g) => s + g.n, 0);
  const H = {
    n, px: new Float32Array(n * K), py: new Float32Array(n * K),
    step: new Float32Array(n), batches: [], total: 0,
  };
  const r = rng(id);
  const list = [];
  for (const g of c.hair) for (let i = 0; i < g.n; i++) {
    const o = root(g, c.head, r);
    o.len = g.len[0] + (g.len[1] - g.len[0]) * r();
    o.wave = g.wave; o.phase = r() * 1.2 + o.x * 0.02; o.wob = (r() - 0.5) * 0.05;
    o.layer = LAYER[g.at];
    // Clumps: neighbours share a shade, so hair reads as locks and not as noise.
    const lock = Math.sin(o.x * 0.09 + o.y * 0.021 + g.n) * 0.5 + 0.5;
    o.shade = Math.min(4, Math.max(0, Math.floor(o.depth * 1.6 + lock * 2.2 + r() * 1.7)));
    o.bin = Math.min(BINS - 1, Math.floor(o.depth * BINS));
    list.push(o);
  }
  list.sort((a, b) => a.layer - b.layer || a.bin - b.bin || a.shade - b.shade);
  const kx = c.head.rx * 0.84, ky = c.head.ry * 0.9, kcy = CY + 26;
  list.forEach((o, i) => {
    const last = H.batches.at(-1);
    if (last && last.layer === o.layer && last.bin === o.bin && last.shade === o.shade) last.to = i + 1;
    else H.batches.push({ layer: o.layer, bin: o.bin, shade: o.shade, from: i, to: i + 1 });
    const step = o.len / (K - 1), sub = step / SUB;
    H.step[i] = step; H.total += o.len;
    let x = o.x, y = o.y, m = Math.hypot(o.dx, o.dy) || 1, dx = o.dx / m, dy = o.dy / m;
    for (let k = 0; k < K; k++) {
      const u = k / (K - 1);
      const w = o.wave[0] * Math.sin(o.phase + u * o.wave[1] * 6.283) * Math.min(1, u * 3);
      H.px[i * K + k] = x - dy * w;
      H.py[i * K + k] = y + dx * w;
      for (let s = 0; s < SUB; s++) {
        dy += o.grav * sub * 0.12; dx += o.wob * sub * 0.03;
        m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
        x += dx * sub; y += dy * sub;
        if (o.keep) {
          const e = 1 - ((y - kcy) / ky) ** 2;
          if (e > 0) {
            const edge = kx * Math.sqrt(e);
            if ((x - CX) * o.side < edge) x = CX + o.side * edge;
          }
        }
      }
    }
  });
  H.top = H.py.reduce((a, b) => Math.min(a, b), CY - c.head.ry);
  if (c.species === 'cow') H.top = Math.min(H.top, CY - c.head.ry * 1.45);
  return H;
}

export const freshCut = (H) => new Float32Array(H.n).fill(1);

// Where along strand i (0..1) the line crosses first, or 2 if it doesn't.
function crossing(H, i, left, s) {
  const { px, py } = H, o = i * K, end = left * (K - 1);
  const sx = s.x2 - s.x1, sy = s.y2 - s.y1;
  for (let k = 0; k < end && k < K - 1; k++) {
    const ax = px[o + k], ay = py[o + k], bx = px[o + k + 1] - ax, by = py[o + k + 1] - ay;
    const den = bx * sy - by * sx;
    if (den === 0) continue;
    const t = ((s.x1 - ax) * sy - (s.y1 - ay) * sx) / den;
    const v = ((s.x1 - ax) * by - (s.y1 - ay) * bx) / den;
    if (t >= 0 && t <= 1 && v >= 0 && v <= 1) {
      const f = (k + t) / (K - 1);
      return f < left - 1e-4 ? f : 2; // not the same cut again
    }
  }
  return 2;
}

/** Strands a snip would shorten: [index, what would be left]. */
export function preview(H, cut, s) {
  const out = [];
  for (let i = 0; i < H.n; i++) {
    const f = Math.max(STUBBLE, crossing(H, i, cut[i], s));
    if (f < cut[i]) out.push([i, f]);
  }
  return out;
}

/** Cuts in place. Once more than half the hair is gone, each snip also makes the rest grow a bit,
 *  so a busy day never ends with a bald head nobody can cut. */
export function applySnip(H, cut, s) {
  const hits = preview(H, cut, s);
  let removed = 0;
  const touched = new Set();
  for (const [i, f] of hits) {
    removed += (cut[i] - f) * H.step[i] * (K - 1);
    cut[i] = f; touched.add(i);
  }
  const left = lengthLeft(H, cut);
  const g = Math.min(1, Math.max(0, (0.5 - left) / 0.25));
  if (g > 0 && removed > 0) {
    let room = 0;
    for (let i = 0; i < H.n; i++) if (!touched.has(i)) room += (1 - cut[i]) * H.step[i] * (K - 1);
    const f = Math.min(1, (removed * g) / (room || 1));
    for (let i = 0; i < H.n; i++) if (!touched.has(i)) cut[i] += (1 - cut[i]) * f;
  }
  return { hits, removed };
}

export function lengthLeft(H, cut) {
  let s = 0;
  for (let i = 0; i < H.n; i++) s += cut[i] * H.step[i] * (K - 1);
  return s / H.total;
}

/** Share of hair length on the viewer's left and right that is still there. */
export function balance(H, cut) {
  let l = 0, lt = 0, r = 0, rt = 0;
  for (let i = 0; i < H.n; i++) {
    const L = H.step[i] * (K - 1);
    if (H.px[i * K + K - 1] < CX) { l += cut[i] * L; lt += L; } else { r += cut[i] * L; rt += L; }
  }
  return { left: l / lt, right: r / rt };
}

/** Cleans up a line from outside; null when it isn't one. */
export function cleanSnip(b) {
  const v = [b?.x1, b?.y1, b?.x2, b?.y2];
  if (!v.every((n) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) < 3000)) return null;
  let [x1, y1, x2, y2] = v;
  const d = Math.hypot(x2 - x1, y2 - y1);
  if (d < MIN_BLADE) return null;
  const k = Math.min(1, MAX_BLADE / d);
  const q = (n) => Math.round(n * 10) / 10;
  return { x1: q(x1), y1: q(y1), x2: q(x1 + (x2 - x1) * k), y2: q(y1 + (y2 - y1) * k) };
}

export function packCut(cut) {
  const b = new Uint8Array(cut.length);
  for (let i = 0; i < b.length; i++) b[i] = Math.round(cut[i] * 255);
  return b;
}
export function unpackCut(bytes) {
  const c = new Float32Array(bytes.length);
  for (let i = 0; i < c.length; i++) c[i] = bytes[i] / 255;
  return c;
}

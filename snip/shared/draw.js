// Draws the customer on any Canvas 2D context: the page, link previews and the portraits on the wall.
import { K, CX, CY, LAYERS } from './hair.js';

export const INK = '#15242b', WALL = '#bfe3d0', PANEL = '#2f7d6b', PAPER = '#fffdf6';
export const WORLD = { w: 1000, top: 60, bottom: 1130 };

const mix = (a, b, t) => {
  const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return '#' + [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join('');
};
const ell = (g, x, y, rx, ry, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 6.2832); };

/** Strand i as a smooth path up to what is left of it. */
function strandPath(g, H, i, left, bend) {
  const { px, py } = H, o = i * K, end = left * (K - 1), step = H.step[i];
  const B = (k) => { const d = (k * step) / 420; return bend * d * Math.sqrt(d); };
  g.moveTo(px[o], py[o]);
  const full = Math.floor(end);
  for (let k = 1; k <= full; k++) {
    const x = px[o + k] + B(k), y = py[o + k];
    if (k < full || end > full) {
      const nx = k < K - 1 ? px[o + k + 1] + B(k + 1) : x, ny = k < K - 1 ? py[o + k + 1] : y;
      const last = k === full;
      const f = last ? Math.min(0.5, end - full) : 0.5;
      g.quadraticCurveTo(x, y, x + (nx - x) * f, y + (ny - y) * f);
    } else g.lineTo(x, y);
  }
  if (end > full && (full === 0 || end - full > 0.5)) {
    const f = end - full, a = o + full;
    g.lineTo(px[a] + (px[a + 1] - px[a]) * f + B(end), py[a] + (py[a + 1] - py[a]) * f);
  }
}
export { strandPath };

function hairLayer(g, c, H, cut, layer, sway, width) {
  g.lineCap = 'butt'; g.lineJoin = 'round'; g.lineWidth = width;
  for (const b of H.batches) {
    if (b.layer !== layer) continue;
    g.beginPath();
    for (let i = b.from; i < b.to; i++) strandPath(g, H, i, cut[i], sway ? sway(i) : 0);
    g.strokeStyle = c.shades[b.shade];
    g.stroke();
  }
}

function cape(g, c) {
  const dark = mix(c.cape, INK, 0.35);
  const body = () => {
    g.beginPath();
    g.moveTo(CX - 70, 632);
    g.bezierCurveTo(CX - 190, 660, CX - 300, 700, CX - 335, 860);
    g.lineTo(CX - 390, 1400); g.lineTo(CX - 390, 2600); g.lineTo(CX + 390, 2600); g.lineTo(CX + 390, 1400); g.lineTo(CX + 335, 860);
    g.bezierCurveTo(CX + 300, 700, CX + 190, 660, CX + 70, 632);
    g.closePath();
  };
  g.save(); body(); g.fillStyle = c.cape; g.fill(); g.clip();
  g.strokeStyle = mix(c.cape, '#ffffff', 0.5); g.lineWidth = 4;
  for (let k = -9; k <= 9; k++) {
    g.beginPath(); g.moveTo(CX + k * 14, 620);
    g.bezierCurveTo(CX + k * 34, 740, CX + k * 42, 900, CX + k * 48, 1400); g.lineTo(CX + k * 48, 2600); g.stroke();
  }
  g.globalAlpha = 0.28; g.fillStyle = dark;
  g.beginPath(); g.moveTo(CX - 335, 860); g.bezierCurveTo(CX - 230, 930, CX - 250, 1150, CX - 230, 1400); g.lineTo(CX - 230, 2600); g.lineTo(CX - 420, 2600); g.fill();
  g.beginPath(); g.moveTo(CX + 335, 860); g.bezierCurveTo(CX + 230, 930, CX + 250, 1150, CX + 230, 1400); g.lineTo(CX + 230, 2600); g.lineTo(CX + 420, 2600); g.fill();
  g.restore();
}

function chair(g) {
  g.fillStyle = '#15242b';
  g.beginPath(); g.roundRect(CX - 265, 690, 530, 720, 90); g.fill();
}

function neck(g, c) {
  const s = c.species === 'sheep' ? mix(c.skin, '#ffffff', 0.05) : c.skin;
  g.fillStyle = mix(s, '#5a1f28', 0.25);
  g.beginPath(); g.moveTo(CX - 58, CY + 90); g.lineTo(CX - 66, 640); g.quadraticCurveTo(CX, 690, CX + 66, 640); g.lineTo(CX + 58, CY + 90); g.fill();
  g.strokeStyle = PAPER; g.lineWidth = 20; g.lineCap = 'round';
  g.beginPath(); g.moveTo(CX - 74, 632); g.quadraticCurveTo(CX, 692, CX + 74, 632); g.stroke();
  if (c.chain) { g.strokeStyle = c.chain; g.lineWidth = 6; g.beginPath(); g.moveTo(CX - 60, 612); g.quadraticCurveTo(CX, 660, CX + 60, 612); g.stroke(); }
}

function eyes(g, c, f, y, dx, r) {
  const wide = f.mood === 'shock' ? 1.32 : f.mood === 'nervous' ? 1.12 : 1;
  for (const s of [-1, 1]) {
    const x = CX + s * dx;
    if (f.blink) {
      g.strokeStyle = mix(c.skin, INK, 0.65); g.lineWidth = 6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x - r, y); g.quadraticCurveTo(x, y + 9, x + r, y); g.stroke();
      continue;
    }
    ell(g, x, y, r, r * 0.86 * wide); g.fillStyle = '#fffef9'; g.fill();
    if (c.liner) { g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); }
    g.save(); g.clip();
    ell(g, x + f.look[0] * r * 0.48, y + f.look[1] * r * 0.42, r * (f.mood === 'shock' ? 0.36 : 0.5), r * (f.mood === 'shock' ? 0.36 : 0.5));
    g.fillStyle = INK; g.fill();
    if (f.mood !== 'shock' && f.mood !== 'nervous') { g.fillStyle = mix(c.skin, '#5a1f28', 0.18); g.fillRect(x - r - 2, y - r - 6, r * 2 + 4, r * 0.62 + 6); }
    g.restore();
  }
}

function person(g, c, f) {
  const { rx, ry } = c.head, shade = mix(c.skin, '#7a2230', 0.2), deep = mix(c.skin, '#4a1420', 0.5);
  for (const s of [-1, 1]) {
    ell(g, CX + s * (rx + 4), CY + 18, 22, 36, s * 0.15); g.fillStyle = c.skin; g.fill();
    ell(g, CX + s * (rx + 6), CY + 20, 10, 20, s * 0.15); g.fillStyle = shade; g.fill();
    if (c.earrings) { ell(g, CX + s * (rx + 9), CY + 66, 11, 11); g.fillStyle = c.earrings; g.fill(); }
  }
  // Head: an ellipse with a bit of jaw.
  const head = () => {
    g.beginPath(); g.moveTo(CX - rx, CY);
    g.bezierCurveTo(CX - rx, CY - ry * 1.32, CX + rx, CY - ry * 1.32, CX + rx, CY);
    g.bezierCurveTo(CX + rx, CY + ry * 0.75, CX + rx * 0.62, CY + ry, CX, CY + ry);
    g.bezierCurveTo(CX - rx * 0.62, CY + ry, CX - rx, CY + ry * 0.75, CX - rx, CY); g.closePath();
  };
  head(); g.fillStyle = c.skin; g.fill();
  g.save(); g.clip();
  if (!c.bald) {
    // Scalp under the hair, for when there is none left.
    g.fillStyle = mix(c.skin, c.shades[1], 0.3);
    g.beginPath(); g.moveTo(CX - rx * 1.1, CY + ry * 0.04);
    g.bezierCurveTo(CX - rx * 0.86, CY - ry * 0.42, CX - rx * 0.6, CY - ry * 0.47, CX, CY - ry * 0.47);
    g.bezierCurveTo(CX + rx * 0.6, CY - ry * 0.47, CX + rx * 0.86, CY - ry * 0.42, CX + rx * 1.1, CY + ry * 0.04);
    g.lineTo(CX + rx * 1.1, CY - ry * 1.4); g.lineTo(CX - rx * 1.1, CY - ry * 1.4); g.fill();
  } else {
    g.fillStyle = mix(c.skin, '#ffffff', 0.45); ell(g, CX - 34, CY - ry * 0.72, 34, 15, -0.35); g.fill();
  }
  const cheek = c.blush ?? mix(c.skin, '#e2443f', 0.28);
  g.globalAlpha = 0.6; g.fillStyle = cheek;
  ell(g, CX - rx * 0.6, CY + ry * 0.24, 27, 19); g.fill(); ell(g, CX + rx * 0.6, CY + ry * 0.24, 27, 19); g.fill();
  g.globalAlpha = 1; g.restore();
  if (c.freckles) { g.fillStyle = shade; for (const s of [-1, 1]) for (const [a, b] of [[44, 30], [56, 24], [66, 33], [52, 40]]) { ell(g, CX + s * a, CY + b, 3, 3); g.fill(); } }

  const ey = CY - ry * 0.02, dx = rx * 0.42, er = rx * 0.17 + 3;
  if (c.wrinkles) {
    g.strokeStyle = shade; g.lineWidth = 4; g.lineCap = 'round';
    for (const s of [-1, 1]) { g.beginPath(); g.arc(CX + s * dx, ey + 8, er + 9, 0.6, 2.5); g.stroke(); }
    if (c.bald) for (const k of [0, 1]) { g.beginPath(); g.moveTo(CX - 48, CY - ry * (0.36 + k * 0.1)); g.quadraticCurveTo(CX, CY - ry * (0.4 + k * 0.1), CX + 48, CY - ry * (0.36 + k * 0.1)); g.stroke(); }
  }
  eyes(g, c, f, ey, dx, er);

  const lift = f.mood === 'shock' ? -20 : f.mood === 'nervous' ? -9 : f.mood === 'sad' ? -4 : 0;
  g.strokeStyle = mix(c.shades[1], INK, 0.25); g.lineWidth = c.brow; g.lineCap = 'round';
  for (const s of [-1, 1]) {
    const tilt = f.mood === 'sad' || f.mood === 'nervous' ? 11 : f.mood === 'shock' ? 4 : -3;
    g.beginPath(); g.moveTo(CX + s * (dx - er), ey - er - 14 + lift - tilt);
    g.quadraticCurveTo(CX + s * dx, ey - er - 23 + lift, CX + s * (dx + er), ey - er - 12 + lift + tilt * 0.6); g.stroke();
  }
  if (c.glasses) {
    g.strokeStyle = c.glasses; g.lineWidth = 7;
    for (const s of [-1, 1]) { ell(g, CX + s * dx, ey + 3, er + 11, er + 9); g.stroke(); }
    g.beginPath(); g.moveTo(CX - dx + er + 11, ey); g.quadraticCurveTo(CX, ey - 10, CX + dx - er - 11, ey); g.stroke();
  }
  // Nose
  g.fillStyle = shade;
  const ny = CY + ry * 0.24;
  if (c.nose === 'big') { g.beginPath(); g.moveTo(CX - 9, ey + 8); g.bezierCurveTo(CX - 20, ny - 10, CX - 36, ny + 2, CX - 26, ny + 14); g.quadraticCurveTo(CX, ny + 28, CX + 26, ny + 14); g.bezierCurveTo(CX + 36, ny + 2, CX + 20, ny - 10, CX + 9, ey + 8); g.fill(); }
  else if (c.nose === 'thin') { g.beginPath(); g.moveTo(CX + 2, ey + 12); g.lineTo(CX - 15, ny + 10); g.quadraticCurveTo(CX, ny + 18, CX + 11, ny + 9); g.fill(); }
  else { ell(g, CX, ny + 2, 17, 12); g.fill(); }
  // Mouth
  const my = CY + ry * 0.58, mw = rx * 0.3;
  if (f.mood === 'shock') { ell(g, CX, my + 4, mw * 0.55, mw * 0.62); g.fillStyle = '#5b1722'; g.fill(); if (c.lips) { g.strokeStyle = c.lips; g.lineWidth = 8; g.stroke(); } }
  else {
    g.strokeStyle = c.lips ?? deep; g.lineWidth = c.lips ? 12 : 7; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    if (f.mood === 'nervous') { g.moveTo(CX - mw, my + 3); g.quadraticCurveTo(CX - mw * 0.5, my - 9, CX, my + 3); g.quadraticCurveTo(CX + mw * 0.5, my + 14, CX + mw, my + 1); }
    else if (f.mood === 'sad') { g.moveTo(CX - mw, my + 9); g.quadraticCurveTo(CX, my - 12, CX + mw, my + 9); }
    else { g.moveTo(CX - mw, my - 3); g.quadraticCurveTo(CX, my + 15, CX + mw, my - 3); }
    g.stroke();
  }
}

function animal(g, c, f) {
  const { rx, ry } = c.head, sheep = c.species === 'sheep';
  const light = sheep ? mix(c.skin, '#ffffff', 0.12) : '#eec3a0';
  for (const s of [-1, 1]) {
    if (!sheep) { // horns
      g.strokeStyle = '#f3e4c4'; g.lineWidth = 34; g.lineCap = 'round';
      g.beginPath(); g.moveTo(CX + s * rx * 0.7, CY - ry * 0.62); g.bezierCurveTo(CX + s * 210, CY - ry * 0.7, CX + s * 270, CY - ry * 0.9, CX + s * 285, CY - ry * 1.32); g.stroke();
      g.strokeStyle = INK; g.lineWidth = 22; g.beginPath(); g.moveTo(CX + s * 281, CY - ry * 1.2); g.lineTo(CX + s * 287, CY - ry * 1.42); g.stroke();
    }
    ell(g, CX + s * (rx + 62), CY - 28, 66, 27, s * 0.22); g.fillStyle = c.skin; g.fill();
    ell(g, CX + s * (rx + 62), CY - 25, 42, 13, s * 0.22); g.fillStyle = mix(c.skin, '#e58f8f', 0.45); g.fill();
  }
  g.beginPath(); g.moveTo(CX - rx, CY - ry * 0.35);
  g.bezierCurveTo(CX - rx, CY - ry * 1.2, CX + rx, CY - ry * 1.2, CX + rx, CY - ry * 0.35);
  g.bezierCurveTo(CX + rx, CY + ry * 0.4, CX + rx * 0.78, CY + ry, CX, CY + ry);
  g.bezierCurveTo(CX - rx * 0.78, CY + ry, CX - rx, CY + ry * 0.4, CX - rx, CY - ry * 0.35);
  g.fillStyle = c.skin; g.fill();
  ell(g, CX, CY + ry * 0.68, rx * (sheep ? 0.62 : 0.84), ry * 0.36); g.fillStyle = light; g.fill();
  g.fillStyle = sheep ? '#120d10' : '#7a3a2a';
  for (const s of [-1, 1]) { ell(g, CX + s * rx * 0.26, CY + ry * 0.58, sheep ? 7 : 13, sheep ? 11 : 10, s * 0.5); g.fill(); }
  eyes(g, { ...c, skin: c.skin }, f, CY - 2, rx * 0.55, 25);
  const my = CY + ry * 0.84;
  g.strokeStyle = sheep ? '#120d10' : '#7a3a2a'; g.lineWidth = 6; g.lineCap = 'round';
  if (f.mood === 'shock') { ell(g, CX, my, 17, 15); g.fillStyle = '#4a1420'; g.fill(); }
  else { g.beginPath(); g.moveTo(CX - 26, my - (f.mood === 'sad' ? -6 : 4)); g.quadraticCurveTo(CX, my + (f.mood === 'sad' ? -9 : 9), CX + 26, my - (f.mood === 'sad' ? -6 : 4)); g.stroke(); }
}

const CALM = { mood: 'calm', look: [0, 0], blink: false };

export const HAIR_WIDTH = 5.2;

/** The customer in world units (1000 wide). `sway(i)` bends strand i sideways.
 *  `paint(front)` replaces the hair drawing (the page does it on the graphics card). */
export function drawCustomer(g, c, H, cut, face = CALM, sway = null, paint = null) {
  const width = HAIR_WIDTH;
  chair(g); cape(g, c);
  if (paint) paint(false); else hairLayer(g, c, H, cut, 0, sway, width);
  neck(g, c);
  g.save();
  if (face.dy) g.translate(0, face.dy);
  (c.species ? animal : person)(g, c, face);
  if (paint) paint(true); else for (let l = 1; l < LAYERS; l++) hairLayer(g, c, H, cut, l, sway, width);
  if (face.mood === 'nervous') {
    g.fillStyle = '#58b7e8'; const x = CX + c.head.rx * 0.78, y = CY - c.head.ry * 0.3;
    g.beginPath(); g.moveTo(x, y - 24); g.quadraticCurveTo(x + 17, y + 4, x, y + 8); g.quadraticCurveTo(x - 17, y + 4, x, y - 24); g.fill();
  }
  g.restore();
}

/** Wall and floor panel behind the customer, in screen pixels. */
export function drawRoom(g, w, h, railY) {
  g.fillStyle = WALL; g.fillRect(0, 0, w, h);
  g.fillStyle = PANEL; g.fillRect(0, railY, w, h - railY);
  g.fillStyle = PAPER; g.fillRect(0, railY - 5, w, 10);
}

/** A framed square portrait, for the wall and for sharing. */
export function drawPortrait(g, size, c, H, cut, face = { ...CALM, mood: 'sad' }) {
  g.save();
  g.beginPath(); g.rect(0, 0, size, size); g.clip();
  drawRoom(g, size, size, size * 0.68);
  const s = size / 1000;
  g.scale(s, s); g.translate(0, -30);
  drawCustomer(g, c, H, cut, face);
  g.restore();
}

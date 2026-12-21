import { CAST, lineFor } from '../shared/cast.js';
import { K, CX, CY, MAX_BLADE, growHair, freshCut, applySnip, preview, balance, lengthLeft, unpackCut, cleanSnip } from '../shared/hair.js';
import { drawCustomer, drawRoom, drawPortrait, INK, PAPER, HAIR_WIDTH } from '../shared/draw.js';
import { makeStrands } from './strands.js';
import { TEXT } from '../shared/text.js';

const lang = document.documentElement.lang === 'lv' ? 'lv' : 'en', T = TEXT[lang];
const $ = (id) => document.getElementById(id);
const canvas = $('chair'), g = canvas.getContext('2d');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const CM = 0.058; // one unit of the drawing in centimetres, from an adult head 15 cm wide
// Feel of the hair. On localhost ?panelis shows sliders for these.
const FEEL = { wind: 7, windSpeed: 0.9, push: 0.5, reach: 90, spring: 70, damping: 5, gravity: 1500, jump: 34 };

$('wall-open').textContent = T.wall; $('wall-title').textContent = T.wallTitle; $('wall-close').textContent = T.close;
$('film-back').textContent = T.back; $('by').textContent = T.by; $('snip').textContent = T.snip;
$('share').textContent = T.share; $('save').textContent = T.save; canvas.setAttribute('aria-label', T.canvas);
$('lang').textContent = lang === 'lv' ? 'EN' : 'LV'; $('lang').href = lang === 'lv' ? '/en/' : '/lv/'; $('lang').hreflang = lang === 'lv' ? 'en' : 'lv';

// ---- State ----
let S = null, C, H, cut, off, vel, strands = null;
let mode = 'wait'; // wait | aim | placed | cutting | done
let aim = null, doomed = [], result = null;
let queue = [], ghost = null, pieces = [], flash = 0, pointer = null, hold = 0, jump = 0, jumpV = 0;
let view = { s: 1, x: 0, y: 0, w: 0, h: 0, dpr: 1 }, aimView = view, dirtyLayout = true;

const from = /\/d\/([\d-]+)\/(\d+)$/.exec(location.pathname);

async function load(why = '?poll') {
  const r = await fetch('/api/state' + why, { cache: 'no-store' });
  if (!r.ok) throw new Error('state ' + r.status);
  S = await r.json();
  S.end = Date.now() + S.left * 1000;
  C = CAST[S.id];
  if (!H || H.id !== S.id) { H = growHair(S.id, C); H.id = S.id; off = new Float32Array(H.n); vel = new Float32Array(H.n); strands = makeStrands(H, C); }
  cut = unpackCut(Uint8Array.from(atob(S.cut), (c) => c.charCodeAt(0)));
  queue = queue.filter((q) => q.n > S.n);
}

function setMode(m) {
  mode = m;
  $('act').hidden = m === 'done' || m === 'wait'; $('done').hidden = m !== 'done';
  $('snip').hidden = m !== 'placed' && m !== 'cutting'; $('snip').disabled = m === 'cutting';
  canvas.style.cursor = m === 'done' ? 'default' : 'crosshair';
  if (m === 'aim') $('hint').textContent = `${T.hint} ${T.one}`;
  dirtyLayout = true;
}
function showCount() {
  $('count').textContent = T.barbers(S.n) + (S.watching > 1 ? ' · ' + T.watching(S.watching) : '');
}
function speak() {
  const line = lineFor(S.id, S.n, lengthLeft(H, cut));
  const b = document.createElement('b'); b.textContent = C.name[lang];
  $('bubble').replaceChildren(b, line[lang]);
  dirtyLayout = true;
}
function showDone() {
  $('done-title').textContent = T.doneTitle(S.you);
  const b = balance(H, cut), hi = Math.max(b.left, b.right), lo = Math.min(b.left, b.right);
  const p = Math.round((hi / lo - 1) * 100);
  const tail = p >= 2 ? T.uneven(b.left > b.right ? T.left : T.right, p) : T.even;
  $('done-text').textContent = (result ? T.doneHair(result.strands, result.metres) + ' ' : '') + tail;
  tick(); setMode('done');
}
function tick() {
  if (!S) return;
  const s = Math.max(0, S.end - Date.now()) / 60000 | 0;
  const t = s >= 60 ? `${s / 60 | 0} ${T.h} ${s % 60} ${T.m}` : `${Math.max(1, s)} ${T.m}`;
  $('next').textContent = T.next(CAST[S.tomorrow].name[lang], t);
}
setInterval(tick, 20000);

let toastTimer;
function toast(text, button) {
  $('toast').replaceChildren(text);
  if (button) { const b = document.createElement('button'); b.type = 'button'; b.textContent = button; b.onclick = () => location.assign(lang === 'lv' ? '/lv/' : '/en/'); $('toast').append(' ', b); }
  $('toast').classList.add('on'); clearTimeout(toastTimer);
  if (!button) toastTimer = setTimeout(() => $('toast').classList.remove('on'), 4200);
}

// ---- Layout ----
function layout() {
  dirtyLayout = false;
  const w = innerWidth, h = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
  const b = $('bubble'), wide = w >= 900 || w > h * 1.2;
  b.className = wide ? 'side' : 'top';
  b.style.maxWidth = wide ? '270px' : Math.min(340, w - 28) + 'px';
  const br = b.getBoundingClientRect();
  const head = 62, bubbleH = wide ? 0 : br.height + 18;
  const beside = h <= 520 && w >= 600;
  const panelH = beside ? 0 : Math.max(mode === 'done' ? 0 : 190, $('panel').offsetHeight);
  // The panel may cover the lower part of the cape, never the hair that can be cut.
  const room = h - head - bubbleH - panelH - 8;
  const top = H.top - 14, tall = 880 - top;
  const s = Math.min(w / (wide ? 1000 : 740), Math.max(room, h * 0.36) / tall);
  aimView = { s, x: w / 2 - CX * s, y: head + bubbleH - top * s + Math.max(0, (room - tall * s) / 2) };
  if (!view.w || view.w !== w || view.h !== h || still.matches) Object.assign(view, aimView);
  Object.assign(view, { w, h, dpr });
  if (wide) { b.style.left = Math.max(14, w / 2 - 360 * s - br.width - 26) + 'px'; b.style.top = Math.max(head + 8, aimView.y + 330 * s - br.height / 2) + 'px'; }
  else { b.style.left = (w - br.width) / 2 + 'px'; b.style.top = Math.max(head + 4, aimView.y + top * s - br.height - 18) + 'px'; }
  b.style.visibility = S ? 'visible' : 'hidden';
}
addEventListener('resize', () => { dirtyLayout = true; });
document.fonts?.ready.then(() => { dirtyLayout = true; });
const toWorld = (e) => ({ x: (e.clientX - view.x) / view.s, y: (e.clientY - view.y) / view.s });

// ---- Hands ----
let anchor = null;
canvas.addEventListener('pointerdown', (e) => {
  if (e.button) return;
  sound();
  const p = toWorld(e); pointer = { ...p, t: performance.now() };
  if (mode !== 'aim' && mode !== 'placed') return;
  canvas.setPointerCapture(e.pointerId); anchor = p;
});
canvas.addEventListener('pointermove', (e) => {
  const p = toWorld(e), now = performance.now();
  if (pointer && mode !== 'placed' && mode !== 'cutting' && !anchor) ruffle(p, (p.x - pointer.x) / Math.max(8, now - pointer.t));
  pointer = { ...p, t: now };
  if (anchor) place(anchor, p);
});
const drop = () => {
  if (!anchor) return;
  anchor = null;
  if (mode === 'aim' && !aim) toast(T.hint);
};
canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
canvas.addEventListener('pointerleave', () => { if (!anchor) pointer = null; });

function place(a, b) {
  const s = cleanSnip({ x1: a.x, y1: a.y, x2: b.x, y2: b.y });
  if (!s) return;
  aim = s; doomed = preview(H, cut, s);
  setMode('placed');
  $('hint').textContent = doomed.length ? T.fall(doomed.length) : T.miss;
  $('snip').disabled = !doomed.length;
}
canvas.addEventListener('keydown', (e) => {
  if (mode !== 'aim' && mode !== 'placed') return;
  const a = aim ?? { x1: CX + 330, y1: CY + 120, x2: CX + 330 - MAX_BLADE, y2: CY + 120 };
  const d = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
  const turn = e.key === '[' ? -0.12 : e.key === ']' ? 0.12 : 0;
  if (e.key === 'Enter' && mode === 'placed' && doomed.length) { e.preventDefault(); snip(); return; }
  if (!d && !turn) return;
  e.preventDefault();
  const [mx, my] = d ?? [0, 0], an = Math.atan2(a.y2 - a.y1, a.x2 - a.x1) + turn, L = Math.hypot(a.x2 - a.x1, a.y2 - a.y1);
  const x = a.x1 + mx, y = a.y1 + my;
  place({ x, y }, { x: x + Math.cos(an) * L, y: y + Math.sin(an) * L });
});

function ruffle(p, v) {
  const R = FEEL.reach;
  v = Math.max(-3, Math.min(3, v)) * FEEL.push * 60;
  for (let i = 0; i < H.n; i++) {
    const k = i * K + Math.max(1, Math.round(cut[i] * (K - 1) * 0.6));
    const d = Math.hypot(H.px[k] - p.x, H.py[k] - p.y);
    if (d < R) vel[i] += v * (1 - d / R);
  }
}

// ---- Cutting ----
$('snip').addEventListener('click', snip);
async function snip() {
  if (mode !== 'placed') return;
  setMode('cutting');
  let r, body;
  try {
    r = await fetch('/api/snip', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...aim, day: S.day }) });
    body = await r.json();
  } catch { toast(T.offline); setMode('placed'); return; }
  if (r.ok) {
    S.you = body.n;
    if (!queue.some((q) => q.n === body.n) && body.n > S.n) queue.push(body);
    return;
  }
  if (body.error === 'already') { S.you = body.n; aim = null; doomed = []; toast(T.already); showDone(); return; }
  if (body.error === 'day') { toast(T.newday, T.reload); return; }
  if (body.error === 'miss') { await load(); aim = null; doomed = []; toast(T.miss); setMode('aim'); return; }
  toast(body.error === 'busy' ? T.busy : T.offline); setMode('placed');
}

// Snips are shown strictly in order. A gap means we missed some: fetch the head again.
let gapSince = 0;
function nextSnip(now) {
  // While our own snip is on its way we don't know its number yet, so wait.
  if (ghost || !queue.length || !S || (mode === 'cutting' && !S.you)) return;
  queue.sort((a, b) => a.n - b.n);
  while (queue.length && queue[0].n <= S.n) queue.shift();
  if (!queue.length) return;
  if (queue[0].n !== S.n + 1) {
    gapSince ||= now;
    if (now - gapSince > 1500) { gapSince = now + 5000; load().then(() => { showCount(); speak(); if (S.you && mode === 'cutting') showDone(); }).catch(() => {}); }
    return;
  }
  gapSince = 0;
  const q = queue.shift(), mine = q.n === S.you && mode === 'cutting';
  if (queue.length > 4 && !mine) { land(q, false); return; } // too busy to show every one
  ghost = { q, t: now, mine };
}
const metres = (m) => (m >= 10 ? String(Math.round(m)) : Math.max(0.1, m).toFixed(1).replace('.0', ''));
function land(q, mine) {
  const before = cut.slice(), res = applySnip(H, cut, q);
  S.n = q.n;
  if (mine) { result = { strands: res.hits.length, metres: metres(res.removed * CM / 100) }; aim = null; doomed = []; }
  else if (aim) doomed = preview(H, cut, aim);
  if (!still.matches) dropHair(before, res.hits);
  for (const [i] of res.hits) vel[i] += (Math.random() - 0.5) * 260;
  flash = 1.3; jumpV = still.matches ? 0 : -FEEL.jump * 10;
  showCount(); speak();
  if (mine) setTimeout(showDone, 900);
}
function dropHair(before, hits) {
  const every = Math.ceil(hits.length / 170);
  hits.forEach(([i, f], h) => {
    if (h % every) return;
    const pts = slice(i, f, before[i]);
    if (pts.length < 2) return;
    let mx = 0, my = 0; for (const p of pts) { mx += p[0]; my += p[1]; } mx /= pts.length; my /= pts.length;
    pieces.push({ pts: pts.map((p) => [p[0] - mx, p[1] - my]), x: mx, y: my, vx: (Math.random() - 0.5) * 90, vy: -Math.random() * 60, r: 0, vr: (Math.random() - 0.5) * 2.4, color: C.shades[shadeOf(i)], drag: 1.2 + Math.random() * 1.6 });
  });
  if (pieces.length > 700) pieces.splice(0, pieces.length - 700);
}
const shadeOf = (i) => H.batches.find((b) => i < b.to).shade;
function slice(i, a, b) { // the part of strand i between a and b
  const o = i * K, at = (f) => { const k = Math.min(K - 2, Math.floor(f * (K - 1))), t = f * (K - 1) - k; return [H.px[o + k] + (H.px[o + k + 1] - H.px[o + k]) * t, H.py[o + k] + (H.py[o + k + 1] - H.py[o + k]) * t]; };
  const out = [at(a)];
  for (let k = Math.ceil(a * (K - 1) + 0.01); k < b * (K - 1); k++) out.push([H.px[o + k], H.py[o + k]]);
  out.push(at(b)); return out;
}

function scissors(s, open, alpha = 1) {
  const L = Math.hypot(s.x2 - s.x1, s.y2 - s.y1), a = Math.atan2(s.y2 - s.y1, s.x2 - s.x1), w = Math.min(1, L / 150);
  g.save(); g.globalAlpha = alpha; g.translate(s.x1, s.y1); g.rotate(a);
  for (const m of [-1, 1]) {
    g.save(); g.scale(1, m); g.rotate(-open);
    g.fillStyle = '#e9eef0'; g.strokeStyle = INK; g.lineWidth = 5; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-26, 0); g.lineTo(-8, -10 * w - 3); g.lineTo(L * 0.8, -7 * w - 1); g.lineTo(L, 0); g.closePath(); g.stroke(); g.fill();
    g.strokeStyle = INK; g.lineWidth = 19; g.beginPath(); g.ellipse(-78, 30, 34, 21, -0.42, 0, 6.2832); g.moveTo(-20, 0); g.lineTo(-47, 17); g.stroke();
    g.strokeStyle = '#d92f2a'; g.lineWidth = 11; g.stroke();
    g.restore();
  }
  g.fillStyle = INK; g.beginPath(); g.arc(0, 0, 7, 0, 6.2832); g.fill();
  g.restore();
}

// ---- Every frame ----
let last = 0, blinkAt = 2, blink = 0, idle = [0, 0], idleAt = 0, skip = false;
function frame(now) {
  requestAnimationFrame(frame);
  if (!S || document.hidden || $('wall').open) { last = now; return; }
  // Without a graphics card drawing the hair is slow, so every second frame when nothing much happens.
  if (!strands && !ghost && !pieces.length && !anchor && (skip = !skip)) return;
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016), t = now / 1000; last = now;
  if (dirtyLayout) layout();
  if (!anchor) for (const k of ['s', 'x', 'y']) view[k] += (aimView[k] - view[k]) * Math.min(1, dt * 9);
  nextSnip(now);

  const holding = aim || ghost ? 1 : 0;
  hold += (holding - hold) * Math.min(1, dt * 14);
  for (let i = 0; i < H.n; i++) {
    if (off[i] === 0 && vel[i] === 0) continue;
    vel[i] += (-off[i] * FEEL.spring - vel[i] * FEEL.damping) * dt; off[i] += vel[i] * dt;
    if (Math.abs(off[i]) < 0.05 && Math.abs(vel[i]) < 0.5) off[i] = vel[i] = 0;
  }
  jumpV += (-jump * 260 - jumpV * 13) * dt; jump += jumpV * dt;
  flash = Math.max(0, flash - dt);

  if (ghost) {
    const u = (now - ghost.t) / (ghost.mine ? 260 : 620);
    if (u >= 1 && !ghost.done) { ghost.done = true; snipSound(ghost.mine); if (ghost.mine) navigator.vibrate?.(30); land(ghost.q, ghost.mine); }
    if (u >= 1.7) ghost = null;
  }

  const target = ghost ? { x: ghost.q.x1, y: ghost.q.y1 } : aim ? { x: aim.x1, y: aim.y1 } : pointer;
  if (t > idleAt) { idleAt = t + 1.5 + Math.random() * 2.5; idle = [(Math.random() - 0.5) * 1.2, (Math.random() - 0.4) * 0.7]; }
  if (t > blinkAt) { blink = 0.13; blinkAt = t + 2 + Math.random() * 3.5; }
  blink = Math.max(0, blink - dt);
  let look = idle, near = false;
  if (target) { const dx = target.x - CX, dy = target.y - CY, d = Math.hypot(dx, dy) || 1; look = [dx / d, dy / d]; near = mode !== 'done' && d < 420; }
  const mood = flash > 0 ? 'shock' : near || ghost ? 'nervous' : lengthLeft(H, cut) < 0.72 ? 'sad' : 'calm';

  g.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  drawRoom(g, view.w, view.h, view.y + 700 * view.s);
  g.translate(view.x, view.y); g.scale(view.s, view.s);
  const wind = still.matches ? 0 : FEEL.wind * (1 - hold);
  const mark = S.id === 'santa' || S.id === 'maija' || S.id === 'ojars' ? INK : PAPER;
  if (strands?.lost()) strands = makeStrands(H, C);
  strands?.begin({ cut, off, doomed: aim ? doomed : [], mark, w: canvas.width, h: canvas.height, x: view.x * view.dpr, y: view.y * view.dpr, s: view.s * view.dpr, wind, phase: t * FEEL.windSpeed, loose: 1 - hold * 0.9, width: HAIR_WIDTH });
  drawCustomer(g, C, H, cut, { mood, look, blink: blink > 0 && flash <= 0, dy: jump },
    (i) => off[i] * (1 - hold * 0.9) + (wind ? wind * Math.sin(t * FEEL.windSpeed + H.px[i * K] * 0.012 + (i % 7) * 0.12) : 0),
    strands && ((front) => { const c = strands.paint(front, front ? jump : 0); g.save(); g.resetTransform(); g.drawImage(c, 0, 0); g.restore(); }));

  if (!strands && aim && doomed.length) {
    g.beginPath();
    for (const [i, f] of doomed) { const p = slice(i, f, cut[i]); g.moveTo(p[0][0], p[0][1]); for (let k = 1; k < p.length; k++) g.lineTo(p[k][0], p[k][1]); }
    g.globalAlpha = 0.5; g.lineWidth = 5; g.strokeStyle = mark; g.stroke(); g.globalAlpha = 1;
  }
  g.lineWidth = 5; g.lineCap = 'round';
  for (const p of pieces) {
    p.vy += FEEL.gravity * dt * 0.5; p.vy -= p.vy * p.drag * dt; p.vx += Math.sin(t * 5 + p.drag * 9) * 60 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
    g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.strokeStyle = p.color; g.beginPath(); g.moveTo(p.pts[0][0], p.pts[0][1]);
    for (let k = 1; k < p.pts.length; k++) g.lineTo(p.pts[k][0], p.pts[k][1]);
    g.stroke(); g.restore();
  }
  const floor = (view.h - view.y) / view.s + 200;
  pieces = pieces.filter((p) => p.y < floor);

  if (aim && !ghost?.mine) scissors(aim, mode === 'cutting' ? 0.3 : 0.24 + (still.matches ? 0 : Math.sin(t * 5) * 0.03));
  if (ghost) {
    const u = (now - ghost.t) / (ghost.mine ? 260 : 620);
    scissors(ghost.q, u < 1 ? 0.34 * (1 - Math.max(0, u - 0.5) * 2) : 0, u < 1 ? Math.min(1, u * 3) : Math.max(0, 1 - (u - 1) / 0.7));
  }
}

// ---- Sound: two blades and a click, made on the spot ----
let audio;
function sound() { try { audio ??= new AudioContext(); if (audio.state === 'suspended') audio.resume(); } catch { /* no sound, no problem */ } }
function snipSound(loud) {
  if (!audio || audio.state !== 'running') return;
  const n = audio.sampleRate * 0.16 | 0, buf = audio.createBuffer(1, n, audio.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) { const t = i / audio.sampleRate; d[i] = (Math.random() * 2 - 1) * (Math.exp(-t * 55) * 0.6 + (t > 0.085 ? Math.exp(-(t - 0.085) * 90) : 0)); }
  const src = audio.createBufferSource(), f = audio.createBiquadFilter(), v = audio.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = 5200; f.Q.value = 1.1; v.gain.value = loud ? 0.55 : 0.16;
  src.connect(f).connect(v).connect(audio.destination); src.start();
}

// ---- Sharing ----
async function picture() {
  await Promise.all([document.fonts.load('80px Shrikhand', T.title + 'ī'), document.fonts.load('600 40px Familjen', 'aī')]);
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const g = c.getContext('2d');
  g.fillStyle = PAPER; g.fillRect(0, 0, 1080, 1350);
  g.save(); g.translate(50, 50); drawPortrait(g, 980, C, H, cut, { mood: 'sad', look: [0, 0], blink: false }); g.restore();
  g.fillStyle = INK; g.font = '68px Shrikhand'; g.fillText(T.imgLine(S.you), 54, 1140);
  g.fillStyle = '#d92f2a'; g.fillText(T.imgLine2, 54, 1222);
  g.fillStyle = INK; g.font = '600 38px Familjen'; g.fillText('onesnip.protu.lv', 56, 1292);
  return new Promise((ok) => c.toBlob(ok, 'image/png'));
}
const link = () => `${location.origin}/${lang}/d/${S.day}/${S.you}`;
$('share').addEventListener('click', async () => {
  const text = T.shareText(S.you, C.name[lang]);
  fetch('/api/shared', { method: 'POST' }).catch(() => {});
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ text, url: link() }); } catch { /* closed without sending */ }
    return;
  }
  try { await navigator.clipboard.writeText(`${text} ${link()}`); toast(T.copied); } catch { toast(link()); }
});
$('save').addEventListener('click', async () => {
  const blob = await picture(), file = new File([blob], `one-snip-${S.day}-${S.you}.png`, { type: 'image/png' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast(T.saved);
});

// ---- The wall ----
let film = 0;
$('wall-open').addEventListener('click', async () => {
  $('wall').showModal(); $('replay').hidden = true; $('frames').hidden = false;
  let days = []; try { days = await (await fetch('/api/wall')).json(); } catch { toast(T.offline); }
  if (!days.length) { const p = document.createElement('p'); p.textContent = S ? T.wallEmpty(C.name[lang], CAST[S.tomorrow].name[lang]) : ''; $('frames').replaceChildren(p); return; }
  $('frames').replaceChildren(...days.map((d) => {
    const c = CAST[d.id], b = document.createElement('button'); b.type = 'button'; b.className = 'frame';
    const img = new Image(560, 560); img.loading = 'lazy'; img.alt = ''; img.src = `/wall/${d.day}.png`;
    const name = document.createElement('b'); name.textContent = c.name[lang];
    const wish = document.createElement('span'); wish.textContent = `“${c.wish[lang]}”`;
    if (lang === 'lv') wish.textContent = `«${c.wish.lv}»`;
    const n = document.createElement('span'); n.className = 'n'; n.textContent = `${T.wallCount(d.n)}, ${new Date(d.day + 'T12:00').toLocaleDateString(lang === 'lv' ? 'lv-LV' : 'en-GB', { day: 'numeric', month: 'long' })}`;
    b.append(img, name, wish, n); b.addEventListener('click', () => replay(d)); return b;
  }));
});
async function replay(d) {
  const run = ++film, log = await (await fetch('/api/day/' + d.day)).json();
  if (run !== film) return;
  $('frames').hidden = true; $('replay').hidden = false; $('film-back').focus();
  const c = CAST[log.id], h = growHair(log.id, c), k = freshCut(h), fg = $('film').getContext('2d');
  $('film-text').textContent = `${c.name[lang]}: ${T.wallCount(d.n)}`;
  const every = Math.min(450, 12000 / (log.snips.length || 1)); let done = 0, start = performance.now() + 700, drawn = -1;
  const step = (now) => {
    if (run !== film || !$('wall').open) return;
    const want = Math.min(log.snips.length, Math.max(0, Math.floor((now - start) / every)));
    while (done < want) { const s = log.snips[done++]; applySnip(h, k, { x1: s[0], y1: s[1], x2: s[2], y2: s[3] }); }
    if (drawn !== done) { drawn = done; drawPortrait(fg, 800, c, h, k, { mood: !done ? 'calm' : done === log.snips.length ? 'sad' : 'shock', look: [0, 0], blink: false }); }
    if (done < log.snips.length) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
$('film-back').addEventListener('click', () => { film++; $('replay').hidden = true; $('frames').hidden = false; });
$('wall-close').addEventListener('click', () => $('wall').close());
$('wall').addEventListener('close', () => { film++; });
$('wall').addEventListener('click', (e) => { if (e.target === $('wall')) $('wall').close(); });

// ---- Other people ----
function poll() { // no live line free: look again now and then
  setInterval(async () => {
    if (document.hidden || mode === 'cutting') return;
    const day = S.day, n = S.n;
    try { await load('?poll'); } catch { return; }
    if (S.day !== day) { location.reload(); return; }
    if (S.n !== n) { showCount(); speak(); if (aim) doomed = preview(H, cut, aim); }
  }, 20000);
}
function listen() {
  const es = new EventSource('/api/live');
  es.onerror = () => { if (es.readyState === EventSource.CLOSED) poll(); };
  es.addEventListener('hello', (e) => {
    const h = JSON.parse(e.data); S.watching = h.watching;
    if (h.day !== S.day) { toast(T.newday, T.reload); return; }
    if (h.n > S.n && mode !== 'cutting') load().then(() => { S.watching = h.watching; showCount(); speak(); if (aim) doomed = preview(H, cut, aim); }).catch(() => {});
    showCount();
  });
  es.addEventListener('snip', (e) => { const q = JSON.parse(e.data); if (q.n > S.n && !queue.some((x) => x.n === q.n)) queue.push(q); });
  es.addEventListener('watching', (e) => { S.watching = Number(e.data); showCount(); });
  es.addEventListener('day', () => toast(T.newday, T.reload));
}

async function start() {
  try { await load(from ? '?from' : ''); } catch { toast(T.offline); setTimeout(start, 5000); return; }
  $('toast').classList.remove('on');
  showCount(); speak();
  if (S.you) showDone();
  else {
    setMode('aim');
    if (from && from[1] === S.day && Number(from[2]) <= S.n && Number(from[2]) > 0) { $('note').textContent = T.sent(Number(from[2])); $('note').hidden = false; }
  }
  listen(); requestAnimationFrame(frame);
}
start();

if (location.hostname === 'localhost' && new URLSearchParams(location.search).has('panelis')) {
  const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:10px;top:70px;background:#fffdf6;padding:10px;font-size:13px;border-radius:8px;z-index:9';
  const max = { wind: 40, windSpeed: 4, push: 3, reach: 250, spring: 250, damping: 20, gravity: 4000, jump: 90 };
  for (const k in FEEL) {
    const l = document.createElement('label'), i = document.createElement('input'), v = document.createElement('span'); l.style.display = 'block';
    Object.assign(i, { type: 'range', min: 0, max: max[k], step: max[k] / 200, value: FEEL[k] }); v.textContent = FEEL[k];
    i.oninput = () => { FEEL[k] = Number(i.value); v.textContent = i.value; }; l.append(k + ' ', i, ' ', v); box.append(l);
  }
  document.body.append(box);
}

// One Snip: the one shared head of hair. Everything lives in memory and in one small log file per day.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { CAST, customerFor } from '../shared/cast.js';
import { growHair, freshCut, applySnip, preview, cleanSnip, packCut, lengthLeft } from '../shared/hair.js';
import { drawPortrait, drawRoom, drawCustomer, INK, PAPER } from '../shared/draw.js';
import { TEXT } from '../shared/text.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.resolve(process.env.SNIP_DATA || path.join(ROOT, '.data'));
const PORT = Number(process.env.SNIP_PORT || 8016);
const ORIGIN = process.env.SNIP_ORIGIN || 'https://onesnip.protu.lv';
const PER_NETWORK = Number(process.env.SNIP_PER_NETWORK || 8); // families and offices share an address
// Every live visitor holds two nginx connections, and nginx is shared with the other sites on the server.
// Past the limit the page looks for changes every 20 seconds instead.
const MAX_LIVE = Number(process.env.SNIP_MAX_LIVE || 250), LIVE_PER_NETWORK = 10;
fs.mkdirSync(DATA, { recursive: true });
for (const f of ['shrikhand-latin-400-normal', 'shrikhand-latin-ext-400-normal']) GlobalFonts.registerFromPath(path.join(ROOT, 'site/fonts', f + '.woff2'), 'Shrikhand');
for (const f of ['familjen-grotesk-latin-wght-normal', 'familjen-grotesk-latin-ext-wght-normal']) GlobalFonts.registerFromPath(path.join(ROOT, 'site/fonts', f + '.woff2'), 'Familjen');

const rigaDay = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Riga' }).format(d);
const today = () => process.env.SNIP_DAY || rigaDay();
const shift = (day, n) => new Date(Date.parse(day + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const isDay = (s) => /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s));
const logFile = (day) => path.join(DATA, day + '.jsonl');

// ---- A day ----
// Log: first line {id, salt}, then one line per snip {s:[x1,y1,x2,y2], t, c, i}; c and i are salted hashes
// of the browser cookie and the network address. They are dropped when the day closes.
const hairOf = new Map();
const hair = (id) => hairOf.get(id) ?? hairOf.set(id, growHair(id, CAST[id])).get(id);

function readLog(day) {
  let text;
  try { text = fs.readFileSync(logFile(day), 'utf8'); } catch { return null; }
  const rows = text.split('\n').filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
  return rows.length ? { head: rows[0], snips: rows.slice(1) } : null;
}
const asSnip = (r) => ({ x1: r.s[0], y1: r.s[1], x2: r.s[2], y2: r.s[3] });

function openDay(day) {
  let log = readLog(day);
  if (!log) {
    log = { head: { id: customerFor(day), salt: crypto.randomBytes(16).toString('hex') }, snips: [] };
    fs.writeFileSync(logFile(day), JSON.stringify(log.head) + '\n');
  }
  const H = hair(log.head.id);
  const D = { day, id: log.head.id, salt: log.head.salt, H, cut: freshCut(H), n: 0, byCookie: new Map(), byNet: new Map(), out: fs.createWriteStream(logFile(day), { flags: 'a' }) };
  for (const r of log.snips) { applySnip(H, D.cut, asSnip(r)); D.n++; remember(D, r); }
  return D;
}
function remember(D, r) {
  if (r.c) D.byCookie.set(r.c, D.n);
  if (r.i) D.byNet.set(r.i, (D.byNet.get(r.i) || 0) + 1);
}
function closeDay(D) {
  D.out.end(() => {
    const log = readLog(D.day);
    const lines = [{ id: D.id }, ...log.snips.map(({ s, t }) => ({ s, t }))].map((r) => JSON.stringify(r));
    fs.writeFileSync(logFile(D.day) + '.tmp', lines.join('\n') + '\n');
    fs.renameSync(logFile(D.day) + '.tmp', logFile(D.day));
  });
}

let D = openDay(today());
for (const f of fs.readdirSync(DATA)) { // a day that ended while the server was down
  const day = f.slice(0, 10);
  if (f.endsWith('.jsonl') && isDay(day) && day < D.day && readLog(day)?.head.salt) closeDay({ day, id: readLog(day).head.id, out: { end: (cb) => cb() } });
}
function turnPage() {
  if (today() === D.day) return;
  const old = D;
  D = openDay(today());
  closeDay(old);
  wallCache = null;
  send('day', { day: D.day });
}

// ---- Visitors ----
const stats = (() => { try { return JSON.parse(fs.readFileSync(path.join(DATA, 'stats.json'), 'utf8')); } catch { return {}; } })();
let statsDirty = false;
const count = (what) => { (stats[D.day] ??= {})[what] = (stats[D.day][what] || 0) + 1; statsDirty = true; };
const saveStats = () => { if (statsDirty) { statsDirty = false; fs.writeFileSync(path.join(DATA, 'stats.json'), JSON.stringify(stats, null, 1)); } };

const hash = (s) => crypto.createHash('sha256').update(D.salt + s).digest('base64url').slice(0, 16);
function network(req) {
  const ip = String(req.headers['x-real-ip'] || req.socket.remoteAddress).replace(/^::ffff:/, '');
  return ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip;
}
const cookie = (req) => /(?:^|;\s*)chair=([\w-]{22})(?:;|$)/.exec(req.headers.cookie || '')?.[1];

// ---- Live ----
const live = new Map(); // response -> network
let lastWatching = -1;
const send = (event, data) => { const m = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`; for (const r of live.keys()) r.write(m); };
setInterval(() => {
  turnPage();
  if (live.size !== lastWatching) { lastWatching = live.size; send('watching', live.size); }
}, 2000);
setInterval(() => { for (const r of live.keys()) { if (r.writableLength > 1e5) r.destroy(); else r.write(': \n\n'); } saveStats(); }, 20000);

// ---- Pictures ----
const cards = new Map();
function linkCard(lang) {
  const old = cards.get(lang);
  if (old && old.day === D.day && (old.n === D.n || Date.now() - old.at < 5000)) return old.png;
  const c = createCanvas(1200, 630), g = c.getContext('2d'), who = CAST[D.id], T = TEXT[lang];
  drawRoom(g, 1200, 630, 470);
  g.save(); g.translate(500, -10); g.scale(0.72, 0.72);
  drawCustomer(g, who, D.H, D.cut, { mood: D.n ? 'sad' : 'calm', look: [-0.6, 0.1] });
  g.restore();
  g.fillStyle = INK; g.textBaseline = 'alphabetic';
  g.font = '92px Shrikhand'; wrap(g, T.title, 64, 150, 520, 92);
  g.fillStyle = PAPER; g.font = '700 40px Familjen'; wrap(g, T.imgLine2, 64, 550, 520, 46);
  g.fillStyle = INK; g.font = '600 34px Familjen'; wrap(g, T.barbers(D.n), 64, lang === 'lv' ? 330 : 240, 460, 42);
  const png = c.toBuffer('image/png');
  cards.set(lang, { day: D.day, n: D.n, at: Date.now(), png });
  return png;
}
function wrap(g, text, x, y, w, lh) {
  let line = '';
  for (const word of text.split(' ')) {
    if (line && g.measureText(line + ' ' + word).width > w) { g.fillText(line, x, y); y += lh; line = word; } else line = line ? line + ' ' + word : word;
  }
  g.fillText(line, x, y);
}
function portrait(day) {
  const file = path.join(DATA, day + '.png');
  if (fs.existsSync(file)) return fs.readFileSync(file);
  const log = readLog(day);
  if (!log || day >= D.day) return null;
  const H = hair(log.head.id), cut = freshCut(H);
  for (const r of log.snips) applySnip(H, cut, asSnip(r));
  const c = createCanvas(560, 560);
  drawPortrait(c.getContext('2d'), 560, CAST[log.head.id], H, cut, { mood: log.snips.length ? (lengthLeft(H, cut) < 0.8 ? 'sad' : 'nervous') : 'calm', look: [0, 0] });
  const png = c.toBuffer('image/png');
  fs.writeFileSync(file, png);
  return png;
}
let wallCache = null;
const wall = () => (wallCache ??= fs.readdirSync(DATA).filter((f) => f.endsWith('.jsonl') && f.slice(0, 10) < D.day).sort().reverse().slice(0, 120)
  .map((f) => { const l = readLog(f.slice(0, 10)); return { day: f.slice(0, 10), id: l.head.id, n: l.snips.length }; }));

// ---- Pages ----
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8' };
const page = fs.readFileSync(path.join(ROOT, 'site/index.html'), 'utf8');
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const BUILD = crypto.createHash('sha256').update(['site/app.js', 'site/strands.js', 'site/style.css', 'shared/hair.js', 'shared/draw.js', 'shared/cast.js', 'shared/text.js'].map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('')).digest('hex').slice(0, 10);

function html(lang, day, n) {
  const T = TEXT[lang];
  const mine = day === D.day && n >= 1 && n <= D.n;
  const title = mine ? T.ogTitle(n, CAST[D.id].name[lang]) : `${T.title}. ${T.tagline}`;
  return page.replaceAll(/\{\{(\w+)\}\}/g, (_, k) => esc(({
    lang, build: BUILD, title: T.title, og: title, desc: T.desc, canonical: `${ORIGIN}${lang === 'lv' ? '/lv/' : '/'}`,
    image: `${ORIGIN}/card-${lang}.png?v=${D.day}-${D.n}`, origin: ORIGIN, home: lang === 'lv' ? '/lv/' : '/en/', h1: T.title,
  })[k] ?? ''));
}

const SECURITY = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin',
};
const reply = (res, code, type, body, extra = {}) => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-cache', ...SECURITY, ...extra }); res.end(body); };
const json = (res, code, o, extra) => reply(res, code, 'application/json', JSON.stringify(o), extra);

const server = http.createServer((req, res) => {
  handle(req, res).catch((e) => { console.error(e); if (!res.headersSent) json(res, 500, { error: 'server' }); else res.destroy(); });
});

async function handle(req, res) {
  const url = new URL(req.url, 'http://x'), p = url.pathname;
  turnPage();
  if (req.method === 'POST' && p === '/api/snip') return snip(req, res);
  if (req.method === 'POST' && p === '/api/shared') { count('shared'); return json(res, 200, {}); }
  if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'method' });

  if (p === '/') {
    const lv = /^lv\b/i.test(req.headers['accept-language'] || '');
    if (lv) return reply(res, 302, 'text/plain', '', { Location: '/lv/', Vary: 'Accept-Language' });
    return reply(res, 200, TYPES['.html'], html('en'), { Vary: 'Accept-Language' });
  }
  const m = /^\/(en|lv)\/(?:d\/(\d{4}-\d\d-\d\d)\/(\d{1,7}))?$/.exec(p);
  if (m) return reply(res, 200, TYPES['.html'], html(m[1], m[2], Number(m[3] || 0)));

  if (p === '/api/state') {
    if (!url.searchParams.has('poll')) count(url.searchParams.has('from') ? 'visitsFromShare' : 'visits');
    let id = cookie(req); const extra = {};
    if (!id) { id = crypto.randomBytes(16).toString('base64url'); extra['Set-Cookie'] = `chair=${id}; Path=/; Max-Age=172800; HttpOnly; SameSite=Lax; Secure`; }
    const t = Date.now();
    return json(res, 200, {
      day: D.day, id: D.id, n: D.n, cut: Buffer.from(packCut(D.cut)).toString('base64'), you: D.byCookie.get(hash(id)) || 0,
      watching: Math.max(1, live.size), tomorrow: customerFor(shift(D.day, 1)), left: untilMidnight(t),
    }, extra);
  }
  if (p === '/api/live') {
    const net = network(req);
    if (live.size >= MAX_LIVE || [...live.values()].filter((v) => v === net).length >= LIVE_PER_NETWORK) return json(res, 503, { error: 'full' });
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'X-Accel-Buffering': 'no' });
    res.write(`retry: 4000\nevent: hello\ndata: ${JSON.stringify({ day: D.day, n: D.n, watching: live.size + 1 })}\n\n`);
    live.set(res, net); res.on('close', () => live.delete(res));
    return;
  }
  if (p === '/api/wall') return json(res, 200, wall());
  const past = /^\/api\/day\/(\d{4}-\d\d-\d\d)$/.exec(p);
  if (past) {
    const log = isDay(past[1]) && past[1] < D.day && readLog(past[1]);
    if (!log) return json(res, 404, { error: 'day' });
    return json(res, 200, { id: log.head.id, snips: log.snips.slice(0, 5000).map((r) => r.s) }, { 'Cache-Control': 'public, max-age=86400' });
  }
  const card = /^\/card-(en|lv)\.png$/.exec(p);
  if (card) return reply(res, 200, 'image/png', linkCard(card[1]), { 'Cache-Control': 'public, max-age=60' });
  const pic = /^\/wall\/(\d{4}-\d\d-\d\d)\.png$/.exec(p);
  if (pic) {
    const png = isDay(pic[1]) && portrait(pic[1]);
    return png ? reply(res, 200, 'image/png', png, { 'Cache-Control': 'public, max-age=31536000, immutable' }) : json(res, 404, { error: 'day' });
  }
  if (p === '/robots.txt') return reply(res, 200, 'text/plain', 'User-agent: *\nDisallow: /api/\nDisallow: /en/d/\nDisallow: /lv/d/\nUser-agent: facebookexternalhit\nAllow: /\nUser-agent: Twitterbot\nAllow: /\n');

  // Files: only from site/ and shared/, only known types.
  const inBuild = /^\/v\/[0-9a-f]+(\/(?:site|shared)\/.+)$/.exec(p)?.[1];
  const file = inBuild ? path.join(ROOT, inBuild) : path.join(ROOT, 'site', p);
  const type = TYPES[path.extname(file)];
  if (type && !file.endsWith('index.html') && [path.join(ROOT, 'site') + path.sep, path.join(ROOT, 'shared') + path.sep].some((d) => file.startsWith(d)) && fs.existsSync(file)) {
    return reply(res, 200, type, fs.readFileSync(file), { 'Cache-Control': inBuild || type === 'font/woff2' ? 'public, max-age=31536000, immutable' : 'no-cache' });
  }
  reply(res, 404, 'text/plain', 'Not found');
}

function untilMidnight(t) { // seconds until the day changes in Riga
  const [h, m, s] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Riga', timeStyle: 'medium' }).format(t).split(':').map(Number);
  return 86400 - (h * 3600 + m * 60 + s);
}

async function snip(req, res) {
  if (!/^application\/json/.test(req.headers['content-type'] || '')) return json(res, 415, { error: 'type' });
  let body = '';
  for await (const chunk of req) { body += chunk; if (body.length > 500) return json(res, 413, { error: 'size' }); }
  let b; try { b = JSON.parse(body); } catch { return json(res, 400, { error: 'json' }); }
  const id = cookie(req);
  if (!id) return json(res, 400, { error: 'cookie' });
  if (b?.day !== D.day) return json(res, 409, { error: 'day' });
  const s = cleanSnip(b);
  if (!s || !preview(D.H, D.cut, s).length) return json(res, 422, { error: 'miss' });
  const c = hash(id), i = hash('net:' + network(req));
  if (D.byCookie.has(c)) return json(res, 403, { error: 'already', n: D.byCookie.get(c) });
  if ((D.byNet.get(i) || 0) >= PER_NETWORK) return json(res, 403, { error: 'busy' });
  const r = { s: [s.x1, s.y1, s.x2, s.y2], t: Date.now(), c, i };
  applySnip(D.H, D.cut, s); D.n++; remember(D, r);
  D.out.write(JSON.stringify(r) + '\n');
  const e = { n: D.n, ...s };
  send('snip', e);
  json(res, 200, e);
}

const stop = () => { saveStats(); process.exit(0); };
process.on('SIGTERM', stop); process.on('SIGINT', stop);
server.listen(PORT, '127.0.0.1', () => console.log(`One Snip on http://127.0.0.1:${PORT}, day ${D.day}, ${D.id}`));

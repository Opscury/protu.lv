import './style.css'
import './print.css'
import { $, num, size } from './format.ts'
import { SCALE, modelMetres, planet, whereIs, type PlanetId } from './sky.ts'

const mm = (kmReal: number) => modelMetres(kmReal) * 1000
const deg = (id: PlanetId) => whereIs(planet(id).body, new Date()).km
type Disc = { name: string; note: string; km: number; x: number; y: number; art: (r: number) => string }
const INK = '#1d1a16'
const discs: Disc[] = [
  { name: 'Zeme', note: `${num(deg('zeme'), 2)} km no dzirnavām`, km: 12742, x: 58, y: 88, art: (r) => `<circle r="${r}" fill="#2456c7"/><path d="M-30-28q10-14 24-12q6 8-2 14q-8 2-8 10q-12 4-14-12zM2-6q14-6 20 4q2 14-8 26q-8-2-8-12q-8-8-4-18zM24-30q10 4 14 14l-8 2q-8-6-6-16z" fill="#4c9a4a"/><path d="M-40 20q14-6 26 0M6 38q12-6 22-2M-14-42q16-4 28 2" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>` },
  { name: 'Venera', note: `${num(deg('venera'), 2)} km no dzirnavām`, km: 12104, x: 154, y: 86, art: (r) => `<circle r="${r}" fill="#f2dc9b"/><path d="M-42-10q20-12 40-2t42-6M-44 8q22-10 44 0t43-4M-36 24q18-8 36 0t34-4M-32-28q16-8 32 0t30-2" stroke="#d3a84c" stroke-width="4" fill="none"/>` },
  { name: 'Marss', note: `${num(deg('marss'), 2)} km no dzirnavām`, km: 6779, x: 40, y: 188, art: (r) => `<circle r="${r}" fill="#c9502c"/><path d="M-16 4q12-8 30-2q4 6-4 8q-16 4-26-6z" fill="#8f3119"/><path d="M-9-22q9-4 18 0q-8 5-18 0z" fill="#fff"/>` },
  { name: 'Merkurs', note: `${num(deg('merkurs'), 2)} km no dzirnavām`, km: 4879, x: 96, y: 184, art: (r) => `<circle r="${r}" fill="#a39b8f"/><g fill="#7d766c"><circle cx="-6" cy="-5" r="4"/><circle cx="7" cy="3" r="5"/><circle cx="-5" cy="9" r="2.5"/><circle cx="4" cy="-10" r="2"/></g>` },
  { name: 'Mēness', note: `${num(modelMetres(384400), 1)} m no Zemes`, km: 3475, x: 140, y: 182, art: (r) => `<circle r="${r}" fill="#d8d3c6"/><g fill="#b3ad9f"><circle cx="-3" cy="-4" r="3.6"/><circle cx="4" cy="4" r="2.6"/></g>` },
  { name: 'Plutons', note: `${num(deg('plutons'), 1)} km no dzirnavām`, km: 2377, x: 180, y: 180, art: (r) => `<circle r="${r}" fill="#c9b08f"/><path d="M-1 2q3-5 6-1q0 4-6 6q-5-3-4-6q2-3 4 1z" fill="#f4ead8"/>` },
]
const text = (x: number, y: number, s: string, px: number, w = 500, family = 'var(--text)', anchor = 'middle') => `<text x="${x}" y="${y}" font-size="${px}" font-weight="${w}" style="font-family:${family}" text-anchor="${anchor}" fill="${INK}">${s}</text>`
$('sheet').innerHTML = `<svg viewBox="0 0 210 296.5" role="img" aria-label="Izgriežamas planētas īstajā izmērā">
  ${text(12, 25, 'SAULES DZIRNAVAS', 15, 800, 'var(--stencil)', 'start')}
  ${text(198, 24.5, `Mērogs 1 : ${num(Math.round(SCALE / 1e5) * 1e5)}`, 4, 500, 'var(--text)', 'end')}
  ${discs.map((d) => { const r = mm(d.km) / 2; return `<g transform="translate(${d.x} ${d.y})">${d.art(r)}<circle r="${r}" fill="none" stroke="${INK}" stroke-width=".35"/></g>${text(d.x, d.y + r + 9, d.name.toUpperCase(), 8, 750, 'var(--stencil)')}${text(d.x, d.y + r + 14, size(modelMetres(d.km)), 3.8)}${text(d.x, d.y + r + 19, d.note, 3.8)}` }).join('')}
  <path d="M12 252h100M12 249v6M112 249v6" stroke="${INK}" stroke-width=".5" fill="none"/>
  ${text(12, 262, 'Šai svītrai jābūt tieši 10 cm.', 4, 600, 'var(--text)', 'start')}
  ${text(12, 278, 'Saule ir nodegušās Mūrmuižas ūdensdzirnavas Vilcē. Planētas šodien meklē lapā saule.protu.lv.', 4, 500, 'var(--text)', 'start')}
</svg>`
$('big').textContent = `Lielajām papīra nepietiks: Neptūns ir ${size(modelMetres(49244))}, Urāns ${size(modelMetres(50724))}, Saturns ${size(modelMetres(116460))} bez gredzeniem un Jupiters ${size(modelMetres(139820))}. Neptūnam un Urānam der pludmales bumba, Jupiteram siena rullis.`
$('print').addEventListener('click', () => print())

// Files for the knitting machine, made by the same code that draws the page.
//
//   node factory.mjs --data /srv/gads/data --place riga --start 1994-07-17 --yarns jura --size M --out order-1
//
// Writes front.png, back.png, sleeve_left.png, sleeve_right.png (pure yarn colours, one block per stitch) and
// order.json: the body of a Printful draft order. Nothing is sent anywhere.
//
// Before the first real order: print file sizes come from Printful's API and need an account. Pass them with
// --printfiles printfiles.json ({"front":[w,h],...}); without it each stitch is a SCALE-sized block.
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const here = path.dirname(fileURLToPath(import.meta.url))
const P = await import(fs.existsSync(path.join(here, '../site/pattern.js')) ? '../site/pattern.js' : './pattern.js')
const SCALE = [13, 10], BODY = P.REPEAT * 11, SLEEVE = P.REPEAT * 5
// Printful catalogue product 860, relaxed fit knitted crew neck sweater (read 22 Dec 2026).
const VARIANT = { '3XS': 22445, '2XS': 22444, XS: 22446, S: 22447, M: 22448, L: 22449, XL: 22450, '2XL': 22451, '3XL': 22452 }

const crcT = Int32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n })
const crc = (b) => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0 }
const chunk = (type, data) => { const b = Buffer.concat([Buffer.from(type), data]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(data.length, 0); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o }

/** Palette PNG: grid of yarn numbers (first row = first day = bottom), stretched to w x h with hard edges. */
export function png(g, cols, rows, colors, w, h) {
  const raw = Buffer.alloc((w + 1) * h)
  for (let y = 0; y < h; y++) {
    const r = rows - 1 - Math.floor((y * rows) / h)
    for (let x = 0; x < w; x++) raw[y * (w + 1) + 1 + x] = g[r * cols + Math.floor((x * cols) / w)]
  }
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 3
  const plte = Buffer.from(colors.flatMap((c) => c.match(/\w\w/g).map((v) => parseInt(v, 16))))
  return Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), chunk('IHDR', head), chunk('PLTE', plte), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}

export function make({ place, start, yarns, size, sizes = {}, base = 'https://EXAMPLE' }) {
  if (!P.SETS[yarns]) throw Error(`unknown yarns ${yarns}`)
  if (!VARIANT[size]) throw Error(`unknown size ${size}`)
  if (start < place.start) throw Error(`the record starts on ${place.start}`)
  const rows = P.yearRows(place, start), missing = rows.filter((r) => r.v == null).length
  // A sweater can only be sold when its year is over.
  if (missing) throw Error(`${missing} days of this year have no reading yet`)
  const colors = P.SETS[yarns].map((n) => P.YARN[n]), files = {}
  for (const [name, cols] of [['front', BODY], ['back', BODY], ['sleeve_left', SLEEVE], ['sleeve_right', SLEEVE]]) {
    const [w, h] = sizes[name] || [cols * SCALE[0], rows.length * SCALE[1]]
    files[name] = png(P.grid(rows, cols), cols, rows.length, colors, w, h)
  }
  const type = { front: 'default', back: 'back', sleeve_left: 'sleeve_left', sleeve_right: 'sleeve_right' }
  const order = { recipient: null, items: [{ variant_id: VARIANT[size], quantity: 1,
    files: Object.keys(files).map((n) => ({ type: type[n], url: `${base}/${n}.png` })),
    options: [{ id: 'yarn_colors', value: colors }, { id: 'base_color', value: colors[0] }, { id: 'trim_color', value: colors[0] }] }] }
  return { files, order }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values: a } = parseArgs({ options: { data: { type: 'string' }, place: { type: 'string' }, start: { type: 'string' }, yarns: { type: 'string', default: 'jura' }, size: { type: 'string', default: 'M' }, out: { type: 'string' }, printfiles: { type: 'string' } } })
  if (!/^[a-z]+$/.test(a.place || '')) throw Error('--place is missing')
  const place = JSON.parse(fs.readFileSync(path.join(a.data, a.place + '.json')))
  const { files, order } = make({ place, start: a.start, yarns: a.yarns, size: a.size, sizes: a.printfiles ? JSON.parse(fs.readFileSync(a.printfiles)) : {} })
  fs.mkdirSync(a.out, { recursive: true })
  for (const [n, b] of Object.entries(files)) fs.writeFileSync(path.join(a.out, n + '.png'), b)
  fs.writeFileSync(path.join(a.out, 'order.json'), JSON.stringify(order, null, 2))
  console.log(a.out, Object.entries(files).map(([n, b]) => `${n} ${b.length} B`).join(', '))
}

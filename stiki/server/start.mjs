// Palaišana uz servera. Vide (.env, nekad git): MC_SHOP_ID, MC_SECRET, EMAIL_HOST, EMAIL_HOST_USER, EMAIL_HOST_PASSWORD.
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { catalog, deals, shop } from '../shop.mjs'
import { makeCommerce } from './maksajums.mjs'
import { veikals } from './veikals.mjs'

const file = (p) => fileURLToPath(new URL(p, import.meta.url))
const missing = ['MC_SHOP_ID', 'MC_SECRET', 'EMAIL_HOST', 'EMAIL_HOST_USER', 'EMAIL_HOST_PASSWORD'].filter((k) => !process.env[k])
// Slēgts veikals drīkst griezties bez atslēgām (visu noraida); atvērts bez tām nestartē.
if (missing.length && shop.open) throw new Error(`Vidē trūkst: ${missing.join(', ')}`)

const send = (m) => new Promise((ok, no) => {
  const p = spawn('python3', [file('pasts.py')], { stdio: ['pipe', 'ignore', 'pipe'], timeout: 40000 })
  let err = ''
  p.stderr.on('data', (d) => { err += d })
  p.on('error', no)
  p.on('close', (code) => (code === 0 ? ok() : no(new Error(err.trim().split('\n').pop() || `kods ${code}`))))
  p.stdin.on('error', () => {})
  p.stdin.end(JSON.stringify(m))
})
const { server, flush } = veikals({
  shop, catalog, deals, send, dir: process.env.DATA_DIR ?? '/var/lib/stiki-veikals',
  lockers: JSON.parse(readFileSync(file('../pakomati.json'), 'utf8')),
  payment: makeCommerce({ host: process.env.MC_HOST, shopId: process.env.MC_SHOP_ID, secret: process.env.MC_SECRET, site: shop.site }),
})
flush()
setInterval(flush, 120000)
server.listen(Number(process.env.PORT ?? 8031), '127.0.0.1', () => console.log(`stiki-veikals klausās, veikals ${shop.open ? 'ATVĒRTS' : 'slēgts'}${missing.length ? `, vēl trūkst: ${missing.join(', ')}` : ''}`))

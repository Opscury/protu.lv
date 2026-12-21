// Local preview: node gads/test/serve.mjs [data folder] (default gads/test/dati), http://localhost:8095
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'
const here = path.dirname(fileURLToPath(import.meta.url)), site = path.join(here, '../dist/site'), data = path.resolve(process.argv[2] || path.join(here, 'dati'))
const type = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', woff2: 'font/woff2', jpg: 'image/jpeg' }
http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'
  const root = p.startsWith('/dati/') ? data : site, f = path.join(root, p.replace(/^\/dati\//, '/'))
  if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end() }
  r.writeHead(200, { 'Content-Type': type[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r)
}).listen(8095, () => console.log('http://localhost:8095'))

// node spele/build.mjs            → spele/dist/<slug>/ katrai mapei quests/
// Katra mape dist/ ir pilna, patstāvīga spēle: to var likt uz jebkura statiska servera.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url)), dist = join(here, 'dist')
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]))

rmSync(dist, { recursive: true, force: true })
for (const slug of readdirSync(join(here, 'quests'))) {
  const out = join(dist, slug), src = join(here, 'quests', slug)
  mkdirSync(out, { recursive: true })
  cpSync(join(here, 'engine'), out, { recursive: true })
  cpSync(src, out, { recursive: true })
  const q = JSON.parse(readFileSync(join(src, 'quest.json'), 'utf8'))

  const missing = [...new Set(JSON.stringify(q).match(/img\/[\w.-]+/g) || [])].filter((f) => !existsSync(join(out, f)))
  if (missing.length) throw new Error(`${slug}: trūkst ${missing.join(', ')}`)
  if (new Set(q.tasks.map((t) => t.id)).size !== q.tasks.length) throw new Error(`${slug}: atkārtojas uzdevuma id`)

  const first = (v) => (typeof v === 'object' ? v.lv : v)
  const fill = { TITLE: esc(first(q.title)), DESCRIPTION: esc(first(q.intro)), THEME: q.theme?.field || '#7A1F4B', URL: `https://spele.protu.lv/${slug}/`, SLUG: slug }
  const put = (f, more = {}) => writeFileSync(join(out, f), Object.entries({ ...fill, ...more }).reduce((s, [k, v]) => s.replaceAll(`__${k}__`, () => v), readFileSync(join(out, f), 'utf8')))
  put('index.html'); put('redaktors.html')
  writeFileSync(join(out, 'manifest.webmanifest'), JSON.stringify({ name: first(q.title), short_name: first(q.title), start_url: './', display: 'standalone', background_color: fill.THEME, theme_color: fill.THEME, icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' }] }))

  // Bezsaistei: dzinējs un quest.json; attēlus lapa pieliek pati pēc quest.json saraksta.
  const shell = files(out).map((f) => relative(out, f).replaceAll('\\', '/')).filter((f) => !/^(img\/|redaktors|editor|sw\.js|og\.png|lib\/qrcode|index\.html)|\.txt$/.test(f)).sort()
  const hash = createHash('sha256')
  for (const f of [...shell, 'index.html', 'sw.js']) hash.update(readFileSync(join(out, f)))
  put('sw.js', { VERSION: hash.digest('hex').slice(0, 10), FILES: JSON.stringify(['./', ...shell]) })
  console.log(`${slug}: ${files(out).length} faili`)
}

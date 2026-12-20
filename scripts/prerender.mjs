// Pēc `vite build`: pakalpojumu lapas kļūst par statisku HTML ar īstu tekstu
// (dist/pakalpojumi/…/index.html), un tiek uzģenerēts dist/sitemap.xml.
// Pārlūkā React lapu uzzīmē no jauna, tāpēc viss pārējais strādā kā līdz šim.
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

// Divas vietnes no viena koda: npm run build → dist (protu.lv), npm run build:valdis → dist-valdis.
const outDir = process.argv[2] ?? 'dist'
const dist = join(root, outDir)
const ssr = join(root, `${outDir}-ssr`)

const { render, renderHomeHead, renderPathHead, headOnlyPaths, prerenderHome, prerenderPaths, sitemapXml, SITE } = await import(
  pathToFileURL(join(ssr, 'entry-server.js')).href
)
// Inter Tight (latin + latin-ext, Latvian needs both) is preloaded: without it the text reflows when the
// font arrives (Lighthouse CLS 0.15 on text-led pages on a phone, 5 Dec 2026).
const fonts = (await readdir(join(dist, 'assets'))).filter((f) => /^inter-tight-latin(-ext)?-wght-normal-.*\.woff2$/.test(f))
const preload = fonts
  .map((f) => `<link rel="preload" href="/assets/${f}" as="font" type="font/woff2" crossorigin>`)
  .join('\n    ')
const template = (await readFile(join(dist, 'index.html'), 'utf8')).replace(
  /(\s*)(<link rel="stylesheet")/,
  (_, space, link) => `${space}${preload}${space}${link}`,
)

for (const path of prerenderPaths) {
  const file = join(dist, path, 'index.html')
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, render(path, template))
  console.log(`prerendered ${path}`)
}

// Gadījuma izpētes: sava galva bez satura (to zīmē pārlūks), lai saites priekšskatījums nav sākumlapas.
for (const path of headOnlyPaths) {
  const file = join(dist, path, 'index.html')
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, renderPathHead(path, template))
  console.log(`wrote head for ${path}`)
}

// Sākumlapa (un visu nezināmo ceļu SPA rezerve). protu.lv: pilns HTML, lai pirmā skata attēls ir
// lapā no pirmā baita; valdis.protu.lv: tikai galva ar šīs vietnes virsrakstu un adresēm.
if (prerenderHome) {
  await writeFile(join(dist, 'index.html'), render('/', template))
  console.log('prerendered /')
} else {
  await writeFile(join(dist, 'index.html'), renderHomeHead(template))
  console.log('wrote home head')
}

// 404.html: nginx's error_page for addresses that are no file (see deploy/nginx-404.md). Its head says
// noindex; React draws NotFound for whatever address it is shown at.
await writeFile(join(dist, '404.html'), render('/404', template))
console.log('wrote 404.html')

await writeFile(join(dist, 'sitemap.xml'), sitemapXml())
console.log('wrote sitemap.xml')

// public/robots.txt ir protu.lv (ar konkursu sitemap); citai vietnei — savs.
if (SITE !== 'https://protu.lv') {
  await writeFile(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`)
  console.log(`wrote robots.txt for ${SITE}`)
  // public/llms.txt apraksta protu.lv; citai vietnei tas neder.
  await rm(join(dist, 'llms.txt'), { force: true })
}
await rm(ssr, { recursive: true, force: true })

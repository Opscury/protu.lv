// node stiki/build.mjs → dist-stiki/ (statisks HTML, bez bibliotēkām)
import { createHash } from 'node:crypto'
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { catalog, deals, products, shop } from './shop.mjs'
import { esc } from './src/bits.mjs'
import { home } from './src/home.mjs'
import { atteikties, footer, kase, missing, noteikumi, paldies, privatums } from './src/pages.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const out = join(here, '..', 'dist-stiki')
const preview = !shop.open
const about = (d) => (preview ? `Lapa vēl tiek būvēta. ${d}` : d)

// Pašnodarbinātā reģistrācijas numurs ir personas kods: tas nedrīkst nonākt ne lapā, ne publiskajā repo.
if (/\d{6}\s*-?\s*\d{5}/.test(JSON.stringify(shop.seller))) throw new Error('shop.mjs seller laukos ir kaut kas līdzīgs personas kodam. Izņem to, pirms komitē.')
if (shop.open) {
  // regNo nav obligāts, jo tas var būt personas kods (README, 2. punkts).
  const empty = Object.entries(shop.seller).filter(([k, v]) => !v && k !== 'regNo').map(([k]) => `seller.${k}`)
  if (!shop.sendDays) empty.push('sendDays')
  if (empty.length) throw new Error(`Veikalu nevar atvērt, shop.mjs trūkst: ${empty.join(', ')}`)
}

await rm(out, { recursive: true, force: true })
await mkdir(join(out, 'a'), { recursive: true })

const url = {}
/** Ieraksta failu ar saturu nosaukumā: to drīkst kešot uz visiem laikiem. */
async function asset(name, data) {
  const dot = name.lastIndexOf('.')
  const file = `a/${name.slice(0, dot)}.${createHash('sha256').update(data).digest('hex').slice(0, 8)}${name.slice(dot)}`
  await writeFile(join(out, file), data)
  return (url[name] = `/${file}`)
}
const fill = (text) => text.replace(/@@([\w.-]+)@@/g, (_, n) => { if (!url[n]) throw new Error(`Nav attēla vai fonta: ${n}`); return url[n] })

for (const dir of ['fonts', 'img'])
  for (const f of await readdir(join(here, dir))) if (!f.endsWith('.txt')) await asset(f, await readFile(join(here, dir, f)))
const css = await asset('style.css', fill((await readFile(join(here, 'src/style.css'), 'utf8')).replace('@@fails@@', '')))
const js = async (name, ...uses) => {
  let code = await readFile(join(here, 'src', name), 'utf8')
  for (const u of uses) code = code.replace(`'./${u}'`, `'${url[u]}'`)
  return asset(name, code)
}
await js('cart.mjs')
await js('app.mjs', 'cart.mjs')
await js('forms.mjs', 'app.mjs')

const more = Object.fromEntries(products.filter((p) => !p.to).map((p) => [p.id, { title: p.title, text: p.text, size: p.size, material: p.material, price: p.price }]))

function page({ path, title, description, body, script = 'app.mjs', noindex = false }) {
  const data = {
    open: shop.open, rules: { post: shop.post, freeFrom: shop.freeFrom, deals }, more: path === '/' ? more : {},
    catalog: catalog.map(({ id, price, group }) => ({ id, price, group })),
  }
  return fill(`<!doctype html>
<html lang="lv">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(about(description))}">
${preview || noindex ? '<meta name="robots" content="noindex">' : ''}
<link rel="canonical" href="${shop.site}${path}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(about(description))}">
<meta property="og:url" content="${shop.site}${path}">
<meta property="og:locale" content="lv_LV">
<meta name="theme-color" content="#d95b3c">
<link rel="icon" href="@@ikona.svg@@" type="image/svg+xml">
<link rel="preload" href="@@bricolage-condensed-800.woff2@@" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="@@courier-prime-latin-400.woff2@@" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${css}">
<link rel="modulepreload" href="${url['cart.mjs']}">
<script type="module" src="${url[script]}"></script>
<script defer src="https://stats.protu.lv/script.js" data-website-id="${shop.umami}" data-domains="nevajag.lv"></script>
</head>
<body>
<div class="pg" id="top">
${preview ? '<div class="pre"><b>Lapa vēl tiek būvēta</b><p>Veikalu atvērsim pavasarī, līdz tam pasūtīt nevar. Attēli ir mākslīgā intelekta paraugi, nevis īstās uzlīmes.</p></div>' : ''}
${body}
</div>
<script type="application/json" id="dati">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
</body>
</html>
`)
}

const D = 'Latviešu uzlīmes ar dzīvniekiem, kuriem ir savs viedoklis: komplekti, lapas un numurēta sērija. Laptopam, pudelei, telefonam un plānotājam.'
const pages = [
  { path: '/', file: 'index.html', title: `${shop.name}: uzlīmes, ko nevajag, bet gribas`, description: D, body: home({ footer: footer(), preview }) },
  { path: '/kase/', title: `Kase | ${shop.name}`, description: 'Pasūtījuma noformēšana.', body: kase(), script: 'forms.mjs', noindex: true },
  { path: '/paldies/', title: `Paldies! | ${shop.name}`, description: 'Pasūtījuma statuss.', body: paldies(), script: 'forms.mjs', noindex: true },
  { path: '/noteikumi/', title: `Piegāde un noteikumi | ${shop.name}`, description: 'Kā pasūtīt, samaksāt, saņemt un atdot uzlīmes.', body: noteikumi() },
  { path: '/privatums/', title: `Privātuma politika | ${shop.name}`, description: 'Kādus datus veikals glabā un kāpēc.', body: privatums() },
  { path: '/atteikties/', title: `Atteikties no līguma | ${shop.name}`, description: 'Atteikuma forma 14 dienu laikā pēc saņemšanas.', body: atteikties(), script: 'forms.mjs' },
  { path: '/404.html', file: '404.html', title: `Šīs lapas nav | ${shop.name}`, description: 'Lapa nav atrasta.', body: missing(), noindex: true },
]
for (const p of pages) {
  const file = join(out, p.file ?? join(p.path.slice(1), 'index.html'))
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, page(p))
}
await copyFile(join(here, 'pakomati.json'), join(out, 'pakomati.json'))
await writeFile(join(out, 'robots.txt'), preview ? 'User-agent: *\nAllow: /\n' : `User-agent: *\nAllow: /\nSitemap: ${shop.site}/sitemap.xml\n`)
if (!preview) await writeFile(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${pages.filter((p) => !p.noindex).map((p) => `<url><loc>${shop.site}${p.path}</loc></url>`).join('')}</urlset>\n`)
console.log(`dist-stiki: ${pages.length} lapas, ${Object.keys(url).length} faili, ${preview ? 'PRIEKŠSKATĪJUMS (pasūtīt nevar)' : 'ATVĒRTS'}`)

// node gads/build.mjs  ->  gads/dist/site (static page, LV and EN) + gads/dist/server (nightly update)
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { T } from './strings.mjs'
const here = path.dirname(fileURLToPath(import.meta.url)), out = path.join(here, 'dist')
const UMAMI = '5768ee8c-71c3-4926-b3dd-1ba9535ce877'
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const v = Date.now().toString(36)

const page = (l, t) => `<!doctype html>
<html lang="${l}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t.title)}</title>
<meta name="description" content="${esc(t.desc)}">
<link rel="canonical" href="https://gads.protu.lv${t.path}">
<link rel="alternate" hreflang="lv" href="https://gads.protu.lv/"><link rel="alternate" hreflang="en" href="https://gads.protu.lv/en/"><link rel="alternate" hreflang="x-default" href="https://gads.protu.lv/en/">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(t.title)}"><meta property="og:description" content="${esc(t.desc)}">
<meta property="og:url" content="https://gads.protu.lv${t.path}"><meta property="og:image" content="https://gads.protu.lv/og-${l}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="preload" href="/fonts/cc-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/style.css?v=${v}">
<script type="module" src="/app.js?v=${v}"></script>
${UMAMI.length === 36 ? `<script defer src="https://stats.protu.lv/script.js" data-website-id="${UMAMI}" data-domains="gads.protu.lv"></script>` : ''}
<script type="application/json" id="t">${JSON.stringify(t).replace(/</g, '\\u003c')}</script>
</head>
<body>
<header><h1>${t.h1}</h1><a class="lang" href="${t.other}" hreflang="${l === 'lv' ? 'en' : 'lv'}">${t.otherName}</a></header>
<main>
<section class="maker">
  <div class="panel">
    <p class="lead">${t.lead}</p>
    <form id="form">
      <label class="f">${t.place}<select id="place" name="v"></select></label>
      <div class="f"><label for="start">${t.start}</label>
        <div class="step"><button type="button" id="prev" aria-label="${t.prev}">−1</button><input id="start" type="date" required><button type="button" id="next" aria-label="${t.next}">+1</button></div>
      </div>
      <fieldset class="yarns"><legend>${t.yarn}</legend><div id="yarns"></div></fieldset>
    </form>
    <dl class="facts"><div><dt>${t.coldest}</dt><dd><button type="button" id="cold">&nbsp;</button></dd></div><div><dt>${t.warmest}</dt><dd><button type="button" id="hot">&nbsp;</button></dd></div><div id="meanrow"><dt>${t.mean}</dt><dd id="mean">&nbsp;</dd></div></dl>
    <p id="note" class="note" role="status"></p>
  </div>
  <div class="stage">
    <canvas id="sweater" role="img" aria-label="${esc(t.canvas)}"></canvas>
    <div class="reader">
      <canvas id="lens" width="322" height="154" aria-hidden="true"></canvas>
      <div><output id="read" for="row">&nbsp;</output><input id="row" type="range" min="0" max="364" value="0" aria-label="${t.day}"><p class="note">${t.hint}</p></div>
    </div>
    <div class="acts"><button type="button" id="chart" class="big">${t.getChart}</button><button type="button" id="pic">${t.getPic}</button><button type="button" id="link">${t.link}</button></div>
  </div>
</section>
<section class="signs"><h2>${t.signsH}</h2><p>${t.signsP}</p>
  <canvas id="grow" aria-hidden="true"></canvas><p class="ends" aria-hidden="true"><span>${t.cold}</span><span>${t.warm}</span></p>
  <ol id="months">${t.months.map((m, i) => `<li><canvas data-m="${i}" aria-hidden="true"></canvas><b>${t.signs[i]}</b><span>${m}</span></li>`).join('')}</ol>
  <p class="note">${t.signsNote}</p>
</section>
<section class="two">
  <div><h2>${t.chartH}</h2><p>${t.chartP}</p><button type="button" id="chart2">${t.getChart}</button></div>
  <div><h2>${t.nightH}</h2><p>${t.nightP} <b id="latest">…</b></p></div>
</section>
<section class="order"><h2>${t.orderH}</h2><p>${t.orderP}</p><p>${t.orderQ}</p>
  <div class="buy"><label>${t.size}<select id="size">${['2XS', 'XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'].map((s) => `<option${s === 'M' ? ' selected' : ''}>${s}</option>`).join('')}</select></label><button type="button" class="big" id="want">${t.want}</button></div>
  <p id="wanted" role="status"></p>
</section>
</main>
<footer><p>${t.credits}</p><p>${t.by} <a href="https://protu.lv/${l === 'en' ? '?lang=en' : ''}">protu.lv</a></p></footer>
</body></html>
`
fs.rmSync(out, { recursive: true, force: true })
fs.cpSync(path.join(here, 'site'), path.join(out, 'site'), { recursive: true })
fs.cpSync(path.join(here, 'server'), path.join(out, 'server'), { recursive: true, filter: (f) => !f.includes('__pycache__') })
fs.mkdirSync(path.join(out, 'site/en'))
fs.writeFileSync(path.join(out, 'site/index.html'), page('lv', T.lv))
fs.writeFileSync(path.join(out, 'site/en/index.html'), page('en', T.en))
const app = path.join(out, 'site/app.js')
fs.writeFileSync(app, fs.readFileSync(app, 'utf8').replace("'./pattern.js'", `'./pattern.js?v=${v}'`))
fs.writeFileSync(path.join(out, 'site/robots.txt'), 'User-agent: *\nAllow: /\nSitemap: https://gads.protu.lv/sitemap.xml\n')
fs.writeFileSync(path.join(out, 'site/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${Object.values(T).map((t) => `<url><loc>https://gads.protu.lv${t.path}</loc></url>`).join('')}</urlset>\n`)
console.log('built', out)

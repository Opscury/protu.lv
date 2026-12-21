// node viesunams/build.mjs → dist-viesunams/ (statisks HTML abās valodās, bez bibliotēkām)
import { createHash } from 'node:crypto'
import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { house, photos } from './house.mjs'
import { ownerNotes, ui } from './src/ui.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const out = join(here, '..', 'dist-viesunams')
const PROTU = 'https://protu.lv/majaslapa-viesu-namam/'
const WIDTHS = [480, 960, 1600]

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const hash = (data) => createHash('sha256').update(data).digest('hex').slice(0, 8)

await rm(out, { recursive: true, force: true })
await mkdir(join(out, 'a'), { recursive: true })

/** Ieraksta failu ar saturu nosaukumā: to drīkst kešot uz visiem laikiem. */
async function asset(name, data) {
  const dot = name.lastIndexOf('.')
  const file = `a/${name.slice(0, dot)}.${hash(data)}${name.slice(dot)}`
  await writeFile(join(out, file), data)
  return `/${file}`
}

const fontUrl = {}
for (const f of (await readdir(join(here, 'fonts'))).filter((f) => f.endsWith('.woff2')))
  fontUrl[f] = await asset(f, await readFile(join(here, 'fonts', f)))

const imageUrl = {}
for (const id of Object.keys(photos))
  for (const w of WIDTHS) imageUrl[`${id}-${w}`] = await asset(`${id}-${w}.webp`, await readFile(join(here, 'photos', `${id}-${w}.webp`)))

const theme = `:root{${Object.entries(house.theme).map(([k, v]) => `--${k}:${v}`).join(';')}}\n`
const css = theme + (await readFile(join(here, 'src/style.css'), 'utf8')).replace(/url\(fonts\/([^)]+)\)/g, (_, f) => `url(${fontUrl[f]})`)
const cssUrl = await asset('style.css', css)
const bookingUrl = await asset('booking.js', await readFile(join(here, 'src/booking.mjs')))
const appUrl = await asset('app.js', (await readFile(join(here, 'src/app.mjs'), 'utf8')).replace('./booking.mjs', bookingUrl))

function page(l) {
  const t = Object.fromEntries(Object.entries(ui).map(([k, v]) => [k, v[l]]))
  const lang = ['lv', 'en'][l]
  const path = ['/', '/en/'][l]
  const eur = (n) => (l ? `€${n}` : `${n} €`)
  const img = (id, sizes, extra = 'loading="lazy"') => {
    const p = photos[id]
    return `<img src="${imageUrl[`${id}-960`]}" srcset="${WIDTHS.map((w) => `${imageUrl[`${id}-${w}`]} ${w}w`).join(', ')}" sizes="${sizes}" width="${p.w}" height="${p.h}" alt="${esc(p.alt[l])}" decoding="async" ${extra}>`
  }
  const lowest = (r) => Math.min(...Object.values(r.price))

  // Pārlūkam vajadzīgie dati: tikai šīs valodas teksti.
  const data = {
    lang, demo: house.demo, name: house.name, email: house.email, timeZone: house.timeZone, maxNights: house.maxNights,
    formEndpoint: house.formEndpoint, availabilityUrl: house.availabilityUrl, season: house.season,
    rooms: house.rooms.map((r) => ({ id: r.id, name: r.name[l], guests: r.guests, price: r.price })),
    extras: house.extras.map((e) => ({ id: e.id, name: e.name[l], per: e.per, price: e.price })),
    t: Object.fromEntries(['weekendFrom', 'pickArrival', 'pickDeparture', 'legendFree', 'legendTaken', 'needDates', 'needName', 'needEmail',
      'sentTitle', 'sentText', 'failed', 'demoSentTitle', 'demoSentText', 'demoAgain', 'send', 'sending', 'total', 'noDates'].map((k) => [k, t[k]])),
  }

  const jsonLd = house.demo ? '' : `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org', '@type': 'BedAndBreakfast', name: house.name, url: house.site + path, email: house.email,
    description: house.description[l], address: house.address[l], image: house.site + imageUrl['hero-1600'],
    priceRange: `€${Math.min(...house.rooms.map(lowest))}–€${Math.max(...house.rooms.flatMap((r) => Object.values(r.price)))}`,
  }).replace(/</g, '\\u003c')}</script>`

  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(house.title[l])}</title>
<meta name="description" content="${esc(house.description[l])}">
${house.demo ? '<meta name="robots" content="noindex">' : ''}
<link rel="canonical" href="${house.site}${path}">
<link rel="alternate" hreflang="lv" href="${house.site}/">
<link rel="alternate" hreflang="en" href="${house.site}/en/">
<meta property="og:title" content="${esc(house.title[l])}">
<meta property="og:description" content="${esc(house.description[l])}">
<meta property="og:image" content="${house.site}${imageUrl['hero-1600']}">
<meta property="og:url" content="${house.site}${path}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${house.theme.paper}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="preload" href="${fontUrl['brygada-1918-latin-wght-normal.woff2']}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${cssUrl}">
<link rel="modulepreload" href="${bookingUrl}">
<script type="module" src="${appUrl}"></script>
${jsonLd}
</head>
<body>
<a class="skip" href="#saturs">${t.skip}</a>
${house.demo ? `<p class="demo-bar"><span>${t.demoBar}</span> <a href="${PROTU}">${t.demoLink}</a></p>` : ''}
<header class="top wrap">
  <a class="mark" href="${path}">${esc(house.name)}</a>
  <nav aria-label="${l ? 'Main' : 'Galvenā izvēlne'}">
    <a href="#istabas">${t.navRooms}</a>
    <a href="#datumi">${t.navDates}</a>
    <a href="#vieta">${t.navPlace}</a>
  </nav>
  <a class="lang" href="${['/en/', '/'][l]}" hreflang="${['en', 'lv'][l]}" lang="${['en', 'lv'][l]}">${t.otherLang}</a>
</header>
<main id="saturs">
  <section class="hero">
    <div class="hero-photos">
      ${img('house', '(max-width: 760px) 42vw, 34vw', 'fetchpriority="high"')}
      ${img('hero', '(max-width: 760px) 58vw, 66vw', 'fetchpriority="high"')}
    </div>
    <div class="hero-text wrap">
      <h1>${esc(house.headline[l])}</h1>
      <p>${esc(house.lead[l])}</p>
    </div>
    <div class="weekends wrap" id="nogales">
      <h2>${t.weekendsTitle}</h2>
      <div class="weekend-list" data-weekends></div>
      <a class="weekend-all" href="#datumi">${t.allDates}</a>
    </div>
  </section>

  <section class="wrap rooms" id="istabas">
    <h2 class="big">${t.navRooms}</h2>
    <ul>
      ${house.rooms.map((r, i) => `<li class="room">
        <div class="room-photo">${img(r.photo, '(max-width: 760px) 100vw, 50vw', i ? 'loading="lazy"' : '')}</div>
        <div class="room-text">
          <h3>${esc(r.name[l])}</h3>
          <p>${esc(r.text[l])}</p>
          <p class="room-facts">${esc(r.facts[l])}</p>
          <dl class="prices">
            <div><dt>${t.priceBase}</dt><dd>${eur(r.price.base)}</dd></div>
            <div><dt>${t.priceWeekend}</dt><dd>${eur(r.price.weekend)}</dd></div>
            <div><dt>${esc(house.season.label[l])}</dt><dd>${eur(r.price.season)}</dd></div>
          </dl>
          <a class="link" href="#datumi" data-pick-room="${r.id}">${t.pickRoom}<span class="sr">: ${esc(r.name[l])}</span></a>
        </div>
      </li>`).join('\n      ')}
    </ul>
  </section>

  <section class="book" id="datumi">
    <div class="wrap">
      <h2 class="big">${t.bookTitle}</h2>
      <p class="book-lead">${t.bookLead}</p>
      <form class="book-grid" novalidate data-form>
        <div class="book-dates">
          <fieldset class="tabs">
            <legend class="sr">${t.room}</legend>
            ${house.rooms.map((r, i) => `<label><input type="radio" name="room" value="${r.id}"${i ? '' : ' checked'}><span><b>${esc(r.name[l])}</b> <small>${t.upTo} ${r.guests} ${t.guestsWord} · ${t.from} ${eur(lowest(r))}</small></span></label>`).join('\n            ')}
          </fieldset>
          <div class="cal-head">
            <button type="button" data-prev aria-label="${t.prev}"></button>
            <p data-hint aria-live="polite">${t.pickArrival}</p>
            <button type="button" data-next aria-label="${t.next}"></button>
          </div>
          <div class="months" data-months></div>
          <p class="legend"><span class="k free">${t.legendFree}</span><span class="k taken">${t.legendTaken}</span><span class="k half">${t.legendHalf}</span></p>
          ${house.demo ? `<label class="owner"><input type="checkbox" data-owner><span>${t.ownerView}</span></label>
          <p class="legend owner-legend" hidden data-owner-legend><span class="k src-booking">${t.srcBooking}</span><span class="k src-airbnb">${t.srcAirbnb}</span><span class="k src-tiesi">${t.srcDirect}</span></p>` : ''}
        </div>
        <div class="ask">
          <div data-summary class="summary"><p>${t.needDates}</p></div>
          <label class="field narrow">${t.guests}<select name="guests"></select></label>
          <fieldset class="extras">
            <legend>${t.extras}</legend>
            ${house.extras.map((e) => `<label><input type="checkbox" name="extra" value="${e.id}"><span>${esc(e.name[l])} <small>${esc(e.unit[l])}</small></span></label>`).join('\n            ')}
          </fieldset>
          <label class="field">${t.name}<input name="name" autocomplete="name" required></label>
          <label class="field">${t.email}<input name="email" type="email" autocomplete="email" required></label>
          <label class="field">${t.phone}<input name="phone" type="tel" autocomplete="tel"></label>
          <label class="field">${t.message}<textarea name="message" rows="3"></textarea></label>
          <p class="error" role="alert" data-error></p>
          <button class="send" type="submit">${t.send}</button>
        </div>
      </form>
      <div class="sent" data-sent hidden tabindex="-1"></div>
    </div>
  </section>

  <section class="wrap place" id="vieta">
    <h2 class="big">${t.placeTitle}</h2>
    <div class="place-grid">
      ${house.place.map((p) => `<figure class="place-${p.photo}">${img(p.photo, '(max-width: 760px) 100vw, 45vw')}<figcaption><h3>${esc(p.title[l])}</h3><p>${esc(p.text[l])}</p></figcaption></figure>`).join('\n      ')}
    </div>
    <h2 class="mid">${t.factsTitle}</h2>
    <dl class="facts">
      ${house.facts.map((f) => `<div><dt>${esc(f.q[l])}</dt><dd>${esc(f.a[l])}</dd></div>`).join('\n      ')}
    </dl>
  </section>
  ${house.demo ? `<section class="owners"><div class="wrap">
    <h2 class="big">${t.ownerTitle}</h2>
    <div class="owner-grid">
      ${ownerNotes.map((n) => `<div><h3>${n.title[l]}</h3><p>${n.text[l]}</p></div>`).join('\n      ')}
    </div>
    <a class="owner-cta" href="${PROTU}">${t.ownerCta}</a>
  </div></section>` : ''}
</main>
<footer class="foot"><div class="wrap">
  <p class="mark">${esc(house.name)}</p>
  <p>${esc(house.address[l])}<br>${esc(house.email)}</p>
  <details><summary>${t.photoCredits}</summary><ul>
    ${Object.values(photos).map((p) => `<li><a href="${p.url}">${esc(p.author)}, ${esc(p.source)}</a></li>`).join('\n    ')}
  </ul></details>
</div></footer>
<script type="application/json" id="dati">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
</body>
</html>
`
}

await mkdir(join(out, 'en'), { recursive: true })
await writeFile(join(out, 'index.html'), page(0))
await writeFile(join(out, 'en', 'index.html'), page(1))
await copyFile(join(here, 'src/favicon.svg'), join(out, 'favicon.svg'))
await writeFile(join(out, 'robots.txt'), 'User-agent: *\nAllow: /\n')
console.log(`dist-viesunams: ${(await readdir(join(out, 'a'))).length} faili + 2 lapas`)

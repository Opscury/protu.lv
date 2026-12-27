import { catalog, deals, products, series, shop } from '../shop.mjs'
import { eur } from './cart.mjs'
import { count, doodle, esc, icon, st } from './bits.mjs'

const looks = [['', '', -0.7], ['k2', 'chk rt', 0.6], ['k3', 'b', 0.5], ['', 'c rt', -0.5]]
const place = ([l, t, w, r]) => `left:${l}%;top:${t}%;width:${w}%;--r:${r}deg`

function picture(pic) {
  if (pic.scatter) return pic.scatter.map(([n, alt, ...p]) => st(n, '', alt, place(p))).join('')
  return `<div class="sheet s${pic.cols}">${pic.sheet.map((n) => (n.t ? `<span class="wd${n.t.length > 7 && !n.t.includes(' ') ? ' l' : ''}">${esc(n.t)}</span>` : `<img src="@@s-${n}.webp@@" alt="" decoding="async" loading="lazy">`)).join('')}</div>`
}

const look = (i) => looks[i % looks.length]
const card = (p, i) => {
  const [k, tape, r] = look(i)
  const buy = p.to
    ? `<a class="btn" href="${p.to}" aria-label="Izvēlēties numurus: ${esc(p.title)}">IZVĒLIES</a>`
    : `<button class="btn" type="button" aria-label="Pielikt grozam: ${esc(p.title)}" data-add="${p.id}">PIELIKT${count(`data-q="${p.id}"`)}</button>`
  return `<li class="card ${k}" style="--r:${r}deg" data-card="${p.id}" data-tags="${p.tags.join(' ')}">
  <span class="tape ${tape}"></span>
  <h3 class="ttl"><span class="uline">${esc(p.title)}</span></h3>
  ${p.to ? '' : `<button class="fav" type="button" aria-pressed="false" aria-label="Mīļākās: ${esc(p.title)}" data-fav="${p.id}">${icon.heart}</button>`}
  <p class="lab">${esc(p.label)}</p>
  ${p.to ? `<div class="pic">${picture(p.pic)}</div>` : `<button class="pic" type="button" aria-label="Apskatīt: ${esc(p.title)}" data-more="${p.id}">${picture(p.pic)}</button>`}
  <div class="buy"><span class="price">${eur(p.price)}</span>${buy}</div>
</li>`
}
/** Pēdējā kartīte: pasūtījums pēc vēlmes, lai arī tas ir tur, kur skatās preces. */
const ownCard = (i) => {
  const [k, tape, r] = look(i)
  return `<li class="card ${k} own" style="--r:${r}deg" data-card="savas" data-tags="skolotajiem">
  <span class="tape ${tape}"></span>
  <h3 class="ttl"><span class="uline">Tavs dizains</span></h3>
  <p class="lab">Maza tirāža</p>
  <div class="pic">${st('zoss-skrit', '', 'Zoss uz skrituļdēļa', place([24, 0, 52, 4]))}</div>
  <div class="buy"><span></span><a class="btn" href="#pasutijums">UZZINĀT</a></div>
</li>`
}

const turn = [-5, 4, -3, 5, 3, -4, 4, -6, 5, -3, 6, -4]
const slot = (s, i) => {
  const id = `s${s.no}`
  const img = s.img ? `<img src="@@s-${s.img}.webp@@" alt="${esc(s.alt)}" decoding="async" loading="lazy">` : `<span class="soon-q" role="img" aria-label="${esc(s.alt)}, zīmējums vēl top">?</span>`
  return `<li class="slot"${s.rare ? '' : ` data-slot="${id}"`}><span class="no">${s.no}</span>
  <span class="ph" style="--r:${turn[i % turn.length]}deg">${img}${s.rare && s.img ? `<span class="sheen" style="--m:url(@@s-${s.img}.webp@@)"></span>` : ''}</span>
  <span class="nm">${esc(s.title)}</span>${s.rare ? '<span class="rr">RETĀ</span>'
    : `<button class="add" type="button" aria-label="Pielikt grozam: nr. ${s.no}, ${esc(s.title)}, ${eur(series.price)}" data-add="${id}">${icon.plus}${count(`data-q="${id}"`)}</button>`}</li>`
}

const chip = (id, text, look = '') => `<button class="chip ${look}${id === 'visas' ? ' on' : ''}" type="button" aria-pressed="${id === 'visas'}" data-filter="${id}">${text}</button>`
const links = '<a href="#veikals">Veikals</a><a href="#serija">Sērija 1</a><a href="#pasutijums">Tavs dizains</a><a href="#par">Par mani</a>'

export const goal = (done) => `<span data-goal-left>Vēl <b data-left></b> līdz bezmaksas piegādei un dāvanai</span><span data-goal-done hidden>${done}</span>
    <span class="bar"><span class="fill" data-fill></span></span>`

/** Groza rinda katrai precei jau ir lapā; app.mjs parāda tās, kas ir grozā. */
export const cartLines = () => catalog.map((p) => `<li class="line" data-line="${p.id}" hidden>${p.thumb ? `<img class="th" src="@@s-${p.thumb}.webp@@" alt="" loading="lazy">` : '<span class="th soon-q" aria-hidden="true">?</span>'}
  <span class="ln-tx"><b>${esc(p.title)}</b><small>${esc(p.detail)}</small></span>
  <span class="qty"><button type="button" aria-label="Mazāk: ${esc(p.title)}" data-sub="${p.id}">${icon.minus}</button><b data-q="${p.id}"></b><button type="button" aria-label="Vairāk: ${esc(p.title)}" data-add="${p.id}">${icon.plus}</button></span>
  <span class="ln-pr" data-tot="${p.id}"></span></li>`).join('\n')

const rare = products.find((p) => p.id === series.rareIn)

export const home = ({ footer, preview }) => `
<header class="hd wrap">
  <button class="ib menu" type="button" aria-label="Izvēlne" aria-expanded="false" aria-controls="izvelne" data-menu>${icon.menu}</button>
  <nav class="hnav" aria-label="Galvenā izvēlne">${links}</nav>
  <a class="logo" href="#top" aria-label="${shop.name}, uz sākumu" data-home><b>${shop.name}</b></a>
  <div class="hact"><a class="ib favs" href="#veikals" aria-label="Mīļākās" data-show-favs>${icon.heart}${count('data-fav-count')}</a><button class="ib" type="button" aria-label="Grozs" data-cart-toggle>${icon.cart}${count('data-count')}</button></div>
  ${doodle('star', 'a')}${doodle('reg', 'b')}
  <nav class="mnav" id="izvelne" aria-label="Izvēlne" hidden>${links}</nav>
</header>
<p class="ship"><span>Bezmaksas piegāde no ${eur(shop.freeFrom).replace(',00', '')}</span></p>
<main>
<section class="hero wrap"><div class="hero-in">
  <h1 class="hl"><span>LĪMĒ</span><span>VISUR!</span></h1>
  ${st('balodis', 'h-balodis', 'Balodis ar mazu kroni', '', true)}${st('jenots', 'h-jenots', 'Jenots tur picas šķēli kā kausu', '', true)}${st('kakis', 'h-kakis', 'Ruds kaķis saulesbrillēs kefīra kastē', '', true)}
  ${st('varde', 'h-varde', 'Varde zem gailenes kā zem lietussarga', '', true)}${st('zoss-soma', 'h-zoss', 'Zoss saulesbrillēs ar iepirkumu somu', '', true)}${st('b-nudavai', 'h-nudavai', 'Burbulis: nu davai', '', true)}
  ${st('kirsi', 'h-kirsi', 'Ķirši saulesbrillēs', '', true)}${st('i-liesma', 'h-liesma dk')}${st('b-vaibs', 'h-vaibs dk', 'Burbulis: vaibs')}
  ${doodle('star', 'a')}${doodle('spark', 'b')}${doodle('ticks', 'd co')}
  <span class="tape chk"></span>
</div></section>

<nav class="chips" id="veikals" aria-label="Filtrs">
  ${chip('visas', 'Visas')}${chip('komplekti', 'Komplekti', 'p2')}${chip('lapas', 'Lapas', 'p3')}${chip('skolotajiem', 'Skolotājiem', 'p2')}<a class="chip" href="#serija">${series.title}</a>${chip('jaunumi', 'Jaunumi', 'p3')}${chip('fav', 'Mīļākās', 'p2')}
</nav>

<section class="shop wrap" aria-labelledby="veikals-h">
<h2 class="vh" id="veikals-h">Komplekti un lapas</h2>
<div class="note a fav-none" data-fav-none hidden>
  <p>Te vēl nekā nav. Uzspied sirsniņu pie komplekta vai lapas, un atradīsi to šeit.</p>
  <button class="btn" type="button" data-filter="visas">RĀDĪT VISAS</button>
  ${st('b-ejnu', 'n-st', 'Burbulis: ej nu!')}
</div>
<ul class="grid" data-grid>
${products.map(card).join('\n')}
${ownCard(products.length)}
</ul>
<p class="deal"><span>Jebkuras ${deals.sikumi.every} Sīkumu lapas kopā ${eur(deals.sikumi.price)}</span></p>
</section>

<section class="sec wrap" id="serija" aria-labelledby="serija-h"><div class="ser">
  <span class="tape b" style="top:-8px;left:8%;--r:-8deg"></span><span class="tape chk" style="top:-6px;right:9%;--r:7deg"></span>
  ${st('zoss-skrit', 'e-skrit')}
  <div class="ser-hd">
    <div><h2 class="sec-ttl" id="serija-h"><span class="uline">${series.title}</span></h2>
    <p class="ser-sub">Katrai uzlīmei savs numurs. Viena maksā ${eur(series.price)}, jebkuras ${deals.serija.every} kopā ${eur(deals.serija.price)}.</p></div>
    <p class="stamp"><b>${series.items.length}</b><span>uzlīmes</span></p>
  </div>
  <ul class="slots">
${series.items.map(slot).join('\n')}
  </ul>
  <div class="ser-cta"><p>Abas retās ir tikai Pārsteiguma pakā.</p><button class="btn" type="button" aria-label="Pielikt grozam: ${esc(rare.title)}, ${eur(rare.price)}" data-add="${rare.id}">PIELIKT PAKU PAR ${eur(rare.price)}</button></div>
</div></section>

<section class="sec wrap where" aria-labelledby="kur">
  <h2 class="sec-ttl" id="kur"><span class="uline">Līmē, kur gribi</span></h2>
  <ul class="objs">
    <li><div class="obj"><img class="ob" src="@@s-o-laptops.webp@@" alt="" loading="lazy">${st('jenots', '', '', place([35, 13, 27, -8]))}${st('b-vaibs', '', '', place([60, 42, 24, 10]))}${st('i-zvaigzne', '', '', place([33, 55, 15, 14]))}</div><p>uz laptopa</p></li>
    <li><div class="obj tall"><img class="ob" src="@@s-o-pudele.webp@@" alt="" loading="lazy">${st('varde', '', '', place([22, 38, 48, -6]))}${st('i-liesma', '', '', place([42, 72, 26, 8]))}</div><p>uz pudeles</p></li>
    <li><div class="obj tall"><img class="ob" src="@@s-o-telefons.webp@@" alt="" loading="lazy">${st('kakis', '', '', place([20, 40, 60, 6]))}${st('i-sirds', '', '', place([46, 74, 26, -10]))}</div><p>uz telefona</p></li>
    <li><div class="obj pl"><img class="ob" src="@@s-o-planotajs.webp@@" alt="" loading="lazy">${st('b-labibus', '', '', place([26, 12, 36, -6]))}${st('kirsi', '', '', place([40, 50, 30, 8]))}${st('i-dzirksts', '', '', place([22, 62, 17, -12]))}</div><p>plānotājā</p></li>
  </ul>
</section>

<section class="sec wrap duo">
  <article class="note a" id="pasutijums">
    <span class="tape" style="top:-9px;left:-12px;--r:-32deg"></span>
    <h2 class="sec-ttl"><span class="uline">Vajag savas uzlīmes?</span></h2>
    <p>Klasei, zīmolam, kāzām vai dzimšanas dienai. Uzzīmēju un izgriežu arī mazu tirāžu.</p>
    ${shop.seller.email ? `<a class="btn" href="mailto:${esc(shop.seller.email)}?subject=${encodeURIComponent('Savas uzlīmes')}">UZRAKSTĪT AGNESEI</a>` : '<p class="soon-tag">Rakstīt varēs, kad veikals būs atvērts.</p>'}
    ${st('ezis', 'n-st', 'Ezis ar kafiju')}
  </article>
  <article class="note b" id="par">
    <span class="tape c" style="top:-8px;right:-10px;--r:30deg"></span>
    <div class="foto-w"><span class="tape b"></span><div class="foto">${preview ? 'Agneses foto' : '@@FOTO@@'}</div></div>
    <div class="note-tx"><h2 class="sec-ttl"><span class="uline">Sveiki, es esmu Agnese</span></h2>
    <p>${preview ? 'Šeit būs manas pašas zīmētas, drukātas un izgrieztas uzlīmes, mazās partijās.' : 'Katru uzlīmi zīmēju, drukāju un izgriežu pati, mazās partijās.'}</p></div>
  </article>
</section>
</main>
${footer}
<button class="scrim" type="button" tabindex="-1" aria-label="Aizvērt grozu" data-cart-close hidden></button>
<div class="dock">
  <section class="cart" id="grozs" aria-labelledby="grozs-h" data-cart hidden>
    <span class="tape b"></span>
    <div class="cart-hd"><h2 class="sec-ttl" id="grozs-h"><span class="uline">Grozs</span></h2><button class="ib" type="button" aria-label="Aizvērt grozu" data-cart-close data-cart-x>${icon.x}</button></div>
    <div class="cart-empty" data-none><img src="@@s-kapibara.webp@@" alt="Kapibara ar apelsīnu uz galvas" loading="lazy"><div><p>Grozs vēl tukšs. Kapibara nesteidzina.</p><a class="btn" href="#veikals" data-shop>SKATĪT KOMPLEKTUS</a></div></div>
    <div class="cart-full" data-has hidden><ul class="lines">
${cartLines()}
    </ul>
    <div class="goal">${goal('<b>Piegāde bez maksas un retā uzlīme dāvanā.</b>')}<img class="st goal-st" src="@@s-b-baigilabi.webp@@" alt="" data-goal-st hidden></div>
    <dl class="sum"><div><dt>Preces</dt><dd data-full></dd></div><div data-saved-row hidden><dt>Akcija</dt><dd data-saved></dd></div><div><dt>Piegāde</dt><dd data-ship></dd></div><div class="tot"><dt>Kopā</dt><dd data-total></dd></div></dl>
    <a class="btn big" href="/kase/">PASŪTĪT</a></div>
  </section>
  <button class="strip" type="button" data-cart-open data-strip hidden>${goal('<b>Piegāde bez maksas.</b> Baigi labi!')}</button>
  <nav class="bn" aria-label="Apakšējā izvēlne">
    <a class="on" href="#top" data-home data-nav="home">${icon.home}<span>Sākums</span></a>
    <a href="#serija" data-cart-close>${icon.album}<span>${series.title}</span></a>
    <a href="#veikals" data-show-favs data-nav="fav">${icon.heart}<span>Mīļākās</span>${count('data-fav-count')}</a>
    <button type="button" aria-label="Grozs" data-cart-toggle data-nav="cart">${icon.cart}<span>Grozs</span>${count('data-count')}</button>
  </nav>
</div>
<dialog class="more" aria-labelledby="more-h" data-dialog>
  <div class="more-in"><button class="ib" type="button" aria-label="Aizvērt" data-dialog-x>${icon.x}</button>
  <h2 class="sec-ttl" id="more-h"><span class="uline" data-more-title></span></h2>
  <div class="pic" data-more-pic></div>
  <p data-more-text></p>
  <dl class="spec"><div><dt>Izmērs</dt><dd data-more-size></dd></div><div><dt>Materiāls</dt><dd data-more-material></dd></div></dl>
  <div class="buy"><span class="price" data-more-price></span><button class="btn" type="button" data-more-add>PIELIKT</button></div></div>
</dialog>`

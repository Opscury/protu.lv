import { shop } from '../shop.mjs'
import { eur } from './cart.mjs'
import { cartLines } from './home.mjs'
import { esc, logo, st } from './bits.mjs'

const { seller } = shop
const who = seller.name ? `${esc(seller.name)}${seller.regNo ? `, ${esc(seller.regNo)}` : ''}` : ''
const contact = who
  ? `<li>${who}</li><li>${esc(seller.address)}</li><li><a href="mailto:${esc(seller.email)}">${esc(seller.email)}</a></li>${seller.phone ? `<li>${esc(seller.phone)}</li>` : ''}`
  : '<li>Pārdevēja vārds, adrese un e-pasts būs te pirms veikala atvēršanas.</li>'
const free = eur(shop.freeFrom).replace(',00', '')

export const footer = () => `<footer class="ft"><div class="wrap">
  <p class="ft-big">Pērc šodien, nožēlo nekad.</p>
  <div class="ft-cols">
    <div><h2>Piegāde</h2><ul><li>Pakomāts vai vēstule: ${eur(shop.post)}</li><li>No ${free} bez maksas</li>${shop.sendDays ? `<li>Nosūtu ${shop.sendDays} darba dienu laikā</li>` : ''}</ul></div>
    <div><h2>Pircējam</h2><ul><li><a href="/noteikumi/">Piegāde un noteikumi</a></li><li><a href="/noteikumi/#atteikums">14 dienu atteikuma tiesības</a></li><li><a href="/atteikties/">Atteikties no līguma</a></li><li><a href="/privatums/">Privātuma politika</a></li></ul></div>
    <div><h2>Pārdevējs</h2><ul>${contact}</ul></div>
  </div>
  <p class="ft-note">Dekoratīvas uzlīmes laptopam, telefonam un plānotājam. © 2027 ${shop.name}</p>
  ${st('kaija', 'e-kaija', 'Kaija ar frī kartupeli')}${st('b-cau', 'e-cau', 'Burbulis: čau')}
</div></footer>`

const top = `<header class="hd wrap sub"><span></span><a class="logo" href="/" aria-label="${shop.name}, uz sākumu">${logo}</a><span></span></header>`
const doc = (inner, cls = '') => `${top}<main class="wrap doc ${cls}"><a class="back" href="/">Atpakaļ uz veikalu</a><article class="sheet-p">${inner}</article></main>${footer()}`
const h1 = (t) => `<h1>${t}</h1>`
const seen = who ? `${who}, ${esc(seller.address)}, ${esc(seller.email)}${seller.phone ? `, ${esc(seller.phone)}` : ''}` : 'pārdevēja vārds, adrese un e-pasts būs te pirms veikala atvēršanas'

export const noteikumi = () => doc(`${h1('Piegāde un noteikumi')}
<h2>Pārdevējs</h2><p>${seen[0].toUpperCase()}${seen.slice(1)}.</p>
<h2>Kā pasūtīt</h2><p>Ieliec uzlīmes grozā, kasē ieraksti, kur sūtīt, un samaksā. Konts nav vajadzīgs. Apstiprinājumu ar visu pasūtījumu saņemsi e-pastā. Līgums ir noslēgts, kad maksājums ir saņemts.</p>
<p>Visas cenas ir eiro, un tā ir gala cena. Piegādes maksu redzi grozā, pirms maksā.</p>
<h2>Apmaksa</h2><p>Ar bankas karti, Apple Pay, Google Pay vai savu internetbanku. Karšu un bankas datus ievadi maksājumu pakalpojuma lapā, veikals tos neredz.</p>
<h2>Piegāde</h2><p>Sūtu uz pakomātu vai kā vēstuli visā Latvijā. Piegāde maksā ${eur(shop.post)}, pasūtījumiem no ${free} tā ir bez maksas.${shop.sendDays ? ` Nosūtu ${shop.sendDays} darba dienu laikā pēc apmaksas.` : ''} Ja sūtījums nav pienācis 30 dienu laikā pēc pasūtīšanas, raksti, un es to atrisināšu vai atdošu naudu.</p>
<h2 id="atteikums">14 dienu atteikuma tiesības</h2><p>Vari pārdomāt 14 dienu laikā no dienas, kad saņēmi sūtījumu, un iemesls nav jāsaka. Aizpildi <a href="/atteikties/">atteikuma formu</a> vai uzraksti e-pastu.</p>
<p>Pēc tam 14 dienu laikā atsūti uzlīmes atpakaļ nelietotas. Atpakaļsūtīšanu apmaksā pircējs. Naudu par precēm un lētāko piegādi atdodu 14 dienu laikā no atteikuma saņemšanas tādā pašā veidā, kā maksāji, bet varu nogaidīt, līdz uzlīmes ir atpakaļ vai atsūti apliecinājumu, ka tās nosūtītas.</p>
<p>Atteikties nevar no uzlīmēm, kas gatavotas tieši tev pēc tava pasūtījuma.</p>
<h2>Ja kaut kas nav kārtībā</h2><p>Ja saņem bojātu vai nepareizu preci, uzraksti un pievieno foto. Par preces neatbilstību līgumam vari sūdzēties divu gadu laikā no saņemšanas. Ja nevaram vienoties, vari vērsties <a href="https://www.ptac.gov.lv/">Patērētāju tiesību aizsardzības centrā</a>.</p>
<h2>Par uzlīmēm</h2><p>Uzlīmes ir dekoratīvas, tās nav rotaļlieta. Papīra lapas jāsargā no ūdens. Pārsteiguma pakā katru reizi ir piecas uzlīmes no Sērijas 1 un viena no divām retajām; iepriekš izvēlēties nevar.</p>`)

export const privatums = () => doc(`${h1('Privātuma politika')}
<h2>Kas glabā datus</h2><p>${seen[0].toUpperCase()}${seen.slice(1)}.</p>
<h2>Kādi dati un kāpēc</h2><ul class="dots">
<li>Vārds, e-pasts, tālrunis un pakomāts vai adrese: lai izpildītu pasūtījumu (līguma izpilde).</li>
<li>Pasūtījuma saturs un summa: grāmatvedībai (juridisks pienākums).</li>
<li>Atteikuma formā ierakstītais: lai atteikumu apstrādātu (juridisks pienākums).</li></ul>
<h2>Kam datus nododu</h2><p>Maksājumus apstrādā platforma makecommerce.lv, tāpēc maksājumam vajadzīgos datus (e-pastu, pasūtījuma numuru un summu) nododu tās īpašniekam Maksekeskus AS.</p><p>Pakomāta uzņēmums vai Latvijas Pasts saņem to, kas vajadzīgs piegādei: vārdu, tālruni un adresi vai pakomātu. Reklāmai datus nevienam nedodu.</p>
<h2>Cik ilgi</h2><p>Grāmatvedības dokumentus glabāju tik, cik prasa likums. Pārējo dzēšu, kad pasūtījums ir pabeigts un beidzies sūdzību termiņš.</p>
<h2>Sīkdatnes</h2><p>Reklāmas un izsekošanas sīkdatņu nav. Apmeklējumus skaitu ar savu statistikas rīku, kas neizmanto sīkdatnes un neglabā IP adreses. Grozs un mīļākās uzlīmes glabājas tikai tavā pārlūkā.</p>
<h2>Tavas tiesības</h2><p>Vari prasīt savus datus, labojumu vai dzēšanu, rakstot uz veikala e-pastu. Sūdzēties vari <a href="https://www.dvi.gov.lv/">Datu valsts inspekcijā</a>.</p>`)

const field = (id, label, attrs, note = '') => `<label class="fld" data-f="${id}">${label}${note ? ` <small>${note}</small>` : ''}<input name="${id}" ${attrs}></label>`

export const atteikties = () => doc(`${h1('Atteikties no līguma')}
<p>14 dienas pēc sūtījuma saņemšanas vari atteikties no pirkuma. Iemesls nav jāsaka. Pēc apstiprināšanas saņemsi e-pastu ar datumu un laiku.</p>
<form class="form" novalidate data-withdraw>
${field('name', 'Vārds un uzvārds', 'autocomplete="name" required')}
${field('order', 'Pasūtījuma numurs', 'required autocomplete="off"', '(ir apstiprinājuma e-pastā)')}
${field('email', 'E-pasts, ar kuru pasūtīji', 'type="email" autocomplete="email" required', '(tur atnāks apstiprinājums)')}
<label class="fld" data-f="what">No kā atsakies? <small>(atstāj tukšu, ja no visa pasūtījuma)</small><textarea name="what" rows="3"></textarea></label>
<p class="err" role="alert" data-error hidden></p>
<button class="btn big" type="submit">APSTIPRINĀT ATTEIKUMU</button>
</form><div data-done tabindex="-1" hidden></div>`)

export const paldies = () => doc(`${h1('Paldies!')}
<div data-status><p>Pārbaudu maksājumu…</p></div>
${st('b-baigilabi', 'n-st', 'Burbulis: baigi labi')}`, 'thanks')

export const kase = () => doc(`${h1('Kase')}
<div data-none hidden><p>Grozs ir tukšs.</p><p><a class="btn" href="/#veikals">SKATĪT KOMPLEKTUS</a></p></div>
<div data-has>
<ul class="lines">${cartLines()}</ul>
<dl class="sum"><div><dt>Preces</dt><dd data-full></dd></div><div data-saved-row hidden><dt>Akcija</dt><dd data-saved></dd></div><div><dt>Piegāde</dt><dd data-ship></dd></div><div class="tot"><dt>Kopā</dt><dd data-total></dd></div></dl>
<form class="form" novalidate data-order>
<fieldset class="opts"><legend>Kur sūtīt?</legend>
<label class="opt"><input type="radio" name="how" value="pakomats" checked><span><b>Pakomāts</b><small>izvēlies tuvāko no saraksta</small></span></label>
<label class="opt"><input type="radio" name="how" value="vestule"><span><b>Vēstule</b><small>Latvijas Pasts, uz tavu pastkastīti</small></span></label>
</fieldset>
<div class="fld lock" data-f="locker" data-how="pakomats"><label for="locker">Pakomāts <small>(raksti pilsētu vai ielu)</small></label>
<input id="locker" name="locker" role="combobox" aria-expanded="false" aria-controls="lockers" aria-autocomplete="list" autocomplete="off" spellcheck="false"><ul id="lockers" role="listbox" aria-label="Pakomāti" hidden></ul></div>
<div data-how="vestule" class="form" style="margin:0" hidden>
${field('street', 'Iela, māja, dzīvoklis', 'autocomplete="street-address"')}
${field('city', 'Pilsēta vai pagasts', 'autocomplete="address-level2"')}
${field('zip', 'Pasta indekss', 'autocomplete="postal-code" placeholder="LV-3001"')}
</div>
<fieldset class="opts"><legend>Kas saņems?</legend>
${field('name', 'Vārds un uzvārds', 'autocomplete="name" required')}
${field('email', 'E-pasts', 'type="email" autocomplete="email" required', '(tur atnāks apstiprinājums)')}
${field('phone', 'Tālrunis', 'type="tel" autocomplete="tel" required', '(pakomāta kodam)')}
</fieldset>
<div><p><b>Maksāsi nākamajā solī:</b></p><ul class="pays"><li>karte</li><li>Apple Pay</li><li>Google Pay</li><li>Swedbank</li><li>SEB</li><li>Citadele</li><li>Luminor</li></ul></div>
<label class="tick" data-f="ok"><input type="checkbox" name="ok"><span>Piekrītu <a href="/noteikumi/" target="_blank">noteikumiem</a> un <a href="/privatums/" target="_blank">privātuma politikai</a></span></label>
<p class="err" role="alert" data-error hidden></p>
<button class="btn big" type="submit">PASŪTĪT UN MAKSĀT <span data-total style="margin-left:.6em"></span></button>
</form></div>`, 'kase')

export const missing = () => doc(`${h1('Šīs lapas nav')}<p>Varbūt tā nolīmējās. Uzlīmes ir <a href="/">veikalā</a>.</p>`)

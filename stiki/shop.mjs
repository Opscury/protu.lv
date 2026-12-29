// Viss, kas pieder veikalam: preces, cenas, piegāde, pārdevējs. Lapas kods šeit nav.
// Cenas ir centos (500 = 5,00 €). Pēc izmaiņām: node --test stiki/test.mjs && node stiki/build.mjs
// Preču saraksts: 27.12.2026. priekšlikums, Agnese un Valdis to vēl nav apstiprinājuši. Teksti ir uzmetumi.

export const shop = {
  name: 'Nevajag',
  site: 'https://nevajag.lv',
  umami: '32c5d13a-2851-42de-b6c0-b5b3aa2fe2e8', // apmeklējumu skaits (stats.protu.lv, redzams admin.protu.lv)
  // false = priekšskatījums: josla augšā, noindex, pasūtīt nevar.
  // true tikai tad, kad ir īstie zīmējumi, pārdevēja dati un maksājumu konts (build.mjs to pārbauda).
  open: false,
  freeFrom: 2000,
  post: 300,
  seller: { name: '', regNo: '', address: '', email: '', phone: '' },
  sendDays: null, // cik darba dienās nosūta
}

// Automātiska akcija: katras 3 vienas grupas preces kopā maksā `price`.
export const deals = {
  serija: { every: 3, price: 500, label: '3 no Sērijas 1 par 5,00\u00a0€' },
  sikumi: { every: 3, price: 800, label: '3 Sīkumu lapas par 8,00\u00a0€' },
}

const VINYL = 'Izgrieztas vinila uzlīmes ar caurspīdīgu pārklājumu'
const PAPER = 'Matēts papīrs bez pārklājuma. No ūdens jāsargā.'

// pic.scatter: [img/s-<nosaukums>.webp, alt, left %, top %, platums %, leņķis]
// pic.sheet: attēlu nosaukumi vai { t: 'teksts' } uzlīmēm, kas ir tikai vārdi
export const products = [
  {
    id: 'varoni', title: 'Galvenie varoņi', label: 'Visi 10 varoņi', price: 1200, tags: ['komplekti'], thumb: 'balodis', size: '6–7 cm', material: VINYL,
    text: 'Visa 1. sērija: 10 dzīvnieki, kuri ir pārliecināti, ka filma ir par viņiem.',
    pic: { scatter: [['balodis', 'Balodis ar kroni', -3, 34, 31, -6], ['jenots', 'Jenots ar picu', 15, 2, 32, 3], ['varde', 'Varde ar gaileni', 52, 0, 31, 5],
      ['zoss-soma', 'Zoss ar somu', 72, 38, 31, -4], ['kakis', 'Kaķis kefīra kastē', 31, 47, 39, -3]] },
  },
  {
    id: 'paka', title: 'Pārsteiguma paka', label: '5 + 1 retā', price: 600, tags: ['komplekti', 'jaunumi'], thumb: 'paka', size: '6–7 cm', material: `${VINYL}, retajai spīdīgs`,
    text: '5 dažādas uzlīmes un viena retā, spīdīgā. Kuras tieši, uzzināsi, kad atvērsi. Katrā pakā ir viena no divām retajām.',
    pic: { scatter: [['balodis-holo', 'Retā uzlīme', 58, 4, 34, 14], ['i-dzirksts', '', 3, 12, 21, -10], ['paka', 'Pārsteiguma paka', 19, 4, 56, -4], ['i-zvaigzne', '', 72, 62, 22, 12]] },
  },
  {
    // Nav atsevišķa prece: poga ved uz sēriju, akcija grozā notiek pati, un pasūtījumā redzams, kurus numurus cilvēki izvēlas.
    id: 'tris', title: 'Trīs pēc izvēles', label: '3 no Nr. 1–10', price: 500, tags: ['komplekti'], to: '#serija',
    pic: { scatter: [['ezis', 'Ezis ar kafiju', 2, 8, 37, -7], ['kapibara', 'Kapibara', 34, 1, 36, 3], ['lapsa', 'Lapsa', 64, 12, 36, 7]] },
  },
  {
    id: 'burbuli', title: 'Burbuļi', label: '12 burbuļi', price: 500, tags: ['lapas', 'jaunumi'], thumb: 'b-cau', size: 'A6 lapa', material: 'Vinila lapa ar caurspīdīgu pārklājumu',
    text: '12 runas burbuļi un birkas. Pielīmē blakus dzīvniekam, draugam vai sev.',
    pic: { cols: 4, sheet: ['b-cau', 'b-nudavai', { t: 'gan jau' }, 'b-ejnu', { t: 'pļāpa' }, 'b-baigilabi', 'b-vaibs', { t: 'tūlīt' }, 'b-labibus', { t: 'pūce' }, { t: 'es cenšos' }, { t: 'šodien nē' }] },
  },
  {
    id: 'skolotajiem', title: 'Skolotājiem', label: 'Ap 70 uzlīmēm', price: 600, tags: ['skolotajiem', 'jaunumi'], thumb: 'i-zvaigzne', size: '2 A5 lapas', material: PAPER,
    text: 'Ap 70 uzlīmēm darbu vērtēšanai: no «Malacis!» līdz «Kur mājasdarbs?». Ar 1. sērijas dzīvniekiem.',
    pic: { cols: 4, sheet: ['i-zvaigzne', { t: 'Malacis!' }, 'balodis', { t: 'Gandrīz!' }, { t: 'Super!' }, 'i-smaids', { t: 'Kur mājas\u00addarbs?' }, 'ezis', 'kapibara', { t: 'Izlasīts' }, 'i-zvaigzne', { t: 'Lieliski!' }] },
  },
  {
    id: 'sikumi1', title: 'Sīkumi Nr. 1', label: 'Ledusskapis', price: 300, group: 'sikumi', tags: ['lapas'], thumb: 'kirsi', size: 'A6 lapa', material: PAPER,
    text: 'Kefīrs, dilles, rupjmaize un citi sīkumi no latvieša ledusskapja. Dienasgrāmatai un plānotājam.',
    pic: { cols: 4, sheet: ['kirsi', 'kakis', 'i-gailene', { t: 'kefīrs' }, { t: 'dilles' }, 'i-smaids', 'kirsi', 'i-sirds', 'i-gailene', { t: 'rupjmaize' }, 'i-dzirksts', 'kirsi'] },
  },
  {
    id: 'sikumi2', title: 'Sīkumi Nr. 2', label: 'Mežā', price: 300, group: 'sikumi', tags: ['lapas'], thumb: 'i-gailene', size: 'A6 lapa', material: PAPER,
    text: 'Gailenes, mellenes, gumijas zābaki un pārējais sēņotāja komplekts. Dienasgrāmatai un plānotājam.',
    pic: { cols: 4, sheet: ['i-gailene', 'varde', 'i-gailene', { t: 'mellenes' }, 'ezis', { t: 'sēnes!' }, 'lapsa', 'i-gailene', { t: 'zābaki' }, 'i-zvaigzne', 'i-gailene', 'i-dzirksts'] },
  },
  {
    id: 'sikumi3', title: 'Sīkumi Nr. 3', label: 'Pie omes laukos', price: 300, group: 'sikumi', tags: ['lapas'], thumb: 'i-sirds', size: 'A6 lapa', material: PAPER,
    text: 'Pirts slota, pankūkas, ievārījuma burciņas. Vasara, kādu to atceries. Dienasgrāmatai un plānotājam.',
    pic: { cols: 4, sheet: ['i-sirds', { t: 'pankūkas' }, 'kirsi', 'i-smaids', 'kapibara', 'i-liesma', { t: 'pirts' }, 'i-sirds', { t: 'ome' }, 'kirsi', 'i-zvaigzne', { t: 'ievārījums' }] },
  },
  {
    id: 'sikumi4', title: 'Sīkumi Nr. 4', label: 'Kafija, grāmatas', price: 300, group: 'sikumi', tags: ['lapas'], thumb: 'ezis', size: 'A6 lapa', material: PAPER,
    text: 'Krūzes, grāmatu kaudzes un klusums. Lasīšanas dienasgrāmatai.',
    pic: { cols: 4, sheet: ['ezis', { t: 'vēl nodaļa' }, 'i-dzirksts', 'lapsa', { t: 'klusumu!' }, 'i-sirds', 'ezis', { t: 'izlasīts' }, 'i-zvaigzne', 'lapsa', { t: 'kafija' }, 'i-smaids'] },
  },
  {
    id: 'menesi', title: 'Mēneši un dienas', label: 'Plānotājam', price: 300, tags: ['lapas', 'jaunumi'], thumb: 'i-dzirksts', size: 'A6 lapa', material: PAPER,
    text: 'Mēneši, nedēļas dienas un svētki latviski. Plānotājam, kurā beidzot viss ir tavā valodā.',
    pic: { cols: 3, sheet: [{ t: 'janvāris' }, { t: 'februāris' }, { t: 'marts' }, { t: 'aprīlis' }, { t: 'maijs' }, { t: 'Jāņi' }, { t: 'pirmdiena' }, { t: 'otrdiena' }, { t: 'trešdiena' }, { t: 'piektdiena' }, { t: 'brīvs!' }, { t: 'vārdadiena' }] },
  },
  {
    id: 'milums', title: 'Mīļums', label: 'Valentīndienai', price: 300, tags: ['lapas', 'jaunumi'], thumb: 'i-sirds', size: 'A6 lapa', material: PAPER,
    text: 'Uzlīmes Valentīndienai: pārīši, sirdis un daži ļoti īsi mīlestības apliecinājumi.',
    pic: { cols: 4, sheet: ['i-sirds', { t: 'nu mīļš' }, 'kirsi', 'i-sirds', 'jenots', 'i-sirds', 'balodis', { t: 'tu un es' }, { t: 'čau, tu' }, 'kirsi', 'i-sirds', 'i-liesma'] },
  },
]

// Nr. 1–10 vēl izvēlēsies balsojumā. Bez img = parauga zīmējuma nav, albumā rāda jautājuma zīmi.
export const series = {
  title: 'Sērija 1',
  price: 200,
  rareIn: 'paka',
  items: [
    { no: '01', img: 'balodis', title: 'Galvenais varonis', alt: 'Balodis ar mazu kroni' },
    { no: '02', img: 'jenots', title: 'Dienas uzvarētājs', alt: 'Jenots tur picu kā kausu' },
    { no: '03', img: 'kakis', title: 'Pa mierīgo', alt: 'Rudais kaķis saulesbrillēs kefīra pakā' },
    { no: '04', img: 'varde', title: 'Lai līst', alt: 'Varde zem gailenes kā zem lietussarga' },
    { no: '05', img: 'zoss-soma', title: 'Ļoti aizņemta', alt: 'Zoss ar somu' },
    { no: '06', img: 'ezis', title: 'Vispirms kafija', alt: 'Ezis ar kafijas krūzi' },
    { no: '07', img: 'kapibara', title: 'Nav slikti', alt: 'Kapibara' },
    { no: '08', img: 'lapsa', title: 'Vēl viena nodaļa', alt: 'Lapsa' },
    { no: '09', title: 'Vēl 5 minūtes', alt: 'Lācis ar miega masku' },
    { no: '10', title: 'Es varu!', alt: 'Suns ar pārāk lielu nūju durvīs' },
    { no: '11', title: 'Spīdi!', alt: 'Žagata ar disko bumbu', rare: true },
    { no: '12', img: 'balodis-holo', title: 'Zelta varonis', alt: 'Balodis ar kroni, spīdīgā versija', rare: true },
  ],
}

/** Viss, ko var ielikt grozā. No šī saraksta cenas ņem grozs, kase un serveris. */
export const catalog = [
  ...products.filter((p) => !p.to).map(({ id, title, label, price, thumb, group }) => ({ id, title, detail: label.replaceAll(' ', '\u00a0'), price, thumb, group })),
  ...series.items.filter((s) => !s.rare).map((s) => ({
    id: `s${s.no}`, title: s.title, detail: `Sērija\u00a01, nr.\u00a0${s.no}`, price: series.price, thumb: s.img, group: 'serija',
  })),
]

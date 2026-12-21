import type { Category, Lang, Mode, Novads, Text } from './types.ts'

export const novads: Record<Novads, Text> = {
  preili: { lv: 'Preiļu novads', en: 'Preiļi' },
  livani: { lv: 'Līvānu novads', en: 'Līvāni' },
  augsdaugava: { lv: 'Augšdaugavas novads', en: 'Augšdaugava' },
}

/** Filtra pogām, kur «novads» jau ir skaidrs. */
export const novadsShort: Record<Novads, string> = { preili: 'Preiļi', livani: 'Līvāni', augsdaugava: 'Augšdaugava' }

export const category: Record<Category, Text> = {
  daba: { lv: 'Daba', en: 'Nature' },
  mantojums: { lv: 'Pilis un vēsture', en: 'Manors and history' },
  baznicas: { lv: 'Baznīcas', en: 'Churches' },
  muzeji: { lv: 'Muzeji', en: 'Museums' },
  amatnieki: { lv: 'Amatnieki un saimniecības', en: 'Crafts and farms' },
  edinasana: { lv: 'Ēdināšana', en: 'Food' },
  naktsmitnes: { lv: 'Naktsmītnes', en: 'Places to stay' },
}

export const mode: Record<Mode, Text> = {
  car: { lv: 'Auto', en: 'Car' },
  bike: { lv: 'Velo', en: 'Bike' },
  foot: { lv: 'Kājām', en: 'On foot' },
}

const plural = (n: number, one: string, many: string) => (n % 10 === 1 && n % 100 !== 11 ? one : many)

export const ui = {
  lv: {
    title: 'Maršrutu plānotājs',
    demo: 'Demonstrācija, nav oficiāla tūrisma vietne.',
    about: 'Par šo karti',
    places: 'Vietas',
    route: 'Mans maršruts',
    search: 'Meklēt vietu',
    clear: 'Notīrīt',
    novadsLabel: 'Novads',
    catLabel: 'Kategorija',
    count: (n: number) => `${n} ${plural(n, 'vieta', 'vietas')}`,
    none: 'Neviena vieta neatbilst izvēlei.',
    reset: 'Rādīt visas vietas',
    back: 'Visas vietas',
    add: 'Pievienot maršrutam',
    added: 'Ir maršrutā',
    remove: 'Izņemt no maršruta',
    removeName: (n: string) => `Izņemt no maršruta: ${n}`,
    addName: (n: string) => `Pievienot maršrutam: ${n}`,
    full: 'Maršrutā ir 15 pieturas, vairāk nevar pievienot.',
    hours: 'Darba laiks',
    check: 'Kontakti un laiki ir no OpenStreetMap. Pirms brauciena pārbaudiet pie saimniekiem.',
    phone: 'Tālrunis',
    web: 'Mājaslapa',
    source: 'Skatīt OpenStreetMap',
    photo: 'Foto',
    empty: 'Maršrutā vēl nav nevienas vietas',
    emptyHow: 'Izvēlieties vietu kartē vai sarakstā un spiediet «Pievienot maršrutam». Vai sāciet ar gatavu maršrutu:',
    one: 'Pievienojiet vēl vismaz vienu vietu, lai redzētu ceļu.',
    ready: 'Gatavi maršruti',
    stops: (n: number) => `${n} ${plural(n, 'pietura', 'pieturas')}`,
    optimise: 'Optimizēt secību',
    optimised: (min: string) => `Secība mainīta, ceļā par ${min} mazāk.`,
    already: 'Šī jau ir ātrākā secība no pirmās pieturas.',
    loop: 'Atgriezties sākumā',
    drag: (n: string) => `Pārvietot: ${n}`,
    share: 'Kopēt saiti',
    copied: 'Saite nokopēta',
    copyFail: 'Neizdevās nokopēt. Saite:',
    google: 'Atvērt Google Maps',
    googlePart: (i: number) => `Google Maps, ${i}. daļa`,
    print: 'Drukāt',
    start: 'Notīrīt maršrutu',
    total: 'Kopā ceļā',
    estimate: 'Aptuvens laiks ceļā, bez apstāšanās.',
    lineFail: 'Ceļa līnija neielādējās. Attālumi ir pareizi.',
    mapFail: 'Karte neielādējās. Saraksts un maršruts darbojas arī bez tās.',
    dataFail: 'Vietas neielādējās. Pārbaudiet internetu un mēģiniet vēlreiz.',
    retry: 'Mēģināt vēlreiz',
    mapLabel: 'Karte ar apskates vietām',
    bigMap: 'Lielāka karte',
    smallMap: 'Rādīt sarakstu',
    scan: 'Noskenējiet, lai atvērtu maršrutu telefonā',
    modeLabel: 'Pārvietošanās veids',
    langLabel: 'Valoda',
    dragHelp: 'Lai pārvietotu pieturu, nospiediet atstarpi, ar bultiņām izvēlieties vietu un vēlreiz nospiediet atstarpi.',
  },
  en: {
    title: 'Route planner',
    demo: 'A demo, not an official tourism site.',
    about: 'About this map',
    places: 'Places',
    route: 'My route',
    search: 'Search places',
    clear: 'Clear',
    novadsLabel: 'Municipality',
    catLabel: 'Category',
    count: (n: number) => `${n} ${n === 1 ? 'place' : 'places'}`,
    none: 'No places match your selection.',
    reset: 'Show all places',
    back: 'All places',
    add: 'Add to route',
    added: 'In your route',
    remove: 'Remove from route',
    removeName: (n: string) => `Remove from route: ${n}`,
    addName: (n: string) => `Add to route: ${n}`,
    full: 'Your route has 15 stops, which is the maximum.',
    hours: 'Opening hours',
    check: 'Contacts and hours come from OpenStreetMap. Check with the owners before you go.',
    phone: 'Phone',
    web: 'Website',
    source: 'View on OpenStreetMap',
    photo: 'Photo',
    empty: 'Your route is empty',
    emptyHow: 'Pick a place on the map or in the list and press “Add to route”. Or start with a ready-made route:',
    one: 'Add at least one more place to see the road.',
    ready: 'Ready-made routes',
    stops: (n: number) => `${n} ${n === 1 ? 'stop' : 'stops'}`,
    optimise: 'Optimise order',
    optimised: (min: string) => `Order changed, ${min} less travel.`,
    already: 'This is already the fastest order from your first stop.',
    loop: 'Return to start',
    drag: (n: string) => `Move: ${n}`,
    share: 'Copy link',
    copied: 'Link copied',
    copyFail: 'Could not copy. Here is the link:',
    google: 'Open in Google Maps',
    googlePart: (i: number) => `Google Maps, part ${i}`,
    print: 'Print',
    start: 'Clear route',
    total: 'Total travel',
    estimate: 'Approximate travel time, without stops.',
    lineFail: 'The road line did not load. Distances are correct.',
    mapFail: 'The map did not load. The list and route still work without it.',
    dataFail: 'Places did not load. Check your connection and try again.',
    retry: 'Try again',
    mapLabel: 'Map of places to visit',
    bigMap: 'Bigger map',
    smallMap: 'Show list',
    scan: 'Scan to open this route on your phone',
    modeLabel: 'How you travel',
    langLabel: 'Language',
    dragHelp: 'To move a stop, press space, choose a position with the arrow keys and press space again.',
  },
}

export function km(m: number, lang: Lang) {
  const value = m / 1000
  const digits = value < 10 ? 1 : 0
  return `${value.toFixed(digits).replace('.', lang === 'lv' ? ',' : '.')} km`
}

export function time(s: number) {
  const min = Math.max(1, Math.round(s / 60))
  if (min < 60) return `${min} min`
  const rest = min % 60
  return `${Math.floor(min / 60)} h${rest ? ` ${rest} min` : ''}`
}

const DAYS: Record<string, Text> = {
  Mo: { lv: 'P', en: 'Mon' }, Tu: { lv: 'O', en: 'Tue' }, We: { lv: 'T', en: 'Wed' }, Th: { lv: 'C', en: 'Thu' },
  Fr: { lv: 'Pk', en: 'Fri' }, Sa: { lv: 'S', en: 'Sat' }, Su: { lv: 'Sv', en: 'Sun' },
}

/** «Mo-Fr 08:00-17:00» → ['P–Pk 8.00–17.00']; mūsu datos ir tikai šis vienkāršais pieraksts. */
export function hours(value: string, lang: Lang): string[] {
  return value.split(/[;,]\s*(?=(?:Mo|Tu|We|Th|Fr|Sa|Su)[^;]*?\d)/).reduce<string[]>((rows, part) => {
    // «Mo, We-Th 11:00-…»: dienas bez laika pieder nākamajai rindai.
    const last = rows.at(-1)
    if (last && !/\d/.test(last)) rows[rows.length - 1] = `${last}, ${part}`
    else rows.push(part)
    return rows
  }, []).map((row) =>
    row
      .replace(/Mo-Su/g, lang === 'lv' ? 'Katru dienu' : 'Daily')
      .replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su)\b/g, (d) => DAYS[d][lang])
      .replace(/-/g, '–')
      .replace(/\b0?(\d{1,2}):(\d\d)/g, lang === 'lv' ? '$1.$2' : '$1:$2'),
  )
}

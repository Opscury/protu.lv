import { CLIENT_CASES, isPersonal } from '../site'
import type { Localized } from '../types'

/** Sākumlapas kartītes. Pilnā gadījuma izpēte dzīvo /darbi/<id>. */

export type Work = {
  id: string
  title: string
  label: Localized
  spec: string
  blurb: Localized
  image: string
  imageAlt: Localized
  /** Iekšēja lapa (/darbi/…) vai ārēja saite. */
  href: string
  external?: boolean
  cta: Localized
  side?: boolean
}

const allWorks: Work[] = [
  {
    id: 'silva',
    title: 'Bistro Silva',
    label: { lv: 'Gadījuma izpēte · koncepts', en: 'Case study · concept' },
    spec: 'React · Django · VPS',
    blurb: {
      lv:
        'Pārbūvēju ģimenes bistro mājaslapu: no WordPress tēmas uz ātru React ' +
        'vietni ar admin paneli, ko darbinieki saprot bez instrukcijas.',
      en:
        'I rebuilt a family bistro’s website, moving it from a WordPress theme ' +
        'to a fast React site with an admin panel the staff use without a manual.',
    },
    image: '/work/silva/new-home-desktop.webp',
    imageAlt: { lv: 'Jaunā Bistro Silva sākumlapa', en: 'The rebuilt Bistro Silva home page' },
    href: '/darbi/silva/',
    cta: { lv: 'Skatīt gadījuma izpēti', en: 'Read the case study' },
  },
  {
    id: 'anda',
    title: 'Anda Viška · portfolio',
    label: { lv: 'Gadījuma izpēte · klienta darbs', en: 'Case study · client work' },
    spec: 'HTML · CSS · JS · VPS',
    blurb: {
      lv:
        'Pārnesu spēļu mākslinieces portfolio no Canva uz viņas pašas domēnu. ' +
        'Pasteļkrāsas palika, struktūra kļuva skaidrāka, un katram projektam tagad ir sava lapa.',
      en:
        'I moved a game artist’s portfolio from Canva to her own domain. ' +
        'Her pastel colours stayed, the structure got clearer, and every project now has its own page.',
    },
    image: '/work/anda/new-home-desktop.webp',
    imageAlt: { lv: 'Andas Viškas jaunā portfolio sākumlapa', en: 'Anda Viška’s new portfolio home page' },
    href: '/darbi/anda/',
    cta: { lv: 'Skatīt gadījuma izpēti', en: 'Read the case study' },
  },
  {
    id: 'meiju',
    title: 'Meiju Autoserviss',
    label: { lv: 'Klienta darbs · mājaslapa', en: 'Client work · website' },
    spec: 'HTML · CSS · JS · VPS',
    blurb: {
      lv:
        'Viena lapa ģimenes autoservisam Jelgavā: pakalpojumi uzreiz pirmajā ekrānā, ' +
        'zvana poga, karte un darba laika statuss, kas pats parāda, vai servisā šobrīd strādā. ' +
        'Mehāniķa logotips zīmēts no jauna, ar griezīgu uzgriežņu atslēgu. ' +
        'Servisam ir arī neliels iekšējs darbu pielietojums.',
      en:
        'A one-page site for a family car service in Jelgava: services on the first screen, ' +
        'a call button, a map and an open/closed status that updates itself. ' +
        'The mechanic logo was redrawn with a spinning wrench. ' +
        'The workshop also has a small internal job-tracking app.',
    },
    image: '/work/meiju/home-desktop.webp',
    imageAlt: {
      lv: 'Meiju Autoserviss mājaslapa ar mehāniķa logotipu un pakalpojumu sarakstu',
      en: 'The Meiju Autoserviss home page with the mechanic logo and the service list',
    },
    href: 'https://meijuserviss.lv',
    external: true,
    cta: { lv: 'Atvērt vietni', en: 'Open the site' },
  },
  {
    id: 'vizium',
    title: 'VIZIUM',
    label: { lv: 'Gadījuma izpēte', en: 'Case study' },
    spec: 'Unity · C# · OVERLY · 2022',
    blurb: {
      lv: 'Interaktīvi eksponāti Ventspils zinātnes centram: projekcijas, simulatori un saskarnes.',
      en: 'Interactive exhibits for the Ventspils science centre: projections, simulators and interfaces.',
    },
    image: '/work/vizium/vizium-10.webp',
    imageAlt: { lv: 'VIZIUM ekspozīcijas interjers', en: 'VIZIUM exhibition interior' },
    href: '/darbi/vizium/',
    cta: { lv: 'Skatīt gadījuma izpēti', en: 'Read the case study' },
  },
  {
    id: 'senciems',
    title: 'Senciems',
    label: { lv: 'Blakusprojekts · spēle', en: 'Side project · game' },
    spec: 'Phaser 3 · TypeScript',
    blurb: {
      lv: 'Gads senā latviešu ciemā, izstāstīts caur tā svētkiem. Point-and-click spēle pārlūkā.',
      en: 'A year in an old Latvian village, told through its festivals. A point-and-click browser game.',
    },
    image: '/work/senciems/senciems-poster.webp',
    imageAlt: { lv: 'Senciems, ciema skats', en: 'Senciems, the village' },
    href: 'https://senciems.protu.lv',
    external: true,
    cta: { lv: 'Spēlēt', en: 'Play it' },
    side: true,
  },
  {
    id: 'dyp',
    title: 'Defend Your Planet',
    label: { lv: 'Mobilā spēle · 2026', en: 'Mobile game · 2026' },
    spec: 'Unity 6 · C# · Android',
    blurb: {
      lv:
        'Planēta ar seju atkaujas no lidojošajiem šķīvīšiem: tā griežas, tu ar vienu ' +
        'pirkstu izvēlies īsto brīdi šāvienam un starp viļņiem būvē silosus un rūpnīcas. ' +
        '15 līmeņu kampaņa un bezgalīgais režīms, latviski un angliski. Spēli izdomāju un ' +
        'uzzīmēju pats, 2026. gada kodu un tekstus rakstīju kopā ar MI.',
      en:
        'A planet with a face fights off flying saucers: it keeps spinning, you time each ' +
        'shot with one finger and build silos and factories between waves. A 15-level ' +
        'campaign and an endless mode, in English and Latvian. I designed the game and drew ' +
        'the art myself, and wrote the 2026 code and texts with AI.',
    },
    image: '/work/dyp/dyp-planet.webp',
    imageAlt: {
      lv: 'Smaidoša planēta ar raķešu silosiem un lidojošajiem šķīvīšiem spēlē Defend Your Planet',
      en: 'A grinning planet ringed with missile silos and flying saucers in Defend Your Planet',
    },
    href: 'https://play.google.com/store/apps/details?id=com.Opscury.DefendYourPlanet',
    external: true,
    cta: { lv: 'Skatīt Google Play', en: 'See it on Google Play' },
    side: true,
  },
  {
    id: 'cheeks',
    title: 'Cheeks and the Cat',
    label: { lv: 'Mobil? sp?le ? 2026', en: 'Mobile game ? 2026' },
    spec: 'Unity 6 ? C# ? Android',
    blurb: {
      lv:
        'K?mis, ritenis un ?oti garlaic?gs ka?is. Septi?as naktis tu sarg? Cheeks riekstus, ' +
        'kam?r ka?is grib tikai sp?l?ties; ar nesaglab?tajiem riekstiem pamaz?m iek?rtojas ala. ' +
        'Bez kontiem, darbojas bez interneta, ar vienu rekl?mu tikai tad, kad pats to v?lies. ' +
        'Latviski un angliski. Sp?li tais?ju kop? ar MI.',
      en:
        'A hamster, a wheel and a very bored cat. For seven nights you keep Cheeks\'s nuts safe ' +
        'while the cat just wants to play, and the nuts you save slowly furnish his burrow. ' +
        'No accounts, works offline, and one optional ad only when you ask for it. ' +
        'In English and Latvian. Built together with AI.',
    },
    image: '/work/cheeks/cheeks-screens.webp',
    imageAlt: {
      lv: 'Cheeks and the Cat: k?mis skrien riten?, virs vi?a kast? s?? ka?is; blakus Alas iek?rto?anas ekr?ns',
      en: 'Cheeks and the Cat: a hamster runs in a wheel while the cat watches from a box, next to the Burrow screen',
    },
    href: 'https://play.google.com/store/apps/details?id=com.Opscury.Cheeks',
    external: true,
    cta: { lv: 'Skat?t Google Play', en: 'See it on Google Play' },
    side: true,
  },
  {
    id: 'rts3d',
    title: '2 Player RTS Game 3D',
    label: { lv: 'Mobilā spēle · 2021 · bez MI', en: 'Mobile game · 2021 · no AI' },
    spec: 'Unity · C# · Android',
    blurb: {
      lv:
        'Reāllaika stratēģija diviem uz viena telefona: audzē kāpostus, veido armiju ' +
        'un cīnies trīs joslās — pret draugu vai datoru. Uztaisīju 2021. gadā, pirms ' +
        'ChatGPT vēl bija iznācis, tāpēc katra koda rinda ir rakstīta ar roku, bez MI. ' +
        'Google Play, 1000+ lejupielāžu.',
      en:
        'Real-time strategy for two on one phone: farm cabbages, raise an army and fight ' +
        'across three lanes, against a friend or the AI opponent. I built it in 2021, before ' +
        'ChatGPT existed, so every line of code was written by hand with no AI. ' +
        'On Google Play, 1K+ downloads.',
    },
    image: '/work/rts3d/rts3d-battle.webp',
    imageAlt: {
      lv: 'Kauja trīs joslās spēlē 2 Player RTS Game 3D',
      en: 'A three-lane battle in 2 Player RTS Game 3D',
    },
    href: 'https://play.google.com/store/apps/details?id=com.Opscury.TwoPlayerRTSGamePremium',
    external: true,
    cta: { lv: 'Skatīt Google Play', en: 'See it on Google Play' },
    side: true,
  },
]

/** protu.lv rāda tikai klientu darbus (biznesa pierādījumi);
 *  valdis.protu.lv rāda visu, arī VIZIUM un Senciems. */
export const works: Work[] = isPersonal ? allWorks : CLIENT_CASES.flatMap((id) => allWorks.filter((w) => w.id === id))

/** Pilno lapu secība — "nākamais darbs" saitei. */
export const caseIds = works.filter((w) => !w.external).map((w) => w.id)

/** /darbi/silva → 'silva'; nezināms ceļš → null (rāda sākumlapu). */
export function caseFromPath(path: string): string | null {
  const id = path.match(/^\/darbi\/([\w-]+)\/?$/)?.[1]
  return id && caseIds.includes(id) ? id : null
}

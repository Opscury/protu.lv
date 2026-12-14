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
  /** Pašu spēles: sākumlapā tās ir kompaktā režģī zem lielajām rindām. */
  side?: boolean
  /** Vēl top: pie apzīmējuma parādās statusa punkts. */
  wip?: boolean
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
        'Pārnesu spēļu mākslinieces portfolio no Canva uz atsevišķu vietni. ' +
        'Pasteļkrāsas palika, struktūra kļuva skaidrāka, un katram projektam tagad ir sava lapa.',
      en:
        'I moved a game artist’s portfolio from Canva to a site of its own. ' +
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
        'Mehāniķa logotipu uzzīmēju no jauna, un uzgriežņu atslēga viņa rokās griežas. ' +
        'Servisam ir arī neliela iekšēja darbu uzskaites lietotne.',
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
    id: 'clc',
    title: 'Couple Last Conductors',
    label: { lv: 'Steam spēle · top', en: 'Steam game · in development' },
    spec: 'Godot 4 · GDScript · Windows',
    blurb: {
      lv:
        'Dīvāna kooperatīvā spēle diviem uz viena ļodzīga vilcieniņa: met ogles, sēdini pasažierus ' +
        'un izgaisini kvēpu bumbuļus, pirms tumsa panāk. Top Godot dzinējā kopā ar MI; ' +
        'demo plānots Steam Couch Co-op Fest laikā 2027. gada februārī.',
      en:
        'Couch co-op for two on one wobbly little train: shovel coal, seat riders and poof ' +
        'soot-balls before the dark catches up. In the works in Godot, built with AI; ' +
        'a demo is planned for the Steam Couch Co-op Fest in February 2027.',
    },
    image: '/work/clc/clc-capsule.webp',
    imageAlt: {
      lv: 'Couple Last Conductors: vilciena vagons naktī, kvēpu bumbuļi uz jumta un gaismas uzliesmojums',
      en: 'Couple Last Conductors: a train car at night, soot-balls on the roof and a burst of light',
    },
    href: 'https://store.steampowered.com/app/1969040/Couple_Last_Conductors/',
    external: true,
    cta: { lv: 'Skatīt Steam', en: 'See it on Steam' },
    side: true,
    wip: true,
  },
  {
    id: 'dyp',
    title: 'Defend Your Planet',
    label: { lv: 'Mobilā spēle · 2026', en: 'Mobile game · 2026' },
    spec: 'Unity 6 · C# · Android',
    blurb: {
      lv:
        'Planēta ar seju atkaujas no lidojošajiem šķīvīšiem: tā griežas, un tu ar vienu pirkstu ' +
        'izvēlies īsto brīdi šāvienam. 15 līmeņu kampaņa un bezgalīgais režīms. Spēli izdomāju ' +
        'un uzzīmēju pats, 2026. gada kodu rakstīju kopā ar MI.',
      en:
        'A planet with a face fights off flying saucers: it keeps spinning and you time each ' +
        'shot with one finger. A 15-level campaign and an endless mode. I designed the game ' +
        'and drew the art myself, and wrote the 2026 code with AI.',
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
    label: { lv: 'Mobilā spēle · 2026', en: 'Mobile game · 2026' },
    spec: 'Unity 6 · C# · Android',
    blurb: {
      lv:
        'Kāmis, ritenis un ļoti garlaicīgs kaķis. Septiņas naktis tu sargā Cheeks riekstus, ' +
        'kamēr kaķis grib tikai spēlēties. Bez kontiem, darbojas bez interneta. ' +
        'Spēli taisīju kopā ar MI.',
      en:
        'A hamster, a wheel and a very bored cat. For seven nights you keep Cheeks’s nuts safe ' +
        'while the cat just wants to play. No accounts, works offline. Built together with AI.',
    },
    image: '/work/cheeks/cheeks-screens.webp',
    imageAlt: {
      lv: 'Cheeks and the Cat: kāmis skrien ritenī, virs viņa kastē sēž kaķis; blakus Alas iekārtošanas ekrāns',
      en: 'Cheeks and the Cat: a hamster runs in a wheel while the cat watches from a box, next to the Burrow screen',
    },
    href: 'https://play.google.com/store/apps/details?id=com.Opscury.Cheeks',
    external: true,
    cta: { lv: 'Skatīt Google Play', en: 'See it on Google Play' },
    side: true,
  },
  {
    id: 'rts3d',
    title: '2 Player RTS Game 3D',
    label: { lv: 'Mobilā spēle · 2021 · bez MI', en: 'Mobile game · 2021 · no AI' },
    spec: 'Unity · C# · Android',
    blurb: {
      lv:
        'Reāllaika stratēģija diviem uz viena telefona: audzē kāpostus, veido armiju un cīnies ' +
        'trīs joslās. Uztaisīju 2021. gadā, katra koda rinda rakstīta ar roku. ' +
        'Google Play, 1000+ lejupielāžu.',
      en:
        'Real-time strategy for two on one phone: farm cabbages, raise an army and fight across ' +
        'three lanes. I built it in 2021 and wrote every line of code by hand. ' +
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

/** Meiju is an external client example: shown on /pakalpojumi/ only, not in the portfolio list or case routes. */
export const meijuWork = allWorks.find((w) => w.id === 'meiju')

/** Pilno lapu secība — "nākamais darbs" saitei. */
export const caseIds = works.filter((w) => !w.external).map((w) => w.id)

/** /darbi/silva → 'silva'; nezināms ceļš → null (rāda sākumlapu). */
export function caseFromPath(path: string): string | null {
  const id = path.match(/^\/darbi\/([\w-]+)\/?$/)?.[1]
  return id && caseIds.includes(id) ? id : null
}

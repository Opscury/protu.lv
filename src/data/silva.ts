import type { Localized } from '../types'

/** Bistro Silva gadījuma izpēte: dati vienuviet, komponente tikai attēlo. */

export type ComparePage = { id: string; label: Localized }

export const comparePages: ComparePage[] = [
  { id: 'home', label: { lv: 'Sākumlapa', en: 'Home' } },
  { id: 'bistro', label: { lv: 'Bistro', en: 'Bistro' } },
  { id: 'konditoreja', label: { lv: 'Konditoreja', en: 'Bakery' } },
]

export const shot = (site: 'old' | 'new', page: string, device: string) =>
  `/work/silva/${site}-${page}-${device}.webp`

export const silva = {
  label: { lv: 'Gadījuma izpēte · koncepts', en: 'Case study · concept' },
  title: 'Bistro Silva',
  role: {
    lv: 'Izstrāde, satura pārvaldība, serveris',
    en: 'Development, content admin, hosting',
  },
  place: 'Jelgava · 2026',
  summary: {
    lv:
      'Pārbūvēju ģimenes bistro, konditorejas un banketu zāles mājaslapu: ' +
      'no WordPress tēmas uz ātru React vietni ar paša veidotu satura ' +
      'pārvaldību, ko darbinieki saprot bez instrukcijas.',
    en:
      'I rebuilt the website of a family bistro, bakery and banquet venue. ' +
      'It went from a WordPress theme to a fast React site with a custom ' +
      'content admin the staff can use without a manual.',
  },
  status: {
    lv:
      'Šis ir koncepts. Publiskā vietne joprojām ir bistro.lv. ' +
      'Gala dizainu pabeigsim pēc Silvas zīmola izpētes, kas ' +
      'top kā zīmola dizaina maģistra darbs.',
    en:
      'This is a concept. The public site is still bistro.lv. ' +
      'We’ll finish the design after the brand research for Silva, ' +
      'which is under way as a brand design master’s project.',
  },
  compareHint: {
    lv: 'Pavelkot robežu, redzat abas: pa kreisi pašreizējā bistro.lv, pa labi jaunā versija.',
    en: 'Drag the divider: current bistro.lv on the left, the rebuild on the right.',
  },
  before: { lv: 'Pirms · bistro.lv', en: 'Before · bistro.lv' },
  after: { lv: 'Pēc · silva.protu.lv', en: 'After · silva.protu.lv' },
  sliderLabel: {
    lv: 'Salīdzinājuma robeža starp veco un jauno versiju',
    en: 'Divider between the old and new version',
  },
  desktop: { lv: 'Dators', en: 'Desktop' },
  mobile: { lv: 'Telefons', en: 'Phone' },
  pageLabel: { lv: 'Lapa', en: 'Page' },
  deviceLabel: { lv: 'Ierīce', en: 'Device' },
}

export const changes: { title: Localized; body: Localized }[] = [
  {
    title: { lv: 'Viena vizuālā valoda', en: 'One visual system' },
    body: {
      lv:
        'Visas septiņas lapas pārzīmētas vienā stilā, kas izaudzis no ' +
        'konditorejas lapas. Logotips un struktūra palika, tāpēc īpašnieki ' +
        'savu vietni atpazīst, tikai tagad tā ir sakārtota.',
      en:
        'All seven pages redrawn in one style grown out of the bakery page. ' +
        'The logo and structure stayed, so the owners still recognise their ' +
        'site. It is just in order now.',
    },
  },
  {
    title: { lv: 'Katalogs kā dati', en: 'The catalogue as data' },
    body: {
      lv:
        '118 konditorejas produkti 10 kategorijās pārnesti strukturētos ' +
        'datos. Pa ceļam salaboti 9 no 10 izvēlnes enkuriem, kas vecajā ' +
        'vietnē nekur neveda.',
      en:
        '118 bakery products in 10 categories moved into structured data. ' +
        'Along the way, 9 of the 10 menu anchors that led nowhere on the old ' +
        'site were fixed.',
    },
  },
  {
    title: { lv: 'Vieglāki attēli', en: 'Lighter images' },
    body: {
      lv:
        '317 attēlus samazināju un pārveidoju WebP formātā. Kopā tie no ' +
        '202 MB kļuva par 31 MB, un kvalitātes zudumu nevar redzēt.',
      en:
        'I resized 317 images and converted them to WebP. Together they went from 202 MB to ' +
        '31 MB, with no loss of quality you can see.',
    },
  },
  {
    title: { lv: 'Savs serveris', en: 'Own server' },
    body: {
      lv:
        'Vietne un admin panelis darbojas uz mana VPS: Nginx, HTTPS, ' +
        'izvietošana ar vienu komandu un ikdienas datubāzes rezerves kopijas.',
      en:
        'The site and admin run on my own VPS: Nginx, HTTPS, one-command ' +
        'deploys and nightly database backups.',
    },
  },
]

export const tags: Localized[] = [
  { lv: 'React', en: 'React' },
  { lv: 'React Router', en: 'React Router' },
  { lv: 'Vite', en: 'Vite' },
  { lv: 'Django', en: 'Django' },
  { lv: 'Django admin', en: 'Django admin' },
  { lv: 'VPS · Nginx', en: 'VPS · Nginx' },
  { lv: 'WebP', en: 'WebP' },
]

export const links = [
  {
    label: { lv: 'Skatīt jauno versiju', en: 'View the rebuild' },
    href: 'https://silva.protu.lv',
  },
  {
    label: { lv: 'Pašreizējā bistro.lv', en: 'Current bistro.lv' },
    href: 'https://bistro.lv',
  },
]

/** Lighthouse, mobilais profils, sākumlapa, 16.10.2026 (3 mērījumi, vienādi). */
export const metrics = {
  title: { lv: 'Sākumlapa, mērīts', en: 'Home page, measured' },
  metric: { lv: 'Rādītājs', en: 'Metric' },
  rebuild: { lv: 'Jaunā', en: 'Rebuild' },
  rows: [
    { label: { lv: 'Lapas svars', en: 'Page weight' }, old: '7,3 MB', new: '1,1 MB' },
    { label: { lv: 'Pieprasījumi', en: 'Requests' }, old: '31', new: '21' },
    { label: { lv: 'Pieejamība', en: 'Accessibility' }, old: '93', new: '96' },
    { label: { lv: 'Visi attēli kopā', en: 'All images' }, old: '202 MB', new: '31 MB' },
  ],
  /** Zem abām tabulām (pārskatā un gadījuma lapā): attēli ir visas vietnes kopsumma, nevis vienas lapas svars. */
  imagesLine: {
    lv: 'Visi 317 vietnes attēli kopā: 202 MB → 31 MB',
    en: 'All 317 images across the site: 202 MB → 31 MB',
  },
  note: {
    lv: 'Lighthouse, mobilais profils, 16.10.2026. Attēlu apjoms mērīts pirms un pēc konvertēšanas.',
    en: 'Lighthouse, mobile profile, 16 Oct 2026. Image totals are before and after conversion.',
  },
}

export const admin = {
  title: { lv: 'Ko redz darbinieki', en: 'What the staff see' },
  body: {
    lv:
      'Pirmdienas rīts: jaunā pusdienu ēdienkarte ir PDF failā. Darbinieks ' +
      'ielogojas, izvēlas ēdienkarti, nomaina failu un saglabā. Pēc minūtes ' +
      'tā ir vietnē. Panelis ir latviski, un darbinieku grupa redz tikai to, ' +
      'kas viņiem jāmaina.',
    en:
      'Monday morning: the new lunch menu is a PDF. A staff member logs in, ' +
      'picks the menu, swaps the file and saves. A minute later it is on the ' +
      'site. The panel is in Latvian, and the staff group sees only what they ' +
      'need to change.',
  },
  caption: {
    lv: 'Īsts ieraksts no admin paneļa, demo lietotājs.',
    en: 'A real recording of the admin panel, demo user.',
  },
  videoLabel: {
    lv: 'Video: darbinieks nomaina nedēļas ēdienkartes PDF admin panelī',
    en: 'Video: a staff member replaces the weekly menu PDF in the admin panel',
  },
}

export const steps: { label: Localized; note: Localized; upcoming?: boolean }[] = [
  {
    label: { lv: 'Precīza kopija', en: 'Faithful copy' },
    note: { lv: 'Visas 7 lapas React, pikselis pret pikseli', en: 'All 7 pages in React, pixel for pixel' },
  },
  {
    label: { lv: 'Jauns izskats', en: 'New look' },
    note: { lv: 'Konditorejas stils visai vietnei', en: 'The bakery style across the site' },
  },
  {
    label: { lv: 'Admin panelis', en: 'Admin panel' },
    note: { lv: 'Django, savs serveris, satura API', en: 'Django, own server, content API' },
  },
  {
    label: { lv: 'v2 pēc zīmola izpētes', en: 'v2 from brand research' },
    note: { lv: 'Nākamais solis', en: 'Next step' },
    upcoming: true,
  },
]

export const processTitle = { lv: 'Kā tas tapa', en: 'How it was built' }

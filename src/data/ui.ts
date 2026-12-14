import type { Lang } from '../types'

type Strings = {
  documentTitle: string
  documentDescription: string
  skip: string
  /** Ievadlauka pieejamais nosaukums: "Protu ___". */
  inputLabel: string
  tryHint: string
  /** Kad ierakstītais nesakrīt ne ar vienu prasmi. */
  noMatch: string
  noMatchLink: string
  intro: string
  /** Paskaidro zīmola vārdu tiem, kas nerunā latviski. */
  gloss: string | null
  statusMail: string
  opensNew: string
  provesLabel: string
  works: string
  worksLead: string
  worksClient: string
  worksGames: string
  worksGamesLead: string
  wip: string
  certificates: string
  certificatesLead: string
  langLabel: string
  verify: string
  navLabel: string
  navContact: string
  services: string
  /** protu.lv izvēlnē: bezmaksas portfolio veidotājs sākumlapas augšā. */
  portfolio: string
  menu: string
  /** Blogs ir tikai latviski; angliski saiti nerāda. */
  blog: string
  /** Atvērtie konkursi (protu.lv/konkursi/) ir tikai latviski. */
  konkursi: string
  /** protu.lv izvēlnē: saite uz valdis.protu.lv. */
  aboutMe: string
  /** protu.lv sākumlapā darbu sadaļa rāda tikai klientu darbus. */
  clientWorksLead: string
  /** protu.lv (biznesa vietnes) sākumlapas virsraksts un apraksts. */
  protuTitle: string
  protuDescription: string
  /** Kājenes saišu grupas nosaukums ekrānlasītājiem. */
  footNav: string
  /** protu.lv kājene: kas vietni uztur, un juridisko saišu grupa (Protu lapas lapas mans.protu.lv). */
  footRun: string
  footLegal: string
  terms: string
  privacy: string
  report: string
  /** Virs formas, kad atnāc no pakalpojuma pieteikuma pogas. */
  contactRequest: string
  contactTopic: string
  topics: { site: string; job: string; other: string }
  caseStudy: string
  backToWork: string
  nextWork: string
  availability: string
  contactTitle: string
  contactLead: string
  /** Virsraksts virs tiešās e-pasta adreses. */
  contactDirect: string
  /** Piezīme, ka pasta serveris ir paša uzstādīts un uzturēts. */
  selfHosted: string
  contactName: string
  contactEmail: string
  contactMessage: string
  contactSend: string
  contactSending: string
  contactSuccess: string
  contactError: string
  previousImage: string
  nextImage: string
  imageOf: string
}

export const ui: Record<Lang, Strings> = {
  lv: {
    documentTitle: 'Valdis Viška · protu.lv',
    documentDescription:
      'Uztaisu mājaslapu no idejas līdz serverim: dizainu, kodu, hostingu un pastu. React, Django, Python, Unity.',
    skip: 'Pāriet uz saturu',
    inputLabel: 'Protu… Ieraksti prasmi, un redzēsi darbu, kas to pierāda',
    tryHint: 'Ieraksti, ko vajag: React, spēles, serverus, lietotnes, Unity…',
    noMatch: 'Šo vēl neprotu.',
    noMatchLink: 'Uzraksti, varbūt iemācos.',
    intro: 'Esmu Valdis. Uztaisu mājaslapu no idejas līdz serverim un pēc tam pats to uzturu. Taisu arī lietotnes un spēles.',
    gloss: null,
    statusMail: 'pasts uz paša servera',
    opensNew: 'atveras jaunā cilnē',
    provesLabel: 'Ko šis darbs pierāda',
    works: 'Darbi',
    worksLead: 'Vispirms klientu vietnes un zinātnes centra eksponāti, zem tiem manas spēles.',
    worksClient: 'Klientu un komandas darbi',
    worksGames: 'Spēles',
    worksGamesLead: 'Pašu projekti: pārlūkā, Steam un Google Play.',
    wip: 'top',
    certificates: 'Sertifikāti',
    certificatesLead: 'Ko esmu mācījies, ar saiti, kur to pārbaudīt.',
    langLabel: 'Valoda',
    verify: 'Pārbaudīt',
    navLabel: 'Sadaļas',
    navContact: 'Kontakti',
    services: 'Pakalpojumi',
    portfolio: 'Protu lapas',
    menu: 'Izvēlne',
    blog: 'Padomi',
    konkursi: 'Konkursi',
    aboutMe: 'Par mani',
    clientWorksLead: 'Vietnes, ko esmu uztaisījis klientiem, ar visu procesu no sākuma līdz beigām.',
    // Ar šo virsrakstu protu.lv ir #1 Google "bezmaksas portfolio lapa" (14.11.2026) — nemainīt bez iemesla.
    protuTitle: 'protu.lv · bezmaksas portfolio lapa radošajiem',
    protuDescription:
      'Izveido savu portfolio mājaslapu bez maksas: vards.protu.lv adrese un pieteikuma PDF konkursiem un rezidencēm. Latviski, veidots Latvijā.',
    footNav: 'Saites',
    footRun: 'Veido un uztur Valdis Viška, Jelgavā.',
    footLegal: 'Noteikumi un privātums',
    terms: 'Lietošanas noteikumi',
    privacy: 'Privātums',
    report: 'Ziņot par pārkāpumu',
    contactRequest: 'Pieteikums',
    contactTopic: 'Par ko?',
    topics: { site: 'Mājaslapa vai projekts', job: 'Darba piedāvājums', other: 'Cits' },
    caseStudy: 'Gadījuma izpēte',
    backToWork: 'Visi darbi',
    nextWork: 'Nākamais darbs',
    availability: 'Strādāju Latvijā un attālināti.',
    contactTitle: 'Sazināmies',
    contactLead: 'Pastāsti īsi par projektu vai ideju. Atbildu pats.',
    contactDirect: 'Vai raksti tieši',
    selfHosted:
      'Šī adrese darbojas uz mana paša pasta servera. Tas ir Stalwart, ko uzstādīju un uzturu savā VPS, ar SPF, DKIM un DMARC.',
    contactName: 'Vārds',
    contactEmail: 'E-pasts',
    contactMessage: 'Ziņa',
    contactSend: 'Sūtīt ziņu',
    contactSending: 'Sūta…',
    contactSuccess: 'Paldies! Ziņa ir nosūtīta.',
    contactError: 'Ziņu neizdevās nosūtīt. Lūdzu, mēģini vēlreiz vai raksti e-pastu.',
    previousImage: 'Iepriekšējais attēls',
    nextImage: 'Nākamais attēls',
    imageOf: 'Attēls',
  },
  en: {
    documentTitle: 'Valdis Viška · protu.lv',
    documentDescription:
      'I build websites from the idea to the server: design, code, hosting and email. React, Django, Python, Unity.',
    skip: 'Skip to content',
    inputLabel: 'Protu… Type a skill to see the work that proves it',
    tryHint: 'Type what you need: React, games, servers, apps, Unity…',
    noMatch: 'Don’t know that one yet.',
    noMatchLink: 'Tell me, maybe I’ll learn it.',
    intro: 'I’m Valdis. I build a website from the idea to the server, then keep it running myself. I also make apps and games.',
    gloss: '“protu” is Latvian for “I know how to”',
    statusMail: 'mail on my own server',
    opensNew: 'opens in a new tab',
    provesLabel: 'What this work proves',
    works: 'Work',
    worksLead: 'Client sites and science-centre exhibits first, my own games below them.',
    worksClient: 'Client and team work',
    worksGames: 'Games',
    worksGamesLead: 'My own projects: in the browser, on Steam and on Google Play.',
    wip: 'in development',
    certificates: 'Certificates',
    certificatesLead: 'What I’ve studied, each with a link to verify it.',
    langLabel: 'Language',
    verify: 'Verify',
    navLabel: 'Sections',
    navContact: 'Contact',
    services: 'Services',
    portfolio: 'Protu lapas',
    menu: 'Menu',
    blog: 'Blog',
    konkursi: 'Open calls',
    aboutMe: 'About me',
    clientWorksLead: 'Sites I’ve built for clients, with the whole process from start to finish.',
    protuTitle: 'protu.lv · free portfolio sites for creatives',
    protuDescription:
      'A free portfolio site at name.protu.lv and an application PDF for open calls and residencies. Plus websites and hosting in Latvia.',
    footNav: 'Links',
    footRun: 'Made and run by Valdis Viška in Jelgava, Latvia.',
    footLegal: 'Terms and privacy',
    terms: 'Terms of use',
    privacy: 'Privacy',
    report: 'Report a site',
    contactRequest: 'Request',
    contactTopic: 'What about?',
    topics: { site: 'Website or project', job: 'Job opportunity', other: 'Something else' },
    caseStudy: 'Case study',
    backToWork: 'All work',
    nextWork: 'Next project',
    availability: 'Working in Latvia and remotely.',
    contactTitle: 'Let’s talk',
    contactLead: 'Tell me a little about the project or idea. I answer myself.',
    contactDirect: 'Or write directly',
    selfHosted:
      'This address runs on my own mail server: Stalwart, which I set up and maintain on my VPS, with SPF, DKIM and DMARC.',
    contactName: 'Name',
    contactEmail: 'Email',
    contactMessage: 'Message',
    contactSend: 'Send message',
    contactSending: 'Sending…',
    contactSuccess: 'Thanks, your message has been sent.',
    contactError: 'The message could not be sent. Please try again or email directly.',
    previousImage: 'Previous image',
    nextImage: 'Next image',
    imageOf: 'Image',
  },
}

/** protu.lv pakalpojumu un klientu darbu lapās lasītājs ir uzņēmējs, ko vēstulē uzrunāju ar «jūs»:
 *  saziņas teksti tur ir tajā pašā formā. Sākumlapa un valdis.protu.lv paliek pie «tu». */
export const formalLv = {
  contactLead: 'Pastāstiet īsi, kas jums ir tagad un ko vajag. Atbildu pats.',
  contactDirect: 'Vai rakstiet tieši',
  contactError: 'Ziņu neizdevās nosūtīt. Lūdzu, mēģiniet vēlreiz vai rakstiet e-pastu.',
}

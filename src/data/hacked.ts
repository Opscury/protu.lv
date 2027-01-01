import { PROTU_URL } from '../site'

/** /uzlauzta-majaslapa/: uzlauztas WordPress lapas tīrīšana. Tikai latviski, uzruna «jūs».
 *  Cenas ir tikai šeit; lapa, meta apraksts un JSON-LD tās paņem no šejienes. */
export const HACKED_PATH = '/uzlauzta-majaslapa/'
export const isHackedPath = (path: string) => /^\/uzlauzta-majaslapa\/?$/.test(path)

/** Melnraksts: adrese strādā, bet ir noindex, nav sitemap un nav cenrādī.
 *  Kad Valdis cenas apstiprina: false, un lapa parādās visur pati. */
export const DRAFT: boolean = false

export const prices = { cleanup: 190, shop: 290, care: 25 }

/** Cik dienas pēc tīrīšanas labojumi ir bez maksas, ja sveši raksti atgriežas. */
export const RECHECK_DAYS = 30

/** «https://www.firma.lv/kontakti» → «firma.lv»; ja tas nav domēns, null. */
export function domainOf(input: string) {
  const host = input.trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/^www\./, '').split(/[/?#:\s]/)[0]
  return /^[^.]+(\.[^.]+)+$/.test(host) ? host : null
}

/** Google meklēšana tikai šajā domēnā: kazino vārdi latviski, angliski un krieviski. */
export const searchUrl = (domain: string) =>
  `https://www.google.com/search?q=${encodeURIComponent(`site:${domain} (kazino OR casino OR казино OR slots)`)}`

export const page = {
  title: 'Uzlauzta WordPress mājaslapa: kazino rakstu tīrīšana',
  description:
    `Jūsu lapā ir sveši kazino raksti? Izdzēšu tos, nomainu paroles, meklēju, kā tika iekšā, un aizveru caurumus. ` +
    `Parastai uzņēmuma lapai €${prices.cleanup}.`,
  image: {
    url: `${PROTU_URL}/og-uzlauzta.png`,
    alt: `protu.lv: uzlauztas WordPress mājaslapas tīrīšana, €${prices.cleanup}`,
  },
}

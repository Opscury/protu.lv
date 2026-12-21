import { PROTU_URL } from '../site'

/** /interaktivas-kartes/: interaktīva karte un maršrutu plānotājs tūrismam. Tikai latviski, uzruna «jūs».
 *  Cenas ir tikai šeit; lapa, meta apraksts, JSON-LD un pakalpojumu cenrādis tās paņem no šejienes. */
export const MAPS_PATH = '/interaktivas-kartes/'
export const isMapsPath = (path: string) => /^\/interaktivas-kartes\/?$/.test(path)

/** Demonstrācija: mape karte/ šajā pašā repo. */
export const DEMO_URL = 'https://karte.protu.lv/'

export const prices = { map: 900, planner: 2500 }

export const page = {
  title: 'Interaktīva karte un maršrutu plānotājs tūrismam',
  description:
    `Tūrisma karte jūsu mājaslapā: apskates vietas, filtri un maršruts, ko viesis saliek pats un atver telefonā. ` +
    `Karte no €${prices.map}, plānotājs no €${prices.planner}.`,
  image: {
    url: `${PROTU_URL}/og-kartes.png`,
    alt: `protu.lv: interaktīva karte un maršrutu plānotājs tūrismam, no €${prices.map}`,
  },
}

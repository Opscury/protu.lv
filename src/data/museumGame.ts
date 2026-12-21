import { PROTU_URL } from '../site'

/** /speles-muzejiem/: muzeja uzdevumu spēle telefonā. Tikai latviski, uzruna «jūs».
 *  Cenas ir tikai šeit; lapa, meta apraksts un JSON-LD tās paņem no šejienes. */
export const MUSEUM_PATH = '/speles-muzejiem/'
export const isMuseumPath = (path: string) => /^\/speles-muzejiem\/?$/.test(path)

/** Paraugs un dzinējs: mape spele/ šajā pašā repo. */
export const SAMPLE_URL = 'https://spele.protu.lv/jelgava/'
export const EDITOR_URL = 'https://spele.protu.lv/jelgava/redaktors.html'

export const prices = { game: 900, tasks: 10, care: 15 }

export const page = {
  title: 'Muzeja spēle telefonā: orientēšanās un uzdevumi pārlūkā',
  description:
    `Muzeja darba lapa vai orientēšanās spēle telefonā: apmeklētājs noskenē QR kodu un spēlē pārlūkā. ` +
    `Uzdevumus maina pats muzejs. No €${prices.game}, trīs uzdevumu paraugs bez maksas.`,
  image: {
    url: `${PROTU_URL}/og-speles-muzejiem.png`,
    alt: `protu.lv: muzeja spēle telefonā, no €${prices.game}`,
  },
}

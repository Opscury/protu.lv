import { PROTU_URL } from '../site'

/** /majaslapa-viesu-namam/: viesu nama lapa ar tiešo rezervāciju. Tikai latviski, uzruna «jūs».
 *  Cenas ir tikai šeit; lapa, meta apraksts un JSON-LD tās paņem no šejienes. */
export const GUESTHOUSE_PATH = '/majaslapa-viesu-namam/'
export const isGuesthousePath = (path: string) => /^\/majaslapa-viesu-namam\/?$/.test(path)

/** Paraugs: mape viesunams/ šajā pašā repo. */
export const SAMPLE_URL = 'https://viesunams.protu.lv/'

export const prices = { request: 690, sync: 1190, care: 15, edit: 25 }

/** Aprēķina sākuma skaitļi. Avoti (atvērti 2026-12-21): Booking.com procentu nenosauc un raksta, ka tas atkarīgs
 *  no valsts un vietas; ~15 % kā vidējo min hospitable.com; Airbnb vienas maksas shēmā vairumam ir 15,5 %. */
export const defaults = { night: 60, percent: 15 }
export const sources = {
  booking: 'https://partner.booking.com/en-us/help/commission-invoices-tax/commission/understanding-our-commission',
  bookingAverage: 'https://hospitable.com/booking-com-host-fees',
  airbnb: 'https://www.airbnb.com/help/article/1857',
}

/** Cik portālam aiziet no vienas nakts un pēc cik tiešām naktīm lapa atmaksājas. */
export function payback(night: number, percent: number) {
  const perNight = (night * percent) / 100
  return perNight > 0
    ? { perNight, nights: Math.ceil(prices.request / perNight), careNights: Math.ceil((prices.care * 12) / perNight) }
    : null
}

export const page = {
  title: 'Mājaslapa viesu namam ar tiešo rezervāciju',
  description:
    `Mājaslapa viesu namam vai brīvdienu mājai: istabas, cenas, brīvie datumi un rezervācijas pieprasījums tieši jums. ` +
    `No €${prices.request}, latviski un angliski.`,
  image: {
    url: `${PROTU_URL}/og-viesu-namam.png`,
    alt: `protu.lv: mājaslapa viesu namam ar tiešo rezervāciju, no €${prices.request}`,
  },
}

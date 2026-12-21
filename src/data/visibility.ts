import checks from './visibility-checks.json'

/** /mi-redzamiba/: vai ChatGPT un Google MI nosauc jūsu uzņēmumu. Tikai latviski, uzruna «jūs».
 *  Cenas ir tikai šeit; lapa, meta apraksts un JSON-LD tās paņem no šejienes. */
export const VISIBILITY_PATH = '/mi-redzamiba/'
export const isVisibilityPath = (path: string) => /^\/mi-redzamiba\/?$/.test(path)

export const prices = { setup: 290, monthly: 49 }

/** Akuzatīvs: vārds iekrīt teikumā «Iesaki labu …». */
export const trades = [
  { id: 'zobarsts', acc: 'zobārstu' },
  { id: 'frizieris', acc: 'frizieri' },
  { id: 'gramatvedis', acc: 'grāmatvedi' },
  { id: 'santehnikis', acc: 'santehniķi' },
  { id: 'elektrikis', acc: 'elektriķi' },
  { id: 'fotografs', acc: 'fotogrāfu' },
  { id: 'masieris', acc: 'masieri' },
  { id: 'manikirs', acc: 'manikīra meistaru' },
  { id: 'veterinars', acc: 'veterinārārstu' },
  { id: 'kafejnica', acc: 'kafejnīcu' },
  { id: 'viesunams', acc: 'viesu namu' },
  { id: 'fizioterapeits', acc: 'fizioterapeitu' },
  { id: 'autoskola', acc: 'autoskolu' },
  { id: 'buvfirma', acc: 'būvfirmu' },
  { id: 'mebeles', acc: 'mēbeļu izgatavotāju' },
]

/** Lokatīvs. */
export const towns = [
  { id: 'jelgava', loc: 'Jelgavā' },
  { id: 'dobele', loc: 'Dobelē' },
  { id: 'bauska', loc: 'Bauskā' },
  { id: 'ogre', loc: 'Ogrē' },
  { id: 'tukums', loc: 'Tukumā' },
  { id: 'olaine', loc: 'Olainē' },
  { id: 'riga', loc: 'Rīgā' },
]

export const question = (acc: string, loc: string) => `Iesaki labu ${acc} ${loc}`
export const chatgptUrl = (q: string) => `https://chatgpt.com/?q=${encodeURIComponent(q)}`
export const googleAiUrl = (q: string) => `https://www.google.com/search?udm=50&hl=lv&gl=lv&q=${encodeURIComponent(q)}`

/** Mans mērījums: cik dažādu vietu katrs rīks nosauca (abās reizēs kopā) un cik nosauca abi. Bez uzņēmumu vārdiem. */
export type Check = { trade: string; town: string; when: string; runs: number; chatgpt: number; google: number; both: number }
export const findCheck = (trade: string, town: string) =>
  (checks as Check[]).find((c) => c.trade === trade && c.town === town)

export const page = {
  title: 'Vai ChatGPT iesaka jūsu uzņēmumu? MI redzamības pārbaude',
  description:
    `Pārbaudu, vai ChatGPT un Google MI nosauc jūsu uzņēmumu, kad klients prasa ieteikumu jūsu pilsētā. ` +
    `Pārbaude bez maksas, sakārtošana €${prices.setup}.`,
}

export type Lang = 'lv' | 'en'
export type Text = Record<Lang, string>
export type Mode = 'car' | 'bike' | 'foot'
export type Novads = 'preili' | 'livani' | 'augsdaugava'
export type Category = 'daba' | 'mantojums' | 'baznicas' | 'muzeji' | 'amatnieki' | 'edinasana' | 'naktsmitnes'

export type Place = {
  id: string
  novads: Novads
  cat: Category
  name: Text
  text: Text
  lat: number
  lon: number
  /** Pilsēta vai pagasts. */
  near?: string
  www?: string
  tel?: string
  /** OpenStreetMap opening_hours pieraksts, rādām, kā ir. */
  hours?: string
  /** Attēls ar autoru un licenci; bez tiem attēlu nerādām. */
  img?: { src: string; w: number; h: number; by: string; license: string; href: string }
  osm: string
}

/** Attālumi un laiki katram pārim i < j, pa rindām (0-1, 0-2, …, 1-2, …). */
export type Matrix = { ids: string[] } & Record<Mode, { m: number[]; s: number[] }>
export type Leg = { m: number; s: number }

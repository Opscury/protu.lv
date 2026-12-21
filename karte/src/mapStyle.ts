import { layers, type Flavor } from '@protomaps/basemaps'
import { namedFlavor } from '@protomaps/basemaps'
import type { StyleSpecification } from 'maplibre-gl'
import type { Lang } from './types.ts'

/** Mierīga pamatkarte: ezeri un Daugava ir spilgtākais, ceļi balti, sarkans paliek maršrutam. */
const flavor: Flavor = {
  ...namedFlavor('light'),
  background: '#e9eee6',
  earth: '#eff3ec',
  park_a: '#d9e8d2',
  park_b: '#cfe2c8',
  wood_a: '#d8e6d2',
  wood_b: '#cbdec5',
  scrub_a: '#e1ebda',
  scrub_b: '#d9e6d2',
  water: '#8ec3dc',
  buildings: '#dfe3dc',
  minor_a: '#ffffff',
  minor_b: '#ffffff',
  link: '#ffffff',
  major: '#ffffff',
  highway: '#fdf3cf',
  minor_casing: '#d5dcd1',
  major_casing_early: '#c8d1c5',
  major_casing_late: '#c8d1c5',
  highway_casing_early: '#cdbf88',
  highway_casing_late: '#cdbf88',
  boundaries: '#8b9c97',
  city_label: '#17303c',
  city_label_halo: '#ffffff',
  subplace_label: '#51656c',
  subplace_label_halo: '#ffffff',
  roads_label_major: '#51656c',
  roads_label_minor: '#6d7f84',
  ocean_label: '#1d5f7d',
}

export function mapStyle(lang: Lang): StyleSpecification {
  const base = `${location.origin}/map`
  return {
    version: 8,
    sprite: `${base}/sprites/light`,
    glyphs: `${base}/fonts/{fontstack}/{range}.pbf`,
    sources: {
      base: {
        type: 'vector',
        url: `pmtiles://${base}/latgale.pmtiles`,
        attribution:
          '<a href="https://protomaps.com" target="_blank" rel="noreferrer">Protomaps</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
      },
    },
    // Pamatkartes POI zīmes tikai traucētu mūsu vietām.
    layers: layers('base', flavor, { lang }).filter((l) => !['pois', 'roads_shields'].includes(l.id)),
  }
}

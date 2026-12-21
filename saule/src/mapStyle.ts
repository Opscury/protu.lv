import { layers, namedFlavor, type Flavor } from '@protomaps/basemaps'
import type { StyleSpecification } from 'maplibre-gl'

/** Rapšu lauks: zeme dzeltena, ūdens gaišs, meži tumšāki, viss pārējais ogles krāsā. */
const flavor: Flavor = {
  ...namedFlavor('light'),
  background: '#f3c81a', earth: '#f3c81a',
  park_a: '#edbf12', park_b: '#edbf12', wood_a: '#e2b00a', wood_b: '#e2b00a', scrub_a: '#eabb10', scrub_b: '#eabb10',
  aerodrome: '#eabb10', industrial: '#eabb10', hospital: '#f3c81a', school: '#f3c81a', pedestrian: '#f3c81a', beach: '#f7d54a', sand: '#f7d54a', glacier: '#f7d54a', military: '#eabb10', zoo: '#edbf12',
  water: '#fdeea6', buildings: '#c99700',
  minor_service: '#d6a500', minor_a: '#c79600', minor_b: '#c79600', other: '#d6a500', link: '#a87d00', major: '#a87d00', highway: '#94700a',
  minor_service_casing: '#f3c81a', minor_casing: '#f3c81a', link_casing: '#f3c81a', major_casing_early: '#f3c81a', major_casing_late: '#f3c81a', highway_casing_early: '#f3c81a', highway_casing_late: '#f3c81a',
  bridges_minor_casing: '#f3c81a', bridges_link_casing: '#f3c81a', bridges_major_casing: '#f3c81a', bridges_highway_casing: '#f3c81a',
  bridges_minor: '#c79600', bridges_link: '#a87d00', bridges_major: '#a87d00', bridges_highway: '#94700a', bridges_other: '#d6a500',
  tunnel_minor: '#d6a500', tunnel_link: '#d6a500', tunnel_major: '#d6a500', tunnel_highway: '#d6a500', tunnel_other: '#d6a500',
  railway: '#b58900', boundaries: '#7a5c00',
  city_label: '#4a3a08', city_label_halo: '#f3c81a', subplace_label: '#6b5305', subplace_label_halo: '#f3c81a',
  state_label: '#8a6b06', state_label_halo: '#f3c81a', country_label: '#8a6b06',
  roads_label_major: '#6b5305', roads_label_major_halo: '#f3c81a', roads_label_minor: '#6b5305', roads_label_minor_halo: '#f3c81a',
  ocean_label: '#7a5c00', address_label: '#6b5305', address_label_halo: '#f3c81a',
}

export function mapStyle(): StyleSpecification {
  const base = `${location.origin}/map`
  return {
    version: 8,
    glyphs: `${base}/fonts/{fontstack}/{range}.pbf`,
    sources: {
      base: {
        type: 'vector',
        url: `pmtiles://${base}/zemgale.pmtiles`,
        attribution: '<a href="https://protomaps.com">Protomaps</a> © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      },
    },
    layers: layers('base', flavor, { lang: 'lv' })
      .filter((l) => !['pois', 'roads_shields', 'roads_oneway', 'address_label'].includes(l.id))
      .map((l) => {
        // Viens burtu komplekts, lai nav jāglabā trīs.
        if (l.type === 'symbol' && l.layout?.['text-font']) {
          const { 'icon-image': _icon, ...layout } = l.layout
          return { ...l, layout: { ...layout, 'text-font': ['Noto Sans Medium'] } }
        }
        return l
      }) as StyleSpecification['layers'],
  }
}

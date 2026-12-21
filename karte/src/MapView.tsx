import * as maplibregl from 'maplibre-gl'
import type { GeoJSONSource, Map as GlMap } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { Protocol } from 'pmtiles'
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { ui } from './i18n.ts'
import { CAT_COLOR, pinSvg } from './icons.ts'
import { mapStyle } from './mapStyle.ts'
import { CATEGORIES } from './state.ts'
import type { Category, Lang, Place } from './types.ts'

maplibregl.setWorkerUrl(workerUrl)
maplibregl.addProtocol('pmtiles', new Protocol().tile)

export const ROUTE = '#c4213f'
const START: maplibregl.LngLatBoundsLike = [[25.95, 55.68], [27.25, 56.5]]
/** Kartes dati ir tikai šim apgabalam. */
const LIMIT: maplibregl.LngLatBoundsLike = [[25.2, 55.45], [27.9, 56.75]]

type Props = {
  lang: Lang
  places: Place[]
  /** Izvēlētie novadi, ar komatu: kad tie mainās, karte pietuvina to vietas. */
  area: string
  stops: Place[]
  selected: Place | null
  line: [number, number][]
  onSelect: (id: string) => void
}
export type MapHandle = { snapshot: () => Promise<string | null> }

const empty = { type: 'FeatureCollection', features: [] } as GeoJSON.FeatureCollection
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

async function addPins(map: GlMap) {
  await Promise.all(
    CATEGORIES.map(
      (cat) =>
        new Promise<void>((done) => {
          const img = new Image(68, 68)
          img.onload = () => {
            if (!map.hasImage(cat)) map.addImage(cat, img, { pixelRatio: 2 })
            done()
          }
          img.onerror = () => done()
          img.src = `data:image/svg+xml,${encodeURIComponent(pinSvg(cat))}`
        }),
    ),
  )
}

function addLayers(map: GlMap) {
  map.addSource('line', { type: 'geojson', data: empty })
  map.addSource('places', { type: 'geojson', data: empty, cluster: true, clusterRadius: 38, clusterMaxZoom: 12 })
  map.addLayer({ id: 'line-edge', type: 'line', source: 'line', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': 9 } })
  map.addLayer({ id: 'line', type: 'line', source: 'line', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ROUTE, 'line-width': 5 } })
  map.addLayer({
    id: 'clusters', type: 'circle', source: 'places', filter: ['has', 'point_count'],
    paint: { 'circle-color': '#12384a', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2.5, 'circle-radius': ['step', ['get', 'point_count'], 17, 6, 21, 15, 26] },
  })
  map.addLayer({
    id: 'cluster-count', type: 'symbol', source: 'places', filter: ['has', 'point_count'],
    layout: { 'text-field': ['get', 'point_count'], 'text-font': ['Noto Sans Medium'], 'text-size': 15, 'text-allow-overlap': true },
    paint: { 'text-color': '#fff' },
  })
  map.addLayer({
    id: 'pins', type: 'symbol', source: 'places', filter: ['!', ['has', 'point_count']],
    layout: {
      'icon-image': ['get', 'cat'], 'icon-allow-overlap': true, 'icon-size': 1,
      'text-field': ['step', ['zoom'], '', 10.5, ['get', 'name']], 'text-font': ['Noto Sans Medium'], 'text-size': 13,
      'text-anchor': 'top', 'text-offset': [0, 1.4], 'text-optional': true, 'text-max-width': 9,
    },
    paint: { 'text-color': '#17303c', 'text-halo-color': '#fff', 'text-halo-width': 1.6 },
  })
}

function showRoute(map: GlMap, stops: Place[], line: [number, number][], animate: boolean) {
  const b = new maplibregl.LngLatBounds()
  stops.forEach((s) => b.extend([s.lon, s.lat]))
  line.forEach((c) => b.extend(c))
  map.fitBounds(b, { padding: 48, maxZoom: 14, animate, duration: 700 })
}

/** Kartes bilde ar pieturu numuriem (ekrānā tie ir HTML zīmes, tāpēc kanvā jāzīmē atsevišķi). */
function picture(map: GlMap, stops: Place[]) {
  const from = map.getCanvas()
  const canvas = document.createElement('canvas')
  canvas.width = from.width
  canvas.height = from.height
  const c = canvas.getContext('2d')!
  c.drawImage(from, 0, 0)
  const k = from.width / from.clientWidth
  c.scale(k, k)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = "700 15px 'Overpass Variable', sans-serif"
  c.lineWidth = 2.5
  c.strokeStyle = '#fff'
  stops.forEach((s, i) => {
    const { x, y } = map.project([s.lon, s.lat])
    c.beginPath()
    c.arc(x, y, 15, 0, 7)
    c.fillStyle = ROUTE
    c.fill()
    c.stroke()
    c.fillStyle = '#fff'
    c.fillText(String(i + 1), x, y + 1)
  })
  return canvas.toDataURL('image/jpeg', 0.9)
}

const MapView = forwardRef<MapHandle, Props>(function MapView({ lang, places, area, stops, selected, line, onSelect }, ref) {
  const box = useRef<HTMLDivElement>(null)
  const mapRef = useRef<GlMap | null>(null)
  const [ready, setReady] = useState(0)
  const [failed, setFailed] = useState(false)
  const select = useRef(onSelect)
  useEffect(() => {
    select.current = onSelect
  })

  useEffect(() => {
    let map: GlMap
    try {
      map = new maplibregl.Map({
        container: box.current!,
        style: mapStyle(lang),
        bounds: START,
        maxBounds: LIMIT,
        fitBoundsOptions: { padding: 24 },
        maxZoom: 17,
        attributionControl: { compact: false },
        dragRotate: false,
        pitchWithRotate: false,
        // Iegultā kartē lapas ritināšana nedrīkst iesprūst kartē.
        cooperativeGestures: window.self !== window.top,
      })
    } catch {
      // Nav WebGL.
      setFailed(true)
      return
    }
    mapRef.current = map
    map.touchZoomRotate.disableRotation()
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right')
    map.addControl(new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true } }), 'top-right')
    map.on('style.load', async () => {
      await addPins(map)
      if (mapRef.current !== map || map.getSource('places')) return
      addLayers(map)
      setReady((n) => n + 1)
    })
    map.on('click', 'pins', (e) => {
      const id = e.features?.[0]?.properties.id
      if (id) select.current(id)
    })
    map.on('click', 'clusters', async (e) => {
      const f = map.queryRenderedFeatures(e.point, { layers: ['clusters'] })[0]
      if (!f) return
      const zoom = await map.getSource<GeoJSONSource>('places')!.getClusterExpansionZoom(f.properties.cluster_id)
      map.easeTo({ center: (f.geometry as GeoJSON.Point).coordinates as [number, number], zoom: zoom + 0.3, animate: !calm() })
    })
    for (const id of ['pins', 'clusters']) {
      map.on('mouseenter', id, () => (map.getCanvas().style.cursor = 'pointer'))
      map.on('mouseleave', id, () => (map.getCanvas().style.cursor = ''))
    }
    const watch = new ResizeObserver(() => map.resize())
    watch.observe(box.current!)
    return () => {
      watch.disconnect()
      mapRef.current = null
      map.remove()
      setReady(0)
    }
    // Valodas maiņa pārbūvē karti: tas notiek reti un ir vienkāršāk nekā mainīt visus uzrakstus.
  }, [lang])

  // Vietas (bez tām, kas jau ir maršrutā: tām ir numurētas zīmes).
  useEffect(() => {
    const inRoute = new Set(stops.map((s) => s.id))
    mapRef.current?.getSource<GeoJSONSource>('places')?.setData({
      type: 'FeatureCollection',
      features: places
        .filter((p) => !inRoute.has(p.id) && p.id !== selected?.id)
        .map((p) => ({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [p.lon, p.lat] },
          properties: { id: p.id, cat: p.cat, name: p.name[lang] },
        })),
    })
  }, [places, stops, selected, lang, ready])

  // Numurētās pieturas un izvēlētā vieta: HTML zīmes, vienmēr virs pārējā.
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready) return
    const marks = stops.map((p, i) => {
      const el = document.createElement('button')
      el.type = 'button'
      el.className = 'mark'
      el.dataset.on = String(p.id === selected?.id)
      el.textContent = String(i + 1)
      el.setAttribute('aria-label', `${i + 1}. ${p.name[lang]}`)
      el.onclick = (e) => {
        e.stopPropagation()
        select.current(p.id)
      }
      return new maplibregl.Marker({ element: el }).setLngLat([p.lon, p.lat]).addTo(map)
    })
    if (selected && !stops.some((s) => s.id === selected.id)) {
      const el = document.createElement('div')
      el.className = 'mark-pick'
      el.style.setProperty('--c', CAT_COLOR[selected.cat as Category])
      el.innerHTML = pinSvg(selected.cat)
      marks.push(new maplibregl.Marker({ element: el }).setLngLat([selected.lon, selected.lat]).addTo(map))
    }
    return () => marks.forEach((m) => m.remove())
  }, [stops, selected, lang, ready])

  useEffect(() => {
    mapRef.current?.getSource<GeoJSONSource>('line')?.setData(
      line.length ? { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: line } } : empty,
    )
  }, [line, ready])

  // Novada izvēle: pietuvina tā vietas (arī iegulšanai ar ?novads=). Gatavu maršrutu neaiztiek.
  const shownArea = useRef('')
  const around = useRef({ places, stops })
  useEffect(() => {
    around.current = { places, stops }
  })
  useEffect(() => {
    const map = mapRef.current
    const now = around.current
    if (!map || !ready || area === shownArea.current) return
    shownArea.current = area
    if (now.stops.length > 1 || !now.places.length) return
    const b = new maplibregl.LngLatBounds()
    now.places.forEach((p) => b.extend([p.lon, p.lat]))
    map.fitBounds(area ? b : START, { padding: area ? 48 : 24, maxZoom: 12, animate: !calm(), duration: 700 })
  }, [area, ready])

  // Maršruts mainījās: parāda to visu.
  useEffect(() => {
    if (mapRef.current && ready && stops.length > 1) showRoute(mapRef.current, stops, line, !calm())
  }, [line, stops, ready])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready || !selected) return
    const at: [number, number] = [selected.lon, selected.lat]
    if (map.getZoom() < 9.5 || !map.getBounds().contains(at))
      map.easeTo({ center: at, zoom: Math.max(map.getZoom(), 10.8), animate: !calm(), duration: 700 })
  }, [selected, ready])

  useImperativeHandle(ref, () => ({
    /** Kartes bilde drukai: viss maršruts, kad flīzes ielādētas (vai pēc 4 s, ja tīkls lēns). */
    snapshot: async () => {
      const map = mapRef.current
      if (!map || !ready) return null
      showRoute(map, stops, line, false)
      await Promise.race([map.once('idle'), new Promise((done) => setTimeout(done, 4000))])
      return new Promise((done) => {
        map.once('render', () => done(picture(map, stops)))
        map.triggerRepaint()
      })
    },
  }), [ready, stops, line])

  return (
    <div className="map" role="region" aria-label={ui[lang].mapLabel}>
      <div ref={box} className="map-box" />
      {failed && <p className="map-fail">{ui[lang].mapFail}</p>}
    </div>
  )
})

export default MapView

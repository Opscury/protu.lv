import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { loadData, routeLine, type Data, type ReadyRoute } from './data.ts'
import { category, hours, novads as novadsText, novadsShort, time, ui } from './i18n.ts'
import { Icon } from './Icon.tsx'
import { CAT_COLOR } from './icons.ts'
import MapView, { type MapHandle } from './MapView.tsx'
import PrintSheet from './PrintSheet.tsx'
import { leg, legs as legsOf, MAX_STOPS, optimise } from './route.ts'
import RoutePanel from './RoutePanel.tsx'
import { CATEGORIES, NOVADI, parseState, toSearch, type State } from './state.ts'
import type { Place } from './types.ts'

const HOME = 'https://karte.protu.lv/'
const ABOUT = 'https://protu.lv/interaktivas-kartes/'
const NO_LINE: [number, number][] = []

const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
const site = (url: string) => new URL(url).hostname.replace(/^(www|m)\./, '')
const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item])

function PlaceIcon({ place }: { place: Place }) {
  return (
    <span className="pin" style={{ background: CAT_COLOR[place.cat] }}>
      <Icon name={place.cat} size={18} />
    </span>
  )
}

export default function App() {
  const [data, setData] = useState<Data | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let on = true
    loadData().then((d) => on && setData(d), () => on && setFailed(true))
    return () => {
      on = false
    }
  }, [attempt])

  if (data) return <Planner data={data} />
  const t = ui[new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'lv']
  return (
    <div className="boot">
      {failed && (
        <>
          <p>{t.dataFail}</p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setFailed(false)
              setAttempt((n) => n + 1)
            }}
          >
            {t.retry}
          </button>
        </>
      )}
    </div>
  )
}

function Planner({ data }: { data: Data }) {
  const byId = useMemo(() => new Map(data.places.map((p) => [p.id, p])), [data])
  const [s, setS] = useState<State>(() => parseState(location.search, (id) => byId.has(id)))
  const [tab, setTab] = useState<'places' | 'route'>(() => (s.stops.length ? 'route' : 'places'))
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [note, setNote] = useState('')
  const [bigMap, setBigMap] = useState(false)
  const [shot, setShot] = useState<string | null>(null)
  const [line, setLine] = useState<{ key: string; points: [number, number][]; failed: boolean }>({ key: '', points: NO_LINE, failed: false })
  const mapRef = useRef<MapHandle>(null)
  const panel = useRef<HTMLDivElement>(null)
  const detail = useRef<HTMLHeadingElement>(null)
  const { lang, stops, mode, loop } = s
  const t = ui[lang]
  const patch = (next: Partial<State>) => setS((old) => ({ ...old, ...next }))
  const setStops = (next: string[]) => {
    setNote('')
    patch({ stops: next })
  }

  const search = toSearch(s)
  useEffect(() => {
    history.replaceState(null, '', `${location.pathname}${search}`)
    document.documentElement.lang = lang
    document.title = `${ui[lang].title}: Preiļi, Līvāni, Augšdaugava (${lang === 'lv' ? 'demonstrācija' : 'demo'})`
  }, [search, lang])

  const shown = useMemo(() => {
    const words = fold(query).split(/\s+/).filter(Boolean)
    return data.places
      .filter((p) => !s.novadi.length || s.novadi.includes(p.novads))
      .filter((p) => !s.cats.length || s.cats.includes(p.cat))
      .filter((p) => {
        const hay = fold(`${p.name.lv} ${p.name.en} ${p.near ?? ''}`)
        return words.every((w) => hay.includes(w))
      })
      .sort((a, b) => CATEGORIES.indexOf(a.cat) - CATEGORIES.indexOf(b.cat) || a.name[lang].localeCompare(b.name[lang], lang))
  }, [data, s.novadi, s.cats, query, lang])

  const stopPlaces = useMemo(() => stops.map((id) => byId.get(id)!), [stops, byId])
  const legs = useMemo(() => legsOf(data.matrix, mode, stops, loop), [data, mode, stops, loop])
  const selected = selectedId ? byId.get(selectedId)! : null

  const lineKey = stops.length > 1 ? `${mode}|${loop}|${stops.join()}` : ''
  useEffect(() => {
    if (!lineKey) return
    let on = true
    routeLine(data.matrix, mode, stops, loop).then(
      (points) => on && setLine({ key: lineKey, points, failed: false }),
      () => on && setLine({ key: lineKey, points: NO_LINE, failed: true }),
    )
    return () => {
      on = false
    }
  }, [data, lineKey, mode, stops, loop])
  const points = lineKey && line.key ? line.points : NO_LINE

  function open(id: string) {
    setSelectedId(id)
    setTab('places')
    setBigMap(false)
    panel.current?.scrollTo({ top: 0 })
    requestAnimationFrame(() => detail.current?.focus({ preventScroll: true }))
  }

  function go(next: 'places' | 'route') {
    setTab(next)
    setSelectedId(null)
    setBigMap(false)
    panel.current?.scrollTo({ top: 0 })
  }

  function add(id: string) {
    if (stops.length < MAX_STOPS && !stops.includes(id)) setStops([...stops, id])
  }

  function useReady(r: ReadyRoute) {
    setNote('')
    patch({ stops: r.stops, mode: r.mode, loop: r.loop })
  }

  function onOptimise() {
    const next = optimise(stops, loop, (a, b) => leg(data.matrix, mode, a, b).s)
    const sum = (ids: string[]) => legsOf(data.matrix, mode, ids, loop).reduce((n, l) => n + l.s, 0)
    const saved = sum(stops) - sum(next)
    if (saved < 30) return setNote(t.already)
    patch({ stops: next })
    setNote(t.optimised(time(saved)))
  }

  async function onPrint() {
    const image = (await mapRef.current?.snapshot()) ?? null
    flushSync(() => setShot(image))
    await document.querySelector<HTMLImageElement>('.sheet-map')?.decode().catch(() => {})
    window.print()
  }

  const full = stops.length >= MAX_STOPS
  const filtered = s.novadi.length > 0 || s.cats.length > 0 || query !== ''

  return (
    <>
      <div className="app" data-big={bigMap || undefined}>
        <MapView ref={mapRef} lang={lang} places={shown} area={s.novadi.join()} stops={stopPlaces} selected={selected} line={points} onSelect={open} />

        <main className="side">
          <header className="head">
            <div>
              <h1>{t.title}</h1>
              <p>
                {t.demo} <a href={ABOUT} target="_blank" rel="noreferrer">{t.about}</a>
              </p>
            </div>
            <div className="langs" role="group" aria-label={t.langLabel}>
              {(['lv', 'en'] as const).map((l) => (
                <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => patch({ lang: l })}>
                  {l.toUpperCase()}
                </button>
              ))}
            </div>
          </header>

          <nav className="tabs">
            <button type="button" aria-pressed={tab === 'places'} onClick={() => go('places')}>{t.places}</button>
            <button type="button" aria-pressed={tab === 'route'} onClick={() => go('route')}>
              {t.route}
              {stops.length > 0 && <span className="badge">{stops.length}</span>}
            </button>
            <button type="button" className="big-map" onClick={() => setBigMap(!bigMap)} aria-label={bigMap ? t.smallMap : t.bigMap}>
              <Icon name={bigMap ? 'list' : 'map'} />
            </button>
          </nav>

          <div className="scroll" ref={panel}>
            {tab === 'route' ? (
              <RoutePanel
                lang={lang} stops={stopPlaces} legs={legs} mode={mode} loop={loop} ready={data.ready}
                lineFailed={line.failed && line.key === lineKey} note={note}
                setMode={(m) => { setNote(''); patch({ mode: m }) }}
                setLoop={(on) => { setNote(''); patch({ loop: on }) }}
                setStops={setStops} onReady={useReady} onSelect={open} onOptimise={onOptimise} onPrint={onPrint}
                shareUrl={HOME + toSearch({ ...s, novadi: [], cats: [] })}
              />
            ) : selected ? (
              <article className="pad detail">
                <button type="button" className="text-btn back" onClick={() => go('places')}>
                  <Icon name="back" size={18} /> {t.back}
                </button>
                {selected.img && (
                  <figure>
                    <img src={selected.img.src} width={selected.img.w} height={selected.img.h} alt={selected.name[lang]} />
                    <figcaption>
                      {t.photo}: <a href={selected.img.href} target="_blank" rel="noreferrer">{selected.img.by}, {selected.img.license}</a>
                    </figcaption>
                  </figure>
                )}
                <h2 ref={detail} tabIndex={-1}>{selected.name[lang]}</h2>
                <p className="where">
                  <PlaceIcon place={selected} />
                  {category[selected.cat][lang]}, {selected.near ?? novadsText[selected.novads][lang]}
                </p>
                <p>{selected.text[lang]}</p>
                <button
                  type="button"
                  className="btn btn-main btn-wide"
                  data-in={stops.includes(selected.id) || undefined}
                  disabled={full && !stops.includes(selected.id)}
                  onClick={() => (stops.includes(selected.id) ? setStops(stops.filter((x) => x !== selected.id)) : add(selected.id))}
                >
                  <Icon name={stops.includes(selected.id) ? 'close' : 'plus'} size={18} />
                  {stops.includes(selected.id) ? t.remove : t.add}
                </button>
                {full && !stops.includes(selected.id) && <p className="warn">{t.full}</p>}
                <dl>
                  {selected.hours && <div><dt>{t.hours}</dt><dd>{hours(selected.hours, lang).map((h) => <span key={h} className="row">{h}</span>)}</dd></div>}
                  {selected.tel && <div><dt>{t.phone}</dt><dd><a href={`tel:${selected.tel.replace(/\s/g, '')}`}>{selected.tel}</a></dd></div>}
                  {selected.www && (
                    <div><dt>{t.web}</dt><dd><a href={selected.www} target="_blank" rel="noreferrer">{site(selected.www)}</a></dd></div>
                  )}
                </dl>
                {(selected.hours || selected.tel) && <p className="soft small">{t.check}</p>}
                <p className="soft small">
                  <a href={`https://www.openstreetmap.org/${selected.osm}`} target="_blank" rel="noreferrer">{t.source}</a>
                </p>
              </article>
            ) : (
              <div className="pad">
                <label className="search">
                  <Icon name="search" size={18} />
                  <span className="sr">{t.search}</span>
                  <input type="search" placeholder={t.search} value={query} onChange={(e) => setQuery(e.target.value)} />
                </label>
                <div className="chips" role="group" aria-label={t.novadsLabel}>
                  {NOVADI.map((n) => (
                    <button key={n} type="button" aria-pressed={s.novadi.includes(n)} onClick={() => patch({ novadi: toggle(s.novadi, n) })}>
                      {novadsShort[n]}
                    </button>
                  ))}
                </div>
                <div className="chips chips-cat" role="group" aria-label={t.catLabel}>
                  {CATEGORIES.map((c) => (
                    <button
                      key={c} type="button" aria-pressed={s.cats.includes(c)} style={{ '--c': CAT_COLOR[c] } as React.CSSProperties}
                      onClick={() => patch({ cats: toggle(s.cats, c) })}
                    >
                      <Icon name={c} size={16} /> {category[c][lang]}
                    </button>
                  ))}
                </div>
                <p className="count" role="status">
                  {shown.length ? t.count(shown.length) : t.none}
                  {filtered && (
                    <button type="button" className="text-btn" onClick={() => { setQuery(''); patch({ novadi: [], cats: [] }) }}>{t.reset}</button>
                  )}
                </p>
                <ul className="list">
                  {shown.map((p) => {
                    const inRoute = stops.includes(p.id)
                    return (
                      <li key={p.id}>
                        <button type="button" className="item" onClick={() => open(p.id)}>
                          <PlaceIcon place={p} />
                          <span>
                            <strong>{p.name[lang]}</strong>
                            <span>{p.near ?? novadsText[p.novads][lang]}</span>
                          </span>
                        </button>
                        <button
                          type="button" className="quick" aria-pressed={inRoute} disabled={full && !inRoute}
                          aria-label={inRoute ? t.removeName(p.name[lang]) : t.addName(p.name[lang])}
                          onClick={() => (inRoute ? setStops(stops.filter((x) => x !== p.id)) : add(p.id))}
                        >
                          {inRoute ? stops.indexOf(p.id) + 1 : <Icon name="plus" />}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </div>
        </main>
      </div>
      {stops.length > 1 && <PrintSheet lang={lang} stops={stopPlaces} legs={legs} mode={mode} loop={loop} map={shot} url={HOME + toSearch({ ...s, novadi: [], cats: [] })} />}
    </>
  )
}

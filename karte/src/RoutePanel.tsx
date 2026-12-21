import {
  closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent,
} from '@dnd-kit/core'
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useState } from 'react'
import type { ReadyRoute } from './data.ts'
import { km, mode as modeText, time, ui } from './i18n.ts'
import { Icon } from './Icon.tsx'
import { googleLinks, path } from './route.ts'
import type { Lang, Leg, Mode, Place } from './types.ts'

type Props = {
  lang: Lang
  stops: Place[]
  legs: Leg[]
  mode: Mode
  loop: boolean
  ready: ReadyRoute[]
  lineFailed: boolean
  note: string
  setMode: (m: Mode) => void
  setLoop: (on: boolean) => void
  setStops: (ids: string[]) => void
  onReady: (r: ReadyRoute) => void
  onSelect: (id: string) => void
  onOptimise: () => void
  onPrint: () => void
  shareUrl: string
}

const MODES: Mode[] = ['car', 'bike', 'foot']
/** Posma augstums seko ceļa garumam, kā senajās lentes kartēs, bet paliek salasāms. */
const legHeight = (m: number) => Math.round(30 + Math.min(46, Math.sqrt(m / 1000) * 7))

function LegRow({ leg, lang }: { leg: Leg; lang: Lang }) {
  return (
    <p className="leg" style={{ height: legHeight(leg.m) }}>
      {km(leg.m, lang)}
      <span>{time(leg.s)}</span>
    </p>
  )
}

function Stop({ place, n, leg, lang, onSelect, onRemove }: {
  place: Place; n: number; leg?: Leg; lang: Lang; onSelect: () => void; onRemove: () => void
}) {
  const t = ui[lang]
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: place.id })
  return (
    <li ref={setNodeRef} className="stop" data-drag={isDragging || undefined} style={{ transform: CSS.Translate.toString(transform), transition }}>
      <div className="stop-row">
        <span className="stop-n" aria-hidden="true">{n}</span>
        <button type="button" className="stop-name" onClick={onSelect}>
          <strong>{place.name[lang]}</strong>
          {place.near && <span>{place.near}</span>}
        </button>
        <button type="button" className="ghost" onClick={onRemove} aria-label={t.removeName(place.name[lang])}>
          <Icon name="close" size={18} />
        </button>
        <button type="button" className="ghost grip" ref={setActivatorNodeRef} {...attributes} {...listeners} aria-label={t.drag(place.name[lang])}>
          <Icon name="grip" size={18} />
        </button>
      </div>
      {leg && <LegRow leg={leg} lang={lang} />}
    </li>
  )
}

export default function RoutePanel(p: Props) {
  const t = ui[p.lang]
  const [copy, setCopy] = useState<'' | 'done' | 'fail'>('')
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const ids = p.stops.map((s) => s.id)
  const name = (id: string | number | undefined) => p.stops.find((s) => s.id === id)?.name[p.lang] ?? ''
  const spot = (id: string | number | undefined) => `${ids.indexOf(String(id)) + 1} / ${ids.length}`

  const ready = (
    <ul className="ready">
      {p.ready.map((r) => (
        <li key={r.id}>
          <button type="button" onClick={() => p.onReady(r)}>
            <strong>{r.name[p.lang]}</strong>
            <span>{r.text[p.lang]}</span>
            <span className="ready-meta">
              <Icon name={r.mode} size={16} /> {t.stops(r.stops.length)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )

  if (!p.stops.length)
    return (
      <div className="pad">
        <h2>{t.empty}</h2>
        <p className="soft">{t.emptyHow}</p>
        {ready}
      </div>
    )

  const total = p.legs.reduce((a, l) => ({ m: a.m + l.m, s: a.s + l.s }), { m: 0, s: 0 })
  const byId = new Map(p.stops.map((s) => [s.id, s]))
  const links = googleLinks(path(ids, p.loop).map((id) => byId.get(id)!), p.mode)

  async function share() {
    try {
      await navigator.clipboard.writeText(p.shareUrl)
      setCopy('done')
      setTimeout(() => setCopy(''), 2500)
    } catch {
      // Iegultā lapā pārlūks var liegt starpliktuvi: tad saiti parāda.
      setCopy('fail')
    }
  }

  function drop({ active, over }: DragEndEvent) {
    if (over && active.id !== over.id) p.setStops(arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))))
  }

  return (
    <div className="pad">
      <fieldset className="modes">
        <legend className="sr">{t.modeLabel}</legend>
        {MODES.map((m) => (
          <label key={m}>
            <input type="radio" name="mode" checked={p.mode === m} onChange={() => p.setMode(m)} />
            <Icon name={m} size={18} />
            {modeText[m][p.lang]}
          </label>
        ))}
      </fieldset>

      {p.stops.length > 1 ? (
        <p className="total">
          <strong>{km(total.m, p.lang)}</strong>
          <strong>{time(total.s)}</strong>
          <span>{t.estimate}</span>
        </p>
      ) : (
        <p className="soft">{t.one}</p>
      )}
      {p.lineFailed && <p className="warn">{t.lineFail}</p>}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={drop}
        accessibility={{
          screenReaderInstructions: { draggable: t.dragHelp },
          announcements: {
            onDragStart: ({ active }) => `${name(active.id)}: ${spot(active.id)}`,
            onDragOver: ({ active, over }) => (over ? `${name(active.id)}: ${spot(over.id)}` : ''),
            onDragEnd: ({ active, over }) => (over ? `${name(active.id)}: ${spot(over.id)}` : ''),
            onDragCancel: ({ active }) => `${name(active.id)}: ${spot(active.id)}`,
          },
        }}
      >
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          <ol className="strip" data-loop={p.loop && p.stops.length > 1}>
            {p.stops.map((s, i) => (
              <Stop
                key={s.id} place={s} n={i + 1} leg={p.legs[i]} lang={p.lang}
                onSelect={() => p.onSelect(s.id)}
                onRemove={() => p.setStops(ids.filter((id) => id !== s.id))}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      {p.loop && p.stops.length > 1 && (
        <p className="strip-end">
          <span className="stop-n" aria-hidden="true">1</span>
          {p.stops[0].name[p.lang]}
        </p>
      )}

      {p.stops.length > 1 && (
        <>
          <div className="order">
            <label className="check">
              <input type="checkbox" checked={p.loop} onChange={(e) => p.setLoop(e.target.checked)} />
              {t.loop}
            </label>
            {p.stops.length > 2 && (
              <button type="button" className="btn" onClick={p.onOptimise}>
                <Icon name="magic" size={18} /> {t.optimise}
              </button>
            )}
          </div>
          <p className="note" role="status">{p.note}</p>
          <div className="acts">
            {links.map((href, i) => (
              <a key={href} className="btn btn-main" href={href} target="_blank" rel="noreferrer">
                <Icon name="go" size={18} /> {links.length > 1 ? t.googlePart(i + 1) : t.google}
              </a>
            ))}
            <button type="button" className="btn" onClick={share}>
              <Icon name={copy === 'done' ? 'check' : 'link'} size={18} />
              {copy === 'done' ? t.copied : t.share}
            </button>
            <span className="sr" role="status">{copy === 'done' ? t.copied : ''}</span>
            <button type="button" className="btn" onClick={p.onPrint}>
              <Icon name="print" size={18} /> {t.print}
            </button>
          </div>
          {copy === 'fail' && (
            <label className="copy-fail">
              {t.copyFail}
              <input readOnly value={p.shareUrl} onFocus={(e) => e.target.select()} />
            </label>
          )}
        </>
      )}
      <button type="button" className="text-btn" onClick={() => p.setStops([])}>{t.start}</button>
    </div>
  )
}

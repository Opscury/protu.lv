import qrcode from 'qrcode-generator'
import { useMemo } from 'react'
import { hours, km, mode as modeText, time, ui } from './i18n.ts'
import type { Lang, Leg, Mode, Place } from './types.ts'

type Props = { lang: Lang; stops: Place[]; legs: Leg[]; mode: Mode; loop: boolean; map: string | null; url: string }

/** Drukas lapa: karte, pieturas ar kontaktiem un QR kods uz to pašu maršrutu telefonā. */
export default function PrintSheet({ lang, stops, legs, mode, loop, map, url }: Props) {
  const t = ui[lang]
  const qr = useMemo(() => {
    const code = qrcode(0, 'M')
    code.addData(url)
    code.make()
    return code.createSvgTag({ cellSize: 3, margin: 0, scalable: true })
  }, [url])
  const total = legs.reduce((a, l) => ({ m: a.m + l.m, s: a.s + l.s }), { m: 0, s: 0 })
  return (
    <div className="sheet" aria-hidden="true">
      <header>
        <div>
          <h1>{t.route}</h1>
          <p>
            {modeText[mode][lang]}, {t.stops(stops.length)}, {km(total.m, lang)}, {time(total.s)}. {t.estimate}
          </p>
          <p>{t.demo}</p>
        </div>
        <figure>
          <div dangerouslySetInnerHTML={{ __html: qr }} />
          <figcaption>{t.scan}</figcaption>
        </figure>
      </header>
      {map && <img className="sheet-map" src={map} alt="" />}
      <ol>
        {stops.map((s, i) => (
          <li key={s.id}>
            <h2>{i + 1}. {s.name[lang]}</h2>
            <p>{[s.near, `${s.lat.toFixed(5)}, ${s.lon.toFixed(5)}`, s.tel, s.www?.replace(/^https?:\/\/(www\.)?|\/$/g, '')].filter(Boolean).join(' · ')}</p>
            {s.hours && <p>{t.hours}: {hours(s.hours, lang).join('; ')}</p>}
            {legs[i] && (
              <p className="sheet-leg">↓ {km(legs[i].m, lang)}, {time(legs[i].s)}{loop && i === stops.length - 1 ? ` → 1. ${stops[0].name[lang]}` : ''}</p>
            )}
          </li>
        ))}
      </ol>
      <footer>Protomaps © OpenStreetMap · karte.protu.lv</footer>
    </div>
  )
}

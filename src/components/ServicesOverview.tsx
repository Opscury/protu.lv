import { Fragment, lazy, Suspense, useEffect, useRef, useState } from 'react'
import BeforeAfter from './BeforeAfter'
import CostEstimate from './CostEstimate'
import SketchForm from './SketchForm'
import { FOLLOW_ON, institutionOffers, offers, serviceHref, services, servicesPage, type Price, type PriceRow } from '../data/services'
import { metrics, shot, silva } from '../data/silva'
import { works } from '../data/works'
import { ui } from '../data/ui'
import { onLinkClick } from '../router'
import { VALDIS_URL } from '../site'
import { track } from '../track'
import { LAMP_DEFAULTS, loadLampTuning } from '../serviceLampSettings'
import type { LampSettings } from '../serviceLampSettings'
import type { Lang, Localized } from '../types'
import '../services.css'
import '../silva-case.css'
import '../services-overview.css'

const ServiceLamp = lazy(() => import('./ServiceLamp'))
const LampTuner = import.meta.env.MODE === 'development' ? lazy(() => import('./LampTuner')) : null

const EMAIL = 'valdis@protu.lv'
const own: PriceRow[] = services.map((s) => ({ ...s, href: serviceHref(s.slug) }))
/** Projects, then offers with their own page, then hosting, which goes with any of them; institutions last. */
const allRows = [
  ...own.filter((r) => r.slug !== FOLLOW_ON),
  ...offers,
  ...own.filter((r) => r.slug === FOLLOW_ON),
  ...institutionOffers,
]
const rowClass = (r: PriceRow) =>
  r.slug === FOLLOW_ON ? 'svo-row svo-row-after' : institutionOffers.includes(r) ? 'svo-row svo-row-small' : 'svo-row'

/** "no €79 + €5/mēn": the words step back, the numbers carry the amber. */
function Price({ price, lang, id }: { price: Price; lang: Lang; id: string }) {
  return (
    <p className="svo-price" id={id}>
      {price.from && <span className="svo-price-word">{lang === 'lv' ? 'no ' : 'from '}</span>}
      {price.parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="svo-price-word"> + </span>}
          <span className="svo-price-num">€{part.amount}</span>
          {part.monthly && <span className="svo-price-word">{lang === 'lv' ? '/mēn' : '/month'}</span>}
        </Fragment>
      ))}
    </p>
  )
}

/** The same first screen on a wide page and, on narrow screens, as a phone shows it. The browser picks one file. */
function Screen({ name, alt }: { name: 'draft' | 'now'; alt: string }) {
  return (
    <picture>
      <source media="(max-width: 40rem)" srcSet={`/work/meiju/${name}-mobile.webp`} width={480} height={1039} />
      <img src={`/work/meiju/${name}-desktop.webp`} alt={alt} width={1440} height={900} loading="lazy" decoding="async" />
    </picture>
  )
}

type LampState = 'off' | 'on' | 'failed'

/** /pakalpojumi/: one real site from draft to finished, a studio price list under one lamp, more work, and an email to end on. */
function ServicesOverview({ lang }: { lang: Lang }) {
  const t = servicesPage
  const u = ui[lang]
  const rows = allRows.filter((r) => lang === 'lv' || !r.lvOnly)
  const board = useRef<HTMLDivElement>(null)
  const litEl = useRef<HTMLElement | null>(null)
  const rowEls = useRef<(HTMLLIElement | null)[]>([])
  const [lit, setLit] = useState<number | null>(null)
  const [lamp, setLamp] = useState<LampState>('off')
  // Dev only: the tuner remembers its values between reloads. Production always uses the defaults.
  const [tuning, setTuning] = useState<LampSettings>(() => (LampTuner ? loadLampTuning() : LAMP_DEFAULTS))
  const [phone, setPhone] = useState(false)
  const [workNear, setWorkNear] = useState(false)
  const work = useRef<HTMLElement>(null)
  const pointerIn = useRef(false)
  // The estimate the visitor chose to send along with the request, already in words.
  const [choice, setChoice] = useState<Localized | null>(null)

  const light = (i: number | null) => {
    litEl.current = i === null ? null : rowEls.current[i]
    setLit(i)
  }

  // The lamp (WebGL) loads once the page is idle, never for reduced motion. Until then, and when
  // it can't run, the lit row shows the static fallback pool from CSS.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let cancelled = false
    const go = () => !cancelled && setLamp('on')
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(go, { timeout: 1200 })
      return () => {
        cancelled = true
        window.cancelIdleCallback(id)
      }
    }
    const id = window.setTimeout(go, 600)
    return () => {
      cancelled = true
      window.clearTimeout(id)
    }
  }, [])

  // Phones have no hover: the row nearest the middle of the screen is the one in the light.
  useEffect(() => {
    const mq = window.matchMedia('(hover: none)')
    if (!mq.matches) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const i = rowEls.current.indexOf(entry.target as HTMLLIElement)
          if (i >= 0) light(i)
        }
      },
      { rootMargin: '-42% 0px -42% 0px' },
    )
    rowEls.current.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [])

  // Narrow screens compare the phone screenshots; wide ones the desktop pages.
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 40rem)')
    const sync = () => setPhone(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])

  // The case screenshots load only when the section comes close, so they never compete with the
  // first view for bandwidth, and only one set (phone or desktop) is ever fetched.
  useEffect(() => {
    const el = work.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setWorkNear(true)
        io.disconnect()
      },
      { rootMargin: '600px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const anda = works.find((w) => w.id === 'anda')
  const silvaWork = works.find((w) => w.id === 'silva')
  const device = phone ? 'mobile' : 'desktop'

  return (
    <article className="svo">
      <header className="svo-head">
        <h1 className="svo-title svo-hello">
          <span className="svo-hello-name">{t.heroName[lang]}</span> <span className="svo-hello-does">{t.heroDoes[lang]}</span>
        </h1>
        <p className="svo-lead">{t.lead[lang]}</p>
        <p className="svo-hero-cta">
          <a className="action action-primary" href="#contact" onClick={() => track('sketch-cta', { where: 'hero' })}>
            {t.heroCta[lang]}
          </a>
        </p>
        <p className="svo-facts">
          {t.heroFacts.map((f) => (
            <span key={f.en}>{f[lang]}</span>
          ))}
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
        </p>
      </header>

      <section className="svo-proof" id="paraugs" aria-labelledby="svo-proof-title">
          <div className="svo-sec-head">
            <h2 id="svo-proof-title">{t.proof.title[lang]}</h2>
            <p>{t.proof.lead[lang]}</p>
          </div>
          <div className="svo-pair">
            <figure>
              <div className="svo-frame">
                <Screen name="draft" alt={t.proof.draftAlt[lang]} />
              </div>
              <figcaption>{t.proof.draft[lang]}</figcaption>
            </figure>
            <figure>
              <a
                className="svo-frame"
                href="https://meijuserviss.lv"
                target="_blank"
                rel="noreferrer"
                tabIndex={-1}
                aria-hidden="true"
                onClick={() => track('proof-open')}
              >
                <Screen name="now" alt="" />
              </a>
              <figcaption>
                {t.proof.now[lang]}{' '}
                <a
                  className="svo-addr"
                  href="https://meijuserviss.lv"
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => track('proof-open')}
                >
                  meijuserviss.lv
                  <span className="sr-only"> ({u.opensNew})</span>
                </a>
              </figcaption>
            </figure>
          </div>
        </section>

      <div
        ref={board}
        className="svo-board"
        data-active={lit !== null || undefined}
        data-lamp={lamp === 'on' || undefined}
      >
        {lamp === 'on' && (
          <Suspense fallback={null}>
            <ServiceLamp
              settings={tuning}
              board={board}
              lit={litEl}
              onFail={() => setLamp('failed')}
            />
          </Suspense>
        )}
        <ul
          className="svo-list"
          onPointerEnter={() => (pointerIn.current = true)}
          onPointerLeave={(e) => {
            pointerIn.current = false
            if (e.pointerType === 'mouse' && !e.currentTarget.contains(document.activeElement)) light(null)
          }}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node) && !pointerIn.current) light(null)
          }}
        >
          {rows.map((service, i) => {
            const id = `svo-${service.slug}`
            return (
              <Fragment key={service.slug}>
                {service === institutionOffers[0] && <li className="svo-group">{t.institutionsTitle[lang]}</li>}
                <li
                  ref={(el) => {
                    rowEls.current[i] = el
                  }}
                  className={rowClass(service)}
                  data-lit={lit === i || undefined}
                  onPointerEnter={(e) => e.pointerType === 'mouse' && light(i)}
                  onFocus={() => light(i)}
                >
                  <h2 className="svo-problem">
                    <a
                      href={service.href}
                      onClick={onLinkClick}
                      aria-describedby={`${id}-scope ${id}-price`}
                    >
                      {service.problem[lang]}
                    </a>
                  </h2>
                  <span className="svo-leader" aria-hidden="true" />
                  <Price price={service.cardPrice} lang={lang} id={`${id}-price`} />
                  <p className="svo-scope" id={`${id}-scope`}>
                    {service.scope[lang]}
                  </p>
                  <span className="svo-go" aria-hidden="true" />
                </li>
              </Fragment>
            )
          })}
        </ul>
      </div>

      <CostEstimate
        lang={lang}
        onChoose={(chosen) => {
          setChoice(chosen)
          track('sketch-cta', { where: 'estimate' })
        }}
      />

      <section ref={work} className="svo-work" id="darbi" aria-labelledby="svo-work-title">
        <div className="svo-sec-head">
          <h2 id="svo-work-title">{u.works}</h2>
          <p>{t.worksLead[lang]}</p>
        </div>

        <div className="svo-case svo-case-first">
          <div className="svo-case-text">
            <h3>{silva.title}</h3>
            <p className="svo-case-meta">
              {silva.label[lang]} · {silva.place.split(' · ')[0]} · <time dateTime="2026">2026</time>
            </p>
            <p className="svo-case-summary">{t.silvaSummary[lang]}</p>
            <table className="svo-metrics">
              <caption>{metrics.title[lang]}</caption>
              <thead>
                <tr>
                  <th scope="col">
                    <span className="sr-only">{metrics.metric[lang]}</span>
                  </th>
                  <th scope="col">bistro.lv</th>
                  <th scope="col">silva.protu.lv</th>
                </tr>
              </thead>
              <tbody>
                {metrics.rows
                  .filter((r) => r.label.en === 'Page weight' || r.label.en === 'All images')
                  .map((r) => (
                    <tr key={r.label.en}>
                      <th scope="row">{r.label[lang]}</th>
                      <td>{r.old}</td>
                      <td>{r.new}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
            <p className="svo-case-note">{silva.status[lang]}</p>
            <ul className="svo-case-links">
              {silvaWork && (
                <li>
                  <a href={silvaWork.href} onClick={onLinkClick}>
                    {silvaWork.cta[lang]}
                    <span className="sr-only">, {silva.title}</span>
                  </a>
                </li>
              )}
              <li>
                <a className="svo-addr" href="https://silva.protu.lv" target="_blank" rel="noreferrer">
                  silva.protu.lv
                  <span className="sr-only"> ({u.opensNew})</span>
                </a>
              </li>
            </ul>
          </div>

          <figure className="svo-case-media" data-device={device}>
            <div className="svo-frame">
              {workNear ? (
                <BeforeAfter
                  key={device}
                  before={shot('old', 'home', device)}
                  after={shot('new', 'home', device)}
                  beforeLabel={silva.before[lang]}
                  afterLabel={silva.after[lang]}
                  beforeAlt={`bistro.lv · ${lang === 'lv' ? 'sākumlapa' : 'home page'}`}
                  afterAlt={`silva.protu.lv · ${lang === 'lv' ? 'sākumlapa' : 'home page'}`}
                  sliderLabel={silva.sliderLabel[lang]}
                  device={device}
                  rest={phone ? 50 : 34}
                />
              ) : (
                <div className={`compare compare-${device}`} aria-hidden="true" />
              )}
            </div>
            <figcaption>{silva.compareHint[lang]}</figcaption>
          </figure>
        </div>

        {anda && (
          <div className="svo-case svo-case-second">
            <div className="svo-case-text">
              <h3>{anda.title}</h3>
              <p className="svo-case-meta">{t.andaLabel[lang]}</p>
              <p className="svo-case-summary">{anda.blurb[lang]}</p>
              <ul className="svo-case-links">
                <li>
                  <a href={anda.href} onClick={onLinkClick}>
                    {anda.cta[lang]}
                    <span className="sr-only">, {anda.title}</span>
                  </a>
                </li>
                <li>
                  <a className="svo-addr" href="https://anda.protu.lv" target="_blank" rel="noreferrer">
                    anda.protu.lv
                    <span className="sr-only"> ({u.opensNew})</span>
                  </a>
                </li>
              </ul>
            </div>
            <a className="svo-case-media svo-frame" href={anda.href} onClick={onLinkClick} tabIndex={-1} aria-hidden="true">
              {workNear ? (
                <img src={anda.image} alt="" width={1440} height={900} loading="lazy" decoding="async" />
              ) : (
                <span className="svo-img-wait" />
              )}
            </a>
          </div>
        )}

        <div className="svo-case svo-case-second svo-case-before">
          <div className="svo-case-text">
            <h3>{t.before.title}</h3>
            <p className="svo-case-meta">
              {t.before.label[lang]} · <time dateTime={t.before.year}>{t.before.year}</time>
            </p>
            <p className="svo-case-summary">{t.before.summary[lang]}</p>
            <ul className="svo-case-links">
              <li>
                <a href={VALDIS_URL}>
                  {t.before.cta[lang]}
                  <span className="sr-only">, Valdis Viška</span>
                </a>
              </li>
              <li>
                <a className="svo-addr" href={VALDIS_URL}>
                  valdis.protu.lv
                </a>
              </li>
            </ul>
          </div>
          <div className="svo-case-media svo-frame" aria-hidden="true">
            {workNear ? (
              <img src={t.before.image} alt="" width={900} height={600} loading="lazy" decoding="async" />
            ) : (
              <span className="svo-img-wait" />
            )}
          </div>
        </div>
      </section>

      <section className="svo-reply" aria-labelledby="svo-reply-title">
        <div className="svo-sec-head">
          <h2 id="svo-reply-title">{t.replyTitle[lang]}</h2>
          <p>{t.replyLead[lang]}</p>
        </div>
        <ol>
          {t.replySteps.map((step, i) => (
            <li key={step.title.en}>
              <span className="svo-reply-n" aria-hidden="true">
                {i + 1}
              </span>
              <h3>{step.title[lang]}</h3>
              <p>{step.body[lang]}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="svo-ways" aria-labelledby="svo-ways-title">
        <div className="svo-sec-head">
          <h2 id="svo-ways-title">{t.principlesTitle[lang]}</h2>
        </div>
        <ul>
          {t.principles.map((p) => (
            <li key={p.title.en}>
              <h3>{p.title[lang]}</h3>
              <p>{p.body[lang]}</p>
            </li>
          ))}
        </ul>
      </section>

      <SketchForm lang={lang} choice={choice} onDrop={() => setChoice(null)} />

      {LampTuner && lamp === 'on' && (
        <Suspense fallback={null}>
          <LampTuner value={tuning} onChange={setTuning} />
        </Suspense>
      )}
    </article>
  )
}

export default ServicesOverview

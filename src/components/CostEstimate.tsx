import { useState } from 'react'
import { DOMAIN_YEAR, services, servicesPage, type Plan } from '../data/services'
import type { Lang, Localized } from '../types'

const plan = (id: string): Plan => {
  const found = services.flatMap((s) => s.plans).find((p) => p.id === id)
  if (!found) throw new Error(`Unknown plan: ${id}`)
  return found
}

const builds = ['vienas-lapas', 'uznemuma', 'parcelsana'].map(plan)
const cares = ['pamata', 'plus'].map(plan)
const nameOf = (p: Plan) => p.requestName ?? p.name

/** The first year in numbers. The move is free with 12 months of Plus, as the move page says. */
function estimate(build: Plan, care: Plan) {
  const free = build.id === 'parcelsana' && care.id === 'plus'
  const once = free ? 0 : build.price.parts[0].amount
  const monthly = care.price.parts[0].amount
  const later = monthly * 12 + DOMAIN_YEAR
  return { free, once, monthly, later, first: once + later }
}

type OptionProps = { group: string; item: Plan; lang: Lang; price: string; checked: boolean; onPick: () => void }

function Option({ group, item, lang, price, checked, onPick }: OptionProps) {
  return (
    <label className="svo-opt">
      <input type="radio" name={group} value={item.id} checked={checked} onChange={onPick} />
      <span className="svo-opt-name">{nameOf(item)[lang]}</span>
      <span className="svo-opt-price">{price}</span>
      <span className="svo-opt-hint">{servicesPage.estimate.hints[item.id][lang]}</span>
    </label>
  )
}

/** Choose a site and its care on the left; the right side adds up the first year like a price list. */
function CostEstimate({ lang, onChoose }: { lang: Lang; onChoose: (choice: Localized) => void }) {
  const t = servicesPage.estimate
  const [build, setBuild] = useState(builds[0])
  const [care, setCare] = useState(cares[0])
  const sum = estimate(build, care)
  const from = { lv: 'no ', en: 'from ' }
  const month = { lv: '/mēn', en: '/month' }
  // Only the build price is a "from" price; without it the total is just approximate (the domain fee).
  const firstYear = (l: Lang) => `${sum.free ? '' : from[l]}~€${sum.first}`

  const words = (l: Lang) =>
    `${nameOf(build)[l]} + ${nameOf(care)[l]}, ${t.firstYear[l].toLowerCase()} ${firstYear(l)}`

  return (
    <section className="svo-est" id="tame" aria-labelledby="svo-est-title">
      <div className="svo-sec-head">
        <h2 id="svo-est-title">{t.title[lang]}</h2>
        <p>{t.lead[lang]}</p>
      </div>
      <div className="svo-est-grid">
        <div className="svo-est-pick">
          <fieldset>
            <legend>{t.what[lang]}</legend>
            {builds.map((b) => (
              <Option
                key={b.id}
                group="svo-build"
                item={b}
                lang={lang}
                price={`${from[lang]}€${b.price.parts[0].amount}`}
                checked={b === build}
                onPick={() => setBuild(b)}
              />
            ))}
          </fieldset>
          <fieldset>
            <legend>{t.care[lang]}</legend>
            {cares.map((c) => (
              <Option
                key={c.id}
                group="svo-care"
                item={c}
                lang={lang}
                price={`€${c.price.parts[0].amount}${month[lang]}`}
                checked={c === care}
                onPick={() => setCare(c)}
              />
            ))}
          </fieldset>
        </div>

        <div className="svo-bill">
          <dl>
            <div>
              <dt>
                {nameOf(build)[lang]} <small>{(sum.free ? t.withPlus : t.once)[lang]}</small>
              </dt>
              <dd>
                {!sum.free && <span>{from[lang]}</span>}€{sum.once}
              </dd>
            </div>
            <div>
              <dt>
                {nameOf(care)[lang]} <small>12 × €{sum.monthly}</small>
              </dt>
              <dd>€{sum.monthly * 12}</dd>
            </div>
            <div>
              <dt>
                {t.domain[lang]} <small>{t.domainNote[lang]}</small>
              </dt>
              <dd>~€{DOMAIN_YEAR}</dd>
            </div>
            <div className="svo-bill-total">
              <dt>{t.firstYear[lang]}</dt>
              <dd aria-live="polite">
                {!sum.free && <span>{from[lang]}</span>}~€{sum.first}
              </dd>
            </div>
            <div className="svo-bill-later">
              <dt>{t.later[lang]}</dt>
              <dd>~€{sum.later}</dd>
            </div>
          </dl>
          <a
            className="action action-primary"
            href="#contact"
            onClick={() => onChoose({ lv: words('lv'), en: words('en') })}
          >
            {t.cta[lang]}
          </a>
          <p className="svo-bill-note">{t.note[lang]}</p>
        </div>
      </div>
    </section>
  )
}

export default CostEstimate

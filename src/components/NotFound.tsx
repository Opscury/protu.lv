import { landingHref, landingHub } from '../data/landing'
import { SERVICES_PATH } from '../data/services'
import { onLinkClick } from '../router'
import { isPersonal } from '../site'
import type { Lang } from '../types'
import '../services.css'

const text = {
  lv: {
    title: 'Šādas lapas nav',
    lead: 'Varbūt adrese ir mainījusies vai tajā ir drukas kļūda. Te ir vietas, kur turpināt:',
    home: 'Sākumlapa',
    services: 'Pakalpojumi',
    calls: 'Atvērtie konkursi',
  },
  en: {
    title: 'This page does not exist',
    lead: 'The address may have changed or has a typo. Here is where to go on:',
    home: 'Home',
    services: 'Services',
    calls: 'Open calls (in Latvian)',
  },
}

/** Nezināma adrese. seo.ts tai dod noindex, lai meklētāji to neuzskata par sākumlapas kopiju. */
function NotFound({ lang }: { lang: Lang }) {
  const t = text[lang]
  return (
    <article className="svc">
      <header className="svc-head">
        <h1 className="svc-title">{t.title}</h1>
        <p className="svc-lead">{t.lead}</p>
      </header>
      <ul className="svc-list" style={{ paddingTop: '2rem' }}>
        <li>
          <a href="/" onClick={onLinkClick}>
            {t.home}
          </a>
        </li>
        {!isPersonal && (
          <>
            <li>
              <a href={SERVICES_PATH} onClick={onLinkClick}>
                {t.services}
              </a>
            </li>
            {/* /konkursi/ ir cita lietotne: parasta saite. */}
            <li>
              <a href="/konkursi/">{t.calls}</a>
            </li>
            {lang === 'lv' && landingHub && (
              <li>
                <a href={landingHref(landingHub.slug)} onClick={onLinkClick}>
                  {landingHub.h1}
                </a>
              </li>
            )}
          </>
        )}
      </ul>
    </article>
  )
}

export default NotFound

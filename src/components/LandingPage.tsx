import { builder, builderTry } from '../data/builder'
import { postHref, publishedPosts } from '../data/blog'
import { landingHref, landings, type Landing } from '../data/landing'
import { serviceHref, services } from '../data/services'
import { onLinkClick } from '../router'
import Markdown from './Markdown'
import '../services.css'
import '../blog.css'
import '../landing.css'

type Umami = { track: (event: string, data?: Record<string, string>) => void }

/** Klikšķis uz veidotāju: Umami notikums (kā blogā), lai redz, kura lapa atved reģistrācijas. */
function track(slug: string, where: string) {
  ;(window as Window & { umami?: Umami }).umami?.track('landing-cta', { page: slug, where })
}

const portfolio = services.find((s) => s.slug === 'portfolio')!

/** /portfolio-majaslapa/, /portfolio-fotografam/ …: atslēgvārdu lapa ar īstu saturu,
 *  piemēra lapu, bezmaksas plāna faktiem, konkursu saiti un veidotāja pogu. Tikai latviski. */
function LandingPage({ page }: { page: Landing }) {
  const t = builder
  const sample = page.sample
  const others = landings.filter((l) => l.slug !== page.slug && !l.hub)
  const hub = landings.find((l) => l.hub && l.slug !== page.slug)

  return (
    <article className="svc lnd">
      <header className="svc-head">
        <h1 className="svc-title">{page.h1}</h1>
        <p className="svc-lead">{page.lead}</p>
        <p className="lnd-go">
          {/* Veidotājs ir mans.protu.lv: parasta pāreja, ne SPA navigācija. */}
          <a className="action action-primary" href={builderTry(sample?.lookSlug, page.call)} onClick={() => track(page.slug, 'head')}>
            {t.tryCta.lv}
          </a>
          <span className="svc-from">Bez maksas, bez konta</span>
        </p>
      </header>

      {sample && (
        <figure className="lnd-sample">
          <img
            src={`/builder/${sample.id}-site.webp`}
            srcSet={`/builder/${sample.id}-site-960.webp 960w, /builder/${sample.id}-site.webp 1920w`}
            sizes="(max-width: 60rem) 100vw, 56rem"
            width={1920}
            height={1200}
            alt={sample.siteAlt.lv}
            decoding="async"
          />
          <figcaption>
            <span className="lnd-sample-addr">{sample.address}</span>
            <span>
              {t.sampleLook.lv}: {sample.look.lv}. {t.sampleNote.lv}{' '}
              {/* Piemēra lapa ir statiska mape public/piemeri/, ne React lapa: parasta saite. */}
              <a href={`/piemeri/${sample.id}/`}>{t.sampleOpenSite.lv}</a>
            </span>
          </figcaption>
        </figure>
      )}

      <div className="post-body lnd-body">
        <Markdown source={page.body} />
      </div>

      {page.hub && (
        <section className="lnd-more" aria-labelledby="lnd-fields">
          <h2 id="lnd-fields">Pēc jomas</h2>
          <ol className="blog-list">
            {others.map((l) => (
              <li key={l.slug} className="blog-item">
                <h3>
                  <a href={landingHref(l.slug)} onClick={onLinkClick}>
                    {l.h1}
                  </a>
                </h3>
                <p>{l.description}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="svc-section" aria-labelledby="lnd-free">
        <h2 id="lnd-free">{t.freeTitle.lv}</h2>
        <ul className="svc-checks">
          {t.free.map((f) => (
            <li key={f.en}>{f.lv}</li>
          ))}
        </ul>
      </section>

      <section className="svc-section" aria-labelledby="lnd-calls">
        <h2 id="lnd-calls">{t.callsTitle.lv}</h2>
        <div>
          <p className="lnd-text">{t.callsBody.lv}</p>
          {/* /konkursi/ ir cita lietotne (protu-admin): parasta saite bez onLinkClick. */}
          <p className="lnd-links">
            {page.calls && <a href={page.calls.href}>{page.calls.label}</a>}
            <a href="/konkursi/">Visi atvērtie konkursi</a>
          </p>
        </div>
      </section>

      <section className="svc-section" aria-labelledby="lnd-read">
        <h2 id="lnd-read">Lasi arī</h2>
        <ul className="svc-list">
          {publishedPosts.slice(0, 3).map((post) => (
            <li key={post.slug}>
              <a href={postHref(post.slug)} onClick={onLinkClick}>
                {post.title}
              </a>
            </li>
          ))}
          {hub && (
            <li>
              <a href={landingHref(hub.slug)} onClick={onLinkClick}>
                {hub.h1}
              </a>
            </li>
          )}
        </ul>
      </section>

      <aside className="post-cta" aria-labelledby="lnd-cta-title">
        <h2 id="lnd-cta-title">{t.endTitle.lv}</h2>
        <p>Ieliec darbus vienreiz, un tev būs lapa vards.protu.lv un PDF pieteikumiem.</p>
        <p>
          <a className="action action-primary" href={builderTry(sample?.lookSlug, page.call)} onClick={() => track(page.slug, 'end')}>
            {t.tryCta.lv}
          </a>
        </p>
        <p className="post-cta-secondary">
          <a href={serviceHref(portfolio.slug)} onClick={onLinkClick}>
            Gribi, lai lapu ar savu domēnu uztaisu es? {portfolio.name.lv}
          </a>
        </p>
      </aside>
    </article>
  )
}

export default LandingPage

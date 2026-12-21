import { useEffect, useState } from 'react'
import { DEMO_URL, prices } from '../data/maps'
import { SERVICES_PATH } from '../data/services'
import { onLinkClick } from '../router'
import '../services.css'
import '../maps.css'

function goToForm() {
  document.querySelector('#contact form')?.scrollIntoView({ block: 'start' })
  document.querySelector<HTMLInputElement>('#contact input[name="name"]')?.focus({ preventScroll: true })
}

function RequestButton({ children, plan }: { children: string; plan: string }) {
  return (
    <button
      type="button"
      className="action action-primary svc-cta"
      onClick={goToForm}
      data-umami-event="cta-kartes"
      data-umami-event-plan={plan}
    >
      {children}
    </button>
  )
}

/** Plats ekrāns: dzīva karte lapā. Telefonā: attēls un saite, lai nav ritināšanas ritināšanā. */
function Demo() {
  const [live, setLive] = useState(false)
  useEffect(() => {
    if (!matchMedia('(min-width: 60rem)').matches) return
    const start = () => setLive(true)
    if (document.readyState === 'complete') {
      const timer = setTimeout(start, 300)
      return () => clearTimeout(timer)
    }
    window.addEventListener('load', start, { once: true })
    return () => window.removeEventListener('load', start)
  }, [])
  return (
    <div className="map-frame">
      {live ? (
        <iframe src={DEMO_URL} title="Maršrutu plānotāja demonstrācija" allow="geolocation; clipboard-write" />
      ) : (
        <a href={DEMO_URL} tabIndex={-1} aria-hidden="true">
          <picture>
            <source media="(max-width: 40rem)" srcSet="/work/karte/telefons.webp" width={780} height={1040} />
            <img src="/work/karte/karte.webp" alt="" width={1440} height={810} decoding="async" />
          </picture>
        </a>
      )}
    </div>
  )
}

/** /interaktivas-kartes/: pirmajā skatā pati karte, ko var lietot; tad cena un tas, kas cenā ir. */
function MapsPage() {
  return (
    <article className="svc map-page">
      <header className="map-head">
        <h1>Interaktīva karte un maršrutu plānotājs tūrismam</h1>
        <p>
          Viesis jūsu mājaslapā izvēlas apskates vietas, saliek savu maršrutu un atver to telefonā.
          Izmēģiniet uz īstām vietām Preiļu, Līvānu un Augšdaugavas novadā.
        </p>
      </header>

      <Demo />
      <p className="map-under">
        <a className="action action-primary" href={DEMO_URL}>Atvērt karti pilnā ekrānā</a>
        <span>Demonstrācija, nav oficiāla tūrisma vietne. Vietas un ceļi ir no OpenStreetMap.</span>
      </p>

      <section className="svc-section" id="cena" aria-labelledby="map-price">
        <h2 id="map-price">Cena</h2>
        <div>
          <ul className="svc-plans">
            <li className="svc-plan">
              <h3>Interaktīva karte</h3>
              <p className="svc-plan-solves">Viesis redz, kas ir apkārt, un atrod kontaktus.</p>
              <p className="svc-price">
                <span className="svc-price-small">no </span>
                <span className="svc-price-amount">€{prices.map}</span>
              </p>
              <ul className="svc-checks svc-checks-tight">
                <li>Jūsu objekti kartē ar foto, aprakstu, kontaktiem un darba laiku</li>
                <li>Filtri pēc kategorijas un novada, meklēšana</li>
                <li>Latviski un angliski, ērti telefonā</li>
                <li>Kods, ar ko karti ielikt jūsu esošajā mājaslapā</li>
              </ul>
              <RequestButton plan="karte">Pieteikt karti</RequestButton>
            </li>
            <li className="svc-plan">
              <h3>Karte ar maršrutu plānotāju</h3>
              <p className="svc-plan-solves">Viesis saliek savu dienu un aizbrauc. Tāda ir demonstrācija.</p>
              <p className="svc-price">
                <span className="svc-price-small">no </span>
                <span className="svc-price-amount">€{prices.planner}</span>
              </p>
              <ul className="svc-checks svc-checks-tight">
                <li>Viss, kas interaktīvajā kartē</li>
                <li>Maršruts ar 2–15 pieturām, ko pārkārto ar vilkšanu</li>
                <li>Īstais ceļš, kilometri un laiks ar auto, velo un kājām</li>
                <li>Poga, kas atrod ātrāko pieturu secību</li>
                <li>Saite, Google Maps un drukas lapa ar QR kodu</li>
                <li>Gatavi maršruti, ko sastādāt jūs</li>
                <li>Darbinieku panelis, kurā objektus un maršrutus maināt paši</li>
              </ul>
              <RequestButton plan="planotajs">Pieteikt plānotāju</RequestButton>
            </li>
          </ul>
          <p className="svc-cta-note">
            Precīzu cenu pasaku pirms darba, kad zinu objektu skaitu. Cenu paceļ kopīga datubāze vairākiem novadiem,
            datu pārnešana no vecās lapas, apmācība klātienē un garantijas laiks.
          </p>
        </div>
      </section>

      <section className="svc-section" aria-labelledby="map-embed">
        <h2 id="map-embed">Mājaslapa paliek tā pati</h2>
        <div className="map-embed">
          <p>
            Karte ir atsevišķa lapa, ko jūsu vietnē ieliek ar vienu koda rindu. Ja vietņu ir vairākas, katra var rādīt
            savu novadu, bet objekti glabājas vienuviet. Šī rinda rāda tikai Līvānu novadu:
          </p>
          <pre tabIndex={0}><code>{`<iframe src="${DEMO_URL}?novads=livani"
  width="100%" height="700"></iframe>`}</code></pre>
          <p><a href={`${DEMO_URL}?novads=livani`}>Apskatīt Līvānu novada karti</a></p>
        </div>
      </section>

      <section className="svc-section" aria-labelledby="map-faq">
        <h2 id="map-faq">Jautājumi</h2>
        <div className="svc-faq">
          <details>
            <summary>Vai par karti būs jāmaksā katru mēnesi?</summary>
            <p>
              Par kartes skatījumiem nē. Demonstrācija nelieto Google Maps vai citu maksas karšu pakalpojumu: karte ir no
              OpenStreetMap un stāv uz tā paša servera. Jāmaksā ir par serveri un domēnu, kā jebkurai mājaslapai.
            </p>
          </details>
          <details>
            <summary>Vai to var ielikt mūsu esošajā mājaslapā?</summary>
            <p>
              Jā, ja lapā var ievietot iframe kodu. Pirms darba to pārbaudu tieši jūsu vietnē. Ja objekti jau ir
              mājaslapā, paskatos, vai tos var paņemt no turienes, lai nav jāievada divreiz.
            </p>
          </details>
          <details>
            <summary>Kas pievieno un labo objektus?</summary>
            <p>
              Plānotājam ir darbinieku panelis: nosaukums, kategorija, apraksts, foto, kontakti, vieta kartē. Demonstrācijā
              paneļa nav, tajā redzama tikai viesa puse.
            </p>
          </details>
          <details>
            <summary>Kam pieder kods un dati?</summary>
            <p>
              Jums. Pēc darba nododu pirmkodu un datus, un karti var likt uz jūsu servera. OpenStreetMap dati ir bez maksas,
              kartē tikai jāatstāj norāde uz to autoriem.
            </p>
          </details>
          <details>
            <summary>Cik ilgi tas prasa?</summary>
            <p>Plānotājam ar darbinieku paneli rēķinos ar 8–10 nedēļām. Vienkāršai kartei vajag mazāk.</p>
          </details>
          <details>
            <summary>Vai esat jau taisījis karti tūrisma centram?</summary>
            <p>
              Vēl ne. Tāpēc uztaisīju strādājošu demonstrāciju, ko varat pārbaudīt pirms rakstāt. Citi mani darbi ir
              pakalpojumu lapā.
            </p>
          </details>
        </div>
      </section>

      <nav className="svc-foot" aria-label="Pakalpojumi">
        <a className="case-back" href={SERVICES_PATH} onClick={onLinkClick}>Visi pakalpojumi</a>
      </nav>
    </article>
  )
}

export default MapsPage

import { useState } from 'react'
import { defaults, payback, prices, SAMPLE_URL, sources } from '../data/guesthouse'
import { SERVICES_PATH } from '../data/services'
import { onLinkClick } from '../router'
import '../services.css'
import '../guesthouse.css'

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
      data-umami-event="cta-viesu-namam"
      data-umami-event-plan={plan}
    >
      {children}
    </button>
  )
}

const euro = (n: number) => `€${n.toLocaleString('lv-LV', { maximumFractionDigits: 2 })}`
const toNumber = (s: string) => Number(s.replace(',', '.'))
/** Aiz «pēc»: 21 nakts, 77 naktīm. */
const afterNights = (n: number) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'nakts' : 'naktīm'}`

/** /majaslapa-viesu-namam/: pirmajā skatā saimnieka paša rēķins (nakts cena × komisija), tad paraugs un cena. */
function GuesthousePage() {
  const [night, setNight] = useState(String(defaults.night))
  const [percent, setPercent] = useState(String(defaults.percent))
  const result = payback(toNumber(night), toNumber(percent))

  return (
    <article className="svc gst">
      <header className="gst-head">
        <h1 className="gst-title">Mājaslapa viesu namam ar tiešo rezervāciju</h1>
        <div className="gst-sum" role="group" aria-label="Komisijas aprēķins">
          <p>
            Nakts maksā{' '}
            <span className="gst-field">
              €<input inputMode="decimal" size={3} maxLength={4} aria-label="Nakts cena eiro" value={night} onChange={(e) => setNight(e.target.value)} />
            </span>
            , portāls paņem{' '}
            <span className="gst-field">
              <input inputMode="decimal" size={2} maxLength={4} aria-label="Komisija procentos" value={percent} onChange={(e) => setPercent(e.target.value)} />%
            </span>
            .
          </p>
          <p className="gst-result" aria-live="polite">
            {result ? (
              <>
                Tas ir <strong>{euro(result.perNight)}</strong> no katras nakts. Lapa par €{prices.request} atmaksājas
                pēc <strong>{afterNights(result.nights)}</strong>, ko viesi rezervē pie jums tieši.
              </>
            ) : (
              <>Ierakstiet savu nakts cenu un komisiju, un redzēsiet, kad lapa atmaksājas.</>
            )}
          </p>
        </div>
        <p className="gst-note">
          Ierakstiet savus skaitļus: precīzais procents ir jūsu līgumā.{' '}
          <a href={sources.booking}>Booking.com raksta</a>, ka tas atkarīgs no valsts un vietas; rezervāciju programma
          Hospitable par vidējo <a href={sources.bookingAverage}>min 15 %</a>. Airbnb vienas maksas shēmā vairums saimnieku{' '}
          <a href={sources.airbnb}>maksā 15,5 %</a>.
          {result && <> Uzturēšana ir no €{prices.care} mēnesī: gadā to sedz vēl {result.careNights} {result.careNights % 10 === 1 && result.careNights % 100 !== 11 ? 'tieša nakts' : 'tiešas naktis'}.</>}
        </p>
      </header>

      <section className="gst-sample" aria-labelledby="gst-sample">
        <div className="gst-sample-text">
          <h2 id="gst-sample">Izmēģiniet kā viesis</h2>
          <p>
            «Ceriņkrasti» ir izdomāts viesu nams, bet lapa strādā. Izvēlieties istabu un datumus, nosūtiet pieprasījumu
            un redzēsiet e-pastu, kādu saņemtu saimnieks. Nekas nekur netiek nosūtīts.
          </p>
          <p>
            <a className="action action-primary" href={SAMPLE_URL}>Atvērt paraugu</a>
          </p>
        </div>
        <a className="gst-shot gst-shot-home" href={SAMPLE_URL} tabIndex={-1} aria-hidden="true">
          <img src="/work/viesunams/home.webp" alt="" width={1440} height={900} decoding="async" />
        </a>
        <a className="gst-shot gst-shot-dates" href={SAMPLE_URL} tabIndex={-1} aria-hidden="true">
          <img src="/work/viesunams/datumi.webp" alt="" width={780} height={1040} loading="lazy" decoding="async" />
        </a>
      </section>

      <section className="svc-section" id="cena" aria-labelledby="gst-price">
        <h2 id="gst-price">Cena</h2>
        <div>
          <ul className="svc-plans">
            <li className="svc-plan">
              <h3>Lapa ar pieprasījumu</h3>
              <p className="svc-plan-solves">Viesis redz cenu un raksta jums, nevis portālam.</p>
              <p className="svc-price"><span className="svc-price-amount">€{prices.request}</span></p>
              <ul className="svc-checks svc-checks-tight">
                <li>Līdz 6 istabām vai mājiņām ar foto un aprakstu</li>
                <li>Darbdienu, nedēļas nogales un sezonas cenas</li>
                <li>Viesis izvēlas datumus un uzreiz redz kopsummu</li>
                <li>Papildu pakalpojumi, piemēram, brokastis vai pirts</li>
                <li>Pieprasījums pienāk jūsu e-pastā</li>
                <li>Latviski un angliski, ērti telefonā, uz jūsu domēna</li>
              </ul>
              <RequestButton plan="pieprasijums">Pieteikt lapu</RequestButton>
            </li>
            <li className="svc-plan">
              <h3>Lapa ar kalendāru</h3>
              <p className="svc-plan-solves">Viesis redz, kas ir brīvs. Tāda ir parauga lapa.</p>
              <p className="svc-price"><span className="svc-price-amount">€{prices.sync}</span></p>
              <ul className="svc-checks svc-checks-tight">
                <li>Viss, kas lapā ar pieprasījumu</li>
                <li>Brīvo datumu kalendārs katrai istabai</li>
                <li>Booking.com un Airbnb aizņemtie datumi lapā aizveras paši</li>
                <li>Jūsu tiešās rezervācijas aizver datumus portālos</li>
                <li>Tuvākās brīvās nedēļas nogales jau pirmajā skatā</li>
              </ul>
              <RequestButton plan="kalendars">Pieteikt lapu ar kalendāru</RequestButton>
            </li>
          </ul>
          <p className="svc-cta-note">
            Hostings un uzturēšana no €{prices.care} mēnesī. Lapai ar kalendāru tā ir vajadzīga, jo portālu kalendārus
            nolasa mans serveris. Uzturēšanā bez piemaksas būs arī <a href="https://viesi.protu.lv/">Viesu lapa</a>{' '}
            ārzemnieku deklarācijām, tiklīdz atvēršu tās kontus. Domēns ir uz jūsu vārda, .lv maksā aptuveni €15 gadā.
          </p>
        </div>
      </section>

      <section className="svc-section" aria-labelledby="gst-sync">
        <h2 id="gst-sync">Kā nesanāk divi viesi vienā istabā</h2>
        <ol className="svc-steps">
          <li>
            <h3>No portāliem uz lapu</h3>
            <p>Booking.com un Airbnb katrai istabai dod kalendāra saiti (iCal). Lapa tās nolasa ik pēc 30 minūtēm.</p>
          </li>
          <li>
            <h3>No lapas uz portāliem</h3>
            <p>
              Tiešo viesi ierakstāt savā Google kalendārā, un portāli to paņem no lapas saites. Airbnb to pārlasa{' '}
              <a href="https://www.airbnb.com/help/article/1295">ik pēc 3 stundām</a>.
            </p>
          </li>
          <li>
            <h3>Jūs apstiprināt</h3>
            <p>Tā kā portāli datumus pārņem ar aizkavi, viesis sūta pieprasījumu un pēdējais vārds ir jums.</p>
          </li>
        </ol>
      </section>

      <section className="svc-section" aria-labelledby="gst-faq">
        <h2 id="gst-faq">Jautājumi</h2>
        <div className="svc-faq">
          <details>
            <summary>Vai man jāatsakās no Booking.com?</summary>
            <p>
              Nē. Portāls atved viesus, kuri jūs vēl nezina. Lapa ir tiem, kuri jūs jau atraduši: atgriežas, dabūjuši
              ieteikumu vai ierakstījuši jūsu nosaukumu Google.
            </p>
          </details>
          <details>
            <summary>Cik viesu rezervēs tieši?</summary>
            <p>
              To nevaru apsolīt. Tas atkarīgs no tā, cik cilvēku jūs meklē pēc nosaukuma un vai atgriežas. Tāpēc aprēķinā
              augšā ir nakšu skaits, nevis solījums.
            </p>
          </details>
          <details>
            <summary>Vai viesis var uzreiz samaksāt lapā?</summary>
            <p>Šajos komplektos nē. Viesis sūta pieprasījumu, un par samaksu vienojaties paši: uz vietas vai ar pārskaitījumu.</p>
          </details>
          <details>
            <summary>Kas vajadzīgs no manis?</summary>
            <p>
              Fotogrāfijas, istabu saraksts, cenas un tas, ko viesi jums visbiežāk jautā. Tekstus latviski un angliski
              uzrakstu es, jūs tos izlasāt un palabojat.
            </p>
          </details>
          <details>
            <summary>Kā mainīt cenas vēlāk?</summary>
            <p>Sezonas cenas ieliekam uzreiz visam gadam. Kad kaut kas mainās, atrakstiet man: neliels labojums maksā €{prices.edit}.</p>
          </details>
          <details>
            <summary>Ko darīt ar ārzemnieku deklarācijām?</summary>
            <p>
              Ārzemniekiem tās jāaizpilda arī tad, ja rezervē tieši. Tam taisu{' '}
              <a href="https://viesi.protu.lv/">Viesu lapu</a>: viesis ziņas aizpilda telefonā, un jūs tās salīdzināt ar
              pasi. Uzturēšanas klientiem tā būs bez piemaksas. Konti vēl nav atvērti, jo gribu Ekonomikas ministrijas
              atbildi par parakstu telefonā. Līdz tam tur varat izdrukāt{' '}
              <a href="https://viesi.protu.lv/veidlapa/">veidlapu ar savas mītnes datiem</a>.
            </p>
          </details>
          <details>
            <summary>Vai esat jau taisījis lapu viesu namam?</summary>
            <p>Vēl ne. Tāpēc uztaisīju strādājošu paraugu, ko varat izmēģināt pirms rakstāt. Citi mani darbi ir pakalpojumu lapā.</p>
          </details>
        </div>
      </section>

      <nav className="svc-foot" aria-label="Pakalpojumi">
        <a className="case-back" href={SERVICES_PATH} onClick={onLinkClick}>Visi pakalpojumi</a>
      </nav>
    </article>
  )
}

export default GuesthousePage

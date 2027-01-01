import { type FormEvent, useState } from 'react'
import { domainOf, prices, RECHECK_DAYS, searchUrl } from '../data/hacked'
import { SERVICES_PATH, serviceHref } from '../data/services'
import { onLinkClick } from '../router'
import '../services.css'
import '../hacked.css'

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
      data-umami-event="cta-uzlauzta"
      data-umami-event-plan={plan}
    >
      {children}
    </button>
  )
}

/** /uzlauzta-majaslapa/: pirmajā skatā lasītājs pats pārbauda savu domēnu Google, tad cena un darba gaita. */
function HackedPage() {
  const [value, setValue] = useState('')
  const [invalid, setInvalid] = useState(false)

  function check(event: FormEvent) {
    event.preventDefault()
    const domain = domainOf(value)
    setInvalid(!domain)
    if (domain) window.open(searchUrl(domain), '_blank', 'noopener')
  }

  return (
    <article className="svc hck">
      <header className="hck-head">
        <h1 className="hck-title">Vai jūsu mājaslapā ir sveši kazino raksti?</h1>
        <p className="hck-lead">
          Uzlauztā WordPress lapā tādu var būt tūkstošiem, bet sākumlapa izskatās kā vienmēr. Ierakstiet savu adresi, un
          Google parādīs, ko tas jūsu lapā ir atradis.
        </p>

        <form className="hck-check" onSubmit={check} noValidate>
          <label className="sr-only" htmlFor="hck-domain">Jūsu mājaslapas adrese</label>
          <input
            id="hck-domain"
            value={value}
            onChange={(e) => { setValue(e.target.value); setInvalid(false) }}
            placeholder="jusufirma.lv"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={invalid}
            aria-describedby="hck-hint"
          />
          <button type="submit" className="action action-primary" data-umami-event="uzlauzta-parbaude">
            Pārbaudīt Google
          </button>
        </form>
        <p className="hck-hint" id="hck-hint" aria-live="polite">
          {invalid
            ? 'Ierakstiet adresi ar galotni, piemēram, jusufirma.lv.'
            : 'Atvērsies Google meklēšana jaunā cilnē. Ja tur nekā nav, tas vēl nepierāda, ka lapa ir tīra.'}
        </p>
      </header>

      <section className="svc-section" id="cena" aria-labelledby="hck-price">
        <h2 id="hck-price">Cena</h2>
        <div>
          <ul className="svc-plans">
            <li className="svc-plan">
              <h3>Tīrīšana</h3>
              <p className="svc-plan-solves">Parastai uzņēmuma lapai ar WordPress.</p>
              <p className="svc-price"><span className="svc-price-amount">€{prices.cleanup}</span></p>
              <ul className="svc-checks svc-checks-tight">
                <li>Pilna kopija, pirms kaut ko aiztieku</li>
                <li>Svešie raksti, faili un lietotāji izdzēsti</li>
                <li>WordPress, tēma un spraudņi atjaunināti</li>
                <li>Paroles un drošības atslēgas nomainītas</li>
                <li>Google saņem ziņu, ka svešo rakstu vairs nav</li>
                <li>Īsa atskaite: ko atradu un ko izdarīju</li>
                <li>Ja {RECHECK_DAYS} dienu laikā sveši raksti atgriežas, iztīru vēlreiz bez maksas</li>
              </ul>
              <RequestButton plan="tirisana">Pieteikt tīrīšanu</RequestButton>
            </li>
            <li className="svc-plan">
              <h3>Uzturēšana pēc tam</h3>
              <p className="svc-plan-solves">Pēc izvēles, lai tas neatkārtojas.</p>
              <p className="svc-price">
                <span className="svc-price-amount">€{prices.care}</span>
                <span className="svc-price-small">/mēn</span>
              </p>
              <ul className="svc-checks svc-checks-tight">
                <li>WordPress un spraudņu atjauninājumi katru mēnesi, steidzamie uzreiz</li>
                <li>Kopija pirms katras atjaunināšanas un reizi nedēļā, glabāta ārpus jūsu servera</li>
                <li>Pārbaude, vai nav svešu rakstu, failu un lietotāju</li>
                <li>Uzraudzība: uzzinu, ja lapa neatveras</li>
              </ul>
              <RequestButton plan="uzturesana">Pieteikt uzturēšanu</RequestButton>
            </li>
          </ul>
          <p className="svc-cta-note">
            Interneta veikalam vai ja uz viena servera ir vairākas lapas, tīrīšana ir no €{prices.shop}. Vispirms lapu
            apskatu bez maksas un nosaucu galīgo summu. Maksājat pēc darba, kad lapu esat pārbaudījuši. Serveris un
            domēns paliek tur, kur tie ir tagad.
          </p>
        </div>
      </section>

      <section className="svc-section" aria-labelledby="hck-steps">
        <h2 id="hck-steps">Kā tas notiek</h2>
        <ol className="svc-steps">
          <li>
            <h3>Apskatu</h3>
            <p>Atsūtāt adresi. Atbildu ar svešo rakstu sarakstu un cenu.</p>
          </li>
          <li>
            <h3>Dodat piekļuvi</h3>
            <p>Vajag WordPress administratoru un hostinga paneli. Uzrakstīšu, kā to iedot droši, paroli e-pastā nesūtot.</p>
          </li>
          <li>
            <h3>Iztīru</h3>
            <p>Vispirms uztaisu kopiju. Jūsu teksti un bildes paliek, pazūd tikai svešais.</p>
          </li>
          <li>
            <h3>Pārbaudām</h3>
            <p>Jūs apskatāt lapu, es atsūtu atskaiti. Pēc nedēļas pārbaudu vēlreiz.</p>
          </li>
        </ol>
      </section>

      <section className="svc-section" aria-labelledby="hck-now">
        <h2 id="hck-now">Ko darīt jau tagad</h2>
        <div>
          <ul className="svc-list">
            <li>Ja lapu jums kāds uztur, vispirms rakstiet viņam. Iespējams, tas ir iekļauts jūsu līgumā.</li>
            <li>Nomainiet WordPress, hostinga un e-pasta paroles no datora, kurā nav vīrusu.</li>
            <li>Rakstus paši vēl nedzēsiet: pēc to datumiem un autora var saprast, kad un kā kāds ticis iekšā.</li>
            <li>Palūdziet hostingam saglabāt servera žurnālus un vecākās rezerves kopijas. Tās pēc laika izdzēšas.</li>
          </ul>
        </div>
      </section>

      <section className="svc-section" aria-labelledby="hck-honest">
        <h2 id="hck-honest">Ko nevaru apsolīt</h2>
        <div className="hck-text">
          <p>
            Google svešos rakstus aizmirst pamazām, arī pēc tam, kad to vairs nav. Tas var ilgt vairākas nedēļas, un šo
            laiku nosaka Google.
          </p>
          <p>
            Ne vienmēr var pierādīt, pa kuru caurumu tika iekšā, jo servera žurnāli bieži jau ir izdzēsti. Tad aizveru
            visus, ko atrodu, un atskaitē to tā arī uzrakstu.
          </p>
          <p>
            Kā atsevišķs pakalpojums tīrīšana man ir jauna. Tāpēc summu zināt pirms darba un maksājat tikai pēc tā.
          </p>
        </div>
      </section>

      <section className="svc-section" aria-labelledby="hck-faq">
        <h2 id="hck-faq">Jautājumi</h2>
        <div className="svc-faq">
          <details>
            <summary>Vai nepietiek ar rakstu izdzēšanu?</summary>
            <p>
              Parasti ne. Ja paliek svešs lietotājs, paslēpts fails vai vecs spraudnis ar caurumu, raksti pēc laika ir
              atpakaļ. Tāpēc dzēšana ir tikai daļa darba.
            </p>
          </details>
          <details>
            <summary>Vai lapa tīrīšanas laikā nestrādās?</summary>
            <p>Lielāko daļu laika strādās. Ja to uz brīdi jāizslēdz, pirms tam vienojamies, kad tas jums netraucē.</p>
          </details>
          <details>
            <summary>Cik ilgi tas prasa?</summary>
            <p>Parastai lapai rēķinos ar 1–3 darbdienām no brīža, kad man ir piekļuve.</p>
          </details>
          <details>
            <summary>Kad labāk taisīt jaunu lapu?</summary>
            <p>
              Ja lapa ir veca, tēmu vairs neviens neatjaunina un saturu tāpat gribat mainīt. Tad tīrīt nav jēgas. Jauna{' '}
              <a href={serviceHref('majaslapa')} onClick={onLinkClick}>vienas lapas mājaslapa maksā no €400</a>, un
              sākumlapas skici uztaisu bez maksas.
            </p>
          </details>
          <details>
            <summary>Vai mani klientu dati ir nopludināti?</summary>
            <p>
              To uzreiz pateikt nevar. Ja lapā ir pasūtījumi, rezervācijas vai pieteikumu formas, pasakiet to jau pirmajā
              vēstulē. Atskaitē uzrakstīšu, kādi dati lapā bija un vai redzu, ka kāds tiem ticis klāt.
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

export default HackedPage

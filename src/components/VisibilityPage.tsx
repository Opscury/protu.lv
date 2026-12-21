import { useState } from 'react'
import { SERVICES_PATH } from '../data/services'
import { chatgptUrl, findCheck, googleAiUrl, prices, question, towns, trades } from '../data/visibility'
import { onLinkClick } from '../router'
import '../services.css'
import '../visibility.css'

const places = (n: number) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'vietu' : 'vietas'}`
const date = (iso: string) => iso.split('-').reverse().map(Number).join('.') + '.'

function goToForm() {
  document.querySelector('#contact form')?.scrollIntoView({ block: 'start' })
  document.querySelector<HTMLInputElement>('#contact input[name="name"]')?.focus({ preventScroll: true })
}

function RequestButton({ children }: { children: string }) {
  return (
    <button type="button" className="action action-primary" onClick={goToForm} data-umami-event="cta-mi-redzamiba">
      {children}
    </button>
  )
}

/** /mi-redzamiba/: lapas virsraksts ir pats jautājums, ko klients uzdod MI. Lasītājs ieliek savu nozari
 *  un pilsētu, redz manu mērījumu (ja tāds ir) un var to pašu jautājumu atvērt pats. */
function VisibilityPage() {
  const [trade, setTrade] = useState(trades[0].id)
  const [town, setTown] = useState(towns[0].id)
  const acc = trades.find((t) => t.id === trade)!.acc
  const loc = towns.find((t) => t.id === town)!.loc
  const q = question(acc, loc)
  const check = findCheck(trade, town)

  return (
    <article className="svc vis">
      <header className="vis-head">
        <h1 className="vis-title">Vai MI iesaka jūs?</h1>
        <p className="vis-lead">
          Klients atver ChatGPT vai Google un prasa ieteikumu. Atbildē ir daži nosaukumi. Izvēlieties savu
          nozari un pilsētu un pārbaudiet, vai starp tiem esat arī jūs.
        </p>

        <div className="vis-ask" role="group" aria-label="Jautājums, ko uzdod klients">
          <span>Iesaki labu</span>{' '}
          <select aria-label="Nozare" value={trade} onChange={(e) => setTrade(e.target.value)}>
            {trades.map((t) => <option key={t.id} value={t.id}>{t.acc}</option>)}
          </select>{' '}
          <select aria-label="Pilsēta" value={town} onChange={(e) => setTown(e.target.value)}>
            {towns.map((t) => <option key={t.id} value={t.id}>{t.loc}</option>)}
          </select>
        </div>

        <p className="vis-result" aria-live="polite">
          {check ? (
            <>
              Es to pajautāju {date(check.date)} ChatGPT nosauca <strong>{places(check.chatgpt)}</strong>, Google MI{' '}
              <strong>{places(check.google)}</strong>. Abi nosauca <strong>{check.both}</strong>. Pārējos klients
              šajās atbildēs neredzēja.
            </>
          ) : (
            <>Šo jautājumu vēl neesmu pārbaudījis. Atveriet to paši, tas aizņem minūti.</>
          )}
        </p>

        <p className="vis-open">
          <a className="action" href={chatgptUrl(q)} target="_blank" rel="noreferrer">Pajautāt ChatGPT</a>
          <a className="action" href={googleAiUrl(q)} target="_blank" rel="noreferrer">Pajautāt Google MI</a>
        </p>
      </header>

      <section className="svc-section" aria-labelledby="vis-free">
        <h2 id="vis-free">Pārbaude bez maksas</h2>
        <div>
          <p className="vis-text">
            Uzrakstiet uzņēmuma nosaukumu un pilsētu. Es uzdošu 8 jautājumus, kādus uzdotu jūsu klients, gan ChatGPT,
            gan Google MI, un atsūtīšu vienu lapu:
          </p>
          <ul className="svc-checks">
            <li>kurās atbildēs jūs esat un kurā vietā</li>
            <li>kurus uzņēmumus iesaka jūsu vietā</li>
            <li>kas par jums atrodams nepareizi vai nav atrodams vispār</li>
            <li>ko sakārtot vispirms, arī ja to darīsiet paši</li>
          </ul>
          <p className="vis-cta"><RequestButton>Pieteikt pārbaudi</RequestButton></p>
        </div>
      </section>

      <section className="svc-section" aria-labelledby="vis-what">
        <h2 id="vis-what">Ko es sakārtoju</h2>
        <div>
          <p className="vis-text">
            MI atbildes par vietējiem uzņēmumiem lielā mērā balstās uz to, kas jau ir internetā: Google uzņēmuma
            profilu, atsauksmēm, katalogiem un mājaslapu. Tāpēc strādāju ar tiem.
          </p>
          <ul className="svc-list">
            <li>Google uzņēmuma profils: kategorijas, pakalpojumi, darba laiks, apraksts, saite uz lapu</li>
            <li>Vienāds nosaukums, adrese un tālrunis katalogos un kartēs</li>
            <li>Mājaslapā skaidri pateikts, ko darāt, kur un cik tas maksā</li>
            <li>Dati, ko meklētāji un MI nolasa no lapas bez minēšanas (schema.org)</li>
            <li>Vienkāršs veids, kā palūgt atsauksmi katram klientam</li>
          </ul>
        </div>
      </section>

      <section className="svc-section" id="cena" aria-labelledby="vis-price">
        <h2 id="vis-price">Cena</h2>
        <dl className="vis-prices">
          <div>
            <dt>Pārbaude</dt>
            <dd className="vis-amount">€0</dd>
            <dd>8 jautājumi, divi MI rīki, viena lapa ar rezultātu.</dd>
          </div>
          <div>
            <dt>Sakārtošana</dt>
            <dd className="vis-amount">€{prices.setup}</dd>
            <dd>Vienreiz. Pēc mēneša uzdodu tos pašus jautājumus un parādu, kas mainījies.</dd>
          </div>
          <div>
            <dt>Mērījums katru mēnesi</dt>
            <dd className="vis-amount">€{prices.monthly}<small>/mēn</small></dd>
            <dd>Pēc izvēles. Tie paši jautājumi, īsa atskaite, profils un katalogi paliek kārtībā.</dd>
          </div>
        </dl>
      </section>

      <section className="svc-section" aria-labelledby="vis-honest">
        <h2 id="vis-honest">Ko nevaru apsolīt</h2>
        <div className="vis-text">
          <p>
            Vietu MI atbildē nevar garantēt neviens, arī es ne. Atbildes mainās no reizes uz reizi, tāpēc katru
            jautājumu uzdodu vairākkārt un rādu, cik reižu jūs nosauca.
          </p>
          <p>
            Šis man ir jauns pakalpojums. Pirmo mērījumu «pirms un pēc» šobrīd taisu savas ģimenes autoservisam
            Jelgavā, un rezultāta vēl nav.
          </p>
        </div>
      </section>

      <nav className="svc-foot" aria-label="Pakalpojumi">
        <a className="case-back" href={SERVICES_PATH} onClick={onLinkClick}>Visi pakalpojumi</a>
      </nav>
    </article>
  )
}

export default VisibilityPage

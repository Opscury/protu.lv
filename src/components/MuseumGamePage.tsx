import { EDITOR_URL, prices, SAMPLE_URL } from '../data/museumGame'
import { SERVICES_PATH } from '../data/services'
import { onLinkClick } from '../router'
import '../services.css'
import '../museum.css'

function goToForm() {
  document.querySelector('#contact form')?.scrollIntoView({ block: 'start' })
  document.querySelector<HTMLInputElement>('#contact input[name="name"]')?.focus({ preventScroll: true })
}

function RequestButton({ children }: { children: string }) {
  return (
    <button type="button" className="action action-primary" onClick={goToForm} data-umami-event="cta-speles-muzejiem">
      {children}
    </button>
  )
}

/** /speles-muzejiem/: pirmajā skatā pati spēle. Datorā to atver tāpat kā apmeklētājs muzejā, ar QR kodu;
 *  telefonā ar pogu. */
function MuseumGamePage() {
  return (
    <article className="svc mus">
      <header className="mus-head">
        <div className="mus-text">
          <h1 className="mus-title">Muzeja darba lapa kļūst par spēli telefonā</h1>
          <p className="mus-lead">
            Apmeklētājs noskenē QR kodu pie ieejas un spēlē pārlūkā. Nekas nav jāinstalē, nav jāreģistrējas, un pēc
            ielādes spēle iet arī bez interneta.
          </p>
          <div className="mus-try">
            <img src="/work/spele/qr.svg" alt="QR kods, kas atver parauga spēli" width={148} height={148} />
            <div>
              <p>
                <span className="mus-desk">Noskenējiet ar telefonu un izspēlējiet paraugu. </span>
                Paraugs ir par Jelgavu un aizņem ap 10 minūtēm.
              </p>
              <a className="action action-primary" href={SAMPLE_URL} data-umami-event="spele-paraugs">Spēlēt paraugu</a>
            </div>
          </div>
        </div>
        <a className="mus-phones" href={SAMPLE_URL} tabIndex={-1} aria-hidden="true">
          <img src="/work/spele/karte.webp" alt="" width={750} height={1500} decoding="async" />
          <img src="/work/spele/uzdevums.webp" alt="" width={750} height={1500} decoding="async" />
        </a>
      </header>

      <section className="svc-section" aria-labelledby="mus-free">
        <h2 id="mus-free">Vispirms trīs uzdevumi bez maksas</h2>
        <div>
          <p className="mus-p">
            Atsūtiet vienu darba lapu vai uzdevumu aprakstu. No tās uztaisīšu trīs uzdevumus, ko izmēģināt savā telefonā
            un parādīt kolēģiem. Tad izlemjat, vai vajag visu spēli.
          </p>
          <p><RequestButton>Pieteikt paraugu</RequestButton></p>
        </div>
      </section>

      <section className="svc-section" aria-labelledby="mus-types">
        <h2 id="mus-types">Kādi uzdevumi der</h2>
        <dl className="mus-types">
          <div><dt>Atrodi un atbildi</dt><dd>Apmeklētājs eksponātā atrod skaitli, vārdu vai detaļu un ieraksta atbildi.</dd></div>
          <div><dt>Izvēlies attēlu</dt><dd>Kurš no četriem? Der arī bērniem, kas vēl nelasa raiti.</dd></div>
          <div><dt>Skenē vai ievadi kodu</dt><dd>Pie eksponāta stāv neliela QR zīme. Ja kamera neiet, kodu var ierakstīt.</dd></div>
          <div><dt>Toreiz un tagad</dt><dd>Vecu un jaunu fotogrāfiju salīdzina, velkot pāri ar pirkstu.</dd></div>
          <div><dt>Atrodi vietu kartē</dt><dd>Der pilsētas karte, parka shēma vai stāva plāns.</dd></div>
        </dl>
      </section>

      <section className="svc-section" aria-labelledby="mus-stuck">
        <h2 id="mus-stuck">Lai neviens neiestrēgst</h2>
        <div>
          <ul className="svc-list">
            <li>Uzdevumus var pildīt jebkurā secībā, tāpēc grupa nestāv rindā pie viena eksponāta.</li>
            <li>Katram uzdevumam ir mājiens, un pēc tā var apskatīt atbildi un iet tālāk.</li>
            <li>Par katru uzdevumu ir burts. Beigās no burtiem jāsaliek vārds, tāpēc ir vērts iziet visu.</li>
            <li>Noslēgumā spēlētājs saglabā diplomu ar savu vai komandas vārdu.</li>
          </ul>
        </div>
      </section>

      <section className="svc-section" aria-labelledby="mus-edit">
        <h2 id="mus-edit">Tekstus un attēlus maināt paši</h2>
        <div>
          <p className="mus-p">
            Spēlei ir redaktors latviešu valodā: labojat tekstu, nomaināt attēlu, pieliekat uzdevumu un blakus uzreiz
            redzat, kā tas izskatās telefonā. QR zīmes eksponātiem izdrukājat turpat. Paraugā redaktors ir atvērts visiem,
            jūsu labojumus tur neviens cits neredzēs.
          </p>
          <p><a className="action mus-second" href={EDITOR_URL} data-umami-event="spele-redaktors">Izmēģināt redaktoru</a></p>
          <a className="mus-shot" href={EDITOR_URL} tabIndex={-1} aria-hidden="true">
            <img src="/work/spele/redaktors.webp" alt="" width={1360} height={850} loading="lazy" decoding="async" />
          </a>
        </div>
      </section>

      <section className="svc-section" id="cena" aria-labelledby="mus-price">
        <h2 id="mus-price">Cena</h2>
        <div>
          <p className="svc-price"><span className="mus-from">no</span> <span className="svc-price-amount">€{prices.game}</span></p>
          <ul className="svc-checks">
            <li>Līdz {prices.tasks} uzdevumiem no jūsu darba lapas vai jauni, ko izdomājam kopā</li>
            <li>Jūsu krāsas, attēli un varonis noslēgumā</li>
            <li>Latviski, un angliski, ja vajag</li>
            <li>Karte vai telpu plāns</li>
            <li>Redaktors un QR zīmes drukāšanai</li>
            <li>Skaits, cik reižu spēle sākta un pabeigta, bez datiem par cilvēkiem</li>
          </ul>
          <p className="svc-cta-note">
            Gatava 3–5 nedēļās pēc tam, kad ir teksti un attēli. Hostings un uzturēšana no €{prices.care} mēnesī. Spēle
            paliek jūsu, un to var pārlikt arī uz muzeja servera. Dārgāk ir tad, ja vajag vairāk uzdevumu, zīmējumus vai
            ierunātu balsi.
          </p>
          <p><RequestButton>Pajautāt par savu spēli</RequestButton></p>
        </div>
      </section>

      <section className="svc-section" aria-labelledby="mus-faq">
        <h2 id="mus-faq">Jautājumi</h2>
        <div className="svc-faq">
          <details>
            <summary>Rakstām projektu. Vai varat atsūtīt tāmi?</summary>
            <p>Jā. Uzrakstiet, cik apmēram uzdevumu vajag un kad projekts jāiesniedz, un atsūtīšu tāmi ar aprakstu.</p>
          </details>
          <details>
            <summary>Ja apmeklētājam nav telefona?</summary>
            <p>Papīra lapas var palikt blakus. Spēle atveras arī planšetē, ja muzejam tāda ir.</p>
          </details>
          <details>
            <summary>Mūsu ēkā ir vājš internets.</summary>
            <p>Spēle ielādējas vienreiz, pie ieejas, un tālāk to vairs nevajag. Tukšā pagrabā tā strādā tāpat kā pagalmā.</p>
          </details>
          <details>
            <summary>Kādus datus spēle vāc?</summary>
            <p>Tikai to, cik reižu dienā tā sākta un pabeigta. Vārds diplomam paliek telefonā.</p>
          </details>
          <details>
            <summary>Vai esat jau taisījis spēli muzejam?</summary>
            <p>
              Telefona spēli muzejam vēl ne, tāpēc uztaisīju paraugu, ko var izspēlēt. Taisu pārlūka spēli par latviešu
              folkloru <a href="https://senciems.protu.lv">Senciems</a>, un 2021. un 2022. gadā OVERLY komandā strādāju pie
              zinātnes centra VIZIUM eksponātiem.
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

export default MuseumGamePage

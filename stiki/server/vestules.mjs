// E-pastu teksti. Apstiprinājumā jābūt visam, ko pircējam pēc likuma jāsaņem rakstiski (MK 255, 17. punkts).
import { eur } from '../src/cart.mjs'

const list = (o) => [
  ...o.rows.map((r) => `${r.qty} x ${r.title} (${r.detail}): ${eur(r.total)}`),
  ...o.saved.map((s) => `Akcija, ${s.label}${s.times > 1 ? ` x ${s.times}` : ''}: -${eur(s.cents)}`),
  `Piegāde: ${o.ship ? eur(o.ship) : 'bez maksas'}`,
  `Kopā: ${eur(o.total)}`,
].join('\n')
const where = (o) => (o.to.locker ? `${o.to.locker.carrier} pakomāts: ${o.to.locker.name}, ${o.to.locker.address}` : `Vēstule: ${o.to.street}, ${o.to.city}, ${o.to.zip}`)
const from = (s) => [s.seller.name, s.seller.regNo, s.seller.address, s.seller.email, s.seller.phone].filter(Boolean).join('\n')
const gift = (o) => (o.gift ? '\nDāvanā: viena retā uzlīme.' : '')

export const paidBuyer = (o, shop) => ({
  to: o.email, replyTo: shop.seller.email, subject: `Pasūtījums ${o.nr} ir apmaksāts`,
  text: `Paldies! Pasūtījums ${o.nr} ir apmaksāts, un drīz sākšu to pakot.

${list(o)}${gift(o)}

Kur sūtīšu
${where(o)}
Nosūtīšu ${shop.sendDays} darba dienu laikā.

Ja pārdomā
14 dienu laikā no dienas, kad saņem sūtījumu, vari atteikties no pirkuma, un iemesls nav jāsaka. Aizpildi formu ${shop.site}/atteikties/ (pasūtījuma numurs ir ${o.nr}) vai atbildi uz šo e-pastu. Pēc tam 14 dienu laikā atsūti uzlīmes atpakaļ nelietotas. Atpakaļsūtīšanu apmaksā pircējs. Naudu par precēm un lētāko piegādi atdodu 14 dienu laikā no atteikuma saņemšanas tādā pašā veidā, kā maksāji, bet varu nogaidīt, līdz uzlīmes ir atpakaļ vai atsūti apliecinājumu, ka tās nosūtītas.
Atteikties nevar no uzlīmēm, kas gatavotas tieši tev pēc tava pasūtījuma.

Ja kaut kas nav kārtībā
Atbildi uz šo e-pastu un pievieno foto. Par preces neatbilstību līgumam vari sūdzēties divu gadu laikā no saņemšanas.
Visi noteikumi: ${shop.site}/noteikumi/

Pārdevējs
${from(shop)}
`,
})

export const paidSeller = (o, shop) => ({
  to: shop.seller.email, replyTo: o.email, subject: `Jauns pasūtījums ${o.nr}, ${eur(o.total)}`,
  text: `${list(o)}${gift(o)}

${where(o)}
${o.name}
${o.phone}
${o.email}
`,
})

export const withdrawn = (o, w, shop) => {
  const body = `Pasūtījums: ${o.nr}
Vārds: ${w.name}
No kā atsakās: ${w.what || 'no visa pasūtījuma'}
Saņemts: ${w.at}`
  return [
    { to: o.email, replyTo: shop.seller.email, subject: `Atteikums saņemts, pasūtījums ${o.nr}`,
      text: `Tavs atteikums no līguma ir saņemts.

${body}

Atsūti uzlīmes atpakaļ nelietotas 14 dienu laikā. Adrese:
${shop.seller.name}, ${shop.seller.address}

Atpakaļsūtīšanu apmaksā pircējs. Naudu atdošu 14 dienu laikā no atteikuma saņemšanas, bet varu nogaidīt, līdz uzlīmes ir atpakaļ vai atsūti apliecinājumu, ka tās nosūtītas.

${from(shop)}
` },
    { to: shop.seller.email, replyTo: o.email, subject: `Atteikums, pasūtījums ${o.nr}`, text: `${body}\nE-pasts: ${o.email}\n\nNauda jāatdod 14 dienu laikā (MakeCommerce portālā).\n` },
  ]
}

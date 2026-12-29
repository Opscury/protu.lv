// MakeCommerce (Maksekeskus). Formāti pārbaudīti testa vidē 27.12.2026.
// Pircējs maksā viņu lapā: veikals karšu un bankas datus neredz.
import { createHash, timingSafeEqual } from 'node:crypto'

const STATES = { COMPLETED: 'paid', CANCELLED: 'cancelled', EXPIRED: 'cancelled', REFUNDED: 'refunded' }

export function makeCommerce({ host = 'https://api.maksekeskus.ee', shopId, secret, site }) {
  const back = (path) => ({ url: `${site}${path}`, method: 'POST' })
  return {
    /** Izveido maksājumu. Atgriež { id, url }: url ir lapa, kurā pircējs izvēlas banku vai karti. */
    async create({ nr, total, email, ip }) {
      const r = await fetch(`${host}/v1/transactions`, {
        method: 'POST',
        signal: AbortSignal.timeout(15000),
        headers: { 'content-type': 'application/json', authorization: `Basic ${Buffer.from(`${shopId}:${secret}`).toString('base64')}` },
        body: JSON.stringify({
          transaction: {
            amount: (total / 100).toFixed(2), currency: 'EUR', reference: nr, merchant_data: nr,
            transaction_url: { return_url: back('/api/maksajums/atpakal'), cancel_url: back('/api/maksajums/atpakal'), notification_url: back('/api/maksajums/zina') },
          },
          customer: { email, ip, country: 'lv', locale: 'lv' },
        }),
      })
      const data = await r.json().catch(() => null)
      // _links.Pay ir API adrese, nevis lapa: pircēja lapa ir metode «redirect».
      const url = data?.payment_methods?.other?.find((m) => m.name === 'redirect')?.url
      if (!r.ok || !data?.id || !url) throw new Error(`MakeCommerce ${r.status}: ${JSON.stringify(data)?.slice(0, 300)}`)
      return { id: data.id, url }
    },
    /** Pārbauda paraksta kodu. Atgriež { nr, trx, state, cents } vai null, ja ziņa nav īsta. */
    read({ json, mac }) {
      if (!secret || typeof json !== 'string' || typeof mac !== 'string') return null
      const want = Buffer.from(createHash('sha512').update(json + secret).digest('hex').toUpperCase())
      const got = Buffer.from(mac)
      if (want.length !== got.length || !timingSafeEqual(want, got)) return null
      const m = JSON.parse(json)
      if (m.message_type !== 'payment_return' || m.shop !== shopId || m.currency !== 'EUR') return null
      return { nr: m.reference, trx: m.transaction, state: STATES[m.status] ?? 'waiting', cents: Math.round(Number(m.amount) * 100) } // summa atnāk kā "17.0"
    },
  }
}

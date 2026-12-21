import { builder, type Sample } from './builder'

/** Atslēgvārdu lapas par portfolio (tikai latviski): /portfolio-majaslapa/, /portfolio-fotografam/ …
 *  Katra lapa ir viens .md fails mapē src/content/lapas/. Faili, kas sākas ar _, netiek publicēti.
 *  Galvā:
 *    slug        adrese (/<slug>/), tāda pati kā faila nosaukums
 *    title       <title> bez " · protu.lv" (līdz ~55 zīmēm)
 *    description meta apraksts (līdz 155 zīmēm)
 *    h1          lapas virsraksts
 *    lead        ievads zem virsraksta
 *    updated     GGGG-MM-DD, kad saturs pēdējo reizi mainīts (sitemap lastmod)
 *    sample      (nav obligāts) piemēra lapa no builder.ts: marta, kriss, elina, toms
 *    calls       (nav obligāts) konkursu saraksta adrese, piemēram /konkursi/joma/fotografija/
 *    callsLabel  saites teksts konkursiem
 *    call        (nav obligāts) konkursa slug no protu.lv/konkursi: izmēģinājums to atceras, un «Pieteikumi» atveras ar to
 *    hub         true tikai kopējai lapai, kas uzskaita pārējās */

export type Landing = {
  slug: string
  title: string
  description: string
  h1: string
  lead: string
  updated: string
  sample?: Sample
  calls?: { href: string; label: string }
  call?: string
  hub: boolean
  body: string
}

const DATE = /^\d{4}-\d{2}-\d{2}$/

export function parseLanding(file: string, raw: string): Landing {
  const fail = (msg: string): never => {
    throw new Error(`Lapas: ${file}: ${msg}`)
  }
  const text = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
  if (!m) fail('trūkst galvas starp --- rindām')
  const [, head, body] = m!

  const fields: Record<string, string> = {}
  for (const line of head.split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue
    const kv = line.match(/^(\w+):\s*(.*)$/)
    if (!kv) fail(`nesaprotama galvas rinda: "${line}"`)
    fields[kv![1]] = kv![2].trim().replace(/^(["'])(.*)\1$/, '$2')
  }
  const need = (key: string) => fields[key] || fail(`trūkst lauka "${key}"`)

  const slug = need('slug')
  const expected = file.replace(/^.*\//, '').replace(/\.md$/, '')
  if (slug !== expected) fail(`slug "${slug}" nesakrīt ar faila nosaukumu "${expected}.md"`)
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) fail('slug drīkst saturēt tikai a–z, 0–9 un defises')
  const updated = need('updated')
  if (!DATE.test(updated)) fail('updated jābūt formā GGGG-MM-DD')
  const description = need('description')
  if (description.length > 160) fail(`description ir ${description.length} zīmes (līdz 160)`)

  let sample: Sample | undefined
  if (fields.sample) {
    sample = builder.samples.find((s) => s.id === fields.sample)
    if (!sample) fail(`nezināms sample "${fields.sample}"`)
  }
  let calls: Landing['calls']
  if (fields.calls) {
    if (!fields.calls.startsWith('/konkursi/')) fail('calls jāsākas ar /konkursi/')
    calls = { href: fields.calls, label: need('callsLabel') }
  }

  if (fields.call && !/^[a-z0-9-]+$/.test(fields.call)) fail('call jābūt konkursa slug')

  return {
    slug,
    title: need('title'),
    description,
    h1: need('h1'),
    lead: need('lead'),
    updated,
    sample,
    calls,
    call: fields.call || undefined,
    hub: fields.hub === 'true',
    body: body.trim(),
  }
}

const files = import.meta.glob<string>(['../content/lapas/*.md', '!../content/lapas/_*.md'], {
  query: '?raw',
  import: 'default',
  eager: true,
})

/** Kopējā lapa pirmā, pārējās alfabētiski. */
export const landings: Landing[] = Object.entries(files)
  .map(([file, raw]) => parseLanding(file, raw))
  .sort((a, b) => Number(b.hub) - Number(a.hub) || a.slug.localeCompare(b.slug))

export const landingHref = (slug: string) => `/${slug}/`

export const landingHub = landings.find((l) => l.hub)

/** /<slug>/ → lapa; citādi null. */
export function landingRoute(path: string): Landing | null {
  const slug = path.match(/^\/([\w-]+)\/?$/)?.[1]
  return (slug && landings.find((l) => l.slug === slug)) || null
}

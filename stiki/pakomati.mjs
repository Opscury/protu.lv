// node stiki/pakomati.mjs → pakomati.json: Omniva pakomāti Latvijā. Palaiž ar roku reizi mēnesī un iekomitē; ja neizdodas, paliek vecais fails.
import { writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const all = await (await fetch('https://www.omniva.lv/locations.json', { signal: AbortSignal.timeout(30000) })).json()
const list = all.filter((l) => l.A0_NAME === 'LV' && l.TYPE === '0').map((l) => {
  const town = l.A3_NAME || l.A2_NAME || l.A1_NAME
  const street = [l.A5_NAME, l.A7_NAME].filter(Boolean).join(' ')
  return { id: `omniva-${l.ZIP}`, carrier: 'Omniva', name: l.NAME.replace(/ pakom[aā]ts$/i, ''), address: [street, town].filter(Boolean).join(', ') }
}).sort((a, b) => a.name.localeCompare(b.name, 'lv'))
if (list.length < 100) throw new Error(`Aizdomīgi maz pakomātu: ${list.length}`)
await writeFile(join(dirname(fileURLToPath(import.meta.url)), 'pakomati.json'), `[\n${list.map((l) => JSON.stringify(l)).join(',\n')}\n]\n`)
console.log(`${list.length} pakomāti`)

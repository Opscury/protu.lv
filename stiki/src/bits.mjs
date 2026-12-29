// Mazie zīmējumi un gabaliņi, ko lieto visas lapas. @@fails@@ build.mjs nomaina pret īsto adresi.
import { readFileSync } from 'node:fs'

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const svg = (inner, box = 24, sw = 2) =>
  `<svg viewBox="0 0 ${box} ${box}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`

export const icon = {
  menu: svg('<path d="M4 7.5c6-.8 13 .6 20-.2M4.500 14c7 .7 12-.6 19.500.1M4 20.600c5-.5 14 .7 20-.3"/>', 28, 2.6),
  cart: svg('<path d="M3 5.200h3.600l2.700 12.400h12.200l2.600-9H8"/><circle cx="11" cy="22.300" r="1.700"/><circle cx="20" cy="22.300" r="1.700"/>', 28, 2.3),
  heart: svg('<path d="M12 20.300C6.200 15.900 3.300 12.800 3.300 9.200c0-2.700 2-4.700 4.500-4.700 1.800 0 3.300 1 4.200 2.500.9-1.500 2.400-2.500 4.200-2.500 2.500 0 4.500 2 4.500 4.700 0 3.600-2.900 6.700-8.700 11.100z"/>'),
  home: svg('<path d="M3.500 11.800 12 4.300l8.500 7.500M6 10v9.500h4.300v-5.300h3.400v5.300H18V10"/>'),
  album: svg('<rect x="3.500" y="3.500" width="7.200" height="7.200" rx="1.600"/><rect x="13.300" y="3.500" width="7.200" height="7.200" rx="1.600"/><rect x="3.500" y="13.300" width="7.200" height="7.200" rx="1.600"/><path d="M16.900 13.600v6.600M13.600 16.900h6.600"/>'),
  plus: svg('<path d="M12 5.500v13M5.500 12h13"/>', 24, 2.8),
  minus: svg('<path d="M5.500 12h13"/>', 24, 2.8),
  x: svg('<path d="M6 6l12 12M18 6 6 18"/>', 24, 2.4),
}

const ne = readFileSync(new URL('./logo.svg', import.meta.url), 'utf8')
/** Logo ar divām daļām: .ne noplīst no .va (style.css .logo). Krāsas nāk no CSS. */
export const logo = ne.replace(/<metadata>.*<\/metadata>/s, '').replace(' xmlns:c2pa="http://c2pa.org/manifest"', '').replace('<svg ', '<svg class="nv" aria-hidden="true" ').replace(' xmlns="http://www.w3.org/2000/svg"', '')
  .replace('<g transform="translate(26', '<g class="ne"><g transform="translate(26').replace('</g><g transform="translate(208', '</g></g><g transform="translate(208')
  .replaceAll('fill="#fdf3e1"', 'class="t"').replaceAll('fill="#d95b3c"', 'class="l"')

/** Uzlīme lapā: st('balodis', 'h-balodis', 'Balodis ar kroni'). Bez alt = tikai rotājums. */
export const st = (name, cls = '', alt = '', style = '', eager = false) =>
  `<img class="st${cls ? ` ${cls}` : ''}" src="@@s-${name}.webp@@" alt="${esc(alt)}"${style ? ` style="${style}"` : ''} decoding="async"${eager ? '' : ' loading="lazy"'}>`

/** Skaitītājs pie pogas vai ikonas; app.mjs to parāda, kad ir ko skaitīt. */
export const count = (attr) => `<i class="cnt" ${attr} hidden></i>`

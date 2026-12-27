// Mazie zīmējumi un gabaliņi, ko lieto visas lapas. @@fails@@ build.mjs nomaina pret īsto adresi.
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

const doodles = {
  star: svg('<path d="M12.200 2.600l2.700 6 6.400.7-4.800 4.500 1.400 6.500-5.800-3.300-5.700 3.400 1.300-6.600L2.800 9.400l6.500-.8z"/>', 24, 1.7),
  spark: svg('<path d="M12 2.500c.6 5 2.300 7.600 9.500 9.400-6.600 1.300-8.800 3.600-9.600 9.600-.9-5.700-3-8.200-9.400-9.500 6.300-1.300 8.700-3.800 9.500-9.500z"/>', 24, 1.7),
  reg: svg('<circle cx="12" cy="12" r="5"/><path d="M12 2.500v19M2.500 12h19"/>', 24, 1.3),
  ticks: svg('<path d="M4 20 8.500 14M12 19.500v-7M20 20l-4.500-6"/>', 24, 2.2),
}
export const doodle = (kind, cls) => `<span class="dd ${cls}">${doodles[kind]}</span>`

/** Uzlīme lapā: st('balodis', 'h-balodis', 'Balodis ar kroni'). Bez alt = tikai rotājums. */
export const st = (name, cls = '', alt = '', style = '', eager = false) =>
  `<img class="st${cls ? ` ${cls}` : ''}" src="@@s-${name}.webp@@" alt="${esc(alt)}"${style ? ` style="${style}"` : ''} decoding="async"${eager ? '' : ' loading="lazy"'}>`

/** Skaitītājs pie pogas vai ikonas; app.mjs to parāda, kad ir ko skaitīt. */
export const count = (attr) => `<i class="cnt" ${attr} hidden></i>`

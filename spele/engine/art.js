// Zīmējumi, kas pieder dzinējam: vairogs, pēda, pin. Katras spēles galveno varoni liek quest.json (hero).
const NS = 'http://www.w3.org/2000/svg'
export const svg = (viewBox, inner, cls = '', label = '') => {
  const el = document.createElementNS(NS, 'svg')
  el.setAttribute('viewBox', viewBox)
  if (cls) el.setAttribute('class', cls)
  if (label) { el.setAttribute('role', 'img'); el.setAttribute('aria-label', label) } else el.setAttribute('aria-hidden', 'true')
  el.innerHTML = inner // tikai šī faila konstantes, nekad spēles dati
  return el
}
export const SHIELD = 'M10 8H190V118C190 172 150 206 100 232C50 206 10 172 10 118Z'
// Pārnadža pēda: divi nagi un divi mazie atnadži.
export const HOOF = '<path d="M46 6C26 14 16 40 20 66C22 78 32 84 40 80C48 76 50 62 49 44C48 28 49 14 46 6Z"/><path d="M54 6C74 14 84 40 80 66C78 78 68 84 60 80C52 76 50 62 51 44C52 28 51 14 54 6Z"/><ellipse cx="30" cy="97" rx="7" ry="9"/><ellipse cx="70" cy="97" rx="7" ry="9"/>'
export const hoof = (cls = 'hoof') => svg('0 0 100 110', HOOF, cls)
export const shield = (cls = 'shield') => svg('0 0 200 240', `<path class="field" d="${SHIELD}"/><path class="rim" d="${SHIELD}"/>`, cls)

// Lapas darbība: grozs, mīļākās, filtrs, izvēlne, preces logs. Bez bibliotēkām.
import { bump, clean, eur, totals } from './cart.mjs'

const { catalog, rules, more } = JSON.parse(document.getElementById('dati').textContent)
const $ = (s, el = document) => el.querySelector(s)
const $$ = (s, el = document) => [...el.querySelectorAll(s)]

const read = (key) => { try { return JSON.parse(localStorage.getItem(key)) } catch { return null } }
const save = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)) } catch { /* privātais režīms: grozs dzīvo līdz lapas aizvēršanai */ } }

let items = clean(read('stiki.grozs'), catalog)
let favs = new Set([].concat(read('stiki.milakas') ?? []).filter((id) => catalog.some((p) => p.id === id)))
let filter = 'visas'
let open = false
let opener = null

const show = (el, on) => { if (el) el.hidden = !on }
const each = (sel, fn) => $$(sel).forEach(fn)
const plural = (n) => (n % 10 === 1 && n % 100 !== 11 ? 'prece' : 'preces')

export function render() {
  const t = totals(items, catalog, rules)
  each('i[data-q]', (el) => { const q = items[el.dataset.q] || 0; el.textContent = q; show(el, q > 0) })
  each('b[data-q]', (el) => { el.textContent = items[el.dataset.q] || 0 })
  each('[data-line]', (el) => show(el, items[el.dataset.line] > 0))
  each('[data-tot]', (el) => { const p = catalog.find((c) => c.id === el.dataset.tot); el.textContent = eur((items[p.id] || 0) * p.price) })
  each('[data-slot]', (el) => el.classList.toggle('got', items[el.dataset.slot] > 0))
  each('[data-count]', (el) => { el.textContent = t.count; show(el, t.count > 0) })
  each('[data-cart-toggle]', (el) => { el.setAttribute('aria-label', t.count ? `Grozs, ${t.count} ${plural(t.count)}` : 'Grozs, tukšs'); el.setAttribute('aria-expanded', open) })
  each('[data-left]', (el) => { el.textContent = eur(t.left) })
  each('[data-goal-left]', (el) => show(el, !t.free))
  each('[data-goal-done],[data-goal-st]', (el) => show(el, t.free))
  each('[data-fill]', (el) => { el.style.width = `${t.pct}%` })
  const saved = t.saved.reduce((n, s) => n + s.cents, 0)
  each('[data-full]', (el) => { el.textContent = eur(t.full) })
  each('[data-saved]', (el) => { el.textContent = `−${eur(saved)}` })
  each('[data-saved-row]', (el) => show(el, saved > 0))
  each('[data-ship]', (el) => { el.textContent = t.ship ? eur(t.ship) : 'bez maksas' })
  each('[data-total]', (el) => { el.textContent = eur(t.total) })
  show($('[data-none]'), t.count === 0)
  show($('[data-has]'), t.count > 0)

  show($('[data-cart]'), open)
  show($('.scrim'), open)
  show($('[data-strip]'), t.count > 0 && !open)

  each('[data-fav]', (el) => { const on = favs.has(el.dataset.fav); el.classList.toggle('on', on); el.setAttribute('aria-pressed', on) })
  each('[data-fav-count]', (el) => { el.textContent = favs.size; show(el, favs.size > 0) })
  each('.chip[data-filter]', (el) => { const on = el.dataset.filter === filter; el.classList.toggle('on', on); el.setAttribute('aria-pressed', on) })
  let any = false
  each('[data-card]', (el) => {
    const on = filter === 'visas' || (filter === 'fav' ? favs.has(el.dataset.card) : el.dataset.tags.split(' ').includes(filter))
    any ||= on
    show(el, on)
    el.classList.toggle('got', items[el.dataset.card] > 0)
  })
  show($('[data-grid]'), any)
  show($('.deal'), filter === 'visas' || filter === 'lapas')
  show($('[data-fav-none]'), filter === 'fav' && !any)
  const at = open ? 'cart' : filter === 'fav' ? 'fav' : 'home'
  each('[data-nav]', (el) => el.classList.toggle('on', el.dataset.nav === at))
}

function setCart(on, from) {
  if (on === open) return
  open = on
  render()
  if (on) { opener = from; $('[data-cart-x]').focus({ preventScroll: true }) }
  else if (from !== false) opener?.focus({ preventScroll: true })
}
const setMenu = (on) => { show($('.mnav'), on); $('[data-menu]')?.setAttribute('aria-expanded', on) }

const dialog = $('[data-dialog]')
function showMore(id) {
  const p = more[id]
  $('[data-more-title]').textContent = p.title
  $('[data-more-text]').textContent = p.text
  $('[data-more-size]').textContent = p.size
  $('[data-more-material]').textContent = p.material
  $('[data-more-price]').textContent = eur(p.price)
  $('[data-more-pic]').replaceChildren(...$(`[data-more="${id}"]`).cloneNode(true).childNodes)
  $('[data-more-add]').dataset.moreAdd = id
  dialog.showModal()
}
dialog?.addEventListener('click', (e) => { if (e.target === dialog) dialog.close() })

document.addEventListener('click', (e) => {
  const el = e.target.closest('a,button')
  if (!el) return
  const d = el.dataset
  if (d.add && el.matches('.vj')) { el.classList.remove('tear'); void el.offsetWidth; el.classList.add('tear') }
  if (d.add || d.sub) { items = bump(items, d.add || d.sub, d.add ? 1 : -1, catalog); save('stiki.grozs', items); return render() }
  if ('moreAdd' in d) { items = bump(items, d.moreAdd, 1, catalog); save('stiki.grozs', items); dialog.close(); return render() }
  if ('dialogX' in d) return dialog.close()
  if (d.more) return showMore(d.more)
  if (d.fav) { favs.has(d.fav) ? favs.delete(d.fav) : favs.add(d.fav); save('stiki.milakas', [...favs]); return render() }
  if (d.filter) { filter = d.filter; return render() }
  if ('cartToggle' in d) { setMenu(false); return setCart(!open, el) }
  if ('cartOpen' in d) return setCart(true, el)
  if ('menu' in d) return setMenu(el.getAttribute('aria-expanded') !== 'true')
  // Saites lapas iekšienē ritina pats pārlūks; šeit tikai aizver to, kas stāv priekšā.
  if (el.closest('.mnav')) setMenu(false)
  if ('showFavs' in d) filter = 'fav'
  if ('home' in d || 'shop' in d) filter = 'visas'
  if ('cartClose' in d) return setCart(false, el.tagName === 'A' ? false : undefined)
  if (el.getAttribute('href')?.startsWith('#')) { setCart(false, false); render() }
})
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || dialog?.open) return
  if (open) setCart(false)
  else if ($('.mnav') && !$('.mnav').hidden) { setMenu(false); $('[data-menu]').focus() }
})
// Otra cilne pielika preci: abās jābūt vienam grozam.
window.addEventListener('storage', (e) => { if (e.key === 'stiki.grozs') { items = clean(read(e.key), catalog); render() } })

render()
export const cart = () => ({ ...items })
export const emptyCart = () => { items = {}; save('stiki.grozs', items); render() }

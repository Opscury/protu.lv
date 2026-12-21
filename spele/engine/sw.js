// Pēc pirmās ielādes spēle iet bez interneta. __VERSION__ un __FILES__ ieliek build.mjs.
const SHELL = 'spele-__SLUG__-__VERSION__'
const IMAGES = 'spele-__SLUG__-img'
const FILES = __FILES__
const scope = new URL(self.registration.scope)

self.addEventListener('install', (e) => e.waitUntil(
  caches.open(SHELL).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())))

self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('spele-__SLUG__-') && k !== SHELL && k !== IMAGES).map((k) => caches.delete(k)))).then(() => self.clients.claim())))

// Lapa pēc ielādes atsūta attēlu sarakstu no quest.json; «ok» atbild tikai tad, kad viss ir telefonā.
self.addEventListener('message', (e) => e.waitUntil((async () => {
  const c = await caches.open(IMAGES), want = (e.data.images || []).map((f) => new URL(f, scope).href)
  try {
    await Promise.all(want.map(async (href) => { if (!(await c.match(href))) await c.add(href) }))
    for (const r of await c.keys()) if (!want.includes(r.url)) await c.delete(r)
    e.ports[0]?.postMessage('ok')
  } catch { e.ports[0]?.postMessage('no') }
})()))

const quick = (req, ms) => new Promise((ok, no) => { const t = setTimeout(no, ms); fetch(req).then((r) => { clearTimeout(t); ok(r) }, (x) => { clearTimeout(t); no(x) }) })

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return
  const path = url.pathname.slice(scope.pathname.length)
  if (path.startsWith('redaktors') || path.startsWith('editor')) return
  if (path === 'quest.json' || e.request.mode === 'navigate') {
    // Labojumi redaktorā parādās uzreiz, bet vājš tīkls spēli neaptur ilgāk par 2,5 s.
    const key = path === 'quest.json' ? 'quest.json' : './'
    e.respondWith((async () => {
      const c = await caches.open(SHELL)
      try { const r = await quick(e.request, 2500); if (r.ok) await c.put(key, r.clone()); return r } catch { return (await c.match(key)) || fetch(e.request) }
    })())
    return
  }
  e.respondWith((async () => (await (await caches.open(SHELL)).match(e.request, { ignoreSearch: true })) || (await (await caches.open(IMAGES)).match(e.request)) || fetch(e.request))())
})

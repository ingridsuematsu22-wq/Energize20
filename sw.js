// Offline cache for the app shell, fonts and the on-device pose model.
// No client data ever passes through here: photos live encrypted in IndexedDB.
const CACHE = 'e20-v2'
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './index.html', './manifest.webmanifest', './icon-192.png'])))
  self.skipWaiting()
})
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()))
})
self.addEventListener('message', (e) => { if (e.data === 'skip') self.skipWaiting() })
self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return
  const url = new URL(req.url)
  // version check and the page itself always go to the network first (bypassing the HTTP cache)
  if (req.mode === 'navigate' || url.pathname.endsWith('/version.json')) {
    e.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((r) => { if (req.mode === 'navigate') { const cp = r.clone(); caches.open(CACHE).then((c) => c.put('./index.html', cp)) } return r })
        .catch(() => caches.match('./index.html')),
    )
    return
  }
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => {
    if (r.ok) { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(req, cp)) }
    return r
  })))
})

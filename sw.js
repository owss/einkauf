// Offline-Cache: Antworten kommen sofort aus dem Cache und werden im
// Hintergrund aktualisiert. Änderungen (z. B. am Katalog) sind daher
// spätestens beim zweiten Öffnen sichtbar.
const CACHE = 'einkauf-v12';
const ASSETS = ['./', './index.html', './catalog.json', './stores.json', './qrcode.js', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  // cache: 'reload' – am HTTP-Cache des Browsers vorbei (GitHub Pages: max-age=600),
  // sonst landen kurz nach einem Push noch alte Dateien im neuen Cache
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const open = caches.open(CACHE);
  const network = open.then(cache => fetch(req).then(res => {
    if (!res || !res.ok) return res;
    return cache.put(req, res.clone()).then(() => res, () => res);
  }));
  // Worker am Leben halten, bis die Aktualisierung im Cache ist
  e.waitUntil(network.catch(() => {}));
  e.respondWith(open.then(async cache => (await cache.match(req, { ignoreSearch: true })) || network));
});

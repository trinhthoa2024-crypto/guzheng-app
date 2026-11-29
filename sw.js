// Offline support: app files network-first (so updates show at once), samples cache-first.
const CACHE = 'gz-v2';
const SHELL = ['./', 'index.html', 'style.css', 'core.js', 'lessons.js', 'tools.js', 'teacher.js', 'practice.js', 'screens.js',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'samples/meta.json'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  const isSample = /\/samples\/.+\.m4a$/.test(req.url);
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (isSample) {
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req); if (res.ok) cache.put(req, res.clone()); return res;
    }
    try { const res = await fetch(req, { cache: 'no-cache' }); if (res.ok) cache.put(req, res.clone()); return res; }
    catch { return (await cache.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? cache.match('index.html') : Response.error()); }
  })());
});

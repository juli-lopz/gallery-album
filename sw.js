// Newest version when online, last saved one when offline.
const N = 'gallery-v1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(N).then(c => c.addAll(['./', 'app.js', 'data.js', 'engine.js', 'reader.js', 'data.bin', 'manifest.webmanifest', 'icon-180.png']))); });
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(N).then(x => x.put(e.request, c))); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error()))); });

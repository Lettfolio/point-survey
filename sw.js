// Offline cache for the app shell. Bump VERSION on each release.
const VERSION = 'ps-v19'; // the one place to bump: the app reads it from here
const FILES = ['./', './index.html', './styles.css', './app.js', './db.js', './data.js', './sync.js', './config.js', './vendor/three-bundle.js', './manifest.json', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))) /* skip the browser's HTTP cache so a release never mixes old and new files */).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== 'ps-cal').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// Cache first so the app opens instantly with no signal; refresh the cache in the background.
// Only good responses are cached. A new VERSION is picked up on the next launch.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (new URL(e.request.url).pathname.includes('/cal/')) { // calendar files the app just generated
    e.respondWith(caches.open('ps-cal').then(c => c.match(e.request)).then(r => r || new Response('Calendar file expired: export it again from the app.', { status: 404 })));
    return;
  }
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) cache.put(e.request, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return (await net) || (await cache.match('./index.html')) || Response.error();
  }));
});
// The app asks for VERSION to show it in Settings and on the update banner
self.addEventListener('message', e => { if (e.data === 'version') e.ports?.[0]?.postMessage(VERSION); });

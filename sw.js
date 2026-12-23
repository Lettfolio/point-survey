// Offline cache for the app shell. Bump VERSION on each release.
const VERSION = 'ps-v52'; // the one place to bump: the app reads it from here
const FILES = ['./', './index.html', './styles.css', './app.js', './db.js', './data.js', './sync.js', './config.js', './privacy.html', './vendor/three-bundle.js', './manifest.json', './icon-180.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))) /* skip the browser's HTTP cache so a release never mixes old and new files */).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== 'ps-cal').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// Cache only: every release's files arrive together at install (addAll is all-or-nothing), so a cold start
// always runs one whole release. Updates come only from a new sw.js, so bump VERSION on every release;
// a page already open when an update lands is offered a reload by the "Update ready" banner. A new sibling file is safe
// from v21 on, as long as it is listed in FILES.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (new URL(e.request.url).pathname.includes('/cal/')) { // calendar files the app just generated
    e.respondWith(caches.open('ps-cal').then(c => c.match(e.request)).then(r => r || new Response('Calendar file expired: export it again from the app.', { status: 404 })));
    return;
  }
  e.respondWith(caches.open(VERSION).then(async cache => {
    const hit = await cache.match(e.request, { ignoreSearch: true });
    if (hit) return hit;
    try { return await fetch(e.request); }
    catch { return (e.request.mode === 'navigate' && await cache.match('./index.html')) || Response.error(); }
  }));
});
// The app asks for VERSION to show it in Settings and on the update banner
self.addEventListener('message', e => { if (e.data === 'version') e.ports?.[0]?.postMessage(VERSION); });

// Offline cache for the app shell. Bump VERSION on each release.
const VERSION = 'ps-v56'; // and RELEASE in app.js to match
const FILES = ['./', './index.html', './styles.css', './app.js', './db.js', './data.js', './sync.js', './config.js', './privacy.html', './vendor/three-bundle.js', './manifest.json', './icon-180.png', './icon-192.png', './icon-512.png'];
// Fetch the whole release, check it, and only then keep it: all of it or none. The version in each address gets past any copy of the last release held on
// the way here, and app.js has to say it is this release, or it is left for the next check
async function fill() {
  const got = await Promise.all(FILES.map(async f => { const r = await fetch(new Request(`${f}?v=${VERSION}`, { cache: 'reload' })); if (!r.ok) throw new Error(`${f}: ${r.status}`); return [f, r]; }));
  if (!(await got.find(([f]) => f === './app.js')[1].clone().text()).includes(`RELEASE = '${VERSION}'`)) throw new Error('The files are from another release');
  const c = await caches.open(VERSION); await Promise.all(got.map(([f, r]) => c.put(f, r)));
}
let filling = null; // a refill on its way
const LISTED = new Set(FILES.map(f => new URL(f, location.href).pathname));
self.addEventListener('install', e => { e.waitUntil(fill().then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => /^ps-/.test(k) && k !== VERSION && k !== 'ps-cal').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// Cache only: every release's files arrive together at install (fill is all or nothing), so a cold start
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
    // one of the app's own files has gone from the phone (cleared by the browser, or by another site here): fetch the set again, or it won't open without signal
    if (LISTED.has(new URL(e.request.url).pathname)) e.waitUntil(filling ||= fill().catch(() => {}).finally(() => { filling = null; }));
    try { return await fetch(e.request); }
    catch { return (e.request.mode === 'navigate' && await cache.match('./index.html')) || Response.error(); }
  }));
});
// The app asks for VERSION to show it in Settings and on the update banner
self.addEventListener('message', e => { if (e.data === 'version') e.ports?.[0]?.postMessage(VERSION); });

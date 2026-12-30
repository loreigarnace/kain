const C = 'sakto-v29', DATA = 'sakto-data-v1', PICS = 'sakto-img-v2', BIG = 'sakto-big-2026-12-30b';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'logo-mark.svg', 'logo-word.svg',
  'js/core.js', 'js/db.js', 'js/calc.js', 'js/guide.js', 'js/health.js', 'js/scan.js', 'js/labs.js', 'js/photo.js', 'js/progress.js', 'js/import.js', 'js/check.js', 'js/tour.js', 'js/intro.js', 'audio/intro.m4a', 'js/ui.js',
  'data/usda.json', 'data/local.json', 'data/alias.json', 'data/guide.json', 'data/picks.json', 'data/countries.json', 'data/chains.json', 'data/credits.json', 'vendor/barcode-ponyfill.js', 'vendor/zxing_reader.wasm'];
// Always fetch fresh copies when installing, never the browser's older ones.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => { })))).then(() => self.skipWaiting()));
});
// Other apps share this origin (github.io), so only our own old caches are removed.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('sakto-') && k !== C && k !== DATA && k !== PICS && k !== BIG).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Online: the newest app. Offline or slow: the saved copy. Big reader files (OCR, PDF) are kept after first use.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || e.request.headers.has('range')) return;
  if (/\/vendor\/(tesseract|pdfjs)\//.test(u.pathname)) {
    e.respondWith(caches.open(DATA).then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
    return;
  }
  // the big food list: thousands of small files that only change when the list is rebuilt; saved copy first
  if (/\/big\//.test(u.pathname)) {
    e.respondWith(caches.open(BIG).then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) e.waitUntil(c.put(e.request, r.clone()).catch(() => { })); return r; })));
    return;
  }
  // food pictures: saved copy first, so they show offline once seen (a missing one is not saved, so it can arrive later)
  if (/\/img\/food\//.test(u.pathname)) {
    e.respondWith(caches.open(PICS).then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) e.waitUntil(c.put(e.request, r.clone()).catch(() => { })); return r; })));
    return;
  }
  e.respondWith(caches.open(C).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) e.waitUntil(c.put(e.request, r.clone()).catch(() => { })); return r; });
    if (!hit) return net;
    e.waitUntil(net.catch(() => { }));
    const slow = new Promise(res => setTimeout(() => res(hit), 2500));
    return Promise.race([net.then(r => r.ok ? r : hit, () => hit), slow]);
  }));
});

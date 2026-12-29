// Mauri offline cache. Bump the version to ship an update.
const VERSION = '3.0.0';
const CACHE = 'mauri-3.0.0-3977534';
// Other apps on this same address look after themselves: every folder except Mauri's own ocr/.
const OTHER_APPS = /^\/(?:(?:faretale|quiz-chautari-?)$|(?!ocr\/)[^\/]+\/)/i;
const FILES = ['./', './index.html', './mauri-extra.js?v=9e1d9a75', './manifest.webmanifest', './apple-touch-icon.png', './icon-192.png', './icon-512.png'];
const OCR = ["./ocr/tesseract.min.js", "./ocr/worker.min.js", "./ocr/tesseract-core-lstm.wasm.js", "./ocr/tesseract-core-simd-lstm.wasm.js", "./ocr/tesseract-core-relaxedsimd-lstm.wasm.js", "./ocr/eng.traineddata.gz"];
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then(async (c) => {
      await c.addAll(FILES.map((u) => new Request(u, { cache: 'reload' })));
      // Receipt reader files (about 15 MB) so scanning works offline; never block the install on them.
      await c.addAll(OCR).catch(() => {});
    })
  );
  // First install takes over at once; an update waits for the Update button.
  if (!self.registration.active) self.skipWaiting();
});
self.addEventListener('message', (e) => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
  if (e.data === 'VERSION' && e.ports[0]) e.ports[0].postMessage(VERSION);
});
// The app was called Khutruke before 3.0.0, so clear caches with either name.
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => /^(?:mauri|khutruke)-/.test(k) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (OTHER_APPS.test(new URL(req.url).pathname)) return;
  if (req.mode === 'navigate') {
    // Open the version this phone already has. A newer one is fetched in the background
    // by the next service worker and only used after the person taps Update.
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match('./index.html');
      if (hit) return hit;
      try {
        const net = await fetch('./index.html', { cache: 'no-store' });
        if (net.ok) cache.put('./index.html', net.clone());
        return net;
      } catch (err) {
        return (await caches.match('./index.html')) || Response.error();
      }
    })());
    return;
  }
  e.respondWith(caches.match(req).then((r) => r || fetch(req).then((res) => {
    if (res.ok && new URL(req.url).origin === location.origin) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  })));
});

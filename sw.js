// Khutruke offline cache. Bump the version to ship an update.
const CACHE = 'khutruke-2.0.0-2331879';
const FILES = ['./', './index.html', './khutruke-extra.js?v=dcde5d94', './manifest.webmanifest', './apple-touch-icon.png', './icon-192.png', './icon-512.png'];
const OCR = ["./ocr/tesseract.min.js", "./ocr/worker.min.js", "./ocr/tesseract-core-lstm.wasm.js", "./ocr/tesseract-core-simd-lstm.wasm.js", "./ocr/tesseract-core-relaxedsimd-lstm.wasm.js", "./ocr/eng.traineddata.gz"];
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then(async (c) => {
      await c.addAll(FILES);
      // Receipt reader files (about 15 MB) so scanning works offline; never block the install on them.
      await c.addAll(OCR).catch(() => {});
    }).then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    // With internet: get the newest app (and save it). Without internet or on a slow line: use the saved copy.
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const net = await Promise.race([
          fetch('./index.html', { cache: 'no-store' }),
          new Promise((_, reject) => setTimeout(() => reject(new Error('slow')), 4000)),
        ]);
        if (net && net.ok) { cache.put('./index.html', net.clone()); return net; }
      } catch (err) {}
      return (await caches.match('./index.html')) || fetch(req);
    })());
    return;
  }
  e.respondWith(caches.match(req).then((r) => r || fetch(req).then((res) => {
    if (res.ok && new URL(req.url).origin === location.origin) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  })));
});

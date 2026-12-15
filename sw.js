// Service worker: aplikasi bisa dipasang di HP dan tampilan tetap terbuka saat offline.
const CACHE = 'arab-v13';
const FILES = ['./', './index.html', './app.js', './config.js', './manifest.json', './icon-192.png', './icon-512.png', './amiri-400.woff2', './amiri-700.woff2'];
const TETAP = ['amiri-400.woff2', 'amiri-700.woff2']; // jarang berubah: ambil dari simpanan dulu

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('arab-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Aplikasi lain di subfolder (misal at-takallum/) punya service worker sendiri: jangan diurus di sini
  if (u.pathname.startsWith(new URL('./at-takallum/', self.registration.scope).pathname)) return;
  if (TETAP.some(f => u.pathname.endsWith('/' + f))) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
      const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return res;
    })));
    return;
  }
  // Selain itu: ambil versi terbaru dari internet, pakai simpanan saat offline
  e.respondWith(
    fetch(new Request(e.request.url, { cache: 'no-cache' })).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});

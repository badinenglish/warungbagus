/* Service worker: hanya menyimpan "cangkang" aplikasi (halaman pembungkus + ikon).
   Aplikasi kasirnya sendiri (Apps Script) selalu dimuat dari internet, tidak pernah disimpan. */
var CACHE = 'kasir-shell-v2';
var SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  var u = new URL(r.url), scope = new URL('./', self.registration.scope).pathname;
  var isShell = u.pathname === scope || u.pathname === scope + 'index.html';
  if (r.mode === 'navigate' && !isShell) return;   // halaman lain di situs yang sama (mis. struk.html): biarkan normal
  if (r.mode === 'navigate') {            // halaman: internet dulu, cadangan dari cache
    e.respondWith(fetch(r).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put('./index.html', copy); }); } return res;
    }).catch(function () { return caches.match('./index.html'); }));
    return;
  }
  e.respondWith(caches.match(r).then(function (hit) { return hit || fetch(r); }));
});

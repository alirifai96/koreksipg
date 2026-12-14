/* KoreksiPG — service worker: aset statis cache-dulu + segarkan di latar.
   Permintaan ke Google Apps Script (API) TIDAK PERNAH di-cache. Naikkan VERSI setiap rilis. */
var VERSI = 'koreksipg-v1.1.0';
var ASET = ['./', './index.html', './css/style.css?v=1.1.0', './js/config.js?v=1.1.0', './js/ikon.js?v=1.1.0', './js/inti.js?v=1.1.0',
  './js/kamera.js?v=1.1.0', './js/hal-guru.js?v=1.1.0', './js/hal-admin.js?v=1.1.0', './js/app.js?v=1.1.0', './manifest.json', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== VERSI; }).map(function (x) { return caches.delete(x); })); }));
  self.clients.claim();
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;              // API GAS & domain lain: langsung jaringan
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (r) { var c = r.clone(); caches.open(VERSI).then(function (x) { x.put('./index.html', c); }); return r; })
      .catch(function () { return caches.match('./index.html'); }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    var jaringan = fetch(req).then(function (r) { if (r.ok) { var c = r.clone(); caches.open(VERSI).then(function (x) { x.put(req, c); }); } return r; }).catch(function () { return hit; });
    return hit || jaringan;
  }));
});

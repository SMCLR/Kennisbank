/* Service worker: network-first met cache-fallback voor same-origin GET. */
var CACHE = 'tkb-shell-v19';
var SHELL = [
  './', './index.html', './css/app.css', './css/secret.css', './js/core.js', './js/app.js', './js/theme-init.js',
  './data/articles.js', './manifest.webmanifest', './icons/icon.svg'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return Promise.all(SHELL.map(function (u) { return cache.add(u).catch(function () { /* bestand ontbreekt: overslaan */ }); }));
    }).then(function () { return self.skipWaiting(); }).catch(function () {})
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); }).catch(function () {})
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;
  // cache: 'no-cache' laat de browser altijd bij de server navragen of er een nieuwere versie is,
  // ook als de host (zoals GitHub Pages) max-age=600 meestuurt. Zo zie je een update direct.
  var fresh;
  try { fresh = new Request(req, { cache: 'no-cache' }); } catch (e) { fresh = req; }
  event.respondWith(
    fetch(fresh).then(function (res) {
      if (res && res.ok && res.type === 'basic') {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { return c.put(req, copy); }).catch(function () {});
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      });
    })
  );
});

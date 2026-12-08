/* Service worker: stale-while-revalidate voor shell/data, network-first voor HTML & versiecheck. */
var CACHE = 'tkb-shell-v37';
var SHELL = [
  './', './index.html', './css/app.css', './css/secret.css', './js/core.js', './js/app.js', './js/theme-init.js',
  './data/index.json', './manifest.webmanifest', './icons/icon.svg'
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
  // Versiecheck en cache-bustende requests altijd rechtstreeks via netwerk.
  if (url.pathname.endsWith('/version.json') || url.search.indexOf('_=') >= 0) return;

  function fetchAndCache() {
    return fetch(req).then(function (res) {
      if (res && res.ok && res.type === 'basic') {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { return c.put(req, copy); }).catch(function () {});
      }
      return res;
    });
  }

  // Navigatie (index.html): network-first met snelle cache-fallback.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetchAndCache().catch(function () {
        return caches.match('./index.html').then(function (hit) { return hit || Response.error(); });
      })
    );
    return;
  }

  // Statische assets en data-chunks: direct uit cache, en op de achtergrond verversen.
  event.respondWith(
    caches.match(req).then(function (cached) {
      var net = fetchAndCache().catch(function () { return cached || Response.error(); });
      if (cached) {
        event.waitUntil(net);
        return cached;
      }
      return net;
    })
  );
});

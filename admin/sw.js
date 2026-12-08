/* NBFCEXPERT Admin — service worker (offline shell + PWA installability).
   Bump CACHE_VERSION whenever admin assets change materially. */
var CACHE_VERSION = "nbfc-admin-v6";
var CORE = [
  "./",
  "./index.html",
  "./app.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  "../images/logo.png",
  "../images/logo-white.png",
  "../css/admin.css",
  "../js/admin.js",
  "../js/calendar.js",
  "../js/pwa.js",
  "../favicon.svg"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(function (cache) {
      return Promise.all(CORE.map(function (url) {
        return cache.add(url).catch(function () { /* best-effort precache */ });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE_VERSION ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return; // never intercept form/backend POSTs
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // fonts, QR API etc. go to network

  // Network-first so dashboard updates arrive, cache fallback when offline.
  event.respondWith(
    fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE_VERSION).then(function (cache) { cache.put(req, copy); });
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        return hit || caches.match("./index.html");
      });
    })
  );
});

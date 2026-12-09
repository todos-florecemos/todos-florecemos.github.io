/* Todos Florecemos: guarda las páginas para usarlas sin internet. No es una app instalable (no hay manifest). */
var CACHE = "tf-__VERSION__";
var PRECACHE = __PRECACHE__;
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(PRECACHE.map(function (u) { return c.add(new Request(u, { cache: "reload" })).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf("tf-") === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;           // Firebase y otros sitios: directo a internet
  if (/panel\.html$/.test(u.pathname) || /\.pdf$/.test(u.pathname)) return;  // el panel y los PDF siempre en línea
  if (r.mode === "navigate") {
    // Páginas: primero internet (para ver lo más nuevo); sin señal, la copia guardada.
    e.respondWith(fetch(r).then(function (res) {
      var copia = res.clone(); if (res.ok) caches.open(CACHE).then(function (c) { c.put(u.pathname === "/" ? "./" : r, copia); });
      return res;
    }).catch(function () {
      return caches.match(r, { ignoreSearch: true }).then(function (x) { return x || caches.match("sin-internet.html"); });
    }));
    return;
  }
  // Archivos (CSS, JS, dibujos): la copia guardada y, de paso, se actualiza.
  e.respondWith(caches.match(r).then(function (x) {
    var red = fetch(r).then(function (res) { if (res.ok) { var c2 = res.clone(); caches.open(CACHE).then(function (c) { c.put(r, c2); }); } return res; });
    if (x) { red.catch(function () {}); return x; }
    return red;
  }));
});

/* Todos Florecemos: guarda las páginas para usarlas sin internet, en el navegador y en la app instalada. */
var CACHE = "tf-__VERSION__";
var PRECACHE = __PRECACHE__;
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    // Lo que ya se bajó en un intento anterior no se repite. Un dibujo que falle se perdona; si falta una página,
    // un programa o los estilos, la instalación se cancela: sigue la versión anterior completa y se intenta otro día.
    function baja(u) { return c.match(u).then(function (x) { return x || c.add(new Request(u, { cache: "reload" })); }); }
    return Promise.all(PRECACHE.map(function (u) {
      return baja(u).catch(function () { return baja(u); }).catch(function (e) { if (!/\.(png|webp|svg|woff2)$/.test(u)) throw e; });
    }));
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
  if (/panel\.html$/.test(u.pathname) || /\.(pdf|mp4)$/.test(u.pathname)) return;  // el panel, los PDF y los videos de señas siempre en línea
  if (r.mode === "navigate") {
    // Páginas: primero internet (para ver lo más nuevo); sin señal, la copia guardada.
    e.respondWith(fetch(r, { cache: "no-cache" }).then(function (res) {
      var copia = res.clone(); if (res.ok) caches.open(CACHE).then(function (c) { c.put(u.pathname === "/" ? "./" : r, copia); });
      return res;
    }).catch(function () {
      return caches.match(r, { ignoreSearch: true }).then(function (x) { return x || caches.match("sin-internet.html"); });
    }));
    return;
  }
  // Archivos con ?v= (CSS y JS con su versión): la copia guardada sirve, porque si cambian cambia la dirección.
  if (/[?&]v=/.test(u.search) || u.pathname.indexOf("/twemoji/") >= 0 || u.pathname.indexOf("/arasaac/") >= 0) {
    e.respondWith(caches.match(r).then(function (x) {
      return x || fetch(r).then(function (res) { if (res.ok) { var c2 = res.clone(); caches.open(CACHE).then(function (c) { c.put(r, c2); }); } return res; });
    }));
    return;
  }
  // Lo demás (dibujos, mascota, datos): primero internet para ver lo más nuevo; sin señal, la copia guardada.
  e.respondWith(fetch(r, { cache: "no-cache" }).then(function (res) {
    if (res.ok) { var c2 = res.clone(); caches.open(CACHE).then(function (c) { c.put(r, c2); }); }
    return res;
  }).catch(function () { return caches.match(r, { ignoreSearch: true }); }));
});

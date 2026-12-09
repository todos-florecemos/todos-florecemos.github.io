/* Todos Florecemos: guarda las páginas para usarlas sin internet. No es una app instalable (no hay manifest). */
var CACHE = "tf-df5207c798";
var PRECACHE = ["./", "actividades.html", "alumnos.html", "calma.html", "calma.js?v=86ff6e84", "certificado.js?v=d22d82f8", "comunicacion.html", "cuentos.html", "cuentos.js?v=b213fcf6", "estilos.css?v=624f5619", "index.html", "juegos.html", "juegos.js?v=7af66f93", "leo-a.html", "leo-b.html", "leo-ca.html", "leo-ce.html", "leo-ch.html", "leo-cl-cr.html", "leo-d.html", "leo-e.html", "leo-enie.html", "leo-f.html", "leo-fl-fr.html", "leo-ga.html", "leo-ge.html", "leo-gl-gr.html", "leo-gue.html", "leo-h.html", "leo-i.html", "leo-j.html", "leo-kwx.html", "leo-l.html", "leo-ll.html", "leo-m.html", "leo-n.html", "leo-o.html", "leo-p.html", "leo-pl-bl.html", "leo-pr-br.html", "leo-que.html", "leo-r.html", "leo-s.html", "leo-t.html", "leo-tr-dr.html", "leo-u.html", "leo-v.html", "leo-y.html", "leo-z.html", "leo.html", "leo.js?v=c9cb7b8b", "nube.js?v=44328560", "sin-internet.html", "sitio.js?v=a645ea86", "tablero.js?v=af760265", "vida-diaria.html"];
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

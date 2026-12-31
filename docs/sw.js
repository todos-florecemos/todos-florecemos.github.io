/* Todos Florecemos: guarda las páginas para usarlas sin internet, en el navegador y en la app instalada. */
var CACHE = "tf-e49a5ce824";
var PRECACHE = ["./", "actividades.html", "alumnos.html", "app.html", "app/apple-180.png", "app/icono-192.png", "aprende.css?v=df416310", "aprende.html", "aprende.js?v=06908bf3", "arasaac/abrazo.png", "arasaac/abuela.png", "arasaac/abuelo.png", "arasaac/adios.png", "arasaac/agua.png", "arasaac/alto.png", "arasaac/amigo.png", "arasaac/ayuda.png", "arasaac/bano.png", "arasaac/banqueta.png", "arasaac/bebe.png", "arasaac/calcetines.png", "arasaac/camion.png", "arasaac/cansado.png", "arasaac/cantar.png", "arasaac/casa.png", "arasaac/cepillar.png", "arasaac/cepillo.png", "arasaac/comer.png", "arasaac/computadora.png", "arasaac/correr.png", "arasaac/cruzar.png", "arasaac/cuchara.png", "arasaac/descansar.png", "arasaac/doctor.png", "arasaac/educacion-fisica.png", "arasaac/elegir.png", "arasaac/enfermo.png", "arasaac/enjuagar-boca.png", "arasaac/enjuagar-manos.png", "arasaac/enojado.png", "arasaac/escuela.png", "arasaac/espejo.png", "arasaac/feliz.png", "arasaac/fregadero.png", "arasaac/gracias.png", "arasaac/hola.png", "arasaac/iglesia.png", "arasaac/ir-a-casa.png", "arasaac/jabon.png", "arasaac/jugar.png", "arasaac/juguete.png", "arasaac/lavar-cepillo.png", "arasaac/lavar-manos.png", "arasaac/leer.png", "arasaac/llegar.png", "arasaac/lonche.png", "arasaac/maestra.png", "arasaac/mama.png", "arasaac/matematicas.png", "arasaac/miedo.png", "arasaac/mirar.png", "arasaac/mojar-manos.png", "arasaac/musica.png", "arasaac/no-se.png", "arasaac/no.png", "arasaac/otra-vez.png", "arasaac/pantalon.png", "arasaac/papa.png", "arasaac/parque.png", "arasaac/pasta.png", "arasaac/patio.png", "arasaac/pintar.png", "arasaac/plato.png", "arasaac/playera.png", "arasaac/por-favor.png", "arasaac/recoger.png", "arasaac/ropa-interior.png", "arasaac/secar-manos.png", "arasaac/semaforo-verde.png", "arasaac/sentarse.png", "arasaac/si.png", "arasaac/silencio.png", "arasaac/tallar.png", "arasaac/tienda.png", "arasaac/trabajar.png", "arasaac/triste.png", "arasaac/yo.png", "arasaac/zapatos.png", "buscar.html", "buscar.js?v=6622afae", "buscar.json?v=3c6f06c5", "calma.html", "calma.js?v=58bf1068", "certificado.js?v=9270e102", "ciencia.html", "ciencia.js?v=50afe9ac", "clase.js?v=b8fe9d0a", "comunicacion.html", "cuentos.html", "cuentos.js?v=55651a9b", "cuentos/amigo-1.webp", "cuentos/amigo-2.webp", "cuentos/amigo-3.webp", "cuentos/amigo-4.webp", "cuentos/amigo-5.webp", "cuentos/amigo-6.webp", "cuentos/ayuda-1.webp", "cuentos/ayuda-2.webp", "cuentos/ayuda-3.webp", "cuentos/ayuda-4.webp", "cuentos/ayuda-5.webp", "cuentos/ayuda-6.webp", "cuentos/cambio-salon-1.webp", "cuentos/cambio-salon-2.webp", "cuentos/cambio-salon-3.webp", "cuentos/cambio-salon-4.webp", "cuentos/cambio-salon-5.webp", "cuentos/cambio-salon-6.webp", "cuentos/cambio-salon-7.webp", "cuentos/medico-1.webp", "cuentos/medico-2.webp", "cuentos/medico-3.webp", "cuentos/medico-4.webp", "cuentos/medico-5.webp", "cuentos/medico-6.webp", "cuentos/medico-7.webp", "cuentos/perder-1.webp", "cuentos/perder-2.webp", "cuentos/perder-3.webp", "cuentos/perder-4.webp", "cuentos/perder-5.webp", "cuentos/perder-6.webp", "cuentos/ruido-1.webp", "cuentos/ruido-2.webp", "cuentos/ruido-3.webp", "cuentos/ruido-4.webp", "cuentos/ruido-5.webp", "cuentos/ruido-6.webp", "cuentos/simulacro-1.webp", "cuentos/simulacro-2.webp", "cuentos/simulacro-3.webp", "cuentos/simulacro-4.webp", "cuentos/simulacro-5.webp", "cuentos/simulacro-6.webp", "cuentos/turno-1.webp", "cuentos/turno-2.webp", "cuentos/turno-3.webp", "cuentos/turno-4.webp", "cuentos/turno-5.webp", "cuentos/turno-6.webp", "cuerpo.html", "cuerpo.js?v=a4224cf2", "dibujos/crisalida.svg", "dibujos/toalla.svg", "elige.html", "elige.js?v=030b0f4e", "estilos.css?v=2b7586bf", "favicon.png", "hogar.css?v=46611dcc", "hogar.js?v=7240c28a", "index.html", "jardin.js?v=1ccc2c2d", "juegos-senas.html", "juegos-senas.js?v=3310da4c", "juegos.html", "juegos.js?v=1b727e23", "leo-a.html", "leo-b.html", "leo-ca.html", "leo-ce.html", "leo-ch.html", "leo-cl-cr.html", "leo-d.html", "leo-e.html", "leo-enie.html", "leo-f.html", "leo-fl-fr.html", "leo-ga.html", "leo-ge.html", "leo-gl-gr.html", "leo-gue.html", "leo-h.html", "leo-i.html", "leo-j.html", "leo-kwx.html", "leo-l.html", "leo-ll.html", "leo-m.html", "leo-n.html", "leo-o.html", "leo-p.html", "leo-pl-bl.html", "leo-pr-br.html", "leo-que.html", "leo-r.html", "leo-s.html", "leo-t.html", "leo-tr-dr.html", "leo-u.html", "leo-v.html", "leo-y.html", "leo-z.html", "leo.html", "leo.js?v=a43d9acc", "letras/andika-400.woff2", "letras/andika-700.woff2", "letras/atkinson-400.woff2", "letras/atkinson-700.woff2", "letras/grandstander.woff2", "lluvi-ayuda.js?v=95e8631b", "manifest.webmanifest", "mates.html", "mates.js?v=bef02f40", "musica.html", "musica.js?v=3af4de5d", "nube.js?v=1361ccef", "perfil.html", "sin-internet.html", "sitio.js?v=d3d7e0c0", "tablero.js?v=1e8e9238", "tiempo.html", "tiempo.js?v=08e6fd41", "trazar.html", "trazar.js?v=032268e2", "vida-diaria.html", "visual.css?v=2baca4c8", "visual/alumnos.webp", "visual/biznaga.webp", "visual/brote.webp", "visual/calma.webp", "visual/celular.webp", "visual/cepillo.webp", "visual/dalia.webp", "visual/familias.webp", "visual/juegos.webp", "visual/leer.webp", "visual/libro.webp", "visual/lupa.webp", "visual/maestros.webp", "visual/maguey.webp", "visual/marca.webp", "visual/material.webp", "visual/mochila.webp", "visual/nopal.webp", "visual/pie.webp", "visual/pintura.webp", "visual/portada-cel.webp", "visual/portada.webp", "visual/regadera.webp", "visual/salvia.webp", "visual/taza.webp", "visual/telefono.webp", "visual/trompo.webp", "zacatecas.html", "zacatecas.js?v=86d6e279"];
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

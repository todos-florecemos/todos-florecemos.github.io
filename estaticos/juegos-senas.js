/* Juegos de señas con los videos de la maestra: «Adivina la seña» y memorama.
   Datos: window.AP_DATOS (juegos_senas() en aprender.py, contenido/juegos-senas.yaml).
   Sin límite de tiempo y con reintentos. Los videos no se guardan en el celular: hace falta internet. */
(function () {
  var caja = document.getElementById("juego-senas");
  if (!caja || !window.AP) return;
  var el = AP.el, mezcla = AP.mezcla, D = window.AP_DATOS, POR = {};
  D.senas.forEach(function (s) { POR[s.v] = s; });

  function juntas(grupos, a, b) { return grupos.some(function (g) { return g.indexOf(a.v) >= 0 && g.indexOf(b.v) >= 0; }); }
  function parecidas(a, b) { return juntas(D.parecidas, a, b); }
  function chocan(a, b) { return juntas(D.chocan, a, b); }
  function mayus(t) { return t.replace(/^([¿¡]?)(.)/, function (_, s, l) { return s + l.toUpperCase(); }); }
  function cita(s) { return "«" + mayus(s.p) + "»"; }

  /* ---------- video ---------- */
  function sinVideo() {
    if (caja.querySelector(".js-sin-video")) return;
    caja.insertBefore(el("p", { class: "tarjeta amarillo js-sin-video", role: "status", texto: "📡 El video no cargó. Este juego necesita internet: revisa tu señal y vuelve a intentarlo." }), caja.firstChild);
  }
  /* Video sin controles: se toca para verlo o pausarlo. La etiqueta no dice la respuesta. */
  function video(v, etiqueta, unaVez) {
    var vi = el("video", { src: "senas/" + v + ".mp4", poster: "senas/" + v + ".jpg", playsinline: true, preload: "none", width: "360", height: "640", loop: !unaVez, "aria-hidden": "true" });
    vi.muted = true;
    var b = el("button", { type: "button", class: "js-video", "aria-label": etiqueta }, [vi, el("span", { class: "js-play", "aria-hidden": "true" })]);
    vi.addEventListener("play", function () { b.classList.add("anda"); });
    vi.addEventListener("pause", function () { b.classList.remove("anda"); });
    vi.addEventListener("error", sinVideo);
    b.addEventListener("click", function () { if (vi.paused) reproduce(vi); else vi.pause(); });
    b.video = vi;
    return b;
  }
  function reproduce(vi) { var p = vi.play(); if (p) p.catch(function () {}); }
  function empieza(vi) { if (!AP.sinMovimiento()) reproduce(vi); }
  function lento() { return el("button", { type: "button", class: "boton sec chico sena-lento", "aria-pressed": "false", texto: "🐢 Más lento" }); }
  function unVideo(v) {
    var b = video(v, "Video de la seña. Toca para ver o pausar");
    empieza(b.video);
    return el("div", { class: "sena-video js-grande" }, [b, lento()]);
  }
  /* Frase: un video tras otro, con un punto por seña. */
  function frase(lista) {
    var i = 0, b = video(lista[0], "Video de la frase. Toca para ver o pausar", true), vi = b.video;
    var puntos = el("p", { class: "js-puntos", "aria-hidden": "true" }, lista.map(function () { return el("span"); }));
    function pon(k) { i = k; vi.src = "senas/" + lista[k] + ".mp4"; vi.poster = "senas/" + lista[k] + ".jpg"; marca(); }
    function marca() { [].forEach.call(puntos.children, function (p, k) { p.className = k === i ? "va" : ""; }); }
    vi.addEventListener("ended", function () { if (i < lista.length - 1) { pon(i + 1); reproduce(vi); } else pon(0); });
    marca(); empieza(vi);
    return el("div", { class: "sena-video js-grande" }, [b, puntos, lento()]);
  }

  /* ---------- Adivina la seña ---------- */
  /* Las otras opciones. prefiere: cuántas parecidas meter; evita(a, b): las que no pueden salir juntas. */
  function otras(s, lista, cuantas, prefiere, evita) {
    var r = [], resto = mezcla(lista.filter(function (x) { return x !== s && !(evita && evita(s, x)); }));
    function mete(x) { if (r.length < cuantas && r.indexOf(x) < 0 && !r.some(function (y) { return evita && evita(x, y); })) r.push(x); }
    resto.filter(function (x) { return parecidas(s, x); }).slice(0, prefiere).forEach(mete);
    resto.forEach(mete);
    return mezcla(r.concat([s]));
  }
  function preguntas(n) {
    var conE = D.senas.filter(function (s) { return s.e; }), conS = D.senas.filter(function (s) { return s.s; });
    if (n === "preescolar") return mezcla(conE).slice(0, 5).map(function (s) { return { t: "dibujo", s: s, o: otras(s, conE, 2, 0, parecidas) }; });
    if (n === "primaria") {
      return mezcla(D.senas).slice(0, 8).map(function (s, i) {
        return i % 3 === 2 ? { t: "busca", s: s, o: otras(s, D.senas, 1, 1) } : { t: "palabra", s: s, o: otras(s, D.senas, 3, 2) };
      });
    }
    var pistas = mezcla(conS).slice(0, 3), palabras = mezcla(D.senas.filter(function (s) { return pistas.indexOf(s) < 0; })).slice(0, 3), frs = mezcla(D.frases).slice(0, 3), l = [];
    for (var i = 0; i < 3; i++) {
      if (palabras[i]) l.push({ t: "palabra", s: palabras[i], o: otras(palabras[i], D.senas, 3, 3) });
      if (pistas[i]) l.push({ t: "pista", s: pistas[i], o: otras(pistas[i], conS, 2, 1, chocan) });
      if (frs[i]) l.push({ t: "frase", s: frs[i], o: mezcla(mezcla(D.frases.filter(function (f) { return f !== frs[i]; })).slice(0, 2).concat([frs[i]])) });
    }
    return l;
  }
  var ENUNCIADO = {
    dibujo: function () { return "Mira la seña. ¿Qué dice la maestra?"; },
    palabra: function () { return "¿Qué quiere decir esta seña?"; },
    busca: function (s) { return "¿En cuál video dice " + cita(s) + "?"; },
    pista: function (s) { return s.s + ". ¿Cuál seña es?"; },
    frase: function (s) { return "La maestra hace " + s.v.length + " señas seguidas. ¿Qué dijo?"; }
  };

  function adivina() {
    var n = AP.nivel(), lista = preguntas(n), i = 0, bien = 0, repaso = [];
    function anota(s) { (Array.isArray(s.v) ? s.v.map(function (v) { return POR[v]; }) : [s]).forEach(function (x) { if (repaso.indexOf(x) < 0) repaso.push(x); }); }
    function pregunta() {
      var q = lista[i], enVideo = q.t === "busca" || q.t === "pista", intentos = 0, listo = false;
      var texto = ENUNCIADO[q.t](q.s), r = el("div", { class: "ap-retro", "aria-live": "polite" }), pie = el("div", { class: "botones centro" });
      var titulo = el("p", { class: "ap-q", tabindex: "-1", texto: texto });
      caja.textContent = "";
      caja.appendChild(el("p", { class: "suave js-cuenta", texto: "Pregunta " + (i + 1) + " de " + lista.length }));
      caja.appendChild(el("div", { class: "ap-lee" }, [titulo, AP.botonVoz(texto, "Escuchar la pregunta")]));
      var ops = el("div", { class: enVideo ? "js-elige" : "ap-opciones-r js-ops" + (q.t === "dibujo" ? " js-dibujos" : "") });
      function elige(o, b) {
        if (listo || b.disabled) return;
        if (o !== q.s) {
          intentos++; b.classList.add("mal"); b.disabled = true; anota(q.s);
          AP.retro(r, AP.calma(), false);
          return;
        }
        listo = true; if (!intentos) bien++;
        b.classList.add("bien"); ops.querySelectorAll(".ap-op").forEach(function (x) { x.disabled = true; });
        AP.retro(r, AP.animo() + (q.t === "frase" ? " Dijo: " + q.s.t : " Es " + cita(q.s) + ".") + " Ahora hazla tú con tus manos.", true);
        pie.appendChild(el("button", { type: "button", class: "boton", texto: i < lista.length - 1 ? "Siguiente ➡️" : "Terminar ✅", onclick: sigue }));
        pie.firstChild.focus({ preventScroll: true });
        pie.scrollIntoView({ block: "nearest", behavior: AP.sinMovimiento() ? "auto" : "smooth" });
      }
      q.o.forEach(function (o, k) {
        var b;
        if (enVideo) {
          var v = video(o.v, "Video " + (k + 1) + ". Toca para ver o pausar");
          b = el("button", { type: "button", class: "ap-op", texto: "Es el " + (k + 1) });
          ops.appendChild(el("div", { class: "sena-video" }, [v, b]));
        } else if (q.t === "dibujo") {
          b = el("button", { type: "button", class: "ap-op" }, [el("span", { class: "js-e", "aria-hidden": "true", texto: o.e }), el("span", { texto: mayus(o.p) })]);
          ops.appendChild(b);
        } else { b = el("button", { type: "button", class: "ap-op", texto: q.t === "frase" ? o.t : mayus(o.p) }); ops.appendChild(b); }
        b.addEventListener("click", function () { elige(o, b); });
      });
      if (enVideo) { caja.appendChild(el("p", { class: "suave", texto: "Toca cada video para verlo y luego elige." })); caja.appendChild(ops); }
      else caja.appendChild(el("div", { class: "js-pregunta" }, [q.t === "frase" ? frase(q.s.v) : unVideo(q.s.v), ops]));
      caja.appendChild(r); caja.appendChild(pie);
      if (i) titulo.focus({ preventScroll: true });
      if (n === "preescolar" && i) AP.hablar(texto);
    }
    function sigue() {
      i++;
      if (i < lista.length) { pregunta(); caja.scrollIntoView({ block: "start" }); return; }
      AP.finRonda(caja, "juegos-senas:adivina-" + n, bien, lista.length, adivina, "¡Terminaste de adivinar!");
      if (repaso.length) {
        caja.appendChild(el("h3", { texto: "🪞 Para repasar" }));
        caja.appendChild(el("p", { class: "suave", texto: "Estas te costaron más. Míralas otra vez e imítalas." }));
        caja.appendChild(el("div", { class: "js-elige" }, repaso.map(function (s) {
          return el("div", { class: "sena-video" }, [video(s.v, "Video de la seña " + s.p), el("strong", { texto: mayus(s.p) })]);
        })));
      }
      caja.scrollIntoView({ block: "start" });
    }
    pregunta();
  }

  /* ---------- memorama ---------- */
  function memorama() {
    var n = AP.nivel(), pares = n === "preescolar" ? 4 : n === "primaria" ? 6 : 8, elegidas = [];
    var evita = n === "preescolar" ? parecidas : n === "secundaria" ? chocan : null;
    mezcla(D.senas.filter(function (s) { return n === "preescolar" ? s.e : n === "secundaria" ? s.s : true; })).forEach(function (s) {
      if (elegidas.length < pares && !elegidas.some(function (x) { return evita && evita(s, x); })) elegidas.push(s);
    });
    pares = elegidas.length;
    var cartas = [], abiertas = [], hechas = 0, vueltas = 0;
    elegidas.forEach(function (s) { cartas.push({ s: s, c: "video" }, { s: s, c: n === "preescolar" ? "video" : n === "primaria" ? "palabra" : "pista" }); });
    caja.textContent = "";
    var texto = n === "preescolar" ? "Encuentra las dos señas iguales." : n === "primaria" ? "Junta cada seña con su palabra." : "Junta cada seña con la pista que le toca.";
    caja.appendChild(el("div", { class: "ap-lee" }, [el("p", { class: "ap-q", texto: texto }), AP.botonVoz(texto, "Escuchar la instrucción")]));
    var estado = el("p", { class: "suave", "aria-live": "polite", texto: "Parejas: 0 de " + pares }), r = el("div", { class: "ap-retro js-retro-memo", "aria-live": "polite" });
    var rej = el("div", { class: "zac-memo js-memo" });
    function cierra() { abiertas.forEach(function (x) { x.cierra(); }); abiertas = []; }
    mezcla(cartas).forEach(function (ca, i) {
      var vi = null, frente = el("span", { class: "zac-frente", "aria-hidden": "true" }), nombre = "Carta " + (i + 1);
      var b = el("button", { type: "button", class: "zac-carta", "aria-label": nombre + ", boca abajo" }, [el("span", { class: "zac-reverso", "aria-hidden": "true", texto: "🤟" }), frente]);
      if (ca.c === "video") {
        frente.classList.add("js-carta-video");
        vi = el("video", { playsinline: true, preload: "none", loop: true, width: "360", height: "640", "aria-hidden": "true" });
        vi.muted = true; vi.addEventListener("error", sinVideo); frente.appendChild(vi);
      } else frente.appendChild(el(ca.c === "palabra" ? "strong" : "small", { texto: ca.c === "palabra" ? mayus(ca.s.p) : ca.s.s }));
      var yo = { s: ca.s, b: b,
        cierra: function () { if (vi) vi.pause(); b.classList.remove("abierta"); b.setAttribute("aria-label", nombre + ", boca abajo"); },
        hecha: function () {
          b.classList.add("hecha"); b.setAttribute("aria-label", nombre + ", pareja encontrada: " + ca.s.p);
          if (vi) frente.appendChild(el("span", { class: "js-letrero", texto: mayus(ca.s.p) }));
        } };
      b.addEventListener("click", function () {
        // Una pareja ya encontrada se puede volver a ver.
        if (b.classList.contains("hecha")) { if (vi) { if (vi.paused) reproduce(vi); else vi.pause(); } return; }
        if (abiertas.length === 2) { var era = abiertas.indexOf(yo) >= 0; cierra(); r.textContent = ""; r.className = "ap-retro js-retro-memo"; if (era) return; }
        else if (abiertas.indexOf(yo) >= 0) { if (vi) reproduce(vi); return; }
        b.classList.add("abierta");
        b.setAttribute("aria-label", nombre + ": " + (vi ? "video de una seña" : ca.c === "palabra" ? ca.s.p : ca.s.s));
        if (vi) { if (!vi.getAttribute("src")) { vi.poster = "senas/" + ca.s.v + ".jpg"; vi.src = "senas/" + ca.s.v + ".mp4"; } reproduce(vi); }
        abiertas.push(yo);
        if (abiertas.length < 2) return;
        vueltas++;
        var a = abiertas[0], z = abiertas[1];
        if (a.s !== z.s) { r.className = "ap-retro js-retro-memo suave"; r.textContent = "No son pareja. Míralas con calma y toca otra carta para seguir."; return; }
        a.hecha(); z.hecha(); abiertas = []; hechas++;
        estado.textContent = "Parejas: " + hechas + " de " + pares;
        AP.retro(r, "¡Pareja! Es " + cita(a.s) + ".", true);
        if (hechas === pares) {
          caja.appendChild(el("div", { class: "botones centro" }, [el("button", { type: "button", class: "boton", texto: "Terminar ✅", onclick: function () {
            AP.finRonda(caja, "juegos-senas:memorama-" + n, pares, Math.max(pares, vueltas - Math.round(pares * 0.5)), memorama, "¡Encontraste todas las parejas!");
            caja.scrollIntoView({ block: "start" });
          } })]));
        }
      });
      rej.appendChild(b);
    });
    caja.appendChild(estado); caja.appendChild(rej); caja.appendChild(r);
  }

  // En las preguntas con varios videos, al tocar uno se detienen los demás (las clases .sena-video de sitio.js).
  var vista = AP.pestanas("js", pinta);
  function pinta(q) { (q || vista()) === "memorama" ? memorama() : adivina(); if (navigator.onLine === false) sinVideo(); }
  AP.alCambiarNivel(function () { pinta(); });
  pinta();
})();

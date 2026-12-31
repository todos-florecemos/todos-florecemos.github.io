/* Aprende jugando: lo que comparten las 9 actividades.
   Nivel (tf-nivel, el mismo de los juegos), voz, aviso con Lluvi, sonidos cortos y flores en el jardín (tf-progreso). */
(function () {
  var html = document.documentElement, J = window.TFJardin;
  var NIV = ["preescolar", "primaria", "secundaria"];
  function leer(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function guardar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  function el(tag, attrs, hijos) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === "texto") n.textContent = v;
      else if (k === "html") n.innerHTML = v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    });
    (hijos || []).forEach(function (h) { if (h != null && h !== false) n.appendChild(typeof h === "string" || typeof h === "number" ? document.createTextNode(String(h)) : h); });
    return n;
  }
  function mezcla(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function azar(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function uno(l) { return l[Math.floor(Math.random() * l.length)]; }

  /* ---------- nivel ---------- */
  var nivel = J.nivel();
  var elegido = NIV.indexOf(nivel) >= 0;
  if (!elegido) nivel = "primaria";
  var oyentes = [];
  function ponNivel(n, avisar) {
    nivel = n; html.setAttribute("data-ap", n);
    document.querySelectorAll("[data-ap-nivel]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.apNivel === n)); });
    document.querySelectorAll(".ap-nivel").forEach(function (c) { c.classList.toggle("sin-elegir", !elegido); });
    if (avisar) oyentes.forEach(function (f) { f(n); });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-ap-nivel]");
    if (!b) return;
    elegido = true; J.ponNivel(b.dataset.apNivel); ponNivel(b.dataset.apNivel, true);
  });
  ponNivel(nivel, false);

  /* ---------- voz ---------- */
  function hablar(texto) {
    if (!("speechSynthesis" in window) || !texto) return;
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(texto);
    u.lang = "es-MX"; u.rate = nivel === "preescolar" ? 0.85 : 0.95;
    var v = speechSynthesis.getVoices().filter(function (x) { return /^es/i.test(x.lang); });
    if (v.length) u.voice = v.find(function (x) { return /MX|419|US/.test(x.lang); }) || v[0];
    speechSynthesis.speak(u);
  }
  function botonVoz(fn, etiqueta) {
    if (!("speechSynthesis" in window)) return null;
    return el("button", { type: "button", class: "voz", "aria-label": etiqueta || "Escuchar", onclick: function () { hablar(typeof fn === "function" ? fn() : fn); } }, ["🔊"]);
  }

  /* ---------- sonidos cortos (respetan «sin sonido» de los ajustes) ---------- */
  var ctx = null;
  function audio() {
    if (!ctx) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function tono(f, dur, tipo, vol, cuando) {
    var a = audio(); if (!a) return;
    var t = a.currentTime + (cuando || 0), o = a.createOscillator(), g = a.createGain();
    o.type = tipo || "sine"; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.25, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.3));
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + (dur || 0.3) + 0.05);
  }
  function sonido(bien) {
    var aj = leer("tf-ajustes", {});
    if (aj.silencio || aj.sinSonido) return;
    // Equivocarse no suena: solo se ve el mensaje de ánimo.
    if (bien) { tono(660, 0.15, "sine", 0.18); tono(880, 0.25, "sine", 0.18, 0.12); }
  }

  /* ---------- aviso con Lluvi ---------- */
  function retro(caja, texto, bien, decir) {
    if (!caja) return;
    caja.className = "ap-retro retro con-lluvi " + (bien ? "ok" : "mal");
    caja.textContent = "";
    caja.appendChild(el("img", { class: "retro-lluvi", src: "mascota/lluvi-" + (bien ? "feliz" : "calma") + ".svg", alt: "", width: "44", height: "43" }));
    caja.appendChild(el("span", { texto: texto }));
    sonido(bien);
    if (decir !== false && (nivel === "preescolar" || decir)) hablar(texto);
  }
  var ANIMOS = ["¡Muy bien!", "¡Eso es!", "¡Lo lograste!", "¡Excelente!", "¡Qué bien lo hiciste!"];
  var CALMA = ["Casi. Inténtalo otra vez.", "Respira y prueba de nuevo.", "Todavía no, pero vas bien.", "Revisa con calma, tú puedes."];

  /* ---------- seguir y terminar: igual que en los juegos ---------- */
  // El alumno decide cuándo seguir. El botón sale debajo del aviso y se quita solo al tocarlo.
  function quitaSigue(r) { var n = r.nextElementSibling; if (n && n.classList.contains("ap-sigue")) n.remove(); }
  function sigue(r, ultimo, fn) {
    quitaSigue(r);
    var b = el("button", { type: "button", class: "boton siguiente", texto: ultimo ? J.TERMINAR : J.SIGUIENTE, onclick: function () { caja.remove(); fn(); } });
    var caja = el("div", { class: "botones centro ap-sigue" }, [b]);
    r.after(caja); b.focus({ preventScroll: true }); b.scrollIntoView({ block: "nearest" });
    return b;
  }
  // ¿Ya acertó y falta tocar «Siguiente»? Mientras tanto no se vuelve a contar.
  function esperando(r) { var n = r.nextElementSibling; return !!(n && n.classList.contains("ap-sigue")); }

  /* ---------- flores en el jardín (las reglas están en jardin.js) ---------- */
  function anotar(id, ok, tot) {
    var k = id.split(":")[0], r = J.anotar({ id: id, tipo: "aprende-" + k, ok: ok, tot: tot });
    var hechas = leer("tf-aprende", {}); hechas[k] = (hechas[k] || 0) + 1; guardar("tf-aprende", hechas);
    return r;
  }
  function finRonda(caja, id, ok, tot, otraVez, texto) {
    var titulo = texto || "¡Terminaste la ronda!";
    caja.className = caja.className.replace(/\b(ap-retro|retro|con-lluvi|ok|mal)\b/g, " ").trim();
    caja.textContent = "";
    caja.appendChild(J.tarjetaFin({ r: anotar(id, ok, tot), titulo: titulo, detalle: tot > 1 ? "Aciertos: " + ok + " de " + tot : "", otraVez: otraVez,
      salir: { href: "aprende.html", texto: "🎒 Elegir otra actividad" } }));
    sonido(true);
    if (nivel === "preescolar") hablar(titulo + " Lluvi regó una flor en tu jardín.");
  }

  /* Pestañas simples: botones con data-<clave> dentro de .ap-pestanas */
  function pestanas(clave, f) {
    var bs = document.querySelectorAll(".ap-pestanas [data-" + clave + "]");
    var actual = null;
    bs.forEach(function (b) {
      b.addEventListener("click", function () {
        bs.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        actual = b.getAttribute("data-" + clave); history.replaceState(null, "", "#" + actual); f(actual);
      });
      if (b.getAttribute("aria-pressed") === "true") actual = b.getAttribute("data-" + clave);
    });
    function deHash() {
      var h = location.hash.slice(1), b = Array.prototype.find.call(bs, function (x) { return x.getAttribute("data-" + clave) === h; });
      if (!b || h === actual) return false;
      bs.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); actual = h; return true;
    }
    deHash();
    window.addEventListener("hashchange", function () { if (deHash()) f(actual); });
    return function () { return actual; };
  }

  // Hub: cuántas rondas lleva en cada actividad
  var hechas = leer("tf-aprende", {});
  document.querySelectorAll("[data-ap-hecho]").forEach(function (s) {
    var n = hechas[s.dataset.apHecho];
    if (n) { s.hidden = false; s.textContent = "🌸 " + n; s.setAttribute("aria-label", n + (n === 1 ? " ronda terminada" : " rondas terminadas")); }
  });

  window.AP = {
    el: el, mezcla: mezcla, azar: azar, uno: uno, hablar: hablar, botonVoz: botonVoz, tono: tono, audio: audio, sonido: sonido,
    retro: retro, anotar: anotar, finRonda: finRonda, sigue: sigue, quitaSigue: quitaSigue, esperando: esperando, pestanas: pestanas, leer: leer, guardar: guardar,
    animo: function () { return uno(ANIMOS); }, calma: function () { return uno(CALMA); },
    nivel: function () { return nivel; }, alCambiarNivel: function (f) { oyentes.push(f); },
    sinMovimiento: function () { return html.classList.contains("calma") || matchMedia("(prefers-reduced-motion: reduce)").matches; }
  };
})();

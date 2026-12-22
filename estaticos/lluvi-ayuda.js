/* Todos Florecemos: Lluvi, la ayudante de Actividades.
   Una gotita en la esquina que da pistas, lee en voz alta, anima y propone un descanso.
   Habla sola muy poco (al entrar una vez al día, después de dos errores seguidos, si pasa mucho rato
   sin tocar nada y al terminar). Todo lo demás pasa solo si el alumno la toca.
   Ajustes en localStorage «tf-lluvi»: {sola: false = no habla sola, oculta: true = escondida, dia}.
   Escucha el evento «tf-juego» que manda juegos.js y usa window.TFJuego (pista, abierto, tipo). */
(function () {
  if (window.TFLluvi) return;
  var html = document.documentElement;
  function leer() { try { return JSON.parse(localStorage.getItem("tf-lluvi")) || {}; } catch (e) { return {}; } }
  function guardar(x) { try { localStorage.setItem("tf-lluvi", JSON.stringify(x)); } catch (e) {} }
  function hoy() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  function azar(a) { return a[Math.floor(Math.random() * a.length)]; }
  function calma() { return html.classList.contains("calma") || matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function el(tag, attrs, hijos) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "texto") n.textContent = attrs[k];
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    });
    (hijos || []).forEach(function (h) { if (h) n.appendChild(typeof h === "string" ? document.createTextNode(h) : h); });
    return n;
  }
  function hablar(t) {
    if (window.TFJuego) return TFJuego.hablar(t);
    if (!("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(t); u.lang = "es-MX"; u.rate = 0.9; speechSynthesis.speak(u);
  }
  function enJuego() { return !!(window.TFJuego && TFJuego.abierto()); }

  var aj = leer();
  var caja = el("div", { class: "lluvi-ayuda no-imprimir", "data-sin-tw": "" });
  var texto = el("p", { class: "la-texto", "aria-live": "polite" });
  var acciones = el("div", { class: "la-acciones" });
  var burbuja = el("div", { class: "la-burbuja", id: "la-burbuja", role: "dialog", "aria-label": "Lluvi te ayuda", hidden: "" }, [
    el("div", { class: "la-cab" }, [
      el("strong", { texto: "Lluvi" }),
      el("button", { type: "button", class: "la-mini", "aria-label": "Escuchar lo que dice Lluvi", onclick: function () { hablar(texto.textContent); } }, ["🔊"]),
      el("button", { type: "button", class: "la-mini", "aria-label": "Cerrar", onclick: function () { cerrar(); boton.focus(); } }, ["✕"])
    ]),
    texto, acciones
  ]);
  var cara = el("img", { src: "mascota/lluvi-feliz.svg", alt: "", width: "58", height: "56" });
  var boton = el("button", { type: "button", class: "la-boton", "aria-label": "Lluvi, tu ayudante. Tócala si necesitas ayuda", "aria-expanded": "false", "aria-controls": "la-burbuja",
    onclick: function () { burbuja.hidden ? menu() : cerrar(); } }, [cara]);
  var volver = el("button", { type: "button", class: "la-volver", "aria-label": "Llamar a Lluvi", title: "Llamar a Lluvi", onclick: function () { aj.oculta = false; guardar(aj); pinta(); menu(); } }, ["💧"]);
  caja.appendChild(burbuja); caja.appendChild(boton); caja.appendChild(volver);

  function pinta() { boton.hidden = !!aj.oculta; volver.hidden = !aj.oculta; if (aj.oculta) burbuja.hidden = true; }
  function ponCara(c) { cara.src = "mascota/lluvi-" + c + ".svg"; }

  var reloj = null, abiertaSola = false, ultimaSola = 0;
  function decir(t, ops, opc) {
    opc = opc || {};
    clearTimeout(reloj);
    texto.textContent = t;
    acciones.innerHTML = "";
    (ops || []).forEach(function (o) {
      acciones.appendChild(o.href ? el("a", { class: "la-op", href: o.href, onclick: cerrar }, [o.t])
        : el("button", { type: "button", class: "la-op", onclick: o.f }, [o.t]));
    });
    burbuja.hidden = false; boton.setAttribute("aria-expanded", "true");
    if (!calma()) { boton.classList.remove("salta"); void boton.offsetWidth; boton.classList.add("salta"); }
    if (opc.cara) ponCara(opc.cara);
    abiertaSola = !!opc.sola;
    // Lo que dice sola se va solito; si el alumno la tocó, se queda hasta que la cierre.
    if (opc.sola) reloj = setTimeout(cerrar, opc.dura || 9000);
    if (!opc.sola && opc.voz !== false && leerAjustesVoz()) hablar(t);
  }
  // En preescolar (muchos todavía no leen) Lluvi dice en voz alta lo que escribe cuando la tocan.
  function leerAjustesVoz() { try { return JSON.parse(localStorage.getItem("tf-nivel")) === "preescolar"; } catch (e) { return false; } }
  function cerrar() { clearTimeout(reloj); burbuja.hidden = true; boton.setAttribute("aria-expanded", "false"); abiertaSola = false; }

  /* Habla sola solo si se puede: no escondida, no con «no me hables sola», nada abierto y no muy seguido. */
  function sola(t, ops, opc) {
    if (aj.oculta || !burbuja.hidden) return false;
    if (aj.sola === false) { boton.classList.add("tiene-algo"); return false; }
    if (!(opc && opc.prio) && Date.now() - ultimaSola < 45000) return false;
    ultimaSola = Date.now();
    decir(t, ops, Object.assign({ sola: true }, opc || {}));
    return true;
  }

  /* ---------- lo que hace cuando la tocan ---------- */
  var COMO = {
    memorama: "Toca dos cartas. Si son iguales, se quedan volteadas. Si no, se tapan otra vez y recuerdas dónde estaban.",
    trivia: "Lee la pregunta y toca la respuesta que creas. Si te equivocas, puedes intentar otra vez.",
    sopa: "Busca las palabras de la lista. Toca la primera letra de la palabra y después la última.",
    clasifica: "Mira el dibujo y toca la canasta donde va.",
    ordena: "Toca los pasos en orden: primero lo que pasa primero.",
    cuenta: "Cuenta los dibujos con tu dedo, uno por uno, y toca el número.",
    vof: "Lee la frase. Si es cierta, toca Verdadero. Si no, toca Falso.",
    misiones: "Hagan los pasos con un adulto y márquenlos. Al final cuenten cómo les fue.",
    camino: "Usa las flechas para que yo llegue a la flor sin chocar con piedras ni árboles. Si hay gotas, júntalas primero."
  };
  var ANIMO = [
    "Equivocarse también es aprender. Tu cerebro crece cada vez que lo intentas.",
    "Vas a tu ritmo y está muy bien. Aquí no hay prisa.",
    "Si algo está difícil, lo hacemos poquito a poco.",
    "Me gusta cómo lo sigues intentando.",
    "Las flores no crecen en un día. Tú tampoco tienes que saberlo todo hoy.",
    "Respira, piensa y vuelve a intentar. Yo te acompaño."
  ];
  function menu() {
    ponCara("feliz"); boton.classList.remove("tiene-algo");
    if (enJuego()) {
      var ops = [];
      if (TFJuego.hayPista()) ops.push({ t: "💡 Una pista", f: pista });
      ops.push({ t: "🔊 Léeme", f: leeme });
      ops.push({ t: "❓ ¿Cómo se juega?", f: function () { decir(COMO[TFJuego.tipo()] || "Toca las opciones con calma. Puedes intentar las veces que quieras.", [{ t: "👍 Ya entendí", f: cerrar }]); } });
      ops.push({ t: "🍃 Un descanso", f: descanso });
      ops.push({ t: "💬 Dame ánimo", f: animo });
      decir("¿En qué te ayudo?", ops, { voz: false });
      return;
    }
    decir("¡Hola! Soy Lluvi. ¿En qué te ayudo?", [
      { t: "🧭 ¿Qué hago aquí?", f: queHago },
      { t: "🎲 Elige un juego por mí", f: eligeJuego },
      { t: "🍃 Un descanso", f: descanso },
      { t: "💬 Dame ánimo", f: animo },
      { t: "⚙️ Cómo me ayudas", f: ajustes }
    ], { voz: false });
  }
  function pista() {
    var t = window.TFJuego && TFJuego.pista();
    decir(t || "Aquí ya no tengo más pistas. ¡Tú puedes!", [{ t: "👍 Gracias", f: cerrar }, { t: "💡 Otra pista", f: pista }], { cara: "feliz" });
  }
  function leeme() {
    var b = document.querySelector(".juego-cuerpo button.voz");
    if (b) { b.click(); decir("Te lo leo. Si quieres, tócame otra vez y lo repito.", [{ t: "🔁 Otra vez", f: leeme }, { t: "👍 Listo", f: cerrar }], { voz: false }); }
    else decir("Aquí no hay nada que leer. Toca lo que quieras.", [{ t: "👍 Listo", f: cerrar }]);
  }
  function animo() { decir(azar(ANIMO), [{ t: "💬 Otra", f: animo }, { t: "💪 ¡A seguir!", f: cerrar }], { cara: "feliz" }); }
  function queHago() {
    var tareas = document.querySelectorAll(".app-juegos .tarea").length;
    var t = tareas ? "Arriba están las " + tareas + " actividades que te dejó tu maestra. Toca una para empezar. Abajo hay más juegos en las pestañas."
      : "Elige una pestaña: En clase, Con mi familia o Yo solo. Toca un juego para empezar. En Mi jardín ves las flores que vas ganando.";
    decir(t, [{ t: "🎲 Elige tú por mí", f: eligeJuego }, { t: "👍 Ya entendí", f: cerrar }]);
  }
  function eligeJuego() {
    var tareas = Array.prototype.filter.call(document.querySelectorAll('.app-juegos a.act.tarea[href^="#jugar"]'), function (a) { return a.offsetParent; });
    var todas = tareas.length ? tareas : Array.prototype.filter.call(document.querySelectorAll('.app-juegos a.act[href^="#jugar"]'), function (a) { return a.offsetParent; });
    if (!todas.length) return decir("No encontré juegos aquí. Elige una pestaña y vuelve a tocarme.", [{ t: "👍 Va", f: cerrar }]);
    var a = azar(todas), nom = (a.querySelector("strong") || a).textContent;
    decir((tareas.length ? "Te propongo una de tu maestra: «" : "Te propongo «") + nom + "». ¿La jugamos?", [
      { t: "▶️ ¡Sí!", href: a.getAttribute("href") }, { t: "🎲 Otra", f: eligeJuego }
    ]);
  }
  /* Tres respiraciones con Lluvi dentro de la burbuja. */
  function descanso() {
    var n = 0, pasos = ["Toma aire por la nariz…", "Suéltalo despacio por la boca…"];
    decir("Respira conmigo tres veces. Mírame: me inflo y me desinflo.", [{ t: "Ahora no", f: cerrar }], { cara: "calma" });
    caja.classList.add("respira");
    (function ciclo() {
      if (burbuja.hidden) { caja.classList.remove("respira", "inhala"); return; }
      if (n >= 6) {
        caja.classList.remove("respira", "inhala");
        return decir("¡Muy bien! ¿Cómo te sientes? Si quieres descansar más, ve al Rincón de calma.", [
          { t: "💪 Seguimos", f: cerrar }, { t: "🍃 Rincón de calma", href: "calma.html" }], { cara: "feliz" });
      }
      caja.classList.toggle("inhala", n % 2 === 0);
      texto.textContent = pasos[n % 2] + " (" + (Math.floor(n / 2) + 1) + " de 3)";
      n++; reloj = setTimeout(ciclo, 4000);
    })();
  }
  function ajustes() {
    decir(aj.sola === false ? "Ahora solo hablo cuando me tocas." : "A veces te doy un consejo sin que me toques, pero solo poquito.", [
      { t: aj.sola === false ? "💬 Puedes hablarme sola" : "🤫 Solo cuando te toque", f: function () { aj.sola = aj.sola === false; guardar(aj); ajustes(); } },
      { t: "🙈 Escóndete", f: function () { aj.oculta = true; guardar(aj); cerrar(); pinta(); volver.focus(); } },
      { t: "👍 Listo", f: cerrar }
    ]);
  }

  /* ---------- lo que dice sola (poquito) ---------- */
  var fallos = 0, ofrecida = 0, quieto = null, juegosHoy = 0, yaIdle = false;
  function reinicioQuieto() {
    clearTimeout(quieto);
    if (!enJuego() || yaIdle) return;
    quieto = setTimeout(function () {
      if (!enJuego()) return;
      yaIdle = true;
      sola("Sin prisa. Si quieres, te leo lo que dice o te doy una pista.", [{ t: "🔊 Léeme", f: leeme }, { t: "💡 Una pista", f: pista }], { cara: "calma", dura: 12000 });
    }, 50000);
  }
  ["pointerdown", "keydown"].forEach(function (e) { document.addEventListener(e, reinicioQuieto, true); });

  document.addEventListener("tf-juego", function (ev) {
    var d = ev.detail || {};
    if (d.e === "abre") { fallos = 0; ofrecida = 0; yaIdle = false; cerrar(); ponCara("feliz"); reinicioQuieto(); }
    else if (d.e === "bien") { fallos = 0; ponCara("feliz"); if (abiertaSola) cerrar(); }
    else if (d.e === "mal") {
      fallos++; ponCara("calma");
      if (fallos >= 2 && ofrecida < 2 && TFJuego.hayPista()) {
        if (sola(azar(["Esta está difícil, ¿verdad? ¿Te doy una pista?", "Tranquilo, nos pasa a todos. ¿Quieres una ayudita?"]),
          [{ t: "💡 Sí, una pista", f: pista }, { t: "💪 Yo puedo", f: function () { decir("¡Así se hace! Aquí estoy si me necesitas.", [], { sola: true, dura: 4000 }); } }], { prio: true })) { ofrecida++; fallos = 0; }
      }
    } else if (d.e === "fin") {
      clearTimeout(quieto); juegosHoy++;
      setTimeout(function () {
        if (juegosHoy % 3 === 0) sola("Ya llevas " + juegosHoy + " juegos. ¿Tomamos agua y respiramos un poquito?", [{ t: "🍃 Respirar", f: descanso }, { t: "▶️ Seguir jugando", f: cerrar }], { cara: "calma", dura: 12000 });
        else if (d.s < 3) sola("¡Terminaste! Si lo juegas otra vez, puedes ganar más estrellas. Yo te acompaño.", [], { dura: 7000 });
      }, 2600);
    } else if (d.e === "cierra") { clearTimeout(quieto); cerrar(); ponCara("feliz"); }
  });

  /* Saludo al entrar, una vez al día. */
  function saludo() {
    if (aj.dia === hoy() || enJuego()) return;
    var tareas = document.querySelectorAll(".app-juegos .tarea").length;
    if (sola(tareas ? "¡Hola! Tu maestra te dejó " + tareas + (tareas === 1 ? " actividad" : " actividades") + ". Empieza por la que quieras."
      : "¡Hola! Soy Lluvi. Si necesitas una pista o un descanso, tócame.", [], { dura: 7000 })) { aj.dia = hoy(); guardar(aj); }
  }

  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !burbuja.hidden) { cerrar(); boton.focus(); } });
  function iniciar() { document.body.appendChild(caja); pinta(); setTimeout(saludo, 1800); }
  if (document.body) iniciar(); else document.addEventListener("DOMContentLoaded", iniciar);
  window.TFLluvi = { decir: decir, cerrar: cerrar, menu: menu };
})();

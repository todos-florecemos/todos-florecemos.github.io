/* Todos Florecemos: juegos, actividades y jardín de logros.
   Datos: window.TF_JUEGOS (de contenido/juegos.yaml). El progreso, el nivel y la tarjeta final están en jardin.js.
   La página dice qué mostrar con <main data-pagina="juegos|actividades">. */
(function () {
  var D = window.TF_JUEGOS || {};
  var J = window.TFJardin;
  var IDENTIDAD = window.TF_IDENTIDAD || ["⭐", "🚀", "🌈"];
  var main = document.getElementById("contenido");
  var PAGINA = main ? main.getAttribute("data-pagina") : "";
  var html = document.documentElement;

  var TIPOS = {
    memorama: { nombre: "Memorama", emoji: "🎴", color: "rosa" },
    trivia: { nombre: "Trivia", emoji: "❓", color: "cielo" },
    sopa: { nombre: "Sopa de letras", emoji: "🔤", color: "amarillo" },
    clasifica: { nombre: "Clasifica", emoji: "🧺", color: "menta" },
    ordena: { nombre: "Pon en orden", emoji: "🔢", color: "lavanda" },
    cuenta: { nombre: "Cuenta", emoji: "🖐️", color: "durazno" },
    vof: { nombre: "Verdadero o falso", emoji: "⚖️", color: "cielo" },
    camino: { nombre: "El camino de Lluvi", emoji: "🧭", color: "menta" },
    misiones: { nombre: "Misión en familia", emoji: "🏡", color: "durazno" }
  };
  var NIVELES = [["todos", "Todos"], ["preescolar", "🧸 Preescolar"], ["primaria", "🎒 Primaria"], ["secundaria", "🎧 Secundaria"]];
  var MODOS = { clase: "🏫 En clase", familia: "🏡 Con mi familia", solo: "🧒 Yo solo" };

  /* ---------- utilidades ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function el(tag, attrs, hijos) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "texto") n.textContent = attrs[k];
      else if (k === "html") n.innerHTML = attrs[k];
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    });
    (hijos || []).forEach(function (h) { if (h) n.appendChild(typeof h === "string" ? document.createTextNode(h) : h); });
    return n;
  }
  function mezcla(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function hoy() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function leerJSON(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } }
  function guardarJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function calma() { return html.classList.contains("calma") || matchMedia("(prefers-reduced-motion: reduce)").matches; }

  /* ---------- voz y sonido ---------- */
  function hablar(texto) {
    if (!("speechSynthesis" in window) || !texto) return;
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(texto);
    u.lang = "es-MX"; u.rate = 0.9;
    var v = speechSynthesis.getVoices().filter(function (x) { return /^es/i.test(x.lang); });
    if (v.length) u.voice = v.find(function (x) { return /MX|419|US/.test(x.lang); }) || v[0];
    speechSynthesis.speak(u);
  }
  function botonVoz(textoFn) {
    if (!("speechSynthesis" in window)) return null;
    return el("button", { type: "button", class: "voz", "aria-label": "Escuchar", onclick: function () { hablar(typeof textoFn === "function" ? textoFn() : textoFn); } }, ["🔊"]);
  }
  var audio = null;
  function sonido(tipo) {
    if (leerJSON("tf-ajustes", {}).silencio) return;
    if (tipo === "mal") return; // equivocarse no suena: solo se ve el mensaje de ánimo
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      var notas = tipo === "bien" ? [660, 880] : [523, 659, 784, 1046];
      notas.forEach(function (f, i) {
        var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.12;
        o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + 0.2);
      });
    } catch (e) {}
  }
  function confeti() {
    if (calma()) return;
    var cont = el("div", { class: "confeti", "aria-hidden": "true" });
    var cosas = ["🌷", "🌸", "🌼", "⭐", "🌻", "💮"];
    for (var i = 0; i < 24; i++) {
      var s = el("span", { texto: cosas[i % cosas.length] });
      s.style.left = Math.random() * 100 + "%"; s.style.animationDelay = Math.random() * 0.6 + "s";
      s.style.fontSize = (18 + Math.random() * 18) + "px";
      cont.appendChild(s);
    }
    document.body.appendChild(cont);
    setTimeout(function () { cont.remove(); }, 2600);
  }

  /* ---------- avisos para Lluvi, la ayudante (lluvi-ayuda.js) ---------- */
  // Cada juego puede dejar en PISTA una función que da una ayuda y devuelve el texto que dice Lluvi.
  var PISTA = null;
  function avisaLluvi(e, extra) {
    try { document.dispatchEvent(new CustomEvent("tf-juego", { detail: Object.assign({ e: e, tipo: actActual && actActual.tipo, id: actActual && actActual.id }, extra || {}) })); } catch (x) {}
  }
  window.TFJuego = {
    pista: function () { return PISTA ? PISTA() : null; },
    hayPista: function () { return !!PISTA; },
    abierto: function () { return !!(zona && !zona.hidden); },
    tipo: function () { return actActual && actActual.tipo; },
    hablar: function (t) { hablar(t); }
  };

  /* ---------- progreso guardado en el celular ---------- */
  var progreso = J.progreso, INSIGNIAS = J.INSIGNIAS;

  /* ---------- catálogo ---------- */
  function todas() {
    var lista = [];
    Object.keys(TIPOS).forEach(function (t) {
      (D[t] || []).forEach(function (b) { lista.push({ id: t + ":" + b.id, tipo: t, b: b }); });
    });
    return lista;
  }
  /* Juegos que la maestra crea en su panel (se guardan en Firebase y aquí en caché). */
  var TRIVIA_BASE = (D.trivia || []).slice(), cargandoMaestra = false;
  function usaJuegosMaestra(j) {
    var extra = [];
    Object.keys(j || {}).forEach(function (id) {
      var x = j[id];
      if (x && x.tipo === "trivia" && x.preguntas && x.preguntas.length && /^[a-z0-9-]+$/.test(id)) {
        extra.push({ id: id, titulo: x.titulo, nivel: x.nivel || "todos", emoji: x.emoji, lectura: x.lectura, preguntas: x.preguntas, maestra: true });
      }
    });
    D.trivia = extra.concat(TRIVIA_BASE);
  }
  function busca(id) { return todas().find(function (x) { return x.id === id; }); }
  function sirveNivel(b, nivel) { return !nivel || nivel === "todos" || b.nivel === "todos" || b.nivel === nivel; }

  var perfil = null; // de Firebase, si el alumno entró con código
  // Los ajustes que puso la maestra (actividades cortas, voz) se quedan en el celular: sirven sin internet y desde cualquier enlace.
  function ajustes() { var a = window.TFNube && TFNube.alumno.actual(); return (perfil && perfil.ajustes) || (a && a.aj) || {}; }
  // Un banco «para todos» se juega con la dificultad del nivel elegido.
  function nivelDe(b) { var n = b.nivel && b.nivel !== "todos" ? b.nivel : J.nivel(); return n === "todos" ? "primaria" : n; }
  function nombreNivel(b) { var n = NIVELES.find(function (x) { return x[0] === b.nivel && x[0] !== "todos"; }); return n ? n[1].replace(/^\S+ /, "") : ""; }

  // Una misión es para hacer en familia, salvo que la maestra la haya dejado para la clase.
  function modoDe(act, modo) { return act.tipo === "misiones" && modo !== "clase" ? "familia" : /^(clase|familia|solo)$/.test(modo) ? modo : "solo"; }
  function tarjeta(act, modo) {
    var t = TIPOS[act.tipo], s = progreso().estrellas[act.id] || 0;
    return el("a", { class: "act " + t.color, href: "#jugar/" + act.id + "/" + modoDe(act, modo) }, [
      el("span", { class: "act-emoji", "aria-hidden": "true", texto: act.b.emoji || t.emoji }),
      el("strong", { texto: act.b.titulo }),
      el("small", { texto: t.nombre + (nombreNivel(act.b) ? " · " + nombreNivel(act.b) : "") + (act.b.maestra ? " · de tu maestra" : "") }),
      el("span", { class: "act-estrellas", "aria-label": s + " de 3 estrellas", texto: "★★★".slice(0, s) + "☆☆☆".slice(s) }),
      act.b.lluvi || act.tipo === "camino" ? el("img", { class: "act-lluvi", src: "mascota/lluvi-feliz.svg", alt: "Con Lluvi", title: "Con Lluvi", width: "34", height: "33" }) : null
    ]);
  }

  function chips(opciones, actual, alElegir, etiqueta) {
    var c = el("div", { class: "chips-filtro", role: "group", "aria-label": etiqueta });
    opciones.forEach(function (o) {
      c.appendChild(el("button", { type: "button", "aria-pressed": String(o[0] === actual), onclick: function () { alElegir(o[0]); } }, [o[1]]));
    });
    c.classList.add("en-fila");
    // Al repintar, la fila vuelve a enseñar el filtro elegido.
    requestAnimationFrame(function () { var on = c.querySelector('[aria-pressed="true"]'); if (on) c.scrollLeft = on.offsetLeft - c.offsetLeft - 24; });
    return c;
  }

  /* ---------- pantalla de juego ---------- */
  var zona = null, modoActual = "solo", actActual = null;
  var partida = 0;          // cada vez que se abre o se cierra un juego cambia: lo que quedó pendiente del anterior ya no cuenta
  var desdeLista = false;   // se abrió tocando una tarjeta de esta página
  var alturaLista = 0;      // para regresar al mismo lugar de la lista
  // Si llegó con un enlace desde otra página del sitio (señas, letras, planeación), «Volver» regresa ahí.
  var vieneDe = (function () { try { var r = new URL(document.referrer); return location.hash.indexOf("#jugar/") === 0 && r.origin === location.origin && r.pathname !== location.pathname ? r.pathname : ""; } catch (e) { return ""; } })();
  function alCatalogo(ev) {
    if (ev) ev.preventDefault();
    vieneDe = "";
    if (desdeLista) { desdeLista = false; history.back(); } else location.replace(location.pathname + location.search + "#");
  }
  function volver(ev) {
    if (!vieneDe) return alCatalogo(ev);
    if (history.length > 1) { ev.preventDefault(); history.back(); }
  }
  function botonEfectos() {
    var b = el("button", { type: "button", class: "voz efectos" });
    function pinta() {
      var no = !!leerJSON("tf-ajustes", {}).silencio;
      b.textContent = no ? "🔕" : "🔔"; b.setAttribute("aria-label", no ? "Activar efectos de sonido" : "Quitar efectos de sonido"); b.title = no ? "Efectos de sonido: no" : "Efectos de sonido: sí";
    }
    b.addEventListener("click", function () {
      var a = leerJSON("tf-ajustes", {}); a.silencio = !a.silencio; guardarJSON("tf-ajustes", a); pinta();
      document.dispatchEvent(new CustomEvent("tf-ajustes"));
    });
    document.addEventListener("tf-ajustes", function f() { if (b.isConnected) pinta(); else document.removeEventListener("tf-ajustes", f); });
    pinta(); return b;
  }
  function abrirJuego(id, modo) {
    var act = busca(id);
    if (!act) { if (!cargandoMaestra) location.replace(location.pathname + location.search + "#"); return; }
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    actActual = act; modoActual = modoDe(act, modo);
    if (!zona) { zona = el("section", { class: "zona-juego", "aria-live": "polite" }); }
    main.querySelectorAll(":scope > *:not(.zona-juego)").forEach(function (n) { n.hidden = true; });
    if (!zona.parentNode) main.appendChild(zona);
    zona.hidden = false; zona.innerHTML = "";
    var datos = [TIPOS[act.tipo].nombre, nombreNivel(act.b), modoActual === "solo" ? "" : MODOS[modoActual]].filter(Boolean).join(" · ");
    var cab = el("div", { class: "juego-cab" }, [
      el("a", { class: "boton sec", href: vieneDe || "#", onclick: volver, texto: "← Volver" }),
      el("div", { class: "juego-titulo" }, [el("h1", { class: "juego-nombre", texto: act.b.titulo }), el("small", { texto: datos })]),
      botonEfectos()
    ]);
    var cuerpo = el("div", { class: "juego-cuerpo" });
    zona.appendChild(cab); zona.appendChild(cuerpo);
    window.scrollTo({ top: 0, behavior: "instant" });
    PISTA = null;
    var mia = ++partida;
    JUEGOS[act.tipo](act.b, cuerpo, function (ok, tot, detalle) { if (mia !== partida) return; partida++; terminar(cuerpo, ok, tot, detalle); });
    avisaLluvi("abre", { titulo: act.b.titulo });
  }
  function cerrarJuego() {
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    partida++;
    if (zona) { zona.hidden = true; zona.innerHTML = ""; }
    PISTA = null; avisaLluvi("cierra");
    main.querySelectorAll(":scope > *:not(.zona-juego)").forEach(function (n) { n.hidden = false; });
    pintar();
    window.scrollTo({ top: alturaLista, behavior: "instant" });
  }
  function terminar(cuerpo, ok, tot, detalle) {
    var mision = actActual.tipo === "misiones";
    var r = J.anotar({ id: actActual.id, tipo: actActual.tipo, modo: modoActual, ok: ok, tot: tot, s: mision ? 3 : 0 });
    PISTA = null; avisaLluvi("fin", { s: r.s, ok: ok, tot: tot });
    sonido("gana"); confeti();
    var titulo = azar(["¡Lo lograste!", "¡Muy bien hecho!", "¡Tu jardín creció!", "¡Excelente trabajo!"]);
    cuerpo.innerHTML = "";
    cuerpo.appendChild(J.tarjetaFin({ r: r, titulo: titulo, sinEstrellas: mision,
      detalle: mision ? "Misión cumplida. ¡Gracias por hacerla en familia!" : detalle || "Aciertos: " + ok + " de " + tot,
      otraVez: function () { abrirJuego(actActual.id, modoActual); }, salir: { href: "#", clic: alCatalogo, texto: PAGINA === "actividades" ? "⭐ Elegir otra actividad" : "" } }));
    window.scrollTo({ top: 0, behavior: "instant" });
    hablar(titulo);
  }

  /* ---------- piezas iguales en todos los juegos ---------- */
  // Qué hay que hacer, siempre arriba y con su botón de escuchar.
  function consigna(texto, voz) { return el("div", { class: "consigna" }, [el("p", { class: "juego-info", texto: texto }), botonVoz(voz || texto)]); }
  // El alumno decide cuándo seguir: ningún juego avanza solo.
  function botonSigue(donde, ultimo, fn) {
    var b = el("button", { type: "button", class: "boton siguiente", onclick: fn }, [ultimo ? J.TERMINAR : J.SIGUIENTE]);
    donde.appendChild(b); b.focus({ preventScroll: true }); b.scrollIntoView({ block: "nearest" }); return b;
  }
  // Dibujo de un paso: emoji o, si no existe el emoji, un dibujo propio («dibujos/crisalida.svg»).
  function dibujo(e) { return /^dibujos\//.test(e) ? el("img", { class: "tw dibujo-propio", src: e, alt: "", width: "32", height: "32" }) : el("span", { "aria-hidden": "true", texto: e + " " }); }

  function aviso(cuerpo, texto, bien, callado) {
    var n = $(".retro", cuerpo);
    if (!n) { n = el("p", { class: "retro", role: "status" }); cuerpo.appendChild(n); }
    n.className = "retro con-lluvi " + (bien ? "ok" : "mal"); n.textContent = "";
    n.appendChild(el("img", { class: "retro-lluvi", src: "mascota/lluvi-" + (bien ? "feliz" : "calma") + ".svg", alt: "", width: "44", height: "43" }));
    n.appendChild(el("span", { texto: texto }));
    if (!callado) avisaLluvi(bien ? "bien" : "mal");
  }
  var ANIMO_BIEN = ["¡Muy bien!", "¡Correcto!", "¡Eso es!", "¡Súper!"];
  var ANIMO_MAL = ["¡Casi! Inténtalo otra vez.", "No pasa nada, sigue intentando.", "Ups, prueba otra opción."];
  function azar(a) { return a[Math.floor(Math.random() * a.length)]; }

  /* ---------- los juegos ---------- */
  var JUEGOS = {};

  JUEGOS.memorama = function (b, cuerpo, fin) {
    var n = ajustes().corta || nivelDe(b) === "preescolar" ? 4 : nivelDe(b) === "secundaria" ? 8 : 6;
    var pares = mezcla(b.pares).slice(0, n), cartas = [];
    var soloImagen = nivelDe(b) === "preescolar";
    pares.forEach(function (p, i) {
      cartas.push({ par: i, cara: p[0], texto: p[1], img: true });
      cartas.push({ par: i, cara: soloImagen ? p[0] : p[1], texto: p[1], img: soloImagen });
    });
    cartas = mezcla(cartas);
    var abiertas = [], hallados = 0, intentos = 0, bloqueo = false;
    var info = consigna(soloImagen ? "Toca dos cartas. Busca los dibujos iguales." : "Toca dos cartas. Junta cada dibujo con su palabra.");
    var cuenta = el("p", { class: "suave memo-cuenta", texto: "Parejas: 0 de " + n });
    var rejilla = el("div", { class: "memo memo-" + n });
    cartas.forEach(function (c) {
      var btn = el("button", { type: "button", class: "carta", "aria-label": "Carta tapada" }, [
        el("span", { class: "dorso", "aria-hidden": "true", texto: "🌷" }),
        el("span", { class: "frente" + (c.img ? " img" : ""), "aria-hidden": "true" }, [c.img ? el("span", { texto: c.cara }) : null, el("small", { texto: c.img && !soloImagen ? "" : c.texto })])
      ]);
      if (!c.img) btn.querySelector(".frente").firstChild.textContent = c.cara;
      btn.addEventListener("click", function () {
        if (bloqueo || btn.classList.contains("vuelta") || btn.classList.contains("hecha")) return;
        btn.classList.add("vuelta"); btn.setAttribute("aria-label", c.texto);
        if (leerJSON("tf-ajustes", {}).leerCartas !== false && soloImagen) hablar(c.texto);
        abiertas.push({ c: c, b: btn });
        if (abiertas.length === 2) {
          intentos++;
          var a = abiertas[0], z = abiertas[1];
          if (a.c.par === z.c.par) {
            a.b.classList.add("hecha"); z.b.classList.add("hecha"); hallados++; sonido("bien");
            cuenta.textContent = "Parejas: " + hallados + " de " + n;
            aviso(cuerpo, azar(ANIMO_BIEN) + " Pareja: " + a.c.texto + ".", true, true);
            abiertas = [];
            if (hallados === n) botonSigue(cuerpo, true, function () { fin(n, J.totalMemorama(n, intentos), "Encontraste las " + n + " parejas en " + intentos + " intentos."); });
          } else {
            bloqueo = true; aviso(cuerpo, "No son pareja. Fíjate dónde están y sigue buscando.", false, true);
            setTimeout(function () {
              [a, z].forEach(function (x) { x.b.classList.remove("vuelta"); x.b.setAttribute("aria-label", "Carta tapada"); });
              abiertas = []; bloqueo = false;
            }, 1100);
          }
        }
      });
      rejilla.appendChild(btn);
    });
    cuerpo.appendChild(info); cuerpo.appendChild(cuenta); cuerpo.appendChild(rejilla);
    PISTA = function () {
      var libres = Array.prototype.filter.call(rejilla.children, function (b) { return !b.classList.contains("hecha"); });
      if (!libres.length) return null;
      var k = cartas[Array.prototype.indexOf.call(rejilla.children, libres[0])].par;
      var dos = Array.prototype.filter.call(rejilla.children, function (b, j) { return cartas[j].par === k && !b.classList.contains("hecha"); });
      dos.forEach(function (b) { b.classList.add("brilla"); setTimeout(function () { b.classList.remove("brilla"); }, 2500); });
      return "Mira las dos cartas que brillan. ¡Son pareja!";
    };
  };

  var NIVEL_LECTURA = { literal: ["🔍", "Lo que dice el texto"], inferencial: ["🕵️", "Lee entre líneas, como detective"], critico: ["💭", "Tu opinión: aquí no hay respuesta mala"] };
  var ANIMO_OPINION = ["¡Gracias por decir lo que piensas!", "Buena idea.", "Tu opinión cuenta."];
  JUEGOS.trivia = function (b, cuerpo, fin) {
    // Con niveles de comprensión (nv) se respeta el orden literal → inferencial → crítico.
    var ORDEN_NV = { literal: 0, inferencial: 1, critico: 2 }, conNiveles = b.preguntas.some(function (q) { return q.nv; });
    var preguntas = conNiveles ? b.preguntas.slice().sort(function (x, y) { return (ORDEN_NV[x.nv] || 0) - (ORDEN_NV[y.nv] || 0); }) : mezcla(b.preguntas);
    if (ajustes().corta) preguntas = conNiveles ? preguntas.filter(function (q, k) { return !k || q.nv !== preguntas[k - 1].nv; }) : preguntas.slice(0, 4);
    var i = 0, ok = 0;
    function lectura() {
      cuerpo.innerHTML = "";
      cuerpo.appendChild(el("div", { class: "tarjeta lectura" }, [
        el("div", { class: "fila" }, [el("h2", { texto: "📖 Primero lee" }), botonVoz(b.lectura)]),
        el("p", { texto: b.lectura }),
        el("button", { type: "button", class: "boton", onclick: pregunta }, ["Ya leí, ¡a contestar!"])
      ]));
      if (ajustes().voz) hablar(b.lectura);
    }
    function pregunta() {
      cuerpo.innerHTML = "";
      var q = preguntas[i], intentado = false;
      var orden = mezcla(q.o.map(function (o, k) { return k; }));
      var texto = q.p + " " + orden.map(function (k) { return q.o[k]; }).join(", ");
      cuerpo.appendChild(el("p", { class: "juego-info", texto: "Pregunta " + (i + 1) + " de " + preguntas.length }));
      if (q.nv && NIVEL_LECTURA[q.nv]) cuerpo.appendChild(el("p", { class: "nv-pastilla nv-" + q.nv }, [el("span", { "aria-hidden": "true", texto: NIVEL_LECTURA[q.nv][0] + " " }), NIVEL_LECTURA[q.nv][1]]));
      cuerpo.appendChild(el("div", { class: "pregunta" }, [
        q.e ? el("span", { class: "p-emoji", "aria-hidden": "true", texto: q.e }) : null,
        el("h2", { texto: q.p }), botonVoz(texto)
      ]));
      var ops = el("div", { class: "opciones" });
      orden.forEach(function (k) {
        var corto = q.o[k].length <= 3 && /\p{Extended_Pictographic}/u.test(q.o[k]);
        ops.appendChild(el("button", { type: "button", "data-k": k, class: "opcion" + (corto ? " grande" : ""), onclick: function () {
          if (this.disabled) return;
          var opinion = q.r == null;   // pregunta de opinión: no hay respuesta mala
          if (opinion || k === q.r) {
            this.classList.add("correcta"); sonido("bien");
            if (!intentado) ok++;
            ops.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
            aviso(cuerpo, (opinion ? azar(ANIMO_OPINION) : azar(ANIMO_BIEN)) + (q.x ? " " + q.x : ""), true);
            botonSigue(cuerpo, i + 1 === preguntas.length, function () { i++; if (i < preguntas.length) pregunta(); else fin(ok, preguntas.length); });
          } else {
            intentado = true; this.classList.add("incorrecta"); this.disabled = true; sonido("mal");
            aviso(cuerpo, azar(ANIMO_MAL), false);
          }
        } }, [q.o[k]]));
      });
      cuerpo.appendChild(ops);
      PISTA = function () {
        if (q.r == null) return "Aquí no hay respuesta mala. Elige la que tú pienses y ya.";
        var malas = Array.prototype.filter.call(ops.children, function (x) { return !x.disabled && +x.getAttribute("data-k") !== q.r; });
        if (!malas.length) return ops.querySelector(".correcta") ? "¡Ya la encontraste! Toca «Siguiente»." : "Ya solo queda una opción. ¡Tócala!";
        var m = malas[Math.floor(Math.random() * malas.length)];
        m.disabled = true; m.classList.add("tachada");
        return (malas.length === 1 ? "Taché la que no era. Ya solo queda una." : "Taché una que no es. Piensa entre las que quedan.") + (b.lectura ? " Si quieres, vuelve a leer el texto." : "");
      };
      if (b.lectura) cuerpo.appendChild(el("details", { class: "releer" }, [el("summary", { texto: "📖 Volver a leer el texto" }), el("p", { texto: b.lectura }), botonVoz(b.lectura)]));
      if (ajustes().voz) hablar(texto);
    }
    if (b.lectura) lectura(); else pregunta();
  };

  JUEGOS.sopa = function (b, cuerpo, fin) {
    // En la cuadrícula van sin acento, como en cualquier sopa de letras; en la lista se leen bien escritas.
    var escrita = {}, palabras = b.palabras.map(function (p) { var s = p.toUpperCase().normalize("NFD").replace(/\u0301/g, "").normalize("NFC"); escrita[s] = p; return s; });
    if (ajustes().corta) palabras = palabras.slice(0, 4);
    var tam = Math.max(nivelDe(b) === "secundaria" ? 10 : 8, Math.max.apply(null, palabras.map(function (p) { return p.length; })));
    var dirs = nivelDe(b) === "secundaria" ? [[0, 1], [1, 0], [1, 1]] : [[0, 1], [1, 0]];
    var g, puestas;
    for (var intento = 0; intento < 50; intento++) {
      g = []; for (var r = 0; r < tam; r++) g.push(new Array(tam).fill(""));
      puestas = {};
      var bien = mezcla(palabras).every(function (p) {
        for (var k = 0; k < 200; k++) {
          var d = dirs[Math.floor(Math.random() * dirs.length)];
          var f = Math.floor(Math.random() * (tam - d[0] * (p.length - 1)));
          var c = Math.floor(Math.random() * (tam - d[1] * (p.length - 1)));
          var cabe = true;
          for (var x = 0; x < p.length; x++) { var l = g[f + d[0] * x][c + d[1] * x]; if (l && l !== p[x]) { cabe = false; break; } }
          if (cabe) {
            for (x = 0; x < p.length; x++) g[f + d[0] * x][c + d[1] * x] = p[x];
            puestas[p] = { f: f, c: c, d: d }; return true;
          }
        }
        return false;
      });
      if (bien) break;
    }
    var LETRAS = "ABCDEFGHIJLMNOPRSTUVZ";
    for (r = 0; r < tam; r++) for (var c2 = 0; c2 < tam; c2++) if (!g[r][c2]) g[r][c2] = LETRAS[Math.floor(Math.random() * LETRAS.length)];
    var halladas = {}, inicio = null;
    var info = consigna("Toca la primera letra de la palabra y luego la última.", "Busca estas palabras: " + palabras.map(function (p) { return escrita[p].toLowerCase(); }).join(", ") + ". Toca la primera letra y luego la última.");
    var lista = el("ul", { class: "sopa-lista" });
    palabras.forEach(function (p) { lista.appendChild(el("li", { "data-p": p, texto: escrita[p] })); });
    var rej = el("div", { class: "sopa", role: "grid", "aria-label": "Sopa de letras" });
    rej.style.gridTemplateColumns = "repeat(" + tam + ", 1fr)";
    var celdas = [];
    for (r = 0; r < tam; r++) {
      celdas.push([]);
      for (c2 = 0; c2 < tam; c2++) {
        (function (f, c) {
          var b2 = el("button", { type: "button", class: "letra", "aria-label": "Letra " + g[f][c] + ", fila " + (f + 1) + ", columna " + (c + 1), texto: g[f][c] });
          b2.addEventListener("click", function () { toca(f, c); });
          celdas[f].push(b2); rej.appendChild(b2);
        })(r, c2);
      }
    }
    function toca(f, c) {
      if (!inicio) { inicio = [f, c]; celdas[f][c].classList.add("marcada"); return; }
      var a = inicio; inicio = null; celdas[a[0]][a[1]].classList.remove("marcada");
      var encontrada = null;
      Object.keys(puestas).forEach(function (p) {
        if (halladas[p]) return;
        var s = puestas[p], ff = s.f + s.d[0] * (p.length - 1), fc = s.c + s.d[1] * (p.length - 1);
        if ((a[0] === s.f && a[1] === s.c && f === ff && c === fc) || (f === s.f && c === s.c && a[0] === ff && a[1] === fc)) encontrada = p;
      });
      if (encontrada) {
        halladas[encontrada] = 1; sonido("bien");
        var s = puestas[encontrada];
        for (var x = 0; x < encontrada.length; x++) celdas[s.f + s.d[0] * x][s.c + s.d[1] * x].classList.add("hallada");
        lista.querySelector('[data-p="' + encontrada + '"]').classList.add("hallada");
        aviso(cuerpo, azar(ANIMO_BIEN) + " Encontraste " + encontrada + ".", true);
        if (Object.keys(halladas).length === palabras.length) { rendir.remove(); botonSigue(cuerpo, true, function () { fin(palabras.length, palabras.length, "Encontraste las " + palabras.length + " palabras."); }); }
      } else { sonido("mal"); aviso(cuerpo, azar(ANIMO_MAL), false); }
    }
    PISTA = function () {
      var falta = Object.keys(puestas).filter(function (p) { return !halladas[p]; })[0];
      if (!falta) return null;
      var s = puestas[falta], c = celdas[s.f][s.c];
      c.classList.add("brilla"); setTimeout(function () { c.classList.remove("brilla"); }, 3000);
      return "La palabra " + falta + " empieza en la letra que brilla. ¿Hacia dónde sigue?";
    };
    var rendir = el("button", { type: "button", class: "boton sec", onclick: function () {
      Object.keys(puestas).forEach(function (p) { if (!halladas[p]) { var s = puestas[p]; for (var x = 0; x < p.length; x++) celdas[s.f + s.d[0] * x][s.c + s.d[1] * x].classList.add("pista"); } });
      var h = Object.keys(halladas).length;
      rej.querySelectorAll("button").forEach(function (x) { x.disabled = true; }); this.remove(); PISTA = null;
      aviso(cuerpo, "Mira dónde estaban las que faltan. Tómate tu tiempo.", false, true);
      botonSigue(cuerpo, true, function () { fin(h, palabras.length, "Encontraste " + h + " de " + palabras.length + " palabras."); });
    } }, ["🏳️ Ya no encuentro más"]);
    cuerpo.appendChild(info); cuerpo.appendChild(lista); cuerpo.appendChild(rej); cuerpo.appendChild(el("div", { class: "botones centro" }, [rendir]));
  };

  JUEGOS.clasifica = function (b, cuerpo, fin) {
    var items = mezcla(b.items);
    if (ajustes().corta) items = items.slice(0, 5);
    var i = 0, ok = 0;
    function siguiente() {
      cuerpo.innerHTML = "";
      var it = items[i], fallo = false, q = b.pregunta || "¿A dónde va?";
      cuerpo.appendChild(el("p", { class: "juego-info", texto: "Pregunta " + (i + 1) + " de " + items.length }));
      cuerpo.appendChild(el("div", { class: "pregunta" }, [el("span", { class: "p-emoji grande", "aria-hidden": "true", texto: it[0] }), el("h2", { texto: it[1] }), botonVoz(it[1] + ". " + q + " " + b.grupos.map(function (gr) { return gr[1]; }).join(", ") + ".")]));
      cuerpo.appendChild(el("p", { class: "juego-info", texto: q }));
      var cestas = el("div", { class: "cestas" });
      b.grupos.forEach(function (gr, k) {
        cestas.appendChild(el("button", { type: "button", class: "cesta", onclick: function () {
          if (this.disabled) return;
          if (k === it[2]) {
            this.classList.add("correcta"); sonido("bien"); if (!fallo) ok++;
            cestas.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
            aviso(cuerpo, azar(ANIMO_BIEN) + (it[3] ? " " + it[3] : " " + it[1] + ": " + gr[1].toLowerCase() + "."), true);
            if (it[3] && ajustes().voz) hablar(it[3]);
            var fila = el("div", { class: "fila centro" }, [it[3] ? botonVoz(it[3]) : null]); cuerpo.appendChild(fila);
            botonSigue(fila, i + 1 === items.length, function () { i++; if (i < items.length) siguiente(); else fin(ok, items.length); });
          } else { fallo = true; this.classList.add("incorrecta"); this.disabled = true; sonido("mal"); aviso(cuerpo, it[3] ? "Piénsalo otra vez. ¿Qué podría pasar?" : azar(ANIMO_MAL), false); }
        } }, [el("span", { "aria-hidden": "true", texto: gr[0] }), gr[1]]));
      });
      cuerpo.appendChild(cestas);
      PISTA = function () {
        var malas = Array.prototype.filter.call(cestas.children, function (x, k) { return !x.disabled && k !== it[2]; });
        if (!malas.length) return null;
        if (malas.length === 1 && cestas.children.length - Array.prototype.filter.call(cestas.children, function (x) { return x.disabled; }).length <= 2 && b.grupos.length === 2)
          return "Piensa en dónde lo has visto o para qué sirve. Si te equivocas no pasa nada, lo intentas otra vez.";
        var m = malas[0]; m.disabled = true; m.classList.add("tachada");
        return "Esa canasta no es. Elige entre las que quedan.";
      };
      if (ajustes().voz) hablar(it[1]);
    }
    siguiente();
  };

  JUEGOS.ordena = function (b, cuerpo, fin) {
    var pasos = b.pasos, puestos = 0, conDuda = {};
    var info = consigna("Toca los pasos en el orden correcto.", function () { return "Toca los pasos en el orden correcto. " + Array.prototype.map.call(monton.querySelectorAll(".paso"), function (x) { return x.textContent; }).join(". "); });
    var linea = el("ol", { class: "linea" });
    var monton = el("div", { class: "monton" });
    mezcla(pasos.map(function (p, k) { return k; })).forEach(function (k) {
      monton.appendChild(el("button", { type: "button", class: "paso", "data-k": k, onclick: function () {
        if (k === puestos) {
          sonido("bien"); this.remove(); puestos++;
          linea.appendChild(el("li", {}, [dibujo(pasos[k][0]), pasos[k][1]]));
          aviso(cuerpo, azar(ANIMO_BIEN), true);
          if (puestos === pasos.length) botonSigue(cuerpo, true, function () { var bien = pasos.length - Object.keys(conDuda).length; fin(bien, pasos.length, "Pusiste los " + pasos.length + " pasos en orden. A la primera: " + bien + "."); });
        } else {
          conDuda[puestos] = 1; sonido("mal"); var yo = this; yo.classList.add("sacude"); setTimeout(function () { yo.classList.remove("sacude"); }, 500);
          aviso(cuerpo, "Ese no va todavía. ¿Qué pasa primero?", false);
        }
      } }, [dibujo(pasos[k][0]), pasos[k][1]]));
    });
    cuerpo.appendChild(info);
    cuerpo.appendChild(el("div", { class: "fila" }, [el("h3", { texto: "Tu orden" }), botonVoz(function () { return linea.children.length ? "Tu orden: " + Array.prototype.map.call(linea.children, function (x) { return x.textContent; }).join(". ") : "Todavía no hay pasos en tu orden."; })]));
    cuerpo.appendChild(linea); cuerpo.appendChild(monton);
    PISTA = function () {
      var sig = Array.prototype.find.call(monton.children, function (x) { return +x.getAttribute("data-k") === puestos; });
      if (!sig) return null;
      sig.classList.add("brilla"); setTimeout(function () { sig.classList.remove("brilla"); }, 3000);
      return "Piensa qué pasa primero. El paso que sigue está brillando.";
    };
  };

  JUEGOS.cuenta = function (b, cuerpo, fin) {
    var rondas = ajustes().corta ? 4 : 6, i = 0, ok = 0;
    function ronda() {
      cuerpo.innerHTML = "";
      var n = 1 + Math.floor(Math.random() * b.max), e = b.emojis[Math.floor(Math.random() * b.emojis.length)], fallo = false;
      var opciones = [n];
      while (opciones.length < 3) { var x = 1 + Math.floor(Math.random() * b.max); if (opciones.indexOf(x) < 0) opciones.push(x); }
      cuerpo.appendChild(el("p", { class: "juego-info", texto: "Pregunta " + (i + 1) + " de " + rondas }));
      cuerpo.appendChild(el("div", { class: "fila centro" }, [el("h2", { texto: "¿Cuántos hay?" }), botonVoz("¿Cuántos hay?")]));
      var caja = el("div", { class: "conteo", "aria-label": "Hay " + n });
      for (var k = 0; k < n; k++) caja.appendChild(el("span", { texto: e }));
      cuerpo.appendChild(caja);
      var ops = el("div", { class: "opciones numeros" });
      mezcla(opciones).forEach(function (o) {
        ops.appendChild(el("button", { type: "button", class: "opcion grande", onclick: function () {
          if (this.disabled) return;
          if (o === n) {
            this.classList.add("correcta"); sonido("bien"); if (!fallo) ok++; hablar(String(n));
            ops.querySelectorAll("button").forEach(function (z) { z.disabled = true; });
            aviso(cuerpo, azar(ANIMO_BIEN) + " Son " + n + ".", true);
            botonSigue(cuerpo, i + 1 === rondas, function () { i++; if (i < rondas) ronda(); else fin(ok, rondas); });
          } else { fallo = true; this.classList.add("incorrecta"); this.disabled = true; sonido("mal"); aviso(cuerpo, "Cuenta otra vez, despacito, con tu dedo.", false); }
        } }, [String(o)]));
      });
      cuerpo.appendChild(ops);
      PISTA = function () {
        var cosas = caja.children, k = 0;
        (function uno() {
          if (k > 0) cosas[k - 1].classList.remove("brilla");
          if (k >= cosas.length) return;
          cosas[k].classList.add("brilla"); cosas[k].setAttribute("data-n", k + 1); hablar(String(k + 1)); k++;
          setTimeout(uno, calma() ? 500 : 900);
        })();
        return "Contemos juntos. Pon tu dedo en cada uno.";
      };
      if (ajustes().voz) hablar("¿Cuántos hay?");
    }
    ronda();
  };

  /* Verdadero o falso: sin reloj; si no era, se intenta otra vez; al acertar se explica y el alumno decide cuándo seguir. */
  JUEGOS.vof = function (b, cuerpo, fin) {
    var frases = mezcla(b.frases);
    if (ajustes().corta) frases = frases.slice(0, 5);
    var i = 0, ok = 0;
    function siguiente() {
      cuerpo.innerHTML = "";
      var q = frases[i], fallo = false;
      cuerpo.appendChild(el("p", { class: "juego-info", texto: "Pregunta " + (i + 1) + " de " + frases.length + ". ¿Es verdad?" }));
      cuerpo.appendChild(el("div", { class: "pregunta" }, [q.e ? el("span", { class: "p-emoji grande", "aria-hidden": "true", texto: q.e }) : null,
        el("h2", { texto: q.f }), botonVoz(q.f + ". ¿Verdadero o falso?")]));
      var ops = el("div", { class: "cestas" });
      [[true, "✅", "Verdadero"], [false, "❌", "Falso"]].forEach(function (o) {
        ops.appendChild(el("button", { type: "button", class: "cesta", onclick: function () {
          if (this.disabled) return;
          if (o[0] !== !!q.v) {
            fallo = true; this.classList.add("incorrecta"); this.disabled = true; sonido("mal");
            aviso(cuerpo, "Esa no es. Léela otra vez y elige de nuevo.", false); return;
          }
          this.classList.add("correcta"); sonido("bien"); if (!fallo) ok++;
          ops.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
          var texto = azar(ANIMO_BIEN) + " Es " + (q.v ? "verdadero" : "falso") + "." + (q.x ? " " + q.x : "");
          aviso(cuerpo, texto, true);
          if (ajustes().voz) hablar(texto);
          botonSigue(cuerpo, i + 1 === frases.length, function () { i++; if (i < frases.length) siguiente(); else fin(ok, frases.length); });
        } }, [el("span", { "aria-hidden": "true", texto: o[1] }), o[2]]));
      });
      cuerpo.appendChild(ops);
      PISTA = function () { hablar(q.f); return "Te la leo despacio. Piensa: ¿eso pasa de verdad en la vida diaria?"; };
      if (ajustes().voz) hablar(q.f + ". ¿Verdadero o falso?");
    }
    siguiente();
  };

  JUEGOS.misiones = function (b, cuerpo, fin) {
    var hechos = 0;
    var listo = el("button", { type: "button", class: "boton", disabled: "disabled", onclick: function () { caras(); } }, ["✅ ¡Lo hicimos!"]);
    var lista = el("ul", { class: "mision-pasos" });
    b.pasos.forEach(function (p, k) {
      var id = "m" + k;
      var pic = b.pictos && b.pictos[k];
      lista.appendChild(el("li", { class: pic ? "con-picto" : "" }, [
        pic ? el("span", { class: "picto", "aria-hidden": "true", texto: pic }) : null,
        el("input", { type: "checkbox", id: id, onchange: function () {
          hechos += this.checked ? 1 : -1;
          if (this.checked) sonido("bien");
          if (hechos === b.pasos.length) listo.removeAttribute("disabled"); else listo.setAttribute("disabled", "disabled");
        } }),
        el("label", { for: id, texto: p })
      ]));
    });
    cuerpo.appendChild(el("div", { class: "tarjeta mision" }, [
      el("div", { class: "fila" }, [el("span", { class: "p-emoji", "aria-hidden": "true", texto: b.emoji }), el("h2", { texto: b.titulo }), botonVoz(b.resumen + ". " + b.pasos.join(". "))]),
      el("p", { texto: b.resumen }),
      el("p", { class: "suave", texto: "Para hacer con un adulto de la casa. Marquen cada paso cuando lo terminen." }),
      lista, listo
    ]));
    PISTA = function () { hablar(b.pasos.join(". ")); return "Te leo los pasos. Hagan uno a la vez y márquenlo cuando lo terminen. No hay prisa."; };
    function caras() {
      cuerpo.innerHTML = "";
      cuerpo.appendChild(el("div", { class: "tarjeta centro" }, [el("h2", { texto: "¿Cómo les fue?" }), botonVoz("¿Cómo les fue?"),
        el("div", { class: "opciones" }, ["😀 Muy bien", "🙂 Bien", "😐 Más o menos"].map(function (t) {
          return el("button", { type: "button", class: "opcion", onclick: function () { fin(1, 1); } }, [t]);
        }))]));
    }
  };
  JUEGOS.misiones.esMision = true;

  /* El camino de Lluvi: Lluvi tiene que llegar a la flor esquivando piedras y árboles.
     Preescolar: cada flecha mueve a Lluvi. Primaria y secundaria: primero se arma el camino y luego «¡Vamos!».
     Mapa: L = Lluvi, F = flor, R = piedra, A = árbol, G = gota que hay que juntar, . = libre. */
  var DIRS = { arriba: [-1, 0, "⬆️", "arriba"], abajo: [1, 0, "⬇️", "abajo"], izq: [0, -1, "⬅️", "a la izquierda"], der: [0, 1, "➡️", "a la derecha"] };
  function caminoCorto(m, ini, metas) {
    // Camino más corto juntando todas las gotas (búsqueda a lo ancho sobre posición + gotas juntadas).
    var gotas = [], f = m.length, c = m[0].length;
    for (var r = 0; r < f; r++) for (var k = 0; k < c; k++) if (m[r][k] === "G") gotas.push(r * c + k);
    var todo = (1 << gotas.length) - 1, cola = [[ini[0], ini[1], ini[2] || 0, []]], visto = {};
    while (cola.length) {
      var x = cola.shift(), clave = x[0] + "," + x[1] + "," + x[2];
      if (visto[clave]) continue; visto[clave] = 1;
      if (m[x[0]][x[1]] === "F" && x[2] === todo) return x[3];
      for (var d in DIRS) {
        var nf = x[0] + DIRS[d][0], nc = x[1] + DIRS[d][1];
        if (nf < 0 || nc < 0 || nf >= f || nc >= c || m[nf][nc] === "R" || m[nf][nc] === "A") continue;
        if (m[nf][nc] === "F" && (x[2] | 0) !== todo) { /* se puede pasar por la flor, pero no cuenta todavía */ }
        var g = gotas.indexOf(nf * c + nc), mk = g >= 0 ? x[2] | (1 << g) : x[2];
        cola.push([nf, nc, mk, x[3].concat(d)]);
      }
    }
    return null;
  }
  JUEGOS.camino = function (b, cuerpo, fin) {
    var mapas = b.mapas.map(function (x) { return Array.isArray(x) ? { m: x } : x; });
    if (ajustes().corta) mapas = mapas.slice(0, 3);
    var directo = nivelDe(b) === "preescolar", i = 0, ok = 0;
    function mapa() {
      cuerpo.innerHTML = "";
      var M = mapas[i].m, max = mapas[i].max, F = M.length, C = M[0].length, ini, meta, gotas = 0, choques = 0;
      for (var r = 0; r < F; r++) for (var k = 0; k < C; k++) {
        if (M[r][k] === "L") ini = [r, k];
        if (M[r][k] === "F") meta = [r, k];
        if (M[r][k] === "G") gotas++;
      }
      var pos = ini.slice(), juntadas = {}, programa = [], corriendo = false;
      cuerpo.appendChild(el("p", { class: "juego-info", texto: "Camino " + (i + 1) + " de " + mapas.length }));
      var instr = directo ? "Toca las flechas para llevar a Lluvi hasta la flor."
        : "Arma el camino con las flechas y luego toca «¡Vamos!»." + (gotas ? " Junta todas las gotas antes de llegar a la flor." : "") + (max ? " Usa " + max + " flechas o menos." : "");
      cuerpo.appendChild(el("div", { class: "fila centro" }, [el("h2", { class: "camino-instr", texto: instr }), botonVoz(function () { return instr + " " + describir(); })]));
      var tablero = el("div", { class: "camino-tablero", role: "img" });
      tablero.style.gridTemplateColumns = "repeat(" + C + ", 1fr)";
      var celdas = [];
      for (r = 0; r < F; r++) { celdas.push([]); for (k = 0; k < C; k++) {
        var ch = M[r][k], cel = el("div", { class: "camino-celda" + (ch === "R" || ch === "A" ? " bloque" : "") });
        var dibujo = { R: "🪨", A: "🌳", G: "💧", F: "🥀" }[ch];
        if (dibujo) cel.appendChild(el("span", { class: "camino-cosa" + (ch === "F" ? " camino-flor" : ch === "G" ? " camino-gota" : ""), texto: dibujo }));
        celdas[r].push(cel); tablero.appendChild(cel);
      } }
      var yo = el("img", { class: "camino-lluvi", src: "mascota/lluvi-feliz.svg", alt: "", width: "60", height: "58" });
      function pintaLluvi(cara) {
        yo.src = "mascota/lluvi-" + (cara || "feliz") + ".svg";
        celdas[pos[0]][pos[1]].appendChild(yo);
        tablero.setAttribute("aria-label", "Tablero. " + describir());
      }
      function describir() {
        var t = "Lluvi está en la fila " + (pos[0] + 1) + ", columna " + (pos[1] + 1) + ". La flor está en la fila " + (meta[0] + 1) + ", columna " + (meta[1] + 1) + ".";
        var p = [];
        for (var a = 0; a < F; a++) for (var z = 0; z < C; z++) if (M[a][z] === "R" || M[a][z] === "A") p.push("fila " + (a + 1) + " columna " + (z + 1));
        if (p.length) t += " Hay obstáculos en " + p.join(", ") + ".";
        if (gotas) t += " Gotas por juntar: " + (gotas - Object.keys(juntadas).length) + ".";
        return t;
      }
      cuerpo.appendChild(tablero);
      var prog = el("ol", { class: "camino-programa", "aria-label": "Tu camino" });
      var cuenta = el("p", { class: "suave camino-cuenta" });
      function pintaPrograma() {
        prog.innerHTML = "";
        programa.forEach(function (d, n) { prog.appendChild(el("li", { "aria-label": "Paso " + (n + 1) + ": " + DIRS[d][3], texto: DIRS[d][2] })); });
        cuenta.textContent = programa.length ? programa.length + (max ? " de " + max : "") + " flechas" : "Todavía no hay flechas.";
        vamos.disabled = !programa.length || corriendo;
      }
      function paso(d) {
        var nf = pos[0] + DIRS[d][0], nc = pos[1] + DIRS[d][1];
        if (nf < 0 || nc < 0 || nf >= F || nc >= C) return "borde";
        if (M[nf][nc] === "R" || M[nf][nc] === "A") return M[nf][nc];
        pos = [nf, nc];
        if (M[nf][nc] === "G" && !juntadas[nf + "," + nc]) { juntadas[nf + "," + nc] = 1; var gg = celdas[nf][nc].querySelector(".camino-gota"); if (gg) gg.classList.add("juntada"); sonido("bien"); }
        pintaLluvi();
        return "";
      }
      function llego() { return pos[0] === meta[0] && pos[1] === meta[1] && Object.keys(juntadas).length === gotas; }
      function choque(que, n) {
        choques++; sonido("mal"); pintaLluvi("aturdido");
        yo.classList.add("sacude"); setTimeout(function () { yo.classList.remove("sacude"); }, 500);
        var cosa = que === "R" ? "una piedra" : que === "A" ? "un árbol" : "la orilla";
        aviso(cuerpo, (n ? "En la flecha " + n + " Lluvi chocó con " + cosa + ". " : "¡Uy! Ahí hay " + cosa + ". ") + "Prueba otro camino.", false);
      }
      function gano() {
        var fl = celdas[meta[0]][meta[1]].querySelector(".camino-flor"); if (fl) fl.textContent = "🌸";
        pintaLluvi("feliz"); if (!choques) ok++;
        aviso(cuerpo, azar(ANIMO_BIEN) + " Lluvi regó la flor.", true);
        botonSigue(cuerpo, i + 1 === mapas.length, function () { i++; if (i < mapas.length) mapa(); else fin(ok, mapas.length, "Lluvi llegó a las " + mapas.length + " flores. Sin chocar: " + ok + "."); });
        flechas.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
      }
      function mueve(d) {
        if (corriendo || llego()) return;
        if (directo) {
          var r2 = paso(d);
          if (r2) choque(r2); else if (llego()) gano(); else if (pos[0] === meta[0] && pos[1] === meta[1]) aviso(cuerpo, "Te faltan gotas. Junta todas y regresa a la flor.", false);
          return;
        }
        if (max && programa.length >= max) { aviso(cuerpo, "Ya usaste " + max + " flechas. Quita una con ⌫ o toca «¡Vamos!».", false); return; }
        programa.push(d); pintaPrograma();
      }
      function correr() {
        if (corriendo || !programa.length) return;
        corriendo = true; pintaPrograma();
        pos = ini.slice(); juntadas = {}; cuerpo.querySelectorAll(".juntada").forEach(function (x) { x.classList.remove("juntada"); }); pintaLluvi();
        var n = 0;
        (function sig() {
          if (n >= programa.length) {
            corriendo = false; pintaPrograma();
            if (llego()) return gano();
            choques++;
            aviso(cuerpo, pos[0] === meta[0] && pos[1] === meta[1] ? "Llegaste a la flor, pero faltan gotas. Cambia el camino para juntarlas." : "Lluvi se quedó a medio camino. Agrega o cambia flechas.", false);
            setTimeout(function () { if (!corriendo && !llego()) { pos = ini.slice(); pintaLluvi(); } }, 1300);
            return;
          }
          var marca = prog.children[n]; if (marca) marca.classList.add("activa");
          var r3 = paso(programa[n]); n++;
          if (r3) { choque(r3, n); corriendo = false; pintaPrograma(); setTimeout(function () { if (!corriendo) { pos = ini.slice(); pintaLluvi(); prog.querySelectorAll(".activa").forEach(function (x) { x.classList.remove("activa"); }); } }, 1300); return; }
          setTimeout(sig, calma() ? 200 : 450);
        })();
      }
      var flechas = el("div", { class: "camino-flechas" });
      [["arriba", "Arriba"], ["izq", "Izquierda"], ["der", "Derecha"], ["abajo", "Abajo"]].forEach(function (d) {
        flechas.appendChild(el("button", { type: "button", class: "camino-flecha f-" + d[0], "aria-label": d[1], onclick: function () { mueve(d[0]); } }, [DIRS[d[0]][2]]));
      });
      cuerpo.appendChild(flechas);
      var vamos = el("button", { type: "button", class: "boton", onclick: correr }, ["▶️ ¡Vamos!"]);
      if (!directo) {
        cuerpo.appendChild(el("h3", { texto: "Tu camino" }));
        cuerpo.appendChild(prog); cuerpo.appendChild(cuenta);
        cuerpo.appendChild(el("div", { class: "botones centro" }, [
          el("button", { type: "button", class: "boton sec", onclick: function () { if (!corriendo) { programa.pop(); pintaPrograma(); } } }, ["⌫ Quitar"]),
          el("button", { type: "button", class: "boton sec", onclick: function () { if (!corriendo) { programa = []; pintaPrograma(); pos = ini.slice(); pintaLluvi(); } } }, ["🧹 Borrar todo"]),
          vamos
        ]));
        pintaPrograma();
      }
      pintaLluvi();
      PISTA = function () {
        if (llego()) return null;
        var desde = pos.slice(), mk = 0, gl = [];
        for (var a = 0; a < F; a++) for (var z = 0; z < C; z++) if (M[a][z] === "G") gl.push(a + "," + z);
        if (!directo) {
          // Se prueba el camino que lleva armado: si choca, se dice en qué flecha.
          var p = ini.slice(), jun = {};
          for (var n2 = 0; n2 < programa.length; n2++) {
            var nf = p[0] + DIRS[programa[n2]][0], nc = p[1] + DIRS[programa[n2]][1];
            if (nf < 0 || nc < 0 || nf >= F || nc >= C || M[nf][nc] === "R" || M[nf][nc] === "A") return "Revisa la flecha " + (n2 + 1) + ": ahí Lluvi choca. Quítala con ⌫ y prueba otra.";
            p = [nf, nc]; if (M[nf][nc] === "G") jun[nf + "," + nc] = 1;
          }
          desde = p; gl.forEach(function (g, q) { if (jun[g]) mk |= 1 << q; });
        } else gl.forEach(function (g, q) { if (juntadas[g]) mk |= 1 << q; });
        var ruta = caminoCorto(M, [desde[0], desde[1], mk]);
        if (!ruta || !ruta.length) return "Prueba quitar flechas y empezar otra vez.";
        var bt = flechas.querySelector(".f-" + ruta[0]);
        bt.classList.add("brilla"); setTimeout(function () { bt.classList.remove("brilla"); }, 2500);
        return "Yo iría " + DIRS[ruta[0]][3] + ". La flecha que brilla te ayuda.";
      };
    }
    function teclas(ev) {
      if (!cuerpo.isConnected || (zona && zona.hidden)) return document.removeEventListener("keydown", teclas);
      var d = { ArrowUp: "arriba", ArrowDown: "abajo", ArrowLeft: "izq", ArrowRight: "der" }[ev.key];
      if (d && !document.querySelector("dialog[open]") && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "")) { ev.preventDefault(); var b2 = cuerpo.querySelector(".f-" + d); if (b2 && !b2.disabled) b2.click(); }
    }
    document.addEventListener("keydown", teclas);
    mapa();
  };

  /* ---------- páginas ---------- */
  var filtroNivel = J.nivel(), filtroTipo = "todos", pestana = "clase", desplegados = {};
  function chipsNivel() { return chips(NIVELES, filtroNivel, function (v) { filtroNivel = v; J.ponNivel(v); pintar(); }, "¿En qué nivel vas?"); }

  function agrupada(cont, lista, modoDe) {
    if (!lista.length) { cont.appendChild(el("p", { texto: "No hay actividades con ese filtro todavía." })); return; }
    var orden = Object.keys(TIPOS);
    orden.forEach(function (t) {
      var de = lista.filter(function (a) { return a.tipo === t; });
      if (!de.length) return;
      cont.appendChild(el("h3", { class: "grupo-tipo", texto: TIPOS[t].emoji + " " + TIPOS[t].nombre }));
      var rej = el("div", { class: "rejilla-act" });
      // Solo 4 por tipo al inicio, para que la página no se vea saturada
      de.forEach(function (a, i) { var c = tarjeta(a, typeof modoDe === "function" ? modoDe(a) : modoDe); if (i >= 4 && !desplegados[t]) c.hidden = true; rej.appendChild(c); });
      cont.appendChild(rej);
      if (de.length > 4 && !desplegados[t]) {
        var mas = el("button", { type: "button", class: "boton sec chico ver-mas", "aria-expanded": "false", onclick: function () {
          rej.querySelectorAll("[hidden]").forEach(function (c) { c.hidden = false; }); desplegados[t] = 1; mas.remove();
        } }, ["Ver los " + de.length + ": " + TIPOS[t].nombre]);
        cont.appendChild(mas);
      }
    });
  }

  function catalogoJuegos(cont) {
    function sirve(a, tipo) { return a.tipo !== "misiones" && (tipo === "todos" || a.tipo === tipo || (tipo === "lluvi" && (a.b.lluvi || a.tipo === "camino"))) && sirveNivel(a.b, filtroNivel); }
    function hay(tipo) { return todas().some(function (a) { return sirve(a, tipo); }); }
    // Solo se ofrecen los tipos que sí tienen juegos en ese nivel.
    if (!hay(filtroTipo)) filtroTipo = "todos";
    cont.appendChild(chipsNivel());
    var tipos = [["todos", "Todos los juegos"], ["lluvi", "💧 Con Lluvi"]].concat(Object.keys(TIPOS).map(function (t) { return [t, TIPOS[t].emoji + " " + TIPOS[t].nombre]; })).filter(function (t) { return hay(t[0]); });
    cont.appendChild(chips(tipos, filtroTipo, function (v) { filtroTipo = v; pintar(); }, "Tipo de juego"));
    agrupada(cont, todas().filter(function (a) { return sirve(a, filtroTipo); }), "solo");
    cont.appendChild(el("a", { class: "tarjeta tambien", href: "aprende.html" }, [el("strong", { texto: "¿Quieres más?" }), " Ve a Aprende jugando: cuentos para elegir, trazos, mates, música y juegos de señas."]));
  }

  function cajaAlumno(cont) {
    var N = window.TFNube, a = N && N.alumno.actual();
    var caja = el("div", { class: "tarjeta mi-caja", "data-privado": "" });
    if (a) {
      if (a.viejo) {
        caja.appendChild(el("p", {}, [el("strong", { texto: "🔑 Tu código cambió. " }), "Pide el nuevo a tu maestra y escríbelo aquí."]));
        caja.appendChild(formularioCodigo(N, "Tu código nuevo", a));
      }
      caja.appendChild(el("div", { class: "fila" }, [
        el("span", { class: "yo-emoji", "aria-hidden": "true", texto: a.e || "🌱" }),
        el("div", {}, [el("strong", { texto: "¡Hola! Tu código es " + a.c }), el("small", { class: "suave", texto: a.viejo ? "Si eres otra persona, toca «Salir»." : "Tus avances le llegan a tu maestra. Si te toca prestar el celular, toca «Salir»: tu jardín se guarda. El diario, el tablero y la agenda son del celular: se quedan a la vista." })]),
        el("button", { type: "button", class: "boton sec chico", onclick: function () { if (confirmar(this)) { N.alumno.salir(); perfil = null; filtroNivel = J.nivel(); pintar(); } } }, ["Salir"])
      ]));
      if (!a.e && perfil) {
        var elige = el("div", { class: "emojis-elige", role: "group", "aria-label": "Elige tu emoji" });
        IDENTIDAD.forEach(function (e) { elige.appendChild(el("button", { type: "button", onclick: function () { N.alumno.ponEmoji(e).then(pintar); } }, [e])); });
        caja.appendChild(el("p", { texto: "Elige tu emoji. Así te va a reconocer tu maestra:" }));
        caja.appendChild(elige);
      }
    } else if (N && N.configurado) {
      caja.appendChild(formularioCodigo(N, "¿Tienes código de tu maestra?"));
    } else {
      caja.appendChild(el("p", {}, [el("strong", { texto: "🌱 Puedes jugar sin código. " }), "Tus estrellas y tu jardín se guardan en este celular."]));
    }
    cont.appendChild(caja);
  }
  function formularioCodigo(N, etiqueta, viejo) {
    var inp = el("input", { type: "text", id: "codigo", inputmode: "text", autocomplete: "off", autocapitalize: "characters", maxlength: "7", placeholder: "Ej. K7M2QX", "aria-describedby": "codigo-ayuda" });
    var msg = el("p", { class: "retro", role: "status" });
    var form = el("form", { class: "entrar", onsubmit: function (ev) {
      ev.preventDefault();
      if (viejo && inp.value.replace(/[^a-z0-9]/gi, "").length === 6) { pregunta(); return; }
      entra(false);
    } }, [
      el("label", { for: "codigo", texto: etiqueta }),
      el("div", { class: "fila" }, [inp, el("button", { type: "submit", class: "boton" }, ["Entrar"])]),
      el("small", { id: "codigo-ayuda", class: "suave", texto: "Solo lo escribes una vez. Si no tienes, puedes jugar igual." }), msg
    ]);
    // El celular puede haber cambiado de manos: el jardín guardado solo pasa al código nuevo si es la misma persona.
    function pregunta() {
      msg.className = "retro"; msg.textContent = "";
      msg.appendChild(el("strong", { texto: "¿El jardín de este celular es tuyo?" }));
      msg.appendChild(el("span", { class: "botones" }, [
        el("button", { type: "button", class: "boton chico", "data-mismo": "si", onclick: function () { entra(true); } }, [(viejo.e || "🌱") + " Sí, es mío"]),
        el("button", { type: "button", class: "boton sec chico", "data-mismo": "no", onclick: function () { entra(false); } }, ["No, soy otra persona"])]));
      msg.querySelector("button").focus({ preventScroll: true }); msg.scrollIntoView({ block: "center" });
    }
    function entra(mismo) {
      msg.textContent = "Buscando…"; msg.className = "retro";
      N.alumno.entrar(inp.value, mismo).then(function (p) { perfil = p; filtroNivel = J.nivel(); pintar(); }).catch(function (e) {
        msg.className = "retro mal";
        msg.textContent = e.message === "formato" ? "El código tiene 6 letras o números." : e.message === "no existe" ? "No encontré ese código. Revísalo con tu maestra." : "No me pude conectar. Revisa tu internet.";
      });
    }
    return form;
  }
  var pendiente = null;
  function confirmar(btn) {
    if (pendiente === btn) { pendiente = null; return true; }
    pendiente = btn; btn.textContent = "¿Seguro? Toca otra vez";
    setTimeout(function () { if (pendiente === btn) { pendiente = null; btn.textContent = "Salir"; } }, 3000);
    return false;
  }

  /* Ficha para imprimir que dejó la maestra: se abre el PDF y el alumno avisa cuando la terminó. */
  function tarjetaFicha(t) {
    var hechas = leerJSON("tf-fichas-hechas", {}), hecha = hechas[t.a] && hechas[t.a] > t.t;
    var c = el("div", { class: "act tarea durazno ficha-tarea" }, [
      el("span", { class: "act-emoji", "aria-hidden": "true", texto: "📄" }),
      el("strong", { texto: t.ti || "Ficha" }),
      el("small", { texto: "Ficha para imprimir · " + (MODOS[t.m] || "") }),
      el("a", { class: "boton sec chico", href: t.u, target: "_blank", rel: "noopener", texto: "Abrir ficha" }),
      hecha ? el("span", { class: "pastilla", texto: "✅ Ya la hiciste" }) : el("button", { type: "button", class: "boton chico", onclick: function () {
        hechas[t.a] = Date.now(); guardarJSON("tf-fichas-hechas", hechas);
        if (window.TFNube) TFNube.alumno.registrar({ a: t.a.slice(0, 60), m: MODOS[t.m] ? t.m : "solo", ok: 1, tot: 1, s: 3 });
        sonido("bien"); pintar();
      } }, ["✅ Ya la hice"])
    ]);
    return c;
  }

  /* Unidad de «Manos que hablan» que dejó la maestra. Se completa marcando todas las señas. */
  function tarjetaSenas(t) {
    var leo = t.a.indexOf("leo:") === 0;
    var fin = leo ? (leerJSON("tf-leo", {}).hechas || {})[t.a.slice(4)] : (leerJSON("tf-lsm", {}).fin || {})[t.a.slice(4)];
    return el("div", { class: "act tarea " + (leo ? "menta" : "lavanda") + " ficha-tarea" }, [
      el("span", { class: "act-emoji", "aria-hidden": "true", texto: leo ? "📖" : "🤟" }),
      el("strong", { texto: t.ti || "Señas" }),
      el("small", { texto: (leo ? "Leo y escribo · " : "Lengua de señas · ") + (MODOS[t.m] || "") }),
      fin ? el("span", { class: "pastilla", texto: "🏅 Terminada" }) : null,
      el("a", { class: "boton chico", href: t.u, texto: fin ? "Repasar" : leo ? "Abrir letra" : "Abrir unidad" })
    ]);
  }

  /* ¿Cómo te sientes hoy? Si toca «Necesito ayuda», le llega una alerta a la maestra. */
  function cajaAnimo(cont) {
    var N = window.TFNube, a = N && N.alumno.actual();
    if (!a || !N.configurado || !perfil) return;
    var hoyEs = hoy(), ult = leerJSON("tf-animo", {});
    var caja = el("div", { class: "tarjeta animo", "data-privado": "" });
    cont.appendChild(caja);
    function inicio() {
      caja.innerHTML = "";
      caja.appendChild(el("div", { class: "fila" }, [el("h2", { texto: "¿Cómo te sientes hoy?" }), botonVoz("¿Cómo te sientes hoy? Verde: bien. Amarillo: más o menos. Rojo: necesito ayuda.")]));
      if (ult.d === hoyEs && ult.n !== "rojo") caja.appendChild(el("p", { class: "suave", texto: "Hoy dijiste: " + (ult.n === "verde" ? "🟢 Bien" : "🟡 Más o menos") + ". Puedes cambiarlo cuando quieras." }));
      var b = el("div", { class: "cestas animo-ops" });
      [["verde", "🟢", "Bien"], ["amarillo", "🟡", "Más o menos"], ["rojo", "🔴", "Necesito ayuda"]].forEach(function (o) {
        b.appendChild(el("button", { type: "button", class: "cesta", onclick: function () { elige(o[0]); } }, [el("span", { "aria-hidden": "true", texto: o[1] }), o[2]]));
      });
      caja.appendChild(b);
    }
    function elige(n) {
      ult = { d: hoyEs, n: n }; guardarJSON("tf-animo", ult);
      caja.innerHTML = "";
      if (n === "verde") { caja.appendChild(el("p", { class: "retro ok", texto: "¡Qué bueno! Que tengas un gran día. 🌷" })); setTimeout(inicio, 2500); return; }
      if (n === "amarillo") {
        caja.appendChild(el("p", { class: "retro", texto: "Está bien no sentirse al cien. ¿Quieres respirar un ratito o leer un cuento?" }));
        caja.appendChild(el("div", { class: "botones" }, [el("a", { class: "boton sec", href: "calma.html", texto: "🍃 Rincón de calma" }), el("a", { class: "boton sec", href: "cuentos.html", texto: "📖 Cuentos sociales" }),
          el("button", { type: "button", class: "boton sec", onclick: inicio }, ["Volver"])]));
        return;
      }
      caja.appendChild(el("h2", { texto: "¿Qué pasa? Elige uno" }));
      var M = window.TF_MOTIVOS || {}, ops = el("div", { class: "opciones" });
      Object.keys(M).forEach(function (k) {
        ops.appendChild(el("button", { type: "button", class: "opcion", onclick: function () {
          ops.querySelectorAll("button").forEach(function (x) { x.disabled = true; });
          N.alumno.pideAyuda(k).then(function () {
            caja.innerHTML = "";
            caja.appendChild(el("p", { class: "retro ok", texto: "Listo. Tu aviso ya está guardado para tu maestra. Puede tardar en verlo." }));
            caja.appendChild(el("p", { texto: "Si necesitas ayuda ahora, busca a un adulto de confianza que esté cerca. Si estás en peligro ahora mismo, pide ayuda a un adulto o llama al 911." }));
            caja.appendChild(el("button", { type: "button", class: "boton sec chico", onclick: inicio }, ["Volver"]));
            hablar("Listo. Tu aviso ya está guardado para tu maestra. Si necesitas ayuda ahora, busca a un adulto de confianza.");
          }).catch(function () {
            caja.innerHTML = "";
            caja.appendChild(el("p", { class: "retro mal", texto: "No pude mandar el aviso. Por favor busca a tu maestra o a otro adulto de confianza y cuéntale." }));
            caja.appendChild(el("button", { type: "button", class: "boton sec chico", onclick: function () { elige("rojo"); } }, ["Intentar otra vez"]));
          });
        } }, [M[k]]));
      });
      caja.appendChild(ops);
      caja.appendChild(el("button", { type: "button", class: "boton sec chico", onclick: inicio }, ["Volver"]));
    }
    inicio();
  }

  function actividades(cont) {
    cajaAlumno(cont);
    cajaAnimo(cont);
    var nivel = filtroNivel;
    // Tareas de la maestra
    var tareas = perfil && perfil.tareas ? Object.keys(perfil.tareas).map(function (k) { return perfil.tareas[k]; }) : [];
    tareas = tareas.filter(function (t) { return busca(t.a) || ((t.a.indexOf("material:") === 0 || t.a.indexOf("lsm:") === 0 || t.a.indexOf("leo:") === 0) && t.u); }).sort(function (x, y) { return y.t - x.t; });
    if (tareas.length) {
      cont.appendChild(el("h2", { "data-privado": "", texto: "📌 Tu maestra te dejó" }));
      var r0 = el("div", { class: "rejilla-act", "data-privado": "" });
      tareas.forEach(function (t) {
        if (t.a.indexOf("material:") === 0) { r0.appendChild(tarjetaFicha(t)); return; }
        if (t.a.indexOf("lsm:") === 0 || t.a.indexOf("leo:") === 0) { r0.appendChild(tarjetaSenas(t)); return; }
        var a = busca(t.a), c = tarjeta(a, t.m); c.classList.add("tarea"); c.appendChild(el("small", { class: "modo", texto: MODOS[t.m] || "" })); r0.appendChild(c);
      });
      cont.appendChild(r0);
    }
    // Para ti: la lista ya viene hecha del panel (perfil.rec), sin decir los gustos. gus solo queda en perfiles viejos.
    var rec = (perfil && perfil.rec) || [], gus = (perfil && perfil.gus) || [];
    if (rec.length || gus.length) {
      var para = rec.length ? rec.map(busca).filter(Boolean) : todas().filter(function (a) { return gus.indexOf(a.b.gusto) >= 0 && sirveNivel(a.b, nivel); });
      if (para.length) {
        cont.appendChild(el("h2", { "data-privado": "", texto: "💖 Para ti" }));
        var r1 = el("div", { class: "rejilla-act", "data-privado": "" });
        para.slice(0, 6).forEach(function (a) { r1.appendChild(tarjeta(a, a.tipo === "misiones" ? "familia" : "solo")); });
        cont.appendChild(r1);
      }
    }
    var tabs = el("div", { class: "pestanas", role: "tablist" });
    [["clase", "🏫 En clase"], ["familia", "🏡 Con mi familia"], ["solo", "🧒 Yo solo"], ["jardin", "🌷 Mi jardín"]].forEach(function (t) {
      tabs.appendChild(el("button", { type: "button", role: "tab", "aria-selected": String(pestana === t[0]), onclick: function () { pestana = t[0]; pintar(); } }, [t[1]]));
    });
    cont.appendChild(tabs);
    var panelT = el("div", { class: "pestana-panel", role: "tabpanel" });
    cont.appendChild(panelT);
    if (pestana === "jardin") return jardin(panelT);
    var ayuda = {
      clase: "Actividades para hacer en el salón, cuando tu maestra te diga.",
      familia: "Misiones para hacer con un adulto de tu casa. También pueden jugar juntos.",
      solo: "Juegos para practicar tú solo, a tu ritmo y sin prisa."
    }[pestana];
    panelT.appendChild(el("p", { class: "suave", texto: ayuda }));
    panelT.appendChild(chipsNivel());
    var lista = todas().filter(function (a) { return sirveNivel(a.b, nivel); });
    if (pestana === "familia") lista = lista.filter(function (a) { return a.tipo === "misiones"; }).concat(lista.filter(function (a) { return a.tipo === "memorama"; }).slice(0, 4), lista.filter(function (a) { return a.tipo === "trivia"; }).slice(0, 4));
    else lista = lista.filter(function (a) { return a.tipo !== "misiones"; });
    agrupada(panelT, lista, pestana);
  }

  function jardin(cont) {
    var p = progreso();
    var flores = ["🌷", "🌻", "🌼", "🌸", "🌹", "🪻", "💐", "🌺"];
    var j = el("div", { class: "jardin", "aria-label": "Tu jardín tiene " + p.hechas.length + " flores" });
    cont.appendChild(el("div", { class: "lluvi-dice" }, [
      el("img", { src: "mascota/lluvi-" + (p.hechas.length ? "feliz" : "calma") + ".svg", alt: "", width: "70", height: "68" }),
      el("p", { texto: p.hechas.length ? "¡Tienes " + p.hechas.length + (p.hechas.length === 1 ? " flor" : " flores") + "! Cada vez que terminas una actividad, yo riego una nueva." : "Soy Lluvi. Cuando termines tu primera actividad, voy a regar tu primera flor." })
    ]));
    if (!p.hechas.length) j.appendChild(el("p", { texto: "Tu jardín está esperando su primera flor. ¡Termina una actividad para sembrarla!" }));
    p.hechas.slice(0, 60).reverse().forEach(function (h, k) {
      j.appendChild(el("span", { class: "flor", title: (busca(h.a) || { b: { titulo: h.a } }).b.titulo, texto: h.s === 3 ? flores[k % flores.length] : h.s === 2 ? "🌱" : "🌿" }));
    });
    var est = Object.keys(p.estrellas).reduce(function (s, k) { return s + p.estrellas[k]; }, 0);
    cont.appendChild(el("div", { class: "stats" }, [
      el("div", { class: "tarjeta rosa" }, [el("strong", { texto: String(p.hechas.length) }), el("small", { texto: "actividades" })]),
      el("div", { class: "tarjeta amarillo" }, [el("strong", { texto: String(est) }), el("small", { texto: "estrellas" })]),
      el("div", { class: "tarjeta durazno" }, [el("strong", { texto: String(p.dias.length) }), el("small", { texto: p.dias.length === 1 ? "día de juego" : "días de juego" })])
    ]));
    cont.appendChild(j);
    cont.appendChild(el("h3", { texto: "Mis insignias" }));
    var ins = el("div", { class: "insignias" });
    INSIGNIAS.forEach(function (i) {
      var tiene = !!p.insignias[i.id];
      ins.appendChild(el("div", { class: "insignia" + (tiene ? "" : " apagada"), title: i.texto }, [el("span", { "aria-hidden": "true", texto: tiene ? i.emoji : "🔒" }), el("strong", { texto: i.nombre }), el("small", { texto: i.texto })]));
    });
    cont.appendChild(ins);
  }

  var contenedor = null;
  function pintar() {
    if (!main || (PAGINA !== "juegos" && PAGINA !== "actividades")) return;
    if (!contenedor) { contenedor = el("div", { class: "app-juegos" }); main.appendChild(contenedor); }
    if (zona && !zona.hidden) return;
    contenedor.innerHTML = "";
    if (PAGINA === "juegos") catalogoJuegos(contenedor); else actividades(contenedor);
  }

  function ruta(ev) {
    var m = location.hash.match(/^#jugar\/([a-z]+:[a-z0-9-]+)(?:\/([a-z]+))?/), abierto = zona && !zona.hidden;
    if (m) {
      if (ev && !abierto) { desdeLista = true; vieneDe = ""; }
      abrirJuego(m[1], m[2]);
    } else if (abierto) { desdeLista = false; cerrarJuego(); } else pintar();
  }
  window.addEventListener("hashchange", ruta);
  // La altura se guarda al tocar la tarjeta, antes de que el juego la tape.
  if (main) main.addEventListener("click", function (e) { if (e.target.closest && e.target.closest(".app-juegos a[href^='#jugar']")) alturaLista = window.scrollY; }, true);

  if ((PAGINA === "actividades" || PAGINA === "juegos") && window.TFNube && TFNube.alumno.actual()) {
    TFNube.alumno.perfil().then(function (p) { perfil = p; filtroNivel = J.nivel(); pintar(); }).catch(function () {});
  }
  if (window.TFNube && (TFNube.configurado || TFNube.local)) {
    usaJuegosMaestra(TFNube.juegos.guardados());
    cargandoMaestra = true;
    TFNube.juegos.cargar().then(usaJuegosMaestra).catch(function () {}).then(function () {
      cargandoMaestra = false;
      if (zona && !zona.hidden) return;
      ruta();
    });
  }
  ruta();
})();

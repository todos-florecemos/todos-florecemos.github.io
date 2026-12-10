/* Todos Florecemos: menú para celular y ajustes de accesibilidad.
   Los ajustes se guardan en el teléfono (localStorage "tf-ajustes"). */
(function () {
  var html = document.documentElement;
  var CLAVE = "tf-ajustes";
  function leer() { try { return JSON.parse(localStorage.getItem(CLAVE) || "{}"); } catch (e) { return {}; } }
  function guardar(a) { try { localStorage.setItem(CLAVE, JSON.stringify(a)); } catch (e) {} }
  var aj = leer();

  function aplicar() {
    html.classList.toggle("letra-grande", aj.tam === 1);
    html.classList.toggle("letra-enorme", aj.tam === 2);
    html.classList.toggle("contraste", !!aj.contraste);
    html.classList.toggle("facil", !!aj.facil);
    html.classList.toggle("calma", !!aj.calma);
  }

  // Modo proyectar: esconde lo privado mientras se proyecta en clase.
  function proyectando() { return html.classList.contains("proyectando"); }
  function ponProyectar(si) {
    try { if (si) localStorage.setItem("tf-proyectar", "1"); else localStorage.removeItem("tf-proyectar"); } catch (e) {}
    html.classList.toggle("proyectando", si);
    pintaProyectar();
  }
  function pintaProyectar() {
    var si = proyectando();
    var b = document.getElementById("proyectar-boton"), est = document.getElementById("proyectar-estado"), acc = document.getElementById("acc-proyectar");
    if (b) { b.textContent = si ? "Apagar modo proyectar" : "📽️ Prender modo proyectar"; b.setAttribute("aria-pressed", String(si)); }
    if (est) est.textContent = si ? "El modo proyectar está prendido: ya puedes conectar el proyector." : "El modo proyectar está apagado.";
    if (acc) acc.setAttribute("aria-pressed", String(si));
  }
  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("#proyectar-boton, #acc-proyectar, #proyectar-salir, [data-proyectar-salir]");
    if (!t) return;
    if (t.id === "proyectar-boton" || t.id === "acc-proyectar") ponProyectar(!proyectando());
    else ponProyectar(false);
  });
  pintaProyectar();

  // Menú: el botón de arriba (computadora) y el "Más" de la barra de abajo (celular) abren el mismo menú.
  var botones = document.querySelectorAll(".menu-boton");
  var menu = document.getElementById("menu");
  if (botones.length && menu) {
    var poner = function (abierto) {
      menu.classList.toggle("abierto", abierto);
      botones.forEach(function (b) { b.setAttribute("aria-expanded", abierto ? "true" : "false"); });
    };
    botones.forEach(function (b) {
      b.addEventListener("click", function () { poner(!menu.classList.contains("abierto")); });
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.classList.contains("abierto")) poner(false); });
    document.addEventListener("click", function (e) {
      if (menu.classList.contains("abierto") && !menu.contains(e.target) && !e.target.closest(".menu-boton")) poner(false);
    });
  }


  // Filtros de Material y Avisos: botones con data-valor y elementos con data-nivel o data-grupo.
  document.querySelectorAll("[data-filtros]").forEach(function (grupo) {
    var campo = grupo.getAttribute("data-filtros");
    var lista = document.querySelector('[data-filtrable="' + campo + '"]');
    if (!lista) return;
    grupo.querySelectorAll("button").forEach(function (b) {
      b.addEventListener("click", function () {
        var val = b.getAttribute("data-valor");
        grupo.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        lista.querySelectorAll("[data-" + campo + "]").forEach(function (n) {
          var mio = n.getAttribute("data-" + campo);
          n.hidden = !!val && mio !== val && mio !== "todos" && mio !== "Todos";
        });
      });
    });
  });

  // Panel de accesibilidad
  var accBoton = document.querySelector(".acc-boton");
  var panel = document.getElementById("acc-panel");
  if (!accBoton || !panel) return;

  function cerrar() { panel.hidden = true; accBoton.setAttribute("aria-expanded", "false"); }
  accBoton.addEventListener("click", function () {
    panel.hidden = !panel.hidden;
    accBoton.setAttribute("aria-expanded", panel.hidden ? "false" : "true");
    if (!panel.hidden) panel.querySelector("button").focus();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) { cerrar(); accBoton.focus(); } });

  function marcar() {
    panel.querySelectorAll("[data-tam]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(Number(b.dataset.tam) === (aj.tam || 0)));
    });
    panel.querySelectorAll("[data-opcion]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(!!aj[b.dataset.opcion]));
    });
  }
  panel.querySelectorAll("[data-tam]").forEach(function (b) {
    b.addEventListener("click", function () { aj.tam = Number(b.dataset.tam); guardar(aj); aplicar(); marcar(); });
  });
  panel.querySelectorAll("[data-opcion]").forEach(function (b) {
    b.addEventListener("click", function () { var k = b.dataset.opcion; aj[k] = !aj[k]; guardar(aj); aplicar(); marcar(); });
  });
  marcar();

  // Escuchar la página (voz del navegador, en español)
  var leerBoton = document.getElementById("acc-leer");
  var bloques = [], i = 0, hablando = false;
  function voz() {
    var v = (speechSynthesis.getVoices() || []).filter(function (x) { return /^es/i.test(x.lang); });
    return v.find(function (x) { return /MX|419|US/i.test(x.lang); }) || v[0] || null;
  }
  function limpiar() { document.querySelectorAll(".leyendo").forEach(function (n) { n.classList.remove("leyendo"); }); }
  function parar() {
    hablando = false; speechSynthesis.cancel(); limpiar();
    if (leerBoton) { leerBoton.textContent = "🔊 Escuchar esta página"; leerBoton.setAttribute("aria-pressed", "false"); }
  }
  function siguiente() {
    limpiar();
    if (!hablando || i >= bloques.length) { parar(); return; }
    var n = bloques[i++];
    var texto = (n.innerText || "").trim();
    if (!texto) { siguiente(); return; }
    n.classList.add("leyendo");
    n.scrollIntoView({ block: "center", behavior: html.classList.contains("calma") ? "auto" : "smooth" });
    var u = new SpeechSynthesisUtterance(texto);
    u.lang = "es-MX"; u.rate = 0.95;
    var v = voz(); if (v) u.voice = v;
    u.onend = siguiente; u.onerror = siguiente;
    speechSynthesis.speak(u);
  }
  if (leerBoton) {
    if (!("speechSynthesis" in window)) { leerBoton.hidden = true; }
    leerBoton.addEventListener("click", function () {
      if (hablando) { parar(); return; }
      bloques = Array.prototype.slice.call(document.querySelectorAll("main h1, main h2, main p, main li, main .seccion"))
        .filter(function (n) { return !n.closest(".seccion") || n.classList.contains("seccion"); });
      i = 0; hablando = true;
      leerBoton.textContent = "⏹️ Detener lectura"; leerBoton.setAttribute("aria-pressed", "true");
      cerrar(); siguiente();
    });
  }
  var reiniciar = document.getElementById("acc-reiniciar");
  if (reiniciar) reiniciar.addEventListener("click", function () { aj = {}; guardar(aj); aplicar(); marcar(); });
})();

/* Dibujos de Twemoji (CC BY 4.0) en lugar de los emoji del teléfono, para que se vean igual en todos.
   Solo cambia los que tienen imagen en twemoji/ (lista en window.TF_TW). */
(function () {
  if (!window.TF_TW || !document.body) return;
  var hay = {};
  window.TF_TW.split(",").forEach(function (c) { hay[c] = 1; });
  var SALTA = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, OPTION: 1, SELECT: 1, OPTGROUP: 1, TITLE: 1, SVG: 1, CODE: 1 };
  var re = /(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|[0-9#*]️?⃣)/u;
  var seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter("es", { granularity: "grapheme" }) : null;
  function partes(t) {
    if (seg) return Array.from(seg.segment(t), function (s) { return s.segment; });
    return Array.from(t);
  }
  function codigo(g) {
    var s = g.indexOf("‍") < 0 ? g.replace(/️/g, "") : g;
    return Array.from(s).map(function (c) { return c.codePointAt(0).toString(16); }).join("-");
  }
  function cambia(nodo) {
    var t = nodo.nodeValue;
    if (!t || !re.test(t)) return;
    var frag = document.createDocumentFragment(), buf = "", hubo = false;
    partes(t).forEach(function (g) {
      var c = re.test(g) && codigo(g);
      if (c && hay[c]) {
        if (buf) { frag.appendChild(document.createTextNode(buf)); buf = ""; }
        var img = document.createElement("img");
        img.className = "tw"; img.alt = g; img.draggable = false; img.decoding = "async";
        img.onerror = function () { hay[c] = 0; this.replaceWith(document.createTextNode(this.alt)); }; // sin señal: el emoji del celular
        img.src = "twemoji/" + c + ".svg";
        frag.appendChild(img); hubo = true;
      } else buf += g;
    });
    if (!hubo) return;
    if (buf) frag.appendChild(document.createTextNode(buf));
    nodo.parentNode.replaceChild(frag, nodo);
  }
  function recorre(raiz) {
    if (raiz.nodeType === 3) { if (raiz.parentNode && !SALTA[raiz.parentNode.nodeName.toUpperCase()]) cambia(raiz); return; }
    if (raiz.nodeType !== 1 || SALTA[raiz.nodeName.toUpperCase()] || raiz.closest("[data-sin-tw]")) return;
    var w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) { var p = n.parentNode; return p && !SALTA[p.nodeName.toUpperCase()] && !p.closest("[data-sin-tw]") && re.test(n.nodeValue) ? 1 : 3; }
    });
    var lista = [], n;
    while ((n = w.nextNode())) lista.push(n);
    lista.forEach(cambia);
  }
  window.TFTw = recorre;
  recorre(document.body);
  new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      if (m.type === "characterData") recorre(m.target);
      else m.addedNodes.forEach(recorre);
    });
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
})();

/* Sin internet: guarda las páginas que se visitan (service worker, sin manifest: no se instala como app)
   y avisa cuando no hay señal. */
(function () {
  if ("serviceWorker" in navigator && !/[?&]local=1/.test(location.search)) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (r) { r.update(); }).catch(function () {}); });
  }
  var aviso = null;
  function pinta() {
    if (navigator.onLine) { if (aviso) { aviso.remove(); aviso = null; } return; }
    if (aviso || !document.body) return;
    aviso = document.createElement("p"); aviso.className = "aviso-sin-red";
    aviso.setAttribute("role", "status");
    aviso.textContent = "📡 Sin internet. Puedes seguir jugando; tu avance se guarda en el celular y se sube cuando vuelva la señal.";
    document.body.insertBefore(aviso, document.body.firstChild);
  }
  window.addEventListener("online", pinta); window.addEventListener("offline", pinta);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", pinta); else pinta();
})();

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

  // Menú
  var boton = document.querySelector(".menu-boton");
  var menu = document.getElementById("menu");
  if (boton && menu) {
    boton.addEventListener("click", function () {
      var abierto = menu.classList.toggle("abierto");
      boton.setAttribute("aria-expanded", abierto ? "true" : "false");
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

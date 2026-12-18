/* Caja de herramientas: copiar ajustes, mi lista, fechas próximas y rúbrica DUA interactiva. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var norm = function (t) { return (t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };

  function copiar(texto, boton) {
    var listo = function () {
      if (!boton) return;
      var antes = boton.textContent;
      boton.textContent = "✅ Copiado";
      setTimeout(function () { boton.textContent = antes; }, 1600);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(texto).then(listo, function () { respaldo(texto); listo(); });
    } else { respaldo(texto); listo(); }
  }
  function respaldo(texto) {
    var a = document.createElement("textarea");
    a.value = texto; a.setAttribute("readonly", ""); a.style.position = "fixed"; a.style.opacity = "0";
    document.body.appendChild(a); a.select();
    try { document.execCommand("copy"); } catch (e) { /* nada */ }
    document.body.removeChild(a);
  }

  /* ---------- Banco de ajustes ---------- */
  function ajustes() {
    var items = $$(".aj");
    if (!items.length) return;
    var CLAVE = "tf-mis-ajustes";
    var lista = [];
    try { lista = JSON.parse(localStorage.getItem(CLAVE) || "[]"); } catch (e) { lista = []; }
    var filtro = new URLSearchParams(location.search).get("c") || "";
    var q = $("#aj-q");

    function texto(li) { return $(".aj-t", li).textContent; }
    function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(lista)); } catch (e) { /* nada */ } }
    function pintarLista() {
      var caja = $(".aj-mi-lista");
      $("[data-aj-n]").textContent = lista.length;
      caja.hidden = lista.length === 0;
      items.forEach(function (li) {
        var b = $("[data-aj-elegir]", li), dentro = lista.indexOf(li.dataset.id) >= 0;
        b.setAttribute("aria-pressed", dentro ? "true" : "false");
        b.textContent = dentro ? "✔️ En mi lista" : "➕ A mi lista";
      });
    }
    function elegidos() {
      return items.filter(function (li) { return lista.indexOf(li.dataset.id) >= 0; }).map(function (li) {
        return { t: texto(li), b: li.closest(".aj-barrera").querySelector("h2").textContent.trim() };
      });
    }
    function aplicar() {
      var t = norm(q.value.trim()), visibles = 0;
      items.forEach(function (li) {
        var ok = (!filtro || li.dataset.p.split(" ").indexOf(filtro) >= 0) &&
                 (!t || norm(texto(li)).indexOf(t) >= 0);
        li.hidden = !ok;
        if (ok) visibles++;
      });
      $$(".aj-barrera").forEach(function (s) { s.hidden = !$$(".aj:not([hidden])", s).length; });
      $$("[data-aj-filtro]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.ajFiltro === filtro ? "true" : "false"); });
      $(".aj-cuenta").textContent = visibles + (visibles === 1 ? " ajuste" : " ajustes");
      $(".aj-nada").hidden = visibles > 0;
    }
    $$("[data-aj-filtro]").forEach(function (b) {
      b.addEventListener("click", function () { filtro = b.dataset.ajFiltro; aplicar(); });
    });
    q.addEventListener("input", aplicar);
    document.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      var li = b.closest(".aj");
      if (b.hasAttribute("data-aj-copiar")) copiar(texto(li), b);
      if (b.hasAttribute("data-aj-elegir")) {
        var i = lista.indexOf(li.dataset.id);
        if (i >= 0) lista.splice(i, 1); else lista.push(li.dataset.id);
        guardar(); pintarLista();
      }
      if (b.hasAttribute("data-aj-copiar-lista")) {
        copiar(elegidos().map(function (x) { return "• " + x.t; }).join("\n"), b);
      }
      if (b.hasAttribute("data-aj-borrar-lista")) { lista = []; guardar(); pintarLista(); }
      if (b.hasAttribute("data-aj-ver-lista")) verLista();
    });
    function verLista() {
      var grupos = {};
      elegidos().forEach(function (x) { (grupos[x.b] = grupos[x.b] || []).push(x.t); });
      var html = "";
      Object.keys(grupos).forEach(function (g) {
        html += "<h2>" + esc(g) + "</h2><ul>" + grupos[g].map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>";
      });
      var w = window.open("", "_blank");
      if (!w) return;
      w.document.write('<!doctype html><html lang="es"><meta charset="utf-8"><title>Mis ajustes razonables</title>' +
        '<style>body{font-family:system-ui,sans-serif;max-width:46rem;margin:2rem auto;padding:0 1rem;color:#3a3150;line-height:1.5}' +
        'h1{font-size:1.5rem}h2{font-size:1.05rem;margin-top:1.4rem}li{margin:.3rem 0}.linea{border-bottom:1px solid #999;display:inline-block;min-width:16rem}' +
        '@media print{button{display:none}}</style><h1>Mis ajustes razonables</h1>' +
        '<p>Alumno o código: <span class="linea"></span> &nbsp; Fecha: <span class="linea" style="min-width:8rem"></span></p>' + html +
        '<p style="color:#777;font-size:.85rem;margin-top:2rem">Banco de ajustes de Todos Florecemos · todos-florecemos.github.io</p>' +
        '<button onclick="print()">🖨️ Imprimir</button></html>');
      w.document.close();
    }
    function esc(t) { var d = document.createElement("div"); d.textContent = t; return d.innerHTML; }
    pintarLista();
    aplicar();
    if (filtro) { var s = $(".aj-buscar"); if (s) s.scrollIntoView(); }
  }

  /* ---------- Calendario ---------- */
  var DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  function fechaDe(li, anio) {
    if (li.dataset.f) {
      var p = li.dataset.f.split("-");
      if (p.length === 1) return null;
      return new Date(anio, +p[0] - 1, +p[1]);
    }
    var r = li.dataset.r.split("-");
    if (r[0] === "u") return new Date(anio, +r[1], 0);
    var dia = DIAS.indexOf(r[0]), mes = +r[2] - 1;
    if (r[1] === "u") {
      var d = new Date(anio, mes + 1, 0);
      while (d.getDay() !== dia) d.setDate(d.getDate() - 1);
      return d;
    }
    var f = new Date(anio, mes, 1);
    while (f.getDay() !== dia) f.setDate(f.getDate() + 1);
    f.setDate(f.getDate() + 7 * (+r[1] - 1));
    return f;
  }
  function fechas() {
    var items = $$(".fe");
    if (!items.length) return;
    var hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    var prox = [];
    items.forEach(function (li) {
      var f = fechaDe(li, hoy.getFullYear());
      if (!f) return;
      if (f < hoy) f = fechaDe(li, hoy.getFullYear() + 1);
      if (li.dataset.r) $("[data-fe-este]", li).textContent = DIAS[f.getDay()] + " " + f.getDate() + " de " + MESES[f.getMonth()] + " de " + f.getFullYear();
      var dias = Math.round((f - hoy) / 864e5);
      if (dias === 0) li.classList.add("fe-hoy");
      prox.push({ li: li, f: f, d: dias });
    });
    prox.sort(function (a, b) { return a.f - b.f; });
    var ul = $("[data-fe-proximas]");
    ul.innerHTML = prox.slice(0, 3).map(function (x) {
      var cuando = x.d === 0 ? "¡Hoy!" : x.d === 1 ? "Mañana" : "En " + x.d + " días";
      return "<li><strong>" + cuando + "</strong> (" + x.f.getDate() + " de " + MESES[x.f.getMonth()] + "): " + $("h3", x.li).textContent + "</li>";
    }).join("");
    $(".fe-proximas").hidden = false;
  }

  /* ---------- Rúbrica para revisar la evaluación ---------- */
  function rubrica() {
    var tabla = $(".ru-revisa");
    if (!tabla) return;
    var CLAVE = "tf-rubrica-dua";
    var guardado = {};
    try { guardado = JSON.parse(localStorage.getItem(CLAVE) || "{}"); } catch (e) { guardado = {}; }
    $$("input[type=radio]", tabla).forEach(function (r) { if (guardado[r.name] === r.value) r.checked = true; });
    function resumen() {
      var marcadas = $$("input:checked", tabla), barreras = [], camino = [];
      guardado = {};
      marcadas.forEach(function (r) {
        guardado[r.name] = r.value;
        if (r.value === "0") barreras.push(r.dataset.ruCriterio);
        if (r.value === "1") camino.push(r.dataset.ruCriterio);
      });
      try { localStorage.setItem(CLAVE, JSON.stringify(guardado)); } catch (e) { /* nada */ }
      var total = $$("tbody tr:not(.ru-principio)", tabla).length, p = $(".ru-resumen");
      if (!marcadas.length) { p.hidden = true; return; }
      var txt = "Llevas " + marcadas.length + " de " + total + " filas. ";
      if (barreras.length) txt += "Empieza por quitar estas barreras: " + barreras.join(", ") + ". ";
      else if (camino.length) txt += "No hay barreras fuertes. Para que sea accesible para todos, mejora: " + camino.join(", ") + ".";
      else txt += "¡Tu evaluación ya es accesible en lo que revisaste!";
      p.textContent = txt; p.hidden = false;
    }
    tabla.addEventListener("change", resumen);
    var limpiar = $("[data-ru-limpiar]");
    if (limpiar) limpiar.addEventListener("click", function () { $$("input:checked", tabla).forEach(function (r) { r.checked = false; }); resumen(); });
    resumen();
  }

  document.addEventListener("DOMContentLoaded", function () { ajustes(); fechas(); rubrica(); });
})();

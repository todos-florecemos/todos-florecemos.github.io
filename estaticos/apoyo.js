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

  /* ---------- Barreras (BAP): práctica y registro ---------- */
  function bapPractica() {
    var caja = $(".bap-practica");
    if (!caja) return;
    var casos = [];
    try { casos = JSON.parse($("#bap-casos").textContent); } catch (e) { return; }
    for (var i = casos.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = casos[i]; casos[i] = casos[j]; casos[j] = t; }
    var n = 0, bien = 0, contestado = false;
    var botones = $$("[data-bap-op]", caja), retro = $("[data-bap-retro]", caja), sig = $("[data-bap-sig]", caja);
    var nombre = function (id) { var b = $('[data-bap-op="' + id + '"]', caja); return b ? b.textContent.trim() : id; };
    function mostrar() {
      contestado = false;
      if (n >= casos.length) {
        $("[data-bap-caso]", caja).textContent = "¡Terminaste! Acertaste " + bien + " de " + casos.length + ".";
        botones.forEach(function (b) { b.hidden = true; });
        retro.hidden = true;
        sig.textContent = "↺ Otra vez"; sig.hidden = false;
        return;
      }
      $("[data-bap-caso]", caja).textContent = casos[n].t;
      botones.forEach(function (b) { b.hidden = false; b.disabled = false; b.classList.remove("bap-ok", "bap-no"); });
      retro.hidden = true; sig.hidden = true;
      $("[data-bap-cuenta]", caja).textContent = "Caso " + (n + 1) + " de " + casos.length;
    }
    botones.forEach(function (b) {
      b.addEventListener("click", function () {
        if (contestado) return;
        contestado = true;
        var c = casos[n], ok = b.dataset.bapOp === c.r;
        if (ok) bien++;
        b.classList.add(ok ? "bap-ok" : "bap-no");
        if (!ok) $('[data-bap-op="' + c.r + '"]', caja).classList.add("bap-ok");
        botones.forEach(function (x) { x.disabled = true; });
        retro.textContent = (ok ? "✅ ¡Así es! " : "💡 La respuesta es «" + nombre(c.r).replace(/^\S+\s/, "") + "». ") + c.e;
        retro.hidden = false; sig.textContent = "Siguiente ➜"; sig.hidden = false; sig.focus();
      });
    });
    sig.addEventListener("click", function () {
      if (n >= casos.length) { n = 0; bien = 0; } else n++;
      mostrar();
    });
    mostrar();
  }

  function bapRegistro() {
    var reg = $("#registro");
    if (!reg || !$(".bap-bloque", reg)) return;
    var CLAVE = "tf-bap";
    var datos = { m: {}, t: {} };
    try { datos = JSON.parse(localStorage.getItem(CLAVE) || "") || datos; } catch (e) { /* vacío */ }
    datos.m = datos.m || {}; datos.t = datos.t || {};
    var cajas = $$("[data-bap-k]", reg), textos = $$("[data-bap-t]", reg);
    cajas.forEach(function (c) { c.checked = (datos.m[c.dataset.bapK] || []).indexOf(c.value) >= 0; });
    textos.forEach(function (t) { t.value = datos.t[t.dataset.bapT] || ""; });
    var CTX = { aula: "aula", escuela: "escuela", familia: "familia", comunidad: "comunidad" };

    function leer() {
      datos = { m: {}, t: {} };
      cajas.forEach(function (c) { if (c.checked) (datos.m[c.dataset.bapK] = datos.m[c.dataset.bapK] || []).push(c.value); });
      textos.forEach(function (t) { if (t.value.trim()) datos.t[t.dataset.bapT] = t.value; });
      try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch (e) { /* nada */ }
    }
    function resumen() {
      var grupos = [], total = 0, trans = 0;
      $$(".bap-bloque", reg).forEach(function (f) {
        var items = [];
        $$(".bap-it", f).forEach(function (li) {
          var cs = datos.m[li.dataset.k] || [];
          li.classList.toggle("bap-marcada", cs.length > 0);
          if (!cs.length) return;
          total++; if (cs.length > 1) trans++;
          items.push({ t: $("p", li).textContent, c: cs, tr: cs.length > 1 });
        });
        var otra = datos.t["o-" + f.dataset.sub];
        if (otra) { total++; items.push({ t: otra, c: [], tr: null }); }
        if (items.length) grupos.push({ f: f, items: items, q: datos.t["q-" + f.dataset.sub], a: datos.t["a-" + f.dataset.sub] });
      });
      var div = $("[data-bap-resumen]", reg);
      if (!total) { div.innerHTML = '<p class="suave">Todavía no marcas ninguna barrera.</p>'; return ""; }
      var esc = function (x) { var d = document.createElement("div"); d.textContent = x; return d.innerHTML; };
      var html = "<p><strong>" + total + (total === 1 ? " barrera" : " barreras") + "</strong>: " + trans + " transversal" + (trans === 1 ? "" : "es") +
        " y " + (total - trans) + " específica" + (total - trans === 1 ? "" : "s") + " o sin contexto.</p>";
      var txt = "Barreras detectadas (" + total + ")\n";
      grupos.forEach(function (g) {
        var nom = g.f.dataset.nombre;
        html += "<h4>" + esc(nom) + "</h4><ul>";
        txt += "\n" + nom.toUpperCase() + "\n";
        g.items.forEach(function (it) {
          var donde = it.c.map(function (c) { return CTX[c]; }).join(", ");
          var tipo = it.tr === null ? "" : it.tr ? "transversal" : "específica";
          html += "<li>" + esc(it.t) + (donde ? " <small>(" + donde + ")</small>" : "") + (tipo ? ' <span class="pastilla">' + tipo + "</span>" : "") + "</li>";
          txt += "• " + it.t + (donde ? " (" + donde + ")" : "") + (tipo ? ", " + tipo : "") + "\n";
        });
        html += "</ul>";
        if (g.q) { html += "<p><small>Quién la genera:</small> " + esc(g.q) + "</p>"; txt += "Quién la genera: " + g.q + "\n"; }
        if (g.a) { html += "<p><small>Qué vamos a hacer:</small> " + esc(g.a) + "</p>"; txt += "Qué vamos a hacer: " + g.a + "\n"; }
      });
      div.innerHTML = html;
      return txt;
    }
    reg.addEventListener("change", function () { leer(); resumen(); });
    reg.addEventListener("input", function (e) { if (e.target.matches("[data-bap-t]")) { leer(); resumen(); } });
    $("[data-bap-imprimir]", reg).addEventListener("click", function () {
      document.body.classList.add("imprime-bap");
      window.print();
      setTimeout(function () { document.body.classList.remove("imprime-bap"); }, 500);
    });
    $("[data-bap-copiar]", reg).addEventListener("click", function (e) {
      var t = resumen();
      if (t) copiar(t, e.currentTarget);
    });
    $("[data-bap-borrar]", reg).addEventListener("click", function () {
      cajas.forEach(function (c) { c.checked = false; });
      textos.forEach(function (t) { t.value = ""; });
      var n = $("[data-bap-nombre]", reg); if (n) n.value = "";
      leer(); resumen();
    });
    resumen();
  }

  document.addEventListener("DOMContentLoaded", function () { ajustes(); fechas(); rubrica(); bapPractica(); bapRegistro(); });
})();

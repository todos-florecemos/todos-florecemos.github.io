/* Pequeños científicos: experimento por nivel con predicción, «¿qué pasó?», diario de observación y hoja para imprimir.
   Datos: window.AP_DATOS.experimentos (contenido/ciencia.yaml). Lo que se anota se guarda en el celular (tf-ciencia). */
(function () {
  var caja = document.getElementById("ciencia");
  if (!caja || !window.AP) return;
  var el = AP.el, mezcla = AP.mezcla, D = (window.AP_DATOS || {}).experimentos || [];
  var CORTO = { preescolar: "pre", primaria: "pri", secundaria: "sec" };
  var FLOTA = [["🪨", "La piedra", 0], ["🍃", "La hoja", 1], ["🔑", "La llave", 0], ["🍎", "La manzana", 1], ["🪙", "La moneda", 0], ["🧽", "La esponja seca", 1], ["🪵", "El pedazo de madera", 1], ["🥄", "La cuchara de metal", 0], ["🦆", "El patito de hule", 1], ["🧷", "El seguro", 0], ["🍊", "La naranja con cáscara", 1], ["🔩", "El tornillo", 0]];

  function datos() { return AP.leer("tf-ciencia", {}); }
  function guarda(d) { AP.guardar("tf-ciencia", d); }

  function lista() {
    caja.textContent = "";
    var n = CORTO[AP.nivel()], d = datos();
    caja.appendChild(el("p", { class: "ap-q", texto: "Elige un experimento. Primero piensa qué va a pasar y después compruébalo." }));
    caja.appendChild(el("div", { class: "rejilla" }, D.map(function (e) {
      var hecho = d[e.id + "-" + n] && d[e.id + "-" + n].fin;
      return el("a", { class: "seccion " + e.color, href: "#exp/" + e.id }, [el("span", { class: "emoji", "aria-hidden": "true", texto: e.emoji }), el("strong", { texto: e.titulo }), el("small", { texto: e[n].pregunta }), hecho ? el("small", { class: "ap-chip", texto: "✅ Ya lo hiciste" }) : null]);
    })));
  }

  function abrir(id) {
    var e = D.filter(function (x) { return x.id === id; })[0];
    if (!e) { lista(); return; }
    var n = CORTO[AP.nivel()], v = e[n], clave = e.id + "-" + n, d = datos(), reg = d[clave] || {};
    caja.textContent = "";
    var art = el("article", { class: "tarjeta ci-exp " + e.color });
    art.appendChild(el("div", { class: "fila" }, [el("a", { class: "boton sec chico", href: "#", texto: "← Experimentos" }), el("h2", { texto: e.emoji + " " + e.titulo })]));
    art.appendChild(el("div", { class: "ap-lee" }, [el("p", { class: "ap-q", texto: "🔬 " + v.pregunta }), AP.botonVoz(v.pregunta, "Escuchar la pregunta")]));
    art.appendChild(el("p", { class: "ci-seguridad", texto: "⚠️ " + e.seguridad }));
    art.appendChild(el("h3", { texto: "Necesitas" }));
    art.appendChild(el("ul", { class: "ci-materiales" }, v.materiales.map(function (m) { var p = m.split(" "); return el("li", {}, [el("span", { "aria-hidden": "true", texto: p[0] }), el("small", { texto: p.slice(1).join(" ") })]); })));

    // 1. Predicción
    var paso1 = el("section", { class: "ci-bloque" }, [el("h3", { texto: "1. ¿Qué crees que va a pasar?" }), el("p", { class: "ap-q", texto: v.prediccion.q })]);
    var predBs = el("div", { class: "ap-opciones-r" });
    v.prediccion.o.forEach(function (o, i) {
      predBs.appendChild(el("button", { type: "button", class: "ap-op" + (reg.pred === i ? " elegida" : ""), "aria-pressed": String(reg.pred === i), texto: o, onclick: function () {
        reg.pred = i; d = datos(); d[clave] = reg; guarda(d);
        predBs.querySelectorAll("button").forEach(function (b, k) { b.classList.toggle("elegida", k === i); b.setAttribute("aria-pressed", String(k === i)); });
        paso2.hidden = false; paso2.scrollIntoView({ behavior: AP.sinMovimiento() ? "auto" : "smooth", block: "start" });
        AP.hablar(n === "pre" ? "Muy bien. Ahora hagamos el experimento." : "");
      } }));
    });
    paso1.appendChild(predBs);
    if (n === "sec") paso1.appendChild(el("p", { class: "suave", texto: "Escribe en tu cuaderno por qué lo crees: eso es tu hipótesis." }));
    art.appendChild(paso1);

    // 2. Pasos
    var paso2 = el("section", { class: "ci-bloque" }, [el("h3", { texto: "2. Hazlo paso a paso" })]);
    paso2.hidden = reg.pred == null;
    paso2.appendChild(el("ol", { class: "ci-pasos" }, v.pasos.map(function (p) { return el("li", {}, [el("span", { class: "ci-picto", "aria-hidden": "true", texto: p[0] }), el("span", { texto: p[1] }), AP.botonVoz(p[1], "Escuchar el paso")]); })));
    paso2.appendChild(el("div", { class: "botones" }, [el("button", { type: "button", class: "boton", texto: "✅ Ya lo hice", onclick: function () { paso3.hidden = false; paso3.scrollIntoView({ behavior: AP.sinMovimiento() ? "auto" : "smooth", block: "start" }); } })]));
    art.appendChild(paso2);

    // 3. ¿Qué pasó?
    var paso3 = el("section", { class: "ci-bloque" }, [el("h3", { texto: "3. ¿Qué pasó?" })]);
    paso3.hidden = !reg.obs && reg.obs !== 0;
    var r = el("div", { class: "ap-retro", "aria-live": "polite" }), expl = el("div", { class: "ci-explica" });
    var obsBs = el("div", { class: "ap-opciones-r" });
    v.prediccion.o.forEach(function (o, i) {
      obsBs.appendChild(el("button", { type: "button", class: "ap-op" + (reg.obs === i ? " elegida" : ""), texto: o, onclick: function () {
        reg.obs = i; reg.fin = Date.now(); d = datos(); var primera = !(d[clave] && d[clave].fin); d[clave] = reg; guarda(d);
        obsBs.querySelectorAll("button").forEach(function (b, k) { b.classList.toggle("elegida", k === i); });
        var esperado = v.resultado.o, coincide = reg.pred === i;
        var msj = coincide ? "¡Tu predicción se cumplió!" : "Tu predicción fue diferente de lo que pasó. Así aprenden los científicos: comparan lo que pensaban con lo que ven.";
        if (esperado != null && i !== esperado) msj += " Normalmente pasa «" + v.prediccion.o[esperado] + "». Si te salió distinto, revisa los pasos y repítelo.";
        AP.retro(r, msj, true);
        expl.textContent = "";
        expl.appendChild(el("div", { class: "ap-lee" }, [el("p", {}, [el("strong", { texto: "¿Por qué pasa? " }), v.resultado.t]), AP.botonVoz(v.resultado.t, "Escuchar la explicación")]));
        if (v.reto) expl.appendChild(el("p", { class: "tarjeta amarillo", texto: "🚀 Reto: " + v.reto }));
        if (primera) AP.anotar("ciencia:" + clave, 1, 1);
      } }));
    });
    paso3.appendChild(el("p", { class: "suave", texto: "Toca lo que viste." }));
    paso3.appendChild(obsBs); paso3.appendChild(r); paso3.appendChild(expl);
    art.appendChild(paso3);
    if (reg.obs != null) setTimeout(function () { obsBs.children[reg.obs] && obsBs.children[reg.obs].click(); }, 0);

    if (v.juego === "flota") art.appendChild(juegoFlota());
    if (v.diario || v.medir) art.appendChild(diario(clave, v, n));

    art.appendChild(el("div", { class: "botones" }, [el("button", { type: "button", class: "boton sec", texto: "🖨️ Imprimir hoja de registro", onclick: function () { imprimir(e, v, n); } })]));
    caja.appendChild(art);
    art.querySelector("h2").setAttribute("tabindex", "-1"); art.querySelector("h2").focus({ preventScroll: true });
    window.scrollTo({ top: art.getBoundingClientRect().top + window.scrollY - 80, behavior: "auto" });
  }

  function juegoFlota() {
    var s = el("section", { class: "ci-bloque ci-juego" }, [el("h3", { texto: "🎮 Juego: ¿flota o se hunde?" })]);
    var items = mezcla(FLOTA).slice(0, 6), i = 0, ok = 0, intento = 0, r = el("div", { class: "ap-retro", "aria-live": "polite" }), zona = el("div");
    function uno() {
      zona.textContent = ""; r.textContent = ""; r.className = "ap-retro";
      if (i >= items.length) { AP.finRonda(zona, "ciencia:flota-juego", ok, items.length, function () { i = 0; ok = 0; items = mezcla(FLOTA).slice(0, 6); uno(); }, "¡Clasificaste todo!"); return; }
      var it = items[i]; intento = 0;
      zona.appendChild(el("p", { class: "ap-dibujo", "aria-hidden": "true", texto: it[0] }));
      zona.appendChild(el("p", { class: "ap-q centro", texto: "¿" + it[1] + " flota o se hunde?" }));
      AP.hablar(zona.lastChild.textContent);
      zona.appendChild(el("div", { class: "cestas" }, [["🛟", "Flota", 1], ["⬇️", "Se hunde", 0]].map(function (c) {
        return el("button", { type: "button", class: "cesta", onclick: function () {
          if (AP.esperando(r)) return;
          intento++;
          if (c[2] === it[2]) { if (intento === 1) ok++; AP.retro(r, AP.animo() + " " + (it[2] ? "Flota." : "Se hunde."), true); i++; AP.sigue(r, i >= items.length, uno); }
          else AP.retro(r, "Mmm, piénsalo otra vez. Si tienes una tina, ¡pruébalo!", false);
        } }, [el("span", { "aria-hidden": "true", texto: c[0] }), c[1]]);
      })));
    }
    s.appendChild(zona); s.appendChild(r); uno();
    return s;
  }

  function diario(clave, v, n) {
    var s = el("section", { class: "ci-bloque" }, [el("h3", { texto: n === "pre" ? "📅 Mi diario del experimento" : "📅 Registro de observaciones" })]);
    var d = datos(), reg = d[clave] || {}; reg.dias = reg.dias || [];
    var dosGrupos = n === "sec" && clave.indexOf("frijol") === 0;
    var form = el("form", { class: "ci-form" });
    var nota = el("input", { type: "text", maxlength: "120", placeholder: n === "pre" ? "¿Qué viste hoy? (o díselo a un adulto para que lo escriba)" : "¿Qué observaste?", "aria-label": "Lo que observé" });
    form.appendChild(nota);
    var m1, m2;
    if (v.medir) {
      m1 = el("input", { type: "number", step: "0.1", min: "0", inputmode: "decimal", "aria-label": dosGrupos ? "Medida con luz" : "Medida", placeholder: dosGrupos ? "Con luz (mm)" : "Medida" });
      form.appendChild(m1);
      if (dosGrupos) { m2 = el("input", { type: "number", step: "0.1", min: "0", inputmode: "decimal", "aria-label": "Medida en oscuridad", placeholder: "Oscuridad (mm)" }); form.appendChild(m2); }
    }
    form.appendChild(el("button", { type: "submit", class: "boton chico", texto: "➕ Anotar" }));
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (!nota.value.trim() && !(m1 && m1.value)) return;
      reg.dias.push({ t: Date.now(), x: nota.value.trim().slice(0, 120), a: m1 && m1.value ? +m1.value : null, b: m2 && m2.value ? +m2.value : null });
      d = datos(); d[clave] = Object.assign(d[clave] || {}, { dias: reg.dias }); guarda(d);
      nota.value = ""; if (m1) m1.value = ""; if (m2) m2.value = "";
      pintaLista();
    });
    s.appendChild(form);
    var ls = el("div"); s.appendChild(ls);
    function pintaLista() {
      ls.textContent = "";
      if (!reg.dias.length) { ls.appendChild(el("p", { class: "suave", texto: "Todavía no hay anotaciones. Se guardan solo en este celular." })); return; }
      ls.appendChild(el("ol", { class: "ci-dias" }, reg.dias.map(function (x, k) {
        return el("li", {}, [el("strong", { texto: "Día " + (k + 1) + " " }), el("small", { class: "suave", texto: new Date(x.t).toLocaleDateString("es-MX", { day: "numeric", month: "short" }) + " " }),
          x.a != null ? el("span", { texto: (dosGrupos ? "luz " + x.a + " mm, oscuridad " + (x.b != null ? x.b : "?") + " mm. " : x.a + ". ") }) : null, x.x]);
      })));
      if (dosGrupos && reg.dias.some(function (x) { return x.a != null; })) ls.appendChild(grafica(reg.dias));
      ls.appendChild(el("button", { type: "button", class: "boton sec chico", texto: "🗑️ Borrar anotaciones", onclick: function () { reg.dias = []; d = datos(); if (d[clave]) d[clave].dias = []; guarda(d); pintaLista(); } }));
    }
    pintaLista();
    return s;
  }
  function grafica(dias) {
    var W = 320, H = 180, P = 30, max = Math.max.apply(null, dias.map(function (x) { return Math.max(x.a || 0, x.b || 0); }).concat([10]));
    var NS = "http://www.w3.org/2000/svg", svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.setAttribute("class", "ci-grafica"); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "Gráfica de altura contra días");
    function linea(k, color) {
      var pts = dias.map(function (x, i) { return x[k] == null ? null : [P + i * (W - 2 * P) / Math.max(1, dias.length - 1), H - P - x[k] * (H - 2 * P) / max]; }).filter(Boolean);
      var pl = document.createElementNS(NS, "polyline"); pl.setAttribute("points", pts.map(function (p) { return p.join(","); }).join(" ")); pl.setAttribute("fill", "none"); pl.setAttribute("stroke", color); pl.setAttribute("stroke-width", "3"); svg.appendChild(pl);
      pts.forEach(function (p) { var c = document.createElementNS(NS, "circle"); c.setAttribute("cx", p[0]); c.setAttribute("cy", p[1]); c.setAttribute("r", 4); c.setAttribute("fill", color); svg.appendChild(c); });
    }
    var ej = document.createElementNS(NS, "path"); ej.setAttribute("d", "M" + P + " " + P / 2 + " V" + (H - P) + " H" + (W - P / 2)); ej.setAttribute("stroke", "#6d6585"); ej.setAttribute("fill", "none"); svg.appendChild(ej);
    linea("a", "#e0a800"); linea("b", "#5b4a8a");
    var cont = el("figure", { class: "ci-fig" }); cont.appendChild(svg);
    cont.appendChild(el("figcaption", { class: "suave", texto: "🟡 Con luz · 🟣 Oscuridad · máximo " + max + " mm" }));
    return cont;
  }

  function imprimir(e, v, n) {
    var w = window.open("", "_blank");
    if (!w) { window.print(); return; }
    var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    var lineas = function (k) { return new Array(k + 1).join('<div class="l"></div>'); };
    w.document.write('<!DOCTYPE html><html lang="es-MX"><head><meta charset="utf-8"><title>' + esc(e.titulo) + '</title><style>body{font-family:Verdana,sans-serif;margin:1.5cm;color:#000}h1{font-size:20pt;margin:0}h2{font-size:13pt;margin:.8cm 0 .2cm}.l{border-bottom:1px solid #999;height:.9cm}.caja{border:2px solid #000;height:6cm;border-radius:8px}ol li{margin:.2cm 0}table{border-collapse:collapse;width:100%}td,th{border:1px solid #000;height:.9cm;padding:2px 6px}.n{font-size:10pt}</style></head><body>' +
      '<p class="n">Nombre: ______________________________ Fecha: ____________</p><h1>' + esc(e.emoji + " " + e.titulo) + "</h1><p><strong>" + esc(v.pregunta) + "</strong></p>" +
      "<h2>Lo que necesito</h2><p>" + esc(v.materiales.join(" · ")) + "</p>" +
      "<h2>" + (n === "sec" ? "Mi hipótesis" : "¿Qué creo que va a pasar?") + "</h2>" + (n === "pre" ? '<div class="caja"></div><p class="n">Dibújalo.</p>' : lineas(3)) +
      "<h2>Pasos</h2><ol>" + v.pasos.map(function (p) { return "<li>" + esc(p[1]) + "</li>"; }).join("") + "</ol>" +
      "<h2>¿Qué pasó?</h2>" + (n === "pre" ? '<div class="caja"></div>' : lineas(4)) +
      (v.diario || v.medir ? "<h2>Registro</h2><table><tr><th>Día</th><th>" + (v.medir ? "Medida" : "Lo que vi") + "</th><th>Notas</th></tr>" + new Array(8).join("<tr><td></td><td></td><td></td></tr>") + "</table>" : "") +
      (n === "sec" ? "<h2>Conclusión: ¿se cumplió mi hipótesis? ¿Por qué?</h2>" + lineas(4) : "") +
      '<p class="n">Todos Florecemos · Pequeños científicos</p><script>window.onload=function(){window.print()}<\/script></body></html>');
    w.document.close();
  }

  function ruta() { var m = location.hash.match(/^#exp\/([\w-]+)/); if (m) abrir(m[1]); else lista(); }
  window.addEventListener("hashchange", ruta);
  AP.alCambiarNivel(ruta);
  ruta();
})();

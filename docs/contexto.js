/* Todos Florecemos: Análisis del Contexto de la Escuela Inclusiva.
   Cuestionario de 30 afirmaciones (1 a 5) en cultura, política y práctica, semáforo por dimensión,
   comparación entre ciclos, diagnóstico, plan de prioridades con seguimiento y encuestas anónimas.
   Datos en window.TF_CONTEXTO (contenido/contexto.yaml).

   TFContexto.montar(raiz, {store, panel}) dibuja la herramienta. store guarda los ciclos:
   - panel (maestra): Firebase privado/contexto/<ciclo>; fotos de evidencia en privado-archivos/<id>;
     encuestas en encuestas-contexto/<id> (público) y respuestas en resp-contexto/<id>/<k>.
   - página pública: localStorage tf-contexto (sin fotos ni encuestas).
   TFContexto.encuesta(raiz, N) dibuja la encuesta anónima (encuesta.html?e=<id>).
   Datos de un ciclo: {r: "30 dígitos, 0 = sin contestar", t, diag: {fort, barr, vinc, acc},
   plan: {cultura|politica|practica: [{p, o, m, a, r, ti, f, e, h, ev, fotos: [id]}]}} */
(function () {
  var D = window.TF_CONTEXTO;
  if (!D) return;
  var ESCALA = D.escala, SEM = D.semaforo, FAM = D.familias || [];
  var CRIT = [], CATS = [], DIMS = D.dimensiones;
  DIMS.forEach(function (d) {
    d.categorias.forEach(function (c) {
      c.dim = d.id; c.desde = CRIT.length; CATS.push(c);
      c.criterios.forEach(function (x, i) { CRIT.push({ d: d.id, c: c.id, n: i + 1, t: x.t, s: x.s, i: CRIT.length }); });
    });
  });
  var NCRIT = CRIT.length;
  var DIAG = [["fort", "Principales fortalezas de la escuela regular"], ["barr", "Principales barreras que enfrentan los alumnos y alumnas"],
    ["vinc", "Nivel y tipo de vinculación que existe entre educación especial y básica"], ["acc", "Acciones que han implementado para eliminar o minimizar las barreras que enfrentan los educandos"]];
  var CAMPOS = [["p", "Prioridad identificada", "input"], ["o", "Objetivo", "textarea"], ["m", "Meta", "textarea"], ["a", "Acciones", "textarea"],
    ["r", "Responsable", "input"], ["ti", "Tiempo", "input"], ["e", "Evidencias (qué va a mostrar que se cumplió)", "textarea"]];

  /* ---------- utilidades ---------- */
  function el(tag, attrs, hijos) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === "texto") n.textContent = v;
      else if (k.indexOf("on") === 0 && typeof v === "function") n.addEventListener(k.slice(2), v);
      else if (k === "value") n.value = v;
      else if (k === "checked") n.checked = !!v;
      else n.setAttribute(k, v === true ? "" : v);
    });
    (hijos || []).forEach(function (h) { if (h != null && h !== false) n.appendChild(typeof h === "string" ? document.createTextNode(h) : h); });
    return n;
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function msg(texto, mal) { var m = el("p", { class: "retro flotante " + (mal ? "mal" : "ok"), role: "status", texto: texto }); document.body.appendChild(m); setTimeout(function () { m.remove(); }, 3500); }
  function dosToques(btn, texto, accion) {
    btn.addEventListener("click", function () {
      if (btn.dataset.seguro) { accion(); return; }
      var antes = btn.textContent; btn.dataset.seguro = "1"; btn.textContent = texto;
      setTimeout(function () { delete btn.dataset.seguro; btn.textContent = antes; }, 3500);
    });
    return btn;
  }
  function arr(x) { return Array.isArray(x) ? x.filter(function (y) { return y != null; }) : x && typeof x === "object" ? Object.keys(x).sort(function (a, b) { return a - b; }).map(function (k) { return x[k]; }).filter(function (y) { return y != null; }) : []; }
  function cicloActual() { var h = new Date(), y = h.getFullYear(); return h.getMonth() >= 7 ? y + "-" + (y + 1) : (y - 1) + "-" + y; }
  function cicloTexto(c) { return "Ciclo " + c.replace("-", " - "); }
  function normaliza(d) {
    d = d || {};
    var r = String(d.r || "").replace(/[^0-5]/g, "");
    while (r.length < NCRIT) r += "0";
    d.r = r.slice(0, NCRIT);
    d.diag = d.diag || {};
    var p = d.plan || {};
    d.plan = {};
    DIMS.forEach(function (x) { d.plan[x.id] = arr(p[x.id]).map(function (f) { f.fotos = arr(f.fotos); return f; }); });
    return d;
  }
  function val(r, i) { return parseInt(r.charAt(i), 10) || 0; }
  function prom(vals) { var v = vals.filter(Boolean); return v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : null; }
  function semaforo(p) { if (p == null) return { clase: "gris", emoji: "⚪", txt: "Sin datos" }; for (var i = 0; i < SEM.length; i++) if (p >= SEM[i][0]) return { clase: SEM[i][1], emoji: SEM[i][2], txt: SEM[i][3] }; return { clase: "rojo", emoji: "🔴", txt: "Barrera" }; }
  function uno(p) { return p == null ? "–" : (Math.round(p * 10) / 10).toFixed(1); }
  function catStats(r, c) {
    var vals = c.criterios.map(function (_, k) { return val(r, c.desde + k); });
    return { suma: vals.reduce(function (a, b) { return a + b; }, 0), n: vals.filter(Boolean).length, p: prom(vals) };
  }
  function dimProm(r, d) { return prom(CRIT.filter(function (x) { return x.d === d; }).map(function (x) { return val(r, x.i); })); }
  function contestadas(r) { return r.replace(/0/g, "").length; }
  function hoyISO() { var h = new Date(); h.setMinutes(h.getMinutes() - h.getTimezoneOffset()); return h.toISOString().slice(0, 10); }
  function diasA(f) { if (!f) return null; return Math.round((new Date(f + "T12:00:00") - new Date(hoyISO() + "T12:00:00")) / 864e5); }
  function estadoFila(f) {
    if (f.h) return { clase: "verde", txt: "✔ Hecha" };
    var d = diasA(f.f);
    if (d == null) return { clase: "gris", txt: "Sin fecha" };
    if (d < 0) return { clase: "rojo", txt: "⚠️ Vencida hace " + (-d) + " día" + (d === -1 ? "" : "s") };
    if (d <= 14) return { clase: "amarillo", txt: d === 0 ? "⏰ Vence hoy" : "⏰ Vence en " + d + " día" + (d === 1 ? "" : "s") };
    return { clase: "gris", txt: "🗓️ " + new Date(f.f + "T12:00:00").toLocaleDateString("es-MX", { day: "numeric", month: "short" }) };
  }
  // Acciones sin terminar que vencen en 14 días o ya vencieron (para avisos en el panel).
  function pendientes(todos) {
    var out = [];
    Object.keys(todos || {}).forEach(function (c) {
      var d = normaliza(JSON.parse(JSON.stringify(todos[c])));
      DIMS.forEach(function (x) { d.plan[x.id].forEach(function (f) { var n = diasA(f.f); if (!f.h && n != null && n <= 14) out.push({ ciclo: c, p: f.p || "(sin título)", f: f.f, dias: n }); }); });
    });
    return out.sort(function (a, b) { return a.dias - b.dias; });
  }
  // Promedios por categoría de las encuestas anónimas de un ciclo.
  function colectivo(encuestas, respuestas, ciclo) {
    var out = { docentes: { n: 0, v: {} }, familias: { n: 0, v: {} } };
    Object.keys(encuestas || {}).forEach(function (id) {
      var e = encuestas[id]; if (!e || e.c !== ciclo || !out[e.p]) return;
      var g = out[e.p];
      Object.keys((respuestas || {})[id] || {}).forEach(function (k) {
        var r = String(respuestas[id][k].r || ""); g.n++;
        if (e.p === "docentes") CRIT.forEach(function (x) { var v = val(r, x.i); if (v) (g.v[x.c] = g.v[x.c] || []).push(v); });
        else FAM.forEach(function (x, i) { var v = val(r, i); if (v) (g.v[x.c] = g.v[x.c] || []).push(v); });
      });
    });
    ["docentes", "familias"].forEach(function (k) { Object.keys(out[k].v).forEach(function (c) { out[k].v[c] = prom(out[k].v[c]); }); });
    return out;
  }
  function reducir(f, max) {
    return new Promise(function (ok, mal) {
      var img = new Image(), u = URL.createObjectURL(f);
      img.onload = function () {
        var e = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * e); c.height = Math.round(img.height * e);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        var q = 0.75, d = c.toDataURL("image/jpeg", q);
        while (d.length > 400000 && q > 0.4) { q -= 0.1; d = c.toDataURL("image/jpeg", q); }
        ok(d);
      };
      img.onerror = function () { mal(new Error("imagen")); };
      img.src = u;
    });
  }
  function enlaces(r) {
    return el("p", { class: "ctx-recursos" }, ["📎 En el sitio: "].concat((r || []).map(function (x, i) {
      return el("span", {}, [i ? " · " : "", el("a", { href: x[0], target: "_blank", rel: "noopener", texto: x[1] })]);
    })));
  }

  /* ---------- herramienta completa ---------- */
  function montar(raiz, op) {
    var store = op.store, enPanel = !!op.panel;
    var todos = {}, encuestas = {}, respuestas = {}, ciclo = cicloActual(), datos = normaliza({}), vista = "resultados", timer = null;
    var estado = el("span", { class: "ctx-guardado suave", role: "status", "aria-live": "polite" });
    var cuerpo = el("div", { class: "ctx-cuerpo" });
    var selCiclo = el("select", { "aria-label": "Ciclo escolar", onchange: function () { cambiaCiclo(this.value); } });
    var tabs = el("div", { class: "pestanas ctx-pestanas", role: "tablist" });
    var VISTAS = [["resultados", "📊 Resultados"], ["cuestionario", "📝 Cuestionario"], ["diagnostico", "🔍 Diagnóstico"], ["plan", "🗓️ Plan"]].concat(enPanel ? [["encuestas", "📨 Encuestas"]] : []);
    VISTAS.forEach(function (v) {
      tabs.appendChild(el("button", { type: "button", role: "tab", "data-v": v[0], onclick: function () { ir(v[0]); } }, [v[1]]));
    });
    raiz.innerHTML = "";
    raiz.appendChild(el("div", { class: "ctx-cabeza fila" }, [el("label", { class: "ctx-ciclo" }, ["Ciclo escolar ", selCiclo]),
      el("button", { type: "button", class: "boton sec chico", onclick: imprimir }, ["🖨️ Imprimir todo"]), estado]));
    raiz.appendChild(tabs);
    raiz.appendChild(cuerpo);
    cuerpo.appendChild(el("p", { class: "suave", texto: "Cargando…" }));

    Promise.all([store.ciclos().catch(function () { return {}; }), enPanel ? store.encuestas().catch(function () { return {}; }) : {}, enPanel ? store.respuestas().catch(function () { return {}; }) : {}]).then(function (r) {
      todos = r[0] || {}; encuestas = r[1] || {}; respuestas = r[2] || {};
      Object.keys(todos).forEach(function (c) { todos[c] = normaliza(todos[c]); });
      var conDatos = Object.keys(todos).sort();
      if (!todos[ciclo] && conDatos.length && conDatos[conDatos.length - 1] > ciclo) ciclo = conDatos[conDatos.length - 1];
      pintaCiclos(); cambiaCiclo(ciclo);
      if (!contestadas(datos.r)) ir("cuestionario");
    });

    function pintaCiclos() {
      var y = parseInt(cicloActual(), 10), set = {};
      [y - 1, y, y + 1].forEach(function (a) { set[a + "-" + (a + 1)] = 1; });
      Object.keys(todos).forEach(function (c) { set[c] = 1; });
      selCiclo.innerHTML = "";
      Object.keys(set).sort().reverse().forEach(function (c) {
        selCiclo.appendChild(el("option", { value: c, texto: c.replace("-", " - ") + (todos[c] && contestadas(todos[c].r) ? " ✔" : "") }));
      });
      selCiclo.value = ciclo;
    }
    function cambiaCiclo(c) { ciclo = c; datos = todos[c] = todos[c] || normaliza({}); ir(vista); }
    function guardar() {
      estado.textContent = "Guardando…";
      clearTimeout(timer);
      timer = setTimeout(function () {
        datos.t = Date.now();
        store.guardar(ciclo, JSON.parse(JSON.stringify(datos))).then(function () { estado.textContent = "✔ Guardado"; }, function () {
          estado.textContent = "⚠️ No se guardó"; msg("No se pudo guardar. Revisa tu conexión.", true);
        });
      }, 700);
    }
    function ir(v) {
      vista = v;
      tabs.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-selected", b.dataset.v === v ? "true" : "false"); });
      cuerpo.innerHTML = "";
      ({ resultados: vResultados, cuestionario: vCuestionario, diagnostico: vDiagnostico, plan: vPlan, encuestas: vEncuestas })[v]();
    }

    /* ----- cuestionario ----- */
    function vCuestionario() {
      var avance = el("p", { class: "ctx-avance" });
      function pintaAvance() { var n = contestadas(datos.r); avance.textContent = n + " de " + NCRIT + " contestadas" + (n === NCRIT ? " 🎉" : ""); }
      pintaAvance();
      cuerpo.appendChild(el("p", { texto: "Para cada afirmación, elige qué tan seguido pasa en tu escuela. Se guarda solo al tocar." }));
      cuerpo.appendChild(el("p", { class: "etiquetas" }, ESCALA.map(function (e) { return el("span", { class: "pastilla", texto: e[0] + " = " + e[1] }); })));
      cuerpo.appendChild(avance);
      DIMS.forEach(function (d) {
        cuerpo.appendChild(el("h2", { class: "ctx-dim" }, [el("span", { "aria-hidden": "true", texto: d.emoji + " " }), d.titulo]));
        cuerpo.appendChild(el("p", { class: "suave", texto: d.texto }));
        d.categorias.forEach(function (c) {
          var caja = el("section", { class: "tarjeta ctx-cat" }, [el("h3", { texto: c.titulo })]);
          var suma = el("p", { class: "ctx-suma" });
          function pintaSuma() { var s = catStats(datos.r, c); suma.textContent = "Suma: " + s.suma + " de 25" + (s.n < 5 ? " (faltan " + (5 - s.n) + ")" : ""); }
          c.criterios.forEach(function (x, k) {
            var i = c.desde + k, grupo = el("div", { class: "ctx-escala", role: "radiogroup", "aria-label": x.t });
            ESCALA.forEach(function (e) {
              grupo.appendChild(el("button", { type: "button", role: "radio", "aria-checked": String(val(datos.r, i) === e[0]), "aria-label": e[0] + ", " + e[1], onclick: function () {
                datos.r = datos.r.slice(0, i) + e[0] + datos.r.slice(i + 1);
                grupo.querySelectorAll("button").forEach(function (b, j) { b.setAttribute("aria-checked", String(j + 1 === e[0])); });
                pintaAvance(); pintaSuma(); guardar();
              } }, [el("b", { texto: String(e[0]) }), el("small", { texto: e[1] })]));
            });
            caja.appendChild(el("div", { class: "ctx-crit" }, [el("p", {}, [el("strong", { texto: (k + 1) + ". " }), x.t]), grupo]));
          });
          pintaSuma(); caja.appendChild(suma); cuerpo.appendChild(caja);
        });
      });
      cuerpo.appendChild(el("p", { class: "botones" }, [el("button", { type: "button", class: "boton", onclick: function () { ir("resultados"); } }, ["📊 Ver resultados"])]));
    }

    /* ----- resultados: semáforo, barras, comparación, colectivo ----- */
    function vResultados() {
      var r = datos.r, n = contestadas(r);
      var pend = pendientes(todos);
      if (pend.length) {
        cuerpo.appendChild(el("div", { class: "tarjeta amarillo ctx-avisos" }, [el("h3", { texto: "⏰ Acciones del plan por vencer" }),
          el("ul", {}, pend.slice(0, 6).map(function (p) { return el("li", { texto: p.p + " · " + (p.dias < 0 ? "vencida hace " + (-p.dias) + " días" : p.dias === 0 ? "vence hoy" : "vence en " + p.dias + " días") + (p.ciclo !== ciclo ? " (" + p.ciclo + ")" : "") }); })),
          el("button", { type: "button", class: "boton sec chico", onclick: function () { ir("plan"); } }, ["Ir al plan"])]));
      }
      if (!n) {
        cuerpo.appendChild(el("div", { class: "tarjeta" }, [el("p", { texto: "Todavía no hay respuestas para este ciclo." }),
          el("button", { type: "button", class: "boton", onclick: function () { ir("cuestionario"); } }, ["📝 Contestar el cuestionario"])]));
        bloqueColectivo(); return;
      }
      if (n < NCRIT) cuerpo.appendChild(el("p", { class: "suave", texto: "Llevas " + n + " de " + NCRIT + ". Los promedios usan solo lo que ya contestaste." }));
      // Semáforo
      cuerpo.appendChild(el("h2", { texto: "🚦 Semáforo de la escuela" }));
      cuerpo.appendChild(el("div", { class: "ctx-semaforo" }, DIMS.map(function (d) {
        var p = dimProm(r, d.id), s = semaforo(p);
        return el("div", { class: "ctx-luz " + s.clase }, [el("span", { class: "ctx-foco", "aria-hidden": "true", texto: s.emoji }),
          el("strong", { texto: d.emoji + " " + d.titulo }), el("b", { texto: uno(p) + " / 5" }), el("small", { texto: s.txt })]);
      })));
      cuerpo.appendChild(el("p", { class: "suave", texto: "Verde: promedio de 4 o más. Amarillo: de 3 a 3.9. Rojo: menos de 3. El formato oficial solo pide la suma; los colores son una ayuda para leerla." }));
      // Barras por categoría
      var barras = el("div", { class: "tarjeta ctx-barras" }, [el("h3", { texto: "Por categoría (suma de 5 a 25)" })]);
      CATS.forEach(function (c) {
        var s = catStats(r, c), sm = semaforo(s.p);
        barras.appendChild(el("div", { class: "ctx-barra" }, [el("span", { class: "ctx-barra-t", texto: c.titulo }),
          el("span", { class: "ctx-barra-fondo", role: "img", "aria-label": c.titulo + ": " + s.suma + " de 25, " + sm.txt }, [el("span", { class: "ctx-barra-lleno " + sm.clase, style: "width:" + (s.suma / 25 * 100) + "%" })]),
          el("span", { class: "ctx-barra-n", texto: s.suma + (s.n < 5 ? "*" : "") })]));
      });
      if (CATS.some(function (c) { return catStats(r, c).n < 5; })) barras.appendChild(el("small", { class: "suave", texto: "* Falta contestar alguna afirmación de esa categoría." }));
      cuerpo.appendChild(barras);
      // Comparación entre ciclos
      var otros = Object.keys(todos).filter(function (c) { return contestadas(todos[c].r); }).sort();
      if (otros.length > 1) {
        var t = el("table", { class: "tabla ctx-compara" }, [el("thead", {}, [el("tr", {}, [el("th", { texto: "Dimensión" })].concat(otros.map(function (c) { return el("th", { texto: c.replace("-", "-​") }); })))])]);
        var tb = el("tbody"); t.appendChild(tb);
        DIMS.forEach(function (d) {
          var fila = el("tr", {}, [el("th", { scope: "row", texto: d.emoji + " " + d.titulo })]), antes = null;
          otros.forEach(function (c) {
            var p = dimProm(todos[c].r, d.id), s = semaforo(p), fl = antes == null || p == null ? "" : p > antes + 0.05 ? " ↑" : p < antes - 0.05 ? " ↓" : " =";
            fila.appendChild(el("td", { texto: s.emoji + " " + uno(p) + fl })); antes = p;
          });
          tb.appendChild(fila);
        });
        cuerpo.appendChild(el("div", { class: "tarjeta" }, [el("h3", { texto: "📈 Un ciclo contra otro" }), el("div", { class: "tabla-scroll" }, [t]),
          el("small", { class: "suave", texto: "↑ mejoró · ↓ bajó · = igual, contra el ciclo anterior." })]));
      }
      bloqueColectivo();
      // Barreras y fortalezas
      var orden = CRIT.filter(function (x) { return val(r, x.i); }).sort(function (a, b) { return val(r, a.i) - val(r, b.i); });
      var barreras = orden.filter(function (x) { return val(r, x.i) <= 3; }).slice(0, 6);
      var fuertes = orden.filter(function (x) { return val(r, x.i) >= 4; }).reverse().slice(0, 6);
      var bc = el("div", { class: "tarjeta ctx-lista rosa-suave" }, [el("h3", { texto: "🧱 Barreras más fuertes" })]);
      if (!barreras.length) bc.appendChild(el("p", { texto: "Ninguna afirmación salió en 3 o menos. ¡Buen punto de partida!" }));
      barreras.forEach(function (x) {
        bc.appendChild(el("div", { class: "ctx-item" }, [el("span", { class: "pastilla", texto: val(r, x.i) + " · " + ESCALA[val(r, x.i) - 1][1] }), el("p", { texto: x.t }),
          el("button", { type: "button", class: "boton sec chico", onclick: function () { alPlan(x); this.textContent = "✔ En el plan"; this.disabled = true; } }, [enPlan(x) ? "✔ En el plan" : "➕ Al plan"])]));
        if (enPlan(x)) bc.lastChild.querySelector("button").disabled = true;
      });
      cuerpo.appendChild(bc);
      if (fuertes.length) cuerpo.appendChild(el("div", { class: "tarjeta ctx-lista" }, [el("h3", { texto: "🌟 Fortalezas" })].concat(fuertes.map(function (x) {
        return el("div", { class: "ctx-item" }, [el("span", { class: "pastilla", texto: val(r, x.i) + " · " + ESCALA[val(r, x.i) - 1][1] }), el("p", { texto: x.t })]);
      }))));
    }
    function bloqueColectivo() {
      if (!enPanel) return;
      var col = colectivo(encuestas, respuestas, ciclo);
      if (!col.docentes.n && !col.familias.n) return;
      var t = el("table", { class: "tabla ctx-compara" }, [el("thead", {}, [el("tr", {}, ["Categoría", "Tú", "Colegas (" + col.docentes.n + ")", "Familias (" + col.familias.n + ")"].map(function (x) { return el("th", { texto: x }); }))])]);
      var tb = el("tbody"); t.appendChild(tb);
      CATS.forEach(function (c) {
        var yo = catStats(datos.r, c).p;
        tb.appendChild(el("tr", {}, [el("th", { scope: "row", texto: c.titulo })].concat([yo, col.docentes.v[c.id], col.familias.v[c.id]].map(function (p) {
          return el("td", { texto: p == null ? "–" : semaforo(p).emoji + " " + uno(p) });
        }))));
      });
      cuerpo.appendChild(el("div", { class: "tarjeta" }, [el("h3", { texto: "👥 Lo que dice el colectivo" }), el("div", { class: "tabla-scroll" }, [t]),
        el("small", { class: "suave", texto: "Promedio de 1 a 5 de las encuestas anónimas de este ciclo. Las familias contestan una versión corta, así que no tienen todas las categorías. «No sé» no cuenta." })]));
    }
    function enPlan(x) { return datos.plan[x.d].some(function (f) { return f.p === x.s.p; }); }
    function alPlan(x) {
      if (enPlan(x)) return;
      var s = x.s;
      datos.plan[x.d].push({ p: s.p, o: s.o, m: s.m, a: (s.a || []).map(function (y) { return "• " + y; }).join("\n"), r: "", ti: "", e: s.e, fotos: [] });
      guardar(); msg("Agregada al plan.");
    }

    /* ----- diagnóstico ----- */
    function vDiagnostico() {
      cuerpo.appendChild(el("p", { texto: "Información cualitativa y cuantitativa que dé cuenta de la situación actual de la escuela regular al iniciar el ciclo." }));
      var areas = {};
      var form = el("div", { class: "tarjeta formulario" });
      DIAG.forEach(function (x) {
        areas[x[0]] = el("textarea", { id: "ctx-" + x[0], rows: "5", maxlength: "3000", value: datos.diag[x[0]] || "", oninput: function () { datos.diag[x[0]] = this.value; guardar(); } });
        form.appendChild(el("label", { for: "ctx-" + x[0], texto: x[1] })); form.appendChild(areas[x[0]]);
      });
      var n = contestadas(datos.r);
      if (n) cuerpo.appendChild(el("p", {}, [el("button", { type: "button", class: "boton sec", onclick: function () {
        var orden = CRIT.filter(function (x) { return val(datos.r, x.i); });
        var f = orden.filter(function (x) { return val(datos.r, x.i) >= 4; }).map(function (x) { return "• " + x.t; });
        var b = orden.filter(function (x) { return val(datos.r, x.i) <= 2; }).map(function (x) { return "• " + x.t.replace(/\.$/, "") + " (casi no ocurre)."; });
        var usado = false;
        if (!areas.fort.value.trim() && f.length) { areas.fort.value = datos.diag.fort = "Según el cuestionario:\n" + f.join("\n"); usado = true; }
        if (!areas.barr.value.trim() && b.length) { areas.barr.value = datos.diag.barr = "Según el cuestionario:\n" + b.join("\n"); usado = true; }
        if (usado) { guardar(); msg("Listo. Revisa y completa con tus palabras."); } else msg("Ya escribiste en esos campos o no hay datos suficientes.", true);
      } }, ["✨ Empezar con lo que salió en el cuestionario"])]));
      cuerpo.appendChild(form);
      cuerpo.appendChild(el("p", { class: "suave", texto: "Sin nombres de alumnos: escribe «un alumno de 3.º con baja visión», no su nombre." }));
    }

    /* ----- plan de prioridades con seguimiento ----- */
    function vPlan() {
      var total = 0, hechas = 0;
      DIMS.forEach(function (d) { datos.plan[d.id].forEach(function (f) { total++; if (f.h) hechas++; }); });
      cuerpo.appendChild(el("p", { texto: "Pocas prioridades, bien hechas. Toca «Ideas» para traer las sugerencias que salen de tus resultados y cámbialas a tu gusto." }));
      if (total) cuerpo.appendChild(el("div", { class: "ctx-progreso" }, [el("span", { texto: "Avance del plan: " + hechas + " de " + total + " acciones hechas" }),
        el("span", { class: "ctx-barra-fondo" }, [el("span", { class: "ctx-barra-lleno verde", style: "width:" + (hechas / total * 100) + "%" })])]));
      DIMS.forEach(function (d) {
        var s = semaforo(dimProm(datos.r, d.id));
        cuerpo.appendChild(el("h2", { class: "ctx-dim" }, [el("span", { "aria-hidden": "true", texto: d.emoji + " " }), d.titulo + " ", el("span", { class: "pastilla", texto: s.emoji + " " + s.txt })]));
        datos.plan[d.id].forEach(function (f, k) { cuerpo.appendChild(fila(d, f, k)); });
        // Ideas: primero las de los criterios más bajos.
        var ideas = CRIT.filter(function (x) { return x.d === d.id && !enPlan(x); }).sort(function (a, b) { return (val(datos.r, a.i) || 9) - (val(datos.r, b.i) || 9); });
        var det = el("details", { class: "tarjeta ctx-ideas" }, [el("summary", { texto: "💡 Ideas para " + d.titulo.toLowerCase() + " (" + ideas.length + ")" })]);
        ideas.forEach(function (x) {
          var v = val(datos.r, x.i);
          det.appendChild(el("div", { class: "ctx-item" }, [v ? el("span", { class: "pastilla", texto: "Calificaste " + v }) : null,
            el("p", {}, [el("strong", { texto: x.s.p }), el("br"), el("small", { class: "suave", texto: "Sale de: " + x.t })]), enlaces(x.s.r),
            el("button", { type: "button", class: "boton sec chico", onclick: function () { alPlan(x); ir("plan"); } }, ["➕ Agregar"])]));
        });
        cuerpo.appendChild(el("div", { class: "botones" }, [el("button", { type: "button", class: "boton sec chico", onclick: function () { datos.plan[d.id].push({ fotos: [] }); guardar(); ir("plan"); } }, ["➕ Prioridad en blanco"])]));
        if (ideas.length) cuerpo.appendChild(det);
      });
    }
    function fila(d, f, k) {
      var est = estadoFila(f);
      var caja = el("details", { class: "tarjeta ctx-fila", open: !f.p || null });
      caja.appendChild(el("summary", {}, [el("strong", { texto: f.p || "Nueva prioridad" }), " ", el("span", { class: "pastilla ctx-est " + est.clase, texto: est.txt })]));
      var form = el("div", { class: "formulario" });
      CAMPOS.forEach(function (c) {
        var id = "ctx-" + d.id + k + c[0];
        var inp = c[2] === "input" ? el("input", { type: "text", id: id, maxlength: "200", value: f[c[0]] || "" }) : el("textarea", { id: id, rows: c[0] === "a" ? "4" : "2", maxlength: "1500", value: f[c[0]] || "" });
        inp.addEventListener("input", function () { f[c[0]] = this.value; if (c[0] === "p") caja.querySelector("summary strong").textContent = this.value || "Nueva prioridad"; guardar(); });
        form.appendChild(el("label", { for: id, texto: c[1] })); form.appendChild(inp);
      });
      var fecha = el("input", { type: "date", id: "ctx-" + d.id + k + "f", value: f.f || "", onchange: function () { f.f = this.value; guardar(); ir("plan"); } });
      form.appendChild(el("label", { for: fecha.id, texto: "Fecha límite (para el aviso)" })); form.appendChild(fecha);
      // Seguimiento
      var seg = el("fieldset", {}, [el("legend", { texto: "✅ Seguimiento" })]);
      var chk = el("input", { type: "checkbox", id: "ctx-" + d.id + k + "h", checked: !!f.h, onchange: function () { f.h = this.checked ? Date.now() : null; guardar(); ir("plan"); } });
      seg.appendChild(el("p", { class: "check" }, [chk, el("label", { for: chk.id, class: "en-linea", texto: " Ya se hizo" + (f.h ? " (" + new Date(f.h).toLocaleDateString("es-MX") + ")" : "") })]));
      var ev = el("textarea", { id: "ctx-" + d.id + k + "ev", rows: "2", maxlength: "1500", value: f.ev || "", placeholder: "Qué se hizo, cuándo y qué resultó.", oninput: function () { f.ev = this.value; guardar(); } });
      seg.appendChild(el("label", { for: ev.id, texto: "Nota de evidencia" })); seg.appendChild(ev);
      if (enPanel && store.subirFoto) {
        var fotos = el("div", { class: "ctx-fotos" });
        f.fotos.forEach(function (id) {
          var hueco = el("div", { class: "ctx-foto" }, [el("small", { class: "suave", texto: "Cargando foto…" })]);
          store.verFoto(id).then(function (src) {
            hueco.innerHTML = "";
            if (src) hueco.appendChild(el("img", { src: src, alt: "Evidencia de " + (f.p || "la acción") }));
            hueco.appendChild(dosToques(el("button", { type: "button", class: "boton sec chico peligro" }, ["Quitar"]), "¿Seguro?", function () {
              store.borrarFoto(id).then(function () { f.fotos = f.fotos.filter(function (y) { return y !== id; }); guardar(); ir("plan"); });
            }));
          });
          fotos.appendChild(hueco);
        });
        var archivo = el("input", { type: "file", accept: "image/*", id: "ctx-" + d.id + k + "foto", onchange: function () {
          var fi = this.files[0]; if (!fi) return;
          msg("Achicando y guardando la foto…");
          reducir(fi, 900).then(function (src) {
            var id = "e" + Date.now().toString(36);
            return store.subirFoto(id, src).then(function () { f.fotos.push(id); guardar(); ir("plan"); });
          }).catch(function () { msg("No se pudo guardar la foto.", true); });
        } });
        seg.appendChild(el("label", { for: archivo.id, texto: "Foto de evidencia (sin caras ni nombres de alumnos)" }));
        seg.appendChild(archivo); seg.appendChild(fotos);
      }
      form.appendChild(seg);
      form.appendChild(el("div", { class: "botones" }, [dosToques(el("button", { type: "button", class: "boton sec chico peligro" }, ["🗑️ Quitar prioridad"]), "Toca otra vez para quitarla", function () {
        (f.fotos || []).forEach(function (id) { if (store.borrarFoto) store.borrarFoto(id); });
        datos.plan[d.id].splice(k, 1); guardar(); ir("plan");
      })]));
      caja.appendChild(form);
      return caja;
    }

    /* ----- encuestas anónimas (solo panel) ----- */
    function vEncuestas() {
      cuerpo.appendChild(el("p", { texto: "Manda un enlace para que tus colegas o las familias contesten sin dar su nombre. Aquí ves cuántos contestaron y en Resultados salen los promedios junto a los tuyos." }));
      cuerpo.appendChild(el("div", { class: "botones" }, [["docentes", "👩‍🏫 Encuesta para colegas", "Las 30 afirmaciones."], ["familias", "🏡 Encuesta para familias", "12 frases sencillas."]].map(function (x) {
        return el("button", { type: "button", class: "boton", title: x[2], onclick: function () {
          var A = "abcdefghjkmnpqrstuvwxyz23456789", id = "", rr = new Uint32Array(10); crypto.getRandomValues(rr);
          for (var i = 0; i < 10; i++) id += A[rr[i] % A.length];
          var cfg = { c: ciclo, p: x[0], a: true, t: Date.now() };
          store.crearEncuesta(id, cfg).then(function () { encuestas[id] = cfg; msg("Encuesta creada. Copia el enlace y compártelo."); ir("encuestas"); })
            .catch(function () { msg("No se pudo crear. Revisa que las reglas de Firebase estén actualizadas.", true); });
        } }, [x[1]]);
      })));
      var ids = Object.keys(encuestas).filter(function (id) { return encuestas[id] && encuestas[id].c === ciclo; }).sort(function (a, b) { return encuestas[b].t - encuestas[a].t; });
      if (!ids.length) cuerpo.appendChild(el("p", { class: "suave", texto: "Todavía no hay encuestas para el " + cicloTexto(ciclo).toLowerCase() + "." }));
      ids.forEach(function (id) {
        var e = encuestas[id], n = Object.keys(respuestas[id] || {}).length;
        var url = location.href.replace(/[^/]*([?#].*)?$/, "") + "encuesta.html?e=" + id + (/[?&]local=1/.test(location.search) ? "&local=1" : "");
        var texto = e.p === "familias" ? "Queremos saber su opinión sobre la escuela. Son 12 preguntas, es anónimo y toma 3 minutos: " : "¿Me ayudas con el análisis del contexto de la escuela? Son 30 afirmaciones, es anónimo: ";
        cuerpo.appendChild(el("div", { class: "tarjeta ctx-encuesta" }, [
          el("div", { class: "fila" }, [el("div", {}, [el("strong", { texto: e.p === "familias" ? "🏡 Familias" : "👩‍🏫 Colegas" }), " ",
            el("span", { class: "pastilla", texto: n + " respuesta" + (n === 1 ? "" : "s") }), " ", el("span", { class: "pastilla " + (e.a ? "verde" : "gris"), texto: e.a ? "Abierta" : "Cerrada" })])]),
          el("input", { type: "text", readonly: true, value: url, "aria-label": "Enlace de la encuesta", onfocus: function () { this.select(); } }),
          el("div", { class: "botones" }, [
            el("button", { type: "button", class: "boton chico", onclick: function () {
              (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { msg("Enlace copiado."); }, function () { msg("Selecciona el enlace y cópialo.", true); });
            } }, ["📋 Copiar enlace"]),
            el("a", { class: "boton sec chico whats", href: "https://wa.me/?text=" + encodeURIComponent(texto + url), target: "_blank", rel: "noopener", texto: "📲 WhatsApp" }),
            el("button", { type: "button", class: "boton sec chico", onclick: function () {
              store.abrirEncuesta(id, !e.a).then(function () { e.a = !e.a; ir("encuestas"); });
            } }, [e.a ? "⏸️ Cerrar" : "▶️ Volver a abrir"]),
            dosToques(el("button", { type: "button", class: "boton sec chico peligro" }, ["🗑️ Borrar"]), "Se borran las respuestas. ¿Seguro?", function () {
              store.borrarEncuesta(id).then(function () { delete encuestas[id]; delete respuestas[id]; ir("encuestas"); });
            })])]));
      });
      cuerpo.appendChild(el("p", { class: "suave", texto: "No se pide nombre ni correo. Cada celular contesta una vez. Cierra la encuesta cuando ya no quieras más respuestas." }));
      cuerpo.appendChild(el("button", { type: "button", class: "boton sec chico", onclick: function () {
        store.respuestas().then(function (x) { respuestas = x || {}; msg("Respuestas actualizadas."); ir("encuestas"); });
      } }, ["🔄 Actualizar respuestas"]));
    }

    /* ----- imprimir todo ----- */
    function imprimir() {
      var v = window.open("", "_blank");
      if (!v) { msg("Permite las ventanas emergentes para imprimir.", true); return; }
      var escuela = localStorage.getItem("tf-escuela") || "";
      var r = datos.r, h = [];
      h.push('<header><div class="logo">Todos Florecemos</div><h1>Análisis del Contexto de la Escuela Inclusiva<small>' + esc(cicloTexto(ciclo)) + "</small></h1></header>");
      h.push('<p class="datos">Escuela: <input id="esc" value="' + esc(escuela) + '" placeholder="(escribe el nombre si lo quieres en la hoja)" aria-label="Escuela"> · Fecha: ' + new Date().toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" }) + "</p>");
      h.push("<h2>1. Cuestionario</h2><p class=\"suave\">1 Nunca · 2 Casi nunca · 3 A veces · 4 Casi siempre · 5 Siempre</p>");
      h.push('<table class="cuest"><thead><tr><th>Dimensión</th><th>Categoría</th><th>Criterio</th><th>Resp.</th></tr></thead><tbody>');
      CATS.forEach(function (c) {
        var d = DIMS.filter(function (x) { return x.id === c.dim; })[0];
        c.criterios.forEach(function (x, k) {
          h.push("<tr>" + (k === 0 ? '<td rowspan="6" class="dim">' + esc(d.titulo) + '</td><td rowspan="6">' + esc(c.titulo) + "</td>" : "") + "<td>" + (k + 1) + ". " + esc(x.t) + '</td><td class="n">' + (val(r, c.desde + k) || "") + "</td></tr>");
        });
        h.push('<tr class="suma"><td>Suma</td><td class="n">' + catStats(r, c).suma + "</td></tr>");
      });
      h.push("</tbody></table>");
      h.push('<h3>Semáforo</h3><div class="sem">' + DIMS.map(function (d) { var p = dimProm(r, d.id), s = semaforo(p); return '<div class="' + s.clase + '"><b>' + esc(d.titulo) + "</b> " + uno(p) + " / 5 · " + esc(s.txt) + "</div>"; }).join("") + "</div>");
      if (enPanel) {
        var col = colectivo(encuestas, respuestas, ciclo);
        if (col.docentes.n || col.familias.n) {
          h.push('<h3>Encuestas al colectivo</h3><table><thead><tr><th>Categoría</th><th>Maestra</th><th>Colegas (' + col.docentes.n + ")</th><th>Familias (" + col.familias.n + ")</th></tr></thead><tbody>");
          CATS.forEach(function (c) { h.push("<tr><td>" + esc(c.titulo) + "</td>" + [catStats(r, c).p, col.docentes.v[c.id], col.familias.v[c.id]].map(function (p) { return '<td class="n">' + uno(p) + "</td>"; }).join("") + "</tr>"); });
          h.push("</tbody></table>");
        }
      }
      h.push('<h2 class="salto">2. Diagnóstico al iniciar el ciclo escolar</h2>');
      DIAG.forEach(function (x) { h.push("<h3>" + esc(x[1]) + '</h3><div class="caja">' + (esc(datos.diag[x[0]] || "").replace(/\n/g, "<br>") || "&nbsp;") + "</div>"); });
      h.push('<h2 class="salto">3. Prioridades y programa</h2><table class="plan"><thead><tr><th></th><th>Prioridad</th><th>Objetivo</th><th>Meta</th><th>Acciones</th><th>Responsable</th><th>Tiempo</th><th>Evidencias</th><th>Seguimiento</th></tr></thead><tbody>');
      DIMS.forEach(function (d) {
        var fs = datos.plan[d.id];
        (fs.length ? fs : [{}]).forEach(function (f, k) {
          var seg = f.h ? "✔ Hecha " + new Date(f.h).toLocaleDateString("es-MX") : f.f ? "Para el " + new Date(f.f + "T12:00:00").toLocaleDateString("es-MX") : "";
          if (f.ev) seg += (seg ? "<br>" : "") + esc(f.ev);
          h.push("<tr>" + (k === 0 ? '<td rowspan="' + Math.max(1, fs.length) + '" class="dim">' + esc(d.titulo.toUpperCase()) + "</td>" : "") +
            ["p", "o", "m", "a", "r", "ti", "e"].map(function (c) { return "<td>" + esc(f[c] || "").replace(/\n/g, "<br>") + "</td>"; }).join("") + "<td>" + seg + "</td></tr>");
        });
      });
      h.push("</tbody></table>");
      var css = "body{font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#2d2640;max-width:1000px;margin:0 auto;padding:18px;font-size:12px}" +
        "header{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #e8dcff;padding-bottom:6px}.logo{font-weight:800;color:#8f66e0}h1{font-size:19px;margin:0;text-align:right}h1 small{display:block;font-size:13px;color:#6b48b8}" +
        "h2{font-size:15px;margin:16px 0 6px;color:#6b48b8}h3{font-size:13px;margin:10px 0 4px}.suave{color:#6d6480}.datos input{font:inherit;border:0;border-bottom:1px solid #999;min-width:280px}" +
        "table{border-collapse:collapse;width:100%}th,td{border:1px solid #bbb;padding:3px 5px;vertical-align:top;text-align:left}th{background:#f1ebff}.n{text-align:center;font-weight:700;width:44px}.dim{font-weight:800;background:#faf7ff}" +
        ".suma td{background:#f6f6f6;font-weight:700;text-align:right}.suma td.n{text-align:center}.plan{font-size:10.5px}.caja{border:1px solid #bbb;border-radius:6px;padding:6px;min-height:50px}" +
        ".sem{display:flex;gap:8px}.sem div{flex:1;border-radius:8px;padding:6px;border:1px solid #bbb}.verde{background:#d2f4e4}.amarillo{background:#fff3bf}.rojo{background:#ffd9e4}.gris{background:#eee}" +
        ".barra{position:sticky;top:0;background:#fff;padding:8px 0;text-align:right}.barra button{font:inherit;font-weight:700;background:#8f66e0;color:#fff;border:0;border-radius:999px;padding:8px 16px}" +
        "@media print{.barra{display:none}body{padding:0}.salto{break-before:page}.datos input{border:0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}tr{break-inside:avoid}}";
      v.document.write('<!DOCTYPE html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Análisis del contexto ' + esc(ciclo) + "</title><style>" + css +
        '</style><div class="barra"><button onclick="print()">🖨️ Imprimir o guardar en PDF</button></div>' + h.join("") +
        "<script>document.getElementById('esc').addEventListener('input',function(){try{localStorage.setItem('tf-escuela',this.value)}catch(e){}});<\/script></html>");
      v.document.close();
    }
  }

  /* ---------- encuesta anónima (encuesta.html?e=<id>) ---------- */
  function encuesta(raiz, N) {
    var id = (location.search.match(/[?&]e=([a-z0-9]{8,16})/) || [])[1];
    function aviso(t) { raiz.innerHTML = ""; raiz.appendChild(el("div", { class: "tarjeta" }, [el("p", { texto: t })])); }
    if (!id) return aviso("Este enlace no está completo. Pide a la maestra que te lo mande otra vez.");
    if (!N || !(N.configurado || N.local)) return aviso("La encuesta todavía no está conectada.");
    if (localStorage.getItem("tf-encuesta-" + id)) return aviso("✅ Ya contestaste esta encuesta desde este celular. ¡Gracias!");
    raiz.innerHTML = ""; raiz.appendChild(el("p", { class: "suave", texto: "Cargando…" }));
    N.encuesta.config(id).then(function (cfg) {
      if (!cfg) return aviso("No encontramos esta encuesta. Puede que la maestra la haya borrado.");
      if (!cfg.a) return aviso("Esta encuesta ya se cerró. ¡Gracias por tu interés!");
      var fam = cfg.p === "familias";
      var items = fam ? FAM.map(function (x) { return x.t; }) : CRIT.map(function (x) { return x.t; });
      var r = items.map(function () { return 0; });
      raiz.innerHTML = "";
      raiz.appendChild(el("div", { class: "tarjeta lavanda" }, [el("p", { texto: (fam ? "Queremos conocer su opinión sobre la escuela de su hijo o hija." : "Ayúdanos a conocer cómo está la escuela en inclusión.") +
        " Es anónima: no pide nombre, correo ni teléfono. Contesta lo que pasa de verdad, no lo que debería pasar." })]));
      var escala = ESCALA.concat(fam ? [[0, "No sé"]] : []);
      var avance = el("p", { class: "ctx-avance" });
      function pinta() { var n = r.filter(function (v, i) { return v || marcado[i]; }).length; avance.textContent = n + " de " + items.length; }
      var marcado = {};
      raiz.appendChild(el("p", { class: "etiquetas" }, ESCALA.map(function (e) { return el("span", { class: "pastilla", texto: e[0] + " = " + e[1] }); })));
      var titulo = null;
      items.forEach(function (t, i) {
        if (!fam) { var c = CATS.filter(function (x) { return x.id === CRIT[i].c; })[0]; if (c !== titulo) { titulo = c; raiz.appendChild(el("h2", { class: "ctx-dim", texto: c.titulo })); } }
        var grupo = el("div", { class: "ctx-escala" + (fam ? " seis" : ""), role: "radiogroup", "aria-label": t });
        escala.forEach(function (e) {
          grupo.appendChild(el("button", { type: "button", role: "radio", "aria-checked": "false", "aria-label": (e[0] ? e[0] + ", " : "") + e[1], onclick: function () {
            r[i] = e[0]; marcado[i] = true;
            grupo.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-checked", "false"); }); this.setAttribute("aria-checked", "true"); pinta();
          } }, [el("b", { texto: e[0] ? String(e[0]) : "?" }), el("small", { texto: e[1] })]));
        });
        raiz.appendChild(el("div", { class: "tarjeta ctx-crit" }, [el("p", {}, [el("strong", { texto: (i + 1) + ". " }), t, " ", el("button", { type: "button", class: "voz chica", "aria-label": "Escuchar", onclick: function () {
          if (!window.speechSynthesis) return; speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t); u.lang = "es-MX"; speechSynthesis.speak(u);
        } }, ["🔊"])]), grupo]));
      });
      pinta();
      var estado = el("p", { role: "status", "aria-live": "polite" });
      var btn = el("button", { type: "button", class: "boton", onclick: function () {
        var faltan = items.length - Object.keys(marcado).length;
        if (faltan) { estado.textContent = "Te falta" + (faltan > 1 ? "n " + faltan : " 1") + ". " + (fam ? "Si no sabe, elija «No sé»." : "Contesta todas para enviar."); return; }
        btn.disabled = true; estado.textContent = "Enviando…";
        N.encuesta.responder(id, r.join("")).then(function () {
          try { localStorage.setItem("tf-encuesta-" + id, "1"); } catch (e) {}
          aviso("✅ ¡Gracias! Tus respuestas llegaron. Sirven para mejorar la escuela para todos.");
          window.scrollTo(0, 0);
        }).catch(function () { btn.disabled = false; estado.textContent = "No se pudo enviar. Revisa tu internet e intenta otra vez."; });
      } }, ["Enviar respuestas"]);
      raiz.appendChild(avance); raiz.appendChild(btn); raiz.appendChild(estado);
    }).catch(function () { aviso("No se pudo abrir la encuesta. Revisa tu internet e intenta otra vez."); });
  }

  /* ---------- guardado en este celular (página pública) ---------- */
  var storeLocal = {
    ciclos: function () { try { return Promise.resolve(JSON.parse(localStorage.getItem("tf-contexto") || "{}")); } catch (e) { return Promise.resolve({}); } },
    guardar: function (c, d) {
      return storeLocal.ciclos().then(function (o) { o[c] = d; localStorage.setItem("tf-contexto", JSON.stringify(o)); });
    }
  };

  window.TFContexto = { montar: montar, encuesta: encuesta, pendientes: pendientes, storeLocal: storeLocal };
  var pub = document.getElementById("contexto-app");
  if (pub) montar(pub, { store: storeLocal });
  var enc = document.getElementById("encuesta-app");
  if (enc) encuesta(enc, window.TFNube);
})();

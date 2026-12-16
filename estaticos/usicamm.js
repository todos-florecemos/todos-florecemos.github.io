/* Prepárate para USICAMM: plan de estudio a la medida, lecturas y simulador.
   Todo se guarda solo en este aparato (localStorage "tf-usicamm"). Datos en window.TF_USICAMM. */
(function () {
  "use strict";
  var D = window.TF_USICAMM;
  if (!D) return;
  var CLAVE = "tf-usicamm";
  var DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  var DIAS_L = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  var MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  var LEC = {};
  D.l.forEach(function (l) { LEC[l.id] = l; });
  D.r.forEach(function (r, i) { r.i = i; });

  function carga() {
    var s;
    try { s = JSON.parse(localStorage.getItem(CLAVE) || "{}"); } catch (e) { s = {}; }
    s.ex = s.ex || []; s.dias = s.dias || [1, 2, 3, 4]; s.hechas = s.hechas || {}; s.int = s.int || []; s.mal = s.mal || {};
    return s;
  }
  var S = carga();
  function guarda() { try { localStorage.setItem(CLAVE, JSON.stringify(S)); } catch (e) { /* sin espacio */ } }

  function el(tag, at, hijos) {
    var n = document.createElement(tag);
    Object.keys(at || {}).forEach(function (k) {
      var v = at[k];
      if (v == null || v === false) return;
      if (k === "texto") n.textContent = v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    });
    (hijos || []).forEach(function (h) { if (h != null) n.appendChild(typeof h === "string" ? document.createTextNode(h) : h); });
    return n;
  }
  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function deIso(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function bonita(s) { var d = deIso(s); return DIAS[d.getDay()] + " " + d.getDate() + " " + MESES[d.getMonth()]; }
  function hoy() { return iso(new Date()); }
  function mezcla(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  // Lecturas que tocan según los exámenes elegidos (sin elegir: todas).
  function tocaLectura(l, ex) {
    ex = ex || S.ex;
    if (!ex.length) return true;
    if (l.c && !l.x.length) return true; // complementarias generales
    if (l.c && ex.indexOf("primaria") >= 0) return true; // complementaria en primaria
    return l.x.some(function (x) { return ex.indexOf(x) >= 0; });
  }

  /* ---------- Tareas y plan ---------- */
  function tareas() {
    var t = [];
    [1, 2, 3].forEach(function (a) {
      var ls = D.l.filter(function (l) { return l.a === a && tocaLectura(l); });
      if (!ls.length) return;
      ls.forEach(function (l) {
        for (var k = 1; k <= l.w; k++) t.push({ k: "l:" + l.id + ":" + k, l: l.id, txt: l.e + " " + l.t + (l.w > 1 ? " (parte " + k + " de " + l.w + ")" : "") });
      });
      t.push({ k: "s:a" + a, a: a, txt: "✍️ Simulador del área " + a + ": " + D.areas[a] });
    });
    t.push({ k: "s:todo", txt: "✍️ Simulador mezclado de todo tu examen" });
    t.push({ k: "s:mal", txt: "🔁 Repasa las preguntas que fallaste" });
    return t;
  }
  function textoTarea(k) {
    var t = tareas().filter(function (x) { return x.k === k; })[0];
    if (t) return t;
    if (k.indexOf("r:") === 0) return { k: k, txt: "🔁 Repaso libre: simulador mezclado y lo que fallaste" };
    var p = k.split(":"), l = LEC[p[1]];
    return { k: k, l: p[1], txt: l ? l.e + " " + l.t : k };
  }
  function sesiones(desde, hasta, dias) {
    var out = [], d = deIso(desde), fin = deIso(hasta);
    while (d < fin && out.length < 400) { if (dias.indexOf(d.getDay()) >= 0) out.push(iso(d)); d.setDate(d.getDate() + 1); }
    return out;
  }
  function armaPlan(soloPendientes) {
    var desde = hoy();
    var hasta = S.fecha && S.fecha > desde ? S.fecha : (function () { var d = new Date(); d.setDate(d.getDate() + 56); return iso(d); })();
    var ses = sesiones(desde, hasta, S.dias);
    var ts = tareas().filter(function (t) { return !soloPendientes || !S.hechas[t.k]; });
    var plan = ses.map(function (d) { return { d: d, k: [] }; });
    if (!plan.length) { S.plan = []; return; }
    var n = ts.length, m = plan.length;
    ts.forEach(function (t, i) { plan[Math.min(m - 1, Math.floor(i * m / n))].k.push(t.k); });
    // Días que sobran: repaso (los últimos antes del examen sirven para eso).
    plan.forEach(function (p) { if (!p.k.length) p.k.push("r:" + p.d); });
    S.plan = plan;
    S.armado = desde;
  }

  function marcaTarea(k, si) {
    if (si) S.hechas[k] = Date.now(); else delete S.hechas[k];
    // Una lectura está estudiada cuando todas sus partes están hechas.
    var p = k.split(":");
    if (p[0] === "l") {
      var l = LEC[p[1]], todas = true;
      for (var i = 1; i <= l.w; i++) if (!S.hechas["l:" + l.id + ":" + i]) todas = false;
      if (todas) S.hechas["e:" + l.id] = Date.now(); else delete S.hechas["e:" + l.id];
    }
    guarda();
  }
  function estudiada(id) { return !!S.hechas["e:" + id]; }
  function marcaLectura(id, si) {
    var l = LEC[id];
    for (var i = 1; i <= l.w; i++) { if (si) S.hechas["l:" + id + ":" + i] = S.hechas["l:" + id + ":" + i] || Date.now(); else delete S.hechas["l:" + id + ":" + i]; }
    if (si) S.hechas["e:" + id] = Date.now(); else delete S.hechas["e:" + id];
    guarda();
  }

  /* ---------- Vista del plan ---------- */
  var cajaPlan = document.getElementById("us-plan");
  var editando = false;

  function chips(lista, activos, multi, cambia, etiqueta) {
    return el("div", { class: "chips-filtro", role: "group", "aria-label": etiqueta }, lista.map(function (o) {
      return el("button", { type: "button", "aria-pressed": String(activos.indexOf(o[0]) >= 0), texto: o[1], onclick: function () {
        var i = activos.indexOf(o[0]);
        if (multi) { if (i >= 0) activos.splice(i, 1); else activos.push(o[0]); }
        else { activos.length = 0; activos.push(o[0]); }
        cambia();
      } });
    }));
  }

  function pintaPlan() {
    cajaPlan.innerHTML = "";
    if (!S.plan || editando) return pintaAjustes();
    var ts = [];
    S.plan.forEach(function (p) { p.k.forEach(function (k) { if (k.indexOf("r:") !== 0) ts.push(k); }); });
    var hechas = ts.filter(function (k) { return S.hechas[k]; }).length;
    var pct = ts.length ? Math.round(hechas * 100 / ts.length) : 0;
    var exTxt = S.ex.length ? S.ex.map(function (x) { return D.ex[x].e + " " + D.ex[x].n; }).join(" y ") : "todas las lecturas";
    cajaPlan.appendChild(el("p", {}, [el("strong", { texto: "Tu examen: " }), exTxt + ". ",
      S.fecha ? "Fecha: " + bonita(S.fecha) + ". " : "Sin fecha: plan de 8 semanas. ",
      "Estudias los " + S.dias.slice().sort().map(function (d) { return DIAS_L[d]; }).join(", ") + "."]));
    cajaPlan.appendChild(el("div", { class: "us-barra", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(pct), "aria-label": "Avance del plan" }, [el("span", { style: "width:" + pct + "%" })]));
    cajaPlan.appendChild(el("p", { class: "suave", texto: hechas + " de " + ts.length + " pasos hechos (" + pct + " %)." }));

    var h = hoy();
    var pend = S.plan.filter(function (p) { return p.d >= h; });
    var atras = S.plan.filter(function (p) { return p.d < h && p.k.some(function (k) { return k.indexOf("r:") !== 0 && !S.hechas[k]; }); });
    if (atras.length) {
      cajaPlan.appendChild(el("p", { class: "us-aviso" }, ["⏳ Tienes " + atras.length + (atras.length === 1 ? " sesión pendiente" : " sesiones pendientes") + " de días pasados. ",
        el("button", { type: "button", class: "boton chico", texto: "Reacomodar desde hoy", onclick: function () { armaPlan(true); guarda(); pintaPlan(); } })]));
    }
    var prox = pend[0];
    if (prox) {
      cajaPlan.appendChild(el("h3", { texto: prox.d === h ? "📌 Hoy te toca" : "📌 Tu próxima sesión: " + bonita(prox.d) }));
      cajaPlan.appendChild(listaSesion(prox, true));
    } else if (S.plan.length) {
      cajaPlan.appendChild(el("p", { texto: "🎉 Terminaste las fechas de tu plan. Sigue con el simulador o ármalo otra vez." }));
    }
    var det = el("details", { class: "us-calendario" }, [el("summary", { texto: "Ver todo mi calendario (" + S.plan.length + " sesiones)" })]);
    var ol = el("ol", { class: "us-sesiones" });
    S.plan.forEach(function (p) {
      ol.appendChild(el("li", { class: p.d < h ? "pasada" : p.d === h ? "hoy" : "" }, [el("strong", { texto: bonita(p.d) }), listaSesion(p, false)]));
    });
    det.appendChild(ol);
    cajaPlan.appendChild(det);
    cajaPlan.appendChild(el("p", { class: "botones" }, [
      el("button", { type: "button", class: "boton sec chico", texto: "⚙️ Cambiar mi plan", onclick: function () { editando = true; pintaPlan(); } }),
      el("button", { type: "button", class: "boton sec chico", texto: "🖨️ Imprimir calendario", onclick: imprimir })]));
  }

  function listaSesion(p, grande) {
    return el("ul", { class: "us-tareas" + (grande ? " grande" : "") }, p.k.map(function (k) {
      var t = textoTarea(k), id = "t-" + (grande ? "g-" : "") + k.replace(/[^a-z0-9]/gi, "-");
      var acciones = [];
      if (t.l) acciones.push(el("a", { href: "#l-" + t.l, class: "us-ir", texto: "Abrir", "data-abrir": t.l }));
      if (k.indexOf("s:") === 0 || k.indexOf("r:") === 0) acciones.push(el("button", { type: "button", class: "enlace-boton us-ir", texto: "Empezar", onclick: function () { iniciarDesdeTarea(k); } }));
      if (k.indexOf("r:") === 0) return el("li", {}, [el("span", { texto: t.txt + " " })].concat(acciones));
      var c = el("input", { type: "checkbox", id: id, checked: !!S.hechas[k], onchange: function () { marcaTarea(k, this.checked); pintaTodo(); } });
      return el("li", {}, [c, el("label", { for: id, texto: t.txt }), " "].concat(acciones));
    }));
  }

  function pintaAjustes() {
    var ex = S.ex.slice(), dias = S.dias.slice(), fechaV = S.fecha || "";
    var f = el("div", { class: "us-ajustes" });
    function redibuja() { cajaPlan.innerHTML = ""; cajaPlan.appendChild(pintaForm()); }
    function pintaForm() {
      f.innerHTML = "";
      f.appendChild(el("p", {}, [el("strong", { texto: "1. ¿Qué examen vas a presentar? " }), el("small", { class: "suave", texto: "Puedes marcar los dos." })]));
      f.appendChild(chips(Object.keys(D.ex).map(function (k) { return [k, D.ex[k].e + " " + D.ex[k].n]; }), ex, true, redibuja, "Examen"));
      f.appendChild(el("p", {}, [el("strong", { texto: "2. ¿Qué días puedes estudiar?" })]));
      f.appendChild(chips([1, 2, 3, 4, 5, 6, 0].map(function (d) { return [d, DIAS[d]]; }), dias, true, redibuja, "Días de estudio"));
      var fecha = el("input", { type: "date", id: "us-fecha", value: fechaV, min: hoy() });
      f.appendChild(el("p", {}, [el("label", { for: "us-fecha" }, [el("strong", { texto: "3. ¿Cuándo es tu examen? " }), el("small", { class: "suave", texto: "Si aún no sabes, déjalo vacío y te armo 8 semanas." })])]));
      f.appendChild(fecha);
      var n = tareasCon(ex).length;
      var previa = el("p", { class: "suave", role: "status" });
      function calcula() {
        var hasta = fecha.value && fecha.value > hoy() ? fecha.value : (function () { var d = new Date(); d.setDate(d.getDate() + 56); return iso(d); })();
        var s = sesiones(hoy(), hasta, dias).length;
        previa.textContent = s ? "Son " + n + " pasos en " + s + " sesiones" + (s < n ? ": te tocan unos " + Math.ceil(n / s) + " por sesión." : ". Las sesiones que sobran quedan para repasar.") : "Elige al menos un día de estudio.";
      }
      fecha.addEventListener("change", function () { fechaV = fecha.value; calcula(); }); calcula();
      f.appendChild(previa);
      f.appendChild(el("p", { class: "botones" }, [
        el("button", { type: "button", class: "boton", texto: S.plan ? "Guardar y rehacer mi plan" : "Armar mi plan", onclick: function () {
          if (!dias.length) { previa.textContent = "Elige al menos un día de estudio."; return; }
          S.ex = ex; S.dias = dias; S.fecha = fecha.value || ""; armaPlan(false); editando = false; guarda(); pintaTodo();
          document.getElementById("mi-plan").scrollIntoView({ behavior: "smooth" });
        } }),
        S.plan ? el("button", { type: "button", class: "boton sec", texto: "Cancelar", onclick: function () { editando = false; pintaPlan(); } }) : null]));
      if (S.plan) f.appendChild(el("p", { class: "suave", texto: "Lo que ya marcaste como hecho se conserva." }));
      return f;
    }
    cajaPlan.appendChild(pintaForm());
  }
  function tareasCon(ex) { var g = S.ex; S.ex = ex; var t = tareas(); S.ex = g; return t; }

  function imprimir() {
    var w = window.open("", "_blank");
    if (!w) return;
    var filas = S.plan.map(function (p) {
      return "<tr><td>" + bonita(p.d) + "</td><td>" + p.k.map(function (k) { return "☐ " + esc(textoTarea(k).txt); }).join("<br>") + "</td></tr>";
    }).join("");
    w.document.write('<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Mi plan USICAMM</title><style>body{font-family:sans-serif;margin:1.5cm}table{border-collapse:collapse;width:100%}td{border:1px solid #999;padding:.35rem .5rem;vertical-align:top;font-size:11pt}td:first-child{white-space:nowrap;width:7em}</style></head><body><h1>Mi plan de estudio USICAMM</h1><table>' + filas + "</table><script>print()<\/script></body></html>");
    w.document.close();
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---------- Lecturas: filtro y marcas ---------- */
  var filtro = null; // null = según el examen elegido
  function pintaFiltro() {
    var caja = document.getElementById("us-filtro");
    if (!caja) return;
    caja.innerHTML = "";
    var actual = filtro || (S.ex.length === 1 ? S.ex[0] : "todas");
    [["todas", "Todas"]].concat(Object.keys(D.ex).map(function (k) { return [k, D.ex[k].e + " " + D.ex[k].n]; })).forEach(function (o) {
      caja.appendChild(el("button", { type: "button", "aria-pressed": String(actual === o[0]), texto: o[1], onclick: function () { filtro = o[0]; pintaLecturas(); } }));
    });
  }
  function pintaLecturas() {
    pintaFiltro();
    var actual = filtro || (S.ex.length === 1 ? S.ex[0] : "todas");
    var ex = actual === "todas" ? [] : [actual];
    document.querySelectorAll(".us-lectura").forEach(function (d) {
      var l = LEC[d.dataset.id];
      d.hidden = !tocaLectura(l, ex);
      d.querySelector(".us-hecha").hidden = !estudiada(l.id);
      var c = d.querySelector("[data-estudie]");
      if (c) c.checked = estudiada(l.id);
      d.querySelectorAll("[data-ex-solo]").forEach(function (p) { p.hidden = ex.length && ex.indexOf(p.dataset.exSolo) < 0; });
    });
  }
  document.querySelectorAll("[data-estudie]").forEach(function (c) {
    c.addEventListener("change", function () { marcaLectura(c.dataset.estudie, c.checked); pintaTodo(); });
  });
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-abrir]");
    if (a) { var d = document.getElementById("l-" + a.dataset.abrir); if (d) { d.hidden = false; d.open = true; } }
    var b = e.target.closest && e.target.closest("[data-practicar]");
    if (b) { iniciar({ modo: "lectura", l: b.dataset.practicar, n: 0 }); }
  });
  if (location.hash.indexOf("#l-") === 0) { var dl = document.getElementById(location.hash.slice(1)); if (dl) dl.open = true; }

  /* ---------- Simulador ---------- */
  var cajaSim = document.getElementById("us-sim");
  var ronda = null;

  function banco(op) {
    var rs = D.r.filter(function (r) { return tocaLectura(LEC[r.l]); });
    if (op.modo === "area") rs = rs.filter(function (r) { return LEC[r.l].a === +op.a; });
    if (op.modo === "lectura") rs = D.r.filter(function (r) { return r.l === op.l; });
    if (op.modo === "mal") rs = D.r.filter(function (r) { return S.mal[r.i]; });
    rs = mezcla(rs);
    return op.n ? rs.slice(0, op.n) : rs;
  }
  function iniciarDesdeTarea(k) {
    if (k === "s:mal") return iniciar({ modo: Object.keys(S.mal).length ? "mal" : "mezcla", n: 10 });
    if (k.indexOf("s:a") === 0) return iniciar({ modo: "area", a: k.slice(3), n: 0, tarea: k });
    if (k === "s:todo") return iniciar({ modo: "mezcla", n: 20, tarea: k });
    return iniciar({ modo: Object.keys(S.mal).length ? "mal" : "mezcla", n: 10 });
  }
  function iniciar(op) {
    var qs = banco(op);
    if (!qs.length) { pintaInicio(op.modo === "mal" ? "No tienes preguntas falladas. ¡Bien!" : "No hay preguntas para eso todavía."); return irSim(); }
    ronda = { op: op, qs: qs.map(function (r) { var orden = mezcla([0, 1, 2]); return { r: r, orden: orden }; }), i: 0, ok: 0, mal: [] };
    pintaPregunta();
    irSim();
  }
  function irSim() { document.getElementById("simulador").scrollIntoView({ behavior: "smooth" }); }

  function pintaInicio(msg) {
    ronda = null;
    cajaSim.innerHTML = "";
    if (msg) cajaSim.appendChild(el("p", { class: "us-aviso", role: "status", texto: msg }));
    cajaSim.appendChild(el("p", { texto: "Preguntas propias con tres opciones, como en el examen. Al contestar ves la explicación. Sin reloj." }));
    var modo = el("select", { id: "us-modo" });
    [["mezcla", "Mezcla de mi examen"], ["area:1", "Área 1. " + D.areas[1]], ["area:2", "Área 2. " + D.areas[2]], ["area:3", "Área 3. " + D.areas[3]],
      ["mal", "Las que he fallado (" + Object.keys(S.mal).length + ")"], ["todo", "Todas las de mi examen"]].forEach(function (o) {
      modo.appendChild(el("option", { value: o[0], texto: o[1] }));
    });
    var cuantas = el("select", { id: "us-cuantas" });
    [["10", "10 preguntas"], ["20", "20 preguntas"], ["0", "Todas las que haya"]].forEach(function (o) { cuantas.appendChild(el("option", { value: o[0], texto: o[1] })); });
    cajaSim.appendChild(el("div", { class: "us-sim-form" }, [
      el("label", { for: "us-modo", texto: "¿Qué quieres practicar?" }), modo,
      el("label", { for: "us-cuantas", texto: "¿Cuántas?" }), cuantas]));
    cajaSim.appendChild(el("p", {}, [el("button", { type: "button", class: "boton", texto: "▶️ Empezar", onclick: function () {
      var v = modo.value.split(":");
      iniciar({ modo: v[0] === "todo" ? "mezcla" : v[0], a: v[1], n: v[0] === "todo" ? 0 : +cuantas.value });
    } })]));
    if (S.int.length) {
      var ul = el("ul", { class: "us-historial" });
      S.int.slice(-5).reverse().forEach(function (x) {
        var d = new Date(x.t);
        ul.appendChild(el("li", { texto: d.getDate() + " " + MESES[d.getMonth()] + ": " + x.ok + " de " + x.tot + " (" + Math.round(x.ok * 100 / x.tot) + " %) · " + x.m }));
      });
      cajaSim.appendChild(el("details", {}, [el("summary", { texto: "Mis últimos intentos" }), ul]));
    }
  }

  function habla(t) {
    if (!("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(t); u.lang = "es-MX"; u.rate = 0.95;
    speechSynthesis.speak(u);
  }

  function pintaPregunta() {
    var q = ronda.qs[ronda.i], r = q.r, l = LEC[r.l];
    cajaSim.innerHTML = "";
    cajaSim.appendChild(el("p", { class: "us-sim-cabeza" }, [el("span", { class: "pastilla", texto: "Pregunta " + (ronda.i + 1) + " de " + ronda.qs.length }), " ",
      el("span", { class: "pastilla", texto: l.e + " " + l.t })]));
    cajaSim.appendChild(el("p", { class: "us-pregunta", id: "us-q", texto: r.p }));
    var letras = ["a", "b", "c"];
    var ops = el("div", { class: "us-opciones", role: "group", "aria-labelledby": "us-q" });
    var fb = el("div", { class: "us-retro", "aria-live": "polite" });
    q.orden.forEach(function (oi, pos) {
      ops.appendChild(el("button", { type: "button", class: "us-op", "data-oi": oi, onclick: function () { contesta(oi, ops, fb); } }, [el("b", { texto: letras[pos] + ") " }), r.o[oi]]));
    });
    cajaSim.appendChild(ops);
    cajaSim.appendChild(el("p", {}, [el("button", { type: "button", class: "enlace-boton", texto: "🔊 Escuchar", onclick: function () {
      habla(r.p + ". " + q.orden.map(function (oi, pos) { return "Opción " + letras[pos] + ": " + r.o[oi]; }).join(". "));
    } })]));
    cajaSim.appendChild(fb);
    var primero = ops.querySelector("button");
    if (primero && ronda.i > 0) primero.focus();
  }

  function contesta(oi, ops, fb) {
    var q = ronda.qs[ronda.i], r = q.r, bien = oi === r.r;
    ops.querySelectorAll("button").forEach(function (b) {
      b.disabled = true;
      if (+b.dataset.oi === r.r) b.classList.add("correcta");
      else if (+b.dataset.oi === oi) b.classList.add("incorrecta");
    });
    if (bien) { ronda.ok++; delete S.mal[r.i]; } else { ronda.mal.push(r); S.mal[r.i] = 1; }
    guarda();
    fb.appendChild(el("p", { class: "us-veredicto " + (bien ? "si" : "no"), texto: bien ? "✅ ¡Correcto!" : "❌ No era esa. La correcta es: " + r.o[r.r] }));
    fb.appendChild(el("p", { texto: r.e }));
    var ultimo = ronda.i === ronda.qs.length - 1;
    var sig = el("button", { type: "button", class: "boton", texto: ultimo ? "Ver mi resultado" : "Siguiente ➡️", onclick: function () {
      if (ultimo) fin(); else { ronda.i++; pintaPregunta(); }
    } });
    fb.appendChild(el("p", { class: "botones" }, [sig, el("a", { href: "#l-" + r.l, class: "boton sec chico", "data-abrir": r.l, texto: "📚 Ver la lectura" })]));
    sig.focus();
  }

  function fin() {
    var tot = ronda.qs.length, ok = ronda.ok, pct = Math.round(ok * 100 / tot);
    var nombres = { mezcla: "Mezcla", area: "Área " + ronda.op.a, lectura: ronda.op.l ? LEC[ronda.op.l].t : "", mal: "Repaso de falladas" };
    S.int.push({ t: Date.now(), ok: ok, tot: tot, m: nombres[ronda.op.modo] || "" });
    S.int = S.int.slice(-30);
    if (ronda.op.tarea && pct >= 60) S.hechas[ronda.op.tarea] = Date.now();
    guarda();
    var porArea = {};
    ronda.qs.forEach(function (q) { var a = LEC[q.r.l].a; porArea[a] = porArea[a] || [0, 0]; porArea[a][1]++; if (ronda.mal.indexOf(q.r) < 0) porArea[a][0]++; });
    cajaSim.innerHTML = "";
    cajaSim.appendChild(el("p", { class: "us-resultado", texto: (pct >= 80 ? "🌟 " : pct >= 60 ? "👍 " : "🌱 ") + ok + " de " + tot + " (" + pct + " %)" }));
    cajaSim.appendChild(el("p", { texto: pct >= 80 ? "¡Muy bien! Ese tema ya lo dominas." : pct >= 60 ? "Vas bien. Repasa las que fallaste y vuelve a intentarlo en unos días." : "Vuelve a leer las ideas clave de las lecturas que fallaste y repite. Así se aprende." }));
    var ul = el("ul", {});
    Object.keys(porArea).sort().forEach(function (a) { ul.appendChild(el("li", { texto: "Área " + a + " (" + D.areas[a] + "): " + porArea[a][0] + " de " + porArea[a][1] })); });
    cajaSim.appendChild(ul);
    if (ronda.mal.length) {
      var lecs = [];
      ronda.mal.forEach(function (r) { if (lecs.indexOf(r.l) < 0) lecs.push(r.l); });
      cajaSim.appendChild(el("p", {}, ["Para repasar: "].concat(lecs.map(function (id, i) {
        return el("span", {}, [i ? ", " : "", el("a", { href: "#l-" + id, "data-abrir": id, texto: LEC[id].t })]);
      }))));
    }
    var mal = ronda.mal.slice();
    cajaSim.appendChild(el("p", { class: "botones" }, [
      mal.length ? el("button", { type: "button", class: "boton", texto: "🔁 Repetir las que fallé", onclick: function () {
        ronda = { op: { modo: "mal" }, qs: mal.map(function (r) { return { r: r, orden: mezcla([0, 1, 2]) }; }), i: 0, ok: 0, mal: [] }; pintaPregunta();
      } }) : null,
      el("button", { type: "button", class: "boton sec", texto: "Otra práctica", onclick: function () { pintaInicio(); } })]));
    pintaTodo(true);
  }


  /* ---------- Mi guía en PDF (privado, solo en este navegador) ----------
     El PDF se guarda en IndexedDB de este aparato; nunca se sube. La clave de respuestas la escribe la maestra. */
  var cajaGuia = document.getElementById("us-guia");
  var GK = "tf-miguia";
  // Índice de la guía «Primaria 2026-2027» de Miss Ilse (solo números de página de su índice).
  var PRESET = { nombre: "Guía de estudio Primaria 2026-2027 (Miss Ilse)", n: 120, sim: 319, resp: 363, p: {
    acoso: "8-12", cte: "14-24", herramientas: "26-45", chaves: "47-54", cpeum: "56-64", lgdnna: "66-84", lge: "86-99",
    meece: "101-114", naturaleza: "116-126", paoli: "128-136", entornos: "138-158", conflictos: "160-168", plan: "170-201",
    fase3: "203-213", fase4: "215-219", fase5: "221-225", lsr3: "227-242", lsr4: "244-249", alimentos: "251-267",
    mejora: "269-285", bap: "287-296", todos: "298-313" } };
  function cargaG() { var g; try { g = JSON.parse(localStorage.getItem(GK) || "{}"); } catch (e) { g = {}; } g.p = g.p || {}; g.r = g.r || {}; g.tema = g.tema || {}; g.hist = g.hist || []; return g; }
  var G = cargaG();
  function guardaG() { try { localStorage.setItem(GK, JSON.stringify(G)); } catch (e) { /* lleno */ } }
  function bd() {
    return new Promise(function (ok, mal) {
      if (!window.indexedDB) return mal(new Error("sin indexedDB"));
      var q = indexedDB.open("tf-usicamm-guia", 1);
      q.onupgradeneeded = function () { q.result.createObjectStore("pdf"); };
      q.onsuccess = function () { ok(q.result); };
      q.onerror = function () { mal(q.error); };
    });
  }
  function pdfGuarda(blob) { return bd().then(function (db) { return new Promise(function (ok, mal) { var t = db.transaction("pdf", "readwrite"); t.objectStore("pdf").put(blob, "guia"); t.oncomplete = ok; t.onerror = function () { mal(t.error); }; }); }); }
  function pdfLee() { return bd().then(function (db) { return new Promise(function (ok, mal) { var q = db.transaction("pdf").objectStore("pdf").get("guia"); q.onsuccess = function () { ok(q.result || null); }; q.onerror = function () { mal(q.error); }; }); }); }
  function pdfBorra() { return bd().then(function (db) { return new Promise(function (ok) { var t = db.transaction("pdf", "readwrite"); t.objectStore("pdf").delete("guia"); t.oncomplete = ok; }); }); }
  var urlPdf = null;
  function abrePdf(pag) {
    var w = window.open("", "_blank");
    pdfLee().then(function (b) {
      if (!b) { if (w) w.close(); return; }
      if (!urlPdf) urlPdf = URL.createObjectURL(b);
      var u = urlPdf + (pag ? "#page=" + pag : "");
      if (w) w.location.href = u; else location.href = u;
    }).catch(function () { if (w) w.close(); });
  }
  function primera(r) { var m = String(r || "").match(/\d+/); return m ? +m[0] : 0; }

  function pintaMiguiaLecturas() {
    document.querySelectorAll("[data-miguia]").forEach(function (c) {
      c.innerHTML = "";
      var r = G.nombre && G.p[c.dataset.miguia];
      if (!r) return;
      c.appendChild(el("p", { class: "us-aviso" }, ["📖 En tu guía: págs. " + r + " ",
        el("button", { type: "button", class: "enlace-boton", texto: "Abrir en la pág. " + primera(r), onclick: function () { abrePdf(primera(r)); } })]));
    });
  }

  function pintaGuia() {
    if (!cajaGuia) return;
    cajaGuia.innerHTML = "";
    if (!G.nombre) {
      cajaGuia.appendChild(el("p", { texto: "¿Tienes tu propia guía de estudio en PDF? Guárdala aquí para abrirla junto a tu plan y llevar tus respuestas de su simulador." }));
      cajaGuia.appendChild(el("p", { class: "suave", texto: "🔒 El archivo se queda solo en este navegador. No se sube a internet ni lo ve nadie más. Si borras los datos del navegador, tendrás que elegirlo otra vez." }));
      var inp = el("input", { type: "file", id: "us-pdf", accept: "application/pdf" });
      var msg = el("p", { class: "suave", role: "status" });
      inp.addEventListener("change", function () {
        var f = inp.files && inp.files[0];
        if (!f) return;
        msg.textContent = "Guardando…";
        pdfGuarda(f).then(function () {
          G.nombre = f.name; G.tam = f.size; guardaG(); pintaGuia(); pintaMiguiaLecturas();
        }).catch(function () { msg.textContent = "No se pudo guardar en este navegador. Prueba con Chrome o revisa el espacio libre."; });
      });
      cajaGuia.appendChild(el("p", {}, [el("label", { for: "us-pdf", class: "boton", texto: "📂 Elegir mi PDF" }), inp]));
      cajaGuia.appendChild(msg);
      return;
    }
    cajaGuia.appendChild(el("p", {}, [el("strong", { texto: "📖 " + G.nombre }), " ", el("small", { class: "suave", texto: "(" + Math.round((G.tam || 0) / 1048576) + " MB, solo en este navegador)" })]));
    cajaGuia.appendChild(el("p", { class: "botones" }, [
      el("button", { type: "button", class: "boton", texto: "Abrir mi guía", onclick: function () { abrePdf(0); } }),
      el("button", { type: "button", class: "boton sec chico", texto: "Quitar de este aparato", onclick: function () {
        pdfBorra().then(function () { delete G.nombre; delete G.tam; guardaG(); pintaGuia(); pintaMiguiaLecturas(); });
      } })]));
    cajaGuia.appendChild(el("p", { class: "suave", texto: "En la computadora se abre en la página exacta. En el celular se abre en tu visor de PDF: ve a la página que te indica cada lectura." }));

    // Índice: página de cada tema en su guía
    var ind = el("details", { class: "us-indice" }, [el("summary", { texto: "📑 Páginas de cada tema en mi guía" })]);
    ind.appendChild(el("p", { class: "suave", texto: "Escribe en qué páginas de tu guía está cada lectura (ej. 8-12). Así cada lectura de arriba te ofrece abrir tu guía ahí." }));
    ind.appendChild(el("p", {}, [el("button", { type: "button", class: "boton sec chico", texto: "Usar el índice de la «" + PRESET.nombre + "»", onclick: function () {
      Object.keys(PRESET.p).forEach(function (k) { G.p[k] = PRESET.p[k]; });
      G.n = G.n || PRESET.n; G.sim = PRESET.sim; G.resp = PRESET.resp; guardaG(); pintaGuia(); pintaMiguiaLecturas();
    } })]));
    var tabla = el("div", { class: "us-indice-lista" });
    D.l.forEach(function (l) {
      var id = "gp-" + l.id;
      var i = el("input", { id: id, type: "text", inputmode: "numeric", value: G.p[l.id] || "", placeholder: "—", onchange: function () {
        if (this.value.trim()) G.p[l.id] = this.value.trim(); else delete G.p[l.id];
        guardaG(); pintaMiguiaLecturas();
      } });
      tabla.appendChild(el("label", { for: id }, [l.e + " " + l.t]));
      tabla.appendChild(i);
    });
    ind.appendChild(tabla);
    cajaGuia.appendChild(ind);
    cajaGuia.appendChild(hojaRespuestas());
  }

  function hojaRespuestas() {
    var caja = el("div", { class: "us-hoja" });
    caja.appendChild(el("h3", { texto: "✍️ Hoja de respuestas del simulador de mi guía" }));
    var n = G.n || 0;
    if (!n) {
      var ni = el("input", { type: "number", id: "us-n", min: "5", max: "300", value: "120" });
      caja.appendChild(el("p", {}, [el("label", { for: "us-n", texto: "¿Cuántas preguntas tiene el simulador de tu guía? " }), ni, " ",
        el("button", { type: "button", class: "boton chico", texto: "Listo", onclick: function () { G.n = Math.max(5, Math.min(300, +ni.value || 0)); guardaG(); pintaGuia(); } })]));
      return caja;
    }
    caja.appendChild(el("p", { class: "suave", texto: "Lee las preguntas en tu guía" + (G.sim ? " (desde la pág. " + G.sim + ")" : "") + " y marca aquí tu respuesta. Al terminar, califica con la clave de tu guía." }));
    if (G.sim) caja.appendChild(el("p", {}, [el("button", { type: "button", class: "boton sec chico", texto: "Abrir las preguntas (pág. " + G.sim + ")", onclick: function () { abrePdf(G.sim); } })]));
    var hechas = Object.keys(G.r).length;
    caja.appendChild(el("p", { role: "status", texto: hechas + " de " + n + " contestadas." }));
    var rej = el("div", { class: "us-rejilla" });
    for (var i = 1; i <= n; i++) (function (i) {
      var fila = el("div", { class: "us-fila", role: "group", "aria-label": "Pregunta " + i }, [el("span", { class: "us-num", texto: i + "." })]);
      ["a", "b", "c"].forEach(function (x) {
        var cls = "";
        if (G.calificada && G.clave && G.clave[i - 1]) cls = G.clave[i - 1] === x ? " ok" : G.r[i] === x ? " mal" : "";
        fila.appendChild(el("button", { type: "button", class: "us-letra" + cls, "aria-pressed": String(G.r[i] === x), texto: x, onclick: function () {
          if (G.r[i] === x) delete G.r[i]; else G.r[i] = x;
          G.calificada = false; guardaG();
          fila.querySelectorAll(".us-letra").forEach(function (b) { b.setAttribute("aria-pressed", String(G.r[i] === b.textContent)); b.classList.remove("ok", "mal"); });
          caja.querySelector("[role=status]").textContent = Object.keys(G.r).length + " de " + n + " contestadas.";
        } }));
      });
      rej.appendChild(fila);
    })(i);
    caja.appendChild(rej);

    var clave = el("textarea", { id: "us-clave", rows: "3", autocomplete: "off", spellcheck: "false", placeholder: "Ej. bacab cabba …" });
    clave.value = G.clave || "";
    var msg = el("p", { role: "status", class: "suave" });
    caja.appendChild(el("details", { open: !G.clave }, [el("summary", { texto: G.clave ? "🔑 Clave guardada (" + G.clave.length + " letras). Cambiarla" : "🔑 Escribe la clave de tu guía" }),
      el("p", { class: "suave", texto: "Copia de las respuestas de tu guía" + (G.resp ? " (pág. " + G.resp + ")" : "") + " solo la letra de cada pregunta, en orden. Puedes dejar espacios. Se guarda solo en este aparato." }),
      el("label", { for: "us-clave", texto: "Clave (a, b o c por pregunta)" }), clave]));
    caja.appendChild(el("p", { class: "botones" }, [
      el("button", { type: "button", class: "boton", texto: "Calificar", onclick: function () {
        var k = clave.value.toLowerCase().replace(/[^abc]/g, "");
        if (k.length < n) { msg.textContent = "La clave tiene " + k.length + " letras y tu simulador " + n + " preguntas. Revisa que esté completa."; if (!k.length) return; }
        G.clave = k; G.calificada = true; guardaG(); pintaGuia();
        var r = document.getElementById("us-res-guia"); if (r) r.scrollIntoView({ behavior: "smooth" });
      } }),
      el("button", { type: "button", class: "boton sec chico", texto: "Empezar otra vuelta", onclick: function () {
        if (G.calificada) G.hist.push({ t: Date.now(), ok: aciertos(), tot: Math.min(n, (G.clave || "").length) || n });
        G.r = {}; G.calificada = false; guardaG(); pintaGuia();
      } }),
      el("button", { type: "button", class: "boton sec chico", texto: "Cambiar número de preguntas", onclick: function () { G.n = 0; guardaG(); pintaGuia(); } })]));
    caja.appendChild(msg);
    if (G.calificada && G.clave) caja.appendChild(resultadoGuia(n));
    if (G.hist.length) {
      caja.appendChild(el("details", {}, [el("summary", { texto: "Vueltas anteriores" }), el("ul", {}, G.hist.slice(-10).reverse().map(function (h) {
        var d = new Date(h.t); return el("li", { texto: d.getDate() + " " + MESES[d.getMonth()] + ": " + h.ok + " de " + h.tot + " (" + Math.round(h.ok * 100 / h.tot) + " %)" });
      }))]));
    }
    return caja;
  }
  function aciertos() { var ok = 0; for (var i = 1; i <= (G.n || 0); i++) if (G.r[i] && G.clave && G.r[i] === G.clave[i - 1]) ok++; return ok; }

  function resultadoGuia(n) {
    var box = el("div", { class: "us-aviso", id: "us-res-guia" });
    var ok = aciertos(), mal = [], sin = [];
    for (var i = 1; i <= n; i++) { if (!G.clave[i - 1]) continue; if (!G.r[i]) sin.push(i); else if (G.r[i] !== G.clave[i - 1]) mal.push(i); }
    var tot = Math.min(n, G.clave.length);
    box.appendChild(el("p", { class: "us-resultado", texto: ok + " de " + tot + " (" + Math.round(ok * 100 / tot) + " %)" }));
    if (tot < n) box.appendChild(el("p", { class: "suave", texto: "Calificadas solo " + tot + " porque la clave tiene " + tot + " letras." }));
    if (sin.length) box.appendChild(el("p", { texto: "Sin contestar: " + sin.join(", ") }));
    if (!mal.length) { box.appendChild(el("p", { texto: "🌟 No fallaste ninguna de las que contestaste." })); return box; }
    box.appendChild(el("p", { texto: "Fallaste " + mal.length + ". Si quieres, dile a cada una de qué tema es y te digo qué repasar." }));
    var lista = el("div", { class: "us-mal-lista" });
    mal.forEach(function (i) {
      var sel = el("select", { "aria-label": "Tema de la pregunta " + i, onchange: function () { if (this.value) G.tema[i] = this.value; else delete G.tema[i]; guardaG(); pintaTemas(); } });
      sel.appendChild(el("option", { value: "", texto: "¿De qué tema es?" }));
      D.l.forEach(function (l) { sel.appendChild(el("option", { value: l.id, selected: G.tema[i] === l.id, texto: l.e + " " + l.t })); });
      lista.appendChild(el("div", { class: "us-mal" }, [el("strong", { texto: i + ". " }), el("span", { texto: "pusiste " + G.r[i] + ", era " + G.clave[i - 1] + " " }), sel]));
    });
    box.appendChild(lista);
    var temas = el("div", {});
    function pintaTemas() {
      temas.innerHTML = "";
      var c = {};
      mal.forEach(function (i) { if (G.tema[i]) c[G.tema[i]] = (c[G.tema[i]] || 0) + 1; });
      var ids = Object.keys(c).sort(function (a, b) { return c[b] - c[a]; });
      if (!ids.length) return;
      temas.appendChild(el("h4", { texto: "📚 Para repasar primero" }));
      temas.appendChild(el("ul", {}, ids.map(function (id) {
        return el("li", {}, [el("a", { href: "#l-" + id, "data-abrir": id, texto: LEC[id].e + " " + LEC[id].t }), " (" + c[id] + ")"]);
      })));
    }
    pintaTemas();
    box.appendChild(temas);
    return box;
  }

  function pintaTodo(sinSim) {
    pintaPlan();
    pintaLecturas();
    if (!sinSim && !ronda) pintaInicio();
  }
  pintaTodo();
  pintaGuia();
  pintaMiguiaLecturas();
})();

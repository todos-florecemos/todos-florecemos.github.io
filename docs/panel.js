/* Todos Florecemos: panel privado de la maestra.
   Alumnos con código + emoji, contexto por animales, gustos, tareas, observaciones y progreso.
   Los nombres reales NO se suben: si la maestra quiere, se guardan solo en este dispositivo. */
(function () {
  var N = window.TFNube;
  var CTX = window.TF_CONTEXTOS || { contexto: [], gustos: [], identidad: [] };
  var ACT = window.TF_ACTIVIDADES || {}; // id -> {t: título, n: nivel, k: tipo}
  var raiz = document.getElementById("panel");
  if (!raiz || !N) return;

  var MODOS = { clase: "🏫 En clase", familia: "🏡 Con su familia", solo: "🧒 Solo" };
  var NIVELES = { preescolar: "Preescolar", primaria: "Primaria", secundaria: "Secundaria" };
  var TIPOS = { memorama: "Memorama", trivia: "Trivia", sopa: "Sopa de letras", clasifica: "Clasifica", ordena: "Pon en orden", cuenta: "Cuenta", vof: "Verdadero o falso", camino: "El camino de Lluvi", misiones: "Misión en familia", material: "Ficha para imprimir", lsm: "Lengua de señas (LSM)", leo: "Leo y escribo (letra)" };
  var MATERIAL = window.TF_MATERIAL || []; // [{k, t, n, u}] de material.yaml
  var TIPOS_OBS = { "": "📝 General", logro: "🌟 Logro", dificultad: "⚠️ Dificultad", familia: "🤝 Acuerdo con la familia", ajuste: "🧩 Ajuste que funcionó" };
  var MOTIVOS = window.TF_MOTIVOS || {};
  // Ajustes que se sugieren según el contexto (la maestra puede cambiarlos).
  var SUGERIR = { corta: ["tortuga", "conejo", "mariposa", "leon", "oso"], voz: ["delfin", "pinguino"] };

  var datos = { alumnos: {}, perfiles: {}, progreso: {}, alertas: {}, material: {} };
  // Cómo se muestra a un alumno: nombre guardado en este dispositivo, si no su apodo, si no su código.
  function nombreDe(c) { var a = datos.alumnos[c] || {}; return nombres()[c] || a.ap || c; }
  function alertasDe(c) { return lista(datos.alertas[c]).sort(function (x, y) { return y.t - x.t; }); }
  function alertasPendientes() { var n = 0; Object.keys(datos.alertas).forEach(function (c) { if (datos.alumnos[c]) n += alertasDe(c).filter(function (x) { return !x.v; }).length; }); return n; }
  function registraMaterial() {
    Object.keys(ACT).forEach(function (k) { if (ACT[k].k === "material") delete ACT[k]; });
    var ocultos = (datos.material.ocultos || {});
    MATERIAL.forEach(function (m) { if (!ocultos[m.k]) ACT["material:" + m.k] = { t: m.t, n: m.n, k: "material", u: m.u }; });
    var extra = datos.material.extra || {};
    Object.keys(extra).forEach(function (id) { var m = extra[id]; if (!m.oculto) ACT["material:" + id] = { t: m.titulo, n: m.nivel, k: "material", u: "material.html#" + id }; });
  }
  function nombres() { try { return JSON.parse(localStorage.getItem("tf-nombres") || "{}"); } catch (e) { return {}; } }
  function ponNombre(c, n) { var o = nombres(); if (n) o[c] = n; else delete o[c]; localStorage.setItem("tf-nombres", JSON.stringify(o)); }

  function el(tag, attrs, hijos) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "texto") n.textContent = attrs[k];
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== false && attrs[k] != null) n.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
    });
    (hijos || []).forEach(function (h) { if (h != null && h !== false) n.appendChild(typeof h === "string" ? document.createTextNode(h) : h); });
    return n;
  }
  function fecha(t) { return new Date(t).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" }); }
  function fechaHora(t) { return new Date(t).toLocaleString("es-MX", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }); }
  // Emojis de contexto y gustos con su significado (al pasar el dedo o el ratón, y para lectores de pantalla)
  function animalitos(a) {
    var caja = el("span", { class: "animales" });
    [["contexto", a.ctx], ["gustos", a.gus]].forEach(function (g, i) {
      (g[1] || []).forEach(function (id) {
        var x = animal(g[0], id); if (!x) return;
        caja.appendChild(el("span", { class: "animalito", title: x.animal + ": " + x.texto, "aria-label": (i ? "Gusto " : "Contexto ") + x.animal + ": " + x.texto, role: "img", texto: x.emoji }));
      });
      if (!i && (g[1] || []).length && (a.gus || []).length) caja.appendChild(document.createTextNode(" · "));
    });
    if (!(a.ctx || []).length) caja.appendChild(el("span", { class: "pastilla", texto: "❔ sin contexto" }));
    return caja;
  }
  function animal(lista, id) { return CTX[lista].find(function (x) { return x.id === id; }); }
  function lista(obj) { return obj ? Object.keys(obj).map(function (k) { var v = obj[k]; v._k = k; return v; }) : []; }
  function msg(texto, mal) { var m = el("p", { class: "retro flotante " + (mal ? "mal" : "ok"), role: "status", texto: texto }); document.body.appendChild(m); setTimeout(function () { m.remove(); }, 4000); }
  function dosToques(btn, texto, accion) {
    btn.addEventListener("click", function () {
      if (btn.dataset.seguro) { accion(); return; }
      btn.dataset.seguro = "1"; var antes = btn.textContent; btn.textContent = texto;
      setTimeout(function () { delete btn.dataset.seguro; btn.textContent = antes; }, 3500);
    });
    return btn;
  }
  function marcados(cont) { return Array.prototype.map.call(cont.querySelectorAll("input:checked"), function (x) { return x.value; }); }

  /* ---------- entrada ---------- */
  function sinConfigurar() {
    raiz.innerHTML = "";
    raiz.appendChild(el("div", { class: "tarjeta" }, [
      el("h1", { texto: "🔐 Panel de la maestra" }),
      el("p", { texto: "El panel necesita una base de datos de Firebase (gratis). Todavía no está conectada." }),
      el("p", {}, ["Mientras tanto puedes ", el("a", { href: "panel.html?local=1", texto: "probar el panel en modo demostración" }), ". En ese modo todo se guarda solo en este navegador."]),
      el("p", {}, [el("a", { href: "guia.html", texto: "Ver la guía de uso" })])
    ]));
  }
  function entrada() {
    raiz.innerHTML = "";
    var b = el("button", { type: "button", class: "boton", onclick: function () {
      b.disabled = true;
      N.docente.google().then(cargar).catch(function (e) {
        b.disabled = false;
        var c = (e && e.code) || "";
        var t = {
          "auth/operation-not-allowed": "El inicio con Google todavía no está activado en Firebase.",
          "auth/unauthorized-domain": "Este sitio no está autorizado en Firebase (dominios autorizados).",
          "auth/popup-blocked": "El navegador bloqueó la ventana de Google. Permite ventanas emergentes e intenta otra vez.",
          "auth/popup-closed-by-user": "Se cerró la ventana de Google antes de terminar. Intenta otra vez.",
          "auth/cancelled-popup-request": "Se cerró la ventana de Google antes de terminar. Intenta otra vez.",
          "auth/network-request-failed": "No hay conexión. Revisa tu internet e intenta otra vez."
        }[c];
        msg((t || "No se pudo entrar. Intenta otra vez.") + (c ? " (" + c + ")" : ""), true);
      });
    } }, ["Entrar con Google"]);
    raiz.appendChild(el("div", { class: "tarjeta centro" }, [
      el("h1", { texto: "🔐 Panel de la maestra" }),
      el("p", { texto: "Solo la cuenta de Google de la maestra puede ver a los alumnos." }),
      N.local ? el("p", { class: "suave", texto: "Modo demostración: los datos se guardan solo en este navegador." }) : null,
      b
    ]));
  }
  // Juegos para «Para ti»: el perfil que abre el código lleva la lista ya hecha, no los gustos del alumno.
  function recomendadas(gus, nivel) {
    var A = window.TF_ACTIVIDADES || {};
    return Object.keys(A).filter(function (id) { return (gus || []).indexOf(A[id].g) >= 0 && (!nivel || nivel === "todos" || A[id].n === "todos" || A[id].n === nivel); }).slice(0, 6);
  }
  // Perfiles de antes: cambia los gustos por la lista. Solo si la parte privada (alumnos/<C>) ya los tiene guardados.
  function quitaGustos() {
    Object.keys(datos.perfiles || {}).forEach(function (c) {
      var p = datos.perfiles[c], a = (datos.alumnos || {})[c];
      if (!p || !p.gus || !a || !a.gus) return;
      var rec = recomendadas(a.gus, p.nivel);
      N.panel.guardar(c, {}, { gus: null, rec: rec }).then(function () { delete p.gus; p.rec = rec; }).catch(function () {});
    });
  }
  function cargar() {
    raiz.innerHTML = "";
    raiz.appendChild(el("p", { class: "suave", texto: "Cargando…" }));
    return Promise.all([N.panel.alumnos(), N.panel.perfiles(), N.panel.progreso(), N.juegos.cargar().catch(function () { return N.juegos.guardados(); }),
      N.panel.alertas().catch(function () { return {}; }), N.panel.material().catch(function () { return {}; }),
      N.panel.buzon().catch(function () { return {}; }), N.galeria.lista().catch(function () { return {}; }),
      N.panel.misArchivos().catch(function () { return {}; })]).then(function (r) {
      datos.buzon = r[6] || {}; datos.galeria = r[7] || {}; datos.privado = r[8] || {};
      datos.alumnos = r[0]; datos.perfiles = r[1]; datos.progreso = r[2]; misJuegos = r[3] || {}; registraJuegos(misJuegos);
      datos.alertas = r[4] || {}; datos.material = r[5] || {}; registraMaterial();
      N.panel.limpiarClases().catch(function () {});
      quitaGustos();
      ruta();
    }).catch(function (e) {
      raiz.innerHTML = "";
      if (!/permission/i.test(String(e && (e.code || e.message)))) {
        raiz.appendChild(el("div", { class: "tarjeta", role: "alert" }, [
          el("h1", { texto: "No pude traer los datos" }),
          el("p", { texto: "Parece un problema de internet. No se borró nada: lo guardado sigue en la nube." }),
          el("div", { class: "botones" }, [el("button", { type: "button", class: "boton", onclick: cargar }, ["🔄 Intentar otra vez"]),
            el("button", { type: "button", class: "boton sec", onclick: function () { N.docente.salir().then(entrada); } }, ["Salir"])])
        ]));
        return;
      }
      raiz.appendChild(el("div", { class: "tarjeta" }, [
        el("h1", { texto: "Esta cuenta no tiene permiso" }),
        el("p", { texto: "Solo la cuenta de la maestra puede abrir el panel. Si es la correcta, revisa que su UID esté en las reglas de Firebase." }),
        el("button", { type: "button", class: "boton sec", onclick: function () { N.docente.salir().then(entrada); } }, ["Salir"])
      ]));
    });
  }

  function barra(actual) {
    var nav = el("nav", { class: "chips panel-nav", "aria-label": "Secciones del panel" });
    var nc = window.TFContexto ? window.TFContexto.pendientes((datos.privado || {}).contexto).length : 0;
    var na = alertasPendientes(), nb = Object.keys(datos.buzon || {}).filter(function (k) { return !datos.buzon[k].l; }).length;
    [["#alertas", "🔔 Alertas" + (na ? " (" + na + ")" : "")], ["#alumnos", "👧 Alumnos"], ["#clase", "🧭 Control de clase"], ["#nuevo", "➕ Nuevo alumno"], ["#reportes", "📄 Reportes del mes"], ["#juegos", "✏️ Mis juegos"], ["#buzon", "📬 Buzón" + (nb ? " (" + nb + ")" : "")], ["#mimaterial", "📁 Mi material"], ["#portafolio", "🗂️ Mi portafolio"], ["#contexto", "🏫 Contexto escolar" + (nc ? " (" + nc + ")" : "")], ["#examen", "🎓 Examen USICAMM"], ["#proyectar", "📽️ Proyectar"], ["#material", "📚 Material"], ["#galeria", "🖼️ Galería"], ["#contextos", "🐾 Contextos"], ["#datos", "📥 Descargar datos"], ["guia.html", "📘 Guía"]].forEach(function (x) {
      nav.appendChild(el("a", { href: x[0], "aria-current": x[0] === actual ? "page" : false, texto: x[1] }));
    });
    nav.appendChild(el("button", { type: "button", class: "chip-salir", onclick: function () { N.docente.salir().then(entrada); } }, ["Salir"]));
    return nav;
  }

  function registros(c) { return lista(datos.progreso[c]).sort(function (a, b) { return b.t - a.t; }); }
  function resumen(regs) {
    var ok = 0, tot = 0, est = 0;
    regs.forEach(function (r) { ok += r.ok || 0; tot += r.tot || 0; est += r.s || 0; });
    return { n: regs.length, pct: tot ? Math.round(ok * 100 / tot) : null, est: regs.length ? (est / regs.length).toFixed(1) : "–", ultimo: regs[0] ? regs[0].t : null };
  }

  /* ---------- lista de alumnos ---------- */
  function vistaAlumnos() {
    raiz.innerHTML = ""; raiz.appendChild(barra("#alumnos"));
    var codigos = Object.keys(datos.alumnos);
    raiz.appendChild(el("h1", { texto: "Mis alumnos" }));
    if (!codigos.length) {
      raiz.appendChild(el("div", { class: "tarjeta" }, [el("p", { texto: "Todavía no hay alumnos. Crea el primero y dale su código." }), el("a", { class: "boton", href: "#nuevo", texto: "➕ Nuevo alumno" })]));
      return;
    }
    var grupos = {}; codigos.forEach(function (c) { grupos[datos.alumnos[c].grupo || "Sin grupo"] = 1; });
    var filtro = { g: "", q: "", an: "" };
    var buscador = el("input", { type: "search", placeholder: "Buscar por código, apodo o nombre", "aria-label": "Buscar alumno", oninput: function () { filtro.q = this.value.toLowerCase(); pinta(); } });
    var sel = el("select", { "aria-label": "Grupo", onchange: function () { filtro.g = this.value; pinta(); } }, [el("option", { value: "", texto: "Todos los grupos" })].concat(Object.keys(grupos).sort().map(function (g) { return el("option", { value: g, texto: g }); })));
    raiz.appendChild(el("div", { class: "fila filtros" }, [buscador, sel]));
    // Leyenda: qué significa cada animal, cuántos alumnos lo tienen y filtro por animal
    var ley = el("details", { class: "tarjeta leyenda-animales" }, [el("summary", { texto: "🐾 ¿Qué significa cada animalito? Toca uno para ver a esos alumnos" })]);
    var avisoF = el("p", { class: "suave", role: "status" });
    function botonFiltro(clave, emoji, nombre, texto, n) {
      return el("button", { type: "button", class: "animal-filtro", "aria-pressed": "false", "data-an": clave, onclick: function () {
        filtro.an = filtro.an === clave ? "" : clave;
        ley.querySelectorAll(".animal-filtro").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.an === filtro.an ? "true" : "false"); });
        avisoF.textContent = filtro.an ? "Mostrando solo: " + emoji + " " + nombre + ". Toca otra vez para quitar el filtro." : "";
        pinta();
      } }, [el("span", { class: "a-emoji", "aria-hidden": "true", texto: emoji }), el("span", {}, [el("strong", { texto: nombre + (n != null ? " (" + n + ")" : "") }), el("small", { texto: texto })])]);
    }
    [["contexto", "ctx", "Contexto de vida"], ["gustos", "gus", "Gustos"]].forEach(function (g) {
      var caja = el("div", { class: "animales-elige" });
      CTX[g[0]].forEach(function (x) {
        var n = codigos.filter(function (c) { return (datos.alumnos[c][g[1]] || []).indexOf(x.id) >= 0; }).length;
        caja.appendChild(botonFiltro(g[1] + ":" + x.id, x.emoji, x.animal, x.texto, n));
      });
      ley.appendChild(el("h3", { texto: g[2] })); ley.appendChild(caja);
    });
    var sinCtx = codigos.filter(function (c) { return !(datos.alumnos[c].ctx || []).length; }).length;
    ley.appendChild(el("div", { class: "animales-elige" }, [botonFiltro("sin", "❔", "Sin animal de contexto", "Alumnos a los que aún no les asignas contexto.", sinCtx)]));
    raiz.appendChild(ley); raiz.appendChild(avisoF);
    var rej = el("div", { class: "rejilla-alumnos" });
    raiz.appendChild(rej);
    function pinta() {
      rej.innerHTML = "";
      var nom = nombres();
      codigos.sort(function (a, b) { return (nom[a] || a).localeCompare(nom[b] || b); }).forEach(function (c) {
        var a = datos.alumnos[c], p = datos.perfiles[c] || {};
        if (filtro.g && (a.grupo || "Sin grupo") !== filtro.g) return;
        if (filtro.q && (c + " " + (nom[c] || "") + " " + (a.ap || "")).toLowerCase().indexOf(filtro.q) < 0) return;
        if (filtro.an === "sin" && (a.ctx || []).length) return;
        if (filtro.an && filtro.an !== "sin" && (a[filtro.an.split(":")[0]] || []).indexOf(filtro.an.split(":")[1]) < 0) return;
        var r = resumen(registros(c));
        rej.appendChild(el("a", { class: "tarjeta alumno", href: "#alumno/" + c }, [
          el("span", { class: "yo-emoji", "aria-hidden": "true", texto: p.e || a.e || "🌱" }),
          alertasDe(c).some(function (x) { return !x.v; }) ? el("span", { class: "alerta-punto", title: "Pidió ayuda", texto: "🔴" }) : null,
          el("strong", { texto: nombreDe(c) }),
          a.sem && SEM[a.sem.v] ? el("small", { class: "sem-lista sem-" + a.sem.v, texto: SEM[a.sem.v].e + " " + SEM[a.sem.v].t }) : null,
          el("small", { texto: (nombreDe(c) !== c ? c + " · " : "") + (NIVELES[a.nivel] || "") + (a.grupo ? " · " + a.grupo : "") }),
          animalitos(a),
          el("small", { class: "suave", texto: r.n ? r.n + " actividades" + (r.pct != null ? " · " + r.pct + " % aciertos" : "") + " · última " + fecha(r.ultimo) : "Sin actividades todavía" }),
          metasResumen(c)
        ]));
      });
      if (!rej.children.length) rej.appendChild(el("p", { texto: "Nadie coincide con la búsqueda." }));
    }
    pinta();
    raiz.appendChild(asignarGrupo(Object.keys(grupos).sort()));
  }
  function metasResumen(c) {
    var ms = lista((datos.alumnos[c] || {}).metas);
    if (!ms.length) return null;
    var regs = registros(c), ok = ms.filter(function (m) { return avanceMeta(m, regs).ok; }).length;
    return el("small", { class: "pastilla", texto: "🎯 " + ok + " de " + ms.length + " metas" });
  }
  function selectorActividad(nivel) {
    var sel = el("select", { "aria-label": "Actividad" }), por = {};
    Object.keys(ACT).forEach(function (id) { var x = ACT[id]; if (!nivel || x.n === "todos" || x.n === nivel || (x.k === "material" && (x.n === "familias" || x.n === "maestros" ? false : true))) (por[x.k] = por[x.k] || []).push([id, x.t]); });
    Object.keys(por).forEach(function (k) { sel.appendChild(el("optgroup", { label: TIPOS[k] || k }, por[k].map(function (o) { return el("option", { value: o[0], texto: o[1] }); }))); });
    return sel;
  }
  function extraTarea(id) { var x = ACT[id] || {}; return x.k === "material" || x.k === "lsm" || x.k === "leo" ? { ti: x.t, u: x.u } : null; }
  function asignarGrupo(grupos) {
    var caja = el("div", { class: "tarjeta" }, [el("h2", { texto: "📌 Asignar a todo un grupo" }), el("p", { class: "suave", texto: "La actividad o ficha le aparece arriba a cada alumno del grupo en su página de Actividades." })]);
    var g = el("select", { "aria-label": "Grupo" }, grupos.map(function (x) { return el("option", { value: x, texto: x }); }));
    var act = selectorActividad(null);
    var modo = el("select", { "aria-label": "Dónde" }, Object.keys(MODOS).map(function (m) { return el("option", { value: m, texto: MODOS[m] }); }));
    act.addEventListener("change", function () { if (act.value.indexOf("misiones:") === 0) modo.value = "familia"; });
    caja.appendChild(el("div", { class: "formulario" }, [el("label", { texto: "Grupo" }), g, el("label", { texto: "Actividad o ficha" }), act, el("label", { texto: "Dónde" }), modo,
      el("button", { type: "button", class: "boton", onclick: function () {
        var cs = Object.keys(datos.alumnos).filter(function (c) { return (datos.alumnos[c].grupo || "Sin grupo") === g.value; });
        if (!cs.length || !act.value) return;
        Promise.all(cs.map(function (c) { return N.panel.asignar(c, act.value, modo.value, extraTarea(act.value)); }))
          .then(function () { return N.panel.perfiles(); }).then(function (pp) { datos.perfiles = pp; msg("Asignada a " + cs.length + " alumno" + (cs.length > 1 ? "s" : "") + "."); })
          .catch(function () { msg("No se pudo asignar. Revisa tu conexión.", true); });
      } }, ["Asignar al grupo"])]));
    return caja;
  }

  /* ---------- formulario ---------- */
  function casillas(nombre, opciones, marcadas, max) {
    var cont = el("div", { class: "animales-elige", role: "group" });
    opciones.forEach(function (o) {
      var id = nombre + "-" + o.id;
      var inp = el("input", { type: "checkbox", id: id, name: nombre, value: o.id, checked: marcadas.indexOf(o.id) >= 0 });
      if (max) inp.addEventListener("change", function () {
        if (cont.querySelectorAll("input:checked").length > max) { this.checked = false; msg("Elige máximo " + max + ".", true); }
      });
      cont.appendChild(el("label", { for: id, class: "animal-op", title: o.texto }, [inp, el("span", { class: "a-emoji", "aria-hidden": "true", texto: o.emoji }), el("span", {}, [el("strong", { texto: o.animal }), el("small", { texto: o.texto })])]));
    });
    return cont;
  }
  function vistaFormulario(c) {
    var editar = !!c;
    var a = editar ? datos.alumnos[c] : {}, p = editar ? (datos.perfiles[c] || {}) : {};
    if (editar && !a) { location.hash = "#alumnos"; return; }
    var codigo = c || N.nuevoCodigo();
    raiz.innerHTML = ""; raiz.appendChild(barra(editar ? "" : "#nuevo"));
    raiz.appendChild(el("h1", { texto: editar ? "Editar alumno " + codigo : "Nuevo alumno" }));
    var emojiSel = p.e || a.e || "";
    var emojis = el("div", { class: "emojis-elige", role: "radiogroup", "aria-label": "Emoji del alumno" });
    [""].concat(CTX.identidad).forEach(function (e) {
      emojis.appendChild(el("button", { type: "button", role: "radio", "aria-checked": String(e === emojiSel), "aria-label": e || "Que lo elija el alumno", onclick: function () {
        emojiSel = e; emojis.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-checked", "false"); }); this.setAttribute("aria-checked", "true");
      } }, [e || "❔"]));
    });
    var nom = el("input", { type: "text", id: "f-nombre", value: nombres()[codigo] || "", maxlength: "40", autocomplete: "off" });
    var apodo = el("input", { type: "text", id: "f-apodo", value: a.ap || "", maxlength: "24", autocomplete: "off", placeholder: "Ej. Estrellita, Capitán" });
    var ajr = el("textarea", { id: "f-ajr", rows: "3", maxlength: "800", placeholder: "Ej. Sentarlo cerca del pizarrón. Darle instrucciones de una en una. Más tiempo en las evaluaciones." });
    ajr.value = a.ajr || "";
    var nivel = el("select", { id: "f-nivel" }, Object.keys(NIVELES).map(function (k) { return el("option", { value: k, selected: a.nivel === k, texto: NIVELES[k] }); }));
    var grupo = el("input", { type: "text", id: "f-grupo", value: a.grupo || "", maxlength: "30", placeholder: "Ej. 2.º A" });
    var ctx = casillas("ctx", CTX.contexto, a.ctx || []);
    var gus = casillas("gus", CTX.gustos, a.gus || [], 3);
    var nota = el("textarea", { id: "f-nota", rows: "3", maxlength: "600", placeholder: "Lo que necesitas recordar de su contexto, sin datos que lo identifiquen." });
    nota.value = a.nota || "";
    var aj = p.ajustes || {};
    var corta = el("input", { type: "checkbox", id: "f-corta", checked: !!aj.corta });
    var voz = el("input", { type: "checkbox", id: "f-voz", checked: !!aj.voz });
    ctx.addEventListener("change", function () {
      var m = marcados(ctx);
      if (m.some(function (x) { return SUGERIR.corta.indexOf(x) >= 0; })) corta.checked = true;
      if (m.some(function (x) { return SUGERIR.voz.indexOf(x) >= 0; })) voz.checked = true;
    });
    // Resumen de lo elegido, con su significado, debajo de cada grupo de animales
    function resumenAnimales(caja, lista) {
      var r = el("p", { class: "animales-resumen", "aria-live": "polite" });
      function pinta() {
        var m = marcados(caja);
        r.textContent = m.length ? "Elegiste: " + m.map(function (id) { var x = animal(lista, id); return x ? x.emoji + " " + x.animal + " (" + x.texto.replace(/\.$/, "") + ")" : ""; }).join(" · ") : "Todavía no eliges ninguno.";
      }
      caja.addEventListener("change", pinta); pinta();
      return r;
    }
    var resCtx = resumenAnimales(ctx, "contexto"), resGus = resumenAnimales(gus, "gustos");
    var form = el("form", { class: "tarjeta formulario", onsubmit: function (ev) {
      ev.preventDefault();
      var privado = { e: emojiSel, nivel: nivel.value, grupo: grupo.value.trim(), ctx: marcados(ctx), gus: marcados(gus), nota: nota.value.trim(), ap: apodo.value.trim(), ajr: ajr.value.trim() };
      if (!editar) privado.creado = Date.now();
      var publico = { nivel: privado.nivel, gus: null, rec: recomendadas(privado.gus, privado.nivel), ajustes: { corta: corta.checked, voz: voz.checked } };
      if (emojiSel) publico.e = emojiSel;
      (editar ? Promise.resolve(false) : N.panel.existe(codigo)).then(function (ya) {
        if (ya) codigo = N.nuevoCodigo();
        return N.panel.guardar(codigo, privado, publico);
      }).then(function () {
        ponNombre(codigo, nom.value.trim());
        datos.alumnos[codigo] = Object.assign({}, a, privado);
        datos.perfiles[codigo] = Object.assign({}, p, publico);
        location.hash = "#alumno/" + codigo;
        msg((editar ? "Cambios guardados." : "Alumno creado. Su código es " + codigo + ".") + (privado.ctx.length ? "" : " Recuerda asignarle su animalito de contexto."));
      }).catch(function () { msg("No se pudo guardar. Revisa tu conexión.", true); });
    } }, [
      el("p", {}, ["Código: ", el("strong", { class: "codigo", texto: codigo })]),
      el("label", { for: "f-nombre", texto: "Nombre (opcional, solo se guarda en este dispositivo)" }), nom,
      el("label", { for: "f-apodo", texto: "Apodo (opcional, se ve en cualquier dispositivo donde entres)" }), apodo,
      el("small", { class: "suave", texto: "Usa un apodo que no revele su nombre real: así lo reconoces desde otro celular sin guardar datos personales." }),
      el("div", { class: "dos" }, [el("div", {}, [el("label", { for: "f-nivel", texto: "Nivel" }), nivel]), el("div", {}, [el("label", { for: "f-grupo", texto: "Grupo" }), grupo])]),
      el("fieldset", {}, [el("legend", { texto: "Emoji del alumno" }), el("small", { class: "suave", texto: "❔ deja que el alumno lo elija la primera vez que entre." }), emojis]),
      el("fieldset", {}, [el("legend", { texto: "🐾 Su animalito de contexto (puedes elegir varios)" }),
        el("small", { class: "suave", texto: "Cada animal resume la situación del alumno. Debajo de cada uno dice qué significa. Solo tú lo ves." }), ctx, resCtx]),
      el("fieldset", {}, [el("legend", { texto: "💖 Sus gustos (máximo 3)" }),
        el("small", { class: "suave", texto: "Sirven para recomendarle juegos que le interesen." }), gus, resGus]),
      el("label", { for: "f-nota", texto: "Nota específica de su contexto" }), nota,
      el("label", { for: "f-ajr", texto: "🧩 Ajustes razonables (solo tú los ves)" }), ajr,
      el("fieldset", {}, [el("legend", { texto: "Ajustes en sus actividades" }),
        el("label", { class: "check", for: "f-corta" }, [corta, " Actividades más cortas"]),
        el("label", { class: "check", for: "f-voz" }, [voz, " Leer en voz alta automáticamente"])]),
      el("div", { class: "botones" }, [el("button", { type: "submit", class: "boton" }, [editar ? "Guardar cambios" : "Crear alumno"]), el("a", { class: "boton sec", href: editar ? "#alumno/" + codigo : "#alumnos", texto: "Cancelar" })])
    ]);
    raiz.appendChild(form);
  }

  /* ---------- detalle ---------- */
  function grafica(regs) {
    // Actividades y % de aciertos de las últimas 8 semanas.
    var semanas = [], ahora = Date.now(), SEM = 7 * 864e5;
    for (var i = 7; i >= 0; i--) semanas.push({ desde: ahora - (i + 1) * SEM, hasta: ahora - i * SEM, n: 0, ok: 0, tot: 0 });
    regs.forEach(function (r) { semanas.forEach(function (s) { if (r.t > s.desde && r.t <= s.hasta) { s.n++; s.ok += r.ok || 0; s.tot += r.tot || 0; } }); });
    var max = Math.max.apply(null, semanas.map(function (s) { return s.n; }).concat([1]));
    var W = 320, H = 150, bw = 30, gap = (W - 8 * bw) / 9;
    var svg = '<svg viewBox="0 0 ' + W + " " + (H + 34) + '" role="img" aria-label="Actividades por semana en las últimas 8 semanas">';
    semanas.forEach(function (s, k) {
      var h = s.n ? Math.max(6, s.n / max * (H - 20)) : 0, x = gap + k * (bw + gap), y = H - h;
      var pct = s.tot ? Math.round(s.ok * 100 / s.tot) : null;
      var color = pct == null ? "#e8dcff" : pct >= 80 ? "#8fd8b8" : pct >= 60 ? "#ffd27a" : "#ff9ebb";
      svg += '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + h + '" rx="7" fill="' + color + '"><title>' + s.n + " actividades" + (pct != null ? ", " + pct + " % aciertos" : "") + "</title></rect>";
      if (s.n) svg += '<text x="' + (x + bw / 2) + '" y="' + (y - 4) + '" font-size="11" text-anchor="middle" fill="currentColor">' + s.n + "</text>";
      svg += '<text x="' + (x + bw / 2) + '" y="' + (H + 14) + '" font-size="9" text-anchor="middle" fill="currentColor">' + new Date(s.hasta).toLocaleDateString("es-MX", { day: "numeric", month: "short" }) + "</text>";
    });
    svg += '<text x="' + W / 2 + '" y="' + (H + 30) + '" font-size="8.5" text-anchor="middle" fill="currentColor">Verde: 80 % o más de aciertos · Amarillo: 60 a 79 % · Rosa: menos de 60 %</text></svg>';
    var d = el("div", { class: "grafica" }); d.innerHTML = svg; return d;
  }
  function vistaAlumno(c) {
    var a = datos.alumnos[c];
    if (!a) { location.hash = "#alumnos"; return; }
    var p = datos.perfiles[c] || {}, nom = nombreDe(c) !== c ? nombreDe(c) : "", regs = registros(c), r = resumen(regs);
    raiz.innerHTML = ""; raiz.appendChild(barra(""));
    raiz.appendChild(el("div", { class: "fila cab-alumno" }, [
      el("span", { class: "yo-emoji grande", "aria-hidden": "true", texto: p.e || a.e || "🌱" }),
      el("div", {}, [el("h1", { texto: nom || c }), el("p", { class: "suave", texto: (nom ? "Código " + c + " · " : "") + (NIVELES[a.nivel] || "") + (a.grupo ? " · " + a.grupo : "") + (a.creado ? " · alta " + fecha(a.creado) : "") })])
    ]));
    raiz.appendChild(el("div", { class: "botones" }, [
      el("a", { class: "boton sec", href: "#editar/" + c, texto: "✏️ Editar" }),
      el("button", { type: "button", class: "boton sec", onclick: function () { tarjetaAcceso(c, p.e || a.e); } }, ["🖨️ Tarjeta con su código"]),
      el("a", { class: "boton sec", href: "#reporte/" + c, texto: "📄 Reporte para la familia" }),
      el("a", { class: "boton sec", href: "#expediente/" + c, texto: "📋 Expediente" }),
      dosToques(el("button", { type: "button", class: "boton sec peligro" }, ["🗑️ Borrar alumno"]), "Toca otra vez para borrar todo", function () {
        // También los mensajes del buzón donde la familia puso el código.
        var msjs = Object.keys(datos.buzon || {}).filter(function (k) { var m = datos.buzon[k]; return ((m.c || "") + " " + (m.m || "")).toUpperCase().indexOf(c) >= 0; });
        Promise.all([N.panel.borrar(c)].concat(msjs.map(function (k) { return N.panel.borrarBuzon(k).then(function () { delete datos.buzon[k]; }); }))).then(function () { delete datos.alumnos[c]; delete datos.perfiles[c]; delete datos.progreso[c]; delete datos.alertas[c]; ponNombre(c, ""); location.hash = "#alumnos"; msg("Alumno borrado."); })
          .catch(function () { msg("No se pudo borrar todo. Revisa tu internet y vuelve a intentarlo.", true); });
      })
    ]));
    var cambiando = false;
    raiz.appendChild(el("details", { class: "tarjeta plegable cambia-codigo" }, [
      el("summary", { texto: "🔑 Cambiar su código" }),
      el("p", { texto: "Úsalo si se perdió la tarjeta o alguien más conoce el código. El código de ahora deja de servir y sus datos pasan completos al nuevo." }),
      el("p", { class: "suave", texto: "Después entrega la tarjeta nueva al alumno y a su familia. Su jardín se conserva al escribir el código nuevo en el mismo celular." }),
      dosToques(el("button", { type: "button", class: "boton sec" }, ["🔑 Dar un código nuevo"]), "Toca otra vez para cambiarlo", function () {
        if (cambiando) return;
        cambiando = true;
        var n = nombres()[c];
        N.panel.cambiarCodigo(c).then(function (nuevo) {
          if (n) ponNombre(nuevo, n);
          ponNombre(c, "");
          return cargar().then(function () { location.hash = "#alumno/" + nuevo; msg("Listo. Su código nuevo es " + nuevo + "."); });
        }).catch(function () { cambiando = false; msg("No se pudo cambiar el código. Revisa tu internet y vuelve a intentarlo.", true); });
      })
    ]));
    var als = alertasDe(c);
    if (als.length) {
      var caja = el("div", { class: "tarjeta alertas-alumno" }, [el("h2", { texto: "🔔 Pidió ayuda" })]);
      als.slice(0, 5).forEach(function (x) { caja.appendChild(filaAlerta(c, x, function () { vistaAlumno(c); })); });
      raiz.appendChild(caja);
    }
    raiz.appendChild(tarjetaSemaforo(c, a, regs));
    raiz.appendChild(tarjetaMensajeFamilia(c, p));
    var ctxBox = el("div", { class: "tarjeta" }, [el("h2", { texto: "🐾 Contexto" })]);
    (a.ctx || []).forEach(function (id) { var x = animal("contexto", id); if (x) ctxBox.appendChild(el("p", { class: "animal-linea" }, [el("span", { "aria-hidden": "true", texto: x.emoji + " " }), el("strong", { texto: x.animal + ": " }), x.texto])); });
    if (!(a.ctx || []).length) ctxBox.appendChild(el("p", { class: "suave", texto: "Sin contexto asignado." }));
    var gus = (a.gus || []).map(function (id) { var x = animal("gustos", id); return x ? x.emoji + " " + x.texto : ""; }).filter(Boolean);
    ctxBox.appendChild(el("p", {}, [el("strong", { texto: "💖 Gustos: " }), gus.length ? gus.join(" · ") : "sin elegir"]));
    if (a.nota) ctxBox.appendChild(el("p", {}, [el("strong", { texto: "📝 Nota: " }), a.nota]));
    if (a.ajr) ctxBox.appendChild(el("div", { class: "ajr" }, [el("strong", { texto: "🧩 Ajustes razonables" }), el("p", { class: "pre", texto: a.ajr })]));
    var aj = p.ajustes || {};
    ctxBox.appendChild(el("p", { class: "suave", texto: "Ajustes: " + ([aj.corta ? "actividades cortas" : "", aj.voz ? "lectura en voz alta" : ""].filter(Boolean).join(", ") || "ninguno") }));
    raiz.appendChild(ctxBox);
    var porModo = {}, porTipo = {};
    regs.forEach(function (x) {
      porModo[x.m] = (porModo[x.m] || 0) + 1;
      var k = (x.a || "").split(":")[0]; porTipo[k] = porTipo[k] || { n: 0, ok: 0, tot: 0 };
      porTipo[k].n++; porTipo[k].ok += x.ok || 0; porTipo[k].tot += x.tot || 0;
    });
    var prog = el("div", { class: "tarjeta" }, [el("h2", { texto: "📈 Evolución" }),
      el("div", { class: "stats" }, [
        el("div", { class: "tarjeta rosa" }, [el("strong", { texto: String(r.n) }), el("small", { texto: "actividades" })]),
        el("div", { class: "tarjeta menta" }, [el("strong", { texto: r.pct != null ? r.pct + " %" : "–" }), el("small", { texto: "aciertos" })]),
        el("div", { class: "tarjeta amarillo" }, [el("strong", { texto: String(r.est) }), el("small", { texto: "estrellas en promedio" })])
      ])]);
    if (regs.length) {
      prog.appendChild(grafica(regs));
      prog.appendChild(el("p", {}, Object.keys(MODOS).map(function (m) { return el("span", { class: "pastilla", texto: MODOS[m] + ": " + (porModo[m] || 0) }); })));
      var tabla = el("table", { class: "tabla" }, [el("thead", {}, [el("tr", {}, ["Tipo de juego", "Veces", "Aciertos"].map(function (t) { return el("th", { texto: t }); }))])]);
      var tb = el("tbody");
      Object.keys(porTipo).forEach(function (k) { var t = porTipo[k]; tb.appendChild(el("tr", {}, [el("td", { texto: TIPOS[k] || k }), el("td", { texto: String(t.n) }), el("td", { texto: t.tot ? Math.round(t.ok * 100 / t.tot) + " %" : "–" })])); });
      tabla.appendChild(tb); prog.appendChild(tabla);
    } else prog.appendChild(el("p", { class: "suave", texto: "Cuando el alumno termine actividades con su código, aquí verás su avance." }));
    raiz.appendChild(prog);
    raiz.appendChild(tarjetaMetas(c, a, regs));
    raiz.appendChild(tarjetaLectura(c, a));
    var tareas = el("div", { class: "tarjeta" }, [el("h2", { texto: "📌 Tareas asignadas" })]);
    var actuales = lista(p.tareas).sort(function (x, y) { return y.t - x.t; });
    if (!actuales.length) tareas.appendChild(el("p", { class: "suave", texto: "No tiene tareas. Las que asignes le aparecen arriba en su página de Actividades." }));
    var ul = el("ul", { class: "lista-tareas" });
    actuales.forEach(function (t) {
      var hecha = regs.some(function (x) { return x.a === t.a && x.t > t.t; });
      ul.appendChild(el("li", {}, [(hecha ? "✅ " : "⏳ ") + ((ACT[t.a] || {}).t || t.ti || t.a) + " · " + (MODOS[t.m] || "") + " ",
        el("button", { type: "button", class: "boton sec chico", onclick: function () { N.panel.quitarTarea(c, t._k).then(function () { delete p.tareas[t._k]; vistaAlumno(c); }); } }, ["Quitar"])]));
    });
    tareas.appendChild(ul);
    var selAct = selectorActividad(a.nivel);
    var selModo = el("select", { "aria-label": "Dónde" }, Object.keys(MODOS).map(function (m) { return el("option", { value: m, texto: MODOS[m] }); }));
    selAct.addEventListener("change", function () { if (selAct.value.indexOf("misiones:") === 0) selModo.value = "familia"; });
    tareas.appendChild(el("div", { class: "fila asignar" }, [selAct, selModo, el("button", { type: "button", class: "boton", onclick: function () {
      if (!selAct.value) return;
      N.panel.asignar(c, selAct.value, selModo.value, extraTarea(selAct.value)).then(function () { return N.panel.perfiles(); }).then(function (pp) { datos.perfiles = pp; vistaAlumno(c); msg("Tarea asignada."); });
    } }, ["Asignar"])]));
    raiz.appendChild(tareas);
    var obs = el("div", { class: "tarjeta" }, [el("h2", { texto: "🗒️ Observaciones" }), el("p", { class: "suave", texto: "Tu bitácora de cómo va: logros, dificultades y acuerdos con la familia." })]);
    var txt = el("textarea", { rows: "3", maxlength: "1000", "aria-label": "Nueva observación" });
    var tipoObs = el("select", { "aria-label": "Tipo de observación" }, Object.keys(TIPOS_OBS).map(function (k) { return el("option", { value: k, texto: TIPOS_OBS[k] }); }));
    obs.appendChild(tipoObs);
    obs.appendChild(txt);
    obs.appendChild(el("button", { type: "button", class: "boton", onclick: function () {
      var v = txt.value.trim(); if (!v) return;
      N.panel.observar(c, v, tipoObs.value).then(function () { return N.panel.alumnos(); }).then(function (aa) { datos.alumnos = aa; vistaAlumno(c); });
    } }, ["Guardar observación"]));
    lista(a.obs).sort(function (x, y) { return y.t - x.t; }).forEach(function (o) {
      obs.appendChild(el("div", { class: "obs" + (o.k ? " obs-" + o.k : "") }, [el("small", { class: "suave", texto: (TIPOS_OBS[o.k || ""] || "") + " · " + fechaHora(o.t) }), el("p", { texto: o.x }),
        dosToques(el("button", { type: "button", class: "boton sec chico" }, ["Borrar"]), "¿Seguro?", function () { N.panel.borrarObservacion(c, o._k).then(function () { delete a.obs[o._k]; vistaAlumno(c); }); })]));
    });
    raiz.appendChild(obs);
    if (regs.length) {
      var hist = el("div", { class: "tarjeta" }, [el("h2", { texto: "🕑 Últimas actividades" })]);
      var t2 = el("table", { class: "tabla" }, [el("thead", {}, [el("tr", {}, ["Fecha", "Actividad", "Dónde", "Aciertos", "Estrellas"].map(function (t) { return el("th", { texto: t }); }))])]);
      var tb2 = el("tbody");
      regs.slice(0, 30).forEach(function (x) {
        tb2.appendChild(el("tr", {}, [el("td", { texto: fechaHora(x.t) }), el("td", { texto: (ACT[x.a] || {}).t || x.a }), el("td", { texto: MODOS[x.m] || "" }), el("td", { texto: x.ok + "/" + x.tot }), el("td", { texto: "★".repeat(x.s || 0) })]));
      });
      t2.appendChild(tb2); hist.appendChild(el("div", { class: "tabla-scroll" }, [t2])); raiz.appendChild(hist);
    }
    raiz.appendChild(el("div", { class: "tarjeta lavanda" }, [el("h2", { texto: "📝 Calificaciones" }), el("p", { texto: "Este apartado se agregará más adelante." })]));
  }

  /* ---------- plan de lectura (literal → inferencial → crítico) ---------- */
  function tarjetaLectura(c, a) {
    var L = a.lectura || {}, niveles = LEER.niveles, actual = L.n || "";
    var idx = niveles.findIndex(function (n) { return n.id === actual; });
    var box = el("div", { class: "tarjeta plan-lectura" }, [el("h2", { texto: "📖 Plan de lectura" }),
      el("p", { class: "suave", texto: "Marca el escalón que está trabajando. Primero se domina lo literal, luego lo inferencial y al final lo crítico. Compáralo con su propio punto de partida, no con el grupo." })]);
    var form = el("div", { class: "formulario lectura-form", hidden: true });
    var escalera = el("div", { class: "escalera-panel", role: "group", "aria-label": "Escalón de lectura" });
    niveles.forEach(function (n, k) {
      escalera.appendChild(el("button", { type: "button", class: "escalon" + (k < idx ? " logrado" : "") + (k === idx ? " actual" : ""), "aria-pressed": String(k === idx), onclick: function () { abreForm(n); } }, [
        el("span", { "aria-hidden": "true", texto: k < idx ? "✅" : n.emoji }), el("strong", { texto: n.titulo }), el("small", { texto: n.lema })]));
    });
    box.appendChild(escalera);
    function abreForm(n) {
      form.innerHTML = ""; form.hidden = false;
      var sels = LEER.aspectos.map(function (asp) {
        return el("select", { "aria-label": asp }, [el("option", { value: "", texto: "–" })].concat(LEER.escala.slice().reverse().map(function (e) { return el("option", { value: e[0], texto: e[0] + " · " + e[1] }); })));
      });
      var nota = el("textarea", { rows: "2", maxlength: "400", placeholder: "Ej. Encontró los personajes sin ayuda; le costó decir por qué pasó." });
      form.appendChild(el("h3", { texto: n.emoji + " Registrar: escalón " + n.titulo.toLowerCase() }));
      form.appendChild(el("p", { class: "suave", texto: "Preguntas para comprobarlo con cualquier texto: " + n.preguntas.join(" ") }));
      form.appendChild(el("details", {}, [el("summary", { texto: "📏 Lectura en voz alta (opcional, de 1 a 3)" }),
        el("div", { class: "rubrica-mini" }, LEER.aspectos.map(function (asp, k) { return el("label", {}, [asp, sels[k]]); }))]));
      form.appendChild(el("label", { texto: "Nota (opcional)" })); form.appendChild(nota);
      form.appendChild(el("div", { class: "botones" }, [
        el("button", { type: "button", class: "boton", onclick: function () {
          var reg = { n: n.id, t: Date.now() }, r = sels.map(function (s) { return parseInt(s.value, 10) || 0; });
          if (r.some(Boolean)) reg.r = r;
          if (nota.value.trim()) reg.x = nota.value.trim();
          N.panel.nivelLectura(c, reg).then(function () { return N.panel.alumnos(); }).then(function (aa) { datos.alumnos = aa; vistaAlumno(c); msg("Escalón guardado."); })
            .catch(function () { msg("No se pudo guardar. Revisa tu conexión.", true); });
        } }, ["Guardar"]),
        el("button", { type: "button", class: "boton sec", onclick: function () { form.hidden = true; } }, ["Cancelar"])]));
      form.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    box.appendChild(form);
    if (idx < 0) {
      box.appendChild(el("p", { texto: "Todavía no registras su escalón. Lean juntos un texto corto, hazle las preguntas de cada escalón y toca hasta dónde llegó sin ayuda." }));
    } else {
      var n = niveles[idx], hechas = L.hechas || {};
      var acts = LEER.actividades.map(function (x, i) { x.i = i; return x; }).filter(function (x) { return x.n === n.id; });
      var sig = acts.find(function (x) { return !hechas[x.i]; });
      var sug = el("div", { class: "sugerencia" }, [el("h3", { texto: "💡 Siguiente actividad sugerida" })]);
      if (sig) {
        sug.appendChild(el("p", {}, [el("strong", { texto: sig.e + " " + sig.t + ". " }), sig.q]));
        sug.appendChild(el("p", { class: "suave", texto: "🧩 " + sig.aj }));
        sug.appendChild(el("div", { class: "botones" }, [
          el("button", { type: "button", class: "boton chico", onclick: function () { N.panel.actividadLectura(c, sig.i, true).then(function () { L.hechas = L.hechas || {}; L.hechas[sig.i] = Date.now(); a.lectura = L; vistaAlumno(c); }); } }, ["✔ Ya la hicimos"]),
          el("a", { class: "boton sec chico", href: "leer.html", target: "_blank", texto: "Ver los pasos" })]));
      } else {
        sug.appendChild(el("p", { texto: "Ya hicieron todas las actividades de este escalón. Cuando lo domine sin ayuda, márcale el siguiente." }));
      }
      var hechasLista = acts.filter(function (x) { return hechas[x.i]; });
      if (hechasLista.length) sug.appendChild(el("p", { class: "suave" }, ["Ya hechas: " + hechasLista.map(function (x) { return x.t; }).join(", ") + " ",
        el("button", { type: "button", class: "enlace", onclick: function () { Promise.all(hechasLista.map(function (x) { return N.panel.actividadLectura(c, x.i, false); })).then(function () { L.hechas = {}; vistaAlumno(c); }); } }, ["(volver a empezar)"])]));
      box.appendChild(sug);
      var js = LEER.juegos.filter(function (j) { return !a.nivel || j.n === a.nivel || j.n === "todos"; });
      if (js.length) {
        var lj = el("ul", { class: "juegos-lectura" });
        js.forEach(function (j) {
          lj.appendChild(el("li", {}, [j.t.replace(/^Leo y comprendo: /, "") + " ", el("button", { type: "button", class: "boton sec chico", onclick: function () {
            var b = this;
            N.panel.asignar(c, j.id, "solo").then(function () { return N.panel.perfiles(); }).then(function (pp) { datos.perfiles = pp; b.textContent = "✔ Asignado"; b.disabled = true; });
          } }, ["Asignar"])]));
        });
        box.appendChild(el("h3", { texto: "🎮 Juegos de los tres escalones" }));
        box.appendChild(el("p", { class: "suave", texto: "Cada juego trae un texto corto con preguntas literales, inferenciales y de opinión, en ese orden." }));
        box.appendChild(lj);
      }
    }
    var hist = lista(L.h).sort(function (x, y) { return y.t - x.t; });
    if (hist.length) {
      var primero = hist[hist.length - 1], nv = function (id) { var x = niveles.find(function (n) { return n.id === id; }); return x ? x.emoji + " " + x.titulo : id; };
      box.appendChild(el("h3", { texto: "🕑 Cómo ha avanzado" }));
      if (hist.length > 1) box.appendChild(el("p", { texto: "Empezó en " + nv(primero.n) + " (" + fecha(primero.t) + ") y ahora está en " + nv(hist[0].n) + "." }));
      var ul = el("ul", { class: "hist-lectura" });
      hist.forEach(function (h) {
        var suma = (h.r || []).reduce(function (s, v) { return s + v; }, 0), cuantos = (h.r || []).filter(Boolean).length;
        ul.appendChild(el("li", {}, [el("strong", { texto: fecha(h.t) + " · " + nv(h.n) }),
          cuantos ? el("span", { class: "pastilla", title: LEER.aspectos.map(function (asp, k) { return asp + ": " + ((h.r || [])[k] || "–"); }).join(", "), texto: "Voz alta " + suma + "/" + cuantos * 3 }) : null,
          h.x ? el("p", { class: "suave", texto: h.x }) : null,
          dosToques(el("button", { type: "button", class: "enlace" }, ["Borrar"]), "¿Seguro?", function () { N.panel.borrarRegistroLectura(c, h._k).then(function () { delete L.h[h._k]; vistaAlumno(c); }); })]));
      });
      box.appendChild(ul);
    }
    return box;
  }

  /* ---------- metas ---------- */
  var TIPOS_META = {
    actividades: "Actividades terminadas",
    estrellas: "Estrellas ganadas",
    tres: "Actividades con 3 estrellas",
    familia: "Actividades en familia",
    manual: "Meta libre (la marcas tú)"
  };
  Object.keys(TIPOS).forEach(function (k) { TIPOS_META["tipo:" + k] = "Veces que juega " + TIPOS[k].toLowerCase(); });
  function avanceMeta(m, regs) {
    var d = regs.filter(function (r) { return r.t >= m.t; }), v = 0;
    if (m.k === "manual") return { v: m.h ? 1 : 0, n: 1, ok: !!m.h };
    if (m.k === "actividades") v = d.length;
    else if (m.k === "estrellas") d.forEach(function (r) { v += r.s || 0; });
    else if (m.k === "tres") v = d.filter(function (r) { return r.s === 3; }).length;
    else if (m.k === "familia") v = d.filter(function (r) { return r.m === "familia"; }).length;
    else if (m.k.indexOf("tipo:") === 0) { var t = m.k.slice(5); v = d.filter(function (r) { return (r.a || "").split(":")[0] === t; }).length; }
    var n = m.n || 1, ok = v >= n || !!m.h;
    return { v: Math.min(v, n), n: n, ok: ok };
  }
  function estadoMeta(m, regs) {
    var av = avanceMeta(m, regs), vencida = !av.ok && m.f && Date.now() > m.f + 86400000;
    return { av: av, vencida: vencida };
  }
  /* Lo que se ha visto de una meta. «Sin evidencia» no es «no puede»: solo dice que todavía no se ha visto. */
  var LOGRO = { sin: ["⚪", "Sin evidencia todavía"], apoyo: ["🤝", "Lo hace con apoyo"], solo: ["🌟", "Lo hace solo"] };
  function evidencias(m) { return lista(m.ev).sort(function (x, y) { return x.t - y.t; }); }
  function logroDe(m) { var e = evidencias(m); return LOGRO[e.length ? e[e.length - 1].v : "sin"] || LOGRO.sin; }
  function seguimientoMeta(c, a, m) {
    var evs = evidencias(m);
    var v = el("select", { "aria-label": "Cómo lo hizo" }, ["apoyo", "solo", "sin"].map(function (k) { return el("option", { value: k, texto: LOGRO[k][0] + " " + LOGRO[k][1] }); }));
    var x = el("input", { type: "text", maxlength: "200", placeholder: "Qué viste. Ej. Pidió agua con el tablero", "aria-label": "Qué viste" });
    return el("details", { class: "meta-seg" }, [
      el("summary", { texto: "Punto de partida, apoyos y evidencias (" + evs.length + ")" }),
      el("p", {}, [el("strong", { texto: "Punto de partida: " }), m.b || "sin anotar"]),
      el("p", {}, [el("strong", { texto: "Apoyos acordados: " }), m.ap || "sin anotar"]),
      evs.length ? el("ul", { class: "meta-evs" }, evs.slice().reverse().map(function (e) {
        return el("li", {}, [el("span", {}, [el("strong", { texto: (LOGRO[e.v] || LOGRO.sin).join(" ") }), " · " + fecha(e.t) + (e.x ? ": " + e.x : "")]),
          dosToques(el("button", { type: "button", class: "boton sec chico", "aria-label": "Quitar evidencia del " + fecha(e.t) }, ["Quitar"]), "¿Seguro?", function () {
            N.panel.quitarEvidencia(c, m._k, e._k).then(function () { delete a.metas[m._k].ev[e._k]; vistaAlumno(c); }).catch(sinRed);
          })]);
      })) : null,
      el("div", { class: "formulario" }, [el("label", { texto: "Anotar una evidencia" }), v, x,
        el("button", { type: "button", class: "boton sec chico", onclick: function () {
          var e = { v: v.value, t: Date.now() }; if (x.value.trim()) e.x = x.value.trim();
          N.panel.evidenciaMeta(c, m._k, e).then(function () { return N.panel.alumnos(); }).then(function (aa) { datos.alumnos = aa; vistaAlumno(c); msg("Evidencia guardada."); }).catch(sinRed);
        } }, ["Guardar evidencia"])])
    ]);
  }
  function sinRed() { msg("No se pudo guardar. Revisa tu conexión.", true); }
  function tarjetaMetas(c, a, regs) {
    var box = el("div", { class: "tarjeta" }, [el("h2", { texto: "🎯 Metas" }),
      el("p", { class: "suave", texto: "Ponle objetivos a tu alumno. Las que dependen de sus actividades se marcan solas cuando las cumple; las metas libres las marcas tú." })]);
    var metas = lista(a.metas).sort(function (x, y) { return y.t - x.t; });
    metas.forEach(function (m) {
      var e = estadoMeta(m, regs), av = e.av, pct = Math.round(av.v * 100 / av.n);
      box.appendChild(el("div", { class: "meta" + (av.ok ? " cumplida" : "") + (e.vencida ? " vencida" : "") }, [
        el("div", { class: "fila" }, [
          el("strong", { texto: (av.ok ? "✅ " : e.vencida ? "⌛ " : "🎯 ") + m.x }),
          el("span", { class: "pastilla", texto: m.k === "manual" ? (av.ok ? "Cumplida" : "Pendiente") : av.v + " de " + av.n })
        ]),
        m.k !== "manual" ? el("div", { class: "barra-meta", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(av.n), "aria-valuenow": String(av.v) }, [el("span", { style: "width:" + pct + "%" })]) : null,
        el("small", { class: "suave", texto: (TIPOS_META[m.k] || "") + " desde el " + fecha(m.t) + (m.f ? " · para el " + fecha(m.f) : "") + (e.vencida ? " · ya pasó la fecha" : "") }),
        el("p", { class: "meta-logro", texto: logroDe(m).join(" ") }),
        seguimientoMeta(c, a, m),
        el("div", { class: "botones" }, [
          m.k === "manual" || !av.ok ? el("button", { type: "button", class: "boton sec chico", onclick: function () {
            var h = m.h ? null : Date.now();
            N.panel.marcarMeta(c, m._k, h).then(function () { if (h) a.metas[m._k].h = h; else delete a.metas[m._k].h; vistaAlumno(c); });
          } }, [m.h ? "Desmarcar" : "Marcar cumplida"]) : null,
          dosToques(el("button", { type: "button", class: "boton sec chico" }, ["Quitar"]), "¿Seguro?", function () {
            N.panel.quitarMeta(c, m._k).then(function () { delete a.metas[m._k]; vistaAlumno(c); });
          })
        ])
      ]));
    });
    if (!metas.length) box.appendChild(el("p", { texto: "Todavía no tiene metas." }));
    var txt = el("input", { type: "text", maxlength: "120", placeholder: "Ej. Practicar lectura 5 veces", "aria-label": "Meta" });
    var tipo = el("select", { "aria-label": "Cómo se mide" }, Object.keys(TIPOS_META).map(function (k) { return el("option", { value: k, texto: TIPOS_META[k] }); }));
    var num = el("input", { type: "number", min: "1", max: "200", value: "5", "aria-label": "Cantidad", class: "num" });
    var limite = el("input", { type: "date", "aria-label": "Fecha límite (opcional)" });
    var base = el("input", { type: "text", maxlength: "200", id: "meta-base", placeholder: "Ej. Señala lo que quiere, sin palabras ni dibujos" });
    var apoyos = el("input", { type: "text", maxlength: "200", id: "meta-apoyos", placeholder: "Ej. Tablero a la mano y 10 segundos de espera" });
    tipo.addEventListener("change", function () { num.disabled = tipo.value === "manual"; });
    box.appendChild(el("div", { class: "formulario meta-nueva" }, [
      el("label", { texto: "Nueva meta" }), txt,
      el("div", { class: "dos" }, [el("div", {}, [el("label", { texto: "¿Cómo se mide?" }), tipo]), el("div", {}, [el("label", { texto: "¿Cuántas?" }), num])]),
      el("label", { for: "meta-base", texto: "Punto de partida: ¿qué hace hoy? (opcional)" }), base,
      el("label", { for: "meta-apoyos", texto: "Apoyos que va a tener (opcional)" }), apoyos,
      el("label", { texto: "Fecha límite (opcional)" }), limite,
      el("small", { class: "suave", texto: "No escribas nombres ni diagnósticos." }),
      el("button", { type: "button", class: "boton", onclick: function () {
        var x = txt.value.trim(); if (!x) { msg("Escribe la meta.", true); return; }
        var meta = { x: x, k: tipo.value, t: Date.now() };
        if (tipo.value !== "manual") meta.n = Math.max(1, Math.min(200, parseInt(num.value, 10) || 1));
        if (base.value.trim()) meta.b = base.value.trim();
        if (apoyos.value.trim()) meta.ap = apoyos.value.trim();
        if (limite.value) meta.f = new Date(limite.value + "T12:00:00").getTime();
        N.panel.ponMeta(c, meta).then(function () { return N.panel.alumnos(); }).then(function (aa) { datos.alumnos = aa; vistaAlumno(c); msg("Meta guardada."); })
          .catch(function () { msg("No se pudo guardar. Revisa tu conexión.", true); });
      } }, ["Agregar meta"])
    ]));
    return box;
  }

  /* ---------- reporte para la familia ---------- */
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  function periodoReporte(v, c) {
    var d = new Date(), a = datos.alumnos[c] || {};
    if (v === "mes") return { desde: new Date(d.getFullYear(), d.getMonth(), 1).getTime(), hasta: Date.now(), nombre: MESES[d.getMonth()] + " de " + d.getFullYear() };
    if (v === "pasado") {
      var i = new Date(d.getFullYear(), d.getMonth() - 1, 1);
      return { desde: i.getTime(), hasta: new Date(d.getFullYear(), d.getMonth(), 1).getTime() - 1, nombre: MESES[i.getMonth()] + " de " + i.getFullYear() };
    }
    var dias = parseInt(v, 10);
    return { desde: dias ? Date.now() - dias * 86400000 : (a.creado || 0), hasta: Date.now(), nombre: "" };
  }
  /* Las mismas insignias que gana el alumno en su celular (juegos.js), calculadas con lo que llegó a la nube. */
  var INSIGNIAS_R = [
    ["primera", "🌱", "Primera flor"], ["cinco", "🌷", "Jardín creciendo"], ["veinte", "🌳", "Gran jardín"], ["perfecto", "⭐", "Tres estrellas"],
    ["racha3", "🔥", "Tres días de juego"], ["familia", "🏡", "Equipo familiar"], ["explorador", "🧭", "Explorador"], ["persistente", "💪", "No me rindo"]
  ];
  function insigniasHasta(regs, hasta) {
    var r = regs.filter(function (x) { return x.t <= hasta; }).sort(function (x, y) { return x.t - y.t; });
    var g = {}, tipos = {}, mejor = {}, dias = {}, n = 0;
    function dia(t) { var d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
    r.forEach(function (x) {
      n++; var tipo = (x.a || "").split(":")[0];
      function gana(k) { if (!g[k]) g[k] = x.t; }
      gana("primera");
      if (n >= 5) gana("cinco");
      if (n >= 20) gana("veinte");
      if (x.s === 3) gana("perfecto");
      if (tipo === "misiones") gana("familia");
      tipos[tipo] = 1; if (Object.keys(tipos).length >= 5) gana("explorador");
      if (mejor[x.a] && (x.s || 0) > mejor[x.a]) gana("persistente");
      mejor[x.a] = Math.max(mejor[x.a] || 0, x.s || 0);
      dias[dia(x.t)] = 1;
      if (Object.keys(dias).length >= 3) gana("racha3");
    });
    return g;
  }
  function datosReporte(c, o) {
    var a = datos.alumnos[c] || {}, p = datos.perfiles[c] || {}, per = periodoReporte(o.periodo, c);
    var todos = registros(c), regs = todos.filter(function (r) { return r.t >= per.desde && r.t <= per.hasta; }), r = resumen(regs);
    var dias = {}; regs.forEach(function (x) { dias[new Date(x.t).toDateString()] = 1; });
    var ins = insigniasHasta(todos, per.hasta);
    return { a: a, p: p, per: per, todos: todos, regs: regs, r: r, dias: Object.keys(dias).length, ins: ins,
             nuevas: INSIGNIAS_R.filter(function (i) { return ins[i[0]] && ins[i[0]] >= per.desde; }),
             flores: todos.filter(function (x) { return x.t <= per.hasta; }).length, nombre: o.nombre || "Código " + c };
  }
  function jardinHTML(regs) {
    var flores = ["🌷", "🌻", "🌼", "🌸", "🌹", "🪻", "💐", "🌺"];
    return regs.slice().sort(function (x, y) { return x.t - y.t; }).slice(-60).map(function (h, k) { return h.s === 3 ? flores[k % flores.length] : h.s === 2 ? "🌱" : "🌿"; }).join("");
  }
  function textoWhatsApp(c, o) {
    var d = datosReporte(c, o), L = [];
    L.push("🌷 *Todos Florecemos*" + (d.per.nombre ? " · Reporte de " + d.per.nombre : ""));
    L.push("");
    L.push("*" + d.nombre + "*");
    if (d.regs.length) {
      L.push("✅ " + d.r.n + (d.r.n === 1 ? " actividad en " : " actividades en ") + d.dias + (d.dias === 1 ? " día" : " días") + (d.r.pct != null ? ", con " + d.r.pct + "% de aciertos" : "") + ".");
      L.push("🌷 Su jardín ya tiene " + d.flores + (d.flores === 1 ? " flor." : " flores."));
    } else L.push("Este periodo no hay actividades registradas con su código.");
    if (d.nuevas.length) L.push("🏅 Insignias nuevas: " + d.nuevas.map(function (i) { return i[1] + " " + i[2]; }).join(", ") + ".");
    if (o.lectura && d.a.lectura && d.a.lectura.n) { var nv = LEER.niveles.find(function (x) { return x.id === d.a.lectura.n; }); if (nv) L.push("📖 En lectura trabaja el escalón " + nv.titulo.toLowerCase() + ": " + nv.lema.toLowerCase() + "."); }
    if (o.comentario) { L.push(""); L.push("💬 " + o.comentario); }
    L.push("");
    L.push("Para practicar en casa: " + location.origin + location.pathname.replace(/panel\.html$/, "actividades.html") + " con el código " + c + ".");
    L.push("Para ver su avance: " + location.origin + location.pathname.replace(/panel\.html$/, "control-parental.html") + " con el mismo código.");
    if (window.TF_DOCENTE) L.push("Maestra " + window.TF_DOCENTE);
    return L.join("\n");
  }
  var LEER = window.TF_LEER || { niveles: [], actividades: [], juegos: [], aspectos: [], escala: [] };
  function vistaReporte(c) {
    var a = datos.alumnos[c];
    if (!a) { location.hash = "#alumnos"; return; }
    raiz.innerHTML = ""; raiz.appendChild(barra(""));
    raiz.appendChild(el("p", {}, [el("a", { href: "#alumno/" + c, texto: "← Volver al alumno" })]));
    raiz.appendChild(el("h1", { texto: "📄 Reporte para la familia" }));
    raiz.appendChild(el("p", { texto: "Arma el reporte del mes con su avance, su jardín y sus insignias. Puedes imprimirlo, guardarlo en PDF o mandar un resumen por WhatsApp. No incluye su contexto ni tus observaciones." }));
    var nom = el("input", { type: "text", maxlength: "80", value: nombres()[c] || datos.alumnos[c].ap || "", placeholder: "Si lo dejas vacío, sale su código" });
    var per = el("select", {}, [["mes", "Este mes"], ["pasado", "El mes pasado"], ["30", "Últimos 30 días"], ["90", "Últimos 3 meses"], ["0", "Desde que empezó"]].map(function (o) { return el("option", { value: o[0], texto: o[1] }); }));
    var com = el("textarea", { rows: "4", maxlength: "1200", placeholder: "Ej. Este mes avanzó mucho en contar hasta 10. En casa le ayuda jugar a la tiendita." });
    var conMetas = el("input", { type: "checkbox", checked: true, id: "r-metas" });
    var conLista = el("input", { type: "checkbox", checked: true, id: "r-lista" });
    var conLectura = el("input", { type: "checkbox", checked: true, id: "r-lectura" });
    function opciones() { return { nombre: nom.value.trim(), periodo: per.value, comentario: com.value.trim(), metas: conMetas.checked, lista: conLista.checked, lectura: conLectura.checked }; }
    var vista = el("pre", { class: "whats-vista", "aria-live": "polite" });
    function pintaWhats() { vista.textContent = textoWhatsApp(c, opciones()); }
    [nom, per, com, conLectura].forEach(function (x) { x.addEventListener("input", pintaWhats); x.addEventListener("change", pintaWhats); });
    raiz.appendChild(el("div", { class: "tarjeta formulario" }, [
      el("label", { texto: "Nombre que aparece en la hoja" }), nom,
      el("small", { class: "suave", texto: "El nombre no se guarda en internet; solo se imprime o va en tu mensaje." }),
      el("label", { texto: "Periodo" }), per,
      el("label", { texto: "Mensaje para la familia" }), com,
      el("p", {}, [conMetas, el("label", { for: "r-metas", class: "en-linea", texto: " Incluir metas" })]),
      el("p", {}, [conLista, el("label", { for: "r-lista", class: "en-linea", texto: " Incluir lista de actividades" })]),
      el("p", {}, [conLectura, el("label", { for: "r-lectura", class: "en-linea", texto: " Incluir su escalón de lectura" })]),
      el("div", { class: "botones" }, [
        el("button", { type: "button", class: "boton", onclick: function () { abrirReporte([c], opciones()); } }, ["🖨️ Ver e imprimir"]),
        el("button", { type: "button", class: "boton whats", onclick: function () { window.open("https://wa.me/?text=" + encodeURIComponent(textoWhatsApp(c, opciones())), "_blank", "noopener"); } }, ["📲 Mandar por WhatsApp"]),
        el("button", { type: "button", class: "boton sec", onclick: function () {
          var t = textoWhatsApp(c, opciones());
          (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { msg("Mensaje copiado."); }, function () { msg("No se pudo copiar. Selecciona el texto de abajo.", true); });
        } }, ["📋 Copiar mensaje"])
      ]),
      el("small", { class: "suave", texto: "WhatsApp se abre para que elijas a quién mandarlo. Así se verá el mensaje:" }), vista
    ]));
    pintaWhats();
  }
  /* Reportes de todo un grupo en una sola hoja (una página por alumno). */
  function vistaReportesGrupo() {
    raiz.innerHTML = ""; raiz.appendChild(barra("#reportes"));
    raiz.appendChild(el("h1", { texto: "📄 Reportes del mes" }));
    raiz.appendChild(el("p", { texto: "Saca de una vez el reporte de cada alumno de un grupo, una hoja por alumno, para imprimir o guardar en PDF. Para WhatsApp, entra a cada alumno." }));
    var grupos = {}; Object.keys(datos.alumnos).forEach(function (c) { grupos[datos.alumnos[c].grupo || "Sin grupo"] = 1; });
    var g = el("select", {}, Object.keys(grupos).sort().map(function (x) { return el("option", { value: x, texto: x }); }));
    var per = el("select", {}, [["mes", "Este mes"], ["pasado", "El mes pasado"]].map(function (o) { return el("option", { value: o[0], texto: o[1] }); }));
    var com = el("textarea", { rows: "3", maxlength: "600", placeholder: "Mensaje para todas las familias (opcional)" });
    raiz.appendChild(el("div", { class: "tarjeta formulario" }, [el("label", { texto: "Grupo" }), g, el("label", { texto: "Periodo" }), per, el("label", { texto: "Mensaje" }), com,
      el("button", { type: "button", class: "boton", onclick: function () {
        var cs = Object.keys(datos.alumnos).filter(function (c) { return (datos.alumnos[c].grupo || "Sin grupo") === g.value; });
        if (!cs.length) { msg("Ese grupo no tiene alumnos.", true); return; }
        var nm = nombres();
        abrirReporte(cs.sort(function (x, y) { return (nm[x] || x).localeCompare(nm[y] || y); }), { periodo: per.value, comentario: com.value.trim(), metas: true, lista: false, lectura: true, nombres: nm });
      } }, ["🖨️ Ver e imprimir"])]));
  }
  function hojaReporte(c, o) {
    var d = datosReporte(c, Object.assign({}, o, { nombre: o.nombre || (o.nombres && (o.nombres[c] || (datos.alumnos[c] || {}).ap)) || "" }));
    var a = d.a, p = d.p, regs = d.regs, r = d.r;
    var porModo = {}, porTipo = {}, mejores = {};
    regs.forEach(function (x) {
      porModo[x.m] = (porModo[x.m] || 0) + 1;
      var k = (x.a || "").split(":")[0]; porTipo[k] = porTipo[k] || { n: 0, ok: 0, tot: 0 };
      porTipo[k].n++; porTipo[k].ok += x.ok || 0; porTipo[k].tot += x.tot || 0;
      var m = mejores[x.a] || { n: 0, s: 0 }; m.n++; m.s = Math.max(m.s, x.s || 0); mejores[x.a] = m;
    });
    var h = [];
    h.push('<header><div class="logo">🌷 Todos Florecemos</div><h1>Reporte de avance' + (d.per.nombre ? "<small>" + esc(d.per.nombre) + "</small>" : "") + "</h1></header>");
    h.push('<section class="alumno"><span class="emoji">' + esc(p.e || a.e || "🌱") + '</span><div><strong>' + esc(d.nombre) + "</strong><br>" +
      esc([NIVELES[a.nivel], a.grupo].filter(Boolean).join(" · ")) + "<br>Periodo: " + esc(d.per.desde ? fecha(d.per.desde) : "inicio") + " al " + esc(fecha(d.per.hasta)) +
      (window.TF_DOCENTE ? "<br>Maestra: " + esc(window.TF_DOCENTE) : "") + "</div></section>");
    if (!regs.length) h.push('<p class="nota">En este periodo no hay actividades registradas con su código.</p>');
    else {
      h.push('<div class="stats"><div class="rosa"><b>' + r.n + '</b>actividades</div><div class="menta"><b>' + (r.pct != null ? r.pct + "%" : "–") +
        '</b>de aciertos</div><div class="amarillo"><b>' + r.est + '</b>estrellas en promedio (de 3)</div><div class="cielo"><b>' + d.dias + "</b>días que practicó</div></div>");
    }
    h.push('<h2>Su jardín</h2><p class="jardin-r" aria-label="' + d.flores + ' flores">' + (jardinHTML(d.todos.filter(function (x) { return x.t <= d.per.hasta; })) || "🌰") +
      '</p><p class="suave">Cada actividad terminada es una flor: 🌷 con 3 estrellas, 🌱 con 2 y 🌿 con 1. Lleva ' + d.flores + (d.flores === 1 ? " flor" : " flores") + " en total.</p>");
    h.push('<h2>Insignias</h2><div class="ins">' + INSIGNIAS_R.map(function (i) {
      var t = d.ins[i[0]], nueva = t && t >= d.per.desde;
      return '<div class="' + (t ? (nueva ? "nueva" : "") : "apagada") + '"><span>' + (t ? i[1] : "🔒") + "</span>" + esc(i[2]) + (nueva ? "<em>¡nueva!</em>" : "") + "</div>";
    }).join("") + "</div>");
    if (o.lectura && a.lectura && a.lectura.n) {
      var nv = LEER.niveles.find(function (x) { return x.id === a.lectura.n; });
      if (nv) h.push("<h2>Lectura</h2><p>Está trabajando el escalón <b>" + esc(nv.emoji + " " + nv.titulo) + "</b>: " + esc(nv.lema.toLowerCase()) +
        '. En casa pueden leer algo juntos y preguntarle: <i>' + esc(nv.preguntas.slice(0, 2).join(" ")) + "</i></p>");
    }
    if (regs.length) {
      h.push("<h2>Dónde practicó</h2><p>" + Object.keys(MODOS).map(function (m) { return esc(MODOS[m]) + ": <b>" + (porModo[m] || 0) + "</b>"; }).join(" &nbsp;·&nbsp; ") + "</p>");
      h.push("<h2>Qué practicó</h2><table><tr><th>Tipo de actividad</th><th>Veces</th><th>Aciertos</th></tr>" + Object.keys(porTipo).map(function (k) {
        var t = porTipo[k]; return "<tr><td>" + esc(TIPOS[k] || k) + "</td><td>" + t.n + "</td><td>" + (t.tot && k !== "misiones" ? Math.round(t.ok * 100 / t.tot) + "%" : "–") + "</td></tr>";
      }).join("") + "</table>");
      if (o.lista) {
        var ids = Object.keys(mejores).sort(function (x, y) { return mejores[y].n - mejores[x].n; }).slice(0, 24);
        h.push('<h2>Actividades que hizo</h2><ul class="cols">' + ids.map(function (id) {
          return "<li>" + esc(((ACT[id] || {}).t || id).replace(/ \(tuyo\)$/, "")) + ' <span class="est">' + "★".repeat(mejores[id].s) + "☆".repeat(3 - mejores[id].s) + "</span>" + (mejores[id].n > 1 ? " ×" + mejores[id].n : "") + "</li>";
        }).join("") + "</ul>");
      }
    }
    if (o.metas) {
      var metas = lista(a.metas).sort(function (x, y) { return x.t - y.t; });
      if (metas.length) h.push("<h2>Metas</h2><ul>" + metas.map(function (m) {
        var av = avanceMeta(m, d.todos);
        return "<li>" + (av.ok ? "✅ " : "🎯 ") + esc(m.x) + (m.k !== "manual" ? " <small>(" + av.v + " de " + av.n + ")</small>" : "") + (av.ok ? " <b>¡Lograda!</b>" : " <small>en proceso</small>") + (evidencias(m).length ? " " + logroDe(m).join(" ") : "") + "</li>";
      }).join("") + "</ul>");
    }
    if (o.comentario) h.push('<h2>Mensaje de la maestra</h2><p class="nota">' + esc(o.comentario).replace(/\n/g, "<br>") + "</p>");
    h.push('<h2>Para apoyar en casa</h2><p>Entren a <b>' + esc(location.host + location.pathname.replace(/panel\.html$/, "actividades.html")) + '</b>, escriban el código <b>' + c +
      '</b> y elijan la pestaña «Con mi familia». Las misiones están pensadas para hacerse juntos en 15 minutos.</p>');
    h.push('<div class="firmas"><div>Maestra</div><div>Mamá, papá o tutor</div></div>');
    return '<article class="hoja">' + h.join("") + "</article>";
  }
  function abrirReporte(cs, o) {
    var v = window.open("", "_blank");
    if (!v) { msg("Permite las ventanas emergentes para ver el reporte.", true); return; }
    var css = "body{font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#3a3150;max-width:780px;margin:0 auto;padding:18px;font-size:14px}" +
      "header{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #e8dcff;padding-bottom:6px}.logo{font-weight:800;color:#8f66e0}h1{font-size:22px;margin:0;text-align:right}h1 small{display:block;font-size:14px;color:#6b48b8}" +
      "h2{font-size:16px;margin:14px 0 6px;color:#6b48b8}.alumno{display:flex;gap:12px;align-items:center;margin:12px 0}.alumno .emoji{font-size:44px}" +
      ".stats{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.stats div{border-radius:12px;padding:8px;text-align:center;font-size:12px}.stats b{display:block;font-size:24px}" +
      ".rosa{background:#ffd9e4}.menta{background:#d2f4e4}.amarillo{background:#fff3bf}.cielo{background:#d8eeff}" +
      ".jardin-r{font-size:22px;line-height:1.3;letter-spacing:2px;background:linear-gradient(#fffaf0,#e6f7d9);border-radius:12px;padding:8px;margin:0}.suave{color:#7a7090;font-size:12px}" +
      ".ins{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.ins div{border:2px solid #e8dcff;border-radius:12px;padding:6px;text-align:center;font-size:11px;font-weight:700}.ins span{display:block;font-size:24px}" +
      ".ins .apagada{opacity:.4}.ins .nueva{border-color:#f2b705;background:#fff8d6}.ins em{display:block;color:#b07d00;font-style:normal}" +
      "table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:4px 6px;border-bottom:1px solid #eee}th{background:#f6f0ff}" +
      ".cols{columns:2;padding-left:18px}.cols li{break-inside:avoid}.est{color:#c99a06}.nota{background:#fff4f7;border-radius:12px;padding:10px}" +
      ".firmas{display:flex;gap:40px;margin-top:40px}.firmas div{flex:1;border-top:1px solid #3a3150;text-align:center;padding-top:4px;font-size:12px}" +
      ".hoja+.hoja{break-before:page;margin-top:40px}" +
      ".barra{position:sticky;top:0;background:#fff;padding:8px 0;text-align:right}.barra button{font:inherit;font-weight:700;background:#8f66e0;color:#fff;border:0;border-radius:999px;padding:8px 16px}" +
      "@media print{.barra{display:none}body{padding:0}.hoja+.hoja{margin-top:0}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}";
    var titulo = cs.length === 1 ? "Reporte " + (o.nombre || cs[0]) : "Reportes del grupo";
    v.document.write('<!DOCTYPE html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(titulo) + "</title><style>" + css +
      '</style><div class="barra"><button onclick="print()">🖨️ Imprimir o guardar en PDF</button></div>' + cs.map(function (c) { return hojaReporte(c, o); }).join("") + "</html>");
    v.document.close();
  }

  /* ---------- juegos de la maestra (generador de trivias) ---------- */
  var misJuegos = {};
  function registraJuegos(j) {
    Object.keys(ACT).forEach(function (k) { if (ACT[k].maestra) delete ACT[k]; });
    Object.keys(j || {}).forEach(function (id) { var x = j[id]; if (x && x.titulo) ACT["trivia:" + id] = { t: x.titulo + " (tuyo)", n: x.nivel || "todos", k: "trivia", maestra: true }; });
  }
  function vistaJuegos() {
    raiz.innerHTML = ""; raiz.appendChild(barra("#juegos"));
    raiz.appendChild(el("h1", { texto: "✏️ Mis juegos" }));
    raiz.appendChild(el("p", { texto: "Crea tus propias trivias. Aparecen en la sección Juegos y en Actividades (marcadas «de tu maestra») y se las puedes asignar como tarea a cualquier alumno." }));
    raiz.appendChild(el("a", { class: "boton", href: "#juego-nuevo", texto: "➕ Nueva trivia" }));
    var ids = Object.keys(misJuegos).sort(function (x, y) { return (misJuegos[y].t || 0) - (misJuegos[x].t || 0); });
    if (!ids.length) raiz.appendChild(el("p", { class: "suave", texto: "Todavía no has creado juegos." }));
    ids.forEach(function (id) {
      var j = misJuegos[id];
      raiz.appendChild(el("div", { class: "tarjeta fila mi-juego" }, [
        el("span", { class: "yo-emoji", "aria-hidden": "true", texto: j.emoji || "✏️" }),
        el("div", {}, [el("strong", { texto: j.titulo }), el("small", { class: "suave", texto: " " + (NIVELES[j.nivel] || "Todos los niveles") + " · " + (j.preguntas || []).length + " preguntas" })]),
        el("div", { class: "botones" }, [
          el("a", { class: "boton sec chico", href: "#juego/" + id, texto: "Editar" }),
          el("a", { class: "boton sec chico", href: "juegos.html#jugar/trivia:" + id + "/solo", target: "_blank", rel: "noopener", texto: "Probar" })
        ])
      ]));
    });
  }
  function vistaEditorJuego(id) {
    var j = id ? misJuegos[id] : null;
    if (id && !j) { location.hash = "#juegos"; return; }
    j = j ? JSON.parse(JSON.stringify(j)) : { tipo: "trivia", titulo: "", nivel: "primaria", emoji: "", lectura: "", preguntas: [{ p: "", o: ["", ""], r: 0 }] };
    raiz.innerHTML = ""; raiz.appendChild(barra("#juegos"));
    raiz.appendChild(el("p", {}, [el("a", { href: "#juegos", texto: "← Mis juegos" })]));
    raiz.appendChild(el("h1", { texto: id ? "Editar trivia" : "Nueva trivia" }));
    var titulo = el("input", { type: "text", maxlength: "60", value: j.titulo, placeholder: "Ej. Los animales de la granja", required: true });
    var nivel = el("select", {}, [el("option", { value: "todos", texto: "Todos los niveles" })].concat(Object.keys(NIVELES).map(function (k) { return el("option", { value: k, selected: j.nivel === k, texto: NIVELES[k] }); })));
    if (j.nivel === "todos") nivel.value = "todos";
    var emoji = el("input", { type: "text", maxlength: "8", value: j.emoji || "", placeholder: "Ej. 🐮", class: "num" });
    var lectura = el("textarea", { rows: "4", maxlength: "1500", placeholder: "Opcional. Si escribes un texto, el alumno lo lee (o lo escucha) antes de contestar." });
    lectura.value = j.lectura || "";
    var cont = el("div");
    function pinta() {
      cont.innerHTML = "";
      j.preguntas.forEach(function (q, i) {
        var caja = el("fieldset", { class: "pregunta-ed" }, [el("legend", { texto: "Pregunta " + (i + 1) })]);
        var pr = el("input", { type: "text", maxlength: "200", value: q.p, placeholder: "¿Qué animal da leche?", "aria-label": "Pregunta " + (i + 1) });
        pr.addEventListener("input", function () { q.p = pr.value; });
        var em = el("input", { type: "text", maxlength: "8", value: q.e || "", placeholder: "🐄", class: "num", "aria-label": "Emoji de la pregunta (opcional)" });
        em.addEventListener("input", function () { q.e = em.value.trim(); });
        caja.appendChild(el("div", { class: "fila" }, [pr, em]));
        caja.appendChild(el("small", { class: "suave", texto: "Escribe las respuestas y marca la correcta. Pueden ser palabras o emojis." }));
        q.o.forEach(function (op, k) {
          var radio = el("input", { type: "radio", name: "r" + i, checked: q.r === k, "aria-label": "Respuesta correcta " + (k + 1) });
          radio.addEventListener("change", function () { q.r = k; });
          var t = el("input", { type: "text", maxlength: "80", value: op, placeholder: "Respuesta " + (k + 1), "aria-label": "Respuesta " + (k + 1) });
          t.addEventListener("input", function () { q.o[k] = t.value; });
          caja.appendChild(el("div", { class: "fila opcion-ed" }, [radio, t, q.o.length > 2 ? el("button", { type: "button", class: "boton sec chico", "aria-label": "Quitar respuesta", onclick: function () {
            q.o.splice(k, 1); if (q.r >= q.o.length) q.r = 0; else if (q.r > k) q.r--; pinta();
          } }, ["✕"]) : null]));
        });
        caja.appendChild(el("div", { class: "botones" }, [
          q.o.length < 4 ? el("button", { type: "button", class: "boton sec chico", onclick: function () { q.o.push(""); pinta(); } }, ["+ Respuesta"]) : null,
          j.preguntas.length > 1 ? el("button", { type: "button", class: "boton sec chico", onclick: function () { j.preguntas.splice(i, 1); pinta(); } }, ["Quitar pregunta"]) : null
        ]));
        cont.appendChild(caja);
      });
      if (j.preguntas.length < 15) cont.appendChild(el("button", { type: "button", class: "boton sec", onclick: function () { j.preguntas.push({ p: "", o: ["", ""], r: 0 }); pinta(); } }, ["+ Agregar pregunta"]));
    }
    pinta();
    var form = el("form", { class: "tarjeta formulario", onsubmit: function (ev) {
      ev.preventDefault();
      var limpio = { tipo: "trivia", titulo: titulo.value.trim(), nivel: nivel.value, t: Date.now(), preguntas: [] };
      if (emoji.value.trim()) limpio.emoji = emoji.value.trim();
      if (lectura.value.trim()) limpio.lectura = lectura.value.trim();
      var error = "";
      j.preguntas.forEach(function (q, i) {
        var ops = q.o.map(function (x) { return x.trim(); }), r = q.r;
        if (!q.p.trim() && ops.every(function (x) { return !x; })) return;
        if (!q.p.trim()) error = error || "Falta el texto de la pregunta " + (i + 1) + ".";
        if (ops.some(function (x) { return !x; })) error = error || "La pregunta " + (i + 1) + " tiene respuestas vacías.";
        var nq = { p: q.p.trim(), o: ops, r: r };
        if (q.e) nq.e = q.e;
        limpio.preguntas.push(nq);
      });
      if (!limpio.titulo) error = "Ponle un título.";
      else if (!limpio.preguntas.length) error = error || "Agrega al menos una pregunta.";
      if (error) { msg(error, true); return; }
      var nid = id || "m-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
      N.panel.guardarJuego(nid, limpio).then(function () {
        misJuegos[nid] = limpio; registraJuegos(misJuegos); msg("Trivia guardada. Ya aparece en Juegos."); location.hash = "#juegos";
      }).catch(function () { msg("No se pudo guardar. Revisa tu conexión.", true); });
    } }, [
      el("label", { texto: "Título" }), titulo,
      el("div", { class: "dos" }, [el("div", {}, [el("label", { texto: "Nivel" }), nivel]), el("div", {}, [el("label", { texto: "Emoji (opcional)" }), emoji])]),
      el("label", { texto: "Lectura (opcional)" }), lectura,
      el("h2", { texto: "Preguntas" }), cont,
      el("div", { class: "botones" }, [
        el("button", { type: "submit", class: "boton" }, ["💾 Guardar"]),
        id ? dosToques(el("button", { type: "button", class: "boton sec peligro" }, ["🗑️ Borrar juego"]), "Toca otra vez para borrarlo", function () {
          N.panel.borrarJuego(id).then(function () { delete misJuegos[id]; registraJuegos(misJuegos); msg("Juego borrado."); location.hash = "#juegos"; });
        }) : null
      ])
    ]);
    raiz.appendChild(form);
  }

  // Mensaje que la familia lee en «Control parental» (perfiles/<C>/fam). Lo ve quien tenga el código.
  function tarjetaMensajeFamilia(c, p) {
    var txt = el("textarea", { rows: "3", maxlength: "500", placeholder: "Ej. Esta semana practicó mucho las sílabas. En casa pueden leer juntos los letreros de la calle." });
    txt.value = (p.fam && p.fam.x) || "";
    var nota = el("small", { class: "suave", texto: p.fam && p.fam.t ? "Publicado el " + fecha(p.fam.t) : "Todavía no hay mensaje." });
    function guarda(x) {
      N.panel.mensajeFamilia(c, x).then(function () {
        datos.perfiles[c] = datos.perfiles[c] || {};
        datos.perfiles[c].fam = x ? { x: x, t: Date.now() } : null;
        nota.textContent = x ? "Publicado el " + fecha(Date.now()) : "Mensaje quitado."; msg(x ? "Mensaje guardado." : "Mensaje quitado.");
      }).catch(function () { msg("No se pudo guardar. Revisa tu internet.", true); });
    }
    return el("div", { class: "tarjeta", "data-privado": "" }, [
      el("h2", { texto: "✉️ Mensaje para la familia" }),
      el("p", { class: "suave", texto: "Sale en «Control parental» cuando la familia escribe el código. No pongas el nombre del alumno ni datos de su diagnóstico." }),
      txt, nota,
      el("div", { class: "botones" }, [
        el("button", { type: "button", class: "boton chico", onclick: function () { guarda(txt.value.trim().slice(0, 500)); } }, ["Guardar mensaje"]),
        el("button", { type: "button", class: "boton sec chico", onclick: function () { txt.value = ""; guarda(""); } }, ["Quitar"])])
    ]);
  }

  function tarjetaAcceso(c, e) {
    var v = window.open("", "_blank");
    if (!v) { msg("Permite las ventanas emergentes para imprimir la tarjeta.", true); return; }
    var url = (location.origin + location.pathname.replace(/panel\.html$/, "actividades.html")).replace(/^https?:\/\//, "");
    var t = '<div class="t"><div>🌷 Todos Florecemos</div><div class="e">' + (e || "🌱") + '</div><div class="c">' + c + "</div><small>Entra a " + url + " y escribe tu código.</small><br><small>Familia: vean su avance en " + url.replace(/actividades\.html$/, "control-parental.html") + "</small></div>";
    v.document.write('<!DOCTYPE html><html lang="es"><meta charset="utf-8"><title>Tarjeta ' + c + '</title><style>body{font-family:system-ui,sans-serif;display:flex;flex-wrap:wrap;gap:12px;padding:12px}.t{width:8.5cm;height:5.4cm;border:2px dashed #b9a6e6;border-radius:16px;padding:12px;box-sizing:border-box;text-align:center;background:#fff4f7}.e{font-size:40px}.c{font-size:30px;font-weight:800;letter-spacing:4px;margin:4px 0}small{color:#555}</style>' + t + t + t + t + "<script>print()<\/script></html>");
    v.document.close();
  }

  /* ---------- alertas ---------- */
  function filaAlerta(c, x, despues) {
    return el("div", { class: "alerta" + (x.v ? " atendida" : "") }, [
      el("span", { class: "alerta-e", "aria-hidden": "true", texto: x.v ? "✅" : "🔴" }),
      el("div", {}, [el("strong", { texto: MOTIVOS[x.m] || x.m }), el("small", { class: "suave", texto: fechaHora(x.t) + (x.v ? " · atendida " + fecha(x.v) : "") })]),
      el("button", { type: "button", class: "boton sec chico", onclick: function () {
        var v = !x.v;
        N.panel.atenderAlerta(c, x._k, v).then(function () { datos.alertas[c][x._k].v = v ? Date.now() : null; if (!v) delete datos.alertas[c][x._k].v; despues(); });
      } }, [x.v ? "Marcar pendiente" : "Ya lo atendí"])
    ]);
  }
  function vistaAlertas() {
    raiz.innerHTML = ""; raiz.appendChild(barra("#alertas"));
    raiz.appendChild(el("h1", { texto: "🔔 Alertas" }));
    raiz.appendChild(el("p", { texto: "Aquí aparece cuando un alumno toca «Necesito ayuda» en su página de Actividades. No llegan notificaciones al celular: revisa esta sección cada vez que abras el panel." }));
    raiz.appendChild(el("button", { type: "button", class: "boton sec chico", onclick: function () { N.panel.alertas().then(function (x) { datos.alertas = x || {}; vistaAlertas(); }); } }, ["🔄 Actualizar"]));
    var todas = [];
    Object.keys(datos.alertas).forEach(function (c) { if (datos.alumnos[c]) alertasDe(c).forEach(function (x) { todas.push([c, x]); }); });
    todas.sort(function (a, b) { return (a[1].v ? 1 : 0) - (b[1].v ? 1 : 0) || b[1].t - a[1].t; });
    if (!todas.length) raiz.appendChild(el("p", { class: "tarjeta", texto: "No hay alertas. 🌷" }));
    var pc = window.TFContexto ? window.TFContexto.pendientes((datos.privado || {}).contexto) : [];
    if (pc.length) raiz.appendChild(el("div", { class: "tarjeta amarillo" }, [el("h2", { texto: "⏰ Plan de la escuela: acciones por vencer" }),
      el("ul", {}, pc.slice(0, 8).map(function (x) { return el("li", { texto: x.p + " · " + (x.dias < 0 ? "vencida hace " + (-x.dias) + " días" : x.dias === 0 ? "vence hoy" : "vence en " + x.dias + " días") }); })),
      el("a", { class: "boton sec chico", href: "#contexto", texto: "Ir al análisis del contexto" })]));
    todas.slice(0, 80).forEach(function (par) {
      var c = par[0], a = datos.alumnos[c], p = datos.perfiles[c] || {};
      raiz.appendChild(el("div", { class: "tarjeta fila alerta-tarjeta" }, [
        el("a", { href: "#alumno/" + c, class: "alerta-quien" }, [el("span", { class: "yo-emoji", "aria-hidden": "true", texto: p.e || a.e || "🌱" }), el("strong", { texto: nombreDe(c) })]),
        filaAlerta(c, par[1], vistaAlertas)
      ]));
    });
    raiz.appendChild(el("div", { class: "tarjeta lavanda" }, [el("h2", { texto: "Cuando llegue una alerta" }), el("ul", {}, [
      el("li", { texto: "Busca al alumno en cuanto puedas y pregúntale en privado cómo está." }),
      el("li", { texto: "Si te cuenta algo que lo pone en riesgo (violencia, abuso, ideas de hacerse daño), sigue el protocolo de tu escuela y avisa a dirección." }),
      el("li", { texto: "Anota lo que hiciste en sus observaciones y marca la alerta como atendida." })])]));
  }

  /* ---------- material ---------- */
  function vistaMaterial() {
    raiz.innerHTML = ""; raiz.appendChild(barra("#material"));
    raiz.appendChild(el("h1", { texto: "📚 Material" }));
    raiz.appendChild(el("p", { texto: "Sube tus propios PDF y elige qué material se ve en la página. Lo que ocultes deja de aparecer para todos, pero no se borra." }));
    var titulo = el("input", { type: "text", maxlength: "80", placeholder: "Ej. Cuadernillo de la letra M" });
    var desc = el("textarea", { rows: "2", maxlength: "300", placeholder: "Para qué sirve, en una o dos frases." });
    var nivel = el("select", {}, [["preescolar", "Preescolar"], ["primaria", "Primaria"], ["secundaria", "Secundaria"], ["familias", "Familias"], ["maestros", "Maestros"], ["todos", "Todos"]].map(function (o) { return el("option", { value: o[0], texto: o[1] }); }));
    var materia = el("input", { type: "text", maxlength: "40", placeholder: "Ej. Lenguaje" });
    var archivo = el("input", { type: "file", accept: "application/pdf" });
    var estado = el("p", { class: "suave", role: "status" });
    raiz.appendChild(el("div", { class: "tarjeta formulario" }, [el("h2", { texto: "⬆️ Subir un PDF" }),
      el("label", { texto: "Título" }), titulo, el("label", { texto: "Descripción" }), desc,
      el("div", { class: "dos" }, [el("div", {}, [el("label", { texto: "Nivel" }), nivel]), el("div", {}, [el("label", { texto: "Materia" }), materia])]),
      el("label", { texto: "Archivo PDF (máximo 2.5 MB)" }), archivo,
      el("small", { class: "suave", texto: "Revisa que no tenga nombres de alumnos, fotos de sus caras ni el nombre o logo de la escuela." }),
      el("button", { type: "button", class: "boton", onclick: function () {
        var f = archivo.files[0];
        if (!titulo.value.trim() || !f) { msg("Falta el título o el archivo.", true); return; }
        if (f.type !== "application/pdf") { msg("Solo se pueden subir PDF.", true); return; }
        if (f.size > 2.5 * 1024 * 1024) { msg("El PDF pesa más de 2.5 MB. Redúcelo en ilovepdf.com o smallpdf.com y vuelve a intentar.", true); return; }
        estado.textContent = "Subiendo…";
        var lector = new FileReader();
        lector.onload = function () {
          var id = "x" + Date.now().toString(36);
          var meta = { titulo: titulo.value.trim(), descripcion: desc.value.trim(), nivel: nivel.value, materia: materia.value.trim() || "General", tam: f.size, t: Date.now() };
          N.panel.subirMaterial(id, meta, String(lector.result).split(",")[1]).then(function () {
            datos.material.extra = datos.material.extra || {}; datos.material.extra[id] = meta; registraMaterial();
            msg("PDF publicado en Material."); vistaMaterial();
          }).catch(function () { estado.textContent = ""; msg("No se pudo subir. Revisa tu conexión o que las reglas de Firebase estén actualizadas.", true); });
        };
        lector.readAsDataURL(f);
      } }, ["Subir y publicar"]), estado]));
    var extra = datos.material.extra || {}, ids = Object.keys(extra).sort(function (a, b) { return extra[b].t - extra[a].t; });
    var mios = el("div", { class: "tarjeta" }, [el("h2", { texto: "Tus PDF (" + ids.length + ")" })]);
    if (!ids.length) mios.appendChild(el("p", { class: "suave", texto: "Todavía no subes ninguno." }));
    ids.forEach(function (id) {
      var m = extra[id];
      mios.appendChild(el("div", { class: "mat-fila" + (m.oculto ? " oculto" : "") }, [
        el("div", {}, [el("strong", { texto: m.titulo }), el("small", { class: "suave", texto: " " + (m.materia || "") + " · " + (m.nivel || "") + " · " + Math.round((m.tam || 0) / 1024) + " KB" + (m.oculto ? " · oculto" : "") })]),
        el("div", { class: "botones" }, [
          el("button", { type: "button", class: "boton sec chico", onclick: function () {
            var v = !m.oculto;
            N.panel.ocultarExtra(id, v).then(function () { if (v) m.oculto = true; else delete m.oculto; registraMaterial(); vistaMaterial(); });
          } }, [m.oculto ? "👁️ Mostrar" : "🙈 Ocultar"]),
          dosToques(el("button", { type: "button", class: "boton sec chico peligro" }, ["Borrar"]), "¿Seguro?", function () {
            N.panel.borrarMaterial(id).then(function () { delete extra[id]; registraMaterial(); vistaMaterial(); });
          })
        ])]));
    });
    raiz.appendChild(mios);
    var ocultos = datos.material.ocultos || {};
    var fijos = el("div", { class: "tarjeta" }, [el("h2", { texto: "Material del sitio (" + MATERIAL.length + ")" }), el("p", { class: "suave", texto: "Estos los publica quien administra el sitio. Puedes ocultarlos si no los quieres mostrar." })]);
    MATERIAL.forEach(function (m) {
      var oc = !!ocultos[m.k];
      fijos.appendChild(el("div", { class: "mat-fila" + (oc ? " oculto" : "") }, [
        el("div", {}, [el("a", { href: m.u, target: "_blank", rel: "noopener", texto: m.t }), el("small", { class: "suave", texto: " " + m.n + (oc ? " · oculto" : "") })]),
        el("button", { type: "button", class: "boton sec chico", onclick: function () {
          N.panel.ocultarMaterial(m.k, !oc).then(function () { datos.material.ocultos = datos.material.ocultos || {}; if (!oc) datos.material.ocultos[m.k] = true; else delete datos.material.ocultos[m.k]; registraMaterial(); vistaMaterial(); });
        } }, [oc ? "👁️ Mostrar" : "🙈 Ocultar"])]));
    });
    raiz.appendChild(fijos);
  }

  /* ---------- mi material (solo la maestra) ---------- */
  function descargaPrivado(id, titulo, btn) {
    var antes = btn.textContent; btn.textContent = "Descargando…"; btn.disabled = true;
    N.panel.archivoPrivado(id).then(function (a) {
      if (!a || !a.d) throw new Error("vacío");
      var bin = atob(a.d), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      var link = el("a", { href: url, download: titulo.replace(/[^\p{L}\p{N} _-]/gu, "").trim().replace(/\s+/g, "-").toLowerCase() + ".pdf" });
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      btn.textContent = antes; btn.disabled = false;
    }).catch(function () { btn.textContent = "No se pudo. Reintentar"; btn.disabled = false; });
  }
  function vistaProyectar() {
    raiz.innerHTML = ""; raiz.appendChild(barra("#proyectar"));
    raiz.appendChild(el("h1", { texto: "📽️ Proyectar en clase" }));
    raiz.appendChild(el("p", { texto: "Prende el modo proyectar antes de conectar el proyector o compartir pantalla. Así nada privado sale en la pantalla." }));
    function ir(url) { try { localStorage.setItem("tf-proyectar", "1"); } catch (e) {} location.href = url; }
    var caja = el("div", { class: "tarjeta" }, [
      el("h2", { texto: "¿Qué esconde?" }),
      el("ul", {}, [
        el("li", { texto: "Este panel completo: alumnos, códigos, avances, alertas, notas y buzón." }),
        el("li", { texto: "El código y el avance del alumno en Mis actividades, el buzón de dudas y el diario de logros." }),
        el("li", { texto: "Los enlaces al panel en el menú y en el pie de página." })
      ]),
      el("p", { texto: "Además pone la letra un poco más grande. Abajo aparece un aviso «Modo proyectar» con el botón Salir." }),
      el("p", { class: "suave", texto: "Se queda prendido en este aparato hasta que toques Salir. Cierra antes las otras pestañas y las notificaciones: eso la página no lo puede esconder." }),
      el("div", { class: "botones" }, [el("button", { type: "button", class: "boton", onclick: function () { ir("index.html"); } }, ["📽️ Prender e ir a la portada"])])
    ]);
    raiz.appendChild(caja);
    var lista = [["silencio.html", "🤫 Guardar silencio", "Lluvi mide el ruido del salón."], ["juegos.html", "🎲 Juegos", "Para jugar todos juntos."],
      ["cuentos.html", "📖 Cuentos", "Para leer en voz alta."], ["calma.html", "🍃 Rincón de calma", "Respiraciones y temporizador."],
      ["leo.html", "🔤 ¡Leo y escribo!", "Letras y sílabas."], ["lsm.html", "🤟 Manos que hablan", "Señas por unidad."],
      ["comunicacion.html", "💬 Hablo con dibujos", "Tablero con voz."], ["avisos.html", "📣 Avisos", "Los avisos para los grupos."]];
    var r = el("div", { class: "tarjeta" }, [el("h2", { texto: "Prender e ir directo a…" })]);
    var fila = el("div", { class: "botones" });
    lista.forEach(function (x) { fila.appendChild(el("button", { type: "button", class: "boton sec", title: x[2], onclick: function () { ir(x[0]); } }, [x[1]])); });
    r.appendChild(fila); raiz.appendChild(r);
  }
  function vistaMiMaterial() {
    raiz.innerHTML = ""; raiz.appendChild(barra("#mimaterial"));
    raiz.appendChild(el("h1", { texto: "📁 Mi material" }));
    raiz.appendChild(el("p", { texto: "Formatos y archivos solo para ti. No aparecen en la página pública de Material." }));
    var MIO = window.TF_MI_MATERIAL || [];
    var fijos = el("div", { class: "tarjeta" }, [el("h2", { texto: "🗂️ Formatos para imprimir (" + MIO.length + ")" })]);
    MIO.forEach(function (m) {
      fijos.appendChild(el("div", { class: "mat-fila" }, [
        el("div", {}, [el("strong", { texto: m.t }), el("small", { class: "suave", texto: " " + m.d })]),
        el("a", { class: "boton sec chico", href: m.u, download: "", texto: "⬇️ Descargar" })]));
    });
    raiz.appendChild(fijos);
    var titulo = el("input", { type: "text", maxlength: "80", placeholder: "Ej. Planeación de la semana 3" });
    var desc = el("textarea", { rows: "2", maxlength: "300", placeholder: "Para qué es (opcional)." });
    var archivo = el("input", { type: "file", accept: "application/pdf" });
    var estado = el("p", { class: "suave", role: "status" });
    raiz.appendChild(el("div", { class: "tarjeta formulario" }, [el("h2", { texto: "🔒 Guardar un PDF privado" }),
      el("p", { class: "suave", texto: "Solo tu cuenta puede abrirlo. Sirve para planeaciones, evaluaciones o expedientes. Máximo 2.5 MB." }),
      el("label", { texto: "Título" }), titulo, el("label", { texto: "Descripción" }), desc, el("label", { texto: "Archivo PDF" }), archivo,
      el("button", { type: "button", class: "boton", onclick: function () {
        var f = archivo.files[0];
        if (!titulo.value.trim() || !f) { msg("Falta el título o el archivo.", true); return; }
        if (f.type !== "application/pdf") { msg("Solo se pueden guardar PDF.", true); return; }
        if (f.size > 2.5 * 1024 * 1024) { msg("El PDF pesa más de 2.5 MB. Redúcelo en ilovepdf.com o smallpdf.com y vuelve a intentar.", true); return; }
        estado.textContent = "Guardando…";
        var lector = new FileReader();
        lector.onload = function () {
          var id = "p" + Date.now().toString(36), meta = { titulo: titulo.value.trim(), descripcion: desc.value.trim(), tam: f.size, t: Date.now() };
          N.panel.subirPrivado(id, meta, String(lector.result).split(",")[1]).then(function () {
            datos.privado = datos.privado || {}; datos.privado[id] = meta; msg("Guardado en Mi material."); vistaMiMaterial();
          }).catch(function () { estado.textContent = ""; msg("No se pudo guardar. Revisa tu conexión o que las reglas de Firebase estén actualizadas.", true); });
        };
        lector.readAsDataURL(f);
      } }, ["Guardar"]), estado]));
    var pr = datos.privado || {}, ids = Object.keys(pr).filter(function (k) { return k !== "contexto" && k !== "usicamm" && k !== "portafolio"; }).sort(function (a, b) { return pr[b].t - pr[a].t; });
    var mios = el("div", { class: "tarjeta" }, [el("h2", { texto: "Mis PDF privados (" + ids.length + ")" })]);
    if (!ids.length) mios.appendChild(el("p", { class: "suave", texto: "Todavía no guardas ninguno." }));
    ids.forEach(function (id) {
      var m = pr[id], b = el("button", { type: "button", class: "boton sec chico" }, ["⬇️ Descargar"]);
      b.addEventListener("click", function () { descargaPrivado(id, m.titulo, b); });
      mios.appendChild(el("div", { class: "mat-fila" }, [
        el("div", {}, [el("strong", { texto: m.titulo }), el("small", { class: "suave", texto: " " + (m.descripcion || "") + " · " + Math.round((m.tam || 0) / 1024) + " KB" })]),
        el("div", { class: "botones" }, [b, dosToques(el("button", { type: "button", class: "boton sec chico peligro" }, ["Borrar"]), "¿Seguro?", function () {
          N.panel.borrarPrivado(id).then(function () { delete pr[id]; vistaMiMaterial(); });
        })])]));
    });
    raiz.appendChild(mios);
  }

  /* ---------- semáforo de seguimiento ---------- */
  // Lo elige la maestra; el panel le sugiere uno con los datos del alumno. Solo lo ve ella.
  var SEM = {
    verde: { e: "🟢", t: "Avanza bien", d: "Sigue con el plan." },
    amarillo: { e: "🟡", t: "Necesita apoyo", d: "Revisa ajustes y habla con la familia." },
    rojo: { e: "🔴", t: "Requiere atención", d: "Dale seguimiento esta semana." }
  };
  function semaforoSugerido(c, a, regs) {
    var motivos = [], nivel = 0, ahora = Date.now(), DIA = 86400000;
    function sube(n, m) { motivos.push(m); if (n > nivel) nivel = n; }
    var pend = alertasDe(c).filter(function (x) { return !x.v; }).length;
    if (pend) sube(2, pend === 1 ? "Pidió ayuda y falta atenderlo." : "Pidió ayuda " + pend + " veces y falta atenderlo.");
    if (regs.length) {
      var dias = Math.floor((ahora - regs[0].t) / DIA);
      if (dias >= 21) sube(2, "Lleva " + dias + " días sin actividades.");
      else if (dias >= 8) sube(1, "Lleva " + dias + " días sin actividades.");
      var mes = regs.filter(function (r) { return r.t >= ahora - 30 * DIA; }), rm = resumen(mes);
      if (mes.length >= 3 && rm.pct != null) {
        if (rm.pct < 50) sube(2, "En el último mes acertó el " + rm.pct + " %.");
        else if (rm.pct < 70) sube(1, "En el último mes acertó el " + rm.pct + " %.");
      }
    } else if (a.creado && ahora - a.creado > 14 * DIA) sube(1, "No ha hecho actividades desde que le diste de alta.");
    var vencidas = lista(a.metas).filter(function (m) { return estadoMeta(m, regs).vencida; }).length;
    if (vencidas) sube(1, vencidas === 1 ? "Tiene una meta vencida." : "Tiene " + vencidas + " metas vencidas.");
    var dif = lista(a.obs).filter(function (o) { return o.k === "dificultad" && o.t >= ahora - 30 * DIA; }).length;
    if (dif >= 2) sube(1, "Anotaste " + dif + " dificultades este mes.");
    if (!regs.length && !motivos.length) return { v: "", motivos: ["Todavía no hay datos para sugerir un color."] };
    if (!motivos.length) motivos.push("Hace actividades seguido y no hay alertas pendientes.");
    return { v: ["verde", "amarillo", "rojo"][nivel], motivos: motivos };
  }
  function tarjetaSemaforo(c, a, regs) {
    var actual = a.sem && SEM[a.sem.v] ? a.sem : null, sug = semaforoSugerido(c, a, regs);
    var box = el("div", { class: "tarjeta sem-caja" + (actual ? " sem-" + actual.v : "") }, [el("h2", { texto: "🚦 Semáforo de seguimiento" })]);
    if (actual) box.appendChild(el("p", { class: "sem-actual" }, [el("span", { class: "sem-grande", "aria-hidden": "true", texto: SEM[actual.v].e }),
      el("span", {}, [el("strong", { texto: SEM[actual.v].t }), el("small", { class: "suave", texto: " · desde " + fecha(actual.t) }), actual.x ? el("span", { class: "sem-motivo", texto: actual.x }) : null])]));
    else box.appendChild(el("p", { class: "suave", texto: "Todavía no le pones color. Te sirve para saber a quién darle seguimiento primero. El alumno y su familia no lo ven." }));
    box.appendChild(el("div", { class: "sem-sugerido" }, [el("strong", { texto: "Con sus datos sugiero: " + (sug.v ? SEM[sug.v].e + " " + SEM[sug.v].t : "nada todavía") }),
      el("ul", {}, sug.motivos.map(function (m) { return el("li", { texto: m }); }))]));
    var elegido = actual ? actual.v : sug.v || "";
    var botones = el("div", { class: "sem-botones", role: "radiogroup", "aria-label": "Color del semáforo" });
    Object.keys(SEM).forEach(function (k) {
      botones.appendChild(el("button", { type: "button", role: "radio", class: "sem-b sem-" + k, "aria-checked": String(k === elegido), onclick: function () {
        elegido = k; botones.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-checked", "false"); }); this.setAttribute("aria-checked", "true");
      } }, [SEM[k].e + " " + SEM[k].t]));
    });
    var motivo = el("input", { type: "text", maxlength: "200", placeholder: "Por qué (opcional). Ej. Ya entrega sus tareas con la agenda visual.", "aria-label": "Motivo del color" });
    box.appendChild(el("details", { class: "sem-cambiar" }, [el("summary", { texto: actual ? "Cambiar el color" : "Ponerle color" }), botones, motivo,
      el("button", { type: "button", class: "boton chico", onclick: function () {
        if (!elegido) { msg("Elige un color.", true); return; }
        var s = { v: elegido, t: Date.now() }; if (motivo.value.trim()) s.x = motivo.value.trim();
        N.panel.ponSemaforo(c, s).then(function () { return N.panel.alumnos(); }).then(function (aa) { datos.alumnos = aa; vistaAlumno(c); msg("Semáforo guardado."); })
          .catch(function () { msg("No se pudo guardar. Revisa tu conexión.", true); });
      } }, ["Guardar color"])]));
    var hist = lista(a.semh).sort(function (x, y) { return y.t - x.t; }).slice(1, 6);
    if (hist.length) box.appendChild(el("p", { class: "suave sem-hist", texto: "Antes: " + hist.map(function (h) { return (SEM[h.v] || {}).e + " " + fecha(h.t); }).join(" · ") }));
    return box;
  }

  /* ---------- portafolio profesional ---------- */
  var storePortafolio = {
    lista: function () { return N.panel.portafolio(); },
    guardar: function (id, meta, d) { return N.panel.guardarEvidencia(id, meta, d).then(function () { datos.privado = datos.privado || {}; (datos.privado.portafolio = datos.privado.portafolio || {})[id] = meta; }); },
    borrar: function (id) { return N.panel.borrarEvidencia(id).then(function () { if (datos.privado && datos.privado.portafolio) delete datos.privado.portafolio[id]; }); },
    archivo: function (id) { return N.panel.archivoEvidencia(id); }
  };
  /* ---------- control de clase en vivo (estaticos/control.js) ---------- */
  var pararVista = null;
  function vistaClase() {
    raiz.innerHTML = ""; raiz.appendChild(barra("#clase"));
    raiz.appendChild(el("h1", { texto: "🧭 Control de clase" }));
    raiz.appendChild(el("p", { texto: "Mira en vivo en qué página está cada alumno, quién se salió y mándalos a todos a la misma actividad." }));
    var caja = el("div"); raiz.appendChild(caja);
    if (!window.TFControl) { caja.appendChild(el("p", { texto: "No se pudo cargar el control de clase. Recarga la página." })); return; }
    pararVista = window.TFControl.montar(caja, { N: N, datos: datos, ACT: ACT, msg: msg, dosToques: dosToques, nombres: nombres, nombreDe: nombreDe });
  }

  function vistaPortafolio() {
    raiz.innerHTML = ""; raiz.appendChild(barra("#portafolio"));
    raiz.appendChild(el("h1", { texto: "🗂️ Mi portafolio" }));
    var caja = el("div", { class: "portafolio" }); raiz.appendChild(caja);
    if (!window.TFPortafolio) { caja.appendChild(el("p", { texto: "No se pudo cargar el portafolio. Recarga la página." })); return; }
    window.TFPortafolio.montar(caja, storePortafolio, window.TF_DOCENTE_DATOS || { nombre: window.TF_DOCENTE || "" });
  }

  /* ---------- expediente del alumno (hoja imprimible, solo para la maestra) ---------- */
  var SECCIONES_EXP = [["ctx", "Contexto, gustos y nota"], ["ajustes", "Ajustes razonables"], ["sem", "Semáforo de seguimiento"], ["metas", "Metas"],
    ["lectura", "Plan de lectura"], ["obs", "Observaciones"], ["act", "Resumen de actividades"], ["alertas", "Veces que pidió ayuda"]];
  function vistaExpediente(c) {
    var a = datos.alumnos[c];
    if (!a) { location.hash = "#alumnos"; return; }
    raiz.innerHTML = ""; raiz.appendChild(barra(""));
    raiz.appendChild(el("p", {}, [el("a", { href: "#alumno/" + c, texto: "← Volver al alumno" })]));
    raiz.appendChild(el("h1", { texto: "📋 Expediente de " + nombreDe(c) }));
    raiz.appendChild(el("p", { texto: "Junta en una hoja lo que tienes de este alumno: contexto, ajustes razonables, semáforo, metas, plan de lectura y observaciones. Sirve para el expediente físico, para la junta con USAER o para entregarlo al siguiente ciclo." }));
    raiz.appendChild(el("p", { class: "aviso-sensible", texto: "🔒 Esta hoja tiene datos personales sensibles. Imprímela o guárdala en PDF solo para el expediente, y no la mandes por WhatsApp ni la subas a grupos." }));
    var nom = el("input", { type: "text", maxlength: "80", value: nombres()[c] || "", placeholder: "Si lo dejas vacío, sale su código" });
    var ciclo = el("input", { type: "text", maxlength: "20", placeholder: "Ej. 2026-2027" });
    var nota = el("textarea", { rows: "3", maxlength: "1500", placeholder: "Ej. Acuerdos de la última junta o sugerencias para el siguiente ciclo." });
    var cajas = el("div", { class: "porta-usos" }, SECCIONES_EXP.map(function (s) {
      return el("label", { class: "check" }, [el("input", { type: "checkbox", value: s[0], checked: true }), " " + s[1]]);
    }));
    raiz.appendChild(el("div", { class: "tarjeta formulario" }, [
      el("label", { texto: "Nombre que aparece en la hoja" }), nom,
      el("small", { class: "suave", texto: "El nombre no se sube a internet: solo se imprime." }),
      el("label", { texto: "Ciclo escolar (opcional)" }), ciclo,
      el("label", { texto: "Notas para esta hoja (no se guardan)" }), nota,
      el("fieldset", {}, [el("legend", { texto: "Qué incluir" }), cajas]),
      el("div", { class: "botones" }, [el("button", { type: "button", class: "boton", onclick: function () {
        var inc = {}; marcados(cajas).forEach(function (k) { inc[k] = true; });
        abrirExpediente(c, { nombre: nom.value.trim(), ciclo: ciclo.value.trim(), nota: nota.value.trim(), inc: inc });
      } }, ["🖨️ Ver e imprimir"])])
    ]));
  }
  function hojaExpediente(c, o) {
    var a = datos.alumnos[c] || {}, p = datos.perfiles[c] || {}, regs = registros(c), r = resumen(regs), inc = o.inc || {}, h = [];
    var nombre = o.nombre || "Código " + c, ahora = Date.now();
    h.push('<header><div class="logo">🌷 Todos Florecemos</div><div class="conf">CONFIDENCIAL</div><h1>Expediente de seguimiento</h1></header>');
    h.push('<table class="datos"><tr><td rowspan="3" class="emoji">' + esc(p.e || a.e || "🌱") + "</td><th>Alumno</th><td>" + esc(nombre) + "</td><th>Código</th><td>" + c + "</td></tr>" +
      "<tr><th>Nivel</th><td>" + esc(NIVELES[a.nivel] || "–") + "</td><th>Grupo</th><td>" + esc(a.grupo || "–") + "</td></tr>" +
      "<tr><th>Alta en el sitio</th><td>" + (a.creado ? esc(fecha(a.creado)) : "–") + "</td><th>Elaborado</th><td>" + esc(fecha(ahora)) + (o.ciclo ? " · ciclo " + esc(o.ciclo) : "") + "</td></tr></table>");
    if (inc.ctx) {
      var ctx = (a.ctx || []).map(function (id) { var x = animal("contexto", id); return x ? "<li>" + esc(x.emoji + " " + x.texto) + "</li>" : ""; }).join("");
      var gus = (a.gus || []).map(function (id) { var x = animal("gustos", id); return x ? esc(x.emoji + " " + x.texto) : ""; }).filter(Boolean).join(" · ");
      h.push("<h2>Contexto</h2>" + (ctx ? "<ul>" + ctx + "</ul>" : '<p class="vacio">Sin contexto anotado.</p>') +
        "<p><b>Gustos:</b> " + (gus || "sin anotar") + "</p>" + (a.nota ? "<p><b>Nota:</b> " + esc(a.nota) + "</p>" : ""));
    }
    if (inc.ajustes) {
      var aj = p.ajustes || {}, enSitio = [aj.corta ? "actividades más cortas" : "", aj.voz ? "lectura en voz alta automática" : ""].filter(Boolean).join(", ");
      h.push("<h2>Ajustes razonables</h2>" + (a.ajr ? '<p class="pre">' + esc(a.ajr) + "</p>" : '<p class="vacio">Sin ajustes anotados.</p>') +
        "<p><b>En las actividades del sitio:</b> " + (enSitio || "ninguno") + "</p>");
      var funcionaron = lista(a.obs).filter(function (x) { return x.k === "ajuste"; }).sort(function (x, y) { return x.t - y.t; });
      if (funcionaron.length) h.push("<p><b>Ajustes que funcionaron:</b></p><ul>" + funcionaron.map(function (x) { return "<li>" + esc(fecha(x.t)) + ": " + esc(x.x) + "</li>"; }).join("") + "</ul>");
    }
    if (inc.sem) {
      var s = a.sem && SEM[a.sem.v] ? a.sem : null, sug = semaforoSugerido(c, a, regs);
      h.push("<h2>Semáforo de seguimiento</h2>" + (s ? '<p class="sem ' + s.v + '">' + SEM[s.v].e + " <b>" + esc(SEM[s.v].t) + "</b> desde el " + esc(fecha(s.t)) + (s.x ? ". " + esc(s.x) : "") + "</p>" : '<p class="vacio">Sin color asignado.</p>') +
        "<p><b>Lo que muestran sus datos:</b> " + esc(sug.motivos.join(" ")) + "</p>");
      var sh = lista(a.semh).sort(function (x, y) { return x.t - y.t; });
      if (sh.length > 1) h.push("<table><tr><th>Fecha</th><th>Color</th><th>Motivo</th></tr>" + sh.map(function (x) { return "<tr><td>" + esc(fecha(x.t)) + "</td><td>" + ((SEM[x.v] || {}).e || "") + " " + esc((SEM[x.v] || {}).t || "") + "</td><td>" + esc(x.x || "") + "</td></tr>"; }).join("") + "</table>");
    }
    if (inc.metas) {
      var metas = lista(a.metas).sort(function (x, y) { return x.t - y.t; });
      h.push("<h2>Metas</h2>" + (metas.length ? "<table><tr><th>Meta</th><th>Cómo se mide</th><th>Avance</th><th>Estado</th><th>Evidencia</th><th>Fechas</th></tr>" + metas.map(function (m) {
        var e = estadoMeta(m, regs);
        return "<tr><td>" + esc(m.x) + (m.b ? "<br><small>Punto de partida: " + esc(m.b) + "</small>" : "") + (m.ap ? "<br><small>Apoyos: " + esc(m.ap) + "</small>" : "") + "</td><td>" + esc(TIPOS_META[m.k] || m.k) + "</td><td>" + (m.k === "manual" ? "–" : e.av.v + " de " + e.av.n) + "</td><td>" +
          (e.av.ok ? "✅ Lograda" : e.vencida ? "⏰ Vencida" : "🎯 En proceso") + "</td><td>" + logroDe(m).join(" ") + evidencias(m).slice(-3).map(function (v) { return "<br><small>" + esc(fecha(v.t)) + (v.x ? ": " + esc(v.x) : "") + "</small>"; }).join("") + "</td><td>Desde " + esc(fecha(m.t)) + (m.f ? "<br>Límite " + esc(fecha(m.f)) : "") + "</td></tr>";
      }).join("") + "</table>" : '<p class="vacio">Sin metas.</p>'));
    }
    if (inc.lectura) {
      var L = a.lectura || {}, nv = function (id) { var x = LEER.niveles.find(function (n) { return n.id === id; }); return x ? x.emoji + " " + x.titulo : id; };
      var lh = lista(L.h).sort(function (x, y) { return x.t - y.t; });
      h.push("<h2>Plan de lectura</h2>" + (L.n ? "<p>Escalón actual: <b>" + esc(nv(L.n)) + "</b>.</p>" : '<p class="vacio">Sin escalón de lectura.</p>') +
        (lh.length ? "<table><tr><th>Fecha</th><th>Escalón</th><th>Lectura en voz alta</th><th>Nota</th></tr>" + lh.map(function (x) {
          var suma = (x.r || []).reduce(function (t, v) { return t + v; }, 0), n = (x.r || []).filter(Boolean).length;
          return "<tr><td>" + esc(fecha(x.t)) + "</td><td>" + esc(nv(x.n)) + "</td><td>" + (n ? suma + " de " + n * 3 : "–") + "</td><td>" + esc(x.x || "") + "</td></tr>";
        }).join("") + "</table>" : ""));
    }
    if (inc.obs) {
      var obs = lista(a.obs).sort(function (x, y) { return x.t - y.t; });
      h.push("<h2>Observaciones</h2>" + (obs.length ? "<table><tr><th>Fecha</th><th>Tipo</th><th>Observación</th></tr>" + obs.map(function (x) {
        return "<tr><td>" + esc(fecha(x.t)) + "</td><td>" + esc((TIPOS_OBS[x.k || ""] || "").replace(/^\S+\s/, "")) + "</td><td>" + esc(x.x) + "</td></tr>";
      }).join("") + "</table>" : '<p class="vacio">Sin observaciones.</p>'));
    }
    if (inc.act) {
      var mes = resumen(regs.filter(function (x) { return x.t >= ahora - 30 * 86400000; })), porTipo = {};
      regs.forEach(function (x) { var k = (x.a || "").split(":")[0]; porTipo[k] = (porTipo[k] || 0) + 1; });
      h.push("<h2>Resumen de actividades</h2>" + (regs.length ? "<p>En total: <b>" + r.n + "</b> actividades" + (r.pct != null ? ", " + r.pct + " % de aciertos" : "") + ", " + r.est + " estrellas en promedio. Última: " + esc(fecha(r.ultimo)) +
        ".<br>Últimos 30 días: <b>" + mes.n + "</b> actividades" + (mes.pct != null ? ", " + mes.pct + " % de aciertos" : "") + ".</p><p><b>Qué practica:</b> " +
        Object.keys(porTipo).sort(function (x, y) { return porTipo[y] - porTipo[x]; }).map(function (k) { return esc(TIPOS[k] || k) + " (" + porTipo[k] + ")"; }).join(", ") + "</p>" : '<p class="vacio">Todavía no hay actividades con su código.</p>'));
    }
    if (inc.alertas) {
      var als = alertasDe(c).slice().reverse();
      if (als.length) h.push("<h2>Veces que pidió ayuda</h2><ul>" + als.map(function (x) { return "<li>" + esc(fechaHora(x.t)) + ": " + esc(MOTIVOS[x.m] || x.m) + (x.v ? " (atendida el " + esc(fecha(x.v)) + ")" : " (pendiente)") + "</li>"; }).join("") + "</ul>");
    }
    if (o.nota) h.push('<h2>Notas</h2><p class="pre">' + esc(o.nota) + "</p>");
    h.push('<div class="firmas"><div>' + esc(window.TF_DOCENTE || "Maestra") + "<br><small>Docente de inclusión</small></div><div>Docente de grupo</div><div>Vo. Bo.</div></div>");
    return '<article class="hoja">' + h.join("") + "</article>";
  }
  function abrirExpediente(c, o) {
    var v = window.open("", "_blank");
    if (!v) { msg("Permite las ventanas emergentes para ver el expediente.", true); return; }
    var css = "body{font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#2f2840;max-width:780px;margin:0 auto;padding:18px;font-size:13px}" +
      "header{display:grid;grid-template-columns:1fr auto;align-items:center;border-bottom:3px solid #e8dcff;padding-bottom:6px}.logo{font-weight:800;color:#8f66e0}.conf{font-weight:800;font-size:11px;letter-spacing:2px;border:2px solid #c0392b;color:#c0392b;border-radius:6px;padding:2px 8px}" +
      "h1{grid-column:1/3;font-size:22px;margin:6px 0 0}h2{font-size:15px;margin:16px 0 6px;color:#6b48b8;border-bottom:1px solid #e8dcff;padding-bottom:2px;page-break-after:avoid}" +
      "table{border-collapse:collapse;width:100%;margin:4px 0}th,td{border:1px solid #ddd3ee;padding:4px 6px;text-align:left;vertical-align:top}th{background:#f6f0ff;font-weight:700}" +
      ".datos{margin-top:10px}.datos .emoji{font-size:40px;text-align:center;width:60px}.pre{white-space:pre-wrap}.vacio{color:#8a809c;font-style:italic}" +
      ".sem{padding:6px 10px;border-radius:10px}.sem.verde{background:#d9f5e3}.sem.amarillo{background:#fff3bf}.sem.rojo{background:#ffd9d9}ul{margin:4px 0;padding-left:20px}" +
      ".firmas{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;margin-top:48px;text-align:center}.firmas div{border-top:1px solid #555;padding-top:4px}tr{page-break-inside:avoid}@media print{body{padding:0}}";
    v.document.write("<!DOCTYPE html><html lang='es'><head><meta charset='utf-8'><title>Expediente " + c + "</title><style>" + css + "</style></head><body>" + hojaExpediente(c, o) +
      "<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script></body></html>");
    v.document.close();
  }

  /* ---------- buzón ---------- */
  var TEMAS = { tareas: "📝 Tareas", aprendizaje: "📚 Cómo aprende", conducta: "🙂 Conducta o emociones", salud: "🩺 Salud o terapias", sitio: "🛠️ Algo del sitio no funciona", otro: "💬 Otra cosa" };
  function vistaBuzon() {
    raiz.innerHTML = ""; raiz.appendChild(barra("#buzon"));
    raiz.appendChild(el("h1", { texto: "📬 Buzón de dudas" }));
    raiz.appendChild(el("p", { texto: "Mensajes que dejan las familias en la página «Buzón de dudas». Solo tú los ves. Responde en persona o por el medio que usa tu escuela." }));
    raiz.appendChild(el("button", { type: "button", class: "boton sec chico", onclick: function () { N.panel.buzon().then(function (x) { datos.buzon = x || {}; vistaBuzon(); }); } }, ["🔄 Actualizar"]));
    var b = datos.buzon || {}, ks = Object.keys(b).sort(function (x, y) { return (b[x].l ? 1 : 0) - (b[y].l ? 1 : 0) || b[y].t - b[x].t; });
    if (!ks.length) raiz.appendChild(el("p", { class: "tarjeta", texto: "No hay mensajes. 🌷" }));
    ks.forEach(function (k) {
      var m = b[k];
      raiz.appendChild(el("div", { class: "tarjeta buzon-msj" + (m.l ? " oculto" : "") }, [
        el("p", { class: "suave", texto: (TEMAS[m.tema] || m.tema) + " · " + new Date(m.t).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" }) + (m.l ? " · leído" : "") }),
        el("p", { class: "buzon-texto", texto: m.m }),
        m.c ? el("p", {}, [el("strong", { texto: "Responder a: " }), m.c]) : null,
        el("div", { class: "botones" }, [
          el("button", { type: "button", class: "boton sec chico", onclick: function () {
            N.panel.marcarLeido(k, !m.l).then(function () { if (m.l) delete m.l; else m.l = true; vistaBuzon(); });
          } }, [m.l ? "↩️ Marcar no leído" : "✅ Marcar leído"]),
          dosToques(el("button", { type: "button", class: "boton sec chico peligro" }, ["Borrar"]), "¿Seguro?", function () {
            N.panel.borrarBuzon(k).then(function () { delete b[k]; vistaBuzon(); });
          })])]));
    });
  }

  /* ---------- galería ---------- */
  function reducir(f, max) {
    return new Promise(function (ok, mal) {
      var img = new Image(), u = URL.createObjectURL(f);
      img.onload = function () {
        var e = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * e); c.height = Math.round(img.height * e);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        var q = 0.8, d = c.toDataURL("image/jpeg", q);
        while (d.length > 650000 && q > 0.4) { q -= 0.1; d = c.toDataURL("image/jpeg", q); }
        ok({ d: d, w: c.width, h: c.height });
      };
      img.onerror = function () { mal(new Error("imagen")); };
      img.src = u;
    });
  }
  function vistaGaleria() {
    raiz.innerHTML = ""; raiz.appendChild(barra("#galeria"));
    raiz.appendChild(el("h1", { texto: "🖼️ Galería de trabajos" }));
    raiz.appendChild(el("p", { texto: "Sube fotos de trabajos (dibujos, maquetas, cuadernos). La foto se achica sola antes de subirla y se publica en la página «Galería»." }));
    var archivo = el("input", { type: "file", accept: "image/*" });
    var txt = el("input", { type: "text", maxlength: "80", placeholder: "Ej. Mi familia, dibujo con crayolas" });
    var nivel = el("select", {}, [["todos", "Sin nivel"], ["preescolar", "Preescolar"], ["primaria", "Primaria"], ["secundaria", "Secundaria"]].map(function (o) { return el("option", { value: o[0], texto: o[1] }); }));
    var p1 = el("input", { type: "checkbox", id: "gal-p1" }), p2 = el("input", { type: "checkbox", id: "gal-p2" });
    var estado = el("p", { class: "suave", role: "status" });
    raiz.appendChild(el("div", { class: "tarjeta formulario" }, [el("h2", { texto: "⬆️ Subir una foto" }),
      el("label", { texto: "Foto" }), archivo, el("label", { texto: "Qué es (se lee en voz alta para quien no ve la imagen)" }), txt,
      el("label", { texto: "Nivel" }), nivel,
      el("p", { class: "check" }, [p1, el("label", { for: "gal-p1", texto: " Tengo el permiso firmado de la familia." })]),
      el("p", { class: "check" }, [p2, el("label", { for: "gal-p2", texto: " En la foto no se ven caras, nombres, uniformes ni el nombre de la escuela." })]),
      el("small", {}, [el("a", { href: "material/consentimiento-familias.pdf", target: "_blank", rel: "noopener", texto: "Formato de permiso para familias (PDF)" })]),
      el("button", { type: "button", class: "boton", onclick: function () {
        var f = archivo.files[0];
        if (!f || !txt.value.trim()) { msg("Falta la foto o la descripción.", true); return; }
        if (!p1.checked || !p2.checked) { msg("Marca las dos casillas de permiso antes de publicar.", true); return; }
        estado.textContent = "Achicando y subiendo…";
        reducir(f, 1000).then(function (r) {
          var id = "g" + Date.now().toString(36), meta = { txt: txt.value.trim(), nivel: nivel.value, t: Date.now(), w: r.w, h: r.h };
          return N.panel.subirFoto(id, meta, r.d).then(function () { datos.galeria[id] = meta; msg("Foto publicada en la Galería."); vistaGaleria(); });
        }).catch(function () { estado.textContent = ""; msg("No se pudo subir. Revisa tu conexión o que las reglas de Firebase estén actualizadas.", true); });
      } }, ["Publicar"]), estado]));
    var g = datos.galeria || {}, ids = Object.keys(g).sort(function (a, b) { return g[b].t - g[a].t; });
    var t = el("div", { class: "tarjeta" }, [el("h2", { texto: "Publicadas (" + ids.length + ")" })]);
    if (!ids.length) t.appendChild(el("p", { class: "suave", texto: "Todavía no hay fotos." }));
    ids.forEach(function (id) {
      t.appendChild(el("div", { class: "mat-fila" }, [el("div", {}, [el("strong", { texto: g[id].txt }), el("small", { class: "suave", texto: " " + new Date(g[id].t).toLocaleDateString("es-MX") })]),
        dosToques(el("button", { type: "button", class: "boton sec chico peligro" }, ["Borrar"]), "¿Seguro?", function () {
          N.panel.borrarFoto(id).then(function () { delete g[id]; vistaGaleria(); });
        })]));
    });
    raiz.appendChild(t);
  }

  /* ---------- análisis del contexto de la escuela (contexto.js) ---------- */
  function vistaContexto() {
    raiz.innerHTML = ""; raiz.appendChild(barra("#contexto"));
    raiz.appendChild(el("h1", { texto: "🏫 Análisis del contexto de la escuela" }));
    raiz.appendChild(el("p", { texto: "El formato oficial de inicio de ciclo: cuestionario de cultura, política y práctica, diagnóstico y plan de prioridades. Solo tu cuenta lo ve. " }, [
      el("a", { href: "contexto.html", target: "_blank", rel: "noopener", texto: "Cómo se llena" })]));
    var caja = el("div", { class: "ctx" }); raiz.appendChild(caja);
    if (!window.TFContexto) { caja.appendChild(el("p", { texto: "No se pudo cargar la herramienta. Recarga la página." })); return; }
    window.TFContexto.montar(caja, { panel: true, store: {
      ciclos: function () { return N.panel.contexto().then(function (x) { datos.privado = datos.privado || {}; datos.privado.contexto = x; return JSON.parse(JSON.stringify(x)); }); },
      guardar: function (c, d) { return N.panel.guardarContexto(c, d).then(function () { datos.privado = datos.privado || {}; (datos.privado.contexto = datos.privado.contexto || {})[c] = d; }); },
      subirFoto: N.panel.fotoEvidencia, verFoto: N.panel.verFotoEvidencia, borrarFoto: N.panel.borrarFotoEvidencia,
      encuestas: N.panel.encuestas, respuestas: N.panel.respuestasEncuestas,
      crearEncuesta: N.panel.crearEncuesta, abrirEncuesta: N.panel.abrirEncuesta, borrarEncuesta: N.panel.borrarEncuesta
    } });
  }

  /* ---------- examen USICAMM (examen.js) ---------- */
  function cacheGuia(id, txt) { try { if (txt) localStorage.setItem("tf-examen-g-" + id, txt); else localStorage.removeItem("tf-examen-g-" + id); } catch (e) { /* sin espacio: se baja cada vez */ } }
  var guiasAbiertas = {};
  var guardaAvanceT = null;
  var storeExamen = {
    lista: function () { return N.panel.examenGuias(); },
    guia: function (id) {
      if (guiasAbiertas[id]) return Promise.resolve(guiasAbiertas[id]);
      var local = null; try { local = localStorage.getItem("tf-examen-g-" + id); } catch (e) { local = null; }
      var p = local ? Promise.resolve(local) : N.panel.examenGuia(id).then(function (t) { cacheGuia(id, t); return t; });
      return p.then(function (t) { if (!t) return null; var g = JSON.parse(t); guiasAbiertas[id] = g; return g; });
    },
    agregar: function (g) {
      var txt = JSON.stringify(g);
      var meta = { t: g.titulo, c: g.ciclo || "", a: g.autora || "", x: g.examen || "", nt: g.temas.length, nr: g.reactivos.length, s: Date.now() };
      return N.panel.examenAgregar(g.id, meta, txt).then(function () { cacheGuia(g.id, txt); guiasAbiertas[g.id] = g; });
    },
    borrar: function (id) { cacheGuia(id, null); delete guiasAbiertas[id]; return N.panel.examenBorrar(id); },
    avance: function (id) {
      var a = ((datos.privado || {}).usicamm || {}).avance;
      if (a && a[id]) return Promise.resolve(a[id]);
      return N.panel.examenAvance(id).then(function (x) { x = x || {}; datos.privado = datos.privado || {}; datos.privado.usicamm = datos.privado.usicamm || {}; (datos.privado.usicamm.avance = datos.privado.usicamm.avance || {})[id] = x; return x; });
    },
    guardarAvance: function (id, av) {
      // Se junta en un solo envío para no escribir en la nube con cada clic.
      clearTimeout(guardaAvanceT);
      guardaAvanceT = setTimeout(function () { N.panel.examenGuardarAvance(id, JSON.parse(JSON.stringify(av))).catch(function () { msg("No se guardó tu avance. Revisa tu internet.", true); }); }, 800);
      return Promise.resolve();
    }
  };
  function vistaExamen(sub) {
    raiz.innerHTML = ""; raiz.appendChild(barra("#examen"));
    raiz.appendChild(el("h1", { texto: "🎓 Examen USICAMM" }));
    var caja = el("div", { class: "examen" }); raiz.appendChild(caja);
    if (!window.TFExamen) { caja.appendChild(el("p", { texto: "No se pudo cargar la herramienta. Recarga la página." })); return; }
    window.TFExamen.montar(caja, sub, storeExamen);
    // Dentro de una guía, que se vea directo el contenido y no el menú del panel.
    if (sub) setTimeout(function () { caja.scrollIntoView(); }, 0);
  }

  /* ---------- contextos ---------- */
  function vistaContextos() {
    raiz.innerHTML = ""; raiz.appendChild(barra("#contextos"));
    raiz.appendChild(el("h1", { texto: "🐾 Animales de contexto y de gustos" }));
    raiz.appendChild(el("p", { texto: "Solo tú los ves. Al alumno nunca le aparece su animal: el sitio usa sus gustos para recomendarle actividades y aplica los ajustes que elijas." }));
    [["contexto", "Contexto de vida", "ctx"], ["gustos", "Gustos", "gus"]].forEach(function (g) {
      var cuenta = {};
      Object.keys(datos.alumnos).forEach(function (c) { (datos.alumnos[c][g[2]] || []).forEach(function (id) { cuenta[id] = (cuenta[id] || 0) + 1; }); });
      var t = el("div", { class: "tarjeta" }, [el("h2", { texto: g[1] })]);
      CTX[g[0]].forEach(function (x) { t.appendChild(el("p", { class: "animal-linea" }, [el("span", { "aria-hidden": "true", texto: x.emoji + " " }), el("strong", { texto: x.animal + ": " }), x.texto + " ", cuenta[x.id] ? el("span", { class: "pastilla", texto: cuenta[x.id] + " alumno" + (cuenta[x.id] > 1 ? "s" : "") }) : null])); });
      raiz.appendChild(t);
    });
  }

  /* ---------- datos ---------- */
  function vistaDatos() {
    raiz.innerHTML = ""; raiz.appendChild(barra("#datos"));
    raiz.appendChild(el("h1", { texto: "📥 Descargar datos" }));
    raiz.appendChild(el("p", { texto: "Descarga para Excel (CSV) todas las actividades de tus alumnos. La columna de nombre solo se llena con los nombres guardados en este dispositivo." }));
    raiz.appendChild(el("button", { type: "button", class: "boton", onclick: function () {
      var nom = nombres(), filas = [["codigo", "nombre", "nivel", "grupo", "fecha", "actividad", "titulo", "donde", "aciertos", "total", "estrellas"]];
      Object.keys(datos.progreso).forEach(function (c) {
        var a = datos.alumnos[c] || {};
        registros(c).forEach(function (r) { filas.push([c, nom[c] || "", a.nivel || "", a.grupo || "", new Date(r.t).toISOString().replace("T", " ").slice(0, 16), r.a, (ACT[r.a] || {}).t || "", r.m || "", r.ok, r.tot, r.s]); });
      });
      var csv = "﻿" + filas.map(function (f) { return f.map(function (v) { v = String(v == null ? "" : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(","); }).join("\n");
      var link = el("a", { href: URL.createObjectURL(new Blob([csv], { type: "text/csv" })), download: "todos-florecemos-progreso-" + new Date().toISOString().slice(0, 10) + ".csv" });
      document.body.appendChild(link); link.click(); link.remove();
    } }, ["Descargar CSV"]));
  }

  function ruta() {
    var h = location.hash, m;
    if (pararVista) { pararVista(); pararVista = null; }
    if ((m = h.match(/^#alumno\/([A-Z0-9]{6})/))) vistaAlumno(m[1]);
    else if ((m = h.match(/^#editar\/([A-Z0-9]{6})/))) vistaFormulario(m[1]);
    else if (h === "#nuevo") vistaFormulario(null);
    else if ((m = h.match(/^#reporte\/([A-Z0-9]{6})/))) vistaReporte(m[1]);
    else if (h === "#reportes") vistaReportesGrupo();
    else if ((m = h.match(/^#juego\/(m-[a-z0-9]+)/))) vistaEditorJuego(m[1]);
    else if (h === "#juego-nuevo") vistaEditorJuego(null);
    else if (h === "#juegos") vistaJuegos();
    else if (h === "#alertas") vistaAlertas();
    else if (h === "#material") vistaMaterial();
    else if (h === "#buzon") vistaBuzon();
    else if (h === "#mimaterial") vistaMiMaterial();
    else if (h === "#portafolio") vistaPortafolio();
    else if ((m = h.match(/^#expediente\/([A-Z0-9]{6})/))) vistaExpediente(m[1]);
    else if (h === "#contexto") vistaContexto();
    else if (h === "#examen" || h.indexOf("#examen/") === 0) vistaExamen(h.slice(8));
    else if (h === "#proyectar") vistaProyectar();
    else if (h === "#clase") vistaClase();
    else if (h === "#galeria") vistaGaleria();
    else if (h === "#contextos") vistaContextos();
    else if (h === "#datos") vistaDatos();
    else vistaAlumnos();
    window.scrollTo(0, 0);
  }

  if (!N.configurado) { sinConfigurar(); return; }
  N.docente.actual().then(function (u) {
    window.addEventListener("hashchange", function () { N.docente.actual().then(function (u2) { if (u2) ruta(); }); });
    if (u) cargar(); else entrada();
  }).catch(function () { entrada(); });
})();

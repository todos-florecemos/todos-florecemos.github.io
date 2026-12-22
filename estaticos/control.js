/* Todos Florecemos: control de clase en vivo (panel de la maestra, vista #clase).
   La maestra empieza una clase para un grupo; mientras dura ve, alumno por alumno, en qué página está,
   si tiene la ventana abierta o se salió, y puede mandarlos a todos (o a uno) a una página.
   Datos: clase-ir/<C> (lo escribe la maestra) y clase-estado/<C> (lo escribe el celular del alumno, solo en clase).
   window.TFControl.montar(caja, ayuda) devuelve una función para dejar de escuchar. */
window.TFControl = (function () {
  var PAGINAS = [
    ["actividades.html", "⭐ Mis actividades"], ["juegos.html", "🎲 Juegos"], ["cuentos.html", "📚 Cuentos"],
    ["leo.html", "🔤 ¡Leo y escribo!"], ["lsm.html", "🤟 Manos que hablan"], ["comunicacion.html", "🗣️ Hablo con dibujos"],
    ["vida-diaria.html", "🏠 Vida diaria"], ["calma.html", "🍃 Rincón de calma"], ["aprende.html", "🧩 Aprende jugando"],
    ["elige.html", "🔀 Cuentos para elegir"], ["trazar.html", "✍️ Pizarra para trazar"], ["mates.html", "🧮 Matemáticas con material"],
    ["tiempo.html", "🕒 Reloj y calendario"], ["zacatecas.html", "⛰️ Memorama de Zacatecas"], ["cuerpo.html", "🧍 Mi cuerpo y mis emociones"],
    ["ciencia.html", "🔬 Pequeños científicos"], ["musica.html", "🎵 Rincón de música"], ["juegos-senas.html", "🤟 Juegos de señas"], ["galeria.html", "🖼️ Galería"], ["index.html", "🏠 Portada"]
  ];
  var JUEGOS = { memorama: 1, trivia: 1, sopa: 1, clasifica: 1, ordena: 1, cuenta: 1, vof: 1 };
  var DURACION = [[45, "45 minutos"], [60, "1 hora"], [90, "1 hora y media"], [120, "2 horas"], [180, "3 horas"]];
  // Estados, del que más pide atención al que menos.
  var ESTADOS = {
    fuera: { e: "🚪", t: "Se salió de la página", c: "rojo", o: 0 },
    cerro: { e: "🚪", t: "Cerró la página", c: "rojo", o: 1 },
    senal: { e: "📵", t: "Sin señal", c: "gris", o: 2 },
    otra: { e: "🔀", t: "En otra sección", c: "amarillo", o: 3 },
    ventana: { e: "🪟", t: "Otra ventana al frente", c: "amarillo", o: 4 },
    cambia: { e: "🔄", t: "Cambiando de página", c: "azul", o: 5 },
    nada: { e: "⏳", t: "No ha entrado", c: "gris", o: 6 },
    bien: { e: "✅", t: "En la página indicada", c: "verde", o: 7 },
    libre: { e: "🟢", t: "Conectado", c: "verde", o: 8 }
  };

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
  function hora(t) { return new Date(t).toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit" }); }
  function hace(t) {
    var s = Math.max(0, Math.round((Date.now() - t) / 1000));
    if (s < 60) return "hace " + s + " s";
    var m = Math.round(s / 60);
    return m < 60 ? "hace " + m + " min" : "desde las " + hora(t);
  }
  function archivo(u) { var a = String(u || "").split("#")[0].split("?")[0].split("/").pop(); return a || "index.html"; }
  function coincide(p, u) {
    if (!u) return true;
    var h = u.indexOf("#") >= 0 ? u.slice(u.indexOf("#")) : "", ph = p.indexOf("#") >= 0 ? p.slice(p.indexOf("#")) : "";
    return archivo(p) === archivo(u) && (!h || ph.indexOf(h) === 0);
  }
  function vigente(o) { return !!(o && o.on && o.h && Date.now() < o.h); }

  function estadoDe(e, o) {
    if (!e || (o && e.t < o.on - 5000)) return "nada";
    var edad = Date.now() - e.t;
    if (e.x === "cambia") return edad < 12000 ? "cambia" : "cerro";
    if (!e.v) return "fuera";
    if (edad > 70000) return "senal";
    if (o && o.u && !coincide(e.p || "", o.u)) return "otra";
    if (e.f === false) return "ventana";
    return o && o.u ? "bien" : "libre";
  }

  // Lista de destinos: páginas, juegos (en modo «en clase»), señas, letras y fichas.
  function selectorDestino(ACT) {
    var s = el("select", { "aria-label": "Página a la que van" });
    var g1 = el("optgroup", { label: "Páginas del sitio" });
    PAGINAS.forEach(function (p) { g1.appendChild(el("option", { value: p[0], texto: p[1] })); });
    s.appendChild(g1);
    var grupos = { juego: el("optgroup", { label: "Un juego" }), lsm: el("optgroup", { label: "Manos que hablan (señas)" }), leo: el("optgroup", { label: "¡Leo y escribo! (letras)" }) };
    Object.keys(ACT).sort(function (a, b) { return String(ACT[a].t).localeCompare(String(ACT[b].t)); }).forEach(function (id) {
      var x = ACT[id];
      if (JUEGOS[x.k]) grupos.juego.appendChild(el("option", { value: "juegos.html#jugar/" + id + "/clase", texto: x.t }));
      else if ((x.k === "lsm" || x.k === "leo") && x.u) grupos[x.k].appendChild(el("option", { value: x.u, texto: x.t }));
    });
    ["juego", "lsm", "leo"].forEach(function (k) { if (grupos[k].children.length) s.appendChild(grupos[k]); });
    return s;
  }
  function nombreDestino(sel, u) {
    var o = Array.prototype.find.call(sel.options, function (x) { return x.value === u; });
    return o ? o.textContent.replace(/^[^\wÁÉÍÓÚÑ¡¿]+/, "") : u;
  }

  function montar(caja, A) {
    var N = A.N, datos = A.datos;
    var ordenes = {}, estados = {}, parar = null, reloj = null, vivo = true;
    var cuerpo = el("div", { class: "control-clase", "data-privado": true });
    caja.appendChild(cuerpo);
    cuerpo.appendChild(el("p", { class: "suave", texto: "Cargando la clase…" }));

    function enClase() { return Object.keys(ordenes).filter(function (c) { return vigente(ordenes[c]) && datos.alumnos[c]; }); }
    function grupos() {
      var g = {}; Object.keys(datos.alumnos).forEach(function (c) { g[datos.alumnos[c].grupo || "Sin grupo"] = 1; });
      return Object.keys(g).sort();
    }
    function emojiDe(c) { var p = datos.perfiles[c] || {}, a = datos.alumnos[c] || {}; return p.e || a.e || "🌱"; }
    function falla() { A.msg("No se pudo. Revisa tu conexión.", true); }

    // Los controles se dibujan una vez; lo que cambia en vivo (encabezado, resumen y alumnos) se redibuja solo.
    var modo = "", vivoCaja = null, mandar = null;
    function pinta(forzar) {
      if (!vivo) return;
      var cs = enClase(), nuevo = cs.length ? "clase" : "inicio";
      if (nuevo !== modo || forzar) {
        modo = nuevo; cuerpo.innerHTML = "";
        if (nuevo === "inicio") pintaInicio(); else pintaClase();
      }
      if (modo === "clase") refresca(cs);
    }

    /* ---------- Antes de la clase ---------- */
    function pintaInicio() {
      var gs = grupos();
      if (!Object.keys(datos.alumnos).length) {
        cuerpo.appendChild(el("div", { class: "tarjeta" }, [el("p", { texto: "Primero crea a tus alumnos y dales su código." }), el("a", { class: "boton", href: "#nuevo", texto: "➕ Nuevo alumno" })]));
        return;
      }
      var g = el("select", { "aria-label": "Grupo" }, [el("option", { value: "*", texto: "Todos mis alumnos" })].concat(gs.map(function (x) { return el("option", { value: x, texto: x }); })));
      if (gs.length === 1) g.value = gs[0];
      var d = el("select", { "aria-label": "Cuánto dura" }, DURACION.map(function (x) { return el("option", { value: x[0], texto: x[1] }); }));
      d.value = "60";
      var dest = selectorDestino(A.ACT);
      var conDestino = el("input", { type: "checkbox" });
      var b = el("button", { type: "button", class: "boton", onclick: function () {
        var cs = Object.keys(datos.alumnos).filter(function (c) { return g.value === "*" || (datos.alumnos[c].grupo || "Sin grupo") === g.value; });
        if (!cs.length) return;
        var ahora = Date.now(), cfg = { on: ahora, h: ahora + Number(d.value) * 60000 };
        if (conDestino.checked) { cfg.u = dest.value; cfg.ti = nombreDestino(dest, dest.value); cfg.k = ahora; }
        b.disabled = true;
        N.panel.iniciarClase(cs, cfg).then(function () {
          cs.forEach(function (c) { ordenes[c] = Object.assign({}, cfg); });
          A.msg("Clase empezada con " + cs.length + " alumno" + (cs.length > 1 ? "s" : "") + ".");
          pinta();
        }).catch(function () { b.disabled = false; falla(); });
      } }, ["▶️ Empezar clase"]);
      cuerpo.appendChild(el("div", { class: "tarjeta" }, [
        el("h2", { texto: "Empezar una clase" }),
        el("div", { class: "formulario" }, [
          el("label", { texto: "Grupo" }), g,
          el("label", { texto: "¿Cuánto dura?" }), d,
          el("label", { class: "casilla" }, [conDestino, " Al empezar, mandarlos a:"]), dest,
          b
        ])
      ]));
      cuerpo.appendChild(el("div", { class: "tarjeta" }, [
        el("h2", { texto: "¿Cómo funciona?" }),
        el("ol", {}, [
          el("li", { texto: "Cada alumno abre el sitio en su celular con su código ya puesto (lo escribe una vez en Mis actividades)." }),
          el("li", { texto: "Tocas «Empezar clase». En menos de 20 segundos los ves aquí: en qué página están y si se salieron." }),
          el("li", { texto: "Eliges una página o un juego y tocas «Mandar a todos». Si marcas «Mantenerlos ahí», regresan solos cuando se van a otra página." }),
          el("li", { texto: "Al terminar, toca «Terminar clase». Si se te olvida, se apaga sola a la hora indicada." })
        ]),
        el("p", { class: "suave", texto: "El alumno siempre ve arriba la etiqueta «En clase». Solo se sabe la página del sitio en la que está y si la tiene abierta: nada de lo que hace en otras apps, ni lo que escribe. Fuera de la clase no se manda nada." })
      ]));
    }

    /* ---------- Durante la clase ---------- */
    function pintaClase() {
      var cabeza = el("div", { class: "tarjeta clase-cabeza" });
      var resumen = el("div", { class: "clase-resumen", role: "status" });
      var o0 = ordenes[enClase()[0]] || {};
      var dest = selectorDestino(A.ACT);
      if (o0.u && Array.prototype.some.call(dest.options, function (x) { return x.value === o0.u; })) dest.value = o0.u;
      var otra = el("input", { type: "text", placeholder: "o pega aquí un enlace del sitio", "aria-label": "Otra página del sitio" });
      var fijar = el("input", { type: "checkbox" }); fijar.checked = !!o0.f;
      function destino() {
        var u = otra.value.trim();
        if (u) {
          u = u.replace(/^https?:\/\/[^/]+\//, "").replace(/^\//, "");
          if (!/^[a-z0-9-]+\.html(#\S*)?$/i.test(u)) { A.msg("Pega un enlace de este sitio, por ejemplo juegos.html", true); return null; }
          return { u: u, ti: u };
        }
        return { u: dest.value, ti: nombreDestino(dest, dest.value) };
      }
      mandar = function (quienes) {
        var d = destino(); if (!d || !quienes.length) return;
        var orden = { u: d.u, ti: d.ti, k: Date.now(), f: fijar.checked || null };
        N.panel.ordenClase(quienes, orden).then(function () {
          quienes.forEach(function (c) { Object.assign(ordenes[c], orden); if (!orden.f) delete ordenes[c].f; });
          A.msg(quienes.length > 1 ? "Listo: van todos a «" + d.ti + "»." : "Listo: va a «" + d.ti + "».");
          pinta();
        }).catch(falla);
      };
      var atencion = el("button", { type: "button", class: "boton sec", onclick: function () {
        var cs = enClase(), at = Date.now();
        N.panel.ordenClase(cs, { at: at }).then(function () { cs.forEach(function (c) { ordenes[c].at = at; }); A.msg("Les salió «¡Mira a tu maestra!»."); }).catch(falla);
      } }, ["👀 Pedir atención"]);
      var libres = el("button", { type: "button", class: "boton sec", onclick: function () {
        var cs = enClase();
        N.panel.ordenClase(cs, { u: null, ti: null, f: null, k: null }).then(function () {
          cs.forEach(function (c) { delete ordenes[c].u; delete ordenes[c].ti; delete ordenes[c].f; delete ordenes[c].k; });
          fijar.checked = false;
          A.msg("Ya pueden andar por todo el sitio."); pinta();
        }).catch(falla);
      } }, ["🔓 Dejarlos libres"]);
      vivoCaja = { cabeza: cabeza, resumen: resumen, rej: el("div", { class: "rejilla-alumnos clase-rejilla" }) };
      cuerpo.appendChild(cabeza);
      cuerpo.appendChild(resumen);
      cuerpo.appendChild(el("div", { class: "tarjeta" }, [
        el("h2", { texto: "🧭 Mandar a todos a…" }),
        el("div", { class: "formulario" }, [dest, otra,
          el("label", { class: "casilla" }, [fijar, " Mantenerlos ahí (si se van a otra página del sitio, regresan solos)"]),
          el("div", { class: "botones" }, [el("button", { type: "button", class: "boton", onclick: function () { mandar(enClase()); } }, ["🧭 Mandar a todos"]), atencion, libres])
        ])
      ]));
      cuerpo.appendChild(vivoCaja.rej);
      cuerpo.appendChild(el("p", { class: "suave", texto: "«Se salió» quiere decir que cambió de app o de pestaña, o apagó la pantalla. «Sin señal»: no llega nada desde hace más de un minuto (sin internet o cerró el navegador)." }));
    }

    function refresca(cs) {
      var V = vivoCaja, o0 = ordenes[cs[0]] || {};
      var fin = Math.max.apply(null, cs.map(function (c) { return ordenes[c].h; }));
      var cuenta = {};
      cs.forEach(function (c) { var k = estadoDe(estados[c], ordenes[c]); cuenta[k] = (cuenta[k] || 0) + 1; });

      V.cabeza.innerHTML = "";
      var mas = el("button", { type: "button", class: "boton sec", onclick: function () {
        var h = fin + 30 * 60000, cs2 = enClase();
        N.panel.ordenClase(cs2, { h: h }).then(function () { cs2.forEach(function (c) { ordenes[c].h = h; }); A.msg("Media hora más."); pinta(); }).catch(falla);
      } }, ["＋ 30 min"]);
      var terminar = A.dosToques(el("button", { type: "button", class: "boton sec" }, ["⏹️ Terminar clase"]), "¿Seguro? Toca otra vez", function () {
        var cs2 = enClase();
        N.panel.terminarClase(cs2).then(function () { cs2.forEach(function (c) { delete ordenes[c]; delete estados[c]; }); A.msg("Clase terminada. Ya no se sigue a nadie."); pinta(); }).catch(falla);
      });
      [el("p", {}, [el("strong", { texto: "🟢 Clase en curso" }), " · " + cs.length + " alumno" + (cs.length > 1 ? "s" : "") + " · termina a las " + hora(fin)]),
        el("p", { class: "suave", texto: o0.u ? "Página indicada: " + (o0.ti || o0.u) + (o0.f ? " (se mantienen ahí)" : "") : "Están libres: pueden andar por todo el sitio." }),
        el("div", { class: "botones" }, [mas, terminar])].forEach(function (n) { V.cabeza.appendChild(n); });

      V.resumen.innerHTML = "";
      Object.keys(ESTADOS).sort(function (a, b) { return ESTADOS[a].o - ESTADOS[b].o; }).forEach(function (k) {
        if (cuenta[k]) V.resumen.appendChild(el("span", { class: "clase-chip " + ESTADOS[k].c, texto: ESTADOS[k].e + " " + cuenta[k] + " · " + ESTADOS[k].t }));
      });

      // Alumno por alumno, primero los que necesitan atención.
      var nom = A.nombres();
      V.rej.innerHTML = "";
      cs.slice().sort(function (a, b) {
        var ea = ESTADOS[estadoDe(estados[a], ordenes[a])].o, eb = ESTADOS[estadoDe(estados[b], ordenes[b])].o;
        return ea - eb || (nom[a] || a).localeCompare(nom[b] || b);
      }).forEach(function (c) {
        var e = estados[c], k = estadoDe(e, ordenes[c]), E = ESTADOS[k];
        V.rej.appendChild(el("div", { class: "tarjeta alumno clase-alumno " + E.c }, [
          el("span", { class: "yo-emoji", "aria-hidden": "true", texto: emojiDe(c) }),
          el("strong", { texto: A.nombreDe(c) }),
          el("span", { class: "clase-chip " + E.c, texto: E.e + " " + E.t }),
          e && k !== "nada" ? el("small", { texto: "📄 " + (e.ti || e.p || "") }) : null,
          e && k !== "nada" ? el("small", { class: "suave", texto: (k === "fuera" ? "Se salió " : "Último aviso ") + hace(e.t) }) : null,
          el("div", { class: "botones" }, [
            el("button", { type: "button", class: "boton sec chico", title: "Mandar a este alumno a la página elegida arriba", onclick: function () { mandar([c]); } }, ["🧭 Mandarlo"])
          ])
        ]));
      });
    }

    N.panel.clases().then(function (o) {
      ordenes = o || {};
      if (!vivo) return;
      parar = N.panel.escucharClase(function (x) { estados = x; pinta(); });
      reloj = setInterval(function () { pinta(); }, 5000);
      pinta();
    }).catch(function () {
      cuerpo.innerHTML = "";
      cuerpo.appendChild(el("div", { class: "tarjeta" }, [el("p", { texto: "No se pudo abrir el control de clase. Si es la primera vez, falta pegar las reglas nuevas de Firebase (ver PENDIENTES)." })]));
    });

    return function () { vivo = false; if (parar) parar(); clearInterval(reloj); };
  }

  return { montar: montar, estadoDe: estadoDe };
})();

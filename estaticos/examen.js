/* Panel de la maestra: «Examen USICAMM». Guías de estudio privadas (una por ciclo) con temas,
   glosario y simulador. El contenido de cada guía vive en Firebase (privado-archivos/g-<id>, solo
   la maestra y el administrador) y en una copia de este aparato; NUNCA en el repositorio.
   window.TFExamen.montar(caja, ruta, store), store = { lista, guia, agregar, borrar, avance, guardarAvance }. */
(function () {
  "use strict";
  var LETRAS = ["a", "b", "c"];
  var MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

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
  function fecha(t) { var d = new Date(t); return d.getDate() + " " + MESES[d.getMonth()] + " " + d.getFullYear(); }
  function mezcla(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function habla(t) {
    if (!("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    // Los textos largos se parten por oraciones para que el navegador no corte la voz.
    (t.match(/[^.!?¿¡]+[.!?]*/g) || [t]).forEach(function (f) { var u = new SpeechSynthesisUtterance(f); u.lang = "es-MX"; u.rate = 0.95; speechSynthesis.speak(u); });
  }
  function barraAvance(pct, etiqueta) {
    return el("div", { class: "us-barra", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(pct), "aria-label": etiqueta }, [el("span", { style: "width:" + pct + "%" })]);
  }

  // Valida un archivo de guía (salida de herramientas/usicamm/guia_a_json.py).
  function valida(g) {
    if (!g || g.v !== 1 || !g.id || !g.titulo || !Array.isArray(g.temas) || !Array.isArray(g.reactivos)) return "El archivo no es una guía válida.";
    if (!/^[a-z0-9-]{3,60}$/.test(g.id)) return "El identificador de la guía no es válido.";
    if (!g.temas.length && !g.reactivos.length) return "La guía no trae temas ni preguntas.";
    return "";
  }

  function montar(caja, ruta, S) {
    var partes = (ruta || "").split("/").filter(Boolean); // [id, "t", n] | [id, "sim", modo] | [id, "glosario"]
    caja.innerHTML = "";
    if (!partes.length) return vistaLista(caja, S);
    var id = partes[0];
    caja.appendChild(el("p", { class: "suave", texto: "Cargando la guía…" }));
    Promise.all([S.guia(id), S.avance(id)]).then(function (r) {
      var g = r[0], av = r[1] || {};
      av.temas = av.temas || {}; av.int = av.int || []; av.mal = av.mal || {};
      caja.innerHTML = "";
      if (!g) { caja.appendChild(el("p", { texto: "No encontré esa guía. " }, [el("a", { href: "#examen", texto: "Volver a mis guías" })])); return; }
      var ctx = { caja: caja, S: S, g: g, av: av, guardar: function () { return S.guardarAvance(g.id, av); } };
      if (partes[1] === "t") vistaTema(ctx, +partes[2]);
      else if (partes[1] === "glosario") vistaGlosario(ctx);
      else if (partes[1] === "sim") vistaSim(ctx, partes[2] || "practica");
      else vistaGuia(ctx);
    }).catch(function () {
      caja.innerHTML = "";
      caja.appendChild(el("p", { texto: "No se pudo abrir la guía. Revisa tu internet y vuelve a intentar." }));
    });
  }

  /* ---------- Mis guías ---------- */
  function vistaLista(caja, S) {
    caja.appendChild(el("p", { texto: "Aquí estudias con tus guías de estudio para el examen de la USICAMM. Cada ciclo puedes agregar la guía nueva. Solo tu cuenta y la del administrador las ven." }));
    var lista = el("div", { class: "ex-guias" }, [el("p", { class: "suave", texto: "Cargando…" })]);
    caja.appendChild(lista);
    S.lista().then(function (gs) {
      lista.innerHTML = "";
      var ids = Object.keys(gs || {}).sort(function (a, b) { return String(gs[b].c).localeCompare(String(gs[a].c)) || gs[b].s - gs[a].s; });
      if (!ids.length) lista.appendChild(el("p", { class: "tarjeta", texto: "Todavía no hay guías. Agrega la primera con el botón de abajo." }));
      ids.forEach(function (id) {
        var m = gs[id];
        var t = el("div", { class: "tarjeta ex-guia" }, [
          el("h2", {}, ["📘 " + m.t]),
          el("p", { class: "etiquetas" }, [el("span", { class: "pastilla", texto: "Ciclo " + (m.c || "?") }), " ", m.a ? el("span", { class: "pastilla", texto: m.a }) : null, " ",
            el("span", { class: "pastilla", texto: (m.nt || 0) + " temas · " + (m.nr || 0) + " preguntas" })]),
          el("p", { class: "ex-av", texto: "…" }),
          el("p", { class: "botones" }, [el("a", { class: "boton", href: "#examen/" + id, texto: "Estudiar" }),
            el("button", { type: "button", class: "boton sec chico", texto: "Quitar guía", onclick: function () {
              if (!window.confirm("¿Quitar «" + m.t + "» y tu avance? Podrás volver a agregarla con el archivo.")) return;
              S.borrar(id).then(function () { montar(caja, "", S); });
            } })])]);
        lista.appendChild(t);
        S.avance(id).then(function (av) {
          av = av || {};
          var est = Object.keys(av.temas || {}).length, ult = (av.int || []).slice(-1)[0];
          t.querySelector(".ex-av").textContent = "Temas estudiados: " + est + " de " + (m.nt || 0) + (ult ? ". Último simulador: " + ult.ok + " de " + ult.tot + " (" + Math.round(ult.ok * 100 / ult.tot) + " %)." : ".");
        }).catch(function () { t.querySelector(".ex-av").textContent = ""; });
      });
    }).catch(function () { lista.innerHTML = ""; lista.appendChild(el("p", { texto: "No se pudieron cargar tus guías. Revisa tu internet." })); });

    var inp = el("input", { type: "file", id: "ex-archivo", accept: ".json,application/json", class: "us-guia-oculto" });
    var msg = el("p", { role: "status", class: "suave" });
    inp.addEventListener("change", function () {
      var f = inp.files && inp.files[0];
      if (!f) return;
      msg.textContent = "Leyendo…";
      f.text().then(function (txt) {
        var g; try { g = JSON.parse(txt); } catch (e) { g = null; }
        var error = valida(g);
        if (error) { msg.textContent = error; return; }
        msg.textContent = "Guardando en tu nube privada…";
        return S.agregar(g).then(function () { msg.textContent = "Guía agregada."; montar(caja, "", S); });
      }).catch(function () { msg.textContent = "No se pudo guardar. Revisa tu internet e inténtalo otra vez."; });
    });
    caja.appendChild(el("div", { class: "tarjeta lavanda" }, [
      el("h2", { texto: "➕ Agregar una guía" }),
      el("p", { texto: "Elige el archivo de la guía (termina en .json). El administrador del sitio lo prepara a partir del PDF de cada ciclo." }),
      el("p", {}, [el("label", { for: "ex-archivo", class: "boton", texto: "📂 Elegir archivo de guía" }), inp]), msg]));
  }

  /* ---------- Portada de una guía ---------- */
  function vistaGuia(c) {
    var g = c.g, av = c.av, caja = c.caja;
    var est = g.temas.filter(function (t) { return av.temas[t.n]; }).length;
    var pct = g.temas.length ? Math.round(est * 100 / g.temas.length) : 0;
    caja.appendChild(el("p", {}, [el("a", { href: "#examen", texto: "← Mis guías" })]));
    caja.appendChild(el("h2", { texto: "📘 " + g.titulo }));
    caja.appendChild(el("p", { class: "suave", texto: [g.autora, g.examen, g.ciclo && "Ciclo " + g.ciclo].filter(Boolean).join(" · ") }));
    caja.appendChild(barraAvance(pct, "Temas estudiados"));
    caja.appendChild(el("p", { texto: est + " de " + g.temas.length + " temas estudiados (" + pct + " %)." }));

    var sig = g.temas.filter(function (t) { return !av.temas[t.n]; })[0];
    var listo = !sig;
    if (sig) {
      var reanudar = av.ult && !av.temas[av.ult] ? g.temas.filter(function (t) { return t.n === av.ult; })[0] : null;
      var t0 = reanudar || sig;
      caja.appendChild(el("div", { class: "tarjeta amarillo ex-siguiente" }, [
        el("p", {}, [el("strong", { texto: reanudar ? "📌 Te quedaste en:" : "📌 Tu siguiente tema:" })]),
        el("p", { class: "ex-sig-tit", texto: t0.n + ". " + t0.t }),
        el("a", { class: "boton", href: "#examen/" + g.id + "/t/" + t0.n, texto: reanudar ? "Continuar" : "Empezar a estudiar" })]));
    }
    // Simulador
    var sim = el("div", { class: "tarjeta " + (listo ? "menta" : "") }, [
      el("h3", { texto: listo ? "🎉 ¡Terminaste los temas! Ya puedes iniciar tu simulador" : "✍️ Simulador del examen" }),
      el("p", { texto: listo ? "Hazlo como si fuera el examen: sin notas y de corrido. Tu avance se guarda si necesitas pausar." :
        "Te recomendamos terminar los temas primero, pero puedes practicar cuando quieras." })]);
    var curso = av.curso && av.curso.g === g.id ? av.curso : null;
    var bs = [];
    if (curso) bs.push(el("a", { class: "boton", href: "#examen/" + g.id + "/sim/" + curso.modo, texto: "▶️ Continuar " + (curso.modo === "simulacro" ? "simulacro" : "práctica") + " (" + curso.i + " de " + curso.orden.length + ")" }));
    bs.push(el("a", { class: listo && !curso ? "boton" : "boton sec", href: "#examen/" + g.id + "/sim/simulacro", "data-nuevo": "1", texto: "📝 Simulacro completo (" + g.reactivos.length + ")" }));
    bs.push(el("a", { class: "boton sec", href: "#examen/" + g.id + "/sim/practica", "data-nuevo": "1", texto: "💡 Práctica con explicación" }));
    var nm = Object.keys(av.mal).length;
    if (nm) bs.push(el("a", { class: "boton sec", href: "#examen/" + g.id + "/sim/falladas", "data-nuevo": "1", texto: "🔁 Repasar las que fallé (" + nm + ")" }));
    sim.appendChild(el("p", { class: "botones" }, bs));
    sim.appendChild(el("p", { class: "suave", texto: "Simulacro: contestas todo y al final ves tu resultado. Práctica: ves la respuesta y la explicación en cada pregunta, en orden aleatorio." }));
    if (av.int.length) {
      sim.appendChild(el("details", {}, [el("summary", { texto: "Mis intentos (" + av.int.length + ")" }), el("ul", {}, av.int.slice(-12).reverse().map(function (x) {
        return el("li", { texto: fecha(x.t) + ": " + x.ok + " de " + x.tot + " (" + Math.round(x.ok * 100 / x.tot) + " %) · " + (x.m === "simulacro" ? "Simulacro" : x.m === "falladas" ? "Repaso" : "Práctica") });
      }))]));
    }
    caja.appendChild(sim);
    caja.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("[data-nuevo]");
      if (a && av.curso) { av.curso = null; c.guardar(); }
    });

    // Ruta de estudio
    caja.appendChild(el("h3", { texto: "📚 Temas" }));
    caja.appendChild(el("ol", { class: "ex-temas" }, g.temas.map(function (t) {
      return el("li", { class: av.temas[t.n] ? "hecho" : "" }, [
        el("a", { href: "#examen/" + g.id + "/t/" + t.n, texto: t.t }), " ",
        el("small", { class: "suave", texto: "págs. " + t.p[0] + "-" + t.p[1] }), av.temas[t.n] ? el("span", { "aria-label": "estudiado", texto: " ✅" }) : null]);
    })));
    if (g.glosario && g.glosario.length) caja.appendChild(el("p", {}, [el("a", { class: "boton sec chico", href: "#examen/" + g.id + "/glosario", texto: "🔎 Glosario (" + g.glosario.length + " palabras)" })]));
    caja.appendChild(el("p", { class: "suave" }, ["También tienes el plan de estudio y las preguntas del sitio en ", el("a", { href: "usicamm.html", target: "_blank", rel: "noopener", texto: "Prepárate para USICAMM" }), "."]));
  }

  /* ---------- Un tema ---------- */
  function vistaTema(c, n) {
    var g = c.g, av = c.av, caja = c.caja;
    var i = -1;
    g.temas.forEach(function (t, k) { if (t.n === n) i = k; });
    if (i < 0) { location.hash = "#examen/" + g.id; return; }
    var t = g.temas[i], ant = g.temas[i - 1], sig = g.temas[i + 1];
    if (av.ult !== n) { av.ult = n; c.guardar(); }
    caja.appendChild(el("p", {}, [el("a", { href: "#examen/" + g.id, texto: "← " + g.titulo })]));
    caja.appendChild(el("p", { class: "suave", texto: "Tema " + (i + 1) + " de " + g.temas.length }));
    caja.appendChild(el("h2", { class: "ex-tema-tit", texto: t.n + ". " + t.t }));
    if (t.f) caja.appendChild(el("p", { class: "suave" }, ["Documento original: ", el("a", { href: t.f, target: "_blank", rel: "noopener", texto: "abrir" })]));
    var art = el("article", { class: "ex-lectura" });
    t.b.forEach(function (pg) {
      var p = pg[0], bloques = pg[1], texto = [];
      art.appendChild(el("p", { class: "ex-pag" }, [el("span", { texto: "pág. " + p }), " ",
        el("button", { type: "button", class: "enlace-boton", "aria-label": "Escuchar la página " + p, texto: "🔊", onclick: function () { habla(texto.join(". ")); } })]));
      var ul = null;
      bloques.forEach(function (b) {
        texto.push(b[1]);
        if (b[0] === "li") { if (!ul) { ul = el("ul"); art.appendChild(ul); } ul.appendChild(el("li", { texto: b[1] })); return; }
        ul = null;
        art.appendChild(el(b[0] === "h" ? "h3" : "p", { texto: b[1] }));
      });
    });
    caja.appendChild(art);
    caja.appendChild(el("p", { class: "suave", texto: "Algunas tablas y esquemas de la guía son imágenes y no salen aquí: si ves un hueco, revisa esa página en tu PDF." }));
    var hecho = !!av.temas[n];
    caja.appendChild(el("div", { class: "ex-pie-tema" }, [
      el("button", { type: "button", class: "boton", texto: hecho ? "✅ Estudiado" + (sig ? ": ir al siguiente" : "") : "✅ Ya lo estudié" + (sig ? ", siguiente tema" : ""), onclick: function () {
        av.temas[n] = av.temas[n] || Date.now(); c.guardar();
        location.hash = sig ? "#examen/" + g.id + "/t/" + sig.n : "#examen/" + g.id;
      } }),
      hecho ? el("button", { type: "button", class: "boton sec chico", texto: "Quitar marca", onclick: function () { delete av.temas[n]; c.guardar(); montar(caja, g.id + "/t/" + n, c.S); } }) : null,
      el("p", { class: "botones" }, [ant ? el("a", { class: "boton sec chico", href: "#examen/" + g.id + "/t/" + ant.n, texto: "← Anterior" }) : null,
        sig ? el("a", { class: "boton sec chico", href: "#examen/" + g.id + "/t/" + sig.n, texto: "Siguiente →" }) : null])]));
  }

  /* ---------- Glosario ---------- */
  function vistaGlosario(c) {
    var g = c.g, caja = c.caja;
    caja.appendChild(el("p", {}, [el("a", { href: "#examen/" + g.id, texto: "← " + g.titulo })]));
    caja.appendChild(el("h2", { texto: "🔎 Glosario" }));
    var q = el("input", { type: "search", id: "ex-gq", placeholder: "Buscar", "aria-label": "Buscar en el glosario" });
    var lista = el("dl", { class: "ex-glosario" });
    function pinta() {
      var v = q.value.trim().toLowerCase();
      lista.innerHTML = "";
      g.glosario.filter(function (x) { return !v || (x[0] + " " + x[1]).toLowerCase().indexOf(v) >= 0; }).forEach(function (x) {
        lista.appendChild(el("dt", { texto: x[0] })); lista.appendChild(el("dd", { texto: x[1] }));
      });
    }
    q.addEventListener("input", pinta);
    caja.appendChild(q); caja.appendChild(lista); pinta();
  }

  /* ---------- Simulador ---------- */
  function vistaSim(c, modo) {
    var g = c.g, av = c.av, caja = c.caja;
    var R = {};
    g.reactivos.forEach(function (r) { R[r.n] = r; });
    var cur = av.curso && av.curso.g === g.id && av.curso.modo === modo ? av.curso : null;
    if (!cur) {
      var nums = g.reactivos.filter(function (r) { return r.r; }).map(function (r) { return r.n; });
      if (modo === "falladas") nums = nums.filter(function (k) { return av.mal[k]; });
      if (modo !== "simulacro") nums = mezcla(nums);
      if (!nums.length) { caja.appendChild(el("p", { texto: "No hay preguntas para repasar. " }, [el("a", { href: "#examen/" + g.id, texto: "Volver" })])); return; }
      cur = av.curso = { g: g.id, modo: modo, orden: nums, i: 0, resp: {}, t0: Date.now() };
      c.guardar();
    }
    function pregunta() {
      caja.innerHTML = "";
      if (cur.i >= cur.orden.length) return final();
      var r = R[cur.orden[cur.i]];
      caja.appendChild(el("p", { class: "ex-sim-top" }, [el("a", { href: "#examen/" + g.id, texto: "⏸️ Pausar" }), " ",
        el("span", { class: "pastilla", texto: (modo === "simulacro" ? "Simulacro" : modo === "falladas" ? "Repaso" : "Práctica") + " · " + (cur.i + 1) + " de " + cur.orden.length })]));
      caja.appendChild(barraAvance(Math.round(cur.i * 100 / cur.orden.length), "Avance del simulador"));
      caja.appendChild(el("p", { class: "suave", texto: "Pregunta " + r.n + " de la guía" }));
      caja.appendChild(el("p", { class: "us-pregunta ex-q", id: "ex-q", texto: r.q }));
      var ops = el("div", { class: "us-opciones", role: "group", "aria-labelledby": "ex-q" });
      var fb = el("div", { class: "us-retro", "aria-live": "polite" });
      LETRAS.forEach(function (x, k) {
        var hijos = [el("b", { texto: x + ") " })];
        if (r.o) hijos.push(r.o[k]);
        ops.appendChild(el("button", { type: "button", class: "us-op" + (r.o ? " ex-op" : " ex-letra"), "data-x": x, onclick: function () { elige(x); } }, hijos));
      });
      caja.appendChild(ops);
      caja.appendChild(el("p", {}, [el("button", { type: "button", class: "enlace-boton", texto: "🔊 Escuchar", onclick: function () {
        habla(r.q + (r.o ? ". " + r.o.map(function (o, k) { return "Opción " + LETRAS[k] + ": " + o; }).join(". ") : ""));
      } })]));
      caja.appendChild(fb);
      function elige(x) {
        cur.resp[r.n] = x;
        var bien = x === r.r;
        if (modo === "simulacro") { cur.i++; c.guardar(); pregunta(); return; }
        if (bien) delete av.mal[r.n]; else av.mal[r.n] = 1;
        ops.querySelectorAll("button").forEach(function (b) {
          b.disabled = true;
          if (b.dataset.x === r.r) b.classList.add("correcta"); else if (b.dataset.x === x) b.classList.add("incorrecta");
        });
        fb.appendChild(el("p", { class: "us-veredicto " + (bien ? "si" : "no"), texto: bien ? "✅ ¡Correcto!" : "❌ La respuesta es la " + r.r + ")" }));
        if (r.e) fb.appendChild(el("p", { class: "ex-q", texto: r.e }));
        cur.i++; c.guardar();
        var b = el("button", { type: "button", class: "boton", texto: cur.i >= cur.orden.length ? "Ver mi resultado" : "Siguiente ➡️", onclick: pregunta });
        fb.appendChild(el("p", {}, [b])); b.focus();
      }
    }
    function final() {
      var ok = 0, mal = [];
      cur.orden.forEach(function (k) { if (cur.resp[k] === R[k].r) ok++; else mal.push(k); });
      if (modo === "simulacro") mal.forEach(function (k) { av.mal[k] = 1; });
      cur.orden.forEach(function (k) { if (cur.resp[k] === R[k].r) delete av.mal[k]; });
      var tot = cur.orden.length, pct = Math.round(ok * 100 / tot), min = Math.round((Date.now() - cur.t0) / 60000);
      av.int.push({ t: Date.now(), ok: ok, tot: tot, m: modo, min: min });
      av.int = av.int.slice(-40);
      av.curso = null; c.guardar();
      caja.appendChild(el("p", {}, [el("a", { href: "#examen/" + g.id, texto: "← " + g.titulo })]));
      caja.appendChild(el("p", { class: "us-resultado", texto: (pct >= 80 ? "🌟 " : pct >= 60 ? "👍 " : "🌱 ") + ok + " de " + tot + " (" + pct + " %)" }));
      caja.appendChild(el("p", { texto: (pct >= 80 ? "¡Excelente! Vas muy bien preparada." : pct >= 60 ? "Vas bien. Repasa las que fallaste y vuelve a intentarlo." : "Repasa los temas y las preguntas que fallaste; cada vuelta sube tu resultado.") + (min ? " Tiempo: " + min + " min." : "") }));
      if (mal.length) {
        caja.appendChild(el("h3", { texto: "Las que fallaste (" + mal.length + ")" }));
        caja.appendChild(el("div", { class: "ex-fallas" }, mal.map(function (k) {
          var r = R[k], tuya = cur.resp[k];
          return el("details", { class: "tarjeta necesidad" }, [el("summary", { texto: "Pregunta " + k + (tuya ? ": pusiste " + tuya + "), era " + r.r + ")" : ": sin contestar") }),
            el("p", { class: "ex-q", texto: r.q }), r.o ? el("p", { class: "ex-q", texto: LETRAS.map(function (x, i) { return x + ") " + r.o[i]; }).join("\n") }) : null,
            el("p", {}, [el("strong", { texto: "Respuesta: " + r.r + ") " })]), r.e ? el("p", { class: "ex-q", texto: r.e }) : null]);
        })));
        caja.appendChild(el("p", { class: "botones" }, [el("a", { class: "boton", href: "#examen/" + g.id + "/sim/falladas", texto: "🔁 Repasar las que fallé" })]));
      }
      caja.appendChild(el("p", { class: "botones" }, [el("a", { class: "boton sec", href: "#examen/" + g.id, texto: "Volver a la guía" })]));
    }
    pregunta();
  }

  window.TFExamen = { montar: montar, valida: valida };
})();

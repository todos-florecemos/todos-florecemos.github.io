/* Mi perfil (#perfil-app), Control parental (#familia-app) y Tiempo juntos (#tiempo-app).
   Nombres y respuestas se guardan solo en este aparato:
   tf-mi-nombre, tf-avatar {e, f, a}, tf-hijos [{n, c}], tf-hijo-sel, tf-tiempo-juntos {r, h: [{t, r}]}. */
(function () {
  var H = window.TF_HOGAR || {};

  /* ---------- utilidades ---------- */
  function el(tag, attrs, hijos) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "texto") n.textContent = attrs[k];
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== false && attrs[k] != null) n.setAttribute(k, attrs[k]);
    });
    (hijos || []).forEach(function (h) { if (h) n.appendChild(typeof h === "string" ? document.createTextNode(h) : h); });
    return n;
  }
  function leer(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } }
  function guardar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function hablar(t) {
    if (!("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(t); u.lang = "es-MX"; u.rate = 0.95; speechSynthesis.speak(u);
  }
  function botonVoz(fnTexto) {
    return el("button", { type: "button", class: "boton sec chico", "aria-label": "Escuchar", onclick: function () { hablar(fnTexto()); } }, ["🔊 Escuchar"]);
  }
  function fecha(t) { return new Date(t).toLocaleDateString("es-MX", { day: "numeric", month: "short" }); }
  function fechaLarga(t) { return new Date(t).toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" }); }
  function pon(n, txt) { return String(txt || "").replace(/\{n\}/g, n); }
  // Pide un segundo toque para lo que borra algo.
  function dosToques(b, aviso, fn) {
    var listo = false, original = b.textContent;
    b.addEventListener("click", function () {
      if (listo) { fn(); return; }
      listo = true; b.textContent = aviso;
      setTimeout(function () { listo = false; b.textContent = original; }, 4000);
    });
    return b;
  }
  var FLORES = ["🌷", "🌻", "🌼", "🌸", "🌹", "🪻", "💐", "🌺"];
  function florDe(s, k) { return s === 3 ? FLORES[k % FLORES.length] : s === 2 ? "🌱" : "🌿"; }

  // Mismas insignias y reglas que juegos.js (anotar) y panel.js (insigniasHasta).
  var INSIGNIAS = [
    { id: "primera", emoji: "🌱", nombre: "Primera flor", texto: "Terminó su primera actividad." },
    { id: "cinco", emoji: "🌷", nombre: "Jardín creciendo", texto: "Terminó 5 actividades." },
    { id: "veinte", emoji: "🌳", nombre: "Gran jardín", texto: "Terminó 20 actividades." },
    { id: "perfecto", emoji: "⭐", nombre: "Tres estrellas", texto: "Sacó 3 estrellas en una actividad." },
    { id: "racha3", emoji: "🔥", nombre: "Tres días de juego", texto: "Jugó en 3 días distintos." },
    { id: "familia", emoji: "🏡", nombre: "Equipo familiar", texto: "Hizo una misión con su familia." },
    { id: "explorador", emoji: "🧭", nombre: "Explorador", texto: "Probó 5 tipos de juego distintos." },
    { id: "persistente", emoji: "💪", nombre: "No me rindo", texto: "Repitió una actividad para mejorar." }
  ];
  function tuTexto(t) { return t.replace("Terminó", "Terminaste").replace("Sacó", "Sacaste").replace("Jugó", "Jugaste").replace("Hizo", "Hiciste").replace("Probó", "Probaste").replace("Repitió", "Repetiste").replace("su ", "tu "); }
  function insigniasDe(regs) {
    var r = regs.slice().sort(function (x, y) { return x.t - y.t; });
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
  function rejillaInsignias(tiene, tu) {
    var ins = el("div", { class: "insignias" });
    INSIGNIAS.forEach(function (i) {
      var si = !!tiene[i.id];
      ins.appendChild(el("div", { class: "insignia" + (si ? "" : " apagada"), title: tu ? tuTexto(i.texto) : i.texto }, [
        el("span", { "aria-hidden": "true", texto: si ? i.emoji : "🔒" }), el("strong", { texto: i.nombre }), el("small", { texto: tu ? tuTexto(i.texto) : i.texto })]));
    });
    return ins;
  }
  function avatarHTML(e, fondo, acc, grande) {
    var f = (H.avatar && H.avatar.fondos || []).find(function (x) { return x.id === fondo; });
    return el("div", { class: "avatar" + (grande ? " grande" : ""), style: "background:" + (f ? f.color : "var(--lavanda)"), "aria-hidden": "true" }, [
      el("span", { class: "avatar-e", texto: e || "🌱" }), acc ? el("span", { class: "avatar-acc", texto: acc }) : null]);
  }

  /* =====================================================================
     MI PERFIL (alumno)
     ===================================================================== */
  function miPerfil(raiz) {
    var N = window.TFNube, av = leer("tf-avatar", {}), nombre = leer("tf-mi-nombre", "");
    var alumno = N ? N.alumno.actual() : null, perfil = null;
    if (!av.f) av.f = "lavanda";

    function emoji() { return (alumno && alumno.e) || av.e || ""; }
    function pinta() {
      var p = leer("tf-progreso", { estrellas: {}, hechas: [], dias: [], insignias: {} });
      p.hechas = p.hechas || []; p.estrellas = p.estrellas || {}; p.insignias = p.insignias || {};
      var flores = p.hechas.length, est = Object.keys(p.estrellas).reduce(function (s, k) { return s + p.estrellas[k]; }, 0);
      raiz.innerHTML = "";

      // Saludo con el avatar
      var hola = nombre ? "¡Hola, " + nombre + "!" : "¡Hola! ¿Cómo te llamas?";
      var inp = el("input", { type: "text", id: "mi-nombre", maxlength: "30", autocomplete: "off", value: nombre, placeholder: "Tu nombre o un apodo" });
      var cab = el("section", { class: "tarjeta perfil-cab" }, [
        avatarHTML(emoji(), av.f, av.a, true),
        el("div", { class: "perfil-hola" }, [
          el("div", { class: "lluvi-dice" }, [el("img", { src: "mascota/lluvi-feliz.svg", alt: "", width: "56", height: "54" }), el("p", { texto: hola + (flores ? " Ya tienes " + flores + (flores === 1 ? " flor" : " flores") + " en tu jardín." : " Soy Lluvi. Juntos vamos a hacer crecer tu jardín.") })]),
          el("label", { for: "mi-nombre", texto: "Mi nombre" }),
          el("div", { class: "fila-input" }, [inp, el("button", { type: "button", class: "boton chico", onclick: function () {
            nombre = inp.value.trim().slice(0, 30); guardar("tf-mi-nombre", nombre); pinta();
            if (nombre) hablar("¡Hola, " + nombre + "!");
          } }, ["Guardar"])]),
          botonVoz(function () { return hola + " Tienes " + flores + " flores y " + est + " estrellas."; })
        ])
      ]);
      raiz.appendChild(cab);

      // Avatar
      var sec = el("section", { class: "tarjeta" }, [el("h2", { texto: "🎨 Mi avatar" })]);
      if (alumno && alumno.e) {
        sec.appendChild(el("p", { class: "suave", texto: "Tu dibujo va con tu código: " + alumno.e + ". Puedes cambiar el color y el accesorio." }));
      } else {
        sec.appendChild(el("h3", { texto: "Elige tu dibujo" }));
        var em = el("div", { class: "emojis-elige", role: "radiogroup", "aria-label": "Tu dibujo" });
        (H.identidad || []).forEach(function (e) {
          em.appendChild(el("button", { type: "button", role: "radio", "aria-checked": String(e === av.e), "aria-label": e, onclick: function () {
            av.e = e; guardar("tf-avatar", av);
            if (alumno && N && !alumno.e) N.alumno.ponEmoji(e).then(function () { alumno = N.alumno.actual(); pinta(); }).catch(function () {});
            pinta();
          } }, [e]));
        });
        sec.appendChild(em);
        if (alumno) sec.appendChild(el("p", { class: "suave", texto: "Ojo: con tu código, el primer dibujo que elijas se queda para siempre." }));
      }
      sec.appendChild(el("h3", { texto: "Color de fondo" }));
      var fon = el("div", { class: "fondos", role: "radiogroup", "aria-label": "Color de fondo" });
      (H.avatar.fondos || []).forEach(function (f) {
        fon.appendChild(el("button", { type: "button", role: "radio", "aria-checked": String(f.id === av.f), "aria-label": f.nombre, title: f.nombre, style: "background:" + f.color, onclick: function () { av.f = f.id; guardar("tf-avatar", av); pinta(); } }));
      });
      sec.appendChild(fon);
      sec.appendChild(el("h3", { texto: "Accesorios" }));
      sec.appendChild(el("p", { class: "suave", texto: "Ganas accesorios nuevos cuando crecen las flores de tu jardín." }));
      var acc = el("div", { class: "accesorios", role: "radiogroup", "aria-label": "Accesorio" });
      (H.avatar.accesorios || []).forEach(function (a) {
        var libre = flores >= a.f;
        acc.appendChild(el("button", { type: "button", role: "radio", "aria-checked": String((av.a || "") === a.e), disabled: libre ? null : "disabled", onclick: function () { av.a = a.e; guardar("tf-avatar", av); pinta(); } }, [
          el("span", { class: "acc-e", "aria-hidden": "true", texto: libre ? (a.e || "🚫") : "🔒" }),
          el("small", { texto: libre ? a.nombre : a.nombre + ": te " + (a.f - flores === 1 ? "falta 1 flor" : "faltan " + (a.f - flores) + " flores") })]));
      });
      sec.appendChild(acc);
      raiz.appendChild(sec);

      // Jardín
      var jar = el("section", { class: "tarjeta" }, [el("h2", { texto: "🌷 Mi jardín" })]);
      jar.appendChild(el("div", { class: "stats" }, [
        el("div", { class: "tarjeta rosa" }, [el("strong", { texto: String(flores) }), el("small", { texto: "flores" })]),
        el("div", { class: "tarjeta amarillo" }, [el("strong", { texto: String(est) }), el("small", { texto: "estrellas" })]),
        el("div", { class: "tarjeta durazno" }, [el("strong", { texto: String((p.dias || []).length) }), el("small", { texto: (p.dias || []).length === 1 ? "día de juego" : "días de juego" })])]));
      var j = el("div", { class: "jardin", "aria-label": "Tu jardín tiene " + flores + " flores" });
      if (!flores) j.appendChild(el("p", { texto: "Tu jardín espera su primera flor. ¡Termina una actividad para sembrarla!" }));
      p.hechas.slice(0, 40).reverse().forEach(function (h, k) { j.appendChild(el("span", { class: "flor", texto: florDe(h.s, k) })); });
      jar.appendChild(j);
      jar.appendChild(el("div", { class: "botones" }, [el("a", { class: "boton", href: "actividades.html", texto: "⭐ Ir a mis actividades" }), el("a", { class: "boton sec", href: "juegos.html", texto: "🎲 Juegos" })]));
      raiz.appendChild(jar);

      // Insignias
      raiz.appendChild(el("section", { class: "tarjeta" }, [el("h2", { texto: "🏅 Mis insignias" }), rejillaInsignias(p.insignias, true)]));

      // Otros logros
      var lsm = leer("tf-lsm", {}), leo = leer("tf-leo", {}), ap = leer("tf-aprende", {});
      var nLsm = Object.keys(lsm.fin || {}).length, nLeo = Object.keys(leo.hechas || {}).length;
      var nAp = Object.keys(ap).reduce(function (s, k) { return s + (Number(ap[k]) || 0); }, 0);
      raiz.appendChild(el("section", { class: "tarjeta" }, [el("h2", { texto: "📚 Lo que he aprendido" }), el("ul", { class: "logros-lista" }, [
        el("li", {}, [el("span", { "aria-hidden": "true", texto: "🤟 " }), el("a", { href: "lsm.html", texto: "Manos que hablan" }), ": " + (nLsm ? nLsm + (nLsm === 1 ? " unidad terminada" : " unidades terminadas") : "todavía ninguna unidad")]),
        el("li", {}, [el("span", { "aria-hidden": "true", texto: "🔤 " }), el("a", { href: "leo.html", texto: "¡Leo y escribo!" }), ": " + (nLeo ? nLeo + (nLeo === 1 ? " lección que ya me sé" : " lecciones que ya me sé") : "todavía ninguna lección")]),
        el("li", {}, [el("span", { "aria-hidden": "true", texto: "🧩 " }), el("a", { href: "aprende.html", texto: "Aprende jugando" }), ": " + (nAp ? nAp + (nAp === 1 ? " ronda" : " rondas") : "todavía ninguna ronda")])
      ])]));

      // Código y ajustes
      var cod = el("section", { class: "tarjeta" }, [el("h2", { texto: "🔑 Mi código" })]);
      if (alumno) {
        if (alumno.viejo) cod.appendChild(el("p", { role: "alert" }, ["Tu maestra cambió tu código. Escribe el nuevo en ", el("a", { href: "actividades.html", texto: "Mis actividades" }), " y tu jardín se queda igual."]));
        cod.appendChild(el("p", {}, ["Entraste con tu código ", el("strong", { class: "codigo-chico", "data-privado": "", texto: alumno.c }), ". Así tu maestra ve tu avance."]));
        if (perfil && perfil.nivel && H.niveles[perfil.nivel]) cod.appendChild(el("p", { class: "suave", texto: "Nivel: " + H.niveles[perfil.nivel] }));
        cod.appendChild(dosToques(el("button", { type: "button", class: "boton sec chico" }, ["🚪 Salir de este código"]), "Toca otra vez para salir", function () { N.alumno.salir(); alumno = null; pinta(); }));
      } else {
        cod.appendChild(el("p", { texto: "¿Tu maestra te dio un código? Escríbelo en «Mis actividades» para que ella vea tu avance. Sin código también puedes jugar." }));
        cod.appendChild(el("a", { class: "boton sec chico", href: "actividades.html", texto: "Escribir mi código" }));
        var niv = leer("tf-nivel", "todos"), chips = el("div", { class: "chips-filtro", role: "group", "aria-label": "Mi nivel" });
        ["preescolar", "primaria", "secundaria"].forEach(function (k) {
          chips.appendChild(el("button", { type: "button", "aria-pressed": String(niv === k), onclick: function () { guardar("tf-nivel", k); pinta(); } }, [H.niveles[k] || k]));
        });
        cod.appendChild(el("h3", { texto: "Mi nivel" }));
        cod.appendChild(chips);
      }
      raiz.appendChild(cod);
      raiz.appendChild(el("section", { class: "tarjeta" }, [el("h2", { texto: "⚙️ Mis ajustes" }), el("div", { class: "botones" }, [
        el("button", { type: "button", class: "boton sec", onclick: function () { var b = document.querySelector(".acc-boton"); if (b) b.click(); } }, ["♿ Letra, colores y voz"]),
        window.TFPerfil ? el("button", { type: "button", class: "boton sec", onclick: function () { TFPerfil.abrir(); } }, ["🙋 ¿Quién soy?"]) : null,
        el("a", { class: "boton sec", href: "calma.html", texto: "🍃 Rincón de calma" })])]));
    }
    pinta();
    if (alumno && N) N.alumno.perfil().then(function (p) { perfil = p; alumno = N.alumno.actual(); pinta(); }).catch(function () {});
  }

  /* =====================================================================
     CONTROL PARENTAL (familia)
     ===================================================================== */
  function controlParental(raiz) {
    var N = window.TFNube;
    var hijos = leer("tf-hijos", []), sel = Math.min(leer("tf-hijo-sel", 0), Math.max(0, hijos.length - 1)), agregando = !hijos.length;
    var DIA = 86400000;

    function formulario() {
      var caja = el("section", { class: "tarjeta" }, [el("h2", { texto: hijos.length ? "➕ Agregar a otro hijo o hija" : "Para empezar" })]);
      caja.appendChild(el("p", { texto: "Escriban el nombre de su hijo o hija y el código de 6 letras y números que les dio la maestra (viene en su tarjeta)." }));
      var n = el("input", { type: "text", id: "f-nombre", maxlength: "30", autocomplete: "off", placeholder: "Ej. Sofía" });
      var c = el("input", { type: "text", id: "f-codigo", maxlength: "7", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", placeholder: "Ej. AB3K7P", class: "codigo-input" });
      var msg = el("p", { class: "retro mal", role: "alert", hidden: "hidden" });
      var b = el("button", { type: "submit", class: "boton" }, ["Ver su avance"]);
      var f = el("form", { class: "form-familia", onsubmit: function (ev) {
        ev.preventDefault();
        var nom = n.value.trim().slice(0, 30), cod = N.limpiaCodigo(c.value);
        msg.hidden = true;
        if (!nom) { msg.textContent = "Escriban el nombre."; msg.hidden = false; n.focus(); return; }
        if (cod.length !== 6) { msg.textContent = "El código tiene 6 letras y números."; msg.hidden = false; c.focus(); return; }
        b.disabled = true; b.textContent = "Buscando…";
        N.familia.ver(cod).then(function () {
          hijos = hijos.filter(function (h) { return h.c !== cod; }); hijos.push({ n: nom, c: cod });
          guardar("tf-hijos", hijos); sel = hijos.length - 1; guardar("tf-hijo-sel", sel); agregando = false; pinta();
        }).catch(function (e) {
          var m = String(e && e.message);
          msg.textContent = m === "no existe" ? "No encontramos ese código. Revísenlo en la tarjeta o pregúntenle a la maestra." :
            m === "sin configuración" ? "El sitio todavía no está conectado para ver avances. Pregunten a la maestra." :
            "No pudimos revisar el código. Revisen su internet e intenten otra vez.";
          msg.hidden = false; b.disabled = false; b.textContent = "Ver su avance";
        });
      } }, [el("label", { for: "f-nombre", texto: "Nombre de su hijo o hija" }), n, el("label", { for: "f-codigo", texto: "Código que les dio la maestra" }), c, msg,
        el("div", { class: "botones" }, [b, hijos.length ? el("button", { type: "button", class: "boton sec", onclick: function () { agregando = false; pinta(); } }, ["Cancelar"]) : null])]);
      caja.appendChild(f);
      caja.appendChild(el("p", { class: "suave", texto: "🔒 El nombre se queda solo en este celular." }));
      return caja;
    }

    function pinta() {
      raiz.innerHTML = "";
      if (!N || !(N.configurado || N.local)) {
        raiz.appendChild(el("p", { class: "tarjeta amarillo", texto: "El sitio todavía no está conectado para ver avances. Mientras, pueden usar el Diario de logros y el cuestionario «Tiempo juntos»." }));
        return;
      }
      if (hijos.length > 1 || (hijos.length && !agregando)) {
        var tabs = el("div", { class: "chips-filtro hijos", role: "group", "aria-label": "Hijos" });
        hijos.forEach(function (h, i) {
          tabs.appendChild(el("button", { type: "button", "aria-pressed": String(!agregando && i === sel), onclick: function () { sel = i; guardar("tf-hijo-sel", i); agregando = false; pinta(); } }, [h.n]));
        });
        tabs.appendChild(el("button", { type: "button", "aria-pressed": String(agregando), onclick: function () { agregando = true; pinta(); } }, ["➕ Otro"]));
        raiz.appendChild(tabs);
      }
      if (agregando || !hijos.length) { raiz.appendChild(formulario()); return; }
      var h = hijos[sel], zona = el("div", { "aria-live": "polite" }, [el("p", { class: "suave", texto: "Buscando el avance de " + h.n + "…" })]);
      raiz.appendChild(zona);
      N.familia.ver(h.c).then(function (d) { zona.innerHTML = ""; vista(zona, h, d); }).catch(function (e) {
        zona.innerHTML = "";
        var m = String(e && e.message);
        zona.appendChild(el("p", { class: "tarjeta amarillo", texto: m === "no existe" ? "Este código ya no existe. Puede que la maestra lo haya cambiado: pídanle el nuevo." : "No pudimos traer el avance. Revisen su internet e intenten otra vez." }));
        zona.appendChild(el("div", { class: "botones" }, [el("button", { type: "button", class: "boton sec", onclick: pinta }, ["🔄 Intentar otra vez"]), quitar(h)]));
      });
    }

    function quitar(h) {
      return dosToques(el("button", { type: "button", class: "boton sec peligro" }, ["🗑️ Quitar de este celular"]), "Toca otra vez para quitar", function () {
        hijos = hijos.filter(function (x) { return x.c !== h.c; }); guardar("tf-hijos", hijos); sel = 0; guardar("tf-hijo-sel", 0); agregando = !hijos.length; pinta();
      });
    }

    function titulo(a) {
      var t = H.titulos && H.titulos[a];
      if (t) return t;
      var p = (a || "").split(":")[0];
      return (H.prefijos && H.prefijos[p]) || "Actividad";
    }

    function resumen(regs) {
      var ok = 0, tot = 0, dias = {};
      regs.forEach(function (r) { ok += Number(r.ok) || 0; tot += Number(r.tot) || 0; dias[new Date(r.t).toDateString()] = 1; });
      return { n: regs.length, pct: tot ? Math.round(ok / tot * 100) : null, dias: Object.keys(dias).length };
    }

    function estadoDe(todos, r14) {
      if (!todos.length) return "sin_datos";
      if (!r14.n) return "pausa";
      if (r14.pct != null && r14.pct < 55) return "apoyo";
      if (r14.n >= 6 && r14.dias >= 3 && (r14.pct == null || r14.pct >= 80)) return "muy_bien";
      return "bien";
    }

    function vista(zona, h, d) {
      var p = d.perfil || {}, ahora = Date.now();
      var todos = Object.keys(d.progreso).map(function (k) { return d.progreso[k]; }).filter(function (r) { return r && r.t; }).sort(function (x, y) { return y.t - x.t; });
      var r14 = resumen(todos.filter(function (r) { return r.t >= ahora - 14 * DIA; }));
      var rAntes = resumen(todos.filter(function (r) { return r.t < ahora - 14 * DIA && r.t >= ahora - 28 * DIA; }));
      var clave = estadoDe(todos, r14), E = H.estados[clave], nombre = h.n;

      zona.appendChild(el("section", { class: "tarjeta hijo-cab" }, [
        avatarHTML(p.e, "lavanda", "", false),
        el("div", {}, [el("h2", { texto: nombre }), el("p", { class: "suave", texto: [H.niveles[p.nivel], "Código " + h.c].filter(Boolean).join(" · ") })])]));

      // Mensaje según cómo va
      var est = el("section", { class: "tarjeta estado " + E.color }, [
        el("p", { class: "estado-emoji", "aria-hidden": "true", texto: E.emoji }),
        el("h2", { texto: pon(nombre, E.titulo) }), el("p", { texto: E.padres })]);
      if ((E.consejos_padres || []).length) {
        est.appendChild(el("h3", { texto: "Ideas para ustedes" }));
        est.appendChild(el("ul", {}, E.consejos_padres.map(function (x) { return el("li", { texto: x }); })));
      }
      zona.appendChild(est);

      // Números de las últimas dos semanas
      if (todos.length) {
        zona.appendChild(el("h2", { texto: "📊 Últimas dos semanas" }));
        zona.appendChild(el("div", { class: "stats cuatro" }, [
          el("div", { class: "tarjeta rosa" }, [el("strong", { texto: String(r14.n) }), el("small", { texto: "actividades" })]),
          el("div", { class: "tarjeta cielo" }, [el("strong", { texto: String(r14.dias) }), el("small", { texto: "días que practicó" })]),
          el("div", { class: "tarjeta amarillo" }, [el("strong", { texto: r14.pct == null ? "–" : r14.pct + "%" }), el("small", { texto: "aciertos" })]),
          el("div", { class: "tarjeta menta" }, [el("strong", { texto: String(todos.length) }), el("small", { texto: "flores en total" })])]));
        var comp = !rAntes.n ? "" : r14.n > rAntes.n ? "Practicó más que en las dos semanas anteriores (" + rAntes.n + "). ¡Díganselo!" :
          r14.n < rAntes.n ? "Practicó menos que en las dos semanas anteriores (" + rAntes.n + ")." :
          "Practicó lo mismo que en las dos semanas anteriores.";
        if (comp) zona.appendChild(el("p", { class: "suave", texto: comp }));

        zona.appendChild(el("details", { class: "tarjeta plegable" }, [el("summary", { texto: "¿Qué dicen y qué no dicen estos números?" }), el("ul", {}, [
          el("li", { texto: "Cuentan lo que terminó en este sitio con su código. No cuentan lo que hace en la libreta, en casa o jugando sin código." }),
          el("li", { texto: "Pocos días o pocos aciertos no quieren decir que no aprende. Puede haber cambiado de tema, estar cansado o no tener internet." }),
          el("li", { texto: "No son una calificación ni un diagnóstico, y no sirven para compararlo con otros niños." }),
          el("li", { texto: "Si algo le preocupa, pregúntele a la maestra qué ha visto en clase." })])]));

        // Avance por semana (8 semanas)
        var sem = [], max = 1;
        for (var i = 7; i >= 0; i--) {
          var desde = ahora - (i + 1) * 7 * DIA, hasta = ahora - i * 7 * DIA;
          var n = todos.filter(function (r) { return r.t >= desde && r.t < hasta; }).length;
          sem.push({ n: n, d: desde }); max = Math.max(max, n);
        }
        var graf = el("div", { class: "semanas", role: "img", "aria-label": "Actividades por semana, de hace 8 semanas a esta: " + sem.map(function (s) { return s.n; }).join(", ") });
        sem.forEach(function (s, k) {
          graf.appendChild(el("div", { class: "semana" }, [el("span", { class: "barra-n", texto: String(s.n) }), el("span", { class: "barra", style: "height:" + Math.max(4, Math.round(s.n / max * 100)) + "%" }),
            el("small", { texto: k === 7 ? "Esta" : fecha(s.d + DIA) })]));
        });
        zona.appendChild(el("section", { class: "tarjeta" }, [el("h3", { texto: "Actividades por semana" }), graf]));
      }

      // Para leer con el niño
      var paraHijo = pon(nombre, E.hijo);
      var cajaH = el("section", { class: "tarjeta lavanda para-hijo" }, [el("h2", { texto: "💬 Para leer con " + nombre }),
        el("div", { class: "lluvi-dice" }, [el("img", { src: "mascota/lluvi-" + (clave === "apoyo" || clave === "pausa" ? "calma" : "feliz") + ".svg", alt: "", width: "60", height: "58" }), el("p", { texto: paraHijo })])]);
      if ((E.consejos_hijo || []).length) cajaH.appendChild(el("ul", {}, E.consejos_hijo.map(function (x) { return el("li", { texto: x }); })));
      cajaH.appendChild(botonVoz(function () { return nombre + ". " + paraHijo + " " + (E.consejos_hijo || []).join(" "); }));
      zona.appendChild(cajaH);

      // Mensaje de la maestra
      if (p.fam && p.fam.x) {
        zona.appendChild(el("section", { class: "tarjeta amarillo" }, [el("h2", { texto: "✉️ Mensaje de la maestra" }), el("p", { class: "mensaje-maestra", texto: p.fam.x }), el("small", { class: "suave", texto: fechaLarga(p.fam.t) })]));
      }

      // Tareas
      var tareas = p.tareas ? Object.keys(p.tareas).map(function (k) { return p.tareas[k]; }) : [];
      if (tareas.length) {
        var lt = el("ul", { class: "tareas-familia" });
        tareas.sort(function (x, y) { return y.t - x.t; }).forEach(function (t) {
          var ficha = t.a.indexOf("material:") === 0;
          var hecha = !ficha && todos.some(function (r) { return r.a === t.a && r.t >= t.t; });
          lt.appendChild(el("li", { class: hecha ? "hecha" : "" }, [el("span", { "aria-hidden": "true", texto: ficha ? "📄 " : hecha ? "✅ " : "⏳ " }),
            el("span", { texto: (t.ti || titulo(t.a)) + (ficha ? " (hoja para imprimir)" : hecha ? " · hecha" : " · pendiente") })]));
        });
        zona.appendChild(el("section", { class: "tarjeta" }, [el("h2", { texto: "📌 Lo que dejó la maestra" }), lt,
          el("a", { class: "boton sec chico", href: "actividades.html", texto: "Abrir «Mis actividades»" })]));
      }

      // Insignias
      if (todos.length) zona.appendChild(el("section", { class: "tarjeta" }, [el("h2", { texto: "🏅 Insignias de " + nombre }), rejillaInsignias(insigniasDe(todos), false)]));

      // Últimas actividades
      if (todos.length) {
        var MODO = { clase: "en clase", familia: "con la familia", solo: "solo" };
        var lu = el("ul", { class: "ultimas" });
        todos.slice(0, 10).forEach(function (r) {
          lu.appendChild(el("li", {}, [el("span", { class: "u-est", "aria-label": (r.s || 0) + " estrellas", texto: "⭐".repeat(r.s || 0) || "🌿" }),
            el("span", {}, [el("strong", { texto: titulo(r.a) }), el("small", { class: "suave", texto: " · " + fechaLarga(r.t) + (MODO[r.m] ? " · " + MODO[r.m] : "") + (r.tot ? " · " + (r.ok || 0) + " de " + r.tot : "") })])]));
        });
        zona.appendChild(el("section", { class: "tarjeta" }, [el("h2", { texto: "🕑 Últimas actividades" }), lu]));
      }

      zona.appendChild(el("div", { class: "botones no-imprimir" }, [
        el("button", { type: "button", class: "boton sec", onclick: pinta }, ["🔄 Actualizar"]),
        el("button", { type: "button", class: "boton sec", onclick: function () { print(); } }, ["🖨️ Imprimir"]),
        el("a", { class: "boton sec", href: "diario.html", texto: "🌟 Diario de logros" }),
        el("a", { class: "boton sec", href: "buzon.html", texto: "📬 Escribir a la maestra" }),
        quitar(h)]));
    }
    pinta();
  }

  /* =====================================================================
     TIEMPO JUNTOS (cuestionario para la familia)
     ===================================================================== */
  function tiempoJuntos(raiz) {
    var T = window.TF_TIEMPO;
    if (!T) return;
    var CLAVE = "tf-tiempo-juntos", OPC = [["0", "Nunca"], ["1", "A veces"], ["2", "Seguido"]];
    var dat = leer(CLAVE, {}); dat.h = dat.h || [];
    var resp = (dat.r || "").split(""), viendo = false;
    var areas = {}; T.areas.forEach(function (a) { areas[a.id] = a; });

    function guarda() { dat.r = resp.join(""); guardar(CLAVE, dat); }
    function contestadas() { return T.preguntas.filter(function (_, i) { return resp[i] === "0" || resp[i] === "1" || resp[i] === "2"; }).length; }

    function pinta() {
      raiz.innerHTML = "";
      if (viendo) return resultado();
      var hechas = contestadas();
      var prog = el("p", { class: "tj-avance", "aria-live": "polite", texto: "Llevan " + hechas + " de " + T.preguntas.length });
      raiz.appendChild(prog);
      T.areas.forEach(function (a) {
        var sec = el("section", { class: "tarjeta tj-area" }, [el("h2", { texto: a.emoji + " " + a.titulo })]);
        T.preguntas.forEach(function (q, i) {
          if (q.a !== a.id) return;
          var grupo = el("div", { class: "tj-opciones", role: "radiogroup", "aria-labelledby": "tj-p" + i });
          OPC.forEach(function (o) {
            grupo.appendChild(el("button", { type: "button", role: "radio", class: "tj-o tj-" + o[0], "aria-checked": String(resp[i] === o[0]), onclick: function () {
              resp[i] = o[0]; for (var k = 0; k < T.preguntas.length; k++) if (resp[k] == null || resp[k] === "") resp[k] = "-";
              guarda();
              grupo.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-checked", "false"); }); this.setAttribute("aria-checked", "true");
              var n = contestadas(); prog.textContent = "Llevan " + n + " de " + T.preguntas.length; ver.disabled = n < T.preguntas.length;
            } }, [o[1]]));
          });
          sec.appendChild(el("div", { class: "tj-pregunta" }, [el("p", { id: "tj-p" + i, texto: (i + 1) + ". " + q.p }), grupo]));
        });
        raiz.appendChild(sec);
      });
      var ver = el("button", { type: "button", class: "boton", disabled: hechas < T.preguntas.length ? "disabled" : null, onclick: function () {
        if (contestadas() < T.preguntas.length) return;
        dat.h.push({ t: Date.now(), r: resp.join("") }); dat.h = dat.h.slice(-12); guarda();
        viendo = true; pinta(); window.scrollTo(0, raiz.offsetTop - 80);
      } }, ["Ver resultado"]);
      raiz.appendChild(el("div", { class: "botones" }, [ver]));
      if (dat.h.length) raiz.appendChild(el("p", { class: "suave" }, ["Ya lo contestaron antes. ", el("button", { type: "button", class: "enlace", onclick: function () { resp = dat.h[dat.h.length - 1].r.split(""); viendo = true; pinta(); } }, ["Ver el último resultado"])]));
    }

    function puntos(r) {
      var por = {}, tot = 0;
      T.preguntas.forEach(function (q, i) {
        por[q.a] = por[q.a] || { s: 0, n: 0 };
        var v = Number(r[i]) || 0; por[q.a].s += v; por[q.a].n += 2; tot += v;
      });
      return { pct: Math.round(tot / (T.preguntas.length * 2) * 100), por: por };
    }

    function resultado() {
      var P = puntos(resp), R = T.resultados.find(function (x) { return P.pct >= x.min; }) || T.resultados[T.resultados.length - 1];
      var ult = dat.h[dat.h.length - 1], ant = dat.h.length > 1 ? dat.h[dat.h.length - 2] : null;
      raiz.appendChild(el("section", { class: "tarjeta menta tj-resultado" }, [
        el("p", { class: "estado-emoji", "aria-hidden": "true", texto: R.emoji }), el("h2", { texto: R.titulo }),
        el("p", { class: "tj-pct", texto: P.pct + " de 100" }), el("p", { texto: R.texto }),
        ult ? el("small", { class: "suave", texto: "Contestado el " + fechaLarga(ult.t) }) : null,
        ant ? el("p", { class: "suave", texto: "La vez pasada (" + fechaLarga(ant.t) + ") sacaron " + puntos(ant.r.split("")).pct + " de 100." }) : null]));
      raiz.appendChild(el("h2", { texto: "Por área" }));
      T.areas.forEach(function (a) {
        var x = P.por[a.id], pct = x && x.n ? Math.round(x.s / x.n * 100) : 0;
        var et = pct >= 80 ? ["🌳", "Muy bien", "menta"] : pct >= 50 ? ["🌷", "Van bien", "cielo"] : ["🌱", "Aquí pueden crecer", "durazno"];
        var d = el("details", { class: "tarjeta tj-res-area " + et[2] }, [
          el("summary", {}, [el("span", { texto: a.emoji + " " + a.titulo }), el("span", { class: "tj-etiqueta", texto: et[0] + " " + et[1] })]),
          el("div", { class: "tj-barra", role: "img", "aria-label": pct + " de 100" }, [el("span", { style: "width:" + pct + "%" })]),
          el("h3", { texto: "Ideas para esta semana" }),
          el("ul", {}, a.consejos.map(function (c) { return el("li", { texto: c }); }))]);
        if (pct < 80) d.setAttribute("open", "");
        raiz.appendChild(d);
      });
      raiz.appendChild(el("p", { class: "tarjeta lavanda", texto: "Elijan una o dos ideas y pruébenlas unas semanas. Vuelvan a contestar el cuestionario en un mes para ver cómo cambió." }));
      raiz.appendChild(el("div", { class: "botones no-imprimir" }, [
        el("button", { type: "button", class: "boton sec", onclick: function () { print(); } }, ["🖨️ Imprimir"]),
        el("button", { type: "button", class: "boton sec", onclick: function () { resp = []; dat.r = ""; guardar(CLAVE, dat); viendo = false; pinta(); window.scrollTo(0, 0); } }, ["↩️ Volver a contestar"]),
        el("a", { class: "boton sec", href: "control-parental.html", texto: "👨‍👩‍👧 Ver su avance en clase" })]));
    }
    pinta();
  }

  var a = document.getElementById("perfil-app"); if (a) miPerfil(a);
  var b = document.getElementById("familia-app"); if (b) controlParental(b);
  var c = document.getElementById("tiempo-app"); if (c) tiempoJuntos(c);
})();

/* ¡Leo y escribo!: escuchar letras y sílabas, juegos de conciencia fonológica, avance y certificado.
   El avance se guarda en este celular (tf-leo). Terminar una letra suma una flor al jardín. */
(function () {
  var CLAVE = "tf-leo";
  function lee() { try { return JSON.parse(localStorage.getItem(CLAVE) || "{}"); } catch (e) { return {}; } }
  var datos = lee(); datos.hechas = datos.hechas || {};
  function guarda() { try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch (e) {} }
  var vozES = null;
  function hablar(t, lento) {
    if (!("speechSynthesis" in window) || !t) return;
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(t); u.lang = "es-MX"; u.rate = lento ? 0.6 : 0.85;
    if (!vozES) vozES = speechSynthesis.getVoices().filter(function (v) { return /^es/i.test(v.lang); })[0];
    if (vozES) u.voice = vozES;
    speechSynthesis.speak(u);
  }
  if ("speechSynthesis" in window) speechSynthesis.onvoiceschanged = function () { vozES = null; };
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-di]"); if (b) hablar(b.dataset.di, b.hasAttribute("data-lento"));
  });
  function vocal(s) { var m = String(s).normalize("NFD").toLowerCase().match(/[aeiou]/g); return m ? m[m.length - 1] : ""; }
  function el(tag, attrs, hijos) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === "texto") n.textContent = attrs[k]; else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]); else n.setAttribute(k, attrs[k]); });
    (hijos || []).forEach(function (h) { if (h) n.appendChild(typeof h === "string" ? document.createTextNode(h) : h); });
    return n;
  }
  function burbuja(s, extra) { return el("button", Object.assign({ type: "button", class: "burbuja v-" + vocal(s) }, extra || {}), [s]); }

  // Hub: marcar letras hechas
  document.querySelectorAll("[data-leo-id]").forEach(function (a) { if (datos.hechas[a.dataset.leoId]) a.classList.add("hecha"); });

  /* ---------- juegos del hub ---------- */
  var zona = document.getElementById("leo-juego");
  if (zona && window.TF_LEO) {
    var J = window.TF_LEO, POR_RONDA = 5, ronda = 0, hechos = 0, ok = 0, fallo = false, vista = 0, cualJuego = "silabas";
    function mezcla(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function aviso(ok, txt) { var p = zona.querySelector(".leo-aviso"); p.textContent = (ok ? "✅ " : "🤔 ") + txt; p.className = "leo-aviso " + (ok ? "bien" : "otra"); }
    // Rondas de 5, como en los demás juegos: el alumno decide cuándo seguir y al final sale su flor.
    function empieza(k) { cualJuego = k; ronda = Math.floor(Math.random() * 1000); hechos = 0; ok = 0; JUEGOS[k](); }
    function marco(titulo, ayuda, sinCuenta) {
      vista++; fallo = false; zona.innerHTML = "";
      zona.appendChild(el("h3", { texto: titulo }));
      zona.appendChild(el("div", { class: "consigna" }, [el("p", { texto: ayuda }), "speechSynthesis" in window ? el("button", { type: "button", class: "voz", "aria-label": "Escuchar qué hay que hacer", "data-di": ayuda, texto: "🔊" }) : null]));
      if (!sinCuenta) zona.appendChild(el("p", { class: "suave", texto: "Pregunta " + (hechos + 1) + " de " + POR_RONDA }));
      var c = el("div", { class: "leo-centro" }); zona.appendChild(c);
      zona.appendChild(el("p", { class: "leo-aviso", role: "status", "aria-live": "polite" }));
      return c;
    }
    function acierto(c, txt) {
      aviso(true, txt); if (!fallo) ok++; hechos++; ronda++;
      c.querySelectorAll("button:not([data-di])").forEach(function (b) { b.disabled = true; });
      var b = el("button", { type: "button", class: "boton siguiente", texto: hechos >= POR_RONDA ? TFJardin.TERMINAR : TFJardin.SIGUIENTE, onclick: function () {
        if (hechos < POR_RONDA) return JUEGOS[cualJuego]();
        vista++; zona.innerHTML = "";
        zona.appendChild(TFJardin.tarjetaFin({ r: TFJardin.anotar({ id: "leo-juego:" + cualJuego, tipo: "leo-juego", ok: ok, tot: POR_RONDA }), titulo: "¡Terminaste la ronda!", detalle: "Aciertos: " + ok + " de " + POR_RONDA,
          otraVez: function () { empieza(cualJuego); }, salir: { href: "#letras", texto: "🔤 Ver las letras" } }));
        hablar("¡Muy bien!");
      } });
      zona.appendChild(b); b.focus({ preventScroll: true }); b.scrollIntoView({ block: "nearest" });
    }
    function casi(b, txt) { fallo = true; b.disabled = true; aviso(false, txt); }
    var JUEGOS = {
      silabas: function () {
        var x = J.silabas[ronda % J.silabas.length], c = marco("👏 Aplaudo las sílabas", "Di la palabra aplaudiendo cada pedacito. ¿Cuántos aplausos son?");
        c.appendChild(el("button", { type: "button", class: "leo-dibujo", "data-di": x[1] }, [el("span", { "aria-hidden": "true", texto: x[0] }), x[1]]));
        var b = el("div", { class: "botones centro" }); c.appendChild(b);
        [1, 2, 3, 4].forEach(function (n) {
          b.appendChild(el("button", { type: "button", class: "boton sec", onclick: function () {
            if (n === x[2]) { acierto(c, "¡Sí! " + x[1] + " tiene " + n + (n > 1 ? " sílabas." : " sílaba.")); hablar(x[1], true); }
            else casi(this, "Casi. Aplaude otra vez despacio.");
          } }, [Array(n + 1).join("👏") + " " + n]));
        });
      },
      inicio: function () {
        var todas = J.dibujos, x = todas[Math.floor(Math.random() * todas.length)], ini = x[1].normalize("NFD")[0].toLowerCase();
        var otras = mezcla("aeioumpslntdrfbcgj".split("").filter(function (l) { return l !== ini; })).slice(0, 2);
        var c = marco("👂 ¿Cómo empieza?", "Escucha la palabra y toca la letra con la que empieza.");
        c.appendChild(el("button", { type: "button", class: "leo-dibujo", "data-di": x[1] }, [el("span", { "aria-hidden": "true", texto: x[0] }), "🔊"]));
        var b = el("div", { class: "botones centro" }); c.appendChild(b);
        mezcla([ini].concat(otras)).forEach(function (l) {
          b.appendChild(burbuja(l, { onclick: function () {
            if (l === ini) acierto(c, "¡Sí! «" + x[1] + "» empieza con " + l + ".");
            else casi(this, "Escucha otra vez el primer sonido.");
          } }));
        });
        hablar(x[1]);
      },
      rimas: function () {
        var x = J.rimas[ronda % J.rimas.length], c = marco("🎵 ¿Qué rima?", "Riman las palabras que terminan igual. ¿Cuál rima con la primera?");
        c.appendChild(el("button", { type: "button", class: "leo-dibujo", "data-di": x[1] }, [el("span", { "aria-hidden": "true", texto: x[0] }), x[1]]));
        var otra = J.rimas[(ronda + 1 + Math.floor(Math.random() * (J.rimas.length - 1))) % J.rimas.length];
        if (otra === x) otra = J.rimas[(ronda + 1) % J.rimas.length];
        var b = el("div", { class: "botones centro" }); c.appendChild(b);
        mezcla([[x[2], x[3], true], [otra[0], otra[1], false]]).forEach(function (o) {
          b.appendChild(el("button", { type: "button", class: "leo-dibujo chico", onclick: function () {
            hablar(o[1]);
            if (o[2]) acierto(c, "¡Sí! " + x[1] + " y " + x[3] + " riman.");
            else casi(this, o[1] + " no termina igual. Prueba la otra.");
          } }, [el("span", { "aria-hidden": "true", texto: o[0] }), o[1]]));
        });
      },
      forma: function () {
        var c = marco("🧩 Forma sílabas", "Toca una consonante y luego una vocal. Escucha la sílaba que formaste.", true);
        var elegida = "m", res = el("p", { class: "leo-resultado", "aria-live": "polite", texto: "m + ? =" });
        var cons = el("div", { class: "botones centro", role: "group", "aria-label": "Consonantes" });
        "m p s l t d n r f b j ñ ch ll".split(" ").forEach(function (l) {
          cons.appendChild(el("button", { type: "button", class: "burbuja", "aria-pressed": l === elegida ? "true" : "false", onclick: function (e) {
            elegida = l; cons.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b === e.currentTarget ? "true" : "false"); });
            res.textContent = l + " + ? ="; hablar(l === "ch" ? "che" : l === "ll" ? "elle" : l, true);
          } }, [l]));
        });
        var voc = el("div", { class: "botones centro", role: "group", "aria-label": "Vocales" });
        "aeiou".split("").forEach(function (v) {
          voc.appendChild(burbuja(v, { onclick: function () { var s = elegida + v; res.textContent = elegida + " + " + v + " = " + s; hablar(s, true); } }));
        });
        c.appendChild(cons); c.appendChild(voc); c.appendChild(res);
      },
      vocales: function () {
        var v = "aeiou"[Math.floor(Math.random() * 5)], c = marco("🎨 Vocales con color", "Escucha la vocal y toca la burbuja que tiene ese sonido.");
        c.appendChild(el("button", { type: "button", class: "boton sec", "data-di": v, "data-lento": "" }, ["🔊 Escuchar otra vez"]));
        var b = el("div", { class: "botones centro" }); c.appendChild(b);
        mezcla("aeiou".split("")).forEach(function (o) {
          b.appendChild(burbuja(o, { class: "burbuja grande v-" + o, onclick: function () {
            if (o === v) acierto(c, "¡Muy bien! Es la " + v + ".");
            else casi(this, "Esa es la " + o + ". Escucha otra vez.");
          } }));
        });
        var esta = vista; setTimeout(function () { if (esta === vista) hablar(v, true); }, 200);
      }
    };
    var chips = document.querySelectorAll("#leo-juegos-chips button");
    chips.forEach(function (b) {
      b.addEventListener("click", function () {
        chips.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        if ("speechSynthesis" in window) speechSynthesis.cancel(); empieza(b.dataset.juego);
      });
    });
    empieza("silabas");
  }

  /* ---------- lección ---------- */
  var lec = document.querySelector("[data-leccion]");
  if (!lec) return;
  var id = lec.dataset.leccion, sils = JSON.parse(lec.dataset.silabas || "[]");
  // ¿Cuál dice…?
  var cual = document.getElementById("cual-dice");
  if (cual && sils.length > 1) {
    var meta = cual.querySelector(".cual-meta"), op = cual.querySelector(".cual-opciones"), avi = cual.querySelector(".leo-aviso"), objetivo = "", bien = 0, listo = false;
    var sig = el("button", { type: "button", class: "boton siguiente", texto: TFJardin.SIGUIENTE, onclick: function () { nueva(); } }); sig.hidden = true; cual.appendChild(sig);
    function nueva() {
      listo = false; sig.hidden = true; avi.textContent = "";
      var pool = sils.slice().sort(function () { return Math.random() - 0.5; }).slice(0, Math.min(4, sils.length));
      objetivo = pool[Math.floor(Math.random() * pool.length)]; op.innerHTML = "";
      pool.forEach(function (s) {
        op.appendChild(burbuja(s, { onclick: function () {
          if (listo) return hablar(s, true);
          if (s === objetivo) { listo = true; bien++; avi.textContent = "✅ ¡Sí! Dice " + s + ". Llevas " + bien + "."; sig.hidden = false; sig.focus({ preventScroll: true }); }
          else avi.textContent = "🤔 Esa dice " + s + ". Escucha otra vez.";
          hablar(s, true);
        } }));
      });
      meta.dataset.di = objetivo; setTimeout(function () { hablar(objetivo, true); }, 300);
    }
    cual.querySelector(".cual-empezar").addEventListener("click", function (e) { e.currentTarget.hidden = true; meta.hidden = false; nueva(); });
  }
  // Terminar
  var fin = document.getElementById("leo-terminar"), cert = document.querySelector(".leo-certificado");
  function pinta() {
    var hecha = !!datos.hechas[id];
    fin.textContent = hecha ? "🌟 ¡Ya la terminaste! (tocar para desmarcar)" : "✅ ¡Ya me la sé!";
    fin.classList.toggle("sec", hecha);
    var grupo = lec.dataset.grupo, ids = JSON.parse(lec.dataset.grupoIds || "[]");
    var completo = ids.length && ids.every(function (x) { return datos.hechas[x]; });
    if (cert) cert.hidden = !completo;
  }
  fin.addEventListener("click", function () {
    if (datos.hechas[id]) { delete datos.hechas[id]; guarda(); pinta(); return; }
    datos.hechas[id] = Date.now(); guarda();
    // La flor de cada letra se gana una sola vez, aunque la desmarque y la vuelva a marcar.
    TFJardin.anotarUnaVez({ id: "leo:" + id, tipo: "leo", ok: 1, tot: 1 });
    hablar("¡Muy bien!"); pinta();
  });
  pinta();
  var cb = document.getElementById("cert-boton");
  if (cb) cb.addEventListener("click", function () {
    TFCertificado({ nombre: document.getElementById("cert-nombre").value.trim(), motivo: "por aprender", titulo: lec.dataset.grupoTitulo,
      pie: "¡Leo y escribo!", adorno: "🌷📖🌷", foco: cb });
  });
})();

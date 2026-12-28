/* Tablero de comunicación y agenda del día (comunicacion.html).
   Todo se queda en el aparato: ajustes y palabras propias en localStorage "tf-tablero", la agenda en "tf-agenda". */
(function () {
  var t = document.getElementById("tablero");
  if (!t) return;
  function $(id) { return document.getElementById(id); }
  function leer(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function crea(tag, clase, texto) { var n = document.createElement(tag); if (clase) n.className = clase; if (texto != null) n.textContent = texto; return n; }
  function dibujo(emoji, arasaac) {
    if (arasaac) { var i = crea("img", "arasaac"); i.src = "arasaac/" + arasaac + ".png"; i.alt = ""; return i; }
    var s = crea("span", "", emoji); s.setAttribute("aria-hidden", "true"); return s;
  }
  function boton(texto, etiqueta, fn) {
    var b = crea("button", "", texto); b.type = "button"; b.setAttribute("aria-label", etiqueta); b.addEventListener("click", fn); return b;
  }

  /* ---------- Voz ---------- */
  // cols: dibujos por fila; oc: escondidas; fav: favoritas (en el orden en que se eligieron); mias: [emoji, palabra]
  var cfg = Object.assign({ cols: 4, oc: [], fav: [], mias: [], voz: true, vol: 10 }, leer("tf-tablero", {}));
  function guardaCfg() {
    try { localStorage.setItem("tf-tablero", JSON.stringify(cfg)); }
    catch (e) { avisa("Este aparato ya no tiene espacio: el cambio no se guardará."); }
  }
  var estado = $("frase-estado"), haySon = "speechSynthesis" in window;
  function avisa(x) { estado.textContent = x || ""; }
  function voces() { return speechSynthesis.getVoices().filter(function (y) { return /^es/i.test(y.lang); }); }
  if (haySon) speechSynthesis.getVoices(); // la primera llamada las pide; llegan después
  function sinVoz() { avisa("Este aparato no pudo hablar. Usa «👁️ Mostrar» para enseñar lo que quieres decir."); }
  function hablar(x) {
    if (!x || !cfg.voz) return;
    if (!haySon) { sinVoz(); return; }
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(x), v = voces();
    u.lang = "es-MX"; u.rate = 0.9; u.volume = cfg.vol / 10;
    if (v.length) u.voice = v.find(function (y) { return /MX|419|US/.test(y.lang); }) || v[0];
    u.onerror = function (e) { if (e.error !== "canceled" && e.error !== "interrupted") sinVoz(); };
    speechSynthesis.speak(u);
  }

  /* ---------- La frase ---------- */
  var MAX = 12, frase = $("frase"), palabras = []; // [emoji, palabra, pictograma]
  function texto() {
    var x = palabras.map(function (w) { return w[1].toLowerCase(); }).join(" ");
    return x.charAt(0).toUpperCase() + x.slice(1);
  }
  function pinta() {
    frase.innerHTML = "";
    if (!palabras.length) frase.appendChild(crea("span", "suave", "Toca los dibujos para armar lo que quieres decir"));
    palabras.forEach(function (w, i) {
      var b = boton("", "Quitar " + w[1], function () { palabras.splice(i, 1); pinta(); avisa("Quité «" + w[1] + "»."); });
      b.className = "frase-picto";
      b.appendChild(dibujo(w[0], w[2])); b.appendChild(crea("small", "", w[1]));
      frase.appendChild(b);
    });
    ["frase-decir", "frase-mostrar", "frase-borra", "frase-limpia"].forEach(function (id) { $(id).disabled = !palabras.length; });
  }
  function agrega(emoji, palabra, a) {
    if (palabras.length >= MAX) { avisa("La frase ya está llena. Quita una palabra para poner otra."); return; }
    palabras.push([emoji, palabra, a]); avisa(""); hablar(palabra); pinta();
    frase.scrollLeft = frase.scrollWidth;
  }

  // En grande, para enseñar la pantalla cuando no hay voz o hay mucho ruido.
  var dlg = $("mostrar");
  function mostrar(x, dibujos) {
    var d = $("mostrar-d"); d.innerHTML = "";
    dibujos.forEach(function (n) { d.appendChild(n); });
    $("mostrar-t").textContent = x;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  }
  function cierra() { if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); }
  dlg.addEventListener("click", cierra);
  document.querySelectorAll(".urgente").forEach(function (b) {
    b.addEventListener("click", function () {
      hablar(b.dataset.frase);
      mostrar(b.dataset.frase, [b.firstElementChild.cloneNode(true)]);
    });
  });
  $("frase-decir").addEventListener("click", function () {
    if (!cfg.voz) { mostrarFrase(); return; }
    hablar(texto());
  });
  function mostrarFrase() { mostrar(texto(), palabras.map(function (w) { return dibujo(w[0], w[2]); })); }
  $("frase-mostrar").addEventListener("click", mostrarFrase);
  $("frase-borra").addEventListener("click", function () { palabras.pop(); pinta(); });
  $("frase-limpia").addEventListener("click", function () { palabras = []; avisa(""); pinta(); });

  /* ---------- El tablero y sus cambios ---------- */
  var modo = "", catVista = "", mias = $("cat-mias"), rejMias = mias.querySelector(".tab-rejilla");
  function clave(b) { return b.closest(".tab-cat").dataset.id + ":" + b.dataset.palabra; }
  function cambia(lista, x) { var i = lista.indexOf(x); if (i >= 0) lista.splice(i, 1); else lista.push(x); return i < 0; }
  function pintaTablero() {
    var todas = {};
    t.style.setProperty("--cols", cfg.cols);
    t.classList.toggle("editando", !!modo);
    t.querySelectorAll(".tab-cat:not(#cat-mias) .picto-btn").forEach(function (b) {
      var k = clave(b), oculta = cfg.oc.indexOf(k) >= 0, fav = cfg.fav.indexOf(k) >= 0;
      todas[k] = b;
      b.hidden = oculta && modo !== "oc";
      b.classList.toggle("escondida", oculta);
      b.classList.toggle("favorita", fav);
      if (modo) b.setAttribute("aria-pressed", String(modo === "oc" ? !oculta : fav)); else b.removeAttribute("aria-pressed");
    });
    rejMias.innerHTML = "";
    cfg.fav.forEach(function (k) {
      if (!todas[k]) return;
      var c = todas[k].cloneNode(true); c.hidden = false; c.className = "picto-btn"; c.removeAttribute("aria-pressed"); c.dataset.fav = k;
      rejMias.appendChild(c);
    });
    cfg.mias.forEach(function (w, i) {
      var b = crea("button", "picto-btn"); b.type = "button"; b.dataset.emoji = w[0]; b.dataset.palabra = w[1]; b.dataset.a = ""; b.dataset.mia = i;
      b.appendChild(dibujo(w[0])); b.appendChild(document.createTextNode(w[1])); rejMias.appendChild(b);
    });
    var hay = rejMias.children.length > 0;
    $("mias-vacia").hidden = hay;
    t.querySelectorAll(".tab-cat").forEach(function (g) {
      if (g === mias) g.hidden = catVista ? catVista !== "mias" : !hay;
      else g.hidden = catVista ? g.dataset.id !== catVista : !modo && !g.querySelector(".picto-btn:not([hidden])");
    });
    document.querySelectorAll("[data-cat]").forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.cat === catVista)); });
    document.querySelectorAll("[data-cols]").forEach(function (x) { x.setAttribute("aria-pressed", String(+x.dataset.cols === cfg.cols)); });
    document.querySelectorAll("[data-modo]").forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.modo === modo)); });
    $("tab-voz").setAttribute("aria-pressed", String(cfg.voz)); $("tab-voz").textContent = cfg.voz ? "🔊 Con voz" : "🔇 Sin voz";
    $("tab-volumen").value = cfg.vol; $("tab-volumen").disabled = !cfg.voz;
  }
  t.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-emoji]");
    if (!b) return;
    if (!modo) { agrega(b.dataset.emoji, b.dataset.palabra, b.dataset.a); return; }
    var w = b.dataset.palabra;
    if (b.dataset.mia != null) { cfg.mias.splice(+b.dataset.mia, 1); avisa("Quité «" + w + "» de tus palabras."); }
    else if (b.dataset.fav || modo === "fav") avisa(cambia(cfg.fav, b.dataset.fav || clave(b)) ? "«" + w + "» ya está en Mis palabras." : "Quité «" + w + "» de Mis palabras.");
    else avisa(cambia(cfg.oc, clave(b)) ? "Escondí «" + w + "»." : "«" + w + "» se ve otra vez.");
    guardaCfg(); pintaTablero();
  });
  document.querySelectorAll("[data-cat]").forEach(function (b) { b.addEventListener("click", function () { catVista = b.dataset.cat; pintaTablero(); }); });
  document.querySelectorAll("[data-cols]").forEach(function (b) { b.addEventListener("click", function () { cfg.cols = +b.dataset.cols; guardaCfg(); pintaTablero(); }); });
  document.querySelectorAll("[data-modo]").forEach(function (b) {
    b.addEventListener("click", function () {
      modo = b.dataset.modo; pintaTablero();
      avisa(modo === "fav" ? "Toca las palabras que quieres en Mis palabras." : modo === "oc" ? "Toca las palabras que quieres esconder o volver a mostrar." : "");
    });
  });
  $("tab-voz").addEventListener("click", function () { cfg.voz = !cfg.voz; if (!cfg.voz && haySon) speechSynthesis.cancel(); guardaCfg(); pintaTablero(); });
  $("tab-volumen").addEventListener("change", function () { cfg.vol = +this.value; guardaCfg(); hablar("Así se oye"); });
  $("tab-propia").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var x = $("tab-texto").value.trim();
    if (!x) return;
    if (cfg.mias.length >= 40) { avisa("Ya hay 40 palabras tuyas. Quita alguna para agregar otra."); return; }
    cfg.mias.push([$("tab-emoji").value, x]); $("tab-texto").value = "";
    guardaCfg(); pintaTablero(); avisa("«" + x + "» ya está en Mis palabras.");
  });
  var seguro = 0;
  $("tab-original").addEventListener("click", function () {
    // Dos toques: borra también las palabras propias.
    if (Date.now() - seguro > 4000) { seguro = Date.now(); avisa("Toca otra vez para borrar tus cambios y tus palabras."); return; }
    cfg = { cols: 4, oc: [], fav: [], mias: [], voz: true, vol: 10 }; modo = ""; seguro = 0;
    guardaCfg(); pintaTablero(); avisa("Listo, el tablero está como al principio.");
  });
  $("tablero-imprimir").addEventListener("click", function () { imprime("imprime-tablero"); });
  function imprime(clase) {
    document.body.classList.add(clase); window.print();
    setTimeout(function () { document.body.classList.remove(clase); }, 500);
  }
  pinta(); pintaTablero();

  /* ---------- Agenda del día ----------
     Cada paso es [actividad, hecho, cambio]; actividad = número de TF_AGENDA o [emoji, texto] si es propia. */
  var A = window.TF_AGENDA, hoy = $("agenda-hoy");
  if (!A || !hoy) return;
  var LLENA = 12, editando = false;
  var ag = leer("tf-agenda", []).filter(function (x) { return Array.isArray(x[0]) || A[x[0]]; });
  function act(x) { return Array.isArray(x[0]) ? x[0] : A[x[0]]; }
  function avisaAg(x) { $("agenda-estado").textContent = x || ""; }
  function guarda() { try { localStorage.setItem("tf-agenda", JSON.stringify(ag)); } catch (e) { avisaAg("Este aparato ya no tiene espacio: la agenda no se guardará."); } }
  function listo() { guarda(); pintaAgenda(); }
  function mueve(k, d) {
    var x = ag.splice(k, 1)[0]; ag.splice(k + d, 0, x); listo();
    avisaAg("«" + act(x)[1] + "» quedó en el lugar " + (k + d + 1) + ".");
    // El teclado sigue en el mismo paso, aunque se haya movido.
    var li = hoy.children[k + d], b = li.querySelector(d < 0 ? ".ag-antes" : ".ag-despues");
    (b.disabled ? li.querySelector(".ag-antes:not(:disabled),.ag-despues:not(:disabled)") : b).focus();
  }
  function pintaAgenda() {
    hoy.innerHTML = ""; hoy.classList.toggle("editando", editando);
    ag.forEach(function (x, k) {
      var a = act(x), li = crea("li"), b = crea("button", "agenda-item" + (x[1] ? " hecho" : "") + (x[2] ? " cambio" : ""));
      b.type = "button"; b.dataset.k = k; b.setAttribute("aria-pressed", String(!!x[1]));
      if (x[2]) b.appendChild(crea("strong", "ag-cambio", "🔔 Cambio"));
      b.appendChild(dibujo(a[0], a[2]));
      b.appendChild(crea("small", "", a[1] + (x[1] ? " ✔" : "")));
      li.appendChild(b);
      if (editando) {
        var c = crea("div", "ag-botones"), antes, despues, cam;
        antes = boton("⬅️", "Mover antes: " + a[1], function () { mueve(k, -1); }); antes.className = "ag-antes"; antes.disabled = k === 0;
        despues = boton("➡️", "Mover después: " + a[1], function () { mueve(k, 1); }); despues.className = "ag-despues"; despues.disabled = k === ag.length - 1;
        cam = boton("🔔", "Marcar como cambio: " + a[1], function () { x[2] = x[2] ? 0 : 1; listo(); avisaAg(x[2] ? "Hoy cambia «" + a[1] + "»." : ""); hoy.children[k].querySelector(".ag-cam").focus(); });
        cam.className = "ag-cam"; cam.setAttribute("aria-pressed", String(!!x[2]));
        c.appendChild(antes); c.appendChild(despues); c.appendChild(cam);
        c.appendChild(boton("❌", "Quitar: " + a[1], function () { ag.splice(k, 1); listo(); avisaAg("Quité «" + a[1] + "»."); $("agenda-cambiar").focus(); }));
        li.appendChild(c);
      }
      hoy.appendChild(li);
    });
    $("agenda-vacia").hidden = ag.length > 0;
    $("agenda-cambiar").setAttribute("aria-pressed", String(editando));
    $("agenda-cambiar").textContent = editando ? "✅ Terminar de mover" : "✏️ Mover o quitar";
  }
  function suma(x, nombre) {
    if (ag.length >= LLENA) { avisaAg("La agenda ya tiene " + LLENA + " actividades. Quita una para poner otra."); return false; }
    ag.push([x, 0]); hablar(nombre); listo(); avisaAg("Agregué «" + nombre + "»."); return true;
  }
  document.querySelector(".agenda-opciones").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-ag]"); if (b) suma(+b.dataset.ag, b.dataset.palabra);
  });
  $("agenda-propia").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var x = $("agenda-texto").value.trim();
    if (x && suma(["⭐", x], x)) $("agenda-texto").value = "";
  });
  document.querySelectorAll("[data-plantilla]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (ag.length && !b.dataset.seguro) {
        b.dataset.seguro = 1; avisaAg("Toca otra vez para cambiar la agenda de hoy por esta.");
        setTimeout(function () { delete b.dataset.seguro; }, 4000); return;
      }
      delete b.dataset.seguro;
      ag = b.dataset.plantilla.split(",").map(function (i) { return [+i, 0]; }); listo(); avisaAg("Lista. Puedes mover o quitar lo que no toque hoy.");
    });
  });
  hoy.addEventListener("click", function (ev) {
    var b = ev.target.closest(".agenda-item"); if (!b) return;
    var k = +b.dataset.k, x = ag[k]; x[1] = x[1] ? 0 : 1;
    hablar(act(x)[1] + (x[1] ? ", ¡listo!" : "")); listo(); hoy.children[k].firstElementChild.focus();
  });
  $("agenda-cambiar").addEventListener("click", function () { editando = !editando; pintaAgenda(); });
  $("agenda-nueva").addEventListener("click", function () { ag = []; editando = false; listo(); avisaAg(""); });
  $("agenda-imprimir").addEventListener("click", function () { editando = false; pintaAgenda(); imprime("imprime-agenda"); });
  pintaAgenda();
})();

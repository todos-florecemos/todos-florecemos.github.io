/* Todos Florecemos: menú para celular y ajustes de accesibilidad.
   Los ajustes se guardan en el teléfono (localStorage "tf-ajustes"). */
(function () {
  var html = document.documentElement;
  var CLAVE = "tf-ajustes";
  function leer() { try { return JSON.parse(localStorage.getItem(CLAVE) || "{}"); } catch (e) { return {}; } }
  function guardar(a) { try { localStorage.setItem(CLAVE, JSON.stringify(a)); } catch (e) {} }
  var aj = leer();

  function aplicar() {
    html.classList.toggle("letra-grande", aj.tam === 1);
    html.classList.toggle("letra-enorme", aj.tam === 2);
    html.classList.toggle("contraste", !!aj.contraste);
    html.classList.toggle("facil", !!aj.facil);
    html.classList.toggle("calma", !!aj.calma);
  }

  // Modo proyectar: esconde lo privado mientras se proyecta en clase.
  function ponProyectar(si) {
    try { if (si) localStorage.setItem("tf-proyectar", "1"); else localStorage.removeItem("tf-proyectar"); } catch (e) {}
    html.classList.toggle("proyectando", si);
  }
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest("#proyectar-salir, [data-proyectar-salir]")) ponProyectar(false);
  });

  // Menú: el botón de arriba (computadora) y el "Más" de la barra de abajo (celular) abren el mismo menú.
  var botones = document.querySelectorAll(".menu-boton");
  var menu = document.getElementById("menu");
  if (botones.length && menu) {
    var poner = function (abierto) {
      menu.classList.toggle("abierto", abierto);
      botones.forEach(function (b) { b.setAttribute("aria-expanded", abierto ? "true" : "false"); });
    };
    botones.forEach(function (b) {
      b.addEventListener("click", function () { poner(!menu.classList.contains("abierto")); });
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && menu.classList.contains("abierto")) poner(false); });
    document.addEventListener("click", function (e) {
      if (menu.classList.contains("abierto") && !menu.contains(e.target) && !e.target.closest(".menu-boton")) poner(false);
    });
  }


  // Filtros de Material y Avisos: botones con data-valor y elementos con data-nivel o data-grupo.
  // Una lista puede tener varios grupos (data-filtrable="nivel tipo"): solo se ve lo que cumple con todos.
  document.querySelectorAll("[data-filtros]").forEach(function (grupo) {
    var campo = grupo.getAttribute("data-filtros");
    var lista = document.querySelector('[data-filtrable~="' + campo + '"]');
    if (!lista) return;
    var campos = lista.getAttribute("data-filtrable").split(" "), cuenta = document.querySelector("[data-filtro-cuenta]");
    var texto = document.querySelector('[data-filtro-texto="' + campo + '"]');
    function filtra() {
        var palabras = texto || document.querySelector("[data-filtro-texto]"); palabras = palabras ? sinAcentos(palabras.value).split(/\s+/).filter(Boolean) : [];
        var pide = campos.map(function (c) {
          var on = document.querySelector('[data-filtros="' + c + '"] [aria-pressed="true"]');
          return [c, on ? on.getAttribute("data-valor") : ""];
        }), hay = 0;
        lista.querySelectorAll("[data-" + campos[0] + "]").forEach(function (n) {
          n.hidden = !pide.every(function (p) {
            var mio = n.getAttribute("data-" + p[0]) || "";
            return !p[1] || mio === p[1] || mio === "todos" || mio === "Todos";
          });
          if (!n.hidden && palabras.length) { var t = sinAcentos(n.textContent); n.hidden = !palabras.every(function (w) { return t.indexOf(w) >= 0; }); }
          if (!n.hidden) hay++;
        });
        if (cuenta) cuenta.textContent = hay ? (hay === 1 ? "1 resultado" : hay + " resultados") : "No hay nada con esa combinación. Prueba con otro filtro u otra palabra.";
    }
    grupo.querySelectorAll("button").forEach(function (b) {
      b.addEventListener("click", function () {
        grupo.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        filtra();
      });
    });
    if (texto) { texto.addEventListener("input", filtra); if (texto.value) filtra(); }
  });
  // La fila de filtros se difumina a la derecha solo mientras queda algo por ver.
  document.addEventListener("scroll", function (e) {
    var f = e.target; if (f.classList && f.classList.contains("chips-filtro")) f.classList.toggle("al-final", f.scrollLeft + f.clientWidth >= f.scrollWidth - 4);
  }, true);
  function sinAcentos(t) { return String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim(); }

  // Panel de accesibilidad
  var accBoton = document.querySelector(".acc-boton");
  var panel = document.getElementById("acc-panel");
  if (!accBoton || !panel) return;

  function cerrar() { panel.hidden = true; accBoton.setAttribute("aria-expanded", "false"); }
  accBoton.addEventListener("click", function () {
    panel.hidden = !panel.hidden;
    accBoton.setAttribute("aria-expanded", panel.hidden ? "false" : "true");
    if (!panel.hidden) panel.querySelector("button").focus();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) { cerrar(); accBoton.focus(); } });

  function marcar() {
    panel.querySelectorAll("[data-tam]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(Number(b.dataset.tam) === (aj.tam || 0)));
    });
    panel.querySelectorAll("[data-opcion]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(!!aj[b.dataset.opcion]));
    });
  }
  panel.querySelectorAll("[data-tam]").forEach(function (b) {
    b.addEventListener("click", function () { aj = leer(); aj.tam = Number(b.dataset.tam); guardar(aj); aplicar(); marcar(); });
  });
  panel.querySelectorAll("[data-opcion]").forEach(function (b) {
    b.addEventListener("click", function () { var k = b.dataset.opcion; aj = leer(); aj[k] = !aj[k]; guardar(aj); aplicar(); marcar(); document.dispatchEvent(new CustomEvent("tf-ajustes")); });
  });
  marcar();
  // La campana de los juegos cambia el mismo ajuste.
  document.addEventListener("tf-ajustes", function () { aj = leer(); marcar(); });

  // Escuchar la página (voz del navegador, en español)
  var leerBoton = document.getElementById("acc-leer");
  var bloques = [], i = 0, hablando = false;
  function voz() {
    var v = (speechSynthesis.getVoices() || []).filter(function (x) { return /^es/i.test(x.lang); });
    return v.find(function (x) { return /MX|419|US/i.test(x.lang); }) || v[0] || null;
  }
  function limpiar() { document.querySelectorAll(".leyendo").forEach(function (n) { n.classList.remove("leyendo"); }); }
  function parar() {
    hablando = false; speechSynthesis.cancel(); limpiar();
    if (leerBoton) { leerBoton.textContent = "🔊 Escuchar esta página"; leerBoton.setAttribute("aria-pressed", "false"); }
  }
  function siguiente() {
    limpiar();
    if (!hablando || i >= bloques.length) { parar(); return; }
    var n = bloques[i++];
    // innerText de algo escondido sí trae su texto: lo que no se ve (cuento cerrado, privado al proyectar) no se lee.
    var texto = n.getClientRects().length && !n.closest("[aria-hidden=true]") ? (n.innerText || "").trim() : "";
    if (!texto) { siguiente(); return; }
    n.classList.add("leyendo");
    n.scrollIntoView({ block: "center", behavior: html.classList.contains("calma") ? "auto" : "smooth" });
    var u = new SpeechSynthesisUtterance(texto);
    u.lang = "es-MX"; u.rate = 0.95;
    var v = voz(); if (v) u.voice = v;
    u.onend = siguiente; u.onerror = siguiente;
    speechSynthesis.speak(u);
  }
  if (leerBoton) {
    if (!("speechSynthesis" in window)) { leerBoton.hidden = true; }
    leerBoton.addEventListener("click", function () {
      if (hablando) { parar(); return; }
      bloques = Array.prototype.slice.call(document.querySelectorAll("main h1, main h2, main p, main li, main .seccion"))
        .filter(function (n) { return (!n.closest(".seccion") || n.classList.contains("seccion")) && !n.parentElement.closest("li, p"); });
      i = 0; hablando = true;
      leerBoton.textContent = "⏹️ Detener lectura"; leerBoton.setAttribute("aria-pressed", "true");
      cerrar(); siguiente();
    });
  }
  var reiniciar = document.getElementById("acc-reiniciar");
  if (reiniciar) reiniciar.addEventListener("click", function () { aj = {}; guardar(aj); aplicar(); marcar(); });
})();

/* Dibujos de Twemoji (CC BY 4.0) en lugar de los emoji del teléfono, para que se vean igual en todos.
   Solo cambia los que tienen imagen en twemoji/ (lista en window.TF_TW). */
(function () {
  if (!window.TF_TW || !document.body) return;
  var hay = {};
  window.TF_TW.split(",").forEach(function (c) { hay[c] = 1; });
  var SALTA = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, OPTION: 1, SELECT: 1, OPTGROUP: 1, TITLE: 1, SVG: 1, CODE: 1 };
  var re = /(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|[0-9#*]️?⃣)/u;
  var seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter("es", { granularity: "grapheme" }) : null;
  function partes(t) {
    if (seg) return Array.from(seg.segment(t), function (s) { return s.segment; });
    return Array.from(t);
  }
  function codigo(g) {
    var s = g.indexOf("‍") < 0 ? g.replace(/️/g, "") : g;
    return Array.from(s).map(function (c) { return c.codePointAt(0).toString(16); }).join("-");
  }
  function cambia(nodo) {
    var t = nodo.nodeValue;
    if (!t || !re.test(t)) return;
    var frag = document.createDocumentFragment(), buf = "", hubo = false;
    partes(t).forEach(function (g) {
      var c = re.test(g) && codigo(g);
      if (c && hay[c]) {
        if (buf) { frag.appendChild(document.createTextNode(buf)); buf = ""; }
        var img = document.createElement("img");
        img.className = "tw"; img.alt = g; img.draggable = false; img.decoding = "async";
        img.onerror = function () { hay[c] = 0; this.replaceWith(document.createTextNode(this.alt)); }; // sin señal: el emoji del celular
        img.src = "twemoji/" + c + ".svg";
        frag.appendChild(img); hubo = true;
      } else buf += g;
    });
    if (!hubo) return;
    if (buf) frag.appendChild(document.createTextNode(buf));
    nodo.parentNode.replaceChild(frag, nodo);
  }
  function recorre(raiz) {
    if (raiz.nodeType === 3) { if (raiz.parentNode && !SALTA[raiz.parentNode.nodeName.toUpperCase()]) cambia(raiz); return; }
    if (raiz.nodeType !== 1 || SALTA[raiz.nodeName.toUpperCase()] || raiz.closest("[data-sin-tw]")) return;
    var w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) { var p = n.parentNode; return p && !SALTA[p.nodeName.toUpperCase()] && !p.closest("[data-sin-tw]") && re.test(n.nodeValue) ? 1 : 3; }
    });
    var lista = [], n;
    while ((n = w.nextNode())) lista.push(n);
    lista.forEach(cambia);
  }
  window.TFTw = recorre;
  recorre(document.body);
  new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      if (m.type === "characterData") recorre(m.target);
      else m.addedNodes.forEach(recorre);
    });
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
})();

/* Sin internet: guarda las páginas que se visitan (service worker; también lo usa la app instalada)
   y avisa cuando no hay señal. */
(function () {
  if ("serviceWorker" in navigator && !/[?&]local=1/.test(location.search)) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (r) { r.update(); }).catch(function () {}); });
  }
  var aviso = null;
  function pinta() {
    if (navigator.onLine) { if (aviso) { aviso.remove(); aviso = null; } return; }
    if (aviso || !document.body) return;
    aviso = document.createElement("p"); aviso.className = "aviso-sin-red";
    aviso.setAttribute("role", "status");
    aviso.textContent = "📡 Sin internet. Puedes seguir jugando; tu avance se guarda en el celular y se sube cuando vuelva la señal.";
    document.body.insertBefore(aviso, document.body.firstChild);
  }
  window.addEventListener("online", pinta); window.addEventListener("offline", pinta);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", pinta); else pinta();
})();

/* App instalable: botón «Instalar» (Android y computadora), pasos para iPhone y un aviso que se puede cerrar.
   En la app ya instalada no sale nada. El aviso no sale en modo proyectar. */
(function () {
  var h = document.documentElement, evento = null;
  var instalada = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (instalada) h.classList.add("en-app");
  function todos(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function pinta() {
    todos("[data-app-instalada]").forEach(function (x) { x.hidden = !instalada; });
    todos("[data-app-instalable]").forEach(function (x) { x.hidden = instalada; });
    todos("[data-instalar]").forEach(function (x) { x.hidden = !evento; });
    todos("[data-instalar-espera]").forEach(function (x) { x.hidden = !!evento; });
    aviso();
  }
  function instalar() {
    if (!evento) { location.href = "app.html"; return; }
    evento.prompt();
    evento.userChoice.then(function () { evento = null; pinta(); });
  }
  function aviso() {
    var ya = document.querySelector(".aviso-app");
    var cerrado = false; try { cerrado = localStorage.getItem("tf-app-aviso") === "1"; } catch (e) {}
    var toca = !instalada && !cerrado && (evento || ios) && !/app\.html$/.test(location.pathname) && !/panel\.html$/.test(location.pathname);
    if (!toca) { if (ya) ya.remove(); return; }
    if (ya || !document.body) return;
    var d = document.createElement("div"); d.className = "aviso-app"; d.setAttribute("role", "region"); d.setAttribute("aria-label", "Instalar la app");
    d.innerHTML = '<img src="app/icono-192.png" alt="" width="40" height="40"><p><b>Instala la app</b><span>' +
      (evento ? "Funciona sin internet." : "Compartir ⬆️ y «Agregar a inicio»") + '</span></p>' +
      (evento ? '<button type="button" class="boton chico" data-instalar>📲 Instalar</button>' : '<a class="boton chico" href="app.html">Ver cómo</a>') +
      '<button type="button" class="aviso-app-x" aria-label="Cerrar aviso">✕</button>';
    d.querySelector(".aviso-app-x").addEventListener("click", function () {
      try { localStorage.setItem("tf-app-aviso", "1"); } catch (e) {} d.remove();
    });
    var b = d.querySelector("[data-instalar]"); if (b) b.addEventListener("click", instalar);
    document.body.insertBefore(d, document.body.firstChild);
  }
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); evento = e; pinta(); });
  window.addEventListener("appinstalled", function () { instalada = true; evento = null; pinta(); });
  function listo() {
    todos("[data-instalar]").forEach(function (b) { b.addEventListener("click", instalar); });
    pinta();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", listo); else listo();
})();

/* «¿Quién eres?»: alumno, familia o maestra (se pueden marcar varias; con las tres se ve todo).
   Se guarda en localStorage "tf-perfil" y el script del <head> esconde lo que tiene data-perfil y no toca. */
(function () {
  var html = document.documentElement;
  var CLAVE = "tf-perfil";
  var OPCIONES = [["alumno", "🧒", "Soy alumno o alumna", "Juegos, cuentos y mis actividades."],
                  ["familia", "🏡", "Soy familia", "Guías y apoyos para la casa."],
                  ["maestra", "👩‍🏫", "Soy maestra o maestro", "Panel, DUA y material."]];
  function leer() {
    try { var p = JSON.parse(localStorage.getItem(CLAVE) || "null"); return Array.isArray(p) ? p : null; } catch (e) { return null; }
  }
  function aplicar(p) {
    try { localStorage.setItem(CLAVE, JSON.stringify(p)); } catch (e) {}
    var viejo = document.getElementById("tf-perfil-css"); if (viejo) viejo.remove();
    var filtra = p.length > 0 && p.length < 3;
    html.classList.toggle("perfil-elegido", filtra);
    if (!filtra) return;
    var st = document.createElement("style"); st.id = "tf-perfil-css";
    st.textContent = "[data-perfil]" + p.map(function (x) { return ':not([data-perfil~="' + x + '"])'; }).join("") + "{display:none!important}";
    document.head.appendChild(st);
  }
  var dlg = null;
  function crear() {
    dlg = document.createElement("dialog");
    dlg.className = "perfil-dialogo";
    dlg.setAttribute("aria-labelledby", "perfil-t");
    dlg.innerHTML = '<form method="dialog">' +
      '<img src="mascota/lluvi-feliz.svg" alt="" width="70" height="68" class="perfil-lluvi">' +
      '<h2 id="perfil-t">¿Quién eres?</h2>' +
      '<p class="perfil-ayuda">Toca una y te muestro primero lo tuyo.</p>' +
      '<div class="perfil-opciones">' + OPCIONES.map(function (o) {
        return '<button type="button" class="perfil-op" data-soy="' + o[0] + '"><span class="perfil-emoji" aria-hidden="true">' + o[1] + '</span><span><strong>' + o[2] + '</strong><small>' + o[3] + '</small></span></button>';
      }).join("") + '</div>' +
      '<p><button type="button" class="boton sec" data-todo>👀 Ver todo el sitio</button></p>' +
      '<details class="perfil-varias"><summary>Soy más de una</summary><div class="perfil-opciones">' + OPCIONES.map(function (o) {
        return '<label class="perfil-op"><input type="checkbox" name="perfil" value="' + o[0] + '">' +
          '<span class="perfil-emoji" aria-hidden="true">' + o[1] + '</span><span><strong>' + o[2] + '</strong></span></label>';
      }).join("") + '</div><p><button type="submit" class="boton" value="listo">✅ Listo</button></p></details>' +
      '<p class="perfil-nota">Lo puedes cambiar cuando quieras en el menú, en «¿Quién soy?».</p></form>';
    document.body.appendChild(dlg);
    dlg.querySelector("[data-todo]").addEventListener("click", function () {
      dlg.querySelectorAll("input").forEach(function (c) { c.checked = true; });
      dlg.close();
    });
    dlg.querySelectorAll("[data-soy]").forEach(function (b) {
      b.addEventListener("click", function () {
        dlg.querySelectorAll("input").forEach(function (c) { c.checked = c.value === b.dataset.soy; });
        dlg.close();
      });
    });
    dlg.addEventListener("close", function () {
      var p = [];
      dlg.querySelectorAll("input:checked").forEach(function (c) { p.push(c.value); });
      // Si no marcó nada o cerró sin elegir, se ve todo.
      aplicar(p.length ? p : ["alumno", "familia", "maestra"]);
    });
  }
  function abrir() {
    if (!dlg) crear();
    var p = leer() || [];
    dlg.querySelectorAll("input").forEach(function (c) { c.checked = p.indexOf(c.value) >= 0; });
    dlg.querySelectorAll("[data-soy]").forEach(function (b) { b.setAttribute("aria-pressed", String(p.length === 1 && p[0] === b.dataset.soy)); });
    dlg.querySelector("details").open = p.length === 2;
    var menu = document.getElementById("menu"); if (menu) menu.classList.remove("abierto");
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
  }
  window.TFPerfil = { abrir: abrir, leer: leer };
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest("[data-perfil-cambiar]")) { e.preventDefault(); abrir(); }
  });
  function inicio() {
    // Se pregunta una sola vez, en la portada. Nunca mientras se proyecta.
    var portada = /(\/|index\.html)$/.test(location.pathname);
    if (portada && !leer() && !html.classList.contains("proyectando")) abrir();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", inicio); else inicio();
})();

/* Videos de señas de la maestra: «🐢 Más lento» y uno a la vez. */
(function () {
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".sena-lento");
    if (!b) return;
    var v = b.parentNode.querySelector("video"), lento = b.getAttribute("aria-pressed") !== "true";
    b.setAttribute("aria-pressed", lento ? "true" : "false");
    b.textContent = lento ? "🐇 Normal" : "🐢 Más lento";
    v.playbackRate = lento ? 0.5 : 1; v.defaultPlaybackRate = v.playbackRate;
    if (v.paused) v.play().catch(function () {});
  });
  document.addEventListener("play", function (e) {
    if (e.target.tagName !== "VIDEO") return;
    document.querySelectorAll(".sena-video video").forEach(function (o) { if (o !== e.target && !o.paused) o.pause(); });
  }, true);
})();

/* Buscador: el enlace de la cabecera (o la tecla /) abre la búsqueda sin salir de la página.
   buscar.js y el índice se bajan hasta que hacen falta. Sin JavaScript, el enlace lleva a buscar.html. */
(function () {
  // Página 404: la palabra va después de #, que no se manda al servidor.
  document.addEventListener("submit", function (e) {
    var f = e.target; if (!f.classList.contains("b-forma") || window.TFBuscar) return;
    e.preventDefault(); location.href = "buscar.html#q=" + encodeURIComponent(f.querySelector("input").value.trim());
  });
  var yo = document.currentScript || document.querySelector("script[data-buscar-js]"), pide = null;
  window.TF_INDICE = yo && yo.getAttribute("data-indice");
  function carga() {
    if (window.TFBuscar) return Promise.resolve();
    return pide || (pide = new Promise(function (ok, no) {
      var s = document.createElement("script"); s.src = yo.getAttribute("data-buscar-js"); s.onload = ok;
      s.onerror = function () { pide = null; s.remove(); no(); }; document.head.appendChild(s);
    }));
  }
  function abre() { carga().then(function () { window.TFBuscar.abrir(); }).catch(function () { location.href = "buscar.html"; }); }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("[data-buscar]");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    var enPagina = document.querySelector("#buscar-pagina input");
    e.preventDefault(); if (enPagina) enPagina.focus(); else abre();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
    var b = document.querySelector("[data-buscar]"); if (b) { e.preventDefault(); b.click(); }
  });
})();

/* Compartir una página o un material: el menú del celular (WhatsApp y demás) o copiar el enlace. */
(function () {
  var puede = !!navigator.share || !!(navigator.clipboard && window.isSecureContext);
  if (!puede) return;
  document.querySelectorAll("[data-compartir]").forEach(function (b) { b.hidden = false; });
  function aviso(t) {
    var v = document.querySelector(".aviso-breve"); if (v) v.remove();
    v = document.createElement("p"); v.className = "aviso-breve"; v.setAttribute("role", "status"); document.body.appendChild(v);
    setTimeout(function () { v.textContent = t; }, 30); setTimeout(function () { v.remove(); }, 3500);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-compartir]"); if (!b) return;
    var url = location.origin + location.pathname + (b.getAttribute("data-compartir") || "");
    var titulo = b.getAttribute("data-titulo") || document.title;
    function copia() { return navigator.clipboard.writeText(url).then(function () { aviso("✅ Enlace copiado"); }); }
    (navigator.share ? navigator.share({ title: titulo, text: titulo, url: url }) : copia())
      .catch(function (x) { if (x && x.name === "AbortError") return; if (navigator.clipboard) copia().catch(function () { aviso("No se pudo compartir. Copia la dirección de arriba."); }); });
  });
})();

/* «Sigue donde te quedaste» en la portada: última letra, unidad de señas o cuento. Solo en el aparato (tf-ultimo).
   No recuerda guías para familias ni nada que hable de una condición: el celular puede ser de varios. */
(function () {
  var K = "tf-ultimo", pag = location.pathname.split("/").pop();
  function anota() {
    if (document.documentElement.classList.contains("proyectando")) return;
    var m = location.hash.match(/^#cuento\/([a-z0-9-]+)(\/\d+)?/), u = "", e = "", t = "", h;
    if (/^leo-/.test(pag)) { u = pag; e = "🔤"; h = document.querySelector("main h1"); }
    else if (/^lsm-\d+\.html$/.test(pag)) { u = pag; e = "🤟"; h = document.querySelector("main h1"); }
    else if (pag === "cuentos.html" && m) { u = pag + "#cuento/" + m[1] + (m[2] || ""); e = "📖"; h = document.querySelector("#cuento-" + m[1] + " h1"); }
    if (!u || !h) return;
    t = document.title.split(" · ")[0]; if (m) { var c = document.querySelector('#cuentos-lista a[href="#cuento/' + m[1] + '"] strong'); t = c ? c.textContent : t; }
    try { localStorage.setItem(K, JSON.stringify({ u: u, e: e, t: t })); } catch (x) {}
  }
  function pinta() {
    var s = document.getElementById("seguir"), d = null; if (!s) return;
    try { d = JSON.parse(localStorage.getItem(K) || "null"); } catch (x) {}
    if (!d || !/^(leo-[a-z-]+\.html|lsm-\d+\.html|cuentos\.html#cuento\/[a-z0-9-]+(\/\d+)?)$/.test(d.u || "")) return;
    s.querySelector("a").href = d.u; s.querySelector(".seguir-ico").textContent = d.e || "🌷"; s.querySelector("strong").textContent = d.t || "";
    s.hidden = false;
    s.querySelector("button").addEventListener("click", function () { try { localStorage.removeItem(K); } catch (x) {} s.hidden = true; });
  }
  function listo() { anota(); pinta(); }
  window.addEventListener("hashchange", anota); window.addEventListener("tf-pagina", anota);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", listo); else listo();
})();

/* Un enlace a algo plegado (una condición, una necesidad) lo abre. */
(function () {
  function abre() {
    var n = null; try { n = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch (e) {}
    if (!n || n.tagName !== "DETAILS") return;
    n.open = true; n.scrollIntoView();
  }
  window.addEventListener("hashchange", abre); window.addEventListener("load", abre);
})();

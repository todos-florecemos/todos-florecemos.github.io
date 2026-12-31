/* Planeación rápida: arma una sesión con los datos de window.TF_PLANEAR (contenido/planear.yaml).
   No usa la nube. La última elección se guarda en localStorage "tf-planear". Enlace para compartir: #p/<nivel>/<tema>/<min>/<necesidades>. */
(function () {
  var D = window.TF_PLANEAR, raiz = document.getElementById("pl-resultado");
  if (!D || !raiz) return;
  var CLAVE = "tf-planear";
  var est = { n: "", t: "", m: 45, nec: [], i: 0, c: 0 };
  var NIV = {}; D.niveles.forEach(function (x) { NIV[x[0]] = x; });
  var TEMA = {}; D.temas.forEach(function (t) { TEMA[t.id] = t; });
  var NEC = {}; D.necesidades.forEach(function (n) { NEC[n.id] = n; });

  function el(tag, attrs, hijos) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "texto") n.textContent = attrs[k];
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    });
    (hijos || []).forEach(function (h) { if (h) n.appendChild(typeof h === "string" ? document.createTextNode(h) : h); });
    return n;
  }
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify({ n: est.n, t: est.t, m: est.m, nec: est.nec })); } catch (e) {} }
  function cargar() {
    var h = location.hash.match(/^#p\/([a-z]+)\/([a-z-]+)\/(\d+)(?:\/([a-z,]*))?/);
    if (h && NIV[h[1]] && TEMA[h[2]]) return { n: h[1], t: h[2], m: +h[3] || 45, nec: (h[4] || "").split(",").filter(function (x) { return NEC[x]; }), auto: true };
    try { var g = JSON.parse(localStorage.getItem(CLAVE) || "null"); if (g) return g; } catch (e) {}
    return null;
  }

  /* ---------- Formulario ---------- */
  function marcar(sel, attr, valor) {
    document.querySelectorAll(sel).forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute(attr) === String(valor))); });
  }
  function pintarForm() {
    marcar("[data-pl-nivel]", "data-pl-nivel", est.n);
    marcar("[data-pl-tema]", "data-pl-tema", est.t);
    marcar("[data-pl-min]", "data-pl-min", est.m);
    document.querySelectorAll(".pl-nec input").forEach(function (c) { c.checked = est.nec.indexOf(c.value) >= 0; });
    if (est.nec.length) { var det = document.querySelector(".pl-necesidades"); if (det) det.open = true; }
  }
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-pl-nivel],[data-pl-tema],[data-pl-min]");
    if (!b) return;
    if (b.dataset.plNivel) est.n = b.dataset.plNivel;
    if (b.dataset.plTema) { est.t = b.dataset.plTema; est.i = 0; est.c = 0; }
    if (b.dataset.plMin) est.m = +b.dataset.plMin;
    pintarForm();
    document.getElementById("pl-falta").textContent = "";
    if (raiz.firstChild) armar(false);
  });
  document.querySelectorAll(".pl-nec input").forEach(function (c) {
    c.addEventListener("change", function () {
      est.nec = Array.prototype.filter.call(document.querySelectorAll(".pl-nec input"), function (x) { return x.checked; }).map(function (x) { return x.value; });
      if (raiz.firstChild) armar(false);
    });
  });
  document.getElementById("pl-armar").addEventListener("click", function () { armar(true); });

  /* ---------- La sesión ---------- */
  function r5(x) { return Math.max(5, Math.round(x / 5) * 5); }
  function tiempos(m) { var i = r5(m * 0.15), c = r5(m * 0.2); return [i, m - i - c, c]; }
  function pasos(x) {
    var d = x.d.slice(), extra = null;
    if (est.m <= 30 && d.length > 2) extra = d.pop();
    if (est.m >= 60) d.splice(Math.min(2, d.length), 0, "Pausa activa de dos minutos: se ponen de pie, estiran los brazos y respiran tres veces.");
    if (est.m >= 90) d.push("Estaciones: divide al grupo en tres mesas (juego, ficha y material concreto) y rotan cada 10 minutos.");
    return { d: d, extra: extra };
  }
  function sesion() {
    var t = TEMA[est.t], x = t.n[est.n], tm = tiempos(est.m), ps = pasos(x);
    return { t: t, x: x, tm: tm, ps: ps, inicio: x.i[est.i % x.i.length], cierre: x.c[est.c % x.c.length], campo: D.campos[t.campo] };
  }
  function lista(items, ordenada) {
    return el(ordenada ? "ol" : "ul", {}, items.map(function (s) { return el("li", { texto: s }); }));
  }
  function bloque(emoji, titulo, min, hijos, clase) {
    return el("section", { class: "pl-bloque " + (clase || "") }, [
      el("h3", {}, [el("span", { "aria-hidden": "true", texto: emoji + " " }), titulo, min ? el("span", { class: "pl-min", texto: min + " min" }) : null])
    ].concat(hijos));
  }
  function otra(tipo) {
    return el("button", { type: "button", class: "boton sec chico no-imprimir pl-otra", "data-otra": tipo, texto: "🔄 Otra idea" });
  }
  function enlace(href, texto, descarga) {
    var a = el("a", { href: href, texto: texto }); if (descarga) a.setAttribute("download", ""); return a;
  }

  function armar(mover) {
    var falta = [];
    if (!est.n) falta.push("el nivel");
    if (!est.t) falta.push("el tema");
    if (falta.length) { document.getElementById("pl-falta").textContent = "Falta elegir " + falta.join(" y ") + "."; return; }
    guardar();
    var s = sesion(), x = s.x, t = s.t, niv = NIV[est.n];
    raiz.innerHTML = "";
    var acciones = el("div", { class: "botones centro no-imprimir pl-acciones" }, [
      el("button", { type: "button", class: "boton", id: "pl-imprimir", texto: "🖨️ Imprimir" }),
      el("button", { type: "button", class: "boton sec", id: "pl-editar", "aria-pressed": "false", texto: "✏️ Editar" }),
      el("button", { type: "button", class: "boton sec", id: "pl-word", texto: "📝 Bajar en Word" }),
      el("button", { type: "button", class: "boton sec", id: "pl-copiar", texto: "📋 Copiar texto" }),
      el("button", { type: "button", class: "boton sec", id: "pl-compartir", texto: "🔗 Compartir" })
    ]);
    var aviso = el("p", { class: "pl-aviso suave no-imprimir", id: "pl-aviso", "aria-live": "polite" });

    var recursos = [];
    if (x.j.length) recursos.push(el("div", {}, [el("h4", { texto: "🎮 Juegos para proyectar o jugar en grupo" }),
      el("ul", { class: "pl-recursos" }, x.j.map(function (g) { return el("li", {}, [enlace("juegos.html#jugar/" + g.id + "/solo", g.e + " " + g.t)]); }))]));
    if (x.f.length) recursos.push(el("div", {}, [el("h4", { texto: "🖨️ Fichas para imprimir" }),
      el("ul", { class: "pl-recursos" }, x.f.map(function (f) { return el("li", {}, [enlace(f.u, "📄 " + f.t, true)]); }))]));
    if (x.pg.length) recursos.push(el("div", {}, [el("h4", { texto: "🌷 En este sitio" }),
      el("ul", { class: "pl-recursos" }, x.pg.map(function (p) { return el("li", {}, [enlace(p.u, p.t)]); }))]));
    if (x.casa) recursos.push(el("div", {}, [el("h4", { texto: "🏡 Para hacer en casa con la familia" }),
      el("ul", { class: "pl-recursos" }, [el("li", {}, [enlace("juegos.html#jugar/" + x.casa.id + "/familia", x.casa.e + " " + x.casa.t)])])]));

    var dua = el("div", { class: "pl-dua" }, [
      el("div", { class: "pl-dua-c rosa" }, [el("h4", { texto: "❤️ Para motivar" }), lista(t.dua.motivar)]),
      el("div", { class: "pl-dua-c cielo" }, [el("h4", { texto: "👀 Para presentar" }), lista(t.dua.presentar)]),
      el("div", { class: "pl-dua-c menta" }, [el("h4", { texto: "✋ Para que lo muestren" }), lista(t.dua.expresar)])
    ]);

    var hoja = el("article", { class: "tarjeta pl-hoja", id: "pl-hoja", tabindex: "-1" }, [
      el("header", { class: "pl-cab" }, [
        el("h2", {}, [el("span", { "aria-hidden": "true", texto: t.e + " " }), t.t]),
        el("p", { class: "etiquetas" }, [
          el("span", { class: "pastilla", texto: niv[1] + " " + niv[2] }),
          el("span", { class: "pastilla", texto: "⏱️ " + est.m + " min" }),
          el("span", { class: "pastilla", texto: s.campo[0] + " " + s.campo[1] })
        ]),
        el("p", { class: "pl-datos" }, [el("span", { texto: "Grupo: ______" }), el("span", { texto: "Fecha: ______" })])
      ]),
      el("p", { class: "pl-proposito" }, [el("strong", { texto: "🎯 Propósito: " }), x.p]),
      bloque("🚧", "Antes de la clase: ¿qué puede estorbar?", 0, [el("ul", { class: "pl-palomea" }, D.antes.map(function (q) { return el("li", { texto: "☐ " + q }); }))]),
      el("div", { class: "pl-momentos" }, [
        bloque("🌅", "Inicio", s.tm[0], [el("p", { texto: s.inicio }), otra("i")], "amarillo"),
        bloque("🛠️", "Desarrollo", s.tm[1], [lista(s.ps.d, true)].concat(s.ps.extra ? [el("p", { class: "suave", texto: "Si te sobra tiempo: " + s.ps.extra })] : []), "cielo"),
        bloque("🌙", "Cierre", s.tm[2], [el("p", { texto: s.cierre }), otra("c")], "lavanda")
      ]),
      el("p", { class: "pl-evidencia" }, [el("strong", { texto: "✅ ¿Cómo sé que lo lograron? " }), x.ev]),
      el("p", { class: "pl-registro" }, [el("strong", { texto: "Para anotar cómo le fue a cada quien: " }), D.registro.join(" · ") + "."]),
      recursos.length ? bloque("🧰", "Recursos", 0, [el("div", { class: "pl-rec-rejilla" }, recursos)]) : null,
      bloque("🧩", "Para que todos participen (DUA)", 0, [dua]),
      est.nec.length ? bloque("🤲", "Ajustes para tu grupo", 0, est.nec.map(function (k) {
        var n = NEC[k];
        return el("div", { class: "pl-ajuste" }, [el("h4", { texto: n.e + " " + n.t }), lista(n.aula.concat(n.ev.map(function (e) { return "Al evaluar: " + e.charAt(0).toLowerCase() + e.slice(1); })))]);
      })) : null,
      bloque("📌", "En toda la sesión", 0, [lista(D.siempre)]),
      el("p", { class: "pl-sin-internet suave" }, [el("strong", { texto: "📡 Sin internet: " }), D.sinInternet]),
      el("p", { class: "pl-pie suave", texto: "Planeación rápida · todos-florecemos.github.io/planear.html" })
    ]);
    raiz.appendChild(acciones);
    raiz.appendChild(aviso);
    raiz.appendChild(hoja);
    if (mover) { hoja.scrollIntoView({ behavior: document.documentElement.classList.contains("sin-movimiento") ? "auto" : "smooth" }); hoja.focus({ preventScroll: true }); }
  }

  /* ---------- Texto para copiar (WhatsApp, Word) ---------- */
  function texto() {
    var s = sesion(), x = s.x, t = s.t, niv = NIV[est.n], L = [];
    L.push("PLANEACIÓN: " + t.t.toUpperCase());
    L.push(niv[2] + " · " + est.m + " min · " + s.campo[1]);
    L.push("", "Propósito: " + x.p, "");
    L.push("ANTES DE LA CLASE: ¿QUÉ PUEDE ESTORBAR?"); D.antes.forEach(function (q) { L.push("- " + q); }); L.push("");
    L.push("INICIO (" + s.tm[0] + " min)", s.inicio, "");
    L.push("DESARROLLO (" + s.tm[1] + " min)");
    s.ps.d.forEach(function (p, i) { L.push((i + 1) + ". " + p); });
    if (s.ps.extra) L.push("Si te sobra tiempo: " + s.ps.extra);
    L.push("", "CIERRE (" + s.tm[2] + " min)", s.cierre, "");
    L.push("Evidencia: " + x.ev, "Para anotar: " + D.registro.join(" · "), "");
    var base = location.href.replace(/[^/]*$/, "");
    if (x.j.length) { L.push("Juegos:"); x.j.forEach(function (g) { L.push("- " + g.t + ": " + base + "juegos.html#jugar/" + g.id + "/solo"); }); }
    if (x.f.length) { L.push("Fichas:"); x.f.forEach(function (f) { L.push("- " + f.t + ": " + base + f.u); }); }
    if (x.casa) L.push("Para casa: " + x.casa.t + ": " + base + "juegos.html#jugar/" + x.casa.id + "/familia");
    L.push("", "DUA");
    L.push("Motivar: " + t.dua.motivar.join(" "));
    L.push("Presentar: " + t.dua.presentar.join(" "));
    L.push("Que lo muestren: " + t.dua.expresar.join(" "));
    if (est.nec.length) {
      L.push("", "AJUSTES");
      est.nec.forEach(function (k) { var n = NEC[k]; L.push(n.t + ": " + n.aula.concat(n.ev).join(" ")); });
    }
    return L.join("\n");
  }
  function avisar(msg) { var a = document.getElementById("pl-aviso"); if (a) { a.textContent = msg; setTimeout(function () { if (a.textContent === msg) a.textContent = ""; }, 4000); } }
  function copiar(txt, msg) {
    var hecho = function () { avisar(msg); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(hecho, function () { aMano(txt); });
    else aMano(txt);
    function aMano(t) {
      var ta = el("textarea", {}); ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); hecho(); } catch (e) { avisar("No se pudo copiar. Selecciona el texto a mano."); }
      ta.remove();
    }
  }
  function enlaceCompartir() {
    return location.href.split("#")[0] + "#p/" + est.n + "/" + est.t + "/" + est.m + (est.nec.length ? "/" + est.nec.join(",") : "");
  }

  raiz.addEventListener("click", function (ev) {
    var b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.otra) {
      if (!confirmarPerder()) return;
      est[b.dataset.otra] += 1;
      armar(false);
      var nb = raiz.querySelector('[data-otra="' + b.dataset.otra + '"]'); if (nb) nb.focus();
    } else if (b.id === "pl-imprimir") {
      document.body.classList.add("imprime-plan");
      window.print();
      setTimeout(function () { document.body.classList.remove("imprime-plan"); }, 500);
    } else if (b.id === "pl-word") {
      word();
    } else if (b.id === "pl-editar") {
      var h = document.getElementById("pl-hoja"), on = !h.isContentEditable;
      h.contentEditable = on ? "true" : "false";
      h.classList.toggle("editando", on);
      b.setAttribute("aria-pressed", String(on));
      b.textContent = on ? "✅ Listo" : "✏️ Editar";
      avisar(on ? "Toca cualquier texto de la hoja para cambiarlo. Luego imprime." : "Cambios listos. Si cambias de tema se arma una hoja nueva.");
      if (on) h.focus();
    } else if (b.id === "pl-copiar") {
      var hoja = document.getElementById("pl-hoja");
      copiar(hoja.classList.contains("editando") || hoja.dataset.editada ? textoHoja(hoja) : texto(), "Copiado. Pégalo en Word, en tu libreta digital o en WhatsApp.");
    } else if (b.id === "pl-compartir") {
      var url = enlaceCompartir();
      if (navigator.share) navigator.share({ title: "Planeación rápida", text: "Te comparto esta sesión para la clase:", url: url }).catch(function () {});
      else copiar(url, "Enlace copiado. Quien lo abra verá la misma sesión.");
    }
  });
  raiz.addEventListener("input", function () { var h = document.getElementById("pl-hoja"); if (h) h.dataset.editada = "1"; });
  // Word abre HTML con extensión .doc y deja editarlo.
  function word() {
    var c = document.getElementById("pl-hoja").cloneNode(true);
    c.querySelectorAll(".no-imprimir").forEach(function (n) { n.remove(); });
    c.querySelectorAll("img.tw").forEach(function (i) { i.replaceWith(i.alt || ""); });
    c.querySelectorAll("a").forEach(function (a) { a.setAttribute("href", a.href); });
    var h = '<html xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><style>@page{size:21.59cm 27.94cm;margin:2cm}body{font-family:Arial,sans-serif;font-size:11pt}h2{font-size:18pt}h3{font-size:14pt}h4{font-size:11.5pt}</style></head><body>' + c.innerHTML + "</body></html>";
    var a = el("a", { href: URL.createObjectURL(new Blob(["\ufeff" + h], { type: "application/msword" })), download: "planeacion-" + est.t + "-" + est.n + ".doc" });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000);
    avisar("Listo. Ábrelo en Word o en LibreOffice para cambiarlo.");
  }
  function confirmarPerder() {
    var h = document.getElementById("pl-hoja");
    return !(h && h.dataset.editada) || window.confirm("Se perderán los cambios que escribiste. ¿Seguir?");
  }
  function textoHoja(h) {
    var c = h.cloneNode(true);
    c.querySelectorAll(".no-imprimir").forEach(function (n) { n.remove(); });
    c.querySelectorAll("img.tw").forEach(function (i) { i.replaceWith(i.alt || ""); });
    c.querySelectorAll("li").forEach(function (li) { li.insertBefore(document.createTextNode("\n- "), li.firstChild); });
    c.querySelectorAll("h2,h3,h4,p").forEach(function (n) { n.insertBefore(document.createTextNode("\n\n"), n.firstChild); });
    return c.textContent.replace(/[ \t]+/g, " ").replace(/\n\s*\n\s*\n+/g, "\n\n").trim();
  }

  var ini = cargar();
  if (ini) {
    est.n = NIV[ini.n] ? ini.n : ""; est.t = TEMA[ini.t] ? ini.t : ""; est.m = ini.m || 45;
    est.nec = (ini.nec || []).filter(function (x) { return NEC[x]; });
    pintarForm();
    if (ini.auto) armar(true);
  }
})();

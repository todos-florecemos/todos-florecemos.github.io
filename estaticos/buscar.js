/* Buscador del sitio. El índice (buscar.json) lo arma buscar.py. Todo ocurre en el aparato: no se guarda ni se manda lo que se escribe.
   Entiende sin acentos, plurales, sinónimos (contenido/buscar.yaml) y letras cambiadas. */
(function () {
  var LETRA = 3, datos = null, pidiendo = null, dlg = null, MAX = 40;
  var VACIAS = " a al con como de del el en es ella hija hijo la las lo los me mi mis muy no nina nino para por que se su sus tiene un una unos unas y o ";
  function limpia(t) { return String(t || "").toLowerCase().normalize("NFC").replace(/ñ/g, "\u0001").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\u0001/g, "ñ").replace(/[^a-z0-9ñ]+/g, " ").trim(); }
  function sinEnie(t) { return t.replace(/ñ/g, "n"); }  // «nino» también encuentra «niño», pero la letra ñ no es la n
  function raiz(p) { return p.length > 4 ? p.replace(/(?:es|s)$/, "") : p; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function perfil() { try { var p = JSON.parse(localStorage.getItem("tf-perfil") || "[]"); return p.length && p.length < 3 ? p : []; } catch (e) { return []; } }

  function carga() {
    if (datos) return Promise.resolve(datos);
    return pidiendo || (pidiendo = fetch(window.TF_INDICE || "buscar.json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
      var vocab = {};
      d.f = d.f.map(function (f) {
        var x = { t: f[0], u: f[1], k: f[2], e: f[3], d: f[4], p: f[6], nt: " " + limpia(f[0]), nm: " " + limpia(f[5]), nd: " " + limpia(f[4]) };
        x.enie = /ñ/.test(x.nt + x.nm + x.nd);
        (x.nt + x.nm).split(" ").forEach(function (w) { if (w.length > 3) vocab[w] = 1; });
        return x;
      });
      d.sin = d.sin.map(function (g) { return g.map(limpia); });
      d.sin.forEach(function (g) { g.forEach(function (w) { if (w.length > 3) vocab[w] = 1; }); });
      d.vocab = Object.keys(vocab); return (datos = d);
    }).catch(function (e) { pidiendo = null; throw e; }));
  }

  // Distancia de edición con tope: 1 letra en palabras cortas, 2 en largas.
  function cerca(a, b, tope) {
    if (Math.abs(a.length - b.length) > tope) return tope + 1;
    var ant = [], i, j, act, min;
    for (j = 0; j <= b.length; j++) ant[j] = j;
    for (i = 1; i <= a.length; i++) {
      act = [i]; min = i;
      for (j = 1; j <= b.length; j++) { act[j] = Math.min(ant[j] + 1, act[j - 1] + 1, ant[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (act[j] < min) min = act[j]; }
      if (min > tope) return tope + 1; ant = act;
    }
    return ant[b.length];
  }
  function corrige(p) {
    var tope = p.length > 6 ? 2 : 1, mejor = null, d = tope + 1;
    if (p.length < 4) return null;
    datos.vocab.forEach(function (w) { var x = cerca(p, w, tope); if (x < d) { d = x; mejor = w; } });
    return mejor;
  }
  function variantes(p) {
    var r = [[p, 1]], c = raiz(p); if (c !== p) r.push([c, .95]);
    datos.sin.forEach(function (g) {
      if (g.some(function (w) { return w === p || (p.length > 3 && raiz(w) === c); })) g.forEach(function (w) { if (w !== p) r.push([raiz(w), .55]); });
    });
    return r;
  }
  function puntos(x, v) {
    if (v.length === 1) return (x.nt + " ").indexOf(" " + v + " ") >= 0 ? (x.k === LETRA ? 40 : 6) : 0;
    var p = puntosEn(x.nt, x.nm, x.nd, v);
    return p || (v.indexOf("ñ") < 0 && x.enie ? puntosEn(sinEnie(x.nt), sinEnie(x.nm), sinEnie(x.nd), v) * .9 : 0);
  }
  function puntosEn(nt, nm, nd, v) {
    var w = " " + v;
    var i = nt.indexOf(w); if (i >= 0) return (nt.charAt(i + w.length) === " " || nt.length === i + w.length ? 12 : 9) + (i === 0 ? 2 : 0);
    if (nm.indexOf(w) >= 0) return 5;
    if (nd.indexOf(w) >= 0) return 3;
    return 0;
  }
  function busca(q) {
    // Las frases con sinónimos («silla de ruedas», «no habla») cuentan como una sola palabra.
    var t = " " + limpia(q) + " ", ps = [];
    datos.sin.forEach(function (g) { g.forEach(function (w) { if (w.indexOf(" ") > 0 && t.indexOf(" " + w + " ") >= 0) { ps.push(w); t = t.replace(" " + w + " ", " "); } }); });
    ps = ps.concat(t.split(" ").filter(Boolean));
    // «letra a», «vocal e»: ahí la letra suelta es lo que se busca.
    var deLetra = /^ ?(la )?(letra|vocal|consonante) [a-zñ] $/.test(t);
    var utiles = ps.filter(function (p) { return (deLetra && p.length === 1) || VACIAS.indexOf(" " + p + " ") < 0; });
    if (utiles.length) ps = utiles;
    if (!ps.length) return { r: [], cambio: "", exactos: 0 };
    // «parte»: vale con que coincida alguna palabra; van primero los que tienen más.
    function corre(ps, parte) {
      var vs = ps.map(variantes), mio = perfil(), frase = " " + ps.join(" ");
      return datos.f.map(function (x) {
        var s = 0, van = 0;
        for (var i = 0; i < vs.length; i++) {
          var m = 0; vs[i].forEach(function (v) { m = Math.max(m, puntos(x, v[0]) * v[1]); });
          if (!m && !parte) return null; if (m) { van++; s += m; }
        }
        if (!van) return null;
        if (parte) s += van * 20;
        if (ps.length > 1 && x.nt.indexOf(frase) >= 0) s += 6;
        if (x.p && mio.length) s += mio.some(function (p) { return x.p.indexOf(p) >= 0; }) ? 2 : -1;
        if (x.k === 0) s += 1.5; else if (x.k === 7) s -= 3;  // las páginas antes que las definiciones
        return [s, x];
      }).filter(Boolean).sort(function (a, b) { return b[0] - a[0]; }).map(function (y) { return y[1]; });
    }
    var r = corre(ps), cambio = "", exactos;
    if (!r.length) {
      var otra = ps.map(function (p) { return datos.vocab.indexOf(p) >= 0 ? p : corrige(p) || p; });
      if (otra.join() !== ps.join()) { r = corre(otra); if (r.length) cambio = otra.join(" "); }
    }
    exactos = r.length;
    if (ps.length > 1 && r.length < 5 && !deLetra) {
      var ya = {}; r.forEach(function (x) { ya[x.u] = 1; });
      r = r.concat(corre(cambio ? cambio.split(" ") : ps, true).filter(function (x) { return !ya[x.u]; }).slice(0, 12));
    }
    return { r: r, cambio: cambio, exactos: exactos };
  }

  /* ---------- pantalla (la misma en la ventana y en buscar.html) ---------- */
  function monta(caja) {
    var input = caja.querySelector("input"), sale = caja.querySelector(".b-salida"), tipo = -1, espera = 0;
    sale.innerHTML = '<p class="b-estado suave" role="status"></p><div class="b-tipos chips-filtro en-fila" role="group" aria-label="Qué mostrar" hidden></div><ul class="b-lista"></ul><div class="b-nada" hidden></div>';
    var estado = sale.querySelector(".b-estado"), tipos = sale.querySelector(".b-tipos"), lista = sale.querySelector(".b-lista"), nada = sale.querySelector(".b-nada");
    function sugerencias() {
      var p = perfil(), xs = []; (p.length ? p : ["alumno", "familia", "maestra"]).forEach(function (k) { (datos.sug[k] || []).slice(0, p.length ? 5 : 2).forEach(function (s) { if (xs.indexOf(s) < 0) xs.push(s); }); });
      var as = []; (p.length ? p : ["alumno"]).forEach(function (k) { (datos.acc[k] || []).slice(0, p.length === 2 ? 2 : 4).forEach(function (a) { as.push(a); }); });
      return '<div class="b-accesos">' + as.map(function (a) { return '<a href="' + esc(a[2]) + '"><span aria-hidden="true">' + a[0] + "</span>" + esc(a[1]) + "</a>"; }).join("") + '</div><p><strong>Prueba con</strong></p><div class="b-sug">' + xs.map(function (s) { return '<button type="button" class="boton sec chico" data-sug="' + esc(s) + '">' + esc(s) + "</button>"; }).join("") + "</div>";
    }
    function pinta() {
      var q = input.value.trim();
      if (!datos) return;
      if (!q) { estado.textContent = ""; tipos.hidden = true; lista.innerHTML = ""; nada.hidden = false; nada.innerHTML = sugerencias(); return; }
      var b = busca(q), hay = {};
      b.r.forEach(function (x) { hay[x.k] = (hay[x.k] || 0) + 1; });
      if (tipo >= 0 && !hay[tipo]) tipo = -1;
      var ver = tipo < 0 ? b.r : b.r.filter(function (x) { return x.k === tipo; }), n = ver.length;
      estado.textContent = !n ? "" : (b.cambio ? "Mostrando «" + b.cambio + "». " : "") + (n === 1 ? "1 resultado" : n + " resultados") + (n > MAX ? ". Estos son los primeros " + MAX : "");
      var ks = Object.keys(hay); tipos.hidden = ks.length < 2;
      tipos.innerHTML = '<button type="button" data-k="-1" aria-pressed="' + (tipo < 0) + '">Todo</button>' + datos.tipos.map(function (t, k) {
        return hay[k] ? '<button type="button" data-k="' + k + '" aria-pressed="' + (tipo === k) + '">' + t[0] + " " + esc(t[1]) + " <small>" + hay[k] + "</small></button>" : "";
      }).join("");
      lista.innerHTML = ver.slice(0, MAX).map(function (x, i) {
        var aparte = tipo < 0 && i === b.exactos ? '<li class="b-tambien">' + (i ? "También podría servirte" : "Esto se parece a lo que buscas") + "</li>" : "";
        return aparte + '<li><a href="' + esc(x.u) + '"><span class="b-ico" aria-hidden="true">' + x.e + "</span><span><strong>" + esc(x.t) + "</strong><small>" + esc(datos.tipos[x.k][1]) + (x.d ? " · " + esc(x.d) : "") + "</small></span></a></li>";
      }).join("");
      nada.hidden = !!n; sinRed();
      if (!n) { estado.textContent = "No encontré nada con «" + q + "»."; nada.innerHTML = '<p>Escribe otra palabra o una más corta.</p>' + sugerencias() + '<p data-perfil="familia maestra">¿Falta algo? <a href="buzon.html#sitio">Dile a la maestra</a>.</p>'; }
    }
    // Sin internet, avisa qué resultados no están guardados en este aparato.
    function sinRed() {
      if (navigator.onLine !== false || !window.caches) return;
      lista.querySelectorAll("a").forEach(function (a) {
        caches.match(a.href.split("#")[0], { ignoreSearch: true }).then(function (x) {
          if (!x && !a.querySelector(".b-falta")) a.querySelector("small").insertAdjacentHTML("afterbegin", '<span class="b-falta">📡 Necesita internet</span> · ');
        });
      });
    }
    function pronto() { clearTimeout(espera); espera = setTimeout(pinta, 90); }
    input.addEventListener("input", function () { tipo = -1; pronto(); });
    caja.querySelector("form").addEventListener("submit", function (e) {
      e.preventDefault(); clearTimeout(espera); pinta(); var a = lista.querySelector("a"); if (a) a.focus();
    });
    caja.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (b.dataset.sug) { input.value = b.dataset.sug; tipo = -1; pinta(); input.focus(); }
      if (b.dataset.k) { tipo = Number(b.dataset.k); pinta(); var on = tipos.querySelector('[data-k="' + tipo + '"]'); if (on) { on.focus(); on.scrollIntoView({ block: "nearest", inline: "center" }); } }
    });
    caja.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      var xs = [input].concat(Array.prototype.slice.call(lista.querySelectorAll("a"))), i = xs.indexOf(document.activeElement);
      if (i < 0) return; e.preventDefault(); var s = xs[Math.max(0, Math.min(xs.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))]; s.focus();
    });
    function trae() {
      estado.textContent = "Cargando…";
      return carga().then(pinta).catch(function () { estado.textContent = ""; nada.hidden = false; nada.innerHTML = '<p>No se pudo abrir el buscador. Revisa tu internet.</p><button type="button" class="boton" data-otra>Intentar otra vez</button>'; nada.querySelector("[data-otra]").onclick = trae; });
    }
    trae();
    return { pinta: pinta, input: input };
  }

  function abrir() {
    if (!dlg) {
      dlg = document.createElement("dialog"); dlg.className = "b-dialogo"; dlg.setAttribute("aria-label", "Buscar en el sitio");
      dlg.innerHTML = '<form class="b-forma" role="search"><label class="sr" for="b-dlg">Buscar en el sitio</label><input id="b-dlg" type="search" placeholder="¿Qué buscas?" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">' +
        '<button type="button" class="b-cerrar" aria-label="Cerrar el buscador">✕</button></form><div class="b-salida"></div>';
      document.body.appendChild(dlg);
      dlg.querySelector(".b-cerrar").addEventListener("click", function () { dlg.close(); });
      dlg.addEventListener("click", function (e) { if (e.target === dlg || e.target.closest(".b-lista a, .b-accesos a")) dlg.close(); });
      dlg.vista = monta(dlg);
    }
    var menu = document.getElementById("menu"); if (menu) menu.classList.remove("abierto");
    dlg.showModal(); dlg.vista.input.focus(); dlg.vista.input.select();
  }
  window.TFBuscar = { abrir: abrir, busca: function (q) { return carga().then(function () { return busca(q); }); } };

  var pag = document.getElementById("buscar-pagina");
  if (pag) {
    var i = pag.querySelector("input"); i.value = new URLSearchParams(location.hash.slice(1)).get("q") || "";
    if (i.value) history.replaceState(null, "", location.pathname);  // que la búsqueda no se quede en el historial
    monta(pag); if (!i.value) i.focus({ preventScroll: true });
  }
})();

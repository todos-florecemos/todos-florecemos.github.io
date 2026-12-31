/* Memorama y rompecabezas de Zacatecas. Datos: window.AP_DATOS (contenido/zacatecas.yaml). */
(function () {
  var caja = document.getElementById("zac");
  if (!caja || !window.AP) return;
  var el = AP.el, mezcla = AP.mezcla, D = window.AP_DATOS || {}, COSAS = D.cosas || [], PUZ = D.rompecabezas || [];
  var TIPOS = { lugar: "📍 Lugares", tradicion: "🎉 Tradiciones", comida: "🍽️ Comida", animal: "🐾 Animales", planta: "🌿 Plantas" };

  function dibujo(c, grande) {
    if (c.foto) return el("span", { class: "zac-foto" }, [el("img", { src: "zacatecas/" + c.foto, alt: c.n, loading: "lazy" })]);
    return el("span", { class: grande ? "zac-e grande" : "zac-e", "aria-hidden": "true", texto: c.e });
  }
  function creditos(lista) {
    var cs = lista.filter(function (c) { return c.credito; });
    return cs.length ? el("p", { class: "suave creditos-zac", texto: "Fotos: " + cs.map(function (c) { return c.n + ": " + c.credito; }).join(" · ") }) : null;
  }

  /* ---------- memorama ---------- */
  function memorama() {
    var n = AP.nivel(), pares = n === "preescolar" ? 6 : 8;
    var tipos = Object.keys(TIPOS), elegidas = [];
    // De cada tipo un poco, para que salgan lugares, comida, animales y tradiciones.
    var porTipo = {}; mezcla(COSAS).forEach(function (c) { (porTipo[c.k] = porTipo[c.k] || []).push(c); });
    for (var i = 0; elegidas.length < pares && i < 40; i++) { var l = porTipo[tipos[i % tipos.length]]; if (l && l.length) elegidas.push(l.shift()); }
    var cartas = [];
    elegidas.forEach(function (c, k) {
      if (n === "preescolar") { cartas.push({ k: k, c: c, cara: "dibujo" }, { k: k, c: c, cara: "dibujo" }); }
      else if (n === "primaria") { cartas.push({ k: k, c: c, cara: "dibujo" }, { k: k, c: c, cara: "nombre" }); }
      else { cartas.push({ k: k, c: c, cara: "nombre" }, { k: k, c: c, cara: "par" }); }
    });
    cartas = mezcla(cartas);
    caja.textContent = "";
    var texto = n === "preescolar" ? "Encuentra los dibujos iguales." : n === "primaria" ? "Junta cada dibujo con su nombre." : "Junta cada lugar, tradición o ser vivo con el dato que le corresponde.";
    caja.appendChild(el("div", { class: "ap-lee" }, [el("p", { class: "ap-q", texto: texto }), AP.botonVoz(texto, "Escuchar la instrucción")]));
    var estado = el("p", { class: "suave", "aria-live": "polite", texto: "Parejas: 0 de " + pares });
    var rej = el("div", { class: "zac-memo n" + (n === "preescolar" ? 3 : 4) + (n === "secundaria" ? " texto" : "") });
    var abiertas = [], hechas = 0, vueltas = 0, bloqueado = false, r = el("div", { class: "ap-retro", "aria-live": "polite" });
    cartas.forEach(function (ca, i) {
      var frente = el("span", { class: "zac-frente", "aria-hidden": "true" }, ca.cara === "dibujo" ? [dibujo(ca.c), n === "preescolar" ? el("small", { texto: ca.c.n }) : null] :
        ca.cara === "nombre" ? [n === "secundaria" ? el("span", { class: "zac-e chica", "aria-hidden": "true", texto: ca.c.e }) : null, el("strong", { texto: ca.c.n })] : [el("small", { texto: ca.c.par })]);
      var b = el("button", { type: "button", class: "zac-carta", "aria-label": "Carta " + (i + 1) + ", boca abajo" }, [el("span", { class: "zac-reverso", "aria-hidden": "true", texto: "🌸" }), frente]);
      b.addEventListener("click", function () {
        if (bloqueado || b.classList.contains("abierta")) return;
        b.classList.add("abierta");
        b.setAttribute("aria-label", ca.cara === "par" ? ca.c.par : ca.c.n);
        if (n !== "secundaria" || ca.cara === "nombre") AP.hablar(ca.cara === "par" ? ca.c.par : ca.c.n);
        abiertas.push({ b: b, ca: ca });
        if (abiertas.length === 2) {
          vueltas++;
          var a = abiertas[0], z = abiertas[1];
          if (a.ca.k === z.ca.k) {
            a.b.classList.add("hecha"); z.b.classList.add("hecha"); a.b.disabled = z.b.disabled = true; abiertas = []; hechas++;
            estado.textContent = "Parejas: " + hechas + " de " + pares;
            AP.retro(r, "¡Pareja! " + a.ca.c.n + ": " + a.ca.c.dato, true, n === "preescolar" ? false : undefined);
            if (hechas === pares) AP.sigue(r, true, function () { AP.finRonda(caja, "zacatecas:memorama-" + n, pares, TFJardin.totalMemorama(pares, vueltas), memorama, "¡Encontraste todas las parejas!"); });
          } else {
            bloqueado = true; r.className = "ap-retro suave"; r.textContent = "No son pareja. Fíjate dónde están y sigue buscando.";
            setTimeout(function () { [a, z].forEach(function (x) { x.b.classList.remove("abierta"); x.b.setAttribute("aria-label", "Carta boca abajo"); }); abiertas = []; bloqueado = false; }, n === "preescolar" ? 1400 : 1100);
          }
        }
      });
      rej.appendChild(b);
    });
    caja.appendChild(estado); caja.appendChild(rej); caja.appendChild(r);
    caja.appendChild(el("div", { class: "botones centro" }, [el("button", { type: "button", class: "boton sec", texto: "🔀 Otras cartas", onclick: memorama })]));
    var cr = creditos(elegidas); if (cr) caja.appendChild(cr);
  }

  /* ---------- rompecabezas ---------- */
  function elegirPuzzle() {
    caja.textContent = "";
    caja.appendChild(el("p", { class: "ap-q", texto: "Elige un dibujo para armar." }));
    caja.appendChild(el("div", { class: "rejilla zac-elige" }, PUZ.map(function (p) {
      return el("button", { type: "button", class: "zac-mini", onclick: function () { opcionesPuzzle(p); } }, [el("img", { src: p.foto ? "zacatecas/" + p.foto : p.img, alt: "" }), el("strong", { texto: p.titulo })]);
    })));
  }
  function opcionesPuzzle(p) {
    var n = AP.nivel(), ops = n === "preescolar" ? [[2, "4 piezas"], [3, "9 piezas"]] : n === "primaria" ? [[3, "9 piezas"], [4, "16 piezas"]] : [[3, "Deslizante de 9"], [4, "Deslizante de 16"]];
    caja.textContent = "";
    caja.appendChild(el("div", { class: "fila" }, [el("button", { type: "button", class: "boton sec chico", texto: "← Dibujos", onclick: elegirPuzzle }), el("h3", { texto: p.titulo })]));
    caja.appendChild(el("p", { texto: "¿De cuántas piezas?" }));
    caja.appendChild(el("div", { class: "botones" }, ops.map(function (o) { return el("button", { type: "button", class: "boton", texto: o[1], onclick: function () { armar(p, o[0], n === "secundaria"); } }); })));
    if (n === "secundaria") caja.appendChild(el("p", { class: "suave", texto: "En el deslizante solo se mueven las piezas que están junto al hueco." }));
  }
  function armar(p, lado, deslizante) {
    var total = lado * lado, orden = [], sel = null, movs = 0, src = p.foto ? "zacatecas/" + p.foto : p.img;
    for (var i = 0; i < total; i++) orden.push(i);
    var hueco = total - 1;
    if (deslizante) {
      var h = hueco, prev = -1;
      for (var k = 0; k < 160 * lado; k++) {
        var vec = vecinos(h, lado).filter(function (x) { return x !== prev; }), v = AP.uno(vec);
        orden[h] = orden[v]; orden[v] = hueco; prev = h; h = v;
      }
    } else {
      do { orden = mezcla(orden); } while (orden.every(function (x, i) { return x === i; }));
    }
    caja.textContent = "";
    caja.appendChild(el("div", { class: "fila" }, [el("button", { type: "button", class: "boton sec chico", texto: "← Dibujos", onclick: elegirPuzzle }), el("h3", { texto: p.titulo })]));
    caja.appendChild(el("p", { class: "suave", texto: deslizante ? "Toca una pieza junto al hueco para moverla." : "Toca dos piezas para cambiarlas de lugar." }));
    var cont = el("div", { class: "zac-puzzle-caja" });
    var rej = el("div", { class: "zac-puzzle", style: "grid-template-columns:repeat(" + lado + ",1fr)" });
    var modelo = el("img", { class: "zac-modelo", src: src, alt: "Así se ve el dibujo armado" });
    cont.appendChild(rej); cont.appendChild(el("figure", { class: "zac-modelo-fig" }, [modelo, el("figcaption", { class: "suave", texto: "Modelo" })]));
    var r = el("div", { class: "ap-retro", "aria-live": "polite" });
    function pinta() {
      rej.textContent = "";
      orden.forEach(function (pieza, pos) {
        var vacia = deslizante && pieza === hueco;
        var b = el("button", { type: "button", class: "zac-pieza" + (vacia ? " vacia" : "") + (sel === pos ? " sel" : ""), "aria-label": vacia ? "Hueco" : "Pieza " + (pieza + 1) + " en el lugar " + (pos + 1) });
        if (!vacia) { b.style.backgroundImage = "url(" + src + ")"; b.style.backgroundSize = lado * 100 + "%"; b.style.backgroundPosition = (pieza % lado) * 100 / (lado - 1) + "% " + Math.floor(pieza / lado) * 100 / (lado - 1) + "%"; }
        b.addEventListener("click", function () { toca(pos); });
        rej.appendChild(b);
      });
    }
    function toca(pos) {
      if (deslizante) {
        var hpos = orden.indexOf(hueco);
        if (vecinos(hpos, lado).indexOf(pos) < 0) return;
        orden[hpos] = orden[pos]; orden[pos] = hueco; movs++;
      } else {
        if (sel === null) { sel = pos; pinta(); return; }
        var t = orden[sel]; orden[sel] = orden[pos]; orden[pos] = t; sel = null; movs++;
      }
      pinta();
      if (orden.every(function (x, i) { return x === i; })) listo();
    }
    function listo() {
      rej.classList.add("completo");
      var fin = el("div", { class: "zac-listo" });
      fin.appendChild(el("p", { class: "ap-q", texto: "¡Armaste " + p.titulo + "! " + p.dato }));
      fin.appendChild(AP.botonVoz(p.dato, "Escuchar el dato"));
      caja.appendChild(fin);
      var cierra = function () { var f = el("div"); caja.appendChild(f); AP.finRonda(f, "zacatecas:rompecabezas-" + AP.nivel(), 1, 1, function () { opcionesPuzzle(p); }, "¡Rompecabezas terminado en " + movs + " movimientos!"); };
      if (AP.nivel() === "preescolar" || !p.pregunta) { AP.hablar("¡Lo armaste! " + p.dato); AP.sigue(fin, true, cierra); return; }
      var r2 = el("div", { class: "ap-retro", "aria-live": "polite" }), bs = el("div", { class: "ap-opciones-r" });
      fin.appendChild(el("p", { class: "ap-tipo", texto: "Una pregunta para terminar" }));
      fin.appendChild(el("p", { class: "ap-q", texto: p.pregunta }));
      mezcla(p.o.map(function (x, i) { return i; })).forEach(function (i) {
        bs.appendChild(el("button", { type: "button", class: "ap-op", texto: p.o[i], onclick: function () {
          if (i === p.ok) { this.classList.add("bien"); bs.querySelectorAll("button").forEach(function (b) { b.disabled = true; }); AP.retro(r2, AP.animo(), true); AP.sigue(r2, true, cierra); }
          else { this.classList.add("mal"); this.disabled = true; AP.retro(r2, AP.calma(), false); }
        } }));
      });
      fin.appendChild(bs); fin.appendChild(r2);
    }
    caja.appendChild(cont); caja.appendChild(r);
    if (p.credito) caja.appendChild(el("p", { class: "suave creditos-zac", texto: "Foto: " + p.credito }));
    pinta();
  }
  function vecinos(i, lado) {
    var x = i % lado, y = Math.floor(i / lado), v = [];
    if (x > 0) v.push(i - 1); if (x < lado - 1) v.push(i + 1); if (y > 0) v.push(i - lado); if (y < lado - 1) v.push(i + lado);
    return v;
  }

  /* ---------- conoce ---------- */
  function conoce() {
    var n = AP.nivel();
    caja.textContent = "";
    caja.appendChild(el("p", { class: "ap-q", texto: "Toca 🔊 para escuchar. ¿Cuáles conoces? ¿Cuál te gustaría visitar o probar?" }));
    Object.keys(TIPOS).forEach(function (k) {
      var l = COSAS.filter(function (c) { return c.k === k; });
      caja.appendChild(el("h3", { texto: TIPOS[k] }));
      caja.appendChild(el("ul", { class: "zac-lista" }, l.map(function (c) {
        var txt = c.n + ". " + c.dato + (n === "secundaria" ? " " + c.par + "." : "");
        return el("li", { class: "zac-item" }, [dibujo(c), el("div", {}, [el("strong", { texto: c.n }), el("p", { texto: c.dato }), n === "secundaria" ? el("p", { class: "suave", texto: "📌 " + c.par }) : null]), AP.botonVoz(txt, "Escuchar sobre " + c.n)]);
      })));
    });
    if (n === "secundaria") caja.appendChild(el("p", { class: "tarjeta amarillo", texto: "🔎 Reto: elige uno y busca dos datos más en un libro o con alguien de tu familia. ¿En qué se parece a lo que hay donde tú vives?" }));
    var cr = creditos(COSAS); if (cr) caja.appendChild(cr);
  }

  var vista = AP.pestanas("z", function (z) { pinta(z); });
  function pinta(z) { z = z || vista(); if (z === "rompecabezas") elegirPuzzle(); else if (z === "conoce") conoce(); else memorama(); }
  AP.alCambiarNivel(function () { pinta(); });
  pinta();
})();

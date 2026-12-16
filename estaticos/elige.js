/* Cuentos para elegir: el alumno decide el camino y responde preguntas de comprensión.
   Datos: window.AP_DATOS.cuentos (contenido/elige.yaml). */
(function () {
  var D = (window.AP_DATOS || {}).cuentos || [], caja = document.getElementById("elige");
  if (!caja || !window.AP) return;
  var el = AP.el;
  var NOMBRE_K = { literal: "🔎 Pregunta literal", inferencial: "🧩 Pregunta para deducir", critica: "💭 ¿Tú qué opinas?" };

  function lista() {
    caja.textContent = "";
    var n = AP.nivel(), propios = D.filter(function (c) { return c.nivel === n; }), otros = D.filter(function (c) { return c.nivel !== n; });
    var hechos = AP.leer("tf-elige", {});
    function tarjeta(c) {
      var fines = Object.keys(c.nodos).filter(function (k) { return c.nodos[k].fin; }).length, vistos = (hechos[c.id] || []).length;
      return el("a", { class: "seccion " + (c.color || "lavanda"), href: "#cuento/" + c.id }, [
        el("span", { class: "emoji", "aria-hidden": "true", texto: c.emoji }), el("strong", { texto: c.titulo }), el("small", { texto: c.resumen }),
        vistos ? el("small", { class: "ap-chip", texto: "🏁 " + vistos + " de " + fines + (fines === 1 ? " final" : " finales") }) : null
      ]);
    }
    caja.appendChild(el("h2", { texto: "Cuentos para tu nivel" }));
    caja.appendChild(el("div", { class: "rejilla" }, propios.map(tarjeta)));
    if (otros.length) {
      caja.appendChild(el("details", { class: "tarjeta ap-otros" }, [el("summary", { texto: "Cuentos de otros niveles" }), el("div", { class: "rejilla" }, otros.map(tarjeta))]));
    }
  }

  var cuento, ok, tot, camino;
  function abrir(id) {
    cuento = D.filter(function (c) { return c.id === id; })[0];
    if (!cuento) { lista(); return; }
    ok = 0; tot = 0; camino = [];
    escena("inicio");
  }
  function escena(k) {
    var n = cuento.nodos[k]; if (!n) return;
    camino.push(k);
    caja.textContent = "";
    var art = el("article", { class: "tarjeta ap-escena " + (cuento.color || "") });
    art.appendChild(el("div", { class: "fila cuento-cab" }, [el("a", { class: "boton sec chico", href: "#", texto: "← Cuentos" }), el("h2", { texto: cuento.emoji + " " + cuento.titulo })]));
    art.appendChild(el("p", { class: "ap-dibujo", "aria-hidden": "true", texto: n.e }));
    var texto = el("p", { class: "ap-texto", texto: n.t });
    art.appendChild(el("div", { class: "ap-lee" }, [texto, AP.botonVoz(function () { return n.t; }, "Escuchar el cuento")]));
    var zona = el("div", { class: "ap-zona" });
    art.appendChild(zona);
    caja.appendChild(art);
    if (AP.nivel() === "preescolar") AP.hablar(n.t);
    art.querySelector("h2").setAttribute("tabindex", "-1"); art.querySelector("h2").focus({ preventScroll: true });
    art.scrollIntoView({ block: "start", behavior: AP.sinMovimiento() ? "auto" : "smooth" });
    if (n.p) pregunta(zona, n.p, function () { siguiente(zona, n, k); });
    else siguiente(zona, n, k);
  }
  function pregunta(zona, p, luego) {
    var q = el("div", { class: "ap-pregunta" });
    q.appendChild(el("p", { class: "ap-tipo", texto: NOMBRE_K[p.k] || "Pregunta" }));
    q.appendChild(el("div", { class: "ap-lee" }, [el("p", { class: "ap-q", texto: p.q }), AP.botonVoz(function () { return p.q + (p.o ? ". " + p.o.join(". ") : ""); }, "Escuchar la pregunta")]));
    var r = el("div", { class: "ap-retro", "aria-live": "polite" });
    zona.appendChild(q);
    if (p.abierta) {
      q.appendChild(el("p", { class: "suave", texto: "No hay una sola respuesta. Contéstala como quieras: en voz alta, en tu cuaderno, con un audio o con un dibujo." }));
      q.appendChild(el("div", { class: "botones" }, [el("button", { type: "button", class: "boton", texto: "✅ Ya lo pensé", onclick: function () { this.disabled = true; luego(); } })]));
      return;
    }
    var intentos = 0, contado = false;
    var orden = AP.mezcla(p.o.map(function (t, i) { return i; }));
    var bs = el("div", { class: "ap-opciones-r" });
    orden.forEach(function (i) {
      bs.appendChild(el("button", { type: "button", class: "ap-op", texto: p.o[i], onclick: function () {
        if (this.disabled) return;
        intentos++;
        if (i === p.ok) {
          if (!contado) { tot++; if (intentos === 1) ok++; contado = true; }
          this.classList.add("bien");
          bs.querySelectorAll("button").forEach(function (b) { b.disabled = true; });
          AP.retro(r, AP.animo() + (p.x ? " " + p.x : ""), true);
          luego();
        } else {
          this.classList.add("mal"); this.disabled = true;
          AP.retro(r, intentos === 1 ? "Mmm, vuelve a leer o escuchar el cuento y prueba otra." : AP.calma(), false);
        }
      } }));
    });
    q.appendChild(bs); q.appendChild(r);
  }
  function siguiente(zona, n, k) {
    if (n.fin) {
      var hechos = AP.leer("tf-elige", {}); hechos[cuento.id] = hechos[cuento.id] || [];
      if (hechos[cuento.id].indexOf(k) < 0) hechos[cuento.id].push(k);
      AP.guardar("tf-elige", hechos);
      var fines = Object.keys(cuento.nodos).filter(function (x) { return cuento.nodos[x].fin; }).length;
      var f = el("div", { class: "ap-fin-cuento" });
      zona.appendChild(f);
      AP.finRonda(f, "elige:" + cuento.id, ok, tot, function () { abrir(cuento.id); }, "🏁 Fin del cuento");
      f.appendChild(el("p", { class: "centro", texto: "Llegaste a " + hechos[cuento.id].length + " de " + fines + (fines === 1 ? " final." : " finales.") + (hechos[cuento.id].length < fines ? " Vuelve a empezar y elige otro camino." : " ¡Los conociste todos!") }));
      f.appendChild(el("div", { class: "botones centro" }, [el("a", { class: "boton sec", href: "#", texto: "📚 Otros cuentos" })]));
      return;
    }
    var ops = el("div", { class: "ap-caminos" });
    ops.appendChild(el("p", { class: "ap-tipo", texto: "🔀 ¿Qué pasa ahora? Tú decides" }));
    n.op.forEach(function (o) {
      ops.appendChild(el("button", { type: "button", class: "boton ap-camino", texto: o[0], onclick: function () { escena(o[1]); } }));
    });
    zona.appendChild(ops);
  }

  function ruta() {
    var m = location.hash.match(/^#cuento\/([\w-]+)/);
    if (m) abrir(m[1]); else lista();
  }
  window.addEventListener("hashchange", ruta);
  AP.alCambiarNivel(function () { if (!location.hash.match(/^#cuento/)) lista(); });
  ruta();
})();

/* Guía de estudio USICAMM: avance (localStorage tf-guia) y preguntas de cada tema. */
(function () {
  "use strict";
  var CLAVE = "tf-guia";
  function leer() {
    try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { return {}; }
  }
  function guardar(d) {
    try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (e) { /* sin espacio */ }
  }
  var d = leer();
  d.hechos = d.hechos || {};
  d.puntos = d.puntos || {};

  function el(tag, attrs, txt) {
    var x = document.createElement(tag);
    for (var k in attrs || {}) x.setAttribute(k, attrs[k]);
    if (txt != null) x.textContent = txt;
    return x;
  }
  function decir(t) {
    var v = document.createElement("div");
    v.innerHTML = t;
    return v.textContent;
  }

  // ---------- Página de un tema ----------
  var T = window.TF_GUIA_TEMA;
  if (T) {
    d.ultimo = T.n;
    guardar(d);
    var caja = document.querySelector("[data-gu-hecho]");
    if (caja) {
      caja.checked = !!d.hechos[T.n];
      caja.addEventListener("change", function () {
        d = leer(); d.hechos = d.hechos || {};
        if (caja.checked) d.hechos[T.n] = Date.now(); else delete d.hechos[T.n];
        guardar(d);
      });
    }
    var quiz = document.querySelector("[data-gu-quiz]");
    if (quiz) pintarQuiz(quiz, T.q);
  }

  function pintarQuiz(quiz, Q) {
    quiz.innerHTML = "";
    var buenas = 0, contestadas = 0;
    var marcador = el("p", { "class": "gu-puntaje", "aria-live": "polite" });
    Q.forEach(function (q, i) {
      var c = el("div", { "class": "gu-q" });
      var p = el("p");
      p.appendChild(el("span", { "class": "gu-qn", "aria-hidden": "true" }, String(i + 1)));
      var txt = el("span"); txt.innerHTML = q.p; p.appendChild(txt);
      c.appendChild(p);
      var ops = el("div", { "class": "us-opciones", role: "group", "aria-label": "Opciones de la pregunta " + (i + 1) });
      var porque = el("p", { "class": "gu-porque", "aria-live": "polite" });
      q.o.forEach(function (o, k) {
        var b = el("button", { type: "button", "class": "us-op" });
        b.innerHTML = "<strong>" + "abc"[k] + ")</strong> " + o;
        b.addEventListener("click", function () {
          var bien = k === q.r;
          Array.prototype.forEach.call(ops.children, function (x, n) {
            x.disabled = true;
            if (n === q.r) x.classList.add("correcta");
          });
          if (!bien) b.classList.add("incorrecta");
          porque.innerHTML = (bien ? "✅ <strong>¡Bien!</strong> " : "💡 <strong>La respuesta es " + "abc"[q.r] + ").</strong> ") + "Por qué: " + q.e;
          contestadas++; if (bien) buenas++;
          marcador.textContent = buenas + " de " + contestadas + " correctas" + (contestadas === Q.length ? " · ¡Terminaste!" : "");
          if (contestadas === Q.length) {
            d = leer(); d.puntos = d.puntos || {};
            d.puntos[T.n] = Math.max(d.puntos[T.n] || 0, buenas);
            guardar(d);
            otra.hidden = false;
          }
        });
        ops.appendChild(b);
      });
      c.appendChild(ops);
      c.appendChild(porque);
      quiz.appendChild(c);
    });
    quiz.appendChild(marcador);
    var otra = el("button", { type: "button", "class": "boton sec", hidden: "" }, "🔁 Contestar otra vez");
    otra.addEventListener("click", function () { pintarQuiz(quiz, Q); quiz.scrollIntoView({ behavior: "smooth", block: "start" }); });
    quiz.appendChild(otra);
  }

  // ---------- Índice ----------
  var L = window.TF_GUIA;
  if (L) {
    var hechos = 0;
    L.forEach(function (t) {
      var e = document.querySelector('[data-gu-estado="' + t.n + '"]');
      var a = document.querySelector('[data-gu-tema="' + t.n + '"]');
      var partes = [];
      if (d.hechos[t.n]) { partes.push("✅ Estudiado"); hechos++; if (a) a.classList.add("hecho"); }
      if (d.puntos[t.n] != null) partes.push("✍️ " + d.puntos[t.n] + "/" + t.q);
      if (e) e.textContent = partes.join(" · ");
    });
    var barra = document.querySelector("[data-gu-barra]");
    if (barra) barra.style.width = Math.round(100 * hechos / L.length) + "%";
    var res = document.querySelector("[data-gu-resumen]");
    if (res && hechos) res.textContent = "Llevas " + hechos + " de " + L.length + " temas estudiados.";
    var seguir = document.querySelector("[data-gu-seguir]");
    if (seguir && d.ultimo) {
      var u = L.filter(function (t) { return t.n === d.ultimo; })[0];
      if (u) {
        seguir.href = "usicamm-" + u.n + ".html";
        seguir.textContent = "▶️ Seguir: tema " + u.n + ", " + decir(u.t);
        seguir.hidden = false;
      }
    }
  }
})();

/* Tablero de comunicación: al tocar un pictograma se dice en voz alta y se agrega a la frase. */
(function () {
  var t = document.getElementById("tablero");
  if (!t) return;
  var frase = document.getElementById("frase"), palabras = [];
  function hablar(x) {
    if (!("speechSynthesis" in window) || !x) return;
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(x); u.lang = "es-MX"; u.rate = 0.9;
    var v = speechSynthesis.getVoices().filter(function (y) { return /^es/i.test(y.lang); });
    if (v.length) u.voice = v.find(function (y) { return /MX|419|US/.test(y.lang); }) || v[0];
    speechSynthesis.speak(u);
  }
  function pinta() {
    frase.innerHTML = "";
    if (!palabras.length) { var p = document.createElement("span"); p.className = "suave"; p.textContent = "Toca los dibujos para armar lo que quieres decir"; frase.appendChild(p); return; }
    palabras.forEach(function (w) {
      var s = document.createElement("span"); s.className = "frase-picto";
      var e;
      if (w[2]) { e = document.createElement("img"); e.src = "arasaac/" + w[2] + ".png"; e.alt = ""; e.className = "arasaac"; }
      else { e = document.createElement("span"); e.textContent = w[0]; e.setAttribute("aria-hidden", "true"); }
      var x = document.createElement("small"); x.textContent = w[1];
      s.appendChild(e); s.appendChild(x); frase.appendChild(s);
    });
  }
  t.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-emoji]");
    if (!b) return;
    palabras.push([b.dataset.emoji, b.dataset.palabra, b.dataset.a]);
    if (palabras.length > 8) palabras.shift();
    hablar(b.dataset.palabra); pinta();
  });
  document.getElementById("frase-decir").addEventListener("click", function () { hablar(palabras.map(function (w) { return w[1]; }).join(" ")); });
  document.getElementById("frase-borra").addEventListener("click", function () { palabras.pop(); pinta(); });
  document.getElementById("frase-limpia").addEventListener("click", function () { palabras = []; pinta(); });
  document.querySelectorAll("[data-cat]").forEach(function (b) {
    b.addEventListener("click", function () {
      var c = b.dataset.cat;
      document.querySelectorAll("[data-cat]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      t.querySelectorAll(".tab-cat").forEach(function (g) { g.hidden = c && g.dataset.id !== c; });
    });
  });
  document.getElementById("tablero-imprimir").addEventListener("click", function () {
    document.body.classList.add("imprime-tablero"); window.print();
    setTimeout(function () { document.body.classList.remove("imprime-tablero"); }, 500);
  });
  pinta();

  /* Agenda visual del día: [índice, hecho] en localStorage tf-agenda. Se guarda con la fecha para empezar limpia cada día si se quiere. */
  var A = window.TF_AGENDA, hoy = document.getElementById("agenda-hoy");
  if (!A || !hoy) return;
  var ag = [];
  try { ag = JSON.parse(localStorage.getItem("tf-agenda") || "[]"); } catch (e) { ag = []; }
  ag = ag.filter(function (x) { return A[x[0]]; });
  function guarda() { try { localStorage.setItem("tf-agenda", JSON.stringify(ag)); } catch (e) {} }
  function pintaAgenda() {
    hoy.innerHTML = "";
    ag.forEach(function (x, k) {
      var a = A[x[0]], li = document.createElement("li"), b = document.createElement("button");
      b.type = "button"; b.dataset.k = k; b.className = "agenda-item" + (x[1] ? " hecho" : "");
      b.setAttribute("aria-pressed", String(!!x[1]));
      if (a[2]) { var im = document.createElement("img"); im.src = "arasaac/" + a[2] + ".png"; im.alt = ""; im.className = "arasaac"; b.appendChild(im); }
      else { var e = document.createElement("span"); e.textContent = a[0]; e.setAttribute("aria-hidden", "true"); b.appendChild(e); }
      var t = document.createElement("small"); t.textContent = a[1] + (x[1] ? " ✔" : ""); b.appendChild(t);
      li.appendChild(b); hoy.appendChild(li);
    });
    document.getElementById("agenda-vacia").hidden = ag.length > 0;
  }
  document.querySelector(".agenda-opciones").addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-ag]"); if (!b) return;
    if (ag.length >= 12) return;
    ag.push([+b.dataset.ag, 0]); hablar(b.dataset.palabra); guarda(); pintaAgenda();
  });
  hoy.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-k]"); if (!b) return;
    var x = ag[+b.dataset.k]; x[1] = x[1] ? 0 : 1;
    hablar(A[x[0]][1] + (x[1] ? ", ¡listo!" : "")); guarda(); pintaAgenda();
  });
  document.getElementById("agenda-quita").addEventListener("click", function () { ag.pop(); guarda(); pintaAgenda(); });
  document.getElementById("agenda-nueva").addEventListener("click", function () { ag = []; guarda(); pintaAgenda(); });
  document.getElementById("agenda-imprimir").addEventListener("click", function () {
    document.body.classList.add("imprime-agenda"); window.print();
    setTimeout(function () { document.body.classList.remove("imprime-agenda"); }, 500);
  });
  pintaAgenda();
})();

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
      var e = document.createElement("span"); e.textContent = w[0]; e.setAttribute("aria-hidden", "true");
      var x = document.createElement("small"); x.textContent = w[1];
      s.appendChild(e); s.appendChild(x); frase.appendChild(s);
    });
  }
  t.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-palabra]");
    if (!b) return;
    palabras.push([b.dataset.emoji, b.dataset.palabra]);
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
})();

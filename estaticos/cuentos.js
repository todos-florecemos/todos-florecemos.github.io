/* Cuentos sociales: una página a la vez, con pictograma grande y lectura en voz alta. */
(function () {
  var lista = document.getElementById("cuentos-lista");
  if (!lista) return;
  var abierto = null, pag = 0;
  function hablar(t) {
    if (!("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(t); u.lang = "es-MX"; u.rate = 0.9;
    var v = speechSynthesis.getVoices().filter(function (x) { return /^es/i.test(x.lang); });
    if (v.length) u.voice = v.find(function (x) { return /MX|419|US/.test(x.lang); }) || v[0];
    speechSynthesis.speak(u);
  }
  // La página va en la dirección (#cuento/medico/4): al recargar o con «Sigue donde te quedaste» se abre en la misma.
  function muestra() {
    var ps = abierto.querySelectorAll(".cuento-pag");
    history.replaceState(null, "", "#cuento/" + abierto.id.slice(7) + (pag ? "/" + (pag + 1) : "")); window.dispatchEvent(new Event("tf-pagina"));
    ps.forEach(function (p, k) { p.hidden = k !== pag; });
    abierto.querySelector(".cuento-num").textContent = (pag + 1) + " de " + ps.length;
    abierto.querySelector(".c-ant").disabled = pag === 0;
    var sig = abierto.querySelector(".c-sig");
    sig.textContent = pag === ps.length - 1 ? "Terminar 🌷" : "Siguiente →";
    var a = JSON.parse(localStorage.getItem("tf-ajustes") || "{}");
    if (a.vozCuentos) hablar(ps[pag].querySelector("p").textContent);
  }
  function ruta() {
    var m = location.hash.match(/^#cuento\/([a-z0-9-]+)(?:\/(\d+))?/);
    if (abierto) { abierto.hidden = true; abierto = null; }
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    var c = m && document.getElementById("cuento-" + m[1]);
    lista.hidden = !!c;
    document.querySelectorAll(".solo-lista").forEach(function (n) { n.hidden = !!c; });
    if (c) { abierto = c; pag = Math.min(Math.max(1, Number(m[2]) || 1), c.querySelectorAll(".cuento-pag").length) - 1; c.hidden = false;
      // Carga todas las ilustraciones del cuento: así no hay espera al pasar la página ni huecos al imprimir.
      c.querySelectorAll("img[loading]").forEach(function (i) { i.loading = "eager"; });
      muestra(); window.scrollTo(0, 0); }
  }
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("button");
    if (!b || !abierto || !abierto.contains(b)) return;
    var n = abierto.querySelectorAll(".cuento-pag").length;
    if (b.classList.contains("c-ant") && pag > 0) { pag--; muestra(); }
    else if (b.classList.contains("c-sig")) { if (pag < n - 1) { pag++; muestra(); } else { try { localStorage.removeItem("tf-ultimo"); } catch (e) {} location.hash = ""; } }
    else if (b.classList.contains("c-voz")) hablar(abierto.querySelectorAll(".cuento-pag")[pag].querySelector("p").textContent);
    else if (b.classList.contains("c-auto")) {
      var a = JSON.parse(localStorage.getItem("tf-ajustes") || "{}"); a.vozCuentos = !a.vozCuentos;
      localStorage.setItem("tf-ajustes", JSON.stringify(a)); b.setAttribute("aria-pressed", String(!!a.vozCuentos));
      if (a.vozCuentos) muestra(); else speechSynthesis.cancel();
    } else if (b.classList.contains("c-imprimir")) {
      document.body.classList.add("imprime-cuento"); window.print();
      setTimeout(function () { document.body.classList.remove("imprime-cuento"); }, 500);
    }
  });
  document.addEventListener("keydown", function (ev) {
    if (!abierto || document.querySelector("dialog[open]") || /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) return;
    if (ev.key === "ArrowRight") abierto.querySelector(".c-sig").click();
    if (ev.key === "ArrowLeft" && pag > 0) abierto.querySelector(".c-ant").click();
  });
  window.addEventListener("hashchange", ruta);
  ruta();
  var a0 = JSON.parse(localStorage.getItem("tf-ajustes") || "{}");
  document.querySelectorAll(".c-auto").forEach(function (b) { b.setAttribute("aria-pressed", String(!!a0.vozCuentos)); });
})();

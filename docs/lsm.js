/* Manos que hablan: «Ya la aprendí», avance por unidad, deletreo y certificado.
   Todo se guarda en este celular (tf-lsm). Si el alumno entró con código, terminar una unidad suma una flor a su jardín. */
(function () {
  var CLAVE = "tf-lsm";
  function lee() { try { return JSON.parse(localStorage.getItem(CLAVE) || "{}"); } catch (e) { return {}; } }
  function guarda(d) { try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (e) {} }
  var datos = lee(); datos.s = datos.s || {}; datos.m = datos.m || {}; datos.fin = datos.fin || {};

  // Hub: avance de cada unidad
  document.querySelectorAll("[data-lsm-u]").forEach(function (a) {
    var u = a.dataset.lsmU, tot = +a.dataset.lsmTot, n = Object.keys(datos.s).filter(function (k) { return k.split(":")[0] === u; }).length;
    if (!n) return;
    var p = a.querySelector(".lsm-avance"); p.hidden = false;
    p.textContent = datos.fin[u] ? "🏅 Terminada" : n + " de " + tot;
  });

  // Deletreo
  var caja = document.getElementById("deletreo");
  if (caja && window.TF_DELETREO) {
    var pal = caja.querySelector(".deletreo-palabra"), let = caja.querySelector(".deletreo-letras"), L = window.TF_LETRAS || {}, ultima = -1;
    var otra = function () {
      var i; do { i = Math.floor(Math.random() * TF_DELETREO.length); } while (i === ultima && TF_DELETREO.length > 1); ultima = i;
      var w = TF_DELETREO[i]; pal.textContent = w; let.innerHTML = "";
      var limpio = w.toLowerCase().normalize("NFD").replace(/[́̈]/g, "").normalize("NFC");
      var partes = limpio.match(/ll|rr|ch|./g) || [];
      partes.forEach(function (l) {
        var u = L[l] || (l === "ch" ? null : null);
        var a = document.createElement(u ? "a" : "span");
        a.className = "letra"; a.textContent = l.toUpperCase();
        if (u) { a.href = u; a.target = "_blank"; a.rel = "noopener"; a.setAttribute("aria-label", "Video de la letra " + l.toUpperCase()); }
        let.appendChild(a);
      });
    };
    document.getElementById("otra-palabra").addEventListener("click", otra); otra();
  }

  // Unidad
  var prog = document.querySelector(".lsm-progreso");
  if (!prog) return;
  var u = prog.dataset.u, tot = +prog.dataset.tot, cert = document.querySelector(".lsm-certificado");
  function pinta() {
    var n = Object.keys(datos.s).filter(function (k) { return k.split(":")[0] === u; }).length;
    prog.querySelector("p").textContent = n === tot ? "🏅 ¡Ya aprendiste las " + tot + " señas!" : "Llevas " + n + " de " + tot + " señas.";
    prog.querySelector(".barra span").style.width = Math.round(n * 100 / tot) + "%";
    cert.hidden = n < tot;
    if (n === tot && !datos.fin[u]) {
      datos.fin[u] = Date.now(); guarda(datos);
      try {
        var p = JSON.parse(localStorage.getItem("tf-progreso") || "null");
        if (p && p.hechas) { p.hechas.unshift({ a: "lsm:" + u, m: "solo", ok: tot, tot: tot, s: 3, t: Date.now() }); localStorage.setItem("tf-progreso", JSON.stringify(p)); }
        else localStorage.setItem("tf-progreso", JSON.stringify({ estrellas: {}, hechas: [{ a: "lsm:" + u, m: "solo", ok: tot, tot: tot, s: 3, t: Date.now() }], dias: [], insignias: {}, tipos: {} }));
      } catch (e) {}
      if (window.TFNube) TFNube.alumno.registrar({ a: "lsm:" + u, m: "solo", ok: tot, tot: tot, s: 3 });
    }
  }
  document.querySelectorAll("[data-lsm]").forEach(function (c) {
    c.checked = !!datos.s[c.dataset.lsm];
    c.closest(".sena").classList.toggle("hecha", c.checked);
    c.addEventListener("change", function () {
      if (c.checked) datos.s[c.dataset.lsm] = 1; else delete datos.s[c.dataset.lsm];
      c.closest(".sena").classList.toggle("hecha", c.checked);
      guarda(datos); pinta();
    });
  });
  document.querySelectorAll("[data-lsm-meta]").forEach(function (c) {
    c.checked = !!datos.m[c.dataset.lsmMeta];
    c.addEventListener("change", function () { if (c.checked) datos.m[c.dataset.lsmMeta] = 1; else delete datos.m[c.dataset.lsmMeta]; guarda(datos); });
  });
  pinta();

  // Certificado para imprimir o guardar como PDF
  document.getElementById("cert-boton").addEventListener("click", function () {
    var nombre = document.getElementById("cert-nombre").value.trim();
    var viejo = document.getElementById("certificado"); if (viejo) viejo.remove();
    var c = document.createElement("div"); c.id = "certificado"; c.setAttribute("role", "dialog"); c.setAttribute("aria-label", "Certificado");
    var f = new Date(datos.fin[u] || Date.now()).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" });
    c.innerHTML = '<div class="cert-hoja"><p class="cert-flor" aria-hidden="true">🌷🤟🌷</p><h1>Certificado</h1><p>Todos Florecemos reconoce a</p>' +
      '<p class="cert-nombre"></p><p>por aprender las señas de la unidad</p><p class="cert-unidad"></p>' +
      '<p class="cert-pie">Lengua de Señas Mexicana · Manos que hablan<br>' + f + '</p></div>' +
      '<div class="botones no-imprimir"><button type="button" class="boton" id="cert-imprimir">🖨️ Imprimir o guardar PDF</button><button type="button" class="boton sec" id="cert-cerrar">Cerrar</button></div>';
    c.querySelector(".cert-nombre").textContent = nombre || "________________________";
    c.querySelector(".cert-unidad").textContent = "«" + prog.dataset.titulo + "»";
    document.body.appendChild(c); document.body.classList.add("con-certificado");
    c.querySelector("#cert-imprimir").addEventListener("click", function () { window.print(); });
    var cierra = function () { c.remove(); document.body.classList.remove("con-certificado"); document.getElementById("cert-boton").focus(); };
    c.querySelector("#cert-cerrar").addEventListener("click", cierra);
    document.addEventListener("keydown", function esc(e) { if (e.key === "Escape") { cierra(); document.removeEventListener("keydown", esc); } });
    c.querySelector("#cert-imprimir").focus();
  });
})();

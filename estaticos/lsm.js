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
        a.className = "lsm-letra"; a.textContent = l.toUpperCase();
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
  var cb = document.getElementById("cert-boton");
  cb.addEventListener("click", function () {
    TFCertificado({ nombre: document.getElementById("cert-nombre").value.trim(), motivo: "por aprender las señas de la unidad",
      titulo: prog.dataset.titulo, pie: "Lengua de Señas Mexicana · Manos que hablan", adorno: "🌷🤟🌷", fecha: datos.fin[u], foco: cb });
  });
})();

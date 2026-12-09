/* Certificado para imprimir o guardar como PDF. El nombre solo se escribe en la hoja: no se guarda ni se sube. */
window.TFCertificado = function (o) {
  var viejo = document.getElementById("certificado"); if (viejo) viejo.remove();
  var c = document.createElement("div"); c.id = "certificado"; c.setAttribute("role", "dialog"); c.setAttribute("aria-modal", "true"); c.setAttribute("aria-label", "Certificado");
  var f = new Date(o.fecha || Date.now()).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" });
  c.innerHTML = '<div class="cert-hoja"><p class="cert-flor" aria-hidden="true"></p><h1>Certificado</h1><p>Todos Florecemos reconoce a</p>' +
    '<p class="cert-nombre"></p><p class="cert-motivo"></p><p class="cert-unidad"></p><p class="cert-pie"></p></div>' +
    '<div class="botones no-imprimir"><button type="button" class="boton" data-c="imprimir">🖨️ Imprimir o guardar PDF</button><button type="button" class="boton sec" data-c="cerrar">Cerrar</button></div>';
  c.querySelector(".cert-flor").textContent = o.adorno || "🌷🌟🌷";
  c.querySelector(".cert-nombre").textContent = o.nombre || "________________________";
  c.querySelector(".cert-motivo").textContent = o.motivo || "por terminar";
  c.querySelector(".cert-unidad").textContent = "«" + o.titulo + "»";
  c.querySelector(".cert-pie").textContent = (o.pie ? o.pie + " · " : "") + f;
  document.body.appendChild(c); document.body.classList.add("con-certificado");
  function cierra() { c.remove(); document.body.classList.remove("con-certificado"); document.removeEventListener("keydown", tecla); if (o.foco) o.foco.focus(); }
  function tecla(e) { if (e.key === "Escape") cierra(); }
  c.querySelector('[data-c="imprimir"]').addEventListener("click", function () { window.print(); });
  c.querySelector('[data-c="cerrar"]').addEventListener("click", cierra);
  document.addEventListener("keydown", tecla);
  c.querySelector('[data-c="imprimir"]').focus();
};

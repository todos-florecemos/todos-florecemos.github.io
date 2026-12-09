/* Buzón de dudas: la familia escribe y solo la maestra lo lee en su panel. */
(function () {
  var N = window.TFNube, f = document.getElementById("buzon-form");
  if (!N || !f) return;
  var estado = document.getElementById("buzon-estado");
  if (!(N.configurado || N.local)) { f.querySelector("button").disabled = true; estado.textContent = "El buzón todavía no está conectado."; return; }
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var m = f.mensaje.value.trim();
    if (m.length < 3) { estado.textContent = "Escriba su duda antes de enviar."; f.mensaje.focus(); return; }
    var b = f.querySelector("button"); b.disabled = true; estado.textContent = "Enviando…";
    N.buzon.enviar({ tema: f.tema.value, m: m, c: f.contacto.value.trim() }).then(function () {
      f.reset(); estado.textContent = "✅ Listo, su mensaje llegó. La maestra lo leerá pronto.";
    }).catch(function () { estado.textContent = "No se pudo enviar. Revise su internet e intente otra vez."; }).then(function () { b.disabled = false; });
  });
})();

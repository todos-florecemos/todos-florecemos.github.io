/* Guardar silencio: mide el volumen del micrófono y Lluvi cambia de cara.
   No graba ni envía audio: solo se lee el nivel en este aparato. */
(function () {
  var raiz = document.getElementById("silencio");
  if (!raiz) return;
  var CARAS = JSON.parse(raiz.getAttribute("data-caras"));
  var ALT = { calma: "Lluvi tranquila", feliz: "Lluvi contenta", alerta: "Lluvi atenta: hay ruido", shh: "Lluvi pide silencio", aturdido: "Lluvi aturdida: demasiado ruido" };
  var $ = function (id) { return document.getElementById(id); };
  var brote = $("sil-brote"), msg = $("sil-mensaje"), barra = $("sil-barra"), limite = $("sil-limite");
  var bEmp = $("sil-empezar"), bPan = $("sil-pantalla"), bRei = $("sil-reiniciar"), rango = $("sil-sensible"), txt = $("sil-sensible-txt");
  var chkSon = $("sil-sonido"), err = $("sil-error"), estr = $("sil-estrellas"), tiempo = $("sil-tiempo");
  var TEXTOS = ["Muy relajado: deja hablar casi normal.", "Relajado: aguanta el trabajo en equipo.", "Normal: aguanta la plática en voz baja.",
                "Estricto: solo susurros.", "Muy estricto: silencio total."];
  // Umbrales (0 a 100) para pasar a feliz, alerta, shh y aturdido. Cambian con la sensibilidad.
  function umbrales() {
    var s = Number(rango.value), base = [58, 50, 42, 34, 26][s - 1];
    return [base * 0.5, base, base + 12, base + 24];
  }
  var lento = 0, ctx, analizador, datos, flujo, activo = false, nivel = 0, cara = "", caraPend = "", desde = 0, calmaMs = 0, ultimo = 0, wake = null, ultimoSonido = 0;
  var guardado = {};
  try { guardado = JSON.parse(localStorage.getItem("tf-silencio") || "{}"); } catch (e) {}
  if (guardado.s) rango.value = guardado.s;
  chkSon.checked = !!guardado.son;
  calmaMs = guardado.ms || 0;
  function guardar() { try { localStorage.setItem("tf-silencio", JSON.stringify({ s: Number(rango.value), son: chkSon.checked, ms: calmaMs })); } catch (e) {} }
  function pintaTiempo() {
    var seg = Math.floor(calmaMs / 1000);
    tiempo.textContent = Math.floor(seg / 60) + ":" + String(seg % 60).padStart(2, "0");
    estr.textContent = "⭐ " + Math.floor(seg / 60);
  }
  function pintaRango() {
    txt.textContent = TEXTOS[Number(rango.value) - 1];
    limite.style.left = umbrales()[2] + "%";
  }
  function ponCara(c) {
    if (c === cara) return;
    cara = c;
    raiz.setAttribute("data-nivel", c);
    brote.src = "mascota/lluvi-" + c + ".svg";
    brote.alt = ALT[c];
    for (var i = 0; i < CARAS.length; i++) if (CARAS[i][0] === c) msg.textContent = CARAS[i][1];
    if (c === "aturdido" && chkSon.checked && !sinEfectos() && Date.now() - ultimoSonido > 8000) { ultimoSonido = Date.now(); campanita(); }
  }
  // «Sin efectos de sonido» de los ajustes (♿) también apaga esta campanita.
  function sinEfectos() { try { return !!JSON.parse(localStorage.getItem("tf-ajustes") || "{}").silencio; } catch (e) { return false; } }
  function campanita() {
    if (!ctx) return;
    var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = "sine"; o.frequency.setValueAtTime(660, t); o.frequency.exponentialRampToValueAtTime(440, t + 0.6);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 1);
  }
  function cuadro(ahora) {
    if (!activo) return;
    analizador.getFloatTimeDomainData(datos);
    var suma = 0;
    for (var i = 0; i < datos.length; i++) suma += datos[i] * datos[i];
    var rms = Math.sqrt(suma / datos.length);
    var db = 20 * Math.log10(rms + 1e-8);          // de -100 (nada) a 0 (máximo)
    var v = Math.max(0, Math.min(100, (db + 70) * (100 / 60)));
    nivel = v > nivel ? nivel * 0.7 + v * 0.3 : nivel * 0.94 + v * 0.06;  // sube rápido, baja despacio
    barra.style.width = nivel.toFixed(1) + "%";
    lento = lento * 0.97 + v * 0.03;              // promedio de más o menos medio segundo para la cara
    var u = umbrales(), c = lento < u[0] ? "calma" : lento < u[1] ? "feliz" : lento < u[2] ? "alerta" : lento < u[3] ? "shh" : "aturdido";
    // Espera un momento antes de cambiar de cara para que no parpadee.
    if (c !== caraPend) { caraPend = c; desde = ahora; }
    else if (!cara || ahora - desde > (c === "aturdido" ? 300 : 700)) ponCara(c);
    var dt = ultimo ? ahora - ultimo : 0; ultimo = ahora;
    if (cara === "calma" || cara === "feliz") { calmaMs += dt; pintaTiempo(); }
    requestAnimationFrame(cuadro);
  }
  function empezar() {
    if (activo) return parar();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return error("Este navegador no deja usar el micrófono. Prueba con Chrome o Safari actualizados.");
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }).then(function (s) {
      flujo = s;
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
      var fuente = ctx.createMediaStreamSource(s);
      analizador = ctx.createAnalyser(); analizador.fftSize = 2048;
      datos = new Float32Array(analizador.fftSize);
      fuente.connect(analizador);   // no se conecta a las bocinas ni se graba
      activo = true; err.hidden = true; ultimo = 0;
      bEmp.textContent = "⏸️ Pausar"; raiz.classList.add("escuchando");
      if (navigator.wakeLock) navigator.wakeLock.request("screen").then(function (w) { wake = w; }).catch(function () {});
      requestAnimationFrame(cuadro);
    }).catch(function () {
      error("No pude usar el micrófono. Revisa que la página tenga permiso (el candado junto a la dirección) y vuelve a tocar Empezar.");
    });
  }
  function parar() {
    activo = false;
    if (flujo) flujo.getTracks().forEach(function (t) { t.stop(); });
    flujo = null; guardar();
    if (wake) { wake.release().catch(function () {}); wake = null; }
    bEmp.textContent = "🎤 Empezar"; raiz.classList.remove("escuchando");
    msg.textContent = "Lluvi descansa. Toca «Empezar» para que vuelva a escuchar.";
  }
  function error(t) { err.textContent = t; err.hidden = false; }
  bEmp.addEventListener("click", empezar);
  bRei.addEventListener("click", function () { calmaMs = 0; pintaTiempo(); guardar(); });
  rango.addEventListener("input", function () { pintaRango(); guardar(); });
  chkSon.addEventListener("change", guardar);
  bPan.addEventListener("click", function () {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (raiz.requestFullscreen) raiz.requestFullscreen().catch(function () {});
  });
  if (!document.fullscreenEnabled) bPan.hidden = true;
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible" && activo && navigator.wakeLock) navigator.wakeLock.request("screen").then(function (w) { wake = w; }).catch(function () {});
  });
  window.addEventListener("pagehide", function () { if (activo) parar(); });
  CARAS.forEach(function (c) { new Image().src = "mascota/lluvi-" + c[0] + ".svg"; });
  pintaRango(); pintaTiempo();
})();

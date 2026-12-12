/* Rincón de calma: respiraciones guiadas, sonidos suaves (hechos con WebAudio, sin archivos) y temporizador visual. */
(function () {
  var raiz = document.getElementById("rincon-calma");
  if (!raiz) return;
  var html = document.documentElement;
  function sinMovimiento() { return html.classList.contains("calma") || matchMedia("(prefers-reduced-motion: reduce)").matches; }
  function hablar(t) {
    if (!("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(t); u.lang = "es-MX"; u.rate = 0.85;
    var v = speechSynthesis.getVoices().filter(function (x) { return /^es/i.test(x.lang); });
    if (v.length) u.voice = v.find(function (x) { return /MX|419|US/.test(x.lang); }) || v[0];
    speechSynthesis.speak(u);
  }

  /* ---------- respiraciones ---------- */
  var FORMAS = {
    globo: { nombre: "Inflo un globo", pasos: [["Inhala, el globo se llena", 4, 1], ["Exhala, el globo se vacía", 4, 0]] },
    flor: { nombre: "Huelo la flor, soplo la vela", pasos: [["Huele la flor 🌸", 4, 1], ["Sopla la vela 🕯️", 6, 0]] },
    cuadrado: { nombre: "Respiración cuadrada", pasos: [["Inhala", 4, 1], ["Sostén el aire", 4, 1], ["Exhala", 4, 0], ["Espera", 4, 0]] }
  };
  var circulo = document.getElementById("resp-circulo"), texto = document.getElementById("resp-texto"),
      cuenta = document.getElementById("resp-cuenta"), boton = document.getElementById("resp-boton"),
      vueltasTxt = document.getElementById("resp-vueltas");
  var forma = "globo", corriendo = false, temp = null, tic = null, vuelta = 0, VUELTAS = 5;
  document.querySelectorAll("[data-forma]").forEach(function (b) {
    b.addEventListener("click", function () {
      forma = b.dataset.forma; para();
      document.querySelectorAll("[data-forma]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    });
  });
  function para() {
    corriendo = false; clearTimeout(temp); clearInterval(tic);
    circulo.style.transitionDuration = "1s"; circulo.classList.remove("lleno"); circulo.dataset.fase = "";
    texto.textContent = "Cuando quieras, toca Empezar"; cuenta.textContent = ""; vueltasTxt.textContent = "";
    boton.textContent = "▶️ Empezar";
  }
  function paso(i) {
    if (!corriendo) return;
    var pasos = FORMAS[forma].pasos;
    if (i >= pasos.length) { i = 0; vuelta++; }
    if (vuelta >= VUELTAS) { para(); texto.textContent = "¡Muy bien! ¿Cómo se siente tu cuerpo ahora?"; if (voz.checked) hablar("Muy bien. ¿Cómo se siente tu cuerpo ahora?"); return; }
    var p = pasos[i];
    vueltasTxt.textContent = "Vuelta " + (vuelta + 1) + " de " + VUELTAS;
    texto.textContent = p[0];
    if (voz.checked) hablar(p[0].replace(/[^\p{L}\p{N}\s,]/gu, ""));
    circulo.style.transitionDuration = (sinMovimiento() ? 0 : p[1]) + "s";
    circulo.classList.toggle("lleno", !!p[2]);
    circulo.dataset.fase = p[2] ? "dentro" : "fuera";
    var n = p[1]; cuenta.textContent = n;
    clearInterval(tic); tic = setInterval(function () { n--; if (n > 0) cuenta.textContent = n; }, 1000);
    temp = setTimeout(function () { paso(i + 1); }, p[1] * 1000);
  }
  var voz = document.getElementById("resp-voz");
  boton.addEventListener("click", function () {
    if (corriendo) { para(); return; }
    corriendo = true; vuelta = 0; boton.textContent = "⏹️ Parar"; paso(0);
  });

  /* ---------- sonidos suaves ---------- */
  var ctx = null, fuente = null, salida = null, lfo = null, sonando = "";
  function ruido(tipo) {
    var n = 2 * ctx.sampleRate, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0), ult = 0;
    for (var i = 0; i < n; i++) {
      var w = Math.random() * 2 - 1;
      if (tipo === "cafe") { ult = (ult + 0.02 * w) / 1.02; d[i] = ult * 3.5; } else d[i] = w * 0.5;
    }
    var s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; return s;
  }
  function apaga() {
    if (fuente) { try { fuente.stop(); } catch (e) {} fuente = null; }
    if (lfo) { try { lfo.stop(); } catch (e) {} lfo = null; }
    sonando = "";
    document.querySelectorAll("[data-sonido]").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
  }
  document.querySelectorAll("[data-sonido]").forEach(function (b) {
    b.addEventListener("click", function () {
      var tipo = b.dataset.sonido;
      if (sonando === tipo) { apaga(); return; }
      apaga();
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
      salida = ctx.createGain(); salida.gain.value = parseFloat(vol.value); salida.connect(ctx.destination);
      var filtro = ctx.createBiquadFilter(), g = ctx.createGain();
      if (tipo === "lluvia") { fuente = ruido("blanco"); filtro.type = "lowpass"; filtro.frequency.value = 1200; g.gain.value = 0.35; }
      else if (tipo === "mar") {
        fuente = ruido("cafe"); filtro.type = "lowpass"; filtro.frequency.value = 600; g.gain.value = 0.5;
        lfo = ctx.createOscillator(); lfo.frequency.value = 0.09; var prof = ctx.createGain(); prof.gain.value = 0.45; lfo.connect(prof); prof.connect(g.gain); lfo.start();
      } else {
        fuente = ruido("blanco"); filtro.type = "bandpass"; filtro.frequency.value = 500; filtro.Q.value = 0.8; g.gain.value = 0.4;
        lfo = ctx.createOscillator(); lfo.frequency.value = 0.06; var pf = ctx.createGain(); pf.gain.value = 300; lfo.connect(pf); pf.connect(filtro.frequency); lfo.start();
      }
      fuente.connect(filtro); filtro.connect(g); g.connect(salida); fuente.start();
      sonando = tipo; b.setAttribute("aria-pressed", "true");
    });
  });
  var vol = document.getElementById("vol");
  vol.addEventListener("input", function () { if (salida) salida.gain.value = parseFloat(vol.value); });
  document.getElementById("sonido-parar").addEventListener("click", apaga);

  /* ---------- temporizador visual ---------- */
  var agua = document.getElementById("t-agua"), restoTxt = document.getElementById("t-resto"), tBoton = document.getElementById("t-boton");
  var total = 120, resto = 120, reloj = null;
  function pinta() {
    // El agua de Lluvi baja de arriba (y=16) hasta el fondo (y=216) mientras pasa el tiempo.
    agua.setAttribute("transform", "translate(0 " + (200 * (1 - resto / total)).toFixed(1) + ")");
    var m = Math.floor(resto / 60), s = Math.ceil(resto % 60); if (s === 60) { m++; s = 0; }
    restoTxt.textContent = m + ":" + String(s).padStart(2, "0");
  }
  function campana() {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      [523, 659, 784].forEach(function (f, k) {
        var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + k * 0.35;
        o.frequency.value = f; o.type = "sine"; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
        o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 1.5);
      });
    } catch (e) {}
  }
  function detiene() { clearInterval(reloj); reloj = null; tBoton.textContent = "▶️ Empezar"; }
  document.querySelectorAll("[data-min]").forEach(function (b) {
    b.addEventListener("click", function () {
      detiene(); total = resto = parseFloat(b.dataset.min) * 60; pinta();
      document.querySelectorAll("[data-min]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
    });
  });
  tBoton.addEventListener("click", function () {
    if (reloj) { detiene(); tBoton.textContent = "▶️ Seguir"; return; }
    if (resto <= 0) resto = total;
    var antes = Date.now();
    tBoton.textContent = "⏸️ Pausa";
    reloj = setInterval(function () {
      var ahora = Date.now(); resto -= (ahora - antes) / 1000; antes = ahora;
      if (resto <= 0) { resto = 0; pinta(); detiene(); campana(); restoTxt.textContent = "¡Listo!"; return; }
      pinta();
    }, 250);
  });
  document.getElementById("t-reinicia").addEventListener("click", function () { detiene(); resto = total; pinta(); });
  pinta();
  window.addEventListener("pagehide", function () { apaga(); para(); });
})();

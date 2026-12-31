/* Pizarra para trazar. La guía se dibuja en un lienzo pequeño escondido y se compara con el trazo:
   precisión = cuánto del trazo cae dentro del camino; cobertura = cuánto del camino quedó repasado. */
(function () {
  var cv = document.getElementById("lienzo");
  if (!cv || !window.AP) return;
  var el = AP.el, ctx = cv.getContext("2d");
  var gruposCaja = document.querySelector(".ap-grupos"), retro = document.getElementById("t-retro"), modelo = document.getElementById("t-modelo");
  var memoria = document.getElementById("t-memoria"), tolSel = document.getElementById("t-tol");
  var FUENTE = '"Nunito","Quicksand",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';

  /* ---------- figuras (coordenadas de 0 a 1) ---------- */
  function linea(pts) { return function (c, S) { c.beginPath(); pts.forEach(function (p, i) { c[i ? "lineTo" : "moveTo"](p[0] * S, p[1] * S); }); c.stroke(); }; }
  function curva(f, a, b, n) { var p = []; for (var i = 0; i <= (n || 80); i++) { var t = a + (b - a) * i / (n || 80); p.push(f(t)); } return linea(p); }
  function poligono(n, r, giro) { var p = []; for (var i = 0; i <= n; i++) { var a = (giro || -Math.PI / 2) + i * 2 * Math.PI / n; p.push([0.5 + r * Math.cos(a), 0.52 + r * Math.sin(a)]); } return linea(p); }
  function varias(fs) { return function (c, S) { fs.forEach(function (f) { f(c, S); }); }; }
  var circulo = curva(function (t) { return [0.5 + 0.33 * Math.cos(t), 0.5 + 0.33 * Math.sin(t)]; }, 0, 2 * Math.PI, 90);
  var estrella = (function () { var p = []; for (var i = 0; i <= 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.15 : 0.36; p.push([0.5 + r * Math.cos(a), 0.53 + r * Math.sin(a)]); } return linea(p); })();
  var corazon = curva(function (t) { var x = 16 * Math.pow(Math.sin(t), 3), y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); return [0.5 + x * 0.02, 0.47 - y * 0.02]; }, 0, 2 * Math.PI, 100);

  /* Plano cartesiano de -5 a 5 */
  var M = 0.08, U = (1 - 2 * M) / 10;
  function px(x) { return M + (x + 5) * U; } function py(y) { return 1 - M - (y + 5) * U; }
  function grafica(f, a, b) { return curva(function (x) { return [px(x), py(f(x))]; }, a, b, 120); }
  function plano(c, S) {
    c.save(); c.lineWidth = 1; c.strokeStyle = "#e4dcf2"; c.fillStyle = "#8a80a3"; c.font = (S * 0.03) + "px " + FUENTE; c.textAlign = "center"; c.textBaseline = "middle";
    for (var i = -5; i <= 5; i++) {
      c.beginPath(); c.moveTo(px(i) * S, py(-5) * S); c.lineTo(px(i) * S, py(5) * S); c.stroke();
      c.beginPath(); c.moveTo(px(-5) * S, py(i) * S); c.lineTo(px(5) * S, py(i) * S); c.stroke();
      if (i) { c.fillText(i, px(i) * S, py(0) * S + S * 0.03); c.fillText(i, px(0) * S - S * 0.03, py(i) * S); }
    }
    c.strokeStyle = "#6d6585"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(px(-5) * S, py(0) * S); c.lineTo(px(5) * S, py(0) * S); c.stroke();
    c.beginPath(); c.moveTo(px(0) * S, py(-5) * S); c.lineTo(px(0) * S, py(5) * S); c.stroke();
    c.fillText("x", px(5) * S - 6, py(0) * S - S * 0.035); c.fillText("y", px(0) * S + S * 0.035, py(5) * S + 6);
    c.restore();
  }

  function letras(s) { return s.split(" ").map(function (x) { return { g: x, t: x, v: "Traza la letra " + x }; }); }
  var ABC = "A B C D E F G H I J K L M N Ñ O P Q R S T U V W X Y Z";
  var G = {
    preescolar: [
      ["〰️ Caminitos", [
        { d: linea([[.12, .5], [.88, .5]]), t: "Una línea acostada", v: "Traza la línea de lado a lado" },
        { d: linea([[.5, .12], [.5, .88]]), t: "Una línea parada", v: "Traza la línea de arriba hacia abajo" },
        { d: linea([[.15, .15], [.85, .85]]), t: "Una línea inclinada", v: "Traza la línea inclinada" },
        { d: curva(function (t) { return [t, 0.5 + 0.15 * Math.sin(t * 4 * Math.PI)]; }, .1, .9), t: "Las olas del mar", v: "Traza las olas del mar" },
        { d: linea([[.1, .6], [.26, .35], [.42, .6], [.58, .35], [.74, .6], [.9, .35]]), t: "Un zigzag", v: "Traza el zigzag" },
        { d: curva(function (t) { return [0.1 + t * 0.8, 0.62 - 0.28 * Math.abs(Math.sin(t * 3 * Math.PI))]; }, 0, 1, 120), t: "Saltos de conejo", v: "Traza los saltos del conejo" },
        { d: curva(function (t) { var r = 0.03 + t * 0.055; return [0.5 + r * Math.cos(t * 2 * Math.PI), 0.5 + r * Math.sin(t * 2 * Math.PI)]; }, 0, 6, 160), t: "Un caracol", v: "Traza el caracol desde el centro" }
      ]],
      ["🅰️ Vocales", letras("A E I O U a e i o u")],
      ["🔢 Números", "1 2 3 4 5 6 7 8 9 10".split(" ").map(function (n) { return { g: n, t: n, v: "Traza el número " + n }; })],
      ["🔷 Figuras", [
        { d: circulo, t: "Un círculo", v: "Traza el círculo" }, { d: poligono(4, .34, -Math.PI / 4), t: "Un cuadrado", v: "Traza el cuadrado" },
        { d: poligono(3, .36), t: "Un triángulo", v: "Traza el triángulo" }, { d: linea([[.15, .32], [.85, .32], [.85, .68], [.15, .68], [.15, .32]]), t: "Un rectángulo", v: "Traza el rectángulo" },
        { d: estrella, t: "Una estrella", v: "Traza la estrella" }, { d: corazon, t: "Un corazón", v: "Traza el corazón" }
      ]]
    ],
    primaria: [
      ["🔠 Mayúsculas", letras(ABC)],
      ["🔡 Minúsculas", letras(ABC.toLowerCase())],
      ["🗣️ Sílabas", "ma me mi mo mu pa pe pi po pu la le li lo lu sa se si so su ta te ti to tu".split(" ").map(function (s) { return { g: s, t: s, v: "Traza la sílaba " + s }; })],
      ["📝 Palabras", "sol luna flor casa mesa gato pato niña lápiz agua nube árbol".split(" ").map(function (s) { return { g: s, t: s, v: "Traza la palabra " + s }; })],
      ["💯 Números", (function () { var l = []; for (var i = 0; i < 14; i++) { var n = String(AP.azar(11, 100)); l.push({ g: n, t: n, v: "Traza el número " + n }); } return l; })()],
      ["➕ Signos", [["+", "más"], ["−", "menos"], ["×", "por"], ["÷", "entre"], ["=", "igual"], ["<", "menor que"], [">", "mayor que"]].map(function (s) { return { g: s[0], t: s[0] + "  (" + s[1] + ")", v: "Traza el signo " + s[1] }; })]
    ],
    secundaria: [
      ["📐 Geometría", [
        { d: poligono(3, .38), t: "Triángulo equilátero", v: "Traza un triángulo equilátero: tres lados iguales" },
        { d: poligono(5, .36), t: "Pentágono regular", v: "Traza un pentágono regular" },
        { d: poligono(6, .36, 0), t: "Hexágono regular", v: "Traza un hexágono regular" },
        { d: poligono(8, .36, Math.PI / 8), t: "Octágono regular", v: "Traza un octágono regular" },
        { d: circulo, t: "Circunferencia (radio 3)", v: "Traza una circunferencia" },
        { d: linea([[.2, .2], [.2, .8], [.85, .8]]), t: "Ángulo recto (90°)", v: "Traza un ángulo recto de noventa grados" },
        { d: linea([[.75, .25], [.2, .8], [.88, .8]]), t: "Ángulo de 45°", v: "Traza un ángulo de cuarenta y cinco grados" },
        { d: linea([[.82, .3], [.15, .8], [.88, .8]]), t: "Ángulo agudo de 37°", v: "Traza un ángulo agudo" },
        { d: varias([linea([[.12, .38], [.88, .38]]), linea([[.12, .62], [.88, .62]])]), t: "Rectas paralelas", v: "Traza dos rectas paralelas" },
        { d: varias([linea([[.12, .5], [.88, .5]]), linea([[.5, .12], [.5, .88]])]), t: "Rectas perpendiculares", v: "Traza dos rectas perpendiculares" },
        { d: varias([poligono(4, .34, -Math.PI / 4), linea([[.26, .26], [.74, .74]])]), t: "Cuadrado con su diagonal", v: "Traza un cuadrado y su diagonal" }
      ]],
      ["📈 Gráficas", [
        { d: grafica(function (x) { return x; }, -5, 5), plano: 1, t: "y = x", v: "Traza la gráfica de y igual a x" },
        { d: grafica(function (x) { return 2 * x + 1; }, -3, 2), plano: 1, t: "y = 2x + 1", v: "Traza la gráfica de y igual a dos x más uno" },
        { d: grafica(function (x) { return -x + 3; }, -2, 5), plano: 1, t: "y = −x + 3", v: "Traza la gráfica de y igual a menos x más tres" },
        { d: grafica(function (x) { return x / 2 - 2; }, -5, 5), plano: 1, t: "y = ½x − 2", v: "Traza la gráfica de y igual a un medio de x menos dos" },
        { d: grafica(function (x) { return x * x; }, -2.2, 2.2), plano: 1, t: "y = x²", v: "Traza la gráfica de y igual a x al cuadrado" },
        { d: grafica(function (x) { return x * x - 4; }, -3, 3), plano: 1, t: "y = x² − 4", v: "Traza la gráfica de y igual a x al cuadrado menos cuatro" },
        { d: grafica(function () { return 3; }, -5, 5), plano: 1, t: "y = 3", v: "Traza la gráfica de y igual a tres" },
        { d: curva(function (t) { return [px(3 * Math.cos(t)), py(3 * Math.sin(t))]; }, 0, 2 * Math.PI, 90), plano: 1, t: "x² + y² = 9", v: "Traza la circunferencia x cuadrada más y cuadrada igual a nueve" }
      ]],
      ["∑ Símbolos", [["π", "pi"], ["√", "raíz cuadrada"], ["∞", "infinito"], ["≠", "diferente de"], ["≤", "menor o igual que"], ["≥", "mayor o igual que"], ["%", "por ciento"], ["Δ", "delta"], ["Σ", "sumatoria"], ["°", "grados"], ["α", "alfa"], ["β", "beta"]].map(function (s) { return { g: s[0], t: s[0] + "  (" + s[1] + ")", v: "Traza el símbolo " + s[1] }; })],
      ["🖋️ Mayúsculas y minúsculas", letras("Aa Bb Dd Ee Ff Gg Hh Qq Rr")]
    ]
  };

  /* ---------- estado ---------- */
  var grupo = 0, item = null, trazos = [], actual = null, ronda = { ok: 0, hechos: 0, intentos: 0 }, guiaVisible = true, ocultar = null;
  var POR_RONDA = 5;
  function S() { return cv.width; }
  function tamano() {
    var w = Math.min(cv.parentNode.clientWidth, 520), r = window.devicePixelRatio || 1;
    cv.style.width = w + "px"; cv.style.height = w + "px";
    var n = Math.round(w * r);
    if (cv.width !== n) { cv.width = n; cv.height = n; pinta(); }
  }
  function grupos() {
    gruposCaja.textContent = "";
    G[AP.nivel()].forEach(function (g, i) {
      gruposCaja.appendChild(el("button", { type: "button", "aria-pressed": String(i === grupo), texto: g[0], onclick: function () { grupo = i; grupos(); otro(); } }));
    });
  }
  function otro() {
    if (AP.esperando(retro)) { AP.quitaSigue(retro); if (ronda.hechos >= POR_RONDA) return adelante(); }
    var l = G[AP.nivel()][grupo][1], prev = item;
    do { item = AP.uno(l); } while (l.length > 1 && item === prev);
    trazos = []; retro.className = "ap-retro"; retro.textContent = ""; ronda.intentos = 0;
    modelo.textContent = item.t;
    mostrarGuia();
    if (AP.nivel() === "preescolar") AP.hablar(item.v);
  }
  function mostrarGuia() {
    clearTimeout(ocultar); guiaVisible = true; pinta();
    if (memoria.checked) {
      modelo.textContent = item.t + "  ·  Mírala bien…";
      ocultar = setTimeout(function () { guiaVisible = false; modelo.textContent = item.t + "  ·  ¡Ahora tú, de memoria!"; pinta(); }, 3000);
    }
  }

  /* Dibuja la guía en cualquier contexto: modo "ver" (bonita), "zona" (ancha) o "centro" (delgada). */
  function guia(c, s, modo, grosor) {
    c.save(); c.lineCap = "round"; c.lineJoin = "round";
    var color = modo === "ver" ? "#e3d7fb" : "#000";
    c.strokeStyle = color; c.fillStyle = color;
    if (item.g) {
      c.font = "700 " + Math.round(s * 0.62) + "px " + FUENTE; c.textAlign = "center"; c.textBaseline = "middle";
      var w = c.measureText(item.g).width;
      if (w > s * 0.88) c.font = "700 " + Math.round(s * 0.62 * s * 0.88 / w) + "px " + FUENTE;
      c.fillText(item.g, s / 2, s * 0.54);
      if (modo === "zona") { c.lineWidth = grosor; c.strokeText(item.g, s / 2, s * 0.54); }
      if (modo === "ver") { c.setLineDash([s * 0.012, s * 0.02]); c.lineWidth = Math.max(1, s * 0.006); c.strokeStyle = "#b49be8"; c.strokeText(item.g, s / 2, s * 0.54); }
    } else {
      c.lineWidth = modo === "ver" ? s * 0.07 : grosor;
      item.d(c, s);
      if (modo === "ver") { c.strokeStyle = "#b49be8"; c.lineWidth = Math.max(1.5, s * 0.008); c.setLineDash([s * 0.015, s * 0.02]); item.d(c, s); }
    }
    c.restore();
  }
  function pinta() {
    if (!item) return;
    var s = S();
    ctx.clearRect(0, 0, s, s);
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, s, s);
    if (item.plano) plano(ctx, s);
    if (guiaVisible) guia(ctx, s, "ver");
    ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#8f66e0"; ctx.lineWidth = s * (item.g ? 0.035 : 0.025);
    trazos.forEach(function (t) { dibujaTrazo(ctx, t, s); });
    ctx.restore();
  }
  function dibujaTrazo(c, t, s) {
    if (!t.length) return;
    c.beginPath(); c.moveTo(t[0][0] * s, t[0][1] * s);
    if (t.length === 1) c.lineTo(t[0][0] * s + 0.1, t[0][1] * s);
    t.forEach(function (p) { c.lineTo(p[0] * s, p[1] * s); }); c.stroke();
  }

  /* ---------- dedo ---------- */
  function punto(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }
  cv.addEventListener("pointerdown", function (e) { e.preventDefault(); cv.setPointerCapture(e.pointerId); actual = [punto(e)]; trazos.push(actual); pinta(); });
  cv.addEventListener("pointermove", function (e) { if (!actual) return; e.preventDefault(); actual.push(punto(e)); pinta(); });
  function suelta() { actual = null; }
  cv.addEventListener("pointerup", suelta); cv.addEventListener("pointercancel", suelta);

  /* ---------- revisar ---------- */
  var N = 140;
  function mascara(dibuja) {
    var c = document.createElement("canvas"); c.width = N; c.height = N;
    var x = c.getContext("2d"); dibuja(x);
    var d = x.getImageData(0, 0, N, N).data, m = new Uint8Array(N * N);
    for (var i = 0; i < N * N; i++) m[i] = d[i * 4 + 3] > 60 ? 1 : 0;
    return m;
  }
  function adelante() {
    AP.quitaSigue(retro);
    if (ronda.hechos < POR_RONDA) return otro();
    var ok = ronda.ok; ronda = { ok: 0, hechos: 0, intentos: 0 };
    AP.finRonda(retro, "trazar:" + AP.nivel(), ok, POR_RONDA, function () { retro.textContent = ""; otro(); }, "¡Cinco trazos listos!");
  }
  function revisar() {
    if (AP.esperando(retro)) return;
    var largo = trazos.reduce(function (a, t) { return a + t.length; }, 0);
    if (largo < 6) { AP.retro(retro, "Primero traza con el dedo sobre la pizarra.", false); return; }
    var tol = +tolSel.value, zonaG = [0.15, 0.11, 0.075][tol - 1] * N, umbral = [0.58, 0.7, 0.8][tol - 1];
    var zona = mascara(function (c) { guia(c, N, "zona", zonaG); });
    var centro = mascara(function (c) { guia(c, N, "centro", N * 0.02); });
    var fino = mascara(function (c) { c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = "#000"; c.lineWidth = N * 0.02; trazos.forEach(function (t) { dibujaTrazo(c, t, N); }); });
    var grueso = mascara(function (c) { c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = "#000"; c.lineWidth = zonaG * (item.g ? 1.4 : 1.1); trazos.forEach(function (t) { dibujaTrazo(c, t, N); }); });
    var dentro = 0, totalF = 0, cubierto = 0, totalC = 0;
    for (var i = 0; i < N * N; i++) {
      if (fino[i]) { totalF++; if (zona[i]) dentro++; }
      if (centro[i]) { totalC++; if (grueso[i]) cubierto++; }
    }
    var prec = totalF ? dentro / totalF : 0, cob = totalC ? cubierto / totalC : 0;
    ronda.intentos++;
    if (prec >= umbral && cob >= umbral) {
      ronda.hechos++; if (ronda.intentos === 1) ronda.ok++;
      guiaVisible = true; pinta();
      var estrellas = prec > 0.9 && cob > 0.9 ? " ¡Quedó perfecto!" : "";
      AP.retro(retro, AP.animo() + estrellas + " (" + ronda.hechos + " de " + POR_RONDA + ")", true);
      AP.sigue(retro, ronda.hechos >= POR_RONDA, adelante);
    } else {
      var msj = cob < umbral && prec >= umbral ? "Te faltó repasar un pedacito. Puedes seguir trazando encima." :
        prec < umbral && cob >= umbral ? "Se salió un poco del camino. Borra y vuelve a intentarlo despacio." :
        "Todavía no se parece. Borra y sigue la guía morada.";
      if (!guiaVisible) { guiaVisible = true; pinta(); msj += " Ya te enseño otra vez la guía."; }
      AP.retro(retro, msj, false);
    }
  }

  document.getElementById("t-revisar").addEventListener("click", revisar);
  document.getElementById("t-borrar").addEventListener("click", function () { trazos = []; retro.className = "ap-retro"; retro.textContent = ""; if (memoria.checked) mostrarGuia(); else pinta(); });
  document.getElementById("t-otro").addEventListener("click", otro);
  document.getElementById("t-voz").addEventListener("click", function () { if (item) AP.hablar(item.v); });
  memoria.addEventListener("change", function () { trazos = []; mostrarGuia(); });
  window.addEventListener("resize", tamano);
  AP.alCambiarNivel(function () { AP.quitaSigue(retro); ronda = { ok: 0, hechos: 0, intentos: 0 }; grupo = 0; grupos(); otro(); });
  grupos(); otro(); tamano();
})();

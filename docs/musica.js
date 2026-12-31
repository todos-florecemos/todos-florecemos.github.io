/* Rincón de música: eco de ritmos, secuenciador, xilófono, juegos de escucha y canciones con señas.
   Todos los sonidos se hacen con WebAudio. Cada golpe también se ve (Lluvi brinca) y vibra si el celular puede. */
(function () {
  var caja = document.getElementById("musica");
  if (!caja || !window.AP) return;
  var el = AP.el, mezcla = AP.mezcla, uno = AP.uno, azar = AP.azar, D = window.AP_DATOS || {};
  var CANCIONES = D.canciones || [], SENAS = D.senas || {};
  var lluviImg = null;

  /* ---------- sonidos ---------- */
  function ctx() { return AP.audio(); }
  function ruido(dur) {
    var a = ctx(), b = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    var s = a.createBufferSource(); s.buffer = b; return s;
  }
  function env(g, t, v, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
  var INSTR = {
    bombo: function (t, v) { var a = ctx(), o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.25); env(g, t, v || 0.9, 0.35); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.4); },
    tambor: function (t, v) { var a = ctx(), o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(110, t + 0.2); env(g, t, v || 0.7, 0.3); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.35); },
    tarola: function (t, v) { var a = ctx(), n = ruido(0.2), f = a.createBiquadFilter(), g = a.createGain(); f.type = "bandpass"; f.frequency.value = 1800; env(g, t, v || 0.5, 0.18); n.connect(f); f.connect(g); g.connect(a.destination); n.start(t); INSTR.tono(t, 190, 0.08, 0.25); },
    platillo: function (t, v) { var a = ctx(), n = ruido(0.08), f = a.createBiquadFilter(), g = a.createGain(); f.type = "highpass"; f.frequency.value = 7000; env(g, t, v || 0.25, 0.06); n.connect(f); f.connect(g); g.connect(a.destination); n.start(t); },
    palmas: function (t, v) { [0, 0.012, 0.024].forEach(function (d) { var a = ctx(), n = ruido(0.05), f = a.createBiquadFilter(), g = a.createGain(); f.type = "bandpass"; f.frequency.value = 1300; env(g, t + d, v || 0.5, 0.05); n.connect(f); f.connect(g); g.connect(a.destination); n.start(t + d); }); },
    tono: function (t, f, dur, v, tipo) { var a = ctx(), o = a.createOscillator(), g = a.createGain(); o.type = tipo || "sine"; o.frequency.value = f; env(g, t, v || 0.3, dur || 0.4); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + (dur || 0.4) + 0.05); },
    xilo: function (t, f, v) { INSTR.tono(t, f, 0.9, v || 0.35, "sine"); INSTR.tono(t, f * 4, 0.15, (v || 0.35) * 0.25, "sine"); }
  };
  function ahora() { return ctx() ? ctx().currentTime + 0.03 : 0; }
  function golpeVisual(retraso, nodo) {
    setTimeout(function () {
      var x = nodo || lluviImg; if (x) { x.classList.remove("brinca"); void x.offsetWidth; x.classList.add("brinca"); }
      if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) try { navigator.vibrate(50); } catch (e) {}
    }, Math.max(0, retraso * 1000));
  }
  function lluvi() { lluviImg = el("img", { class: "mu-lluvi", src: "mascota/lluvi-feliz.svg", alt: "", width: "110", height: "106" }); return lluviImg; }

  /* ---------- notación ---------- */
  var FIG = { n: [1], c: [0.5, 0.5], s: [], b: [2], pc: [1.5, 0.5], si: [0.5, 1, 0.5] };
  var DUR = { n: 1, c: 1, s: 1, b: 2, pc: 2, si: 2 };
  var NOMBRE = { n: "negra", c: "dos corcheas", s: "silencio", b: "blanca", pc: "negra con puntillo y corchea", si: "síncopa" };
  function notaSVG(t) {
    var cab = function (x, llena) { return '<ellipse cx="' + x + '" cy="40" rx="7" ry="5" transform="rotate(-20 ' + x + ' 40)" fill="' + (llena ? "currentColor" : "none") + '" stroke="currentColor" stroke-width="2"/><line x1="' + (x + 6) + '" y1="39" x2="' + (x + 6) + '" y2="10" stroke="currentColor" stroke-width="2"/>'; };
    var w = 30, c = "";
    if (t === "n") c = cab(12, true);
    else if (t === "b") c = cab(12, false);
    else if (t === "s") c = '<path d="M12 12 l7 9 -6 7 7 10 c-6 -3 -10 1 -5 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>';
    else if (t === "c") { w = 44; c = cab(10, true) + cab(32, true) + '<rect x="15" y="9" width="23" height="5" fill="currentColor"/>'; }
    else if (t === "pc") { w = 50; c = cab(10, true) + '<circle cx="22" cy="40" r="2.5" fill="currentColor"/>' + cab(36, true) + '<path d="M42 10 q8 6 3 16" fill="none" stroke="currentColor" stroke-width="2.5"/>'; }
    else if (t === "si") { w = 64; c = cab(10, true) + cab(32, true) + cab(54, true) + '<rect x="15" y="9" width="45" height="5" fill="currentColor"/>'; }
    return '<svg class="mu-nota" viewBox="0 0 ' + w + ' 50" width="' + w * 0.9 + '" height="45" aria-hidden="true">' + c + "</svg>";
  }
  function onsets(pat) { var t = 0, l = []; pat.forEach(function (k) { var x = t; FIG[k].forEach(function (d) { l.push(x); x += d; }); t += DUR[k]; }); return { l: l, total: t }; }

  /* ---------- 1. eco de ritmos ---------- */
  var BPM = { preescolar: 76, primaria: 88, secundaria: 100 };
  function patron(n, ronda) {
    if (n === "preescolar") { var k = azar(3, 4), p = []; for (var i = 0; i < 4; i++) p.push(i < k ? "n" : "s"); if (ronda > 2 && k === 4) p[azar(1, 2)] = "s"; return p; }
    if (n === "primaria") { var opc = ronda < 2 ? ["n", "n", "c", "s"] : ["n", "c", "c", "s", "b"], q = [], t = 0; while (t < 4) { var x = uno(opc); if (t + DUR[x] > 4) x = "n"; q.push(x); t += DUR[x]; } if (q.every(function (z) { return z === "s"; })) q[0] = "n"; if (q[0] === "s") q[0] = "n"; return q; }
    var tres = ronda % 2 === 1, tot = tres ? 3 : 4, op = ["n", "c", "s", "pc", "si", "b"], r = [], tt = 0;
    while (tt < tot) { var y = uno(op); if (tt + DUR[y] > tot) y = uno(["n", "c"]); r.push(y); tt += DUR[y]; }
    if (r[0] === "s") r[0] = "n";
    return r;
  }
  function eco() {
    var n = AP.nivel(), bpm = BPM[n], beat = 60 / bpm, ronda = { ok: 0, hechos: 0 }, pat, esperados, toques = [], escuchando = false, timer = null, intentos = 0, leer = false;
    caja.textContent = "";
    caja.appendChild(lluvi());
    var instr = el("p", { class: "ap-q" }), notas = el("div", { class: "mu-patron", role: "group", "aria-label": "Ritmo" });
    var r = el("div", { class: "ap-retro", "aria-live": "polite" }), prog = el("p", { class: "ap-progreso suave" });
    var tambor = el("button", { type: "button", class: "mu-tambor", "aria-label": "Tambor: toca aquí para repetir el ritmo" }, [el("span", { "aria-hidden": "true", texto: "🥁" }), el("small", { texto: "Toca aquí" })]);
    caja.appendChild(prog); caja.appendChild(instr); caja.appendChild(notas);
    var bot = el("div", { class: "botones centro" }, [
      el("button", { type: "button", class: "boton", texto: "▶️ Escuchar a Lluvi", onclick: function () { tocar(); } }),
      n === "secundaria" ? el("button", { type: "button", class: "boton sec", "aria-pressed": "false", texto: "📖 Leer sin escuchar", onclick: function () { leer = !leer; this.setAttribute("aria-pressed", String(leer)); if (ronda.hechos < 5) nuevo(); } }) : null
    ]);
    caja.appendChild(bot); caja.appendChild(tambor); caja.appendChild(r);
    function pinta() {
      notas.textContent = "";
      if (n === "preescolar") pat.forEach(function (k) { notas.appendChild(el("span", { class: "mu-punto" + (k === "s" ? " vacio" : ""), "aria-label": k === "s" ? "silencio" : "golpe" })); });
      else { notas.innerHTML = pat.map(notaSVG).join('<span class="mu-barra" aria-hidden="true"></span>'); notas.setAttribute("aria-label", pat.map(function (k) { return NOMBRE[k]; }).join(", ")); }
    }
    function nuevo() {
      pat = patron(n, ronda.hechos); esperados = onsets(pat); toques = []; intentos = 0; clearTimeout(timer);
      prog.textContent = "Ritmo " + (ronda.hechos + 1) + " de 5" + (n === "secundaria" ? " · compás de " + esperados.total : "");
      instr.textContent = leer ? "Lee el ritmo y tócalo en el tambor. Cuenta " + esperados.total + " tiempos antes de empezar si te ayuda." : n === "preescolar" ? "Escucha a Lluvi y luego toca el tambor igual." : "Escucha el ritmo y repítelo en el tambor.";
      pinta(); r.className = "ap-retro"; r.textContent = ""; AP.quitaSigue(r);
      if (!leer) setTimeout(function () { if (caja.contains(r)) tocar(); }, 500);
    }
    function tocar() {
      if (!ctx()) return;
      var t0 = ahora() + 0.1;
      esperados.l.forEach(function (o) { INSTR[n === "preescolar" ? "tambor" : "tarola"](t0 + o * beat); golpeVisual(t0 - ctx().currentTime + o * beat); });
      // pulso suave para guiar
      for (var b = 0; b < esperados.total; b++) INSTR.platillo(t0 + b * beat, 0.08);
      toques = [];
    }
    function golpe() {
      INSTR[n === "preescolar" ? "tambor" : "tarola"](ahora()); golpeVisual(0, tambor);
      toques.push(performance.now() / 1000);
      clearTimeout(timer);
      if (toques.length >= esperados.l.length) timer = setTimeout(evalua, 350);
      else timer = setTimeout(evalua, beat * 2500);
    }
    tambor.addEventListener("pointerdown", function (e) { e.preventDefault(); golpe(); });
    tambor.addEventListener("keydown", function (e) { if (e.key === " " || e.key === "Enter") { e.preventDefault(); golpe(); } });
    function evalua() {
      if (!caja.contains(r) || AP.esperando(r)) return;
      intentos++;
      var tol = { preescolar: 0.5, primaria: 0.33, secundaria: 0.25 }[n], ok = toques.length === esperados.l.length;
      var msj = "";
      if (!ok) msj = toques.length < esperados.l.length ? "Te faltaron golpes: eran " + esperados.l.length + "." : "Diste golpes de más: eran " + esperados.l.length + ".";
      else {
        for (var i = 1; i < toques.length; i++) {
          var real = (toques[i] - toques[0]) / beat, esp = esperados.l[i] - esperados.l[0];
          if (Math.abs(real - esp) > tol + 0.05 * i) { ok = false; msj = "Los golpes van bien, pero el golpe " + (i + 1) + " llegó " + (real < esp ? "antes" : "después") + ". Escucha otra vez."; break; }
        }
      }
      toques = [];
      if (ok) {
        ronda.hechos++; if (intentos === 1) ronda.ok++;
        AP.retro(r, AP.animo() + (n !== "preescolar" ? " Tocaste: " + pat.map(function (k) { return NOMBRE[k]; }).join(", ") + "." : ""), true);
        AP.sigue(r, ronda.hechos >= 5, function () { if (ronda.hechos >= 5) AP.finRonda(caja, "musica:eco-" + n, ronda.ok, 5, eco, "¡Tienes muy buen ritmo!"); else nuevo(); });
      } else AP.retro(r, msj || AP.calma(), false);
    }
    nuevo();
  }

  /* ---------- 2. crea tu ritmo ---------- */
  var SEC = {
    preescolar: { pasos: 4, filas: [["tambor", "🥁 Tambor"], ["palmas", "👏 Palmas"]], bpm: 90 },
    primaria: { pasos: 8, filas: [["bombo", "🥁 Bombo"], ["tarola", "🪘 Tarola"], ["palmas", "👏 Palmas"]], bpm: 100 },
    secundaria: { pasos: 16, filas: [["bombo", "🥁 Bombo"], ["tarola", "🪘 Tarola"], ["platillo", "🔔 Platillo"], ["palmas", "👏 Palmas"]], bpm: 96 }
  };
  var PLANTILLAS = {
    "Rock básico": { bombo: [0, 8, 10], tarola: [4, 12], platillo: [0, 2, 4, 6, 8, 10, 12, 14], palmas: [] },
    "Cumbia": { bombo: [0, 8], tarola: [], platillo: [2, 6, 10, 14], palmas: [4, 7, 12, 15] },
    "Dembow": { bombo: [0, 4, 8, 12], tarola: [3, 6, 11, 14], platillo: [0, 2, 4, 6, 8, 10, 12, 14], palmas: [] },
    "Marcha": { bombo: [0, 8], tarola: [4, 6, 12, 14], platillo: [], palmas: [] }
  };
  var bucle = null;
  function crea() {
    var n = AP.nivel(), cfg = SEC[n], guardado = AP.leer("tf-ritmo-" + n, null), rejilla = {}, bpm = cfg.bpm, paso = 0;
    cfg.filas.forEach(function (f) { rejilla[f[0]] = (guardado && guardado[f[0]]) || new Array(cfg.pasos).fill(0); });
    caja.textContent = "";
    caja.appendChild(el("p", { class: "ap-q", texto: n === "preescolar" ? "Toca los cuadritos para poner sonidos y luego dale ▶️." : n === "primaria" ? "Arma tu ritmo de 8 pasos. Cada columna es medio tiempo." : "Arma una base de 16 pasos (un compás de 4/4 en semicorcheas). Prueba las plantillas y cámbialas." }));
    var tabla = el("div", { class: "mu-sec p" + cfg.pasos });
    cfg.filas.forEach(function (f) {
      var fila = el("div", { class: "mu-fila" }, [el("span", { class: "mu-instr", texto: f[1] })]);
      for (var i = 0; i < cfg.pasos; i++) (function (i) {
        var b = el("button", { type: "button", class: "mu-celda" + (i % 4 === 0 ? " tiempo" : "") + (rejilla[f[0]][i] ? " on" : ""), "aria-pressed": String(!!rejilla[f[0]][i]), "aria-label": f[1].split(" ")[1] + ", paso " + (i + 1) });
        b.addEventListener("click", function () { rejilla[f[0]][i] = rejilla[f[0]][i] ? 0 : 1; b.classList.toggle("on"); b.setAttribute("aria-pressed", String(!!rejilla[f[0]][i])); if (rejilla[f[0]][i]) INSTR[f[0]](ahora()); AP.guardar("tf-ritmo-" + n, rejilla); });
        fila.appendChild(b);
      })(i);
      tabla.appendChild(fila);
    });
    caja.appendChild(el("div", { class: "mu-sec-caja" }, [tabla]));
    var play = el("button", { type: "button", class: "boton", texto: "▶️ Tocar" });
    play.addEventListener("click", function () { if (bucle) parar(); else iniciar(); });
    function iniciar() {
      if (!ctx()) return;
      play.textContent = "⏹️ Parar"; paso = 0;
      var div = cfg.pasos === 4 ? 1 : cfg.pasos === 8 ? 2 : 4, siguiente = ahora();
      bucle = setInterval(function () {
        while (siguiente < ctx().currentTime + 0.12) {
          var p = paso % cfg.pasos;
          cfg.filas.forEach(function (f) { if (rejilla[f[0]][p]) INSTR[f[0]](siguiente); });
          (function (p, cuando) { setTimeout(function () { tabla.querySelectorAll(".mu-celda").forEach(function (c, k) { c.classList.toggle("ahora", k % cfg.pasos === p); }); if (cfg.filas.some(function (f) { return rejilla[f[0]][p]; })) golpeVisual(0); }, Math.max(0, (cuando - ctx().currentTime) * 1000)); })(p, siguiente);
          siguiente += 60 / bpm / div; paso++;
        }
      }, 25);
    }
    function parar() { clearInterval(bucle); bucle = null; play.textContent = "▶️ Tocar"; tabla.querySelectorAll(".ahora").forEach(function (c) { c.classList.remove("ahora"); }); }
    caja.appendChild(lluvi());
    var ctrl = el("div", { class: "botones centro" }, [play, el("button", { type: "button", class: "boton sec", texto: "🧽 Borrar", onclick: function () { cfg.filas.forEach(function (f) { rejilla[f[0]].fill(0); }); AP.guardar("tf-ritmo-" + n, rejilla); parar(); crea(); } })]);
    caja.appendChild(ctrl);
    if (n !== "preescolar") {
      var vel = el("input", { type: "range", min: "60", max: "140", value: String(bpm), id: "mu-bpm" }), velT = el("span", { texto: bpm + " pulsos por minuto" });
      vel.addEventListener("input", function () { bpm = +vel.value; velT.textContent = bpm + " pulsos por minuto"; });
      caja.appendChild(el("p", { class: "mu-vel" }, [el("label", { for: "mu-bpm", texto: "🐢 Velocidad 🐇 " }), vel, " ", velT]));
    }
    if (n === "secundaria") caja.appendChild(el("div", { class: "botones" }, [el("span", { class: "suave", texto: "Plantillas: " })].concat(Object.keys(PLANTILLAS).map(function (k) {
      return el("button", { type: "button", class: "boton sec chico", texto: k, onclick: function () { cfg.filas.forEach(function (f) { rejilla[f[0]] = new Array(16).fill(0); PLANTILLAS[k][f[0]].forEach(function (i) { rejilla[f[0]][i] = 1; }); }); AP.guardar("tf-ritmo-" + n, rejilla); var sonando = !!bucle; parar(); crea(); if (sonando) caja.querySelector(".mu-sec-caja + img + .botones .boton").click(); } });
    }))));
    if (n === "secundaria") caja.appendChild(el("p", { class: "suave", texto: "Reto: copia la base de una canción que te guste, escuchándola con atención. ¿En qué pasos cae el bombo? ¿Y la tarola?" }));
    caja.appendChild(el("p", { class: "suave", texto: "Tu ritmo se guarda en este celular." }));
  }

  /* ---------- 3. xilófono ---------- */
  var NOTAS = [["do", 261.63, "#e53935"], ["re", 293.66, "#fb8c00"], ["mi", 329.63, "#fdd835"], ["fa", 349.23, "#43a047"], ["sol", 392, "#1e88e5"], ["la", 440, "#3949ab"], ["si", 493.88, "#8e24aa"], ["do²", 523.25, "#e53970"]];
  var MELODIAS = {
    primaria: [["Estrellita", [0, 0, 4, 4, 5, 5, 4, 3, 3, 2, 2, 1, 1, 0]], ["Martinillo", [0, 1, 2, 0, 0, 1, 2, 0, 2, 3, 4, 2, 3, 4]]],
    secundaria: [["Oda a la alegría (Beethoven)", [2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, 2, 1, 1]], ["Escala de do mayor", [0, 1, 2, 3, 4, 5, 6, 7]], ["Acorde de do mayor (do, mi, sol)", [0, 2, 4]], ["Acorde de fa mayor (fa, la, do)", [3, 5, 7]]]
  };
  function xilo() {
    var n = AP.nivel(), modo = n === "preescolar" ? "simon" : "melodia", mel = null, pos = 0, simon = [], sPos = 0, r = el("div", { class: "ap-retro", "aria-live": "polite" }), aciertos = 0;
    caja.textContent = "";
    var instr = el("p", { class: "ap-q" });
    var barras = el("div", { class: "mu-xilo" });
    NOTAS.forEach(function (nt, i) {
      var b = el("button", { type: "button", class: "mu-barra-x", style: "background:" + nt[2] + ";height:" + (100 - i * 6) + "%", "aria-label": "Nota " + nt[0] }, [el("span", { texto: n === "preescolar" ? "" : nt[0] })]);
      b.addEventListener("pointerdown", function (e) { e.preventDefault(); suena(i, b); toca(i); });
      b.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); suena(i, b); toca(i); } });
      barras.appendChild(b);
    });
    function suena(i, b) { INSTR.xilo(ahora(), NOTAS[i][1]); b = b || barras.children[i]; b.classList.remove("suena"); void b.offsetWidth; b.classList.add("suena"); golpeVisual(0); }
    var modos = el("div", { class: "chips-filtro" });
    var lista = n === "preescolar" ? [["simon", "🔁 Repite a Lluvi"], ["libre", "🎶 Toca libre"]] : [["melodia", "🎼 Toca la melodía"], ["libre", "🎶 Toca libre"]];
    lista.forEach(function (m) { modos.appendChild(el("button", { type: "button", "aria-pressed": String(m[0] === modo), texto: m[1], onclick: function () { modo = m[0]; modos.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.textContent === m[1])); }); empieza(); } })); });
    var melSel = el("div", { class: "botones" });
    caja.appendChild(modos); caja.appendChild(melSel); caja.appendChild(instr); caja.appendChild(lluvi()); caja.appendChild(barras); caja.appendChild(r);
    function guia() {
      barras.querySelectorAll(".sig").forEach(function (b) { b.classList.remove("sig"); });
      if (modo === "melodia" && mel && pos < mel[1].length) barras.children[mel[1][pos]].classList.add("sig");
      instr.textContent = modo === "melodia" && mel ? mel[0] + ": " + mel[1].map(function (k, j) { return (j === pos ? "▶" : "") + NOTAS[k][0]; }).join(" ") : instr.textContent;
    }
    function empieza() {
      melSel.textContent = ""; r.className = "ap-retro"; r.textContent = ""; AP.quitaSigue(r);
      if (modo === "libre") { instr.textContent = "Toca las barras como quieras. Las más largas suenan más grave."; return; }
      if (modo === "simon") { simon = [azar(0, 7)]; aciertos = 0; turnoSimon(); return; }
      MELODIAS[n].forEach(function (m) { melSel.appendChild(el("button", { type: "button", class: "boton sec chico", texto: m[0], onclick: function () { mel = m; pos = 0; guia(); tocaMel(); } })); });
      mel = MELODIAS[n][0]; pos = 0; guia();
    }
    function tocaMel() { var t = ahora() + 0.1; mel[1].forEach(function (k, j) { INSTR.xilo(t + j * 0.45, NOTAS[k][1]); (function (k, j) { setTimeout(function () { var b = barras.children[k]; b.classList.remove("suena"); void b.offsetWidth; b.classList.add("suena"); }, (j * 0.45 + 0.1) * 1000); })(k, j); }); }
    function turnoSimon() {
      if (!caja.contains(r) || modo !== "simon") return; // ya cambió de pestaña
      sPos = 0; instr.textContent = simon.length === 1 ? "Escucha la nota de Lluvi y repítela." : "Escucha las " + simon.length + " notas de Lluvi y repítelas.";
      simon.forEach(function (k, j) { setTimeout(function () { if (caja.contains(r)) suena(k); }, 600 + j * 700); });
    }
    function toca(i) {
      if (modo === "melodia" && mel) {
        if (i === mel[1][pos]) { pos++; if (pos >= mel[1].length) { AP.retro(r, "¡Tocaste " + mel[0] + " completa!", true); AP.anotar("musica:xilo-" + n, 1, 1); pos = 0; } guia(); }
        return;
      }
      if (modo === "simon") {
        if (AP.esperando(r)) return;
        if (i === simon[sPos]) {
          sPos++;
          if (sPos === simon.length) {
            aciertos++;
            if (simon.length >= 4) { AP.retro(r, AP.animo(), true); AP.sigue(r, true, function () { AP.finRonda(caja, "musica:simon", 4, 4, xilo, "¡Repetiste las 4 notas!"); }); return; }
            AP.retro(r, AP.animo(), true); simon.push(azar(0, 7)); setTimeout(turnoSimon, 1200);
          }
        } else { AP.retro(r, "Casi. Escucha otra vez.", false); setTimeout(turnoSimon, 1200); }
      }
    }
    empieza();
  }

  /* ---------- 4. escucha y adivina ---------- */
  var PREG = {
    preescolar: [
      { q: "¿Suena fuerte o suave?", o: [["🦁", "Fuerte"], ["🐭", "Suave"]], gen: function () { var k = azar(0, 1); return { k: k, toca: function (t) { [0, 0.4, 0.8].forEach(function (d) { INSTR.tono(t + d, 330, 0.35, k ? 0.04 : 0.5, "triangle"); }); } }; } },
      { q: "¿Va rápido o lento?", o: [["🐇", "Rápido"], ["🐢", "Lento"]], gen: function () { var k = azar(0, 1), p = k ? 0.75 : 0.18; return { k: k, toca: function (t) { for (var i = 0; i < 6; i++) INSTR.tono(t + i * p, 392, 0.2, 0.3); } }; } },
      { q: "¿Suena agudo como un pajarito o grave como un oso?", o: [["🐦", "Agudo"], ["🐻", "Grave"]], gen: function () { var k = azar(0, 1); return { k: k, toca: function (t) { INSTR.tono(t, k ? 110 : 880, 0.9, 0.4, "triangle"); } }; } }
    ],
    primaria: [
      { q: "¿La melodía sube o baja?", o: [["⬆️", "Sube"], ["⬇️", "Baja"]], gen: function () { var k = azar(0, 1), l = [0, 1, 2, 3, 4]; if (k) l.reverse(); return { k: k, toca: function (t) { l.forEach(function (x, i) { INSTR.xilo(t + i * 0.35, NOTAS[x][1]); }); } }; } },
      { q: "¿Cuál nota es más aguda?", o: [["1️⃣", "La primera"], ["2️⃣", "La segunda"]], gen: function () { var a = azar(0, 7), b; do { b = azar(0, 7); } while (Math.abs(a - b) < 2); return { k: a > b ? 0 : 1, toca: function (t) { INSTR.xilo(t, NOTAS[a][1]); INSTR.xilo(t + 0.9, NOTAS[b][1]); } }; } },
      { q: "¿Las dos melodías son iguales o diferentes?", o: [["🟰", "Iguales"], ["↔️", "Diferentes"]], gen: function () { var m = [azar(0, 7), azar(0, 7), azar(0, 7), azar(0, 7)], k = azar(0, 1), m2 = m.slice(); if (k) m2[azar(1, 3)] = (m2[2] + 3) % 8; return { k: k, toca: function (t) { m.forEach(function (x, i) { INSTR.xilo(t + i * 0.35, NOTAS[x][1]); }); m2.forEach(function (x, i) { INSTR.xilo(t + 1.9 + i * 0.35, NOTAS[x][1]); }); } }; } },
      { q: "¿El sonido es largo o corto?", o: [["➖", "Largo"], ["•", "Corto"]], gen: function () { var k = azar(0, 1); return { k: k, toca: function (t) { INSTR.tono(t, 440, k ? 0.15 : 1.8, 0.35, "triangle"); } }; } }
    ],
    secundaria: [
      { q: "¿El acorde es mayor (suena alegre) o menor (suena triste)?", o: [["😀", "Mayor"], ["😔", "Menor"]], gen: function () { var k = azar(0, 1), base = 220 * Math.pow(2, azar(0, 7) / 12), ter = k ? 3 : 4; return { k: k, toca: function (t) { [0, ter, 7].forEach(function (s, i) { INSTR.tono(t + i * 0.25, base * Math.pow(2, s / 12), 1.6, 0.18, "triangle"); }); [0, ter, 7].forEach(function (s) { INSTR.tono(t + 1, base * Math.pow(2, s / 12), 1.4, 0.14, "triangle"); }); } }; } },
      { q: "¿Es una marcha (compás de 2) o un vals (compás de 3)?", o: [["🚶", "Marcha, de 2"], ["💃", "Vals, de 3"]], gen: function () { var k = azar(0, 1), c = k ? 3 : 2; return { k: k, toca: function (t) { for (var i = 0; i < c * 4; i++) { if (i % c === 0) INSTR.bombo(t + i * 0.42, 0.9); else INSTR.tarola(t + i * 0.42, 0.18); } } }; } },
      { q: "¿Qué instrumento suena?", o: [["🥁", "Bombo"], ["🪘", "Tarola"], ["🔔", "Platillo"]], gen: function () { var k = azar(0, 2), f = ["bombo", "tarola", "platillo"][k]; return { k: k, toca: function (t) { for (var i = 0; i < 4; i++) INSTR[f](t + i * 0.45); } }; } },
      { q: "¿Las notas suben por grados (seguidas) o por saltos?", o: [["🪜", "Por grados"], ["🦘", "Por saltos"]], gen: function () { var k = azar(0, 1), l = k ? [0, 4, 1, 7, 2] : [0, 1, 2, 3, 4]; return { k: k, toca: function (t) { l.forEach(function (x, i) { INSTR.xilo(t + i * 0.38, NOTAS[x][1]); }); } }; } }
    ]
  };
  function escucha() {
    var n = AP.nivel(), ronda = { ok: 0, hechos: 0 };
    function nueva() {
      var p = uno(PREG[n]), g = p.gen(), intentos = 0, r = el("div", { class: "ap-retro", "aria-live": "polite" });
      caja.textContent = "";
      caja.appendChild(el("p", { class: "ap-progreso suave", texto: "Pregunta " + (ronda.hechos + 1) + " de 5" }));
      caja.appendChild(lluvi());
      caja.appendChild(el("div", { class: "ap-lee" }, [el("p", { class: "ap-q", texto: p.q }), AP.botonVoz(p.q, "Escuchar la pregunta")]));
      var oir = function () { if (ctx()) { g.toca(ahora() + 0.15); golpeVisual(0.15); } };
      caja.appendChild(el("div", { class: "botones centro" }, [el("button", { type: "button", class: "boton", texto: "▶️ Escuchar el sonido", onclick: oir })]));
      caja.appendChild(el("div", { class: "cestas" }, p.o.map(function (o, i) {
        return el("button", { type: "button", class: "cesta", onclick: function () {
          if (AP.esperando(r)) return;
          intentos++;
          if (i === g.k) { if (intentos === 1) ronda.ok++; ronda.hechos++; AP.retro(r, AP.animo() + " " + o[1] + ".", true); this.classList.add("bien");
            AP.sigue(r, ronda.hechos >= 5, function () { if (ronda.hechos >= 5) AP.finRonda(caja, "musica:escucha-" + n, ronda.ok, 5, escucha, "¡Qué buen oído!"); else nueva(); }); }
          else { this.disabled = true; AP.retro(r, "Escúchalo otra vez con atención.", false); }
        } }, [el("span", { "aria-hidden": "true", texto: o[0] }), o[1]]);
      })));
      caja.appendChild(r);
      if (n === "preescolar") AP.hablar(p.q);
      setTimeout(function () { if (caja.contains(r)) oir(); }, n === "preescolar" ? 2200 : 600);
    }
    nueva();
  }

  /* ---------- 5. canciones con señas ---------- */
  var metro = null;
  function canciones(id) {
    var n = AP.nivel();
    paraMetro();
    caja.textContent = "";
    if (!id) {
      var propias = CANCIONES.filter(function (c) { return c.nivel === n; }), otras = CANCIONES.filter(function (c) { return c.nivel !== n; });
      var tarjeta = function (c) { return el("button", { type: "button", class: "seccion rosa mu-cancion-b", onclick: function () { canciones(c.id); } }, [el("span", { class: "emoji", "aria-hidden": "true", texto: c.emoji }), el("strong", { texto: c.titulo }), el("small", { texto: "Palabras con seña: " + (c.letra.join(" ").match(/\{/g) || []).length })]); };
      caja.appendChild(el("p", { class: "ap-q", texto: "Canta y haz la seña de las palabras marcadas con 🤟." }));
      caja.appendChild(el("div", { class: "rejilla" }, propias.map(tarjeta)));
      if (otras.length) caja.appendChild(el("details", { class: "ap-otros" }, [el("summary", { texto: "Canciones de otros niveles" }), el("div", { class: "rejilla" }, otras.map(tarjeta))]));
      return;
    }
    var c = CANCIONES.filter(function (x) { return x.id === id; })[0];
    caja.appendChild(el("div", { class: "fila" }, [el("button", { type: "button", class: "boton sec chico", texto: "← Canciones", onclick: function () { canciones(); } }), el("h3", { texto: c.emoji + " " + c.titulo })]));
    var versos = el("ol", { class: "mu-letra" });
    c.letra.forEach(function (l) {
      var li = el("li");
      l.split(/(\{[^}]+\})/).forEach(function (pz) {
        if (!pz) return;
        var m = pz.match(/^\{(.+)\}$/);
        if (!m) { li.appendChild(document.createTextNode(pz)); return; }
        var clave = m[1].toLowerCase().replace(/[¿?]/g, ""), u = SENAS[clave];
        li.appendChild(u ? el("a", { class: "mu-sena", href: u, target: "_blank", rel: "noopener", title: "Ver la seña de «" + m[1] + "»" }, ["🤟 ", m[1]]) : el("strong", { class: "mu-sena sin", texto: "🤟 " + m[1] }));
      });
      versos.appendChild(li);
    });
    caja.appendChild(lluvi());
    var bm = el("button", { type: "button", class: "boton", texto: "🥁 Ritmo de fondo" });
    bm.addEventListener("click", function () { if (metro) { paraMetro(); bm.textContent = "🥁 Ritmo de fondo"; } else { metronomo(c.bpm); bm.textContent = "⏹️ Parar ritmo"; } });
    var leer = el("button", { type: "button", class: "boton sec", texto: "🔊 Leer la letra", onclick: function () { leerVersos(c, versos); } });
    caja.appendChild(el("div", { class: "botones centro" }, [bm, "speechSynthesis" in window ? leer : null]));
    caja.appendChild(versos);
    caja.appendChild(el("p", { class: "suave", texto: "Toca una palabra con 🤟 para ver su seña en video. Las que no tienen enlace búscalas en la sección Manos que hablan." }));
    if (c.reto) caja.appendChild(el("p", { class: "tarjeta amarillo", texto: "✍️ " + c.reto }));
  }
  function metronomo(bpm) {
    if (!ctx()) return;
    var sig = ahora(), i = 0;
    metro = setInterval(function () {
      while (sig < ctx().currentTime + 0.12) { if (i % 2 === 0) INSTR.bombo(sig, 0.6); else INSTR.palmas(sig, 0.35); golpeVisual(sig - ctx().currentTime); sig += 60 / bpm; i++; }
    }, 25);
  }
  function paraMetro() { clearInterval(metro); metro = null; }
  function leerVersos(c, lista) {
    var i = 0;
    function sig() {
      lista.querySelectorAll("li").forEach(function (x, k) { x.classList.toggle("ahora", k === i); });
      if (i >= c.letra.length) return;
      var u = new SpeechSynthesisUtterance(c.letra[i].replace(/[{}]/g, "")); u.lang = "es-MX"; u.rate = 0.9;
      u.onend = function () { i++; sig(); };
      speechSynthesis.speak(u);
    }
    speechSynthesis.cancel(); sig();
  }

  /* ---------- pestañas ---------- */
  var actual = AP.pestanas("mu", function () { pinta(); });
  function pinta() {
    if (bucle) { clearInterval(bucle); bucle = null; }
    paraMetro();
    var s = actual();
    if (s === "crea") crea(); else if (s === "xilo") xilo(); else if (s === "escucha") escucha(); else if (s === "canciones") canciones(); else eco();
  }
  AP.alCambiarNivel(pinta);
  pinta();
})();

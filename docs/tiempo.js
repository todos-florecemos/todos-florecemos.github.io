/* Reloj y calendario: reloj de manecillas que se mueve con el dedo o con botones, calendario del mes y «Mi día». */
(function () {
  var caja = document.getElementById("tiempo");
  if (!caja || !window.AP) return;
  var el = AP.el, azar = AP.azar, uno = AP.uno, mezcla = AP.mezcla;
  var LSM = (window.AP_DATOS || {}).lsm || {};
  var DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  var MINS = { 5: "cinco", 10: "diez", 20: "veinte", 25: "veinticinco" };
  var HORAS = ["doce", "una", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce"];
  var POR_RONDA = 5, ronda = { ok: 0, hechos: 0 }, intentos = 0;
  var SVG = "http://www.w3.org/2000/svg";
  function s(tag, a, hijos) { var n = document.createElementNS(SVG, tag); Object.keys(a || {}).forEach(function (k) { n.setAttribute(k, a[k]); }); (hijos || []).forEach(function (h) { n.appendChild(h); }); return n; }
  function dos(n) { return String(n).padStart(2, "0"); }
  function h24(m) { m = ((m % 1440) + 1440) % 1440; return Math.floor(m / 60) + ":" + dos(m % 60); }
  function h12(m) { m = ((m % 1440) + 1440) % 1440; var h = Math.floor(m / 60) % 12 || 12; return h + ":" + dos(m % 60); }
  function enPalabras(m) {
    m = ((m % 720) + 720) % 720; var h = Math.floor(m / 60), mi = m % 60, hs = function (x) { x = x % 12; return (x === 1 ? "la " : "las ") + HORAS[x]; };
    if (mi === 0) return hs(h) + " en punto";
    if (mi === 15) return hs(h) + " y cuarto";
    if (mi === 30) return hs(h) + " y media";
    if (mi === 45) return "un cuarto para " + hs(h + 1);
    if (mi > 30) return (MINS[60 - mi] || (60 - mi)) + " para " + hs(h + 1);
    return hs(h) + " y " + (MINS[mi] || mi);
  }
  function momento(m) { m = ((m % 1440) + 1440) % 1440; return m < 720 ? (m < 360 ? "de la madrugada" : "de la mañana") : m < 1140 ? "de la tarde" : "de la noche"; }

  /* ---------- reloj ---------- */
  function reloj(m, opciones) {
    opciones = opciones || {};
    var svg = s("svg", { viewBox: "0 0 200 200", class: "ap-reloj", role: "img" });
    svg.appendChild(s("circle", { cx: 100, cy: 100, r: 94, fill: "#fff", stroke: "#8f66e0", "stroke-width": 6 }));
    for (var i = 0; i < 60; i++) {
      var a = i * Math.PI / 30, r1 = i % 5 ? 84 : 80;
      svg.appendChild(s("line", { x1: 100 + r1 * Math.sin(a), y1: 100 - r1 * Math.cos(a), x2: 100 + 88 * Math.sin(a), y2: 100 - 88 * Math.cos(a), stroke: i % 5 ? "#c9bde6" : "#6d6585", "stroke-width": i % 5 ? 1 : 2.5 }));
    }
    for (var h = 1; h <= 12; h++) {
      var b = h * Math.PI / 6, t = s("text", { x: 100 + 66 * Math.sin(b), y: 100 - 66 * Math.cos(b) + 6, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: "#3a3150" });
      t.textContent = h; svg.appendChild(t);
      if (opciones.minutos) { var t2 = s("text", { x: 100 + 102 * Math.sin(b), y: 100 - 102 * Math.cos(b) + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "#7a4fd6" }); t2.textContent = (h * 5) % 60 === 0 ? "00" : h * 5; svg.appendChild(t2); }
    }
    if (opciones.minutos) svg.setAttribute("viewBox", "-14 -14 228 228");
    var hh = s("line", { x1: 100, y1: 100, x2: 100, y2: 52, stroke: "#e0743a", "stroke-width": 8, "stroke-linecap": "round", class: "ap-mh" });
    var mm = s("line", { x1: 100, y1: 100, x2: 100, y2: 24, stroke: "#3a8fd1", "stroke-width": 5, "stroke-linecap": "round", class: "ap-mm" });
    svg.appendChild(hh); svg.appendChild(mm);
    svg.appendChild(s("circle", { cx: 100, cy: 100, r: 6, fill: "#3a3150" }));
    svg.poner = function (x) {
      x = ((x % 720) + 720) % 720;
      hh.setAttribute("transform", "rotate(" + (x / 2) + " 100 100)");
      mm.setAttribute("transform", "rotate(" + ((x % 60) * 6) + " 100 100)");
      svg.setAttribute("aria-label", "Reloj: " + enPalabras(x));
    };
    svg.poner(m);
    return svg;
  }
  function relojMovible(inicio, paso, con24, alCambiar) {
    var m = inicio, cont = el("div", { class: "ap-reloj-caja" }), r = reloj(m, { minutos: AP.nivel() !== "preescolar" });
    var lectura = el("p", { class: "ap-lectura", "aria-live": "polite" });
    function pon(x) { m = ((x % 1440) + 1440) % 1440; r.poner(m); lectura.textContent = con24 ? (m < 720 ? "☀️ a. m." : "🌙 p. m.") : ""; alCambiar && alCambiar(m); }
    var arrastrando = false;
    function angulo(e) {
      var b = r.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2;
      return (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360;
    }
    r.addEventListener("pointerdown", function (e) { arrastrando = true; r.setPointerCapture(e.pointerId); e.preventDefault(); mover(e); });
    r.addEventListener("pointermove", function (e) { if (arrastrando) { e.preventDefault(); mover(e); } });
    r.addEventListener("pointerup", function () { arrastrando = false; });
    function mover(e) {
      var a = angulo(e);
      if (paso >= 60) { var hora = Math.round(a / 30) % 12, base = m >= 720 ? 720 : 0; pon(base + hora * 60); return; }
      var mi = Math.round(a / 6 / paso) * paso % 60, actualMin = m % 60, h = Math.floor(m / 60);
      if (actualMin > 45 && mi < 15) h++; else if (actualMin < 15 && mi > 45) h--;
      pon(h * 60 + mi);
    }
    var bs = el("div", { class: "botones centro ap-reloj-bot" }, [
      el("button", { type: "button", class: "boton sec chico", texto: "⏪ −1 hora", onclick: function () { pon(m - 60); } }),
      paso < 60 ? el("button", { type: "button", class: "boton sec chico", texto: "◀ −" + paso + " min", onclick: function () { pon(m - paso); } }) : null,
      paso < 60 ? el("button", { type: "button", class: "boton sec chico", texto: "+" + paso + " min ▶", onclick: function () { pon(m + paso); } }) : null,
      el("button", { type: "button", class: "boton sec chico", texto: "+1 hora ⏩", onclick: function () { pon(m + 60); } }),
      con24 ? el("button", { type: "button", class: "boton sec chico", texto: "☀️/🌙 a. m. o p. m.", onclick: function () { pon(m + 720); } }) : null
    ]);
    cont.appendChild(r); cont.appendChild(lectura); cont.appendChild(bs);
    pon(m);
    cont.valor = function () { return m; };
    return cont;
  }

  /* ---------- retos del reloj ---------- */
  function retoReloj(n) {
    var t = ronda.hechos % 3;
    if (n === "preescolar") {
      if (t === 0) { var h = azar(1, 12); return { tipo: "poner", txt: "Pon el reloj a las " + h + " en punto.", voz: "Pon el reloj a " + enPalabras(h * 60), meta: h * 60, paso: 60, ini: (h + azar(2, 8)) % 12 * 60 }; }
      if (t === 1) { var h2 = azar(1, 12), ops = mezcla([h2].concat(mezcla([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].filter(function (x) { return x !== h2; })).slice(0, 2))); return { tipo: "leer", txt: "¿Qué hora marca el reloj?", m: h2 * 60, o: ops.map(function (x) { return x + " en punto"; }), ok: ops.indexOf(h2) }; }
      var M = uno([["☀️🥣", "¿Cuándo desayunamos?", 0], ["🌙🛏️", "¿Cuándo nos vamos a dormir?", 2], ["🌇🍲", "¿Cuándo comemos después de la escuela?", 1], ["☀️🏫", "¿Cuándo vamos a la escuela?", 0], ["🌙⭐", "¿Cuándo salen las estrellas?", 2]]);
      return { tipo: "elige", dibujo: M[0], txt: M[1], o: ["☀️ En la mañana", "🌇 En la tarde", "🌙 En la noche"], ok: M[2] };
    }
    if (n === "primaria") {
      var mins = uno([0, 15, 30, 45, 5, 10, 20, 25, 35, 40, 50, 55]), hh = azar(1, 12), meta = hh * 60 + mins;
      if (t === 0) return { tipo: "poner", txt: "Pon el reloj a " + enPalabras(meta) + ".", voz: "Pon el reloj a " + enPalabras(meta), meta: meta, paso: 5, ini: azar(1, 12) * 60 };
      if (t === 1) {
        var malas = mezcla([meta + 60, meta - 30, meta + 15, Math.floor(mins / 5) * 60 + (hh % 12) * 5]).filter(function (x) { return ((x - meta) % 720 + 720) % 720 !== 0; }).slice(0, 2);
        var o = mezcla([meta].concat(malas));
        return { tipo: "leer", txt: "¿Qué hora marca el reloj?", m: meta, o: o.map(function (x) { return h12(x) + " (" + enPalabras(x) + ")"; }), ok: o.indexOf(meta) };
      }
      var ini = azar(7, 11) * 60 + uno([0, 15, 30]), dur = uno([15, 30, 45, 60, 90]);
      var act = uno(["La clase de educación física", "El recreo", "La película", "La tarea", "El partido"]);
      return { tipo: "poner", txt: act + " empieza a " + enPalabras(ini) + " y dura " + (dur >= 60 ? (dur === 60 ? "una hora" : "una hora y media") : dur + " minutos") + ". ¿A qué hora termina? Ponlo en el reloj.", meta: ini + dur, paso: 5, ini: ini };
    }
    var t4 = ronda.hechos % 4;
    if (t4 === 0) { var m24 = azar(13, 23) * 60 + azar(0, 11) * 5; return { tipo: "poner", txt: "Pon el reloj a las " + h24(m24) + " (formato de 24 horas). Fíjate si es a. m. o p. m.", meta: m24, paso: 1, ini: 9 * 60, con24: true }; }
    if (t4 === 1) {
      var x = azar(13, 23) * 60 + azar(0, 59), op2 = mezcla([x, x - 720, x + 60, x - 120].map(function (v) { return ((v % 1440) + 1440) % 1440; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 3));
      if (op2.indexOf(x) < 0) op2[0] = x;
      return { tipo: "elige", txt: "¿Cómo se escribe " + h12(x) + " p. m. en formato de 24 horas?", o: op2.map(h24), ok: op2.indexOf(x) };
    }
    if (t4 === 2) {
      var ini2 = azar(14, 21) * 60 + azar(0, 11) * 5, dh = azar(1, 2), dm = azar(1, 11) * 5;
      return { tipo: "poner", txt: "La película empieza a las " + h24(ini2) + " y dura " + dh + " h " + dm + " min. ¿A qué hora termina?", meta: ini2 + dh * 60 + dm, paso: 1, ini: ini2, con24: true };
    }
    var Z = uno([["Cancún", 1], ["Hermosillo", -1], ["Tokio (Japón)", 15], ["Bogotá (Colombia)", 1], ["Honolulu (Hawái)", -4]]), base = azar(8, 20) * 60 + uno([0, 15, 30, 45]);
    return { tipo: "poner", txt: "En Zacatecas son las " + h24(base) + ". En " + Z[0] + " es " + Math.abs(Z[1]) + (Math.abs(Z[1]) === 1 ? " hora " : " horas ") + (Z[1] > 0 ? "más" : "menos") + ". ¿Qué hora es allá? Pon el reloj.", meta: base + Z[1] * 60, paso: 1, ini: base, con24: true };
  }

  /* ---------- calendario ---------- */
  var vista = new Date(); vista.setDate(1);
  function senia(p) { return LSM[p] ? el("a", { class: "ap-sena", href: LSM[p], target: "_blank", rel: "noopener", "aria-label": "Seña de " + p + " (video)", texto: "🤟" }) : null; }
  function calendario() {
    var hoy = new Date(), y = vista.getFullYear(), mes = vista.getMonth(), cont = el("div", { class: "ap-cal" });
    cont.appendChild(el("div", { class: "ap-cal-cab" }, [
      el("button", { type: "button", class: "boton sec chico", "aria-label": "Mes anterior", texto: "◀", onclick: function () { vista.setMonth(mes - 1); pintaCal(); } }),
      el("h3", {}, [MESES[mes][0].toUpperCase() + MESES[mes].slice(1) + " " + y + " ", senia(MESES[mes])]),
      el("button", { type: "button", class: "boton sec chico", "aria-label": "Mes siguiente", texto: "▶", onclick: function () { vista.setMonth(mes + 1); pintaCal(); } })
    ]));
    var tabla = el("table", { class: "ap-cal-tabla" }), cab = el("tr");
    [1, 2, 3, 4, 5, 6, 0].forEach(function (d) { cab.appendChild(el("th", { scope: "col", title: DIAS[d] }, [DIAS[d].slice(0, 2).toUpperCase(), el("br"), senia(DIAS[d])])); });
    tabla.appendChild(el("thead", {}, [cab]));
    var cuerpo = el("tbody"), fila = el("tr"), primero = (new Date(y, mes, 1).getDay() + 6) % 7, dias = new Date(y, mes + 1, 0).getDate();
    for (var i = 0; i < primero; i++) fila.appendChild(el("td"));
    for (var d = 1; d <= dias; d++) {
      var esHoy = d === hoy.getDate() && mes === hoy.getMonth() && y === hoy.getFullYear();
      fila.appendChild(el("td", { class: esHoy ? "hoy" : null, "aria-label": esHoy ? "hoy, " + d : null, texto: d }));
      if ((primero + d) % 7 === 0) { cuerpo.appendChild(fila); fila = el("tr"); }
    }
    if (fila.children.length) cuerpo.appendChild(fila);
    tabla.appendChild(cuerpo); cont.appendChild(tabla);
    cont.appendChild(el("p", { class: "suave centro", texto: "Hoy es " + DIAS[hoy.getDay()] + " " + hoy.getDate() + " de " + MESES[hoy.getMonth()] + " de " + hoy.getFullYear() + "." }));
    return cont;
  }
  function retoCal(n) {
    var hoy = new Date(), dh = hoy.getDay(), t = ronda.hechos % 4;
    function ops(correcta, todas) { var o = mezcla([correcta].concat(mezcla(todas.filter(function (x) { return x !== correcta; })).slice(0, 2))); return { o: o, ok: o.indexOf(correcta) }; }
    var r;
    if (n === "preescolar") {
      if (t % 2 === 0) { r = ops(DIAS[dh], DIAS); r.txt = "¿Qué día es hoy? Busca el día pintado en el calendario."; }
      else { var d0 = azar(0, 6); r = ops(DIAS[(d0 + 1) % 7], DIAS); r.txt = "¿Qué día viene después del " + DIAS[d0] + "?"; }
      return r;
    }
    if (n === "primaria") {
      if (t === 0) { var f = new Date(hoy); f.setDate(f.getDate() + 7); var c = f.getDate() + " de " + MESES[f.getMonth()]; var otros = [1, 6, 8, 14].map(function (k) { var g = new Date(hoy); g.setDate(g.getDate() + k); return g.getDate() + " de " + MESES[g.getMonth()]; }); r = ops(c, otros.concat([c])); r.txt = "Hoy es " + hoy.getDate() + " de " + MESES[hoy.getMonth()] + ". ¿Qué fecha será dentro de una semana?"; }
      else if (t === 1) { var mm = azar(0, 11), dd = new Date(2025, mm + 1, 0).getDate(); r = ops(String(dd) + " días", ["28 días", "30 días", "31 días", "29 días"]); r.txt = "¿Cuántos días tiene " + MESES[mm] + " (en un año que no es bisiesto)?"; }
      else if (t === 2) { var F = uno([["el Día de la Independencia (16 de septiembre)", 8], ["el Día de Muertos (2 de noviembre)", 10], ["el Día del Niño (30 de abril)", 3], ["Navidad (25 de diciembre)", 11], ["el Día de la Bandera (24 de febrero)", 1]]); r = ops(MESES[F[1]], MESES); r.txt = "¿En qué mes es " + F[0] + "?"; }
      else { var dia = azar(1, new Date(vista.getFullYear(), vista.getMonth() + 1, 0).getDate()); r = ops(DIAS[new Date(vista.getFullYear(), vista.getMonth(), dia).getDay()], DIAS); r.txt = "Mira el calendario de " + MESES[vista.getMonth()] + ". ¿Qué día de la semana es el " + dia + "?"; }
      return r;
    }
    if (t === 0) { var k = azar(20, 120), fut = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + k); r = ops(k + " días", [k - 1, k + 1, k + 7, k - 7].map(function (x) { return x + " días"; })); r.txt = "¿Cuántos días faltan del día de hoy al " + fut.getDate() + " de " + MESES[fut.getMonth()] + " de " + fut.getFullYear() + "?"; r.pista = "Cuenta los días que le quedan a este mes y súmale los de los meses que siguen."; }
    else if (t === 1) { var ya = hoy.getFullYear() + 1; r = ops(DIAS[new Date(ya, 0, 1).getDay()], DIAS); r.txt = "¿Qué día de la semana será el 1 de enero de " + ya + "? Usa las flechas del calendario."; }
    else if (t === 2) { var an = uno([2024, 2025, 2026, 2028, 2030, 2032, 2100, 2000]), bis = (an % 4 === 0 && an % 100 !== 0) || an % 400 === 0; r = ops(bis ? "Sí, febrero tiene 29 días" : "No, febrero tiene 28 días", ["Sí, febrero tiene 29 días", "No, febrero tiene 28 días"]); r.o = ["Sí, febrero tiene 29 días", "No, febrero tiene 28 días"]; r.ok = bis ? 0 : 1; r.txt = "¿El año " + an + " es bisiesto?"; r.pista = "Es bisiesto si se divide entre 4, salvo los que terminan en 00, que deben dividirse entre 400."; }
    else { var kk = uno([10, 15, 30, 50, 100, 200]); r = ops(DIAS[(dh + kk) % 7], DIAS); r.txt = "Hoy es " + DIAS[dh] + ". ¿Qué día de la semana será dentro de " + kk + " días?"; r.pista = "Cada 7 días se repite el mismo día. ¿Cuánto sobra al dividir " + kk + " entre 7?"; }
    return r;
  }

  /* ---------- mi día ---------- */
  function retoDia(n) {
    if (n === "preescolar") {
      var rutinas = [[["⏰", "Me despierto"], ["🪥", "Me lavo los dientes"], ["🥣", "Desayuno"], ["🎒", "Voy a la escuela"]],
        [["🛁", "Me baño"], ["👕", "Me pongo la piyama"], ["📖", "Leemos un cuento"], ["😴", "Me duermo"]],
        [["🧼", "Me lavo las manos"], ["🍽️", "Como"], ["🧽", "Recojo mi plato"], ["🧸", "Juego"]]];
      var l = uno(rutinas); return { txt: "Toca los dibujos en el orden en que pasan.", items: l.map(function (x) { return { e: x[0], t: x[1] }; }) };
    }
    if (n === "primaria") {
      var lp = [["⏰", "Despertar", 6 * 60 + 30], ["🏫", "Entrar a la escuela", 8 * 60], ["🥪", "Recreo", 10 * 60 + 30], ["🏠", "Salir de la escuela", 13 * 60], ["🍲", "Comer", 14 * 60 + 15], ["📚", "Hacer la tarea", 16 * 60 + 45], ["⚽", "Jugar", 18 * 60], ["😴", "Dormir", 21 * 60]];
      var sel = mezcla(lp).slice(0, 5).sort(function (a, b) { return a[2] - b[2]; });
      return { txt: "Mira la hora de cada reloj y ordena las actividades del día, de la mañana a la noche.", items: sel.map(function (x) { return { e: x[0], t: x[1], m: x[2] }; }), relojes: true };
    }
    var formas = [[17 * 60 + 45, ["17:45", "un cuarto para las seis de la tarde"]], [17 * 60 + 30, ["5:30 p. m.", "cinco y media de la tarde"]], [18 * 60, ["las 18 horas", "6:00 p. m."]],
      [16 * 60 + 50, ["10 para las cinco de la tarde", "16:50"]], [19 * 60 + 15, ["19:15", "siete y cuarto de la noche"]], [13 * 60 + 5, ["13:05", "una y cinco de la tarde"]], [20 * 60 + 40, ["20:40", "veinte para las nueve de la noche"]], [12 * 60 + 30, ["mediodía y media", "12:30"]]];
    var s5 = mezcla(formas).slice(0, 5).sort(function (a, b) { return a[0] - b[0]; });
    return { txt: "Las horas están escritas de distintas formas. Ordénalas de la más temprana a la más tarde.", items: s5.map(function (x) { return { e: "🕒", t: uno(x[1]), m: x[0] }; }) };
  }

  /* ---------- pantalla ---------- */
  var seccion = AP.pestanas("s", function () { ronda = { ok: 0, hechos: 0 }; nuevo(); });
  var reto, resp = null;
  function nuevo() {
    var n = AP.nivel(), sec = seccion();
    reto = sec === "calendario" ? retoCal(n) : sec === "dia" ? retoDia(n) : retoReloj(n);
    intentos = 0; pinta();
    if (n === "preescolar") AP.hablar(reto.voz || reto.txt);
  }
  function pinta() {
    caja.textContent = "";
    var sec = seccion(), r = el("div", { class: "ap-retro", "aria-live": "polite" });
    caja.appendChild(el("p", { class: "ap-progreso suave", texto: "Reto " + (ronda.hechos + 1) + " de " + POR_RONDA }));
    if (sec === "calendario") caja.appendChild(calendario());
    if (reto.dibujo) caja.appendChild(el("p", { class: "ap-dibujo", "aria-hidden": "true", texto: reto.dibujo }));
    caja.appendChild(el("div", { class: "ap-lee" }, [el("p", { class: "ap-q", texto: reto.txt }), AP.botonVoz(function () { return (reto.voz || reto.txt) + (reto.o ? ". " + reto.o.join(". ") : ""); }, "Escuchar")]));
    if (reto.pista) caja.appendChild(el("details", { class: "ap-pista-txt" }, [el("summary", { texto: "💡 Pista" }), el("p", { texto: reto.pista })]));
    if (reto.tipo === "poner") {
      resp = relojMovible(reto.ini || 0, reto.paso, reto.con24);
      caja.appendChild(resp);
      caja.appendChild(el("div", { class: "botones centro" }, [el("button", { type: "button", class: "boton", texto: "✅ Revisar", onclick: function () {
        var v = resp.valor(), bien = reto.con24 ? ((v - reto.meta) % 1440 + 1440) % 1440 === 0 : ((v - reto.meta) % 720 + 720) % 720 === 0;
        var mal = reto.con24 && ((v - reto.meta) % 720 + 720) % 720 === 0 ? "Las manecillas están bien, pero revisa si es a. m. o p. m." : "Tu reloj marca " + (reto.con24 ? h24(v) : enPalabras(v)) + ". Revisa la manecilla " + (Math.floor(v / 60) % 12 === Math.floor(((reto.meta % 720) + 720) % 720 / 60) ? "larga (minutos)." : "corta (horas).");
        termina(r, bien, bien ? (reto.con24 ? "Son las " + h24(reto.meta) + " " + momento(reto.meta) + "." : enPalabras(reto.meta) + ".") : mal);
      } })]));
    } else if (reto.tipo === "leer" || reto.o) {
      if (reto.tipo === "leer") caja.appendChild(el("div", { class: "ap-reloj-caja" }, [reloj(reto.m, { minutos: AP.nivel() !== "preescolar" })]));
      var bs = el("div", { class: "ap-opciones-r" });
      reto.o.forEach(function (o, i) {
        bs.appendChild(el("button", { type: "button", class: "ap-op", texto: o, onclick: function () {
          if (i === reto.ok) { this.classList.add("bien"); bs.querySelectorAll("button").forEach(function (b) { b.disabled = true; }); termina(r, true, o + "."); }
          else { this.classList.add("mal"); this.disabled = true; termina(r, false, AP.calma()); }
        } }));
      });
      caja.appendChild(bs);
    } else if (reto.items) {
      var orden = [], lista = el("ol", { class: "ap-orden" }), fichas = el("div", { class: "ap-fichas-orden" });
      mezcla(reto.items.map(function (x, i) { return i; })).forEach(function (i) {
        var it = reto.items[i], b = el("button", { type: "button", class: "ap-ficha-orden", onclick: function () {
          if (b.disabled) return;
          b.disabled = true; orden.push(i);
          lista.appendChild(el("li", {}, [el("span", { "aria-hidden": "true", texto: it.e }), " " + it.t]));
          if (orden.length === reto.items.length) {
            var bien = orden.every(function (x, k) { return x === k; });
            if (bien) termina(r, true, "Ese es el orden.");
            else { termina(r, false, "Hay alguno fuera de lugar. Vuelve a intentarlo."); setTimeout(function () { orden = []; lista.textContent = ""; fichas.querySelectorAll("button").forEach(function (x) { x.disabled = false; }); }, 1600); }
          }
        } }, [reto.relojes ? reloj(it.m) : el("span", { class: "ap-ficha-e", "aria-hidden": "true", texto: it.e }), reto.relojes ? el("small", { texto: (it.m < 720 ? "☀️ " : it.m < 1140 ? "🌇 " : "🌙 ") + momento(it.m) }) : null, el("span", { texto: it.t })]);
        fichas.appendChild(b);
      });
      caja.appendChild(fichas);
      caja.appendChild(el("p", { class: "suave", texto: "Tu orden:" }));
      caja.appendChild(lista);
      caja.appendChild(el("div", { class: "botones" }, [el("button", { type: "button", class: "boton sec chico", texto: "↩️ Empezar de nuevo", onclick: function () { orden = []; lista.textContent = ""; fichas.querySelectorAll("button").forEach(function (x) { x.disabled = false; }); } })]));
    }
    caja.appendChild(r);
    caja.appendChild(el("div", { class: "botones centro" }, [el("button", { type: "button", class: "boton sec", texto: "🔀 Otro reto", onclick: function () { if (AP.esperando(r)) adelante(); else nuevo(); } })]));
  }
  function pintaCal() { if (seccion() === "calendario") { var vieja = caja.querySelector(".ap-cal"); if (vieja) vieja.replaceWith(calendario()); } }
  function adelante() {
    if (ronda.hechos < POR_RONDA) return nuevo();
    var ok = ronda.ok; ronda = { ok: 0, hechos: 0 };
    AP.finRonda(caja, "tiempo:" + seccion() + "-" + AP.nivel(), ok, POR_RONDA, nuevo);
  }
  function termina(r, bien, msj) {
    if (AP.esperando(r)) return;
    intentos++;
    AP.retro(r, (bien ? AP.animo() + " " : "") + msj, bien);
    if (!bien) return;
    ronda.hechos++; if (intentos === 1) ronda.ok++;
    AP.sigue(r, ronda.hechos >= POR_RONDA, adelante);
  }
  AP.alCambiarNivel(function () { ronda = { ok: 0, hechos: 0 }; nuevo(); });
  nuevo();
})();

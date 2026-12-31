/* Jardín: lo que comparten todos los juegos (juegos.js, aprende.js, leo.js y lsm.js).
   Progreso e insignias (tf-progreso), nivel (tf-nivel) y la tarjeta de «¡Terminaste!».
   Así todos cuentan flores, estrellas, días e insignias con las mismas reglas. */
(function () {
  var CLAVE = "tf-progreso", NIV = ["preescolar", "primaria", "secundaria"];
  function leer(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function guardar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function hoy() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }

  // Las mismas reglas están en panel.js (insigniasHasta) y hogar.js (insigniasDe), que las calculan desde la nube.
  var INSIGNIAS = [
    { id: "primera", emoji: "🌱", nombre: "Primera flor", texto: "Terminaste tu primera actividad." },
    { id: "cinco", emoji: "🌷", nombre: "Jardín creciendo", texto: "Terminaste 5 actividades." },
    { id: "veinte", emoji: "🌳", nombre: "Gran jardín", texto: "Terminaste 20 actividades." },
    { id: "perfecto", emoji: "⭐", nombre: "Tres estrellas", texto: "Sacaste 3 estrellas en una actividad." },
    { id: "racha3", emoji: "🔥", nombre: "Tres días de juego", texto: "Jugaste en 3 días distintos." },
    { id: "familia", emoji: "🏡", nombre: "Equipo familiar", texto: "Hiciste una misión con tu familia." },
    { id: "explorador", emoji: "🧭", nombre: "Explorador", texto: "Probaste 5 tipos de juego distintos." },
    { id: "persistente", emoji: "💪", nombre: "No me rindo", texto: "Repetiste una actividad para mejorar." }
  ];

  function progreso() {
    var p = leer(CLAVE, null) || {};
    p.estrellas = p.estrellas || {}; p.hechas = p.hechas || []; p.dias = p.dias || []; p.insignias = p.insignias || {}; p.tipos = p.tipos || {};
    return p;
  }
  function estrellasDe(ok, tot) { var r = tot ? ok / tot : 1; return r >= 0.9 ? 3 : r >= 0.6 ? 2 : 1; }
  // Memoramas: las primeras vueltas son para conocer las cartas y no cuentan.
  function totalMemorama(pares, vueltas) { return Math.max(pares, vueltas - pares); }

  /* Guarda una actividad terminada. d = { id, tipo, modo, ok, tot, s? }. Devuelve { s, nuevas: [insignias], lleno, envio: promesa }. */
  function anotar(d) {
    var p = progreso(), nuevas = [], modo = /^(clase|familia|solo)$/.test(d.modo) ? d.modo : "solo";
    var s = d.s || estrellasDe(d.ok, d.tot), antes = p.estrellas[d.id] || 0;
    p.estrellas[d.id] = Math.max(antes, s);
    p.hechas.unshift({ a: d.id, m: modo, ok: d.ok, tot: d.tot, s: s, t: Date.now() });
    p.hechas = p.hechas.slice(0, 200);
    if (p.dias.indexOf(hoy()) < 0) p.dias.push(hoy());
    p.dias = p.dias.slice(-60);
    p.tipos[d.tipo || d.id.split(":")[0]] = 1;
    function gana(k) { if (!p.insignias[k]) { p.insignias[k] = Date.now(); nuevas.push(k); } }
    gana("primera");
    if (p.hechas.length >= 5) gana("cinco");
    if (p.hechas.length >= 20) gana("veinte");
    if (s === 3) gana("perfecto");
    if (p.dias.length >= 3) gana("racha3");
    if (d.tipo === "misiones") gana("familia");
    if (Object.keys(p.tipos).length >= 5) gana("explorador");
    if (antes && s > antes) gana("persistente");
    var cupo = guardar(CLAVE, p);
    var envio = null;
    if (window.TFNube) try { envio = TFNube.alumno.registrar({ a: d.id, m: modo, ok: d.ok, tot: d.tot, s: s }); } catch (e) {}
    return { s: s, nuevas: nuevas, lleno: !cupo, envio: envio };
  }
  // Letras y unidades de señas: dan su flor una sola vez, aunque se desmarquen y se vuelvan a marcar.
  function anotarUnaVez(d) {
    var p = progreso();
    if (p.estrellas[d.id] || p.hechas.some(function (h) { return h.a === d.id; })) return null;
    return anotar(d);
  }

  /* ---------- nivel: el mismo en todos los juegos ---------- */
  function nivel() { var n = leer("tf-nivel", "todos"); return NIV.indexOf(n) >= 0 ? n : "todos"; }
  function ponNivel(n) { guardar("tf-nivel", n); }

  /* ---------- tarjeta final ---------- */
  function el(tag, clase, texto, oculto) {
    var n = document.createElement(tag); if (clase) n.className = clase; if (texto != null) n.textContent = texto;
    if (oculto) n.setAttribute("aria-hidden", "true"); return n;
  }
  /* o = { r: lo que devolvió anotar, titulo, detalle, otraVez: función, salir: { href, texto, clic? }, sinEstrellas } */
  function tarjetaFin(o) {
    var s = o.r.s, fin = el("div", "fin tarjeta"), riego = el("div", "riego", null, true), img = el("img", "riego-lluvi");
    img.src = "mascota/lluvi-feliz.svg"; img.alt = ""; img.width = 90; img.height = 87; riego.appendChild(img);
    ["g1", "g2", "g3"].forEach(function (g) { riego.appendChild(el("span", "riego-gota " + g)); });
    riego.appendChild(el("span", "riego-flor", ["🌱", "🌷", "🌻", "🌸"][s])); fin.appendChild(riego);
    fin.appendChild(el("p", "suave riego-txt", "Lluvi regó una flor en tu jardín."));
    fin.appendChild(el("h2", "", o.titulo));
    if (!o.sinEstrellas) {
      var e = el("p", "fin-estrellas", "★★★".slice(0, s) + "☆☆☆".slice(s)); e.setAttribute("role", "img"); e.setAttribute("aria-label", s + " de 3 estrellas"); fin.appendChild(e);
    }
    if (o.detalle) fin.appendChild(el("p", "", o.detalle));
    if (!o.sinEstrellas && s < 3) fin.appendChild(el("p", "suave", "Si lo intentas otra vez, puedes ganar más estrellas."));
    o.r.nuevas.forEach(function (k) {
      var i = INSIGNIAS.find(function (x) { return x.id === k; }), p = el("p", "insignia-nueva");
      p.appendChild(el("span", "", i.emoji + " ", true)); p.appendChild(document.createTextNode("Nueva insignia: ")); p.appendChild(el("strong", "", i.nombre)); fin.appendChild(p);
    });
    var a = window.TFNube && TFNube.alumno.actual();
    if (a && o.r.envio) {
      // Solo se dice que la maestra ya lo ve cuando de verdad llegó.
      var aviso = el("p", "suave", "📶 Tu avance está guardado. Se le envía a tu maestra cuando haya señal."); fin.appendChild(aviso);
      o.r.envio.then(function (llego) { if (llego) aviso.textContent = "Tu maestra ya puede ver este avance."; }, function () {});
    }
    if (o.r.lleno) fin.appendChild(el("p", "tarjeta amarillo", "Este celular no tiene espacio y no pude guardar tu flor. Pide ayuda a un adulto para liberar espacio."));
    var bs = el("div", "botones centro"), otra = el("button", "boton", "🔁 Otra vez"), sal = el("a", "boton sec", o.salir.texto || "🎲 Elegir otro juego");
    otra.type = "button"; otra.addEventListener("click", o.otraVez); sal.href = o.salir.href; if (o.salir.clic) sal.addEventListener("click", o.salir.clic);
    bs.appendChild(otra); bs.appendChild(sal); fin.appendChild(bs);
    return fin;
  }

  window.TFJardin = { progreso: progreso, INSIGNIAS: INSIGNIAS, anotar: anotar, anotarUnaVez: anotarUnaVez, estrellasDe: estrellasDe,
    totalMemorama: totalMemorama, nivel: nivel, ponNivel: ponNivel, tarjetaFin: tarjetaFin, SIGUIENTE: "Siguiente →", TERMINAR: "Terminar 🌷" };
})();

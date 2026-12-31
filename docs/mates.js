/* Matemáticas con material virtual: bloques (y fichas algebraicas), regletas y la tiendita.
   Cada reto se arma tocando piezas de la paleta; tocar una pieza puesta la quita. Rondas de 5 retos. */
(function () {
  var caja = document.getElementById("mates");
  if (!caja || !window.AP) return;
  var el = AP.el, azar = AP.azar, uno = AP.uno;
  var POR_RONDA = 5, ronda = { ok: 0, hechos: 0 }, reto = null, piezas = [], intentos = 0, verCuenta = false, resuelto = false;
  var NUM = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez"];
  function dinero(v) { return "$" + (v % 1 ? v.toFixed(2) : v.toLocaleString("es-MX")); }

  /* ---------- bloques ---------- */
  var BLOQ = { 1: "cubito", 10: "barra", 100: "placa" };
  var FICHAS = [["x2", "x²", 1], ["x2", "−x²", -1], ["x", "x", 1], ["x", "−x", -1], ["1", "1", 1], ["1", "−1", -1]];
  function exprTexto(a, b, c) {
    var t = [];
    function term(k, v) { if (!k) return; var s = k < 0 ? "−" : (t.length ? "+" : ""); var m = Math.abs(k); t.push((t.length ? " " + s + " " : s) + (v ? (m === 1 ? "" : m) + v : m)); }
    term(a, "x²"); term(b, "x"); term(c, "");
    return t.join("") || "0";
  }
  function retoBloques(n) {
    if (n === "preescolar") { var k = azar(1, 10); return { txt: "Pon " + k + " cubitos.", voz: "Pon " + NUM[k] + " cubitos", meta: k, paleta: [1] }; }
    if (n === "primaria") {
      if (ronda.hechos % 3 === 2) { var a = azar(12, 68), b = azar(9, 31); return { txt: "Forma " + a + " + " + b + " con bloques. ¿Cuánto da?", voz: "Forma " + a + " más " + b, meta: a + b, paleta: [1, 10, 100], suma: [a, b] }; }
      var m = ronda.hechos < 2 ? azar(11, 99) : azar(101, 999);
      return { txt: "Forma el número " + m + ".", voz: "Forma el número " + m, meta: m, paleta: [1, 10, 100] };
    }
    var r;
    if (ronda.hechos % 2) {
      var p = azar(-3, 4) || 1, q = azar(-3, 4) || 2;
      r = { txt: "Representa el producto (x " + (p < 0 ? "− " + -p : "+ " + p) + ")(x " + (q < 0 ? "− " + -q : "+ " + q) + ") ya desarrollado.", meta: [1, p + q, p * q] };
      r.voz = "Representa el producto de los binomios ya desarrollado";
    } else {
      var A = azar(0, 2), B1 = azar(-4, 4), B2 = azar(-4, 4), C1 = azar(-5, 5), C2 = azar(-5, 5);
      var partes = [];
      if (A) partes.push(A === 1 ? "x²" : A + "x²");
      [[B1, "x"], [C1, ""], [B2, "x"], [C2, ""]].forEach(function (z) { if (!z[0]) return; var mm = Math.abs(z[0]); partes.push((z[0] < 0 ? "− " : (partes.length ? "+ " : "")) + (z[1] && mm === 1 ? "" : mm) + z[1]); });
      if (!partes.length) partes.push("x + 1"), B1 = 1, C1 = 1;
      r = { txt: "Simplifica con fichas: " + partes.join(" "), voz: "Simplifica la expresión con fichas", meta: [A, B1 + B2, C1 + C2] };
    }
    r.paleta = "fichas";
    return r;
  }
  function valorBloques() {
    if (reto.paleta === "fichas") { var c = { x2: 0, x: 0, 1: 0 }; piezas.forEach(function (p) { c[p.k] += p.s; }); return [c.x2, c.x, c[1]]; }
    return piezas.reduce(function (a, p) { return a + p.v; }, 0);
  }
  function pintaBloques(zona, pal) {
    if (reto.paleta === "fichas") {
      FICHAS.forEach(function (f) { pal.appendChild(el("button", { type: "button", class: "ap-pal ficha f-" + f[0] + (f[2] < 0 ? " neg" : ""), texto: "+ " + f[1], onclick: function () { piezas.push({ k: f[0], s: f[2], e: f[1] }); pinta(); } })); });
      pal.appendChild(el("button", { type: "button", class: "boton sec chico", texto: "✨ Quitar pares cero", onclick: function () {
        ["x2", "x", "1"].forEach(function (k) {
          var pos = piezas.filter(function (p) { return p.k === k && p.s > 0; }), neg = piezas.filter(function (p) { return p.k === k && p.s < 0; });
          var q = Math.min(pos.length, neg.length);
          pos.slice(0, q).concat(neg.slice(0, q)).forEach(function (p) { piezas.splice(piezas.indexOf(p), 1); });
        });
        pinta();
      } }));
      var grupos = el("div", { class: "ap-fichas" });
      piezas.forEach(function (p, i) { grupos.appendChild(el("button", { type: "button", class: "ficha f-" + p.k + (p.s < 0 ? " neg" : ""), "aria-label": "Quitar ficha " + p.e, texto: p.e, onclick: function () { piezas.splice(i, 1); pinta(); } })); });
      zona.appendChild(grupos);
      zona.appendChild(el("p", { class: "suave ap-nota", texto: "Una ficha positiva y una negativa del mismo tipo suman cero." }));
      return;
    }
    reto.paleta.forEach(function (v) { pal.appendChild(el("button", { type: "button", class: "ap-pal", onclick: function () { piezas.push({ v: v }); pinta(); } }, [el("span", { class: "bloque b" + v, "aria-hidden": "true" }), " + " + BLOQ[v] + (v > 1 ? " (" + v + ")" : "")])); });
    if (reto.paleta.length > 1) pal.appendChild(el("button", { type: "button", class: "boton sec chico", texto: "🔄 Cambiar 10 por 1", onclick: function () {
      [1, 10].forEach(function (v) { var l = piezas.filter(function (p) { return p.v === v; }); while (l.length >= 10) { l.splice(0, 10).forEach(function (p) { piezas.splice(piezas.indexOf(p), 1); }); piezas.push({ v: v * 10 }); } });
      pinta();
    } }));
    var cols = el("div", { class: "ap-columnas" });
    reto.paleta.slice().reverse().forEach(function (v) {
      var c = el("div", { class: "ap-col" }, [el("p", { class: "ap-col-t", texto: v === 100 ? "Centenas" : v === 10 ? "Decenas" : "Unidades" })]);
      var dentro = el("div", { class: "ap-col-piezas c" + v });
      piezas.forEach(function (p, i) { if (p.v === v) dentro.appendChild(el("button", { type: "button", class: "bloque b" + v, "aria-label": "Quitar " + BLOQ[v], onclick: function () { piezas.splice(i, 1); pinta(); } })); });
      c.appendChild(dentro); cols.appendChild(c);
    });
    if (reto.paleta.length === 1) cols.classList.add("una");
    zona.appendChild(cols);
  }

  /* ---------- regletas ---------- */
  var REG = { 1: ["blanca", "#f5f5f5"], 2: ["roja", "#e53935"], 3: ["verde claro", "#8bc34a"], 4: ["rosa", "#f48fb1"], 5: ["amarilla", "#fdd835"],
    6: ["verde oscuro", "#2e7d32"], 7: ["negra", "#37323e"], 8: ["café", "#8d6e63"], 9: ["azul", "#1e88e5"], 10: ["naranja", "#fb8c00"] };
  function retoRegletas(n) {
    if (n === "preescolar") { var L = azar(2, 10); return { txt: "Arma un tren del mismo largo que la barra.", voz: "Arma un tren del mismo largo que la barra", meta: L, max: 10 }; }
    if (n === "primaria") {
      var t = ronda.hechos % 3;
      if (t === 0) { var L2 = azar(5, 10); return { txt: "Arma el " + L2 + " con exactamente dos regletas.", voz: "Arma el " + L2 + " con exactamente dos regletas", meta: L2, max: 20, cuantas: 2 }; }
      if (t === 1) { var u = uno([2, 3, 4, 5]), veces = azar(2, Math.floor(20 / u)); return { txt: "Usa solo regletas " + REG[u][0] + "s (valen " + u + ") para llegar a " + u * veces + ". ¿Cuántas necesitas?", voz: "Usa solo regletas " + REG[u][0] + "s para llegar a " + u * veces, meta: u * veces, max: 20, solo: u, despues: veces + " × " + u + " = " + u * veces }; }
      var L3 = azar(11, 20); return { txt: "Arma un tren de " + L3 + ".", voz: "Arma un tren de " + L3, meta: L3, max: 20 };
    }
    var W = uno([6, 8, 10, 12]), dens = [2, 3, 4, 5, 6].filter(function (d) { return W % d === 0 && d !== W; }), d = uno(dens), num = azar(1, d - 1);
    if (ronda.hechos % 2) {
      var d2 = uno(dens.filter(function (x) { return x !== d; }).concat([d])), a = azar(1, d - 1), b = azar(1, d2 - 1);
      var Ls = W * a / d + W * b / d2;
      if (Ls <= W * 1.5) return { txt: "La barra gris vale 1 entero (mide " + W + "). Arma " + a + "/" + d + " + " + b + "/" + d2 + ".", voz: "Arma la suma de fracciones", meta: Ls, max: 18, entero: W, despues: a + "/" + d + " + " + b + "/" + d2 + " = " + Ls + "/" + W };
    }
    return { txt: "La barra gris vale 1 entero (mide " + W + "). Arma " + num + "/" + d + " usando regletas iguales de 1/" + d + ".", voz: "Arma " + num + " de " + d, meta: W * num / d, max: 18, entero: W, solo: W / d, despues: num + "/" + d + " = " + (W * num / d) + "/" + W };
  }
  function pintaRegletas(zona, pal) {
    var u = 100 / reto.max;
    Object.keys(REG).forEach(function (k) {
      k = +k; if (k > reto.max) return;
      pal.appendChild(el("button", { type: "button", class: "ap-pal regleta-b", "aria-label": "Poner regleta " + REG[k][0] + " de " + k, onclick: function () { piezas.push({ v: k }); pinta(); } },
        [el("span", { class: "regleta", style: "width:" + (k * 0.9) + "rem;background:" + REG[k][1] })].concat(AP.nivel() === "preescolar" ? [] : [" " + k])));
    });
    var pista = el("div", { class: "ap-pista" });
    if (reto.entero) pista.appendChild(el("div", { class: "ap-entero", style: "width:" + reto.entero * u + "%", texto: "1 entero" }));
    pista.appendChild(el("div", { class: "ap-meta", style: "width:" + reto.meta * u + "%", "aria-label": "Barra de " + reto.meta }));
    var tren = el("div", { class: "ap-tren" });
    piezas.forEach(function (p, i) { tren.appendChild(el("button", { type: "button", class: "regleta", style: "width:" + p.v * u + "%;background:" + REG[p.v][1], "aria-label": "Quitar regleta " + REG[p.v][0], onclick: function () { piezas.splice(i, 1); pinta(); } })); });
    pista.appendChild(tren);
    zona.appendChild(pista);
  }
  function revisaRegletas(suma) {
    if (suma !== reto.meta) return suma < reto.meta ? "Tu tren es más corto que la barra." : "Tu tren es más largo que la barra.";
    if (reto.cuantas && piezas.length !== reto.cuantas) return "Mide lo mismo, pero usa exactamente " + reto.cuantas + " regletas.";
    if (reto.solo && piezas.some(function (p) { return p.v !== reto.solo; })) return "Mide lo mismo, pero usa solo regletas " + REG[reto.solo][0] + "s.";
    return "";
  }

  /* ---------- tiendita ---------- */
  var DINERO = { 0.5: ["moneda", "50¢"], 1: ["moneda", "$1"], 2: ["moneda", "$2"], 5: ["moneda", "$5"], 10: ["moneda oro", "$10"], 20: ["billete b20", "$20"], 50: ["billete b50", "$50"], 100: ["billete b100", "$100"], 200: ["billete b200", "$200"], 500: ["billete b500", "$500"] };
  var COSAS = [["🍬", "un dulce"], ["🍌", "un plátano"], ["✏️", "un lápiz"], ["🧃", "un jugo"], ["🍪", "una galleta"], ["🎈", "un globo"], ["🧸", "un osito"], ["📒", "un cuaderno"], ["🫓", "una gordita"], ["🍞", "un pan de horno"], ["⚽", "un balón"], ["🎒", "una mochila"], ["🍦", "una nieve"], ["🖍️", "una caja de colores"]];
  function retoTienda(n) {
    var c0 = uno(COSAS), c = [c0[0], c0[1][0].toUpperCase() + c0[1].slice(1), c0[1]];
    if (n === "preescolar") { var p = azar(1, 10); return { txt: c[1] + " cuesta $" + p + ". Paga justo.", voz: c[1] + " cuesta " + NUM[p] + " pesos. Paga justo", meta: p, cosa: c[0], puntos: p, paleta: [1, 2, 5] }; }
    if (n === "primaria") {
      if (ronda.hechos % 2) { var pr = azar(11, 95), billete = pr < 50 ? 50 : 100; return { txt: "Alguien compra " + c[2] + " de $" + pr + " y paga con un billete de $" + billete + ". Dale su cambio.", voz: "Compra " + c[2] + " de " + pr + " pesos y paga con " + billete + ". Dale su cambio", meta: billete - pr, cosa: c[0], paleta: [1, 2, 5, 10, 20, 50] }; }
      var pr2 = azar(12, 199); return { txt: c[1] + " cuesta $" + pr2 + ". Paga justo.", voz: c[1] + " cuesta " + pr2 + " pesos. Paga justo", meta: pr2, cosa: c[0], paleta: [1, 2, 5, 10, 20, 50, 100] };
    }
    var pal = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500], t = ronda.hechos % 4, base, des;
    if (t === 0) { base = uno([120, 160, 240, 300, 480, 560, 640]); des = uno([10, 20, 25, 50]); return { txt: c[1] + " cuesta " + dinero(base) + " y tiene " + des + "% de descuento. Paga lo justo.", meta: base * (100 - des) / 100, cosa: c[0], paleta: pal, voz: "Calcula el descuento y paga lo justo" }; }
    if (t === 1) { base = uno([50, 75, 100, 150, 250, 300]); return { txt: c[1] + " cuesta " + dinero(base) + " más IVA (16%). ¿Cuánto pagas en total? Págalo.", meta: base * 1.16, cosa: c[0], paleta: pal, voz: "Suma el IVA y paga el total" }; }
    if (t === 2) { var g = azar(3, 6), pg = uno([16, 18, 22, 25]), ag = uno([14, 15, 18]), ten = 200; return { txt: "Compras " + g + " gorditas de $" + pg + " y un agua de $" + ag + ". Pagas con $" + ten + ". Dame el cambio.", meta: ten - (g * pg + ag), cosa: "🫓", paleta: pal, voz: "Calcula el cambio" }; }
    base = uno([90, 130, 170, 210]); des = 15;
    return { txt: "Unos tenis de " + dinero(base) + " tienen " + des + "% de descuento. Paga lo justo (usa monedas de 50¢ si hace falta).", meta: base * 0.85, cosa: "👟", paleta: pal, voz: "Calcula el quince por ciento de descuento y paga lo justo" };
  }
  function pintaTienda(zona, pal) {
    reto.paleta.forEach(function (v) { pal.appendChild(el("button", { type: "button", class: "ap-pal din", "aria-label": "Poner " + DINERO[v][1], onclick: function () { piezas.push({ v: v }); pinta(); } }, [el("span", { class: DINERO[v][0] + " v" + String(v).replace(".", ""), texto: DINERO[v][1] })])); });
    var mostrador = el("div", { class: "ap-mostrador" }, [el("span", { class: "ap-cosa", "aria-hidden": "true", texto: reto.cosa })]);
    if (reto.puntos) mostrador.appendChild(el("span", { class: "ap-puntos", "aria-hidden": "true", texto: "●".repeat(reto.puntos) }));
    zona.appendChild(mostrador);
    var mano = el("div", { class: "ap-mano" });
    piezas.slice().sort(function (a, b) { return b.v - a.v; }).forEach(function (p) {
      mano.appendChild(el("button", { type: "button", class: DINERO[p.v][0] + " v" + String(p.v).replace(".", ""), "aria-label": "Quitar " + DINERO[p.v][1], texto: DINERO[p.v][1], onclick: function () { piezas.splice(piezas.indexOf(p), 1); pinta(); } }));
    });
    if (!piezas.length) mano.appendChild(el("p", { class: "suave", texto: "Toca las monedas y billetes de abajo para ponerlos aquí." }));
    zona.appendChild(mano);
  }

  /* ---------- general ---------- */
  var actual = AP.pestanas("m", function () { ronda = { ok: 0, hechos: 0 }; nuevo(); });
  function nuevo() {
    resuelto = false;
    var n = AP.nivel(), h = actual();
    reto = h === "regletas" ? retoRegletas(n) : h === "tienda" ? retoTienda(n) : retoBloques(n);
    piezas = []; intentos = 0; verCuenta = false; pinta();
    if (n === "preescolar") AP.hablar(reto.voz || reto.txt);
  }
  function cuenta() {
    var v = actual() === "bloques" ? valorBloques() : piezas.reduce(function (a, p) { return a + p.v; }, 0);
    if (Array.isArray(v)) return exprTexto(v[0], v[1], v[2]);
    return actual() === "tienda" ? dinero(v) : String(v);
  }
  function pinta() {
    caja.textContent = "";
    var h = actual();
    caja.appendChild(el("p", { class: "ap-progreso suave", texto: "Reto " + (ronda.hechos + 1) + " de " + POR_RONDA }));
    caja.appendChild(el("div", { class: "ap-lee" }, [el("p", { class: "ap-q", texto: reto.txt }), AP.botonVoz(function () { return reto.voz || reto.txt; }, "Escuchar el reto")]));
    var zona = el("div", { class: "ap-trabajo " + h }), pal = el("div", { class: "ap-paleta" });
    if (h === "bloques") pintaBloques(zona, pal); else if (h === "regletas") pintaRegletas(zona, pal); else pintaTienda(zona, pal);
    caja.appendChild(zona);
    if (AP.nivel() !== "preescolar") caja.appendChild(el("p", { class: "ap-cuenta" }, [
      el("button", { type: "button", class: "boton sec chico", "aria-pressed": String(verCuenta), texto: verCuenta ? "🙈 Esconder cuánto llevo" : "👀 Ver cuánto llevo", onclick: function () { verCuenta = !verCuenta; pinta(); } }),
      verCuenta ? el("strong", { texto: " " + cuenta() }) : null]));
    caja.appendChild(pal);
    var r = el("div", { class: "ap-retro", "aria-live": "polite" });
    caja.appendChild(el("div", { class: "botones centro" }, [
      el("button", { type: "button", class: "boton", texto: "✅ Revisar", onclick: function () { revisar(r); } }),
      el("button", { type: "button", class: "boton sec", texto: "🧽 Quitar todo", onclick: function () { piezas = []; pinta(); } }),
      el("button", { type: "button", class: "boton sec", texto: "🔀 Otro reto", onclick: function () { if (resuelto) adelante(); else nuevo(); } })
    ]));
    caja.appendChild(r);
    if (resuelto) AP.sigue(r, ronda.hechos >= POR_RONDA, adelante);
  }
  // Después de acertar: el reto que sigue o el final de la ronda.
  function adelante() {
    if (ronda.hechos < POR_RONDA) return nuevo();
    var ok = ronda.ok; ronda = { ok: 0, hechos: 0 }; resuelto = false;
    AP.finRonda(caja, "mates:" + actual() + "-" + AP.nivel(), ok, POR_RONDA, nuevo, "¡Ronda de " + (actual() === "tienda" ? "la tiendita" : actual()) + " terminada!");
  }
  function revisar(r) {
    if (resuelto) return;
    var h = actual(), bien = false, msj = "";
    intentos++;
    if (h === "bloques") {
      var v = valorBloques();
      if (Array.isArray(v)) {
        bien = v[0] === reto.meta[0] && v[1] === reto.meta[1] && v[2] === reto.meta[2];
        msj = bien ? "Quedó " + exprTexto(v[0], v[1], v[2]) + "." : "Tienes " + exprTexto(v[0], v[1], v[2]) + ". Revisa cada tipo de ficha.";
      } else {
        bien = v === reto.meta;
        msj = bien ? (reto.suma ? reto.suma[0] + " + " + reto.suma[1] + " = " + v + "." : AP.nivel() === "preescolar" ? "¡Son " + NUM[v] + "!" : "Es el " + v + ".") :
          AP.nivel() === "preescolar" ? (v < reto.meta ? "Te faltan cubitos." : "Pusiste de más.") + " Cuenta otra vez con el dedo." : "Tienes " + v + ". " + (v < reto.meta ? "Te falta." : "Te pasaste.");
        var muchos = piezas.filter(function (p) { return p.v === 1; }).length >= 10 || piezas.filter(function (p) { return p.v === 10; }).length >= 10;
        if (bien && muchos) msj += " Tip: puedes cambiar 10 piezas por una más grande.";
      }
    } else if (h === "regletas") {
      var s = piezas.reduce(function (a, p) { return a + p.v; }, 0);
      msj = revisaRegletas(s); bien = !msj;
      if (bien) msj = reto.despues ? reto.despues + "." : piezas.length === 1 ? "La regleta " + REG[piezas[0].v][0] + " mide " + s + "." : "Tu tren mide " + s + ".";
    } else {
      var t = Math.round(piezas.reduce(function (a, p) { return a + p.v; }, 0) * 100) / 100, m = Math.round(reto.meta * 100) / 100;
      bien = t === m;
      msj = bien ? "Justo " + dinero(m) + "." : "Llevas " + dinero(t) + ". " + (t < m ? "Te falta dinero." : "Es demasiado.") + (AP.nivel() === "secundaria" && intentos > 1 ? " Pista: haz la cuenta en tu cuaderno primero." : "");
    }
    if (bien) {
      ronda.hechos++; if (intentos === 1) ronda.ok++;
      AP.retro(r, AP.animo() + " " + msj, true);
      resuelto = true; AP.sigue(r, ronda.hechos >= POR_RONDA, adelante);
    } else AP.retro(r, msj, false);
  }
  AP.alCambiarNivel(function () { ronda = { ok: 0, hechos: 0 }; nuevo(); });
  nuevo();
})();

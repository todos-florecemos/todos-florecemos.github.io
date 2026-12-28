/* Diario de logros: la familia anota avances. Se guarda solo en este celular (tf-diario). */
(function () {
  var raiz = document.getElementById("diario");
  if (!raiz) return;
  var CLAVE = "tf-diario";
  var AREAS = { comunica: ["🗣️", "Comunicación"], autonomia: ["🧦", "Autonomía"], emociones: ["💛", "Emociones"],
    escuela: ["📚", "Escuela"], convive: ["🤝", "Convivencia"], cuerpo: ["🏃", "Cuerpo y movimiento"] };
  var FESTEJO = ["⭐", "🎉", "💪", "🌷", "🏆", "😊"];
  function lee() { try { return JSON.parse(localStorage.getItem(CLAVE) || "[]"); } catch (e) { return []; } }
  // Devuelve false si el aparato ya no tiene espacio: así no se da por guardado algo que se perdió.
  function guarda(l) { try { localStorage.setItem(CLAVE, JSON.stringify(l)); return true; } catch (e) { return false; } }
  function el(tag, attrs, hijos) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "texto") n.textContent = attrs[k];
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== false && attrs[k] != null) n.setAttribute(k, attrs[k]);
    });
    (hijos || []).forEach(function (h) { if (h) n.appendChild(typeof h === "string" ? document.createTextNode(h) : h); });
    return n;
  }
  function hoy() { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function bonita(f) { return new Date(f + "T12:00:00").toLocaleDateString("es-MX", { weekday: "short", day: "numeric", month: "long" }); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var area = "comunica", festejo = "⭐";

  function pinta() {
    raiz.innerHTML = "";
    var fecha = el("input", { type: "date", id: "d-fecha", value: hoy(), max: hoy() });
    var txt = el("textarea", { id: "d-texto", rows: "3", maxlength: "400", placeholder: "Ej. Hoy pidió agua con palabras. / Se abrochó los zapatos solo. / Esperó su turno en el juego." });
    var areas = el("div", { class: "chips-filtro", role: "group", "aria-label": "Área" });
    Object.keys(AREAS).forEach(function (k) {
      areas.appendChild(el("button", { type: "button", "aria-pressed": String(k === area), onclick: function () {
        area = k; areas.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", "false"); }); this.setAttribute("aria-pressed", "true");
      } }, [AREAS[k][0] + " " + AREAS[k][1]]));
    });
    var fest = el("div", { class: "emojis-elige", role: "group", "aria-label": "Festejo" });
    FESTEJO.forEach(function (e) {
      fest.appendChild(el("button", { type: "button", "aria-pressed": String(e === festejo), "aria-label": e, onclick: function () {
        festejo = e; fest.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", "false"); }); this.setAttribute("aria-pressed", "true");
      } }, [e]));
    });
    raiz.appendChild(el("form", { class: "tarjeta formulario", onsubmit: function (ev) {
      ev.preventDefault();
      var x = txt.value.trim(); if (!x) { txt.focus(); return; }
      var l = lee(); l.push({ t: Date.now(), f: fecha.value || hoy(), a: area, x: x, e: festejo });
      if (!guarda(l)) { document.getElementById("d-ok").textContent = "No se guardó: este aparato ya no tiene espacio. Descargue su copia y borre algo antes de intentarlo otra vez."; return; }
      pinta(); var m = document.getElementById("d-ok"); if (m) m.textContent = "¡Guardado! " + festejo;
    } }, [
      el("h2", { texto: "✍️ Anotar un logro" }),
      el("label", { for: "d-texto", texto: "¿Qué logró?" }), txt,
      el("label", { texto: "¿De qué tipo?" }), areas,
      el("div", { class: "dos" }, [el("div", {}, [el("label", { for: "d-fecha", texto: "Fecha" }), fecha]), el("div", {}, [el("label", { texto: "Festejo" }), fest])]),
      el("button", { type: "submit", class: "boton" }, ["Guardar logro"]),
      el("p", { id: "d-ok", class: "retro ok", role: "status" })
    ]));
    var l = lee().sort(function (a, b) { return a.f < b.f ? 1 : a.f > b.f ? -1 : b.t - a.t; });
    var cuenta = {}; l.forEach(function (x) { cuenta[x.a] = (cuenta[x.a] || 0) + 1; });
    var resumen = el("div", { class: "tarjeta" }, [el("h2", { texto: "🌟 Sus logros (" + l.length + ")" })]);
    if (l.length) resumen.appendChild(el("p", {}, Object.keys(AREAS).filter(function (k) { return cuenta[k]; }).map(function (k) { return el("span", { class: "pastilla", texto: AREAS[k][0] + " " + AREAS[k][1] + ": " + cuenta[k] }); })));
    else resumen.appendChild(el("p", { class: "suave", texto: "Aquí van a aparecer los logros que anoten. Los pequeños también cuentan." }));
    var mes = "";
    l.forEach(function (x) {
      var m = x.f.slice(0, 7);
      if (m !== mes) { mes = m; resumen.appendChild(el("h3", { texto: new Date(x.f + "T12:00:00").toLocaleDateString("es-MX", { month: "long", year: "numeric" }) })); }
      var borrar = el("button", { type: "button", class: "boton sec chico", onclick: function () {
        if (this.dataset.seguro) { guarda(lee().filter(function (y) { return y.t !== x.t; })); pinta(); return; }
        this.dataset.seguro = "1"; this.textContent = "¿Seguro?";
      } }, ["Borrar"]);
      resumen.appendChild(el("div", { class: "logro" }, [el("span", { class: "logro-e", "aria-hidden": "true", texto: x.e || "⭐" }),
        el("div", {}, [el("strong", { texto: x.x }), el("small", { class: "suave", texto: bonita(x.f) + " · " + (AREAS[x.a] || ["", ""]).join(" ") })]), borrar]));
    });
    raiz.appendChild(resumen);
    if (l.length) {
      var nom = el("input", { type: "text", maxlength: "60", placeholder: "Nombre (no se guarda)", "aria-label": "Nombre para la hoja" });
      var per = el("select", { "aria-label": "Periodo" }, [["7", "Última semana"], ["31", "Último mes"], ["0", "Todos"]].map(function (o) { return el("option", { value: o[0], texto: o[1] }); }));
      raiz.appendChild(el("div", { class: "tarjeta formulario" }, [el("h2", { texto: "🎒 Llevar a la escuela" }),
        el("p", { texto: "Arma una hoja con sus logros para enseñársela a la maestra. Puedes imprimirla o guardarla en PDF y mandarla por mensaje." }),
        nom, per, el("button", { type: "button", class: "boton", onclick: function () { hoja(nom.value.trim(), parseInt(per.value, 10)); } }, ["Ver hoja"]),
        el("hr"), el("p", { class: "suave", texto: "Se guarda solo en este celular. Si cambias de celular o borras los datos del navegador, se pierde; descarga una copia de vez en cuando." }),
        el("div", { class: "botones" }, [
          el("button", { type: "button", class: "boton sec chico", onclick: function () {
            var a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(lee())], { type: "application/json" })), download: "diario-de-logros-" + hoy() + ".json" });
            document.body.appendChild(a); a.click(); a.remove();
          } }, ["💾 Descargar copia"]),
          el("label", { class: "boton sec chico", for: "d-sube", texto: "📂 Recuperar copia" }),
          el("input", { type: "file", id: "d-sube", accept: "application/json", hidden: "hidden", onchange: function () {
            var f = this.files[0]; if (!f) return;
            f.text().then(function (t) {
              var nuevos = JSON.parse(t), ya = {}; var l2 = lee(); l2.forEach(function (x) { ya[x.t] = 1; });
              nuevos.forEach(function (x) { if (x && x.t && x.x && !ya[x.t]) l2.push(x); }); guarda(l2); pinta();
            }).catch(function () { alert("Ese archivo no es una copia del diario."); });
          } })
        ])]));
    }
  }

  function hoja(nombre, dias) {
    var desde = dias ? new Date(Date.now() - dias * 864e5).toISOString().slice(0, 10) : "0000";
    var l = lee().filter(function (x) { return x.f >= desde; }).sort(function (a, b) { return a.f < b.f ? -1 : 1; });
    var v = window.open("", "_blank");
    if (!v) { alert("Permite las ventanas emergentes para ver la hoja."); return; }
    var filas = l.map(function (x) { return "<tr><td>" + esc(bonita(x.f)) + "</td><td>" + (AREAS[x.a] || [""])[0] + " " + esc((AREAS[x.a] || ["", ""])[1]) + "</td><td>" + esc(x.e || "⭐") + " " + esc(x.x) + "</td></tr>"; }).join("");
    v.document.write('<!DOCTYPE html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Diario de logros</title><style>' +
      "body{font-family:system-ui,sans-serif;color:#3a3150;max-width:760px;margin:0 auto;padding:18px}h1{margin:0;font-size:22px}.l{color:#8f66e0;font-weight:800}" +
      "table{width:100%;border-collapse:collapse;margin-top:12px}td,th{text-align:left;padding:6px;border-bottom:1px solid #eee;vertical-align:top}th{background:#f6f0ff}" +
      ".b{position:sticky;top:0;background:#fff;text-align:right;padding:6px 0}.b button{font:inherit;font-weight:700;background:#8f66e0;color:#fff;border:0;border-radius:999px;padding:8px 16px}" +
      ".n{margin-top:30px;border-top:1px solid #3a3150;width:45%;padding-top:4px;font-size:12px}@media print{.b{display:none}*{print-color-adjust:exact}}</style>" +
      '<div class="b"><button onclick="print()">🖨️ Imprimir o guardar en PDF</button></div><div class="l">🌷 Todos Florecemos</div><h1>Diario de logros' + (nombre ? " de " + esc(nombre) : "") + "</h1>" +
      "<p>" + l.length + " logros anotados por la familia" + (dias ? " en " + (dias === 7 ? "la última semana" : "el último mes") : "") + ".</p>" +
      "<table><tr><th>Fecha</th><th>Área</th><th>Logro</th></tr>" + filas + '</table><p class="n">Firma de mamá, papá o tutor</p></html>');
    v.document.close();
  }
  pinta();
})();

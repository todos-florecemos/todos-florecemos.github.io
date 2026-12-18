/* Panel de la maestra: «Mi portafolio». Evidencias, constancias y planeaciones guardadas para USICAMM,
   su evaluación o el Consejo Técnico. Todo vive en Firebase privado (solo la maestra y el administrador):
   privado/portafolio/<id> = { x: título, cat, f: "AAAA-MM-DD", d: descripción, r: reflexión, u: [usos],
   url, tipo: "pdf" | "img" | "", tam, t } y el archivo en privado-archivos/f-<id> = { d: dataURL }.
   window.TFPortafolio.montar(caja, store, docente), store = { lista, guardar, borrar, archivo }. */
(function () {
  "use strict";
  var CATS = {
    planeacion: "📝 Planeación",
    evidencia: "📸 Evidencia de clase",
    constancia: "📜 Constancia o curso",
    reconocimiento: "🏅 Reconocimiento",
    evaluacion: "📊 Evaluación o diagnóstico",
    proyecto: "🌱 Proyecto",
    otro: "📎 Otro"
  };
  var USOS = { usicamm: "🎓 USICAMM", evaluacion: "📋 Mi evaluación", cte: "👥 Consejo Técnico", cv: "💼 Currículum" };
  var PREGUNTAS = [
    "¿Qué hice y con quién?",
    "¿Qué barrera quería quitar o qué necesidad atendí?",
    "¿Qué funcionó y cómo lo sé?",
    "¿Qué cambiaría la próxima vez?"
  ];
  var MAX_PDF = 2.5 * 1024 * 1024;

  function el(tag, at, hijos) {
    var n = document.createElement(tag);
    Object.keys(at || {}).forEach(function (k) {
      var v = at[k];
      if (v == null || v === false) return;
      if (k === "texto") n.textContent = v;
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    });
    (hijos || []).forEach(function (h) { if (h != null && h !== false) n.appendChild(typeof h === "string" ? document.createTextNode(h) : h); });
    return n;
  }
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function hoy() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function fechaBonita(f) {
    if (!f) return "";
    var p = f.split("-");
    return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" });
  }
  function aviso(texto, mal) {
    var m = el("p", { class: "retro flotante " + (mal ? "mal" : "ok"), role: "status", texto: texto });
    document.body.appendChild(m); setTimeout(function () { m.remove(); }, 4000);
  }
  function reducir(f, max) {
    return new Promise(function (ok, mal) {
      var img = new Image(), u = URL.createObjectURL(f);
      img.onload = function () {
        var e = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * e); c.height = Math.round(img.height * e);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        var q = 0.85, d = c.toDataURL("image/jpeg", q);
        while (d.length > 900000 && q > 0.4) { q -= 0.1; d = c.toDataURL("image/jpeg", q); }
        ok(d);
      };
      img.onerror = function () { mal(new Error("imagen")); };
      img.src = u;
    });
  }
  function leerPDF(f) {
    return new Promise(function (ok, mal) {
      var r = new FileReader();
      r.onload = function () { ok(String(r.result)); };
      r.onerror = mal;
      r.readAsDataURL(f);
    });
  }
  function nombreArchivo(t, ext) { return (t || "evidencia").replace(/[^\p{L}\p{N} _-]/gu, "").trim().replace(/\s+/g, "-").toLowerCase() + "." + ext; }
  function dataABlob(d) {
    var partes = d.split(","), tipo = (partes[0].match(/data:([^;]+)/) || [])[1] || "application/octet-stream";
    var bin = atob(partes[1]), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: tipo });
  }

  function montar(caja, store, docente) {
    var items = {};
    var filtro = { cat: "", uso: "", q: "" };
    caja.innerHTML = "";
    caja.appendChild(el("p", { texto: "Junta aquí lo que muestra tu trabajo: planeaciones, fotos de evidencias, constancias de cursos y reconocimientos. Te sirve para USICAMM, para tu evaluación y para el Consejo Técnico. Solo tu cuenta lo ve." }));
    var resumen = el("div", { class: "porta-resumen" });
    var formCaja = el("div");
    var listaCaja = el("div");
    caja.appendChild(resumen);
    caja.appendChild(el("div", { class: "botones" }, [
      el("button", { type: "button", class: "boton", onclick: function () { formulario(null); } }, ["➕ Agregar al portafolio"]),
      el("button", { type: "button", class: "boton sec", onclick: imprimirDialogo }, ["🖨️ Imprimir mi portafolio"])
    ]));
    caja.appendChild(formCaja);
    caja.appendChild(listaCaja);
    listaCaja.appendChild(el("p", { class: "suave", texto: "Cargando…" }));
    store.lista().then(function (x) { items = x || {}; pinta(); }).catch(function () {
      listaCaja.innerHTML = ""; listaCaja.appendChild(el("p", { texto: "No se pudo cargar tu portafolio. Revisa tu conexión y recarga." }));
    });

    function ordenados() {
      return Object.keys(items).map(function (k) { var v = items[k]; v._k = k; return v; })
        .sort(function (a, b) { return (b.f || "").localeCompare(a.f || "") || b.t - a.t; });
    }

    function pintaResumen() {
      resumen.innerHTML = "";
      var todos = ordenados(), por = {};
      todos.forEach(function (x) { por[x.cat] = (por[x.cat] || 0) + 1; });
      resumen.appendChild(el("div", { class: "porta-total" }, [el("b", { texto: String(todos.length) }), todos.length === 1 ? "evidencia" : "evidencias"]));
      Object.keys(CATS).forEach(function (k) {
        if (por[k]) resumen.appendChild(el("button", { type: "button", class: "porta-chip" + (filtro.cat === k ? " activo" : ""), "aria-pressed": String(filtro.cat === k), onclick: function () {
          filtro.cat = filtro.cat === k ? "" : k; pinta();
        } }, [CATS[k] + " · " + por[k]]));
      });
    }

    function pinta() {
      pintaResumen();
      listaCaja.innerHTML = "";
      var todos = ordenados();
      if (!todos.length) {
        listaCaja.appendChild(el("div", { class: "tarjeta" }, [el("h2", { texto: "Tu portafolio está vacío" }),
          el("p", { texto: "Empieza por lo más reciente: la planeación de esta semana, la constancia de tu último curso o una foto de un trabajo del grupo (sin caras ni nombres de alumnos)." })]));
        return;
      }
      var buscar = el("input", { type: "search", placeholder: "Buscar en títulos y notas", "aria-label": "Buscar en el portafolio", value: filtro.q, oninput: function () { filtro.q = this.value.toLowerCase(); pintaLista(); } });
      var selUso = el("select", { "aria-label": "Para qué", onchange: function () { filtro.uso = this.value; pintaLista(); } },
        [el("option", { value: "", texto: "Para todo" })].concat(Object.keys(USOS).map(function (k) { return el("option", { value: k, selected: filtro.uso === k, texto: USOS[k] }); })));
      listaCaja.appendChild(el("div", { class: "fila filtros porta-filtros" }, [buscar, selUso]));
      var cont = el("div", { class: "porta-lista" });
      listaCaja.appendChild(cont);
      function pintaLista() {
        cont.innerHTML = "";
        var vistos = 0, anio = "";
        todos.forEach(function (x) {
          if (filtro.cat && x.cat !== filtro.cat) return;
          if (filtro.uso && (x.u || []).indexOf(filtro.uso) < 0) return;
          if (filtro.q && ((x.x || "") + " " + (x.d || "") + " " + (x.r || "")).toLowerCase().indexOf(filtro.q) < 0) return;
          var a = (x.f || "").slice(0, 4);
          if (a && a !== anio) { anio = a; cont.appendChild(el("h2", { class: "porta-anio", texto: a })); }
          cont.appendChild(tarjeta(x));
          vistos++;
        });
        if (!vistos) cont.appendChild(el("p", { texto: "Nada coincide con el filtro." }));
      }
      pintaLista();
    }

    function tarjeta(x) {
      var botones = [];
      if (x.tipo) {
        var b = el("button", { type: "button", class: "boton sec chico" }, [x.tipo === "img" ? "🖼️ Ver foto" : "⬇️ Descargar PDF"]);
        b.addEventListener("click", function () { abrirArchivo(x, b); });
        botones.push(b);
      }
      if (x.url) botones.push(el("a", { class: "boton sec chico", href: x.url, target: "_blank", rel: "noopener", texto: "🔗 Abrir enlace" }));
      botones.push(el("button", { type: "button", class: "boton sec chico", onclick: function () { formulario(x); } }, ["✏️ Editar"]));
      var borrar = el("button", { type: "button", class: "boton sec chico peligro" }, ["Borrar"]);
      borrar.addEventListener("click", function () {
        if (!borrar.dataset.seguro) { borrar.dataset.seguro = "1"; borrar.textContent = "Toca otra vez para borrar"; setTimeout(function () { delete borrar.dataset.seguro; borrar.textContent = "Borrar"; }, 3500); return; }
        store.borrar(x._k).then(function () { delete items[x._k]; pinta(); aviso("Borrado del portafolio."); }).catch(function () { aviso("No se pudo borrar. Revisa tu conexión.", true); });
      });
      botones.push(borrar);
      return el("article", { class: "tarjeta porta-item" }, [
        el("p", { class: "suave", texto: (CATS[x.cat] || CATS.otro) + " · " + fechaBonita(x.f) }),
        el("h3", { texto: x.x }),
        x.d ? el("p", { texto: x.d }) : null,
        x.r ? el("div", { class: "porta-reflexion" }, [el("strong", { texto: "💭 Lo que aprendí" }), el("p", { class: "pre", texto: x.r })]) : null,
        (x.u || []).length ? el("p", {}, (x.u || []).map(function (u) { return el("span", { class: "pastilla", texto: USOS[u] || u }); })) : null,
        el("div", { class: "botones" }, botones)
      ]);
    }

    function abrirArchivo(x, btn) {
      var antes = btn.textContent; btn.textContent = "Abriendo…"; btn.disabled = true;
      store.archivo(x._k).then(function (d) {
        if (!d) throw new Error("vacío");
        var url = URL.createObjectURL(dataABlob(d));
        if (x.tipo === "img") window.open(url, "_blank", "noopener");
        else {
          var a = el("a", { href: url, download: nombreArchivo(x.x, "pdf") });
          document.body.appendChild(a); a.click(); a.remove();
        }
        setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
        btn.textContent = antes; btn.disabled = false;
      }).catch(function () { btn.textContent = "No se pudo. Reintentar"; btn.disabled = false; });
    }

    function formulario(x) {
      var editar = !!x; x = x || {};
      formCaja.innerHTML = "";
      var titulo = el("input", { type: "text", maxlength: "120", value: x.x || "", placeholder: "Ej. Planeación de lectura por escalones, 2.º B" });
      var cat = el("select", {}, Object.keys(CATS).map(function (k) { return el("option", { value: k, selected: (x.cat || "evidencia") === k, texto: CATS[k] }); }));
      var fecha = el("input", { type: "date", value: x.f || hoy() });
      var desc = el("textarea", { rows: "2", maxlength: "600", placeholder: "Qué es, en dos renglones." }); desc.value = x.d || "";
      var refl = el("textarea", { rows: "4", maxlength: "1500", placeholder: PREGUNTAS.join(" ") }); refl.value = x.r || "";
      var usos = el("div", { class: "porta-usos" }, Object.keys(USOS).map(function (k) {
        return el("label", { class: "check" }, [el("input", { type: "checkbox", value: k, checked: (x.u || []).indexOf(k) >= 0 }), " " + USOS[k]]);
      }));
      var url = el("input", { type: "url", maxlength: "500", value: x.url || "", placeholder: "https://… (opcional: Drive, YouTube, Canva)" });
      var archivo = el("input", { type: "file", accept: "application/pdf,image/*" });
      var sinCaras = el("input", { type: "checkbox", id: "porta-sin-caras" });
      var estado = el("p", { class: "suave", role: "status" });
      var guardar = el("button", { type: "submit", class: "boton" }, [editar ? "Guardar cambios" : "Guardar en mi portafolio"]);
      var form = el("form", { class: "tarjeta formulario porta-form", onsubmit: function (ev) {
        ev.preventDefault();
        var t = titulo.value.trim(), f = archivo.files[0];
        if (!t) { aviso("Ponle un título.", true); titulo.focus(); return; }
        if (url.value.trim() && !/^https:\/\//.test(url.value.trim())) { aviso("El enlace debe empezar con https://", true); return; }
        if (f && f.type !== "application/pdf" && f.type.indexOf("image/") !== 0) { aviso("Solo se pueden guardar PDF o fotos.", true); return; }
        if (f && f.type === "application/pdf" && f.size > MAX_PDF) { aviso("El PDF pesa más de 2.5 MB. Redúcelo en ilovepdf.com o smallpdf.com y vuelve a intentar.", true); return; }
        if (f && !sinCaras.checked) { aviso("Confirma que el archivo no muestra caras ni nombres de alumnos.", true); sinCaras.focus(); return; }
        var id = x._k || "e" + Date.now().toString(36);
        var meta = { x: t, cat: cat.value, f: fecha.value || hoy(), d: desc.value.trim(), r: refl.value.trim(),
                     u: Array.prototype.map.call(usos.querySelectorAll("input:checked"), function (i) { return i.value; }),
                     url: url.value.trim(), tipo: x.tipo || "", tam: x.tam || 0, t: x.t || Date.now() };
        guardar.disabled = true; estado.textContent = "Guardando…";
        var prep = !f ? Promise.resolve(null) : f.type === "application/pdf" ? leerPDF(f) : reducir(f, 1600);
        prep.then(function (d) {
          if (d) { meta.tipo = f.type === "application/pdf" ? "pdf" : "img"; meta.tam = Math.round(d.length * 0.75); }
          return store.guardar(id, meta, d);
        }).then(function () {
          items[id] = meta; formCaja.innerHTML = ""; pinta(); aviso(editar ? "Cambios guardados." : "Guardado en tu portafolio.");
        }).catch(function () {
          guardar.disabled = false; estado.textContent = "";
          aviso("No se pudo guardar. Revisa tu conexión.", true);
        });
      } }, [
        el("h2", { texto: editar ? "✏️ Editar evidencia" : "➕ Nueva evidencia" }),
        el("label", { texto: "Título" }), titulo,
        el("div", { class: "dos" }, [el("div", {}, [el("label", { texto: "Tipo" }), cat]), el("div", {}, [el("label", { texto: "Fecha" }), fecha])]),
        el("label", { texto: "Descripción" }), desc,
        el("label", { texto: "Reflexión: lo que aprendí o logré" }), refl,
        el("details", { class: "porta-ayuda" }, [el("summary", { texto: "Preguntas para escribir la reflexión" }),
          el("ul", {}, PREGUNTAS.map(function (p) { return el("li", { texto: p }); })),
          el("p", { class: "suave", texto: "Escribe en primera persona y con un dato concreto: «De 8 alumnos que no contestaban, quedaron 3» dice más que «mejoró la participación»." })]),
        el("fieldset", {}, [el("legend", { texto: "¿Para qué te sirve?" }), usos]),
        el("label", { texto: "Enlace (opcional)" }), url,
        el("label", { texto: editar && x.tipo ? "Cambiar el archivo (si no eliges otro, se queda el que ya tiene)" : "Archivo: PDF de hasta 2.5 MB o una foto (opcional)" }), archivo,
        el("small", { class: "suave", texto: "Las fotos se achican solas. Para constancias, un PDF o una foto clara de la hoja." }),
        el("label", { class: "check", for: "porta-sin-caras" }, [sinCaras, " El archivo no muestra caras ni nombres de alumnos, ni datos de sus familias."]),
        el("div", { class: "botones" }, [guardar, el("button", { type: "button", class: "boton sec", onclick: function () { formCaja.innerHTML = ""; } }, ["Cancelar"])]),
        estado
      ]);
      formCaja.appendChild(form);
      titulo.focus();
      form.scrollIntoView({ block: "start" });
    }

    function imprimirDialogo() {
      var todos = ordenados();
      if (!todos.length) { aviso("Todavía no hay nada para imprimir.", true); return; }
      formCaja.innerHTML = "";
      var selUso = el("select", {}, [el("option", { value: "", texto: "Todo el portafolio" })].concat(Object.keys(USOS).map(function (k) { return el("option", { value: k, texto: "Solo lo marcado para " + USOS[k] }); })));
      var desde = el("input", { type: "date" }), hasta = el("input", { type: "date", value: hoy() });
      var fotos = el("input", { type: "checkbox", id: "porta-fotos", checked: true });
      var estado = el("p", { class: "suave", role: "status" });
      formCaja.appendChild(el("div", { class: "tarjeta formulario" }, [
        el("h2", { texto: "🖨️ Imprimir mi portafolio" }),
        el("p", { texto: "Sale una portada con tus datos, un índice por tipo y cada evidencia con su reflexión. Puedes guardarlo en PDF desde la ventana de impresión." }),
        el("label", { texto: "Qué incluir" }), selUso,
        el("div", { class: "dos" }, [el("div", {}, [el("label", { texto: "Desde" }), desde]), el("div", {}, [el("label", { texto: "Hasta" }), hasta])]),
        el("label", { class: "check", for: "porta-fotos" }, [fotos, " Incluir las fotos (tarda un poco más)"]),
        el("div", { class: "botones" }, [
          el("button", { type: "button", class: "boton", onclick: function () {
            var v = window.open("", "_blank");
            if (!v) { aviso("Permite las ventanas emergentes para imprimir.", true); return; }
            v.document.write("<p style='font-family:sans-serif'>Preparando tu portafolio…</p>");
            var sel = todos.filter(function (x) {
              return (!selUso.value || (x.u || []).indexOf(selUso.value) >= 0) && (!desde.value || (x.f || "") >= desde.value) && (!hasta.value || (x.f || "") <= hasta.value);
            }).sort(function (a, b) { return (a.f || "").localeCompare(b.f || ""); });
            if (!sel.length) { v.close(); aviso("Nada coincide con lo que elegiste.", true); return; }
            estado.textContent = "Preparando…";
            var conFotos = sel.filter(function (x) { return fotos.checked && x.tipo === "img"; });
            Promise.all(conFotos.map(function (x) { return store.archivo(x._k).then(function (d) { x._img = d; }).catch(function () {}); })).then(function () {
              estado.textContent = "";
              escribeHoja(v, sel, selUso.value);
            });
          } }, ["Ver e imprimir"]),
          el("button", { type: "button", class: "boton sec", onclick: function () { formCaja.innerHTML = ""; } }, ["Cancelar"])
        ]),
        estado
      ]));
    }

    function escribeHoja(v, sel, uso) {
      var h = [];
      h.push('<section class="portada"><div class="logo">🌷 Todos Florecemos</div><h1>Portafolio profesional</h1>' +
        "<p class='nombre'>" + esc(docente.nombre || "") + "</p><p>" + esc(docente.titulo || "") + (docente.lugar ? " · " + esc(docente.lugar) : "") + "</p>" +
        (uso ? "<p class='uso'>Selección para " + esc(USOS[uso].replace(/^\S+\s/, "")) + "</p>" : "") +
        "<p class='suave'>" + esc(fechaBonita(sel[0].f)) + " al " + esc(fechaBonita(sel[sel.length - 1].f)) + " · " + sel.length + (sel.length === 1 ? " evidencia" : " evidencias") + "</p></section>");
      h.push("<section class='indice'><h2>Índice</h2>");
      var n = 0;
      Object.keys(CATS).forEach(function (k) {
        var xs = sel.filter(function (x) { return (x.cat || "otro") === k; });
        if (!xs.length) return;
        h.push("<h3>" + esc(CATS[k]) + "</h3><ol start='" + (n + 1) + "'>" + xs.map(function (x) { x._n = ++n; return "<li>" + esc(x.x) + " <span class='suave'>(" + esc(fechaBonita(x.f)) + ")</span></li>"; }).join("") + "</ol>");
      });
      h.push("</section>");
      Object.keys(CATS).forEach(function (k) {
        sel.filter(function (x) { return (x.cat || "otro") === k; }).forEach(function (x) {
          h.push("<article><p class='suave'>" + x._n + ". " + esc(CATS[k]) + " · " + esc(fechaBonita(x.f)) + "</p><h2>" + esc(x.x) + "</h2>" +
            (x.d ? "<p>" + esc(x.d).replace(/\n/g, "<br>") + "</p>" : "") +
            (x._img ? "<img src='" + x._img + "' alt=''>" : x.tipo === "pdf" ? "<p class='suave'>📎 Documento en PDF guardado en el panel.</p>" : "") +
            (x.url ? "<p class='suave'>🔗 " + esc(x.url) + "</p>" : "") +
            (x.r ? "<div class='refl'><b>Lo que aprendí o logré</b><p>" + esc(x.r).replace(/\n/g, "<br>") + "</p></div>" : "") + "</article>");
        });
      });
      var css = "body{font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#3a3150;max-width:780px;margin:0 auto;padding:18px;font-size:14px}" +
        ".portada{text-align:center;padding:120px 0 60px;page-break-after:always}.portada h1{font-size:34px;margin:18px 0}.portada .nombre{font-size:22px;font-weight:800;margin:0}.logo{font-weight:800;color:#8f66e0;font-size:18px}.uso{font-weight:700;color:#6b48b8}" +
        ".indice{page-break-after:always}h2{color:#6b48b8;font-size:18px;margin:6px 0}h3{font-size:15px;margin:12px 0 4px}.suave{color:#7a7090;font-size:12px}" +
        "article{border-top:3px solid #e8dcff;padding:12px 0;page-break-inside:avoid}article img{max-width:100%;max-height:420px;display:block;margin:8px auto;border-radius:10px}" +
        ".refl{background:#f6f0ff;border-radius:12px;padding:8px 12px}.refl p{margin:4px 0 0}@media print{body{padding:0}}";
      v.document.open();
      v.document.write("<!DOCTYPE html><html lang='es'><head><meta charset='utf-8'><title>Portafolio profesional</title><style>" + css + "</style></head><body>" + h.join("") +
        "<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script></body></html>");
      v.document.close();
    }
  }

  window.TFPortafolio = { montar: montar, CATS: CATS, USOS: USOS };
})();

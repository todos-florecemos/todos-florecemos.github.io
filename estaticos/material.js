/* Material: oculta lo que la maestra escondió y agrega los PDF que ella subió desde su panel. */
(function () {
  var N = window.TFNube, lista = document.querySelector(".lista-material");
  if (!N || !lista || !(N.configurado || N.local)) return;
  function el(tag, attrs, hijos) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === "texto") n.textContent = attrs[k]; else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]); else n.setAttribute(k, attrs[k]); });
    (hijos || []).forEach(function (h) { if (h) n.appendChild(typeof h === "string" ? document.createTextNode(h) : h); });
    return n;
  }
  var NIV = { preescolar: "Preescolar", primaria: "Primaria", secundaria: "Secundaria", familias: "Familias", maestros: "Maestros", todos: "Todos" };
  function descarga(id, titulo, btn) {
    var antes = btn.textContent; btn.textContent = "Descargando…"; btn.disabled = true;
    N.material.archivo(id).then(function (a) {
      if (!a || !a.d) throw new Error("vacío");
      var bin = atob(a.d), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
      var link = el("a", { href: url, download: titulo.replace(/[^\p{L}\p{N} _-]/gu, "").trim().replace(/\s+/g, "-").toLowerCase() + ".pdf" });
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
      btn.textContent = antes; btn.disabled = false;
    }).catch(function () { btn.textContent = "No se pudo. Toca para reintentar"; btn.disabled = false; });
  }
  N.material.config().then(function (cfg) {
    var oc = cfg.ocultos || {};
    lista.querySelectorAll("[data-mat]").forEach(function (n) { if (oc[n.dataset.mat]) n.remove(); });
    var extra = cfg.extra || {};
    Object.keys(extra).sort(function (a, b) { return extra[b].t - extra[a].t; }).forEach(function (id) {
      var m = extra[id];
      if (m.oculto) return;
      var btn = el("button", { type: "button", class: "boton", onclick: function () { descarga(id, m.titulo, btn); } }, ["⬇️ Descargar PDF"]);
      lista.insertBefore(el("article", { class: "tarjeta material", id: id, "data-nivel": m.nivel || "todos" }, [
        el("span", { class: "material-hoja", "aria-hidden": "true", texto: "📄" }), el("div", { class: "material-txt" }, [
        el("div", { class: "etiquetas" }, [el("span", { class: "pastilla", texto: NIV[m.nivel] || m.nivel || "" }), el("span", { class: "pastilla", texto: m.materia || "" }), el("span", { class: "pastilla", texto: "Nuevo de la maestra" })]),
        el("h2", { texto: m.titulo }), m.descripcion ? el("p", { texto: m.descripcion }) : null, btn
      ])]), lista.firstChild);
    });
    var vacio = document.querySelector(".material-vacio");
    if (vacio && lista.children.length) vacio.remove();
    if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  }).catch(function () {});
})();

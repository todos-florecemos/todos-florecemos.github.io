/* Galería: fotos de trabajos que sube la maestra (con permiso de la familia y sin caras). */
(function () {
  var N = window.TFNube, cont = document.getElementById("galeria");
  if (!N || !cont) return;
  var NIV = { preescolar: "Preescolar", primaria: "Primaria", secundaria: "Secundaria", todos: "" };
  function vacio(t) { cont.innerHTML = ""; var p = document.createElement("p"); p.className = "tarjeta"; p.textContent = t; cont.appendChild(p); }
  if (!(N.configurado || N.local)) { vacio("La galería todavía no está conectada."); return; }
  N.galeria.lista().then(function (g) {
    var ids = Object.keys(g).sort(function (a, b) { return g[b].t - g[a].t; });
    if (!ids.length) { vacio("Pronto verás aquí los trabajos de tus compañeros. 🌷"); return; }
    cont.innerHTML = "";
    var vis = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        vis.unobserve(e.target);
        var img = e.target.querySelector("img");
        N.galeria.imagen(e.target.dataset.id).then(function (d) { if (d) img.src = d; });
      });
    }, { rootMargin: "300px" });
    ids.forEach(function (id) {
      var m = g[id], fig = document.createElement("figure");
      fig.className = "foto-trabajo"; fig.dataset.id = id;
      var img = document.createElement("img");
      img.alt = m.txt || "Trabajo de un alumno"; img.width = m.w || 800; img.height = m.h || 600; img.loading = "lazy";
      var cap = document.createElement("figcaption");
      cap.textContent = (m.txt || "") + (NIV[m.nivel] ? " · " + NIV[m.nivel] : "");
      fig.appendChild(img); fig.appendChild(cap); cont.appendChild(fig); vis.observe(fig);
    });
  }).catch(function () { vacio("No se pudo cargar la galería. Revisa tu internet."); });
})();

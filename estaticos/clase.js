/* Todos Florecemos: clase en vivo, lado del alumno.
   Solo hace algo si en este celular hay un código de alumno (tf-alumno) y la maestra empezó una clase
   para ese código (clase-ir/<C>, con hora de fin). Mientras dura la clase:
   - avisa a la maestra en qué página está el alumno y si tiene la ventana abierta (clase-estado/<C>);
   - obedece «ir a esta página», «mantener ahí» y «pon atención».
   El alumno siempre ve una etiqueta «En clase» arriba: nunca se le sigue sin que lo sepa.
   Fuera de la clase no se manda nada. No guarda nombres ni lo que escribe el alumno. */
(function () {
  var html = document.documentElement;
  var FB = window.TF_FIREBASE || window.TF_FB || null;
  var local = /[?&]local=1/.test(location.search);
  try { if (local) sessionStorage.setItem("tf-local", "1"); else local = sessionStorage.getItem("tf-local") === "1"; } catch (e) {}
  if (!local && !(FB && FB.databaseURL)) return;
  if (document.querySelector("#panel") || html.classList.contains("proyectando")) return;

  function alumno() { try { return JSON.parse(localStorage.getItem("tf-alumno") || "null"); } catch (e) { return null; } }
  var yo = alumno();
  if (!yo || !/^[A-Z0-9]{6}$/.test(yo.c || "")) return;
  var C = yo.c;

  var CLAVE_K = "tf-clase-k", CLAVE_AT = "tf-clase-at";
  function lee(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
  function pon(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* ---------- ¿Hay clase? (lectura ligera, sin cargar Firebase) ---------- */
  function leeOrden() {
    if (local) {
      try { var d = JSON.parse(localStorage.getItem("tf-local-db") || "{}"); return Promise.resolve(((d["clase-ir"] || {})[C]) || null); } catch (e) { return Promise.resolve(null); }
    }
    return fetch(FB.databaseURL.replace(/\/$/, "") + "/clase-ir/" + C + ".json", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  function vigente(o) { return !!(o && o.on && o.h && Date.now() < o.h); }

  /* ---------- Página actual ---------- */
  function archivo(u) { var a = String(u || "").split("#")[0].split("?")[0].split("/").pop(); return a || "index.html"; }
  function aqui() { return archivo(location.pathname) + (location.hash || ""); }
  function titulo() {
    var h = document.querySelector("main h1"), t = (h && h.textContent) || document.title || "";
    return t.split(" · ")[0].replace(/\s+/g, " ").trim().slice(0, 80);
  }
  // ¿Ya está donde pidió la maestra? Misma página y, si la orden trae #, que empiece igual.
  function coincide(u) {
    if (!u) return true;
    var p = aqui(), h = u.indexOf("#") >= 0 ? u.slice(u.indexOf("#")) : "";
    return archivo(u) === archivo(p) && (!h || (location.hash || "").indexOf(h) === 0);
  }

  /* ---------- Avisos en pantalla ---------- */
  var etiqueta = null;
  function ponEtiqueta() {
    if (etiqueta) return;
    etiqueta = document.createElement("div");
    etiqueta.className = "clase-etiqueta";
    etiqueta.setAttribute("role", "status");
    etiqueta.innerHTML = '<span aria-hidden="true">🏫</span> En clase: tu maestra ve en qué página estás';
    document.body.appendChild(etiqueta);
  }
  function quitaEtiqueta() { if (etiqueta) { etiqueta.remove(); etiqueta = null; } }
  function aviso(emoji, texto, grande) {
    var v = document.querySelector(".clase-aviso"); if (v) v.remove();
    var d = document.createElement("div");
    d.className = "clase-aviso" + (grande ? " grande" : "");
    d.setAttribute("role", "alert");
    var e = document.createElement("span"); e.className = "clase-aviso-emoji"; e.setAttribute("aria-hidden", "true"); e.textContent = emoji;
    var p = document.createElement("p"); p.textContent = texto;
    d.appendChild(e); d.appendChild(p);
    if (grande) {
      var b = document.createElement("button"); b.type = "button"; b.className = "boton"; b.textContent = "¡Ya estoy atento!";
      b.addEventListener("click", function () { d.remove(); });
      d.appendChild(b);
      setTimeout(function () { b.focus(); }, 50);
    }
    document.body.appendChild(d);
    if (!grande) setTimeout(function () { d.remove(); }, 2500);
    return d;
  }
  function decir(t) {
    try { if (!window.speechSynthesis) return; var u = new SpeechSynthesisUtterance(t); u.lang = "es-MX"; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
  }

  /* ---------- En vivo (con Firebase) ---------- */
  var activa = false, orden = null, parar = null, latido = null, N = null;
  function nube() {
    if (window.TFNube) return Promise.resolve(window.TFNube);
    return new Promise(function (ok, mal) {
      if (!window.TF_FIREBASE && FB) window.TF_FIREBASE = FB;
      var s = document.createElement("script");
      var propio = document.querySelector("script[data-nube]");
      s.src = (propio && propio.getAttribute("data-nube")) || "nube.js";
      s.onload = function () { window.TFNube ? ok(window.TFNube) : mal(new Error("sin nube")); };
      s.onerror = mal;
      document.head.appendChild(s);
    });
  }
  function reporta(extra) {
    if (!activa || !N) return;
    var d = { p: aqui().slice(0, 200), ti: titulo(), v: document.visibilityState !== "hidden", f: document.hasFocus(), t: Date.now() };
    if (extra) d.x = extra;
    N.clase.estado(C, d).catch(function () {});
  }
  function ir(u, ti) {
    aviso("🧭", "Tu maestra te lleva a: " + (ti || "otra página"));
    setTimeout(function () { location.href = u; }, 1300);
  }
  function atiende(o) {
    orden = o;
    if (!vigente(o)) { termina(); return; }
    if (o.at && String(o.at) !== lee(CLAVE_AT)) {
      pon(CLAVE_AT, String(o.at));
      if (Date.now() - o.at < 60000) { aviso("👀", "¡Mira a tu maestra!", true); decir("Mira a tu maestra"); }
    }
    if (!o.u) return;
    var nueva = o.k && String(o.k) !== lee(CLAVE_K);
    if (nueva) pon(CLAVE_K, String(o.k));
    if (nueva && !coincide(o.u)) { ir(o.u, o.ti); return; }
    // «Mantener ahí»: si se fue a otra página del sitio, lo regresa.
    if (o.f && archivo(o.u) !== archivo(aqui())) { ir(o.u, o.ti); }
  }
  function empieza() {
    if (activa) return;
    activa = true;
    ponEtiqueta();
    nube().then(function (n) {
      N = n;
      reporta();
      parar = N.clase.escuchar(C, atiende);
      latido = setInterval(function () { if (document.visibilityState !== "hidden") reporta(); }, 20000);
    }).catch(function () { activa = false; quitaEtiqueta(); });
  }
  function termina() {
    if (!activa) return;
    activa = false;
    if (parar) parar(); parar = null;
    clearInterval(latido); latido = null;
    quitaEtiqueta();
    if (N) N.clase.borrar(C).catch(function () {}); // si la maestra ya la terminó, ella ya lo borró
  }

  document.addEventListener("visibilitychange", function () { reporta(); });
  window.addEventListener("focus", function () { reporta(); });
  window.addEventListener("blur", function () { reporta(); });
  window.addEventListener("hashchange", function () {
    reporta();
    if (orden && orden.f && orden.u && archivo(orden.u) !== archivo(aqui())) ir(orden.u, orden.ti);
  });
  // Al cerrar o cambiar de página: «cambiando». Si no llega otra página, la maestra lo ve como «cerró».
  window.addEventListener("pagehide", function () { reporta("cambia"); });

  // Revisa si hay clase al abrir y cada 20 segundos (por si la maestra la empieza después).
  function revisa() {
    if (activa) { if (orden && !vigente(orden)) termina(); return; }
    if (document.visibilityState === "hidden") return;
    leeOrden().then(function (o) { if (vigente(o)) empieza(); });
  }
  revisa();
  setInterval(revisa, 20000);
  window.TFClase = { activa: function () { return activa; } };
})();

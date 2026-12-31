/* Todos Florecemos: conexión con Firebase Realtime Database.
   window.TF_FIREBASE trae la configuración (la pone build.py desde contenido/sitio.yaml).
   Con ?local=1 todo se guarda en este navegador, para probar sin Firebase.

   Rutas:
   - perfiles/<CÓDIGO>: lo que el celular del alumno necesita (emoji, nivel, juegos recomendados, ajustes, tareas).
     Se lee con el código. Nunca lleva nombre ni animales de contexto.
   - alumnos/<CÓDIGO>: ficha privada (contexto, nota, observaciones). Solo la maestra.
   - progreso/<CÓDIGO>/<id>: cada actividad terminada. El alumno escribe; la maestra lee todo y la familia lee con el código.
   - clase-ir/<CÓDIGO>: clase en vivo (inicio, hasta, orden para ir a una página). La maestra escribe; se lee con el código.
   - clase-estado/<CÓDIGO>: en qué página está el alumno y si la tiene abierta. Solo durante la clase; solo la maestra lee. */
window.TFNube = (function () {
  // ?local=1 queda prendido en esta pestaña (para probar el control de clase al cambiar de página).
  var local = /[?&]local=1/.test(location.search);
  try { if (local) sessionStorage.setItem("tf-local", "1"); else local = sessionStorage.getItem("tf-local") === "1"; } catch (e) {}
  var configurado = local || !!(window.TF_FIREBASE && window.TF_FIREBASE.apiKey);

  /* ---------- Modo local (pruebas) ---------- */
  var CLAVE_LOCAL = "tf-local-db";
  function lLee() { try { return JSON.parse(localStorage.getItem(CLAVE_LOCAL) || "{}"); } catch (e) { return {}; } }
  function lGuarda(d) { localStorage.setItem(CLAVE_LOCAL, JSON.stringify(d)); }
  function partes(ruta) { return ruta.split("/").filter(Boolean); }
  function lGet(ruta) {
    var n = lLee();
    partes(ruta).forEach(function (p) { n = n == null ? null : n[p]; });
    return n === undefined ? null : n;
  }
  function lSet(ruta, v) {
    var raiz = lLee(), n = raiz, ps = partes(ruta);
    ps.slice(0, -1).forEach(function (p) { if (typeof n[p] !== "object" || n[p] === null) n[p] = {}; n = n[p]; });
    if (v === null) delete n[ps[ps.length - 1]]; else n[ps[ps.length - 1]] = v;
    lGuarda(raiz);
  }
  var backLocal = {
    get: function (r) { return Promise.resolve(lGet(r)); },
    set: function (r, v) { lSet(r, v); return Promise.resolve(); },
    update: function (r, o) { Object.keys(o).forEach(function (k) { lSet(r + "/" + k, o[k]); }); return Promise.resolve(); },
    push: function (r, v) { var id = "L" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); lSet(r + "/" + id, v); return Promise.resolve(id); },
    remove: function (r) { lSet(r, null); return Promise.resolve(); }
  };

  /* ---------- Firebase ---------- */
  var base = null, anonimo = null;
  function cargar() {
    if (base) return base;
    base = new Promise(function (ok, mal) {
      if (!configurado || local) return mal(new Error("sin configuración"));
      var listo = function () {
        var F = window.RAFirebase, app = F.initializeApp(window.TF_FIREBASE), auth = F.getAuth(app);
        auth.authStateReady().then(function () { ok({ F: F, auth: auth, db: F.getDatabase(app) }); }).catch(mal);
      };
      if (window.RAFirebase) return listo();
      var sc = document.createElement("script");
      sc.src = "firebase.js"; sc.onload = listo; sc.onerror = function () { mal(new Error("sin conexión")); };
      document.head.appendChild(sc);
    });
    base.catch(function () { base = null; });
    return base;
  }
  // El alumno entra como anónimo; la maestra, con su cuenta de Google.
  function conectar() {
    if (anonimo) return anonimo;
    anonimo = cargar().then(function (B) {
      if (B.auth.currentUser) return B;
      return B.F.signInAnonymously(B.auth).then(function () { return B; });
    });
    anonimo.catch(function () { anonimo = null; });
    return anonimo;
  }
  var backFire = {
    // Con límite de tiempo: sin señal, Firebase se queda esperando y la página diría «Cargando…» para siempre.
    get: function (r) {
      return conTiempo(conectar().then(function (B) { return B.F.get(B.F.ref(B.db, r)).then(function (x) { return x.val(); }); }), espera(r));
    },
    set: function (r, v) { return conectar().then(function (B) { return B.F.set(B.F.ref(B.db, r), v); }); },
    update: function (r, o) { return conectar().then(function (B) { return B.F.update(B.F.ref(B.db, r), o); }); },
    push: function (r, v) { return conectar().then(function (B) { var p = B.F.push(B.F.ref(B.db, r)); return B.F.set(p, v).then(function () { return p.key; }); }); },
    remove: function (r) { return conectar().then(function (B) { return B.F.remove(B.F.ref(B.db, r)); }); }
  };
  var db = local ? backLocal : backFire;
  // Los archivos (PDF, imágenes) pesan más y necesitan más tiempo.
  function espera(ruta) { return /^(archivos|privado-archivos|galeria-img)\//.test(ruta) ? 90000 : 20000; }

  // Escuchar cambios en vivo. Devuelve una función para dejar de escuchar.
  function escuchar(ruta, fn) {
    if (local) {
      var antes = "\u0000";
      var mira = function () { var v = lGet(ruta), j = JSON.stringify(v); if (j !== antes) { antes = j; fn(v); } };
      var id = setInterval(mira, 1000); mira();
      window.addEventListener("storage", mira);
      return function () { clearInterval(id); window.removeEventListener("storage", mira); };
    }
    var parar = null, vivo = true;
    conectar().then(function (B) {
      if (!vivo) return;
      parar = B.F.onValue(B.F.ref(B.db, ruta), function (x) { fn(x.val()); }, function () {});
    }).catch(function () {});
    return function () { vivo = false; if (parar) parar(); };
  }

  function limpiaCodigo(c) { return String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6); }

  /* ---------- Alumno ---------- */
  var CLAVE_ALUMNO = "tf-alumno";
  // Nivel y ajustes que puso la maestra. El nivel se pone una vez (o si ella lo cambia); después el alumno puede elegir otro.
  function ponDeMaestra(p) {
    var a = alumno.actual(); if (!a) return;
    if (p.nivel && p.nivel !== a.nv) { a.nv = p.nivel; localStorage.setItem("tf-nivel", JSON.stringify(p.nivel)); }
    if (p.ajustes) a.aj = p.ajustes; else delete a.aj;
    localStorage.setItem(CLAVE_ALUMNO, JSON.stringify(a));
  }
  var alumno = {
    // Lo que está guardado en este celular: { c: código, e: emoji }
    actual: function () { try { return JSON.parse(localStorage.getItem(CLAVE_ALUMNO) || "null"); } catch (e) { return null; } },
    salir: function () { var a = alumno.actual(); localStorage.removeItem(CLAVE_ALUMNO); if (a) cambiaDueno(a.c, ""); },
    // mismo: solo si la persona confirmó que sigue siendo ella (su maestra le cambió el código).
    entrar: function (codigo, mismo) {
      var c = limpiaCodigo(codigo);
      if (c.length !== 6) return Promise.reject(new Error("formato"));
      if (!configurado) return Promise.reject(new Error("sin configuración"));
      return db.get("perfiles/" + c).then(function (p) {
        if (!p) throw new Error("no existe");
        var antes = alumno.actual();
        localStorage.setItem(CLAVE_ALUMNO, JSON.stringify({ c: c, e: p.e || "", aj: p.ajustes || undefined }));
        // Un código que ya no existe pudo cambiarlo la maestra o ser de otro alumno: sin confirmar, cada quien con su jardín.
        if (antes && antes.c !== c && antes.viejo && mismo) mueveDueno(antes.c, c);
        else if (!antes || antes.c !== c) cambiaDueno(antes ? antes.c : "", c);
        ponDeMaestra(p);
        return p;
      });
    },
    perfil: function () {
      var a = alumno.actual();
      if (!a || !configurado) return Promise.resolve(null);
      return db.get("perfiles/" + a.c).then(function (p) {
        // Mientras contestaba, otra persona pudo entrar con su código en este aparato: esta respuesta ya no es suya.
        var hoy = alumno.actual(); if (!hoy || hoy.c !== a.c) return null;
        if (!p !== !!a.viejo) { if (p) delete a.viejo; else a.viejo = 1; localStorage.setItem(CLAVE_ALUMNO, JSON.stringify(a)); }
        if (p) ponDeMaestra(p);
        a = alumno.actual() || a;
        if (p && p.e && p.e !== a.e) { a.e = p.e; localStorage.setItem(CLAVE_ALUMNO, JSON.stringify(a)); }
        return p;
      });
    },
    // El alumno elige su emoji solo si la maestra no le asignó uno.
    ponEmoji: function (e) {
      var a = alumno.actual();
      if (!a) return Promise.reject(new Error("sin alumno"));
      return db.set("perfiles/" + a.c + "/e", e).then(function () { a.e = e; localStorage.setItem(CLAVE_ALUMNO, JSON.stringify(a)); });
    },
    // Cada avance se guarda primero en el celular (tf-pendientes) y luego se sube.
    // Si no hay señal, se queda en la fila y se sube cuando vuelva el internet.
    registrar: function (d) {
      var a = alumno.actual();
      if (!a || !configurado) return Promise.resolve(false);
      d.t = Date.now();
      var fila = pendientes();
      fila.push({ c: a.c, k: "q" + d.t.toString(36) + Math.random().toString(36).slice(2, 6), d: d });
      guardaPendientes(fila);
      return subir();
    },
    pendientes: function () { return pendientes().length; },
    // «Necesito ayuda»: avisa a la maestra. Solo guarda el motivo elegido de una lista (sin texto libre).
    pideAyuda: function (motivo) {
      var a = alumno.actual();
      if (!a || !configurado) return Promise.reject(new Error("sin alumno"));
      return conTiempo(db.push("alertas/" + a.c, { t: Date.now(), m: motivo }), 10000);
    }
  };

  /* ---------- Varios niños en un mismo aparato ----------
     El jardín, las letras, las señas y el avatar viven en el celular. Al cambiar de código se guardan
     aparte (tf-guardado-<CÓDIGO>, o tf-guardado-sin para quien juega sin código) y se ponen los del otro,
     para que no se mezclen dos hermanos. */
  var PERSONALES = ["tf-progreso", "tf-ultimo", "tf-lsm", "tf-leo", "tf-aprende", "tf-elige", "tf-trazos", "tf-ciencia", "tf-sentir",
    "tf-avatar", "tf-mi-nombre", "tf-fichas-hechas", "tf-animo", "tf-nivel"];
  function caja(c) { return "tf-guardado-" + (c || "sin"); }
  function cambiaDueno(de, a) {
    var mio = {}, hay = false, otro = null;
    PERSONALES.forEach(function (k) { var v = localStorage.getItem(k); if (v != null) { mio[k] = v; hay = true; } });
    try { otro = JSON.parse(localStorage.getItem(caja(a)) || "null"); } catch (e) { otro = null; }
    // Primera vez con código y sin nada guardado: lo que jugó antes sin código es suyo.
    if (!de && a && !otro && !localStorage.getItem("tf-hay-codigos")) { try { localStorage.setItem("tf-hay-codigos", "1"); } catch (e) {} return; }
    if (de) { try { localStorage.setItem("tf-hay-codigos", "1"); } catch (e) {} }
    // Si no cabe la copia, no se toca nada: mejor mezclado que perdido.
    try { if (hay) localStorage.setItem(caja(de), JSON.stringify(mio)); else localStorage.removeItem(caja(de)); } catch (e) { return; }
    PERSONALES.forEach(function (k) { localStorage.removeItem(k); });
    if (otro) PERSONALES.forEach(function (k) { if (otro[k] != null) localStorage.setItem(k, otro[k]); });
    localStorage.removeItem(caja(a));
  }
  // Mismo alumno con código nuevo: lo que tiene puesto sigue puesto y sus avances sin subir van al código nuevo.
  function mueveDueno(de, a) {
    localStorage.removeItem(caja(a));
    guardaPendientes(pendientes().map(function (x) { if (x.c === de) x.c = a; return x; }));
    subir();
  }

  /* ---------- Control parental ---------- */
  // La familia escribe el código que le dio la maestra y lee el perfil público y las actividades terminadas.
  // progreso/<C> se puede leer con el código (como perfiles/<C>); no se puede listar a todos.
  var familia = {
    ver: function (codigo) {
      var c = limpiaCodigo(codigo);
      if (c.length !== 6) return Promise.reject(new Error("formato"));
      if (!configurado) return Promise.reject(new Error("sin configuración"));
      return conTiempo(db.get("perfiles/" + c), 12000).then(function (p) {
        if (!p) throw new Error("no existe");
        return conTiempo(db.get("progreso/" + c), 12000).then(function (r) { return { c: c, perfil: p, progreso: r || {} }; });
      });
    }
  };

  /* ---------- Clase en vivo (lado del alumno) ---------- */
  var clase = {
    escuchar: function (c, fn) { return escuchar("clase-ir/" + c, fn); },
    estado: function (c, d) { return conTiempo(db.set("clase-estado/" + c, d), 8000); },
    // Al terminar la clase el propio celular borra en qué página estaba.
    borrar: function (c) { return conTiempo(db.remove("clase-estado/" + c), 8000); }
  };

  var CLAVE_PEND = "tf-pendientes", subiendo = null;
  function pendientes() { try { return JSON.parse(localStorage.getItem(CLAVE_PEND) || "[]"); } catch (e) { return []; } }
  function guardaPendientes(f) { try { localStorage.setItem(CLAVE_PEND, JSON.stringify(f.slice(-300))); } catch (e) {} }
  function conTiempo(p, ms) { return Promise.race([p, new Promise(function (_, mal) { setTimeout(function () { mal(new Error("tiempo")); }, ms); })]); }
  function subir() {
    if (subiendo) return subiendo;
    if (!configurado || !pendientes().length || navigator.onLine === false) return Promise.resolve(false);
    var viejos = {}; // códigos que ya no existen: su avance se queda en la fila y no estorba a los demás
    subiendo = (function siguiente() {
      var x = pendientes().find(function (y) { return !viejos[y.c]; });
      if (!x) return Promise.resolve(!pendientes().length);
      return conTiempo(db.set("progreso/" + x.c + "/" + x.k, x.d), 10000).then(function () { return true; }, function (e) {
        // Permiso negado = ya estaba subido o el código ya no existe: se quita de la fila.
        if (!/permission|PERMISSION/.test(String(e && (e.code || e.message)))) throw e;
        // Si la maestra cambió el código, el avance espera al código nuevo en lugar de perderse.
        return db.get("perfiles/" + x.c).then(function (p) { if (!p) viejos[x.c] = 1; return true; });
      }).then(function () {
        if (!viejos[x.c]) guardaPendientes(pendientes().filter(function (y) { return y.k !== x.k; }));
        return siguiente();
      });
    })().catch(function () { return false; }).then(function (r) { subiendo = null; return r; });
    return subiendo;
  }
  window.addEventListener("online", function () { subir(); });
  setTimeout(subir, 1500);

  /* ---------- Maestra ---------- */
  var docente = {
    actual: function () {
      if (local) return Promise.resolve(sessionStorage.getItem("tf-docente-local") ? { correo: "prueba@local", uid: "local" } : null);
      return cargar().then(function (B) { var u = B.auth.currentUser; return u && !u.isAnonymous ? { correo: u.email, uid: u.uid } : null; });
    },
    google: function () {
      if (local) { sessionStorage.setItem("tf-docente-local", "1"); return Promise.resolve({ correo: "prueba@local", uid: "local" }); }
      return cargar().then(function (B) {
        anonimo = null;
        return B.F.signInWithPopup(B.auth, new B.F.GoogleAuthProvider()).then(function (c) { return { correo: c.user.email, uid: c.user.uid }; });
      });
    },
    salir: function () {
      if (local) { sessionStorage.removeItem("tf-docente-local"); return Promise.resolve(); }
      return cargar().then(function (B) { anonimo = null; return B.F.signOut(B.auth); });
    }
  };

  var panel = {
    alumnos: function () { return db.get("alumnos").then(function (x) { return x || {}; }); },
    perfiles: function () { return db.get("perfiles").then(function (x) { return x || {}; }); },
    progreso: function () { return db.get("progreso").then(function (x) { return x || {}; }); },
    // Crea o actualiza: privado va a alumnos/<C>, publico a perfiles/<C> (sin borrar tareas ni emoji).
    guardar: function (c, privado, publico) {
      return Promise.all([db.update("alumnos/" + c, privado), db.update("perfiles/" + c, publico)]);
    },
    // Borra todo lo que hay del alumno en la nube. Primero la clase y el perfil: sin perfil su celular ya no puede escribir nada.
    borrar: function (c) {
      return Promise.all([db.remove("clase-ir/" + c), db.remove("perfiles/" + c)]).then(function () {
        return Promise.all(["alumnos", "progreso", "alertas", "clase-estado"].map(function (r) { return db.remove(r + "/" + c); }));
      });
    },
    // Código nuevo para el mismo alumno (se perdió la tarjeta o lo supo alguien más). Copia todo y borra el código viejo.
    cambiarCodigo: function (viejo) {
      var RUTAS = ["alumnos", "progreso", "alertas", "perfiles"], nuevo = nuevoCodigo();
      return db.get("perfiles/" + nuevo).then(function (ya) {
        if (ya) return panel.cambiarCodigo(viejo);
        return Promise.all(RUTAS.map(function (r) { return db.get(r + "/" + viejo); })).then(function (v) {
          if (!v[0] && !v[3]) throw new Error("no existe");
          return Promise.all(RUTAS.map(function (r, i) { return v[i] == null ? null : db.set(r + "/" + nuevo, v[i]); }));
        }).then(function () { return panel.borrar(viejo); }).then(function () { return nuevo; });
      });
    },
    // extra: { ti: título, u: enlace } para las fichas de Material.
    asignar: function (c, id, modo, extra) { return db.set("perfiles/" + c + "/tareas/" + id.replace(/[.#$\[\]\/:]/g, "_"), Object.assign({ a: id, m: modo, t: Date.now() }, extra || {})); },
    quitarTarea: function (c, k) { return db.remove("perfiles/" + c + "/tareas/" + k); },
    observar: function (c, texto, tipo) { var o = { x: texto, t: Date.now() }; if (tipo) o.k = tipo; return db.push("alumnos/" + c + "/obs", o); },
    borrarObservacion: function (c, k) { return db.remove("alumnos/" + c + "/obs/" + k); },
    existe: function (c) { return db.get("perfiles/" + c).then(function (p) { return !!p; }); },
    // Metas: alumnos/<C>/metas/<k> = { x: texto, k: tipo, n: cantidad, t: desde, h: cumplida a mano }
    ponMeta: function (c, meta) { return db.push("alumnos/" + c + "/metas", meta); },
    // Evidencia de una meta: { v: sin | apoyo | solo, x?: qué se vio, t }
    evidenciaMeta: function (c, k, ev) { return db.push("alumnos/" + c + "/metas/" + k + "/ev", ev); },
    quitarEvidencia: function (c, k, e) { return db.remove("alumnos/" + c + "/metas/" + k + "/ev/" + e); },
    quitarMeta: function (c, k) { return db.remove("alumnos/" + c + "/metas/" + k); },
    // Plan de lectura: alumnos/<C>/lectura = { n: nivel actual, h: { <push>: { n, t, r?: [1-3 x 6], x?: nota } }, hechas: { <i>: t } }
    nivelLectura: function (c, reg) {
      return db.set("alumnos/" + c + "/lectura/n", reg.n).then(function () { return db.push("alumnos/" + c + "/lectura/h", reg); });
    },
    borrarRegistroLectura: function (c, k) { return db.remove("alumnos/" + c + "/lectura/h/" + k); },
    actividadLectura: function (c, i, hecha) { return db.set("alumnos/" + c + "/lectura/hechas/" + i, hecha ? Date.now() : null); },
    // Mensaje de la maestra para la familia (sale en Control parental): perfiles/<C>/fam = { x, t }.
    mensajeFamilia: function (c, x) { return db.set("perfiles/" + c + "/fam", x ? { x: String(x).slice(0, 500), t: Date.now() } : null); },
    marcarMeta: function (c, k, h) { return db.set("alumnos/" + c + "/metas/" + k + "/h", h || null); },
    // Juegos que crea la maestra: juegos/<id> = { tipo, titulo, nivel, emoji, lectura, preguntas, t }
    alertas: function () { return db.get("alertas").then(function (x) { return x || {}; }); },
    atenderAlerta: function (c, k, v) { return db.set("alertas/" + c + "/" + k + "/v", v ? Date.now() : null); },
    material: function () { return db.get("material").then(function (x) { return x || {}; }); },
    ocultarExtra: function (id, oculto) { return db.set("material/extra/" + id + "/oculto", oculto ? true : null); },
    ocultarMaterial: function (k, oculto) { return db.set("material/ocultos/" + k, oculto ? true : null); },
    subirMaterial: function (id, meta, datos64) {
      return db.set("archivos/" + id, { d: datos64 }).then(function () { return db.set("material/extra/" + id, meta); });
    },
    borrarMaterial: function (id) { return Promise.all([db.remove("archivos/" + id), db.remove("material/extra/" + id)]); },
    // Buzón de dudas: buzon/<k> = { t, tema, m, c, l: leído }
    buzon: function () { return db.get("buzon").then(function (x) { return x || {}; }); },
    marcarLeido: function (k, v) { return db.set("buzon/" + k + "/l", v ? true : null); },
    borrarBuzon: function (k) { return db.remove("buzon/" + k); },
    // Galería: galeria/<id> = { txt, nivel, t, w, h } (público) y galeria-img/<id> = { d: dataURL jpeg }
    subirFoto: function (id, meta, dataURL) {
      return db.set("galeria-img/" + id, { d: dataURL }).then(function () { return db.set("galeria/" + id, meta); });
    },
    borrarFoto: function (id) { return Promise.all([db.remove("galeria/" + id), db.remove("galeria-img/" + id)]); },
    // Material privado de la maestra: privado/<id> = { titulo, descripcion, tam, t } y privado-archivos/<id> = { d: base64 }. Solo ella lee.
    misArchivos: function () { return db.get("privado").then(function (x) { return x || {}; }); },
    subirPrivado: function (id, meta, datos64) {
      return db.set("privado-archivos/" + id, { d: datos64 }).then(function () { return db.set("privado/" + id, meta); });
    },
    archivoPrivado: function (id) { return db.get("privado-archivos/" + id); },
    borrarPrivado: function (id) { return Promise.all([db.remove("privado-archivos/" + id), db.remove("privado/" + id)]); },
    // Análisis del contexto: privado/contexto/<ciclo> (solo ella), fotos de evidencia en privado-archivos/<id>.
    contexto: function () { return db.get("privado/contexto").then(function (x) { return x || {}; }); },
    guardarContexto: function (c, d) { return db.set("privado/contexto/" + c, d); },
    fotoEvidencia: function (id, dataURL) { return db.set("privado-archivos/" + id, { d: dataURL }); },
    verFotoEvidencia: function (id) { return db.get("privado-archivos/" + id).then(function (x) { return x && x.d; }); },
    borrarFotoEvidencia: function (id) { return db.remove("privado-archivos/" + id); },
    // Portafolio profesional: privado/portafolio/<id> (solo la maestra) y archivo en privado-archivos/f-<id> = { d: dataURL }.
    portafolio: function () { return db.get("privado/portafolio").then(function (x) { return x || {}; }); },
    guardarEvidencia: function (id, meta, dataURL) {
      var p = dataURL ? db.set("privado-archivos/f-" + id, { d: dataURL }) : Promise.resolve();
      return p.then(function () { return db.set("privado/portafolio/" + id, meta); });
    },
    archivoEvidencia: function (id) { return db.get("privado-archivos/f-" + id).then(function (x) { return x && x.d; }); },
    borrarEvidencia: function (id) { return Promise.all([db.remove("privado-archivos/f-" + id), db.remove("privado/portafolio/" + id)]); },
    // Semáforo de seguimiento: alumnos/<C>/sem = { v: verde|amarillo|rojo, x: motivo, t } e historial en alumnos/<C>/semh/<push>.
    ponSemaforo: function (c, s) { return db.set("alumnos/" + c + "/sem", s).then(function () { return db.push("alumnos/" + c + "/semh", s); }); },
    // Examen USICAMM: lista en privado/usicamm/guias/<id>, avance en privado/usicamm/avance/<id>,
    // contenido de la guía (JSON en texto) en privado-archivos/g-<id>. Solo la maestra y el administrador.
    examenGuias: function () { return db.get("privado/usicamm/guias").then(function (x) { return x || {}; }); },
    examenGuia: function (id) { return db.get("privado-archivos/g-" + id).then(function (x) { return x && x.d; }); },
    examenAgregar: function (id, meta, texto) { return db.set("privado-archivos/g-" + id, { d: texto }).then(function () { return db.set("privado/usicamm/guias/" + id, meta); }); },
    examenBorrar: function (id) { return Promise.all([db.remove("privado-archivos/g-" + id), db.remove("privado/usicamm/guias/" + id), db.remove("privado/usicamm/avance/" + id)]); },
    examenAvance: function (id) { return db.get("privado/usicamm/avance/" + id); },
    examenGuardarAvance: function (id, av) { return db.set("privado/usicamm/avance/" + id, av); },
    // Encuestas anónimas: encuestas-contexto/<id> = {c: ciclo, p: docentes|familias, a: abierta, t} (lectura pública)
    // y resp-contexto/<id>/<k> = {r, t} (escribe cualquiera mientras esté abierta; solo ella lee).
    encuestas: function () { return db.get("encuestas-contexto").then(function (x) { return x || {}; }); },
    respuestasEncuestas: function () { return db.get("resp-contexto").then(function (x) { return x || {}; }); },
    crearEncuesta: function (id, cfg) { return db.set("encuestas-contexto/" + id, cfg); },
    abrirEncuesta: function (id, a) { return db.set("encuestas-contexto/" + id + "/a", !!a); },
    borrarEncuesta: function (id) { return db.remove("resp-contexto/" + id).then(function () { return db.remove("encuestas-contexto/" + id); }); },
    // Clase en vivo: clase-ir/<C> = { on: inicio, h: hasta, u?: página, ti?: título, k?: id de la orden, f?: mantener ahí, at?: id de «pon atención» }
    // y clase-estado/<C> = { p: página, ti: título, v: ventana visible, f: ventana al frente, x?: "cambia", t }.
    clases: function () { return db.get("clase-ir").then(function (x) { return x || {}; }); },
    escucharClase: function (fn) { return escuchar("clase-estado", function (x) { fn(x || {}); }); },
    iniciarClase: function (cs, cfg) { return Promise.all(cs.map(function (c) { return db.set("clase-ir/" + c, Object.assign({}, cfg)); })); },
    ordenClase: function (cs, orden) { return Promise.all(cs.map(function (c) { return db.update("clase-ir/" + c, orden); })); },
    // Primero se quita la orden (así el celular ya no puede escribir) y luego se borra dónde estaba.
    terminarClase: function (cs) { return Promise.all(cs.map(function (c) { return db.remove("clase-ir/" + c).then(function () { return db.remove("clase-estado/" + c); }); })); },
    // Clases que se acabaron solas (nadie tocó «Terminar clase»): se borra su rastro.
    limpiarClases: function () {
      return Promise.all([db.get("clase-ir"), db.get("clase-estado")]).then(function (v) {
        var ir = v[0] || {}, est = v[1] || {}, cs = {};
        Object.keys(ir).forEach(function (c) { if (!ir[c] || !(ir[c].h > Date.now())) cs[c] = 1; });
        Object.keys(est).forEach(function (c) { if (!ir[c]) cs[c] = 1; });
        return panel.terminarClase(Object.keys(cs));
      });
    },
    guardarJuego: function (id, j) { return db.set("juegos/" + id, j); },
    borrarJuego: function (id) { return db.remove("juegos/" + id); }
  };

  /* ---------- Material subido por la maestra (lectura pública, sin iniciar sesión) ---------- */
  function lecturaPublica(ruta) {
    if (local) return backLocal.get(ruta);
    return conTiempo(cargar().then(function (B) { return B.F.get(B.F.ref(B.db, ruta)).then(function (x) { return x.val(); }); }), espera(ruta));
  }
  var materialPublico = {
    config: function () { return lecturaPublica("material").then(function (x) { return x || {}; }); },
    archivo: function (id) { return lecturaPublica("archivos/" + id); }
  };

  var galeria = {
    lista: function () { return lecturaPublica("galeria").then(function (x) { return x || {}; }); },
    imagen: function (id) { return lecturaPublica("galeria-img/" + id).then(function (x) { return x && x.d; }); }
  };
  // Las familias escriben sin iniciar sesión (sesión anónima); solo la maestra puede leer.
  var buzon = {
    enviar: function (d) {
      var o = { t: Date.now(), tema: String(d.tema || "otro").slice(0, 20), m: String(d.m || "").slice(0, 800) };
      if (d.c) o.c = String(d.c).slice(0, 80);
      return conTiempo(db.push("buzon", o), 10000);
    }
  };

  var encuesta = {
    config: function (id) { return lecturaPublica("encuestas-contexto/" + id); },
    responder: function (id, r) { return conTiempo(db.push("resp-contexto/" + id, { r: String(r).replace(/[^0-5]/g, "").slice(0, 30), t: Date.now() }), 10000); }
  };

  /* ---------- Juegos de la maestra (lectura pública, sin iniciar sesión) ---------- */
  var CLAVE_JUEGOS = "tf-juegos-maestra";
  var juegos = {
    guardados: function () { try { return JSON.parse(localStorage.getItem(CLAVE_JUEGOS) || "{}"); } catch (e) { return {}; } },
    cargar: function () {
      var lee = local ? backLocal.get("juegos") : cargar().then(function (B) { return B.F.get(B.F.ref(B.db, "juegos")).then(function (x) { return x.val(); }); });
      return lee.then(function (j) {
        j = j || {};
        try { localStorage.setItem(CLAVE_JUEGOS, JSON.stringify(j)); } catch (e) {}
        return j;
      });
    }
  };

  // Código de 6 letras y números, sin los que se confunden (0/O, 1/I/L).
  function nuevoCodigo() {
    var A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", s = "";
    var r = new Uint32Array(6); (window.crypto || window.msCrypto).getRandomValues(r);
    for (var i = 0; i < 6; i++) s += A[r[i] % A.length];
    return s;
  }

  return { local: local, configurado: configurado, clase: clase, familia: familia, juegos: juegos, material: materialPublico, galeria: galeria, buzon: buzon, encuesta: encuesta, alumno: alumno, docente: docente, panel: panel, nuevoCodigo: nuevoCodigo, limpiaCodigo: limpiaCodigo };
})();

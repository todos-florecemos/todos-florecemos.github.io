/* Recorre los flujos delicados con alumnos inventados y sin internet (modo ?local=1, todo en el navegador):
   entrar con código, hermanos en un mismo aparato, cambio de código, metas, borrado completo, clase en vivo,
   modo proyectar, tablero, agenda, «¿Quién eres?», buzón, filtros de material,
   buscador, compartir, «Sigue donde te quedaste», página no encontrada,
   todos los juegos de principio a fin (una sola flor por partida) y «Volver» según la puerta de donde se vino.
   Preparación y servidor: ver accesibilidad.js. Uso: node herramientas/revisar/flujos.js [hermanos panel codigoViejo clase proyectar tablero roles buscar privado juegos rondas menus] */
const { chromium } = require("playwright");
const U = "http://localhost:8123/";
let bien = 0, mal = 0;
const ok = (n, x) => { if (x) bien++; else { mal++; console.log("✗", n); } };

(async () => {
  const nav = await chromium.launch();
  async function ctx(opc = {}, datos = {}) {
    const c = await nav.newContext({ viewport: { width: 390, height: 780 }, serviceWorkers: "block", reducedMotion: "reduce", ...opc });
    await c.route((u) => u.hostname !== "localhost", (r) => r.abort());
    c.setDefaultTimeout(9000);
    const p = await c.newPage();
    p.on("pageerror", (e) => { mal++; console.log("✗ error en", p.url(), e.message); });
    await p.goto(U + "404-nada");
    await p.evaluate((d) => { localStorage.setItem("tf-app-aviso", "1"); localStorage.setItem("tf-perfil", '["alumno","familia","maestra"]'); Object.entries(d).forEach(([k, v]) => v === null ? localStorage.removeItem(k) : localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v))); }, datos);
    p.lee = (k) => p.evaluate((k) => JSON.parse(localStorage.getItem(k) || "null"), k);
    return p;
  }
  const T = Date.now(), reg = (a, s) => ({ a, m: "solo", ok: 1, tot: 1, s, t: T });
  const db = () => ({
    alumnos: { ANAAAA: { grupo: "1A", nota: "nota-secreta", ctx: [], gus: [], t: T }, LUISSS: { grupo: "1A", ctx: [], gus: [], t: T } },
    perfiles: { ANAAAA: { nivel: "primaria", e: "⭐" }, LUISSS: { nivel: "primaria", e: "🌈" } },
    progreso: { ANAAAA: { r1: reg("trivia:x", 2) } }, alertas: { ANAAAA: { k: { t: T, m: "triste" } } },
    "clase-ir": { ANAAAA: { on: T - 9e6, h: T - 1e6 } }, "clase-estado": { ANAAAA: { p: "juegos.html", v: true, t: T - 1e6 } },
    buzon: { a: { t: T, tema: "otro", m: "duda", c: "anaaaa" }, b: { t: T, tema: "otro", m: "otra", c: "" } }
  });

  async function hermanos() {
    const p = await ctx({}, { "tf-local-db": db(), "tf-progreso": { estrellas: { a: 3 }, hechas: [reg("trivia:sin", 3)], dias: [], insignias: {} } });
    await p.goto(U + "actividades.html?local=1");
    const entra = (c) => p.evaluate((c) => TFNube.alumno.entrar(c), c), flores = async () => ((await p.lee("tf-progreso")) || { hechas: [] }).hechas.map((x) => x.a).join();
    const juega = (a) => p.evaluate(([a]) => { const g = JSON.parse(localStorage.getItem("tf-progreso") || '{"hechas":[]}'); g.hechas.unshift({ a }); localStorage.setItem("tf-progreso", JSON.stringify(g)); }, [a]);
    await entra("ANAAAA"); ok("lo jugado sin código pasa al primero que entra", (await flores()) === "trivia:sin");
    await juega("ana"); await entra("LUISSS"); ok("el hermano empieza con su jardín limpio", (await flores()) === "");
    await juega("luis"); await entra("ANAAAA"); ok("Ana recupera su jardín", (await flores()) === "ana,trivia:sin");
    await entra("LUISSS"); ok("Luis recupera el suyo", (await flores()) === "luis");
    await p.evaluate(() => TFNube.alumno.salir()); ok("al salir no queda el jardín de nadie", (await flores()) === "");
  }
  async function panel() {
    const p = await ctx({}, { "tf-local-db": db(), "tf-nombres": { ANAAAA: "Nombre inventado" } });
    await p.addInitScript(() => sessionStorage.setItem("tf-docente-local", "1"));
    await p.goto(U + "panel.html?local=1#alumno/ANAAAA"); await p.waitForSelector("#meta-base", { state: "attached" });
    let d = await p.lee("tf-local-db");
    ok("una clase vencida se limpia al abrir el panel", !Object.keys(d["clase-ir"] || {}).length && !Object.keys(d["clase-estado"] || {}).length);
    await p.fill('[aria-label="Meta"]', "Pedir agua"); await p.selectOption('[aria-label="Cómo se mide"]', "manual");
    await p.fill("#meta-base", "Señala el vaso"); await p.fill("#meta-apoyos", "Tablero"); await p.click("text=Agregar meta");
    await p.waitForSelector(".meta-seg"); await p.click(".meta-seg summary");
    await p.fill('[aria-label="Qué viste"]', "Tocó agua en el tablero"); await p.click("text=Guardar evidencia"); await p.waitForSelector(".meta-logro:has-text('Lo hace con apoyo')");
    const m = Object.values((await p.lee("tf-local-db")).alumnos.ANAAAA.metas)[0];
    ok("la meta guarda punto de partida, apoyos y evidencia", m.b === "Señala el vaso" && m.ap === "Tablero" && Object.values(m.ev)[0].v === "apoyo");
    await p.click(".cambia-codigo summary"); await p.click("text=Dar un código nuevo"); await p.click("text=Toca otra vez para cambiarlo");
    await p.waitForFunction(() => !JSON.parse(localStorage.getItem("tf-local-db")).perfiles.ANAAAA); await p.waitForTimeout(300);
    d = await p.lee("tf-local-db"); const n = Object.keys(d.perfiles).find((c) => c !== "LUISSS");
    ok("el código nuevo conserva todo", d.alumnos[n].nota === "nota-secreta" && d.progreso[n].r1 && d.alertas[n].k && (await p.lee("tf-nombres"))[n] === "Nombre inventado");
    ok("del código viejo no queda nada", ["alumnos", "perfiles", "progreso", "alertas", "clase-ir", "clase-estado"].every((r) => !(d[r] || {}).ANAAAA));
    ok("el panel abre al alumno con su código nuevo", p.url().endsWith("#alumno/" + n));
    d.buzon.a.c = n; await p.evaluate((d) => localStorage.setItem("tf-local-db", JSON.stringify(d)), d); await p.reload(); await p.waitForSelector("text=Borrar alumno");
    await p.click("text=Borrar alumno"); await p.click("text=Toca otra vez para borrar todo"); await p.waitForFunction((n) => !JSON.parse(localStorage.getItem("tf-local-db")).alumnos[n], n); await p.waitForTimeout(300);
    ok("al borrar no queda rastro en la base ni en los nombres", !JSON.stringify(await p.lee("tf-local-db")).includes(n) && !JSON.stringify(await p.lee("tf-nombres")).includes("inventado"));
    ok("los demás alumnos y mensajes siguen", (await p.lee("tf-local-db")).alumnos.LUISSS && (await p.lee("tf-local-db")).buzon.b);
  }
  async function codigoViejo() {
    const base = db(); delete base.perfiles.ANAAAA;
    const p = await ctx({}, { "tf-local-db": base, "tf-alumno": { c: "ANAAAA", e: "⭐" }, "tf-progreso": { estrellas: {}, hechas: [reg("trivia:ana", 3)], dias: [], insignias: {} } });
    await p.goto(U + "actividades.html?local=1"); await p.waitForSelector("text=Tu código cambió");
    await p.fill("#codigo", "LUISSS"); await p.click(".entrar button[type=submit]"); await p.click('[data-mismo="si"]'); await p.waitForSelector("text=Tu código es LUISSS");
    ok("con el código nuevo conserva su jardín", (await p.lee("tf-progreso")).hechas[0].a === "trivia:ana");
    const q = await ctx({}, { "tf-local-db": base, "tf-alumno": { c: "ANAAAA", e: "⭐" }, "tf-progreso": { estrellas: {}, hechas: [reg("trivia:ana", 3)], dias: [], insignias: {} } });
    await q.goto(U + "actividades.html?local=1"); await q.waitForSelector("text=Tu código cambió"); await q.fill("#codigo", "LUISSS"); await q.click(".entrar button[type=submit]"); await q.click('[data-mismo="no"]'); await q.waitForSelector("text=Tu código es LUISSS");
    ok("otra persona no hereda el jardín del código borrado", !JSON.stringify(await q.lee("tf-progreso")).includes("trivia:ana"));
  }
  async function clase() {
    const base = db(); base["clase-ir"] = { ANAAAA: { on: T, h: T + 6000 } }; base["clase-estado"] = {};
    const p = await ctx({}, { "tf-local-db": base, "tf-alumno": { c: "ANAAAA", e: "⭐" } });
    await p.goto(U + "juegos.html?local=1");
    await p.waitForFunction(() => (JSON.parse(localStorage.getItem("tf-local-db"))["clase-estado"] || {}).ANAAAA, null, { timeout: 9000 }); ok("en clase avisa dónde está", true);
    await p.waitForFunction(() => !(JSON.parse(localStorage.getItem("tf-local-db"))["clase-estado"] || {}).ANAAAA, null, { timeout: 40000 }).then(() => ok("al acabarse la hora borra su rastro", true), () => ok("al acabarse la hora borra su rastro", false));
  }
  async function proyectar() {
    const p = await ctx({}, { "tf-local-db": db(), "tf-alumno": { c: "ANAAAA", e: "⭐" }, "tf-proyectar": "1", "tf-mi-nombre": "Nombre inventado", "tf-hijos": [{ n: "Nombre inventado", c: "ANAAAA" }],
      "tf-diario": [{ t: T, f: "2026-12-01", a: "comunica", x: "logro-privado", e: "⭐" }] });
    await p.addInitScript(() => sessionStorage.setItem("tf-docente-local", "1"));
    for (const a of ["index.html", "alumnos.html", "actividades.html", "juegos.html", "familias.html", "docentes.html", "perfil.html", "control-parental.html", "diario.html", "buzon.html", "panel.html", "aprende.html", "galeria.html"]) {
      await p.goto(U + a + "?local=1"); await p.waitForTimeout(350);
      const x = await p.evaluate(() => document.body.innerText);
      ok("al proyectar, " + a + " no enseña códigos, nombres ni notas", !/ANAAAA|LUISSS|inventado|nota-secreta|logro-privado/i.test(x));
    }
  }
  async function tablero() {
    const p = await ctx({ hasTouch: true, isMobile: true }); await p.goto(U + "comunicacion.html#necesito");
    await p.click(".urgente >> nth=1"); ok("un botón urgente enseña la frase en grande", (await p.innerText("#mostrar-t")) === "Necesito ir al baño");
    await p.keyboard.press("Escape"); ok("se cierra con Escape", !(await p.isVisible("#mostrar")));
    await p.click('[data-cat="lugares"]'); ok("lo urgente se ve en cualquier categoría", await p.isVisible(".urgente"));
    await p.click('[data-cat=""]');
    for (const w of ["Yo", "Quiero", "Jugar"]) await p.click(`#tablero .tab-cat:not(#cat-mias) [data-palabra="${w}"] >> nth=0`);
    await p.click("#frase-mostrar"); ok("la frase se lee completa", (await p.innerText("#mostrar-t")) === "Yo quiero jugar"); await p.keyboard.press("Escape");
    await p.click('.frase-picto[aria-label="Quitar Quiero"]'); ok("se quita una palabra de en medio", (await p.locator("#frase .frase-picto").count()) === 2);
    await p.click("#tablero-ajustes summary"); await p.click('[data-modo="fav"]'); await p.click('[data-id="lugares"] [data-palabra="Parque"]');
    await p.click('[data-modo="oc"]'); await p.click('[data-id="lugares"] [data-palabra="Iglesia"]'); await p.click('[data-modo=""]');
    await p.fill("#tab-texto", "Tableta"); await p.keyboard.press("Enter"); await p.click('[data-cols="3"]'); await p.reload();
    ok("las favoritas y palabras propias se quedan", (await p.locator("#cat-mias .picto-btn").allInnerTexts()).map((x) => x.trim()).join() .replace(/[^\p{L},]/gu, "") === "Parque,Tableta");
    ok("la palabra escondida no sale", !(await p.isVisible('[data-id="lugares"] [data-palabra="Iglesia"]')));
    await p.click('[data-plantilla] >> nth=0'); const n = await p.locator("#agenda-hoy li").count();
    await p.click("#agenda-cambiar"); const antes = await p.locator(".agenda-item small").allInnerTexts();
    await p.focus("#agenda-hoy li:nth-child(2) .ag-antes"); await p.keyboard.press("Enter");
    const luego = await p.locator(".agenda-item small").allInnerTexts(); ok("con el teclado se mueve un paso", n > 3 && luego[0] === antes[1] && luego[1] === antes[0]);
    await p.click("#agenda-hoy li:nth-child(1) .ag-cam"); await p.click('#agenda-hoy li:nth-child(3) [aria-label^="Quitar"]');
    await p.fill("#agenda-texto", "Natación"); await p.keyboard.press("Enter"); await p.reload();
    ok("la agenda guarda cambio, quitado y paso propio", (await p.locator(".ag-cambio").count()) === 1 && (await p.locator("#agenda-hoy li").count()) === n && (await p.innerText("#agenda-hoy")).includes("Natación"));
    const lleno = await ctx(); await lleno.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error("lleno"); }; });
    await lleno.goto(U + "comunicacion.html"); await lleno.click('[data-plantilla] >> nth=0'); ok("sin espacio avisa y sigue funcionando", (await lleno.locator("#agenda-hoy li").count()) > 3);
    await lleno.goto(U + "diario.html"); await lleno.fill("#d-texto", "algo"); await lleno.click("text=Guardar logro"); ok("el diario avisa si no se guardó y no borra el texto", (await lleno.innerText("#d-ok")).includes("No se guardó") && (await lleno.inputValue("#d-texto")) === "algo");
  }
  async function roles() {
    const p = await ctx({}, { "tf-perfil": null }); await p.goto(U); ok("la primera visita pregunta quién eres", await p.isVisible(".perfil-dialogo"));
    await p.click('[data-soy="alumno"]'); await p.waitForTimeout(150); ok("un toque basta para entrar", JSON.stringify(await p.lee("tf-perfil")) === '["alumno"]' && !(await p.isVisible(".perfil-dialogo")));
    ok("la portada ofrece sus tres caminos", (await p.locator(".atajos:visible a").count()) === 3);
    await p.evaluate(() => TFPerfil.abrir()); await p.click(".perfil-varias summary"); await p.check('input[value="familia"]'); await p.click("button[value=listo]"); await p.waitForTimeout(150);
    ok("se puede ser más de una", (await p.lee("tf-perfil")).length === 2); await p.reload(); ok("no vuelve a preguntar", !(await p.isVisible(".perfil-dialogo")));
    const q = await ctx({}, { "tf-perfil": null }); await q.goto(U); await q.keyboard.press("Escape"); await q.waitForTimeout(150); ok("se puede cerrar sin elegir y se ve todo", (await q.lee("tf-perfil")).length === 3);
    await q.goto(U + "material.html"); await q.click('[data-filtros="nivel"] [data-valor="maestros"]'); await q.click('[data-filtros="tipo"] [data-valor="formato"]');
    const v = await q.locator(".material:visible").evaluateAll((x) => x.map((n) => [n.dataset.nivel, n.dataset.tipo])); ok("los filtros de material se combinan", v.length && v.every(([a, b]) => /maestros|todos/.test(a) && b === "formato"));
    await q.goto(U + "index.html"); await q.keyboard.press("Tab"); ok("el primer Tab ofrece saltar al contenido", await q.evaluate(() => document.activeElement.classList.contains("saltar")));
    await q.goto(U + "buzon.html?local=1#sitio"); await q.fill("#mensaje", "Una prueba"); await q.click("text=Enviar"); await q.waitForSelector("text=ya está en el buzón"); ok("el buzón confirma", (Object.values((await q.lee("tf-local-db")).buzon)[0]).tema === "sitio");
    await q.goto(U + "planear.html#p/primaria/emociones/45"); await q.waitForSelector("#pl-word"); const [d] = await Promise.all([q.waitForEvent("download"), q.click("#pl-word")]); ok("la planeación baja en Word", d.suggestedFilename().endsWith(".doc"));
  }
  async function privado() {
    const base = db(); base.alumnos.ANAAAA.gus = ["loro"]; base.perfiles.ANAAAA.gus = ["loro"];
    const m = await ctx({}, { "tf-local-db": base }); await m.addInitScript(() => sessionStorage.setItem("tf-docente-local", "1")); await m.goto(U + "panel.html?local=1#alumno/ANAAAA"); await m.waitForSelector("#meta-base", { state: "attached" }); await m.waitForTimeout(300);
    const d = await m.lee("tf-local-db"); ok("los gustos salen del perfil que abre el código", !(d.perfiles.ANAAAA.gus || []).length && d.perfiles.ANAAAA.rec.length > 0 && d.alumnos.ANAAAA.gus[0] === "loro");
    const p = await ctx({}, { "tf-local-db": d, "tf-alumno": { c: "ANAAAA", e: "⭐" }, "tf-animo": { d: "x", n: "amarillo" }, "tf-sentir": [{ e: "😢", n: "triste", f: 3, t: T }] });
    await p.goto(U + "actividades.html?local=1"); await p.waitForSelector("text=Para ti"); ok("«Para ti» sigue funcionando", await p.isVisible("text=¿Cómo te sientes hoy?"));
    await p.evaluate(() => document.documentElement.classList.add("proyectando")); ok("al proyectar no se ve cómo se siente ni sus recomendaciones", !(await p.isVisible("text=¿Cómo te sientes hoy?")) && !(await p.isVisible("text=Para ti")));
    await p.goto(U + "cuerpo.html"); await p.click('[data-c="emociones"]'); await p.waitForTimeout(200); const h = p.locator("text=Lo que he sentido"); if (!(await h.count())) await p.locator("text=/me siento hoy/i").first().click();
    ok("el registro de emociones se ve en su celular", await h.isVisible()); await p.evaluate(() => document.documentElement.classList.add("proyectando")); ok("y no al proyectar", !(await h.isVisible()));
    const v = await ctx(); await v.addInitScript(() => { window.dicho = []; speechSynthesis.speak = (u) => { window.dicho.push(u.text); setTimeout(() => u.onend && u.onend(), 5); }; });
    await v.goto(U + "cuentos.html"); await v.click(".acc-boton"); await v.click("#acc-leer"); await v.waitForTimeout(1500);
    const t = (await v.evaluate(() => window.dicho)).join(" "); ok("la voz no lee los cuentos cerrados", t.includes("Voy al médico") && !t.includes("El médico es una persona"));
    await v.goto(U + "cuentos.html#cuento/medico"); await v.click(".c-sig:visible"); await v.click(".c-sig:visible"); await v.click("[data-buscar]"); await v.waitForSelector("#b-dlg"); await v.fill("#b-dlg", "sol"); await v.keyboard.press("ArrowLeft"); await v.keyboard.press("Escape");
    ok("las flechas del buscador no cambian la página del cuento", (await v.innerText(".cuento-num:visible")).startsWith("3 "));
    await v.goto(U + "index.html"); await v.click("#seguir a"); ok("«Sigue» abre el cuento en su página", (await v.innerText(".cuento-num:visible")).startsWith("3 "));
    await v.goto(U + "404.html"); await v.fill(".perdida input", "autismo"); const pedidas = []; v.on("request", (x) => pedidas.push(x.url())); await v.click(".perdida .b-forma button"); await v.waitForSelector(".b-lista a"); ok("lo buscado en la 404 no sale del aparato", !pedidas.some((x) => /autismo/.test(x.split("#")[0])) && !/autismo/.test(v.url()));
  }
  async function buscar() {
    const p = await ctx(); await p.goto(U + "juegos.html"); await p.keyboard.press("/"); await p.waitForSelector(".b-dialogo[open] .b-sug button");
    ok("la tecla / abre el buscador y se puede escribir", await p.evaluate(() => document.activeElement.id === "b-dlg"));
    const primeros = (q, n = 5) => p.evaluate(([q, n]) => TFBuscar.busca(q).then((x) => x.r.slice(0, n).map((y) => y.u)), [q, n]);
    for (const [q, u] of [["autismo", "condiciones.html#tea"], ["matemticas", "mates.html"], ["temblor", "cuentos.html#cuento/simulacro"], ["ajustes para tdah", "ajustes.html"], ["mi hijo no habla", "familias.html#n-lenguaje"],
      ["guia dua", "dua.html"], ["berrinches", "calma.html"], ["LAVARSE LAS MANOS", "vida-diaria.html#manos"], ["letra m", "leo-m.html"]]) { const r = await primeros(q); ok(`«${q}» encuentra ${u} (${r})`, r.includes(u)); }
    for (const [q, u] of [["letra a", "leo-a.html"], ["letra ñ", "leo-enie.html"], ["ñ", "leo-enie.html"], ["letra n", "leo-n.html"], ["vocal e", "leo-e.html"], ["mi hijo no habla", "comunicacion.html"]]) { const r = await primeros(q, 1); ok(`«${q}» pone primero ${u} (${r})`, r[0] === u); }
    for (const q of ["silla de ruedas", "nino", "calificaciones"]) console.log("  ", q, "→", (await primeros(q)).join(" "));
    ok("lo que no existe no inventa resultados", !(await primeros("xyzxyz")).length);
    ok("no salen páginas privadas", await p.evaluate(() => fetch(TF_INDICE).then((r) => r.json()).then((d) => !d.f.some((f) => /panel|presentacion|examen-|maestra\//.test(f[1])))));
    await p.fill("#b-dlg", "fracciones"); await p.waitForSelector(".b-lista a"); await p.keyboard.press("ArrowDown"); await p.keyboard.press("Enter"); await p.waitForTimeout(400);
    ok("con flecha y Enter se abre el primero", !(await p.isVisible(".b-dialogo[open]")));
    await p.goto(U + "buscar.html#q=sumas"); await p.waitForSelector(".b-lista a"); ok("buscar.html abre con la búsqueda hecha", (await p.innerText(".b-estado")).includes("resultado"));
    ok("no se guarda lo que se busca", !(await p.evaluate(() => JSON.stringify(localStorage))).includes("sumas"));
    await p.goto(U + "leo-m.html"); await p.goto(U); ok("la portada ofrece seguir con la última letra", (await p.getAttribute("#seguir a", "href")) === "leo-m.html" && await p.isVisible("#seguir"));
    await p.click("#seguir button"); await p.reload(); ok("la ✕ lo quita", !(await p.isVisible("#seguir")) && !(await p.lee("tf-ultimo")));
    await p.goto(U + "condiciones.html"); await p.goto(U); ok("no recuerda guías de condiciones", !(await p.isVisible("#seguir")));
    await p.goto(U + "material.html"); await p.fill("#mat-busca", "NÚMEROS"); ok("Material se busca por palabra", (await p.locator(".material:visible").count()) > 0 && (await p.locator(".material:visible").count()) < 15);
    await p.fill("#mat-busca", ""); ok("al borrar vuelve todo", (await p.locator(".material:visible").count()) > 30);
    ok("cada material tiene su portada", (await p.locator(".material .material-hoja img").count()) === (await p.locator(".material").count()));
    const c = await ctx({ permissions: ["clipboard-read", "clipboard-write"] }); await c.addInitScript(() => { Object.defineProperty(navigator, "share", { value: undefined }); }); await c.goto(U + "material.html"); await c.click(".material .compartir >> nth=0");
    await c.waitForSelector("text=Enlace copiado"); ok("compartir copia el enlace del material", /material\.html#m-/.test(await c.evaluate(() => navigator.clipboard.readText())));
    await p.goto(U + "404.html"); ok("la página no encontrada ofrece buscar", await p.isVisible(".perdida input"));
  }
  // Toca opciones hasta acertar y sigue: sirve para cualquier juego de preguntas. Devuelve false si no hay salida.
  async function contesta(p, zona, tope = 60) {
    return p.evaluate(async ([zona, tope]) => {
      const espera = (ms) => new Promise((r) => setTimeout(r, ms)), z = () => document.querySelector(zona);
      const visto = (b) => b && !b.disabled && b.offsetParent;
      for (let n = 0; n < tope; n++) {
        if (z().querySelector(".fin")) return true;
        const leer = [...z().querySelectorAll("button")].find((b) => /Ya leí/.test(b.textContent)); if (visto(leer)) { leer.click(); await espera(20); continue; }
        const sig = z().querySelector(".siguiente"); if (visto(sig)) { sig.click(); await espera(20); continue; }
        const op = [...z().querySelectorAll(".opcion, .opciones button, .cesta, .cu-emo, .ap-op, .burbuja, .leo-dibujo.chico, .leo-centro .boton.sec:not([data-di])")].find(visto);
        if (!op) return false;
        op.click(); await espera(20);
      }
      return false;
    }, [zona, tope]);
  }
  async function juegos() {
    const p = await ctx(); await p.goto(U + "juegos.html"); await p.waitForSelector(".act");
    const J = await p.evaluate(() => Object.fromEntries(Object.entries(TF_JUEGOS).map(([t, l]) => [t, l.map((b) => ({ id: b.id, titulo: b.titulo, nivel: b.nivel || "todos", pasos: (b.pasos || []).map((x) => Array.isArray(x) ? x[1] : x) }))])));
    const flores = async (q = p) => ((await q.lee("tf-progreso")) || { hechas: [] }).hechas;
    const Z = ".zona-juego";
    // Cada tipo en su propia ventana, para que no tarde.
    await Promise.all(Object.entries(J).map(async ([tipo, bancos]) => { const p = await ctx(); for (const b of bancos) {
      const id = tipo + ":" + b.id, antes = (await flores(p)).length;
      await p.goto(U + "juegos.html#jugar/" + id + "/solo"); await p.waitForSelector(Z + " .juego-nombre");
      let llego = true;
      if (["trivia", "vof", "clasifica", "cuenta"].includes(tipo)) llego = await contesta(p, Z);
      else if (tipo === "ordena") { for (const x of b.pasos) await p.locator(Z + " .paso:not([disabled])", { hasText: x }).first().click(); await p.click(Z + " .siguiente"); }
      else if (tipo === "memorama") { await p.evaluate(async () => { for (let k = 0; k < 12 && !document.querySelector(".zona-juego .siguiente"); k++) { document.querySelectorAll(".brilla").forEach((x) => x.classList.remove("brilla")); TFJuego.pista(); [...document.querySelectorAll(".zona-juego .brilla")].forEach((x) => x.click()); await new Promise((r) => setTimeout(r, 30)); } }); await p.click(Z + " .siguiente"); }
      else if (tipo === "sopa") { await p.click(Z + " button:has-text(\"Ya no encuentro\")"); await p.click(Z + " .siguiente"); }
      else if (tipo === "misiones") { for (const c of await p.locator(Z + " input[type=checkbox]").all()) await c.check(); await p.click(Z + " >> text=¡Lo hicimos!"); await p.locator(Z + " .opcion").first().click(); }
      else if (tipo === "camino") continue; // revisar_caminos() en build.py ya comprueba que tengan solución
      const fin = llego && await p.locator(Z + " .fin").count(), h = await flores(p);
      ok(`${id} termina, da una sola flor y ofrece qué sigue`, fin === 1 && h.length === Math.min(200, antes + 1) && h[0].a === id && h[0].m === (tipo === "misiones" ? "familia" : "solo") && (await p.locator(Z + " .fin .botones > *").count()) === 2);
    } }));
    // Salir con el juego recién acabado no le pasa la flor a otro.
    const n = (await flores()).length; await p.goto(U + "juegos.html"); await p.waitForSelector(".act");
    await p.goto(U + "juegos.html#jugar/ordena:manos/solo"); await p.waitForSelector(Z + " .paso");
    for (const x of J.ordena.find((b) => b.id === "manos").pasos) await p.locator(Z + " .paso:not([disabled])", { hasText: x }).first().click();
    await p.evaluate(() => { location.hash = "#jugar/vof:mi-casa/solo"; }); await p.waitForSelector(Z + " .cesta, " + Z + " .opciones"); await p.waitForTimeout(1500);
    ok("un juego sin terminar no deja flor en el siguiente", (await flores()).length === n && !(await p.locator(Z + " .fin").count()));
    // Verdadero o falso deja intentar otra vez.
    const v = await p.evaluate(() => { const t = document.querySelector(".zona-juego h2").textContent, q = TF_JUEGOS.vof.find((b) => b.id === "mi-casa").frases.find((f) => t.includes(f.f)); return !!q.v; });
    await p.locator(Z + " .juego-cuerpo button", { hasText: v ? "Falso" : "Verdadero" }).click();
    ok("verdadero o falso se puede volver a intentar", !(await p.locator(Z + " .siguiente").count()) && await p.locator(Z + " .juego-cuerpo button", { hasText: v ? "Verdadero" : "Falso" }).isEnabled());
    // Filtros: ningún tipo que se ofrece está vacío, y la lista guarda su lugar.
    for (const niv of ["Preescolar", "Primaria", "Secundaria"]) {
      await p.goto(U + "juegos.html?" + niv); await p.locator(".app-juegos .chips-filtro button", { hasText: niv }).click();
      const total = await p.locator(".app-juegos .chips-filtro >> nth=1 >> button").count(); let vacios = 0;
      for (let k = 0; k < total; k++) { await p.locator(".app-juegos .chips-filtro >> nth=1 >> button").nth(k).click(); if (!(await p.locator(".app-juegos a.act").count())) vacios++; }
      ok(`en ${niv} ningún filtro sale vacío`, total > 3 && !vacios);
    }
    await p.goto(U + "juegos.html?volver"); await p.evaluate(() => window.scrollTo(0, 1500)); const y = await p.evaluate(() => scrollY);
    await p.evaluate(() => [...document.querySelectorAll(".app-juegos a.act")].find((a) => a.offsetParent && a.getBoundingClientRect().top > 100).click()); await p.waitForSelector(Z + " .juego-nombre");
    await p.click(Z + " .juego-cab a"); await p.waitForSelector(".app-juegos a.act"); await p.waitForTimeout(100);
    ok("«Volver» regresa al mismo lugar de la lista", Math.abs((await p.evaluate(() => scrollY)) - y) < 40);
    await p.goto(U + "actividades.html#jugar/misiones:chef/clase"); await p.waitForSelector(Z + " .mision"); ok("una misión dejada para la clase se queda en clase", /En clase/.test(await p.innerText(Z + " .juego-cab small")));
    await p.goto(U + "lsm.html"); await p.click('a[href="juegos.html#jugar/vof:lsm-mitos/solo"]'); await p.click(Z + " .juego-cab a"); await p.waitForURL("**/lsm.html*"); ok("un juego abierto desde Señas regresa a Señas", true);
  }
  async function rondas() {
    for (const n of ["preescolar", "primaria", "secundaria"]) {
      const p = await ctx({}, { "tf-nivel": n });
      const flor = async () => ((await p.lee("tf-progreso")) || { hechas: [] }).hechas;
      for (const [pag, zona, id] of [["cuerpo.html#emociones", null, "cuerpo:emociones"], ["musica.html#escucha", null, "musica:escucha"], ["juegos-senas.html#adivina", "#juego-senas", "juegos-senas:adivina"]]) {
        await p.goto(U + pag); const z = zona || "main";
        await p.evaluate(() => { const b = [...document.querySelectorAll("main button")].find((x) => /¿Qué sentiría\?/.test(x.textContent)); if (b) b.click(); });
        const antes = (await flor()).length, si = await contesta(p, z, 90), h = await flor();
        ok(`${id} (${n}) termina con una flor`, si && h.length === antes + 1 && h[0].a.startsWith(id));
      }
      if (n !== "preescolar") continue;
      for (const j of ["silabas", "inicio", "rimas", "vocales"]) {
        await p.goto(U + "leo.html?" + j); await p.click(`#leo-juegos-chips [data-juego=${j}]`); const antes = (await flor()).length;
        const si = await contesta(p, "#leo-juego", 90), h = await flor(); ok(`leo ${j} termina en 5 con una flor`, si && h.length === antes + 1 && h[0].a === "leo-juego:" + j);
      }
      await p.goto(U + "leo-a.html"); const antes = (await flor()).length; for (let k = 0; k < 3; k++) await p.click("#leo-terminar"); ok("marcar una letra dos veces da una sola flor", (await flor()).length === antes + 1);
    }
  }
  async function menus() {
    const p = await ctx(), marca = () => p.evaluate(() => [...document.querySelectorAll('#menu [aria-current], .barra-abajo [aria-current]')].map((a) => a.getAttribute("href")).join()), va = () => p.getAttribute("main .volver", "href");
    for (const [puerta, pag] of [["familias", "comunicacion"], ["alumnos", "comunicacion"], ["docentes", "lsm"], ["familias", "calma"], ["docentes", "silencio"], ["familias", "apps"], ["docentes", "aprende"]]) {
      await p.goto(U + puerta + ".html"); await p.goto(U + pag + ".html");
      ok(`${pag} regresa a ${puerta} si se vino de ahí`, (await va()) === puerta + ".html" && (await marca()) === `${puerta}.html,${puerta}.html`);
    }
    await p.goto(U + "mates.html"); ok("una actividad de adentro conserva la puerta en el menú", (await va()) === "aprende.html" && (await marca()) === "docentes.html,docentes.html");
    await p.goto(U + "lsm.html"); await p.goto(U + "juegos-senas.html"); ok("Juegos de señas regresa a Señas", (await va()) === "lsm.html");
    await p.goto(U + "aprende.html"); await p.goto(U + "juegos-senas.html"); ok("Juegos de señas regresa a Aprende jugando", (await va()) === "aprende.html");
    await p.goto(U + "app.html"); ok("Instalar app solo se marca a sí misma", (await marca()) === "app.html");
    await p.goto(U + "cuerpo.html#emociones"); await p.click("main button:has-text('¿Qué sentiría?')"); await p.evaluate(() => location.hash = "#cuerpo"); await p.waitForTimeout(60); ok("cambiar de pestaña empieza de cero", !(await p.locator(".ap-progreso").count()));
    await p.goto(U + "leo.html"); ok("«Ver las letras» tiene a dónde ir", await p.locator("#letras").count() === 1);
    const q = await ctx({}, { "tf-perfil": ["familia"] }); await q.goto(U + "calma.html"); ok("sin puerta visitada manda el perfil", (await q.getAttribute("main .volver", "href")) === "familias.html");
    // Mismo nombre en la tarjeta que en el título de la página.
    const malos = await p.evaluate(async () => {
      const lee = async (h) => new DOMParser().parseFromString(await (await fetch(h)).text(), "text/html"), limpia = (t) => t.replace(/[^\p{L}\p{N} ]/gu, "").trim().toLowerCase(), r = [];
      for (const hub of ["alumnos.html", "familias.html", "docentes.html", "aprende.html", "caja.html"]) for (const a of (await lee(hub)).querySelectorAll(".puertas-sub a.seccion, .tema-enlaces a, main .rejilla > a.seccion")) {
        const h = a.getAttribute("href"); if (/#|^http/.test(h)) continue;
        const t = (await lee(h)).querySelector("main h1:not(.cubierta-proyectar h1)"), n = limpia((a.querySelector("strong") || a).textContent);
        if (t && !limpia(t.textContent).startsWith(n.replace(/ bap$/, "")) && !n.startsWith(limpia(t.textContent))) r.push(`${hub}: «${n}» abre «${limpia(t.textContent)}»`);
      }
      return r;
    });
    malos.forEach((m) => console.log("  ", m)); ok("cada tarjeta se llama igual que su página", !malos.length);
  }
  const pruebas = { hermanos, panel, codigoViejo, clase, proyectar, tablero, roles, buscar, privado, juegos, rondas, menus };
  const solo = process.argv.slice(2);
  await Promise.all(Object.entries(pruebas).filter(([n]) => !solo.length || solo.includes(n)).map(([n, f]) => f().catch((e) => { mal++; console.log("✗", n, "se detuvo:", e.message.split("\n").slice(0, 3).join(" ")); })));
  console.log(`${bien} bien, ${mal} mal`);
  await nav.close(); process.exit(mal ? 1 : 0);
})();

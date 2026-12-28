/* Revisión automática de accesibilidad de las páginas ya construidas (docs/): contraste, etiquetas y roles (axe-core),
   textos o botones que se salen de la pantalla, botones de menos de 44 px y errores de JavaScript.
   Ayuda a no retroceder, pero no sustituye probar con teclado, lector de pantalla y personas.

   Preparación, fuera del repositorio: npm i playwright axe-core
   Uso: python3 -m http.server 8123 -d docs &
        node herramientas/revisar/accesibilidad.js <ruta a axe.min.js> [normal|contraste|grande] [páginas...] */
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const DOCS = path.resolve(__dirname, "../../docs"), BASE = "http://localhost:8123/";
const [rutaAxe, modo = "normal", ...pedidas] = process.argv.slice(2);
const MODOS = { normal: [390, {}], contraste: [390, { contraste: true }], grande: [320, { tam: 2 }] };
// Las páginas hechas con la misma plantilla (letras, unidades, temas) se revisan con una muestra.
const MUESTRA = ["leo-a.html", "lsm-1.html", "lsm-5.html", "usicamm-01.html", "familias-primeros-pasos.html"];

(async () => {
  const axe = fs.readFileSync(rutaAxe, "utf8"), [ancho, ajustes] = MODOS[modo];
  const paginas = pedidas.length ? pedidas : fs.readdirSync(DOCS).filter((f) => f.endsWith(".html") && !/^(leo-|lsm-|usicamm-\d|familias-)/.test(f)).concat(MUESTRA);
  const nav = await chromium.launch(), hallazgos = {};
  const anota = (que, p) => (hallazgos[que] = hallazgos[que] || new Set()).add(p);
  const c = await nav.newContext({ viewport: { width: ancho, height: 740 }, isMobile: true, hasTouch: true, serviceWorkers: "block", reducedMotion: "reduce" });
  await c.addInitScript((a) => {
    localStorage.setItem("tf-ajustes", JSON.stringify(a));
    localStorage.setItem("tf-perfil", '["alumno","familia","maestra"]');
  }, ajustes);
  await c.route((u) => u.hostname !== "localhost", (r) => r.abort());
  async function revisa(p) {
    const g = await c.newPage();
    g.on("pageerror", (e) => anota("ERROR JS " + e.message, p));
    await g.goto(BASE + p, { waitUntil: "load" });
    await g.waitForTimeout(250);
    await g.evaluate(() => document.querySelectorAll("details").forEach((d) => { d.open = true; }));
    const medidas = await g.evaluate(() => {
      const w = document.documentElement.clientWidth, sale = [], chicos = [];
      if (document.documentElement.scrollWidth > w + 1) document.querySelectorAll("body *").forEach((e) => {
        const r = e.getBoundingClientRect();
        if (r.width && r.right > w + 2 && sale.length < 3) sale.push(e.tagName + "." + e.className);
      });
      document.querySelectorAll("button, .boton, select, input[type=text]").forEach((e) => {
        const r = e.getBoundingClientRect();
        if (r.width && (r.height < 43.5 || r.width < 43.5) && !e.classList.contains("enlace-boton")) chicos.push((e.id || String(e.className) || e.tagName) + " " + Math.round(r.width) + "x" + Math.round(r.height));
      });
      return { sale, chicos: [...new Set(chicos)].slice(0, 6) };
    });
    medidas.sale.forEach((x) => anota("SE SALE " + x, p));
    medidas.chicos.forEach((x) => anota("CHICO " + x, p));
    await g.evaluate(axe);
    const r = await g.evaluate(() => axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }));
    for (const v of r.violations) for (const n of v.nodes) {
      const m = ((n.any[0] && n.any[0].message) || "").replace(/.*contrast of ([\d.]+).*foreground color: (#\w+), background color: (#\w+).*/, "$1 $2 en $3");
      anota(v.id + " | " + n.target.join(" ").replace(/:nth-child\(\d+\)/g, "").slice(0, 90) + " | " + m.slice(0, 90), p);
    }
    await g.close();
  }
  const cola = paginas.slice();
  await Promise.all([1, 2, 3].map(async () => { while (cola.length) { const p = cola.shift(); await revisa(p).catch((e) => anota("NO ABRIÓ " + e.message.slice(0, 80), p)); } }));
  Object.entries(hallazgos).sort().forEach(([k, s]) => console.log(`[${modo}] ${k}  ×${s.size} ${[...s].slice(0, 3).join(", ")}`));
  console.log(`[${modo}] ${paginas.length} páginas, ${Object.keys(hallazgos).length} hallazgos`);
  await nav.close();
})();

// Rehace los iconos de la app (Lluvi sobre fondo pastel). Uso: node herramientas/app/iconos.js
// Sale en estaticos/app/: icono-192.png, icono-512.png, icono-mascara-512.png (con margen para Android) y apple-180.png.
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const raiz = path.join(__dirname, "..", "..");
const svg = fs.readFileSync(path.join(raiz, "estaticos/mascota/lluvi-feliz.svg"), "utf8");
const url = "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
const iconos = [["icono-192.png", 192, 0.80, 0.22], ["icono-512.png", 512, 0.80, 0.22], ["apple-180.png", 180, 0.80, 0],
                ["icono-mascara-512.png", 512, 0.60, 0, true]];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ deviceScaleFactor: 1 });
  for (const [nombre, t, escala, radio, sinFlores] of iconos) {
    await p.setViewportSize({ width: t, height: t });
    await p.setContent(`<html><body style="margin:0;background:transparent"><div style="width:${t}px;height:${t}px;border-radius:${radio * t}px;
      background:radial-gradient(circle at 50% 38%,#fffaf5 0%,#ffe3ec 55%,#ffc6d8 100%);display:flex;align-items:center;justify-content:center;overflow:hidden;position:relative">
      ${sinFlores ? "" : `<span style="position:absolute;left:${t*.09}px;bottom:${t*.07}px;font-size:${t*.16}px">🌷</span>
      <span style="position:absolute;right:${t*.09}px;bottom:${t*.07}px;font-size:${t*.16}px">🌼</span>`}
      <img src="${url}" style="width:${escala * t}px;height:${escala * t}px;position:relative;top:-${t*.03}px"></div></body></html>`);
    await p.screenshot({ path: path.join(raiz, "estaticos/app", nombre), omitBackground: true });
  }
  await b.close();
})();

#!/usr/bin/env python3
"""Genera el sitio Todos Florecemos en docs/ a partir de contenido/.

Uso: python3 build.py
Requiere: pip install markdown pyyaml
"""
import hashlib
import html
import shutil
from datetime import date
from pathlib import Path

import markdown
import yaml

RAIZ = Path(__file__).parent
CONTENIDO = RAIZ / "contenido"
ESTATICOS = RAIZ / "estaticos"
SALIDA = RAIZ / "docs"

SITIO = yaml.safe_load((CONTENIDO / "sitio.yaml").read_text(encoding="utf-8"))
DOCENTE = SITIO["docente"]

MENU = [("index.html", "Inicio"), ("juegos.html", "Juegos"), ("actividades.html", "Actividades"),
        ("material.html", "Material"), ("avisos.html", "Avisos"), ("familias.html", "Familias"),
        ("dua.html", "DUA"), ("acerca.html", "Conóceme")]


def esc(t):
    return html.escape(str(t), quote=True)


def md(t):
    return markdown.markdown(str(t or ""), extensions=["extra", "sane_lists"])


def v(nombre):
    """Huella corta para que el navegador no use una copia vieja del archivo."""
    return hashlib.md5((ESTATICOS / nombre).read_bytes()).hexdigest()[:8]


def foto():
    archivo = DOCENTE.get("foto") or "foto-provisional.svg"
    return f'<img class="foto" src="{esc(archivo)}" alt="Foto de la maestra {esc(DOCENTE["nombre"])}" width="200" height="200">'


PANEL_ACC = """
<button class="acc-boton" type="button" aria-label="Ajustes para ver y escuchar mejor" aria-expanded="false" aria-controls="acc-panel">♿</button>
<div class="acc-panel" id="acc-panel" role="dialog" aria-label="Ajustes para ver y escuchar mejor" hidden>
  <h2>Ajustes para ver y escuchar mejor</h2>
  <div class="acc-tam" role="group" aria-label="Tamaño de letra">
    <button type="button" data-tam="0" aria-label="Letra normal">A</button>
    <button type="button" data-tam="1" aria-label="Letra grande" style="font-size:1.2em">A</button>
    <button type="button" data-tam="2" aria-label="Letra muy grande" style="font-size:1.45em">A</button>
  </div>
  <button type="button" class="opcion" data-opcion="contraste">🌓 Alto contraste</button>
  <button type="button" class="opcion" data-opcion="facil">🔤 Letra fácil de leer</button>
  <button type="button" class="opcion" data-opcion="calma">🍃 Sin movimiento</button>
  <button type="button" class="opcion" id="acc-leer" aria-pressed="false">🔊 Escuchar esta página</button>
  <button type="button" class="opcion" id="acc-reiniciar">↩️ Volver a como estaba</button>
</div>"""

# Se aplica antes de pintar la página para que no parpadee.
PRE = ('<script>try{var a=JSON.parse(localStorage.getItem("tf-ajustes")||"{}"),h=document.documentElement;'
       'if(a.tam===1)h.classList.add("letra-grande");if(a.tam===2)h.classList.add("letra-enorme");'
       'if(a.contraste)h.classList.add("contraste");if(a.facil)h.classList.add("facil");'
       'if(a.calma)h.classList.add("calma")}catch(e){}</script>')


def pagina(archivo, titulo, cuerpo, descripcion=""):
    titulo_completo = f"{titulo} · {SITIO['nombre']}" if titulo else f"{SITIO['nombre']}: {SITIO['lema']}"
    desc = esc(" ".join((descripcion or SITIO["descripcion"]).split()))
    actual = ' aria-current="page"'
    menu = "".join(f'<li><a href="{h}"{actual if h == archivo else ""}>{esc(t)}</a></li>' for h, t in MENU)
    franja = f'<div class="franja">{esc(SITIO["aviso"])}</div>' if SITIO.get("aviso") and archivo == "index.html" else ""
    ruta = "" if archivo == "index.html" else archivo
    return f"""<!DOCTYPE html>
<html lang="es-MX">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(titulo_completo)}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{SITIO['url']}/{ruta}">
<meta property="og:site_name" content="{esc(SITIO['nombre'])}">
<meta property="og:locale" content="es_MX">
<meta property="og:title" content="{esc(titulo or titulo_completo)}">
<meta property="og:description" content="{desc}">
<meta name="theme-color" content="#ffd9e4">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
{PRE}
<link rel="stylesheet" href="estilos.css?v={v('estilos.css')}">
</head>
<body>
<a class="saltar" href="#contenido">Saltar al contenido</a>
{franja}
<header class="cabecera">
  <div class="contenedor">
    <a class="marca" href="index.html"><img src="favicon.svg" alt="" width="38" height="38">{esc(SITIO['nombre'])}</a>
    <nav aria-label="Menú principal">
      <button class="menu-boton" type="button" aria-expanded="false" aria-controls="menu">☰ Menú</button>
      <ul class="menu" id="menu">{menu}</ul>
    </nav>
  </div>
</header>
<main id="contenido" class="contenedor">
{cuerpo}
</main>
<footer class="pie">
  <div class="contenedor">
    <p>🌷 {esc(SITIO['nombre'])} · {esc(DOCENTE['nombre'])}, {esc(DOCENTE['lugar'])} · {date.today().year}</p>
  </div>
</footer>
{PANEL_ACC}
<script src="sitio.js?v={v('sitio.js')}" defer></script>
</body>
</html>
"""


def portada():
    tarjetas = []
    for s in SITIO["secciones"]:
        pronto = '<span class="pronto">Muy pronto</span>' if s.get("estado") != "listo" else ""
        tarjetas.append(
            f'<a class="seccion {esc(s["color"])}" href="{esc(s["id"])}.html">{pronto}'
            f'<span class="emoji" aria-hidden="true">{s["emoji"]}</span><strong>{esc(s["titulo"])}</strong>'
            f'<small>{esc(s["texto"])}</small></a>')
    nombre = SITIO["nombre"].split(" ", 1)
    cuerpo = f"""
<section class="portada">
  <div>
    <h1>{esc(nombre[0])} <span>{esc(nombre[1] if len(nombre) > 1 else "")}</span></h1>
    <p class="lema">{esc(SITIO['lema'])}</p>
    <div class="burbuja">{foto()}<p>{esc(DOCENTE['saludo'])}</p></div>
    <div class="botones">
      <a class="boton" href="juegos.html">🎲 Quiero jugar</a>
      <a class="boton sec" href="familias.html">🏡 Soy mamá, papá o tutor</a>
    </div>
  </div>
  <img class="ilustracion" src="ilustracion-portada.svg" alt="Tulipanes de colores creciendo bajo un sol sonriente" width="400" height="300">
</section>
<h2>¿Qué quieres hacer hoy?</h2>
<div class="rejilla">{''.join(tarjetas)}</div>
"""
    return pagina("index.html", "", cuerpo)


def acerca():
    cuerpo = f"""
<section class="tarjeta acerca" style="margin-top:2rem">
  {foto()}
  <div>
    <h1>{esc(DOCENTE['nombre'])}</h1>
    <p class="dato">{esc(DOCENTE['titulo'])} · {esc(DOCENTE['lugar'])}</p>
    {md(DOCENTE['presentacion'])}
  </div>
</section>"""
    return pagina("acerca.html", "Conóceme", cuerpo,
                  f"{DOCENTE['nombre']}, {DOCENTE['titulo']} en {DOCENTE['lugar']}.")


def pronto(s):
    cuerpo = f"""
<section class="tarjeta vacio {esc(s['color'])}" style="margin-top:2rem">
  <span class="emoji" aria-hidden="true">{s['emoji']}</span>
  <h1>{esc(s['titulo'])}</h1>
  <p>{esc(s['texto'])}</p>
  <p><strong>Esta sección está floreciendo. ¡Muy pronto estará lista!</strong></p>
  <a class="boton sec" href="index.html">🌷 Volver al inicio</a>
</section>"""
    return pagina(f"{s['id']}.html", s["titulo"], cuerpo, s["texto"])


def main():
    if SALIDA.exists():
        shutil.rmtree(SALIDA)
    SALIDA.mkdir()
    for f in ESTATICOS.iterdir():
        if f.is_file():
            shutil.copy(f, SALIDA / f.name)
    (SALIDA / ".nojekyll").write_text("")
    paginas = {"index.html": portada(), "acerca.html": acerca()}
    for s in SITIO["secciones"]:
        if s.get("estado") != "listo":
            paginas[f"{s['id']}.html"] = pronto(s)
    for nombre, contenido in paginas.items():
        (SALIDA / nombre).write_text(contenido, encoding="utf-8")
    hoy = date.today().isoformat()
    urls = "".join(f"<url><loc>{SITIO['url']}/{'' if n == 'index.html' else n}</loc><lastmod>{hoy}</lastmod></url>"
                   for n in paginas)
    (SALIDA / "sitemap.xml").write_text(
        f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>')
    (SALIDA / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {SITIO['url']}/sitemap.xml\n")
    print(f"Listo: {len(paginas)} páginas en {SALIDA}")


if __name__ == "__main__":
    main()

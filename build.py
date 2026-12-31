#!/usr/bin/env python3
"""Genera el sitio Todos Florecemos en docs/ a partir de contenido/.

Uso: python3 build.py
Requiere: pip install markdown pyyaml
"""
import hashlib
import html
import json
import re
import shutil
import unicodedata
from datetime import date
from pathlib import Path

import markdown
import yaml

RAIZ = Path(__file__).parent
CONTENIDO = RAIZ / "contenido"
ESTATICOS = RAIZ / "estaticos"
SALIDA = RAIZ / "docs"


def cargar(nombre):
    return yaml.safe_load((CONTENIDO / nombre).read_text(encoding="utf-8")) or {}


SITIO = cargar("sitio.yaml")
DOCENTE = SITIO["docente"]
CONTEXTOS = cargar("contextos.yaml")
JUEGOS = cargar("juegos.yaml")
_MAT = cargar("material.yaml").get("materiales") or []
MATERIAL = [m for m in _MAT if not m.get("privado")]        # página pública de Material
MATERIAL_MAESTRA = [m for m in _MAT if m.get("privado")]    # solo se listan en el panel ("Mi material")
AVISOS = cargar("avisos.yaml").get("avisos") or []
FAMILIAS = cargar("familias.yaml")
CUENTOS = cargar("cuentos.yaml").get("cuentos") or []
DOCENTES = cargar("docentes.yaml")
APPS = cargar("apps.yaml")
LEER = cargar("leer.yaml")
CONTEXTO = cargar("contexto.yaml")
USICAMM = cargar("usicamm.yaml")
VIDA = cargar("vida-diaria.yaml").get("habilidades") or []
COMUNICA_YAML = cargar("comunicacion.yaml")
COMUNICA = COMUNICA_YAML.get("categorias") or []
AGENDA = COMUNICA_YAML.get("agenda") or []
ARASAAC = {f.stem for f in (ESTATICOS / "arasaac").glob("*.png")} if (ESTATICOS / "arasaac").exists() else set()
CREDITO_ARASAAC = ('<p class="credito-arasaac suave">Pictogramas: Sergio Palao. Origen: <a href="https://arasaac.org" rel="noopener">ARASAAC</a>. '
                   'Licencia CC BY-NC-SA. Propiedad: Gobierno de Aragón (España).</p>')


def dibujo(p):
    """El dibujo de un pictograma [emoji, texto, arasaac?]: imagen de ARASAAC si existe; si no, el emoji."""
    if len(p) > 2 and p[2]:
        if p[2] not in ARASAAC:
            raise SystemExit(f"Falta el pictograma estaticos/arasaac/{p[2]}.png")
        return f'<img class="arasaac" src="arasaac/{p[2]}.png" alt="" width="200" height="200" loading="lazy">'
    return f'<span aria-hidden="true">{p[0]}</span>'


LSM = cargar("lsm.yaml")
LEO = cargar("leo.yaml")
GLOSARIO = sorted(cargar("glosario.yaml").get("terminos") or [], key=lambda t: unicodedata.normalize("NFKD", t["termino"]).lower())

TW = ",".join(sorted(f.stem for f in (ESTATICOS / "twemoji").glob("*.svg"))) if (ESTATICOS / "twemoji").exists() else ""

MENU = [("index.html", "🏠 Inicio"), ("alumnos.html", "🧒 Alumnos"), ("familias.html", "🏡 Familias"),
        ("docentes.html", "👩‍🏫 Maestros"), ("avisos.html", "📣 Avisos"), ("material.html", "📚 Material"),
        ("acerca.html", "🌷 Conóceme"), ("app.html", "📲 Instalar app")]

# Barra fija de abajo en el celular (más el botón "Más", que abre el menú completo).
BARRA = [("index.html", "🏠", "Inicio"), ("alumnos.html", "🧒", "Alumnos"), ("familias.html", "🏡", "Familias"),
         ("docentes.html", "👩‍🏫", "Maestros")]

# Las tres puertas del sitio. Cada página cuelga de una para el «← Volver» y el menú.
# Cada puerta: (emoji, título, color, principales, ver_mas). Las principales son 4 a 6 tarjetas grandes;
# lo demás queda plegado en «Ver más». Una tarjeta es (enlace, emoji, título, texto, color) y un tema
# que junta varias páginas es ("tema", emoji, título, texto, color, [(enlace, emoji, nombre), ...]).
HUBS = {
    "alumnos.html": ("🧒", "Para alumnos", "rosa", [
        ("actividades.html", "⭐", "Mis actividades", "Lo que te dejó tu maestra y tu jardín.", "amarillo"),
        ("juegos.html", "🎲", "Juegos", "Memorama, trivia, sopa de letras y más.", "rosa"),
        ("tema", "📖", "Leer y escribir", "Letras, sílabas y cuentos.", "menta", [
            ("leo.html", "🔤", "¡Leo y escribo!"), ("cuentos.html", "📖", "Cuentos sociales")]),
        ("tema", "💬", "Comunicarnos", "Con dibujos y con señas.", "cielo", [
            ("comunicacion.html", "🗣️", "Hablo con dibujos"), ("lsm.html", "🤟", "Manos que hablan")]),
        ("tema", "🍃", "Estar tranquilo", "Respira, descansa y guarda silencio.", "lavanda", [
            ("calma.html", "🍃", "Rincón de calma"), ("silencio.html", "🤫", "Guardar silencio")]),
    ], [
        ("vida-diaria.html", "🏠", "Vida diaria", "Pasos para lo de todos los días.", "durazno"),
        ("galeria.html", "🖼️", "Galería de trabajos", "De tus compañeros.", "amarillo"),
    ]),
    "familias.html": ("🏡", "Para familias", "durazno", [
        ("buzon.html", "📬", "Buzón de dudas", "Escríbale a la maestra en privado.", "amarillo"),
        ("diario.html", "🌟", "Diario de logros", "Anoten sus avances.", "rosa"),
        ("tema", "🏠", "Apoyos para la casa", "Rutinas, cuentos y calma.", "durazno", [
            ("vida-diaria.html", "🏠", "Vida diaria"), ("cuentos.html", "📖", "Cuentos sociales"),
            ("calma.html", "🍃", "Rincón de calma")]),
        ("tema", "💬", "Comunicarnos", "Para pedir y decir con dibujos o señas.", "cielo", [
            ("comunicacion.html", "🗣️", "Hablo con dibujos"), ("lsm.html", "🤟", "Manos que hablan")]),
    ], [
        ("dua.html#familias", "🧩", "¿Qué es el DUA?", "Cómo aprende su hijo en la escuela.", "lavanda"),
        ("apps.html", "📱", "Tecnología que incluye", "Apps revisadas y lo que ya trae su celular.", "menta"),
    ]),
    "docentes.html": ("👩‍🏫", "Para maestros", "cielo", [
        ("planear.html", "⚡", "Planeación rápida", "Elige tema y nivel: sale una sesión con juegos, fichas y DUA.", "amarillo"),
        ("panel.html", "🔐", "Panel de la maestra", "Alumnos, avance, metas y alertas.", "lavanda"),
        ("tema", "🧩", "Planear para todos", "DUA, el contexto de la escuela y las palabras de la inclusión.", "rosa", [
            ("dua.html", "🧩", "DUA"), ("contexto.html", "🏫", "Análisis del contexto"), ("glosario.html", "🔎", "Glosario")]),
        ("tema", "📖", "Leer y escribir", "Comprensión lectora y lectoescritura.", "durazno", [
            ("leer.html", "🔍", "Leer para comprender"), ("leo.html", "🔤", "¡Leo y escribo!")]),
        ("material.html", "📚", "Material", "Fichas, listas y formatos.", "menta"),
        ("usicamm.html", "🎓", "Prepárate para USICAMM", "Plan de estudio, lecturas y simulador del examen de admisión.", "durazno"),
    ], [
        ("apps.html", "📱", "Tecnología que incluye", "Apps revisadas por necesidad y cómo elegirlas.", "amarillo"),
        ("lsm.html", "🤟", "Manos que hablan", "Manual de LSM con videos y actividades.", "cielo"),
        ("silencio.html", "🤫", "Guardar silencio", "Lluvi escucha el ruido del salón.", "lavanda"),
    ]),
}
PADRE = {"actividades.html": "alumnos.html", "juegos.html": "alumnos.html", "cuentos.html": "alumnos.html",
         "calma.html": "alumnos.html", "comunicacion.html": "alumnos.html", "vida-diaria.html": "alumnos.html",
         "diario.html": "familias.html", "buzon.html": "familias.html", "galeria.html": "alumnos.html", "dua.html": "docentes.html", "glosario.html": "docentes.html",
         "guia.html": "docentes.html", "silencio.html": "alumnos.html", "privacidad.html": "index.html", "creditos.html": "index.html", "app.html": "index.html", "lsm.html": "alumnos.html", "leo.html": "alumnos.html",
         "apps.html": "docentes.html", "leer.html": "docentes.html", "contexto.html": "docentes.html", "usicamm.html": "docentes.html", "panel.html": "docentes.html", "encuesta.html": "index.html"}
# Páginas que también cuelgan de otra sección que no es una puerta.
OTRO_PADRE = {}
# «¿Quién eres?»: a qué perfil le sirve cada entrada. Lo que no está aquí lo ven todos.
PERFIL_DE = {"alumnos.html": "alumno", "familias.html": "familia", "docentes.html": "maestra",
             "material.html": "familia maestra", "buzon.html": "familia maestra"}


def dp(h):
    """Atributo data-perfil para esconder lo que no le toca a quien visita."""
    return f' data-perfil="{PERFIL_DE[h]}"' if h in PERFIL_DE else ""


NOMBRE_PAGINA = {"lsm.html": "Manos que hablan", "leo.html": "¡Leo y escribo!", "caja.html": "Caja de herramientas",
                 "usicamm.html": "Prepárate para USICAMM", "usicamm-guia.html": "Guía de estudio"}


def padre_de(h):
    return PADRE.get(h, "familias.html" if h.startswith("familias-") else "lsm.html" if h.startswith("lsm-") else "leo.html" if h.startswith("leo-") else "")


def puertas_de(h):
    """Puertas (alumnos, familias, docentes) en las que sale una página. Primero la de costumbre (PADRE).
    Las de adentro (una unidad de señas, un cuento) heredan las de su sección."""
    padre = padre_de(h)
    if padre and padre not in HUBS:
        return puertas_de(padre)
    en = [hub for hub, (_, _, _, principales, mas) in HUBS.items() for t in principales + mas
          if any(x.split("#")[0] == h for x in ([p[0] for p in t[5]] if t[0] == "tema" else [t[0]]))]
    return list(dict.fromkeys(([padre] if padre in HUBS else []) + en))


def tarjeta_puerta(t):
    """Una tarjeta de puerta: enlace sencillo o tema con varias páginas adentro."""
    if t[0] == "tema":
        _, e, titulo, x, c, paginas = t
        i = "tema-" + slug(titulo)
        enlaces = "".join(f'<li><a href="{h}">{esc(n)}</a></li>' for h, pe, n in paginas)
        return (f'<div class="seccion tema {c}" role="group" aria-labelledby="{i}">{pintura(OBJETO.get(titulo) or planta_de(titulo))}'
                f'<strong id="{i}">{esc(titulo)}</strong><small>{esc(x)}</small><ul class="tema-enlaces">{enlaces}</ul></div>')
    h, e, titulo, x, c = t
    return (f'<a class="seccion {c}" href="{h}">{pintura(OBJETO.get(h) or OBJETO.get(titulo) or planta_de(titulo))}'
            f'<strong>{esc(titulo)}</strong><small>{esc(x)}</small></a>')


def puertas(hub):
    """Tarjetas grandes de una puerta (alumnos, familias o docentes) y el resto plegado en «Ver más»."""
    _, _, _, principales, mas = HUBS[hub]
    html_ = '<div class="rejilla puertas-sub">' + "".join(tarjeta_puerta(t) for t in principales) + "</div>"
    if mas:
        html_ += (f'<details class="ver-mas"><summary><span aria-hidden="true">➕</span> Ver más <small>({len(mas)})</small></summary>'
                  '<div class="rejilla puertas-sub">' + "".join(tarjeta_puerta(t) for t in mas) + "</div></details>")
    return html_

NIVELES = {"preescolar": "Preescolar", "primaria": "Primaria", "secundaria": "Secundaria",
           "familias": "Familias", "maestros": "Maestros", "todos": "Todos"}
TIPOS_MATERIAL = {"ficha": "Ficha", "cuadernillo": "Cuadernillo", "guia": "Guía",
                  "juego-imprimible": "Juego para imprimir", "lista": "Lista de cotejo", "formato": "Formato"}
# Lo rehace herramientas/material/datos.py cada vez que cambia un PDF.
MATERIAL_DATOS = json.loads((CONTENIDO / "material-datos.json").read_text(encoding="utf-8"))
MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre",
         "octubre", "noviembre", "diciembre"]


def esc(t):
    return html.escape(str(t), quote=True)


def md(t):
    return markdown.markdown(str(t or ""), extensions=["extra", "sane_lists", "md_in_html", "attr_list"])


def slug(t):
    t = unicodedata.normalize("NFKD", str(t)).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-zA-Z0-9]+", "-", t).strip("-").lower()


def fecha_larga(d):
    if isinstance(d, str):
        d = date.fromisoformat(d)
    return f"{d.day} de {MESES[d.month - 1]} de {d.year}"


def v(nombre):
    """Huella corta para que el navegador no use una copia vieja del archivo."""
    return hashlib.md5((ESTATICOS / nombre).read_bytes()).hexdigest()[:8]


def leer_md(nombre):
    texto = (CONTENIDO / nombre).read_text(encoding="utf-8")
    if texto.startswith("---"):
        _, meta, cuerpo = texto.split("---", 2)
        return yaml.safe_load(meta) or {}, cuerpo.strip()
    return {}, texto


def foto(completa=False):
    archivo = DOCENTE.get("foto") or "foto-provisional.svg"
    if completa and DOCENTE.get("foto_completa"):
        return (f'<img class="foto foto-completa" src="{esc(DOCENTE["foto_completa"])}" '
                f'alt="Foto de la maestra {esc(DOCENTE["nombre"])}" width="720" height="959">')
    return f'<img class="foto" src="{esc(archivo)}" alt="Foto de la maestra {esc(DOCENTE["nombre"])}" width="200" height="200">'


def firebase_listo():
    fb = SITIO.get("firebase") or {}
    return bool(fb.get("apiKey"))


def clase_js():
    """Clase en vivo (estaticos/clase.js) en todas las páginas: solo actúa si el alumno tiene código y la maestra empezó una clase."""
    fb = SITIO.get("firebase") or {}
    cfg = f'<script>window.TF_FB={json.dumps(fb, ensure_ascii=False)};</script>' if firebase_listo() else ""
    return f'\n{cfg}<script src="clase.js?v={v("clase.js")}" data-nube="nube.js?v={v("nube.js")}" defer></script>'


# Va en la cabecera: en el celular queda arriba y no tapa el contenido; en computadora flota abajo a la derecha.
BOTON_ACC = ('<button class="acc-boton" type="button" aria-label="Ajustes para ver y escuchar mejor" aria-expanded="false" aria-controls="acc-panel">'
             + (ESTATICOS / "iconos/person-arms-spread.svg").read_text(encoding="utf-8").replace("<svg ", '<svg width="28" height="28" aria-hidden="true" ', 1) + "</button>")
LUPA = ('<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true">'
        '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>')
COMPARTIR = ('<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
             '<circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="m8.4 10.7 7.2-4.2M8.4 13.3l7.2 4.2"/></svg>')

PANEL_ACC = """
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
  <button type="button" class="opcion" data-opcion="silencio">🔕 Sin efectos de sonido</button>
  <button type="button" class="opcion" id="acc-leer" aria-pressed="false">🔊 Escuchar esta página</button>
  <button type="button" class="opcion" id="acc-reiniciar">↩️ Volver a como estaba</button>
</div>
<div class="proyectar-pill" role="status"><span>📽️ Modo proyectar<span class="pill-largo">: lo privado está oculto</span></span><button type="button" class="boton chico" id="proyectar-salir">Salir</button></div>"""

# Se aplica antes de pintar la página para que no parpadee.
PRE = ('<script>try{var a=JSON.parse(localStorage.getItem("tf-ajustes")||"{}"),h=document.documentElement;'
       'if(a.tam===1)h.classList.add("letra-grande");if(a.tam===2)h.classList.add("letra-enorme");'
       'if(a.contraste)h.classList.add("contraste");if(a.facil)h.classList.add("facil");'
       'if(a.calma)h.classList.add("calma");'
       'var q=location.search;if(/[?&]proyectar=1/.test(q))localStorage.setItem("tf-proyectar","1");'
       'if(/[?&]proyectar=0/.test(q))localStorage.removeItem("tf-proyectar");'
       'if(localStorage.getItem("tf-proyectar")==="1")h.classList.add("proyectando");'
       'var p=(JSON.parse(localStorage.getItem("tf-perfil")||"[]")||[]).filter(function(x){return /^(alumno|familia|maestra)$/.test(x)});if(p.length&&p.length<3){h.classList.add("perfil-elegido");'
       'var st=document.createElement("style");st.id="tf-perfil-css";st.textContent="[data-perfil]"+p.map(function(x){return\':not([data-perfil~="\'+x+\'"])\'}).join("")+"{display:none!important}";'
       'document.head.appendChild(st)}}catch(e){}</script>')


CUERPO_LLUVI = "M122 16 C120 50 174 94 174 148 C174 192 144 216 108 216 C72 216 42 192 42 148 C42 98 94 70 122 16Z"
GOTA_TEMPORIZADOR = (
    '<svg class="t-svg" viewBox="-14 6 244 236" aria-hidden="true"><defs><clipPath id="t-clip"><path d="' + CUERPO_LLUVI + '"/></clipPath>'
    '<linearGradient id="t-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9ecff"/><stop offset="1" stop-color="#6fc0f2"/></linearGradient></defs>'
    '<ellipse cx="108" cy="230" rx="74" ry="8" fill="#2b2150" opacity=".16"/>'
    '<path d="M80 204 C70 222 98 230 100 212Z" fill="#a98be6" stroke="#2b2150" stroke-width="4.5"/><path d="M136 204 C146 222 118 230 116 212Z" fill="#a98be6" stroke="#2b2150" stroke-width="4.5"/>'
    '<path d="' + CUERPO_LLUVI + '" fill="#fff"/>'
    '<g clip-path="url(#t-clip)"><g id="t-agua"><path d="M0 16 Q30 8 60 16 T120 16 T180 16 T240 16 V260 H0Z" fill="url(#t-grad)"/>'
    '<path d="M0 16 Q30 8 60 16 T120 16 T180 16 T240 16" stroke="#7cc4ef" stroke-width="3" fill="none"/></g></g>'
    '<path d="' + CUERPO_LLUVI + '" fill="none" stroke="#2b2150" stroke-width="5.5" stroke-linejoin="round"/>'
    '<path d="M70 144 Q84 156 98 144" stroke="#2b2150" stroke-width="5.5" fill="none" stroke-linecap="round"/>'
    '<path d="M118 144 Q132 156 146 144" stroke="#2b2150" stroke-width="5.5" fill="none" stroke-linecap="round"/>'
    '<ellipse cx="70" cy="170" rx="12" ry="6.5" fill="#ffd86b" opacity=".8"/><ellipse cx="150" cy="170" rx="12" ry="6.5" fill="#ffd86b" opacity=".8"/>'
    '<path d="M100 178 Q108 184 116 178" stroke="#2b2150" stroke-width="4.5" fill="none" stroke-linecap="round"/></svg>')

# «Volver» y el menú siguen la puerta por la que se entró (solo en esta pestaña). Sin puerta visitada, la de su perfil;
# si no, la de costumbre. Va dentro de la página para que el menú no cambie a la vista.
PUERTA = ('<script>function TF_puerta(a,ps){try{var s=sessionStorage,T=TF_puerta;if(a){T.a=a;T.p=ps;'
          'if(a==="index.html"){s.removeItem("tf-puerta");s.removeItem("tf-seccion")}else if(/^(alumnos|familias|docentes).html$/.test(a)){s.setItem("tf-puerta",a);s.removeItem("tf-seccion")}'
          'else if(a==="lsm.html"||a==="aprende.html")s.setItem("tf-seccion",a);'
          'var v=document.querySelector("main .volver[data-a]"),n=v&&JSON.parse(v.dataset.a);'
          'var q={alumno:"alumnos.html",familia:"familias.html",maestra:"docentes.html"},f=(JSON.parse(localStorage.getItem("tf-perfil")||"[]")||[]).map(function(x){return q[x]}).filter(Boolean);'
          'var ok=ps.filter(function(x){return !f.length||f.indexOf(x)>=0}),d=s.getItem("tf-puerta");T.d=ok.indexOf(d)>=0?d:ok[0]||ps[0];'
          'if(n){var c=s.getItem("tf-seccion"),h=n[c]?c:n[T.d]?T.d:"";if(h){v.setAttribute("href",h);v.textContent="← "+n[h]}}}'
          'if(T.p.length>1)document.querySelectorAll("#menu a,.barra-abajo a").forEach(function(x){if(x.getAttribute("href")===T.d)x.setAttribute("aria-current","page");else x.removeAttribute("aria-current")})}catch(e){}}'
          # Con «Atrás» el navegador puede mostrar la página guardada sin volver a correrla.
          'addEventListener("pageshow",function(e){var T=TF_puerta;if(e.persisted&&T.a){if(T.p.length)sessionStorage.setItem("tf-puerta",T.d);T(T.a,T.p)}})</script>')

# Páginas que no se muestran en modo proyectar (datos de alumnos o de familias).
PRIVADAS = {"panel.html", "diario.html", "buzon.html"}
CUBIERTA = ('<section class="cubierta-proyectar tarjeta"><p class="cubierta-emoji" aria-hidden="true">📽️🙈</p>'
            '<h1>Esta página no se proyecta</h1><p>Tiene información privada de alumnos o familias. Mientras el modo proyectar esté prendido, aquí no se ve nada.</p>'
            '<div class="botones centro">'
            '<button type="button" class="boton sec" data-proyectar-salir>Salir del modo proyectar</button></div></section>')

# ===== Pinturas e iconos =====
# Las pinturas salen de herramientas/visual (estaticos/visual); los iconos de línea son de Phosphor (estaticos/iconos).
def icono(nombre, px=24):
    svg = (ESTATICOS / "iconos" / f"{nombre}.svg").read_text(encoding="utf-8")
    return svg.replace("<svg ", f'<svg width="{px}" height="{px}" aria-hidden="true" ', 1)


ICONO_MENU = {"index.html": "house", "alumnos.html": "student", "familias.html": "house-line", "docentes.html": "chalkboard-teacher", "avisos.html": "megaphone",
              "material.html": "books", "acerca.html": "flower-tulip", "app.html": "device-mobile"}
# Pintura de cada tarjeta: por dirección o, en los temas, por título. Lo que falte recibe una planta.
OBJETO = {"actividades.html": "regadera", "juegos.html": "trompo", "Leer y escribir": "libro", "Comunicarnos": "telefono", "Estar tranquilo": "taza",
          "vida-diaria.html": "cepillo", "galeria.html": "pintura", "perfil.html": "mochila", "Aprende jugando": "lupa", "aprende.html": "lupa", "buzon.html": "sobre",
          "diario.html": "cuaderno", "Apoyos para la casa": "casa", "dua.html#familias": "retazos", "apps.html": "celular", "control-parental.html": "abaco",
          "tiempo-juntos.html": "bloques", "planear.html": "tabla", "panel.html": "llave", "Planear para todos": "retazos", "material.html": "tijeras",
          "usicamm.html": "birrete", "lsm.html": "salvia", "silencio.html": "audifonos", "caja.html": "caja", "ajustes.html": "regadera", "formatos.html": "cuaderno", "condiciones.html": "lupa", "fechas.html": "campana", "rubricas.html": "tabla", "barreras.html": "bloques",
          "alumnos.html": "mochila", "familias.html": "casa", "docentes.html": "tabla",
          "familias-primeros-pasos.html": "brote", "familias-en-casa.html": "taza", "familias-hablar-con-la-escuela.html": "tabla",
          "familias-jugar-es-aprender.html": "papalote", "familias-derechos.html": "campana"}
# Encabezados: escena ancha con lugar para el texto, o escena a un lado. Lo demás lleva un objeto o una planta.
ESCENA_ANCHA = {"Juegos": "juegos", "¡Leo y escribo!": "leer", "Rincón de calma": "calma"}
ESCENA_LADO = {"Para alumnos": "alumnos", "Para familias": "familias", "Para maestros": "maestros", "Material": "material"}
OBJETO_CABEZA = {"Mis actividades": "regadera", "Cuentos sociales": "libro", "Buscar": "lupa", "Buzón de dudas": "sobre", "Diario de logros": "cuaderno",
                 "Planeación rápida": "tabla", "Caja de herramientas": "caja", "Galería de trabajos": "pintura", "Vida diaria": "cepillo", "Guardar silencio": "audifonos",
                 "Aprende jugando": "lupa", "Prepárate para USICAMM": "birrete", "Control parental": "abaco", "Tiempo juntos": "bloques", "Mi perfil": "mochila",
                 "Tecnología que incluye": "celular", "Leer para comprender": "libro", "Glosario": "lupa", "Avisos": "campana", "Instalar app": "celular",
                 "Hablo con dibujos": "telefono", "Análisis del contexto": "casa", "Encuesta sobre la escuela": "tabla", "Sin internet": "telefono", "Banco de ajustes razonables": "regadera", "Formatos editables": "cuaderno", "Guías rápidas por condición": "lupa",
                 "Calendario de fechas inclusivas": "campana", "Rúbricas DUA": "tabla", "Clasificar las barreras para el aprendizaje y la participación": "bloques", "Manos que hablan": "salvia"}
PLANTAS = ["nopal", "girasol", "biznaga", "cempasuchil", "dalia", "brote", "maguey", "salvia"]


def pintura(nombre, clase="pintura", carga="lazy"):
    return f'<img class="{clase}" src="visual/{nombre}.webp" alt="" loading="{carga}" decoding="{"sync" if carga == "eager" else "async"}">'


def planta_de(texto):
    """Siempre la misma planta para el mismo texto."""
    return PLANTAS[int(hashlib.md5(texto.encode()).hexdigest(), 16) % len(PLANTAS)]


# Los títulos ya no abren con emoji (los de juegos y pictogramas sí se quedan).
EMOJI_H2 = re.compile("(<h2[^>]*>)\\s*(?:<span aria-hidden=\"true\">[^<]{1,12}</span>|[\U0001F000-\U0001FAFF\u2190-\u2BFF\uFE0F\u200D]+)\\s*(?=[^<\\s])")


def logo():
    return (f'<img src="visual/marca.webp" alt="" width="52" height="40"><span class="marca-txt">'
            f'<span class="marca-nombre">{esc(SITIO["nombre"])}</span><small>{esc(SITIO["lema"])}</small></span>')


def pagina(archivo, titulo, cuerpo, descripcion="", indexar=True, scripts="", pagina_id="", ancho=False):
    titulo_completo = f"{titulo} · {SITIO['nombre']}" if titulo else f"{SITIO['nombre']}: {SITIO['lema']}"
    desc = esc(" ".join((descripcion or SITIO["descripcion"]).split()))
    actual = ' aria-current="page"'
    padre, puertas_ = padre_de(archivo), puertas_de(archivo)
    en_menu = archivo in dict(MENU)
    marcadas = {archivo} if en_menu else {archivo, puertas_[0] if puertas_ else padre}
    menu = "".join(f'<li{dp(h)}><a href="{h}"{actual if h in marcadas else ""}><span class="ico">{icono(ICONO_MENU[h])}</span><span>{esc(t.split(" ", 1)[1])}</span></a></li>' for h, t in MENU) + (
        f'<li><button type="button" class="menu-perfil" data-perfil-cambiar><span class="ico">{icono("user-switch")}</span><span>¿Quién soy?</span></button></li>')
    barra = "".join(f'<a href="{h}"{dp(h)}{actual if h in marcadas else ""}><span class="ico">{icono(ICONO_MENU[h], 26)}</span><span>{t}</span></a>'
                    for h, e, t in BARRA) + ('<button class="menu-boton mas" type="button" aria-expanded="false" aria-controls="menu">'
                                             f'<span class="ico">{icono("list", 26)}</span><span>Más</span></button>')
    volver = ""
    if padre and padre != "index.html":
        def nombre(x):
            return HUBS[x][1] if x in HUBS else NOMBRE_PAGINA[x]
        # Una página puede estar en varias puertas: PUERTA (abajo) cambia el enlace y el menú a la de donde se vino.
        otras = puertas_ if padre in HUBS else [padre] + ([OTRO_PADRE[archivo]] if archivo in OTRO_PADRE else [])
        datos_v = f' data-a="{esc(json.dumps({x: nombre(x) for x in otras}, ensure_ascii=False))}"' if len(otras) > 1 else ""
        volver = f'<a class="volver" href="{padre}"{datos_v}>← {esc(nombre(padre))}</a>'
        if indexar and archivo not in PRIVADAS and puertas_[:1] != ["alumnos.html"]:
            volver = f'<div class="volver-fila">{volver}<button type="button" class="compartir" data-compartir hidden>{COMPARTIR} Compartir</button></div>'
    puerta_js = ""
    if archivo in HUBS or archivo in NOMBRE_PAGINA or archivo == "index.html" or len(puertas_) > 1 or archivo in OTRO_PADRE:
        puerta_js = f'<script>TF_puerta({json.dumps(archivo)},{json.dumps([] if en_menu else puertas_)})</script>'
    cuerpo = EMOJI_H2.sub(r"\1", volver + puerta_js + cuerpo)
    franja = f'<div class="franja">{esc(SITIO["aviso"])}</div>' if SITIO.get("aviso") and archivo == "index.html" else ""
    ruta = "" if archivo == "index.html" else archivo
    robots = "" if indexar else '<meta name="robots" content="noindex, nofollow">\n'
    datos_pagina = f' data-pagina="{pagina_id}"' if pagina_id else ""
    ld = ""
    if archivo == "index.html":
        sitio_ld = {"@context": "https://schema.org", "@type": "WebSite", "name": SITIO["nombre"], "url": SITIO["url"] + "/",
                    "description": " ".join(SITIO["descripcion"].split()), "inLanguage": "es-MX",
                    "author": {"@type": "Person", "name": DOCENTE["nombre"], "jobTitle": DOCENTE["titulo"]}}
        ld = '\n<script type="application/ld+json">' + json.dumps(sitio_ld, ensure_ascii=False).replace("</", "<\\/") + "</script>"
    return f"""<!DOCTYPE html>
<html lang="es-MX">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(titulo_completo)}</title>
<meta name="description" content="{desc}">
{robots}<link rel="canonical" href="{SITIO['url']}/{ruta}">
<meta property="og:site_name" content="{esc(SITIO['nombre'])}">
<meta property="og:locale" content="es_MX">
<meta property="og:title" content="{esc(titulo or titulo_completo)}">
<meta property="og:description" content="{desc}">
<meta property="og:type" content="website">
<meta property="og:url" content="{SITIO['url']}/{ruta}">
<meta property="og:image" content="{SITIO['url']}/compartir.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">{ld}
<meta name="theme-color" content="#fbefe2">
<link rel="icon" href="favicon.png" type="image/png">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="app/apple-180.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Florecemos">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
{PRE}
{PUERTA}
<link rel="preload" href="letras/grandstander.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="letras/andika-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="estilos.css?v={v('estilos.css')}">
<link rel="stylesheet" href="visual.css?v={v('visual.css')}">
</head>
<body>
<a class="saltar" href="#contenido">Saltar al contenido</a>
{franja}
<header class="cabecera">
  <div class="contenedor cab-arriba">
    <a class="marca" href="index.html" aria-label="Todos Florecemos, inicio">{logo()}</a>
    <a class="boton-buscar" href="buscar.html" data-buscar aria-label="Buscar en el sitio">{LUPA}<span>Buscar</span></a>
    {BOTON_ACC}
    <a class="boton boton-cab" href="buzon.html"{dp("buzon.html")}>{icono("envelope-simple", 22)} Buzón de dudas</a>
    <button class="menu-boton" type="button" aria-expanded="false" aria-controls="menu">☰ Menú</button>
  </div>
  <nav class="contenedor nav-iconos" aria-label="Menú principal">
    <ul class="menu" id="menu">{menu}</ul>
  </nav>
</header>
<main id="contenido"{' class="contenedor"' if not ancho else ' class="ancho"'}{datos_pagina}{' data-privada' if archivo in PRIVADAS else ''}>
{CUBIERTA if archivo in PRIVADAS else ''}{cuerpo}
</main>
<footer class="pie">
  <div class="pie-paisaje" aria-hidden="true"></div>
  <div class="pie-verde">
    <div class="contenedor pie-rejilla">
      <div class="pie-marca">
        <a class="marca marca-pie" href="index.html">{logo()}</a>
        <p>{esc(DOCENTE['titulo'])}. {esc(DOCENTE['lugar'])}.</p>
      </div>
      <div>
        <h2>Para entrar rápido</h2>
        <ul><li{dp("alumnos.html")}><a href="alumnos.html">Alumnos</a></li><li{dp("familias.html")}><a href="familias.html">Familias</a></li><li{dp("docentes.html")}><a href="docentes.html">Maestros</a></li><li><a href="avisos.html">Avisos</a></li><li{dp("material.html")}><a href="material.html">Material</a></li><li><button type="button" class="enlace-boton" data-perfil-cambiar>¿Quién soy?</button></li></ul>
      </div>
      <div>
        <h2>Contacto</h2>
        <ul><li>{esc(DOCENTE['lugar'])}</li><li{dp("buzon.html")}><a href="buzon.html">Buzón de dudas</a></li>{f'<li><a href="mailto:{esc(SITIO["contacto"])}">{esc(SITIO["contacto"])}</a></li>' if SITIO.get("contacto") else ""}<li><a href="acerca.html">Conóceme</a></li></ul>
      </div>
    </div>
    <div class="contenedor pie-abajo">
      <p>© {date.today().year} {esc(SITIO['nombre'])} · {esc(DOCENTE['nombre'])}</p>
      <p><a href="privacidad.html">Aviso de privacidad</a><span data-perfil="maestra"> · <a href="panel.html" rel="nofollow">Panel de la maestra</a></span></p>
      <p class="creditos">Emoji: <a href="https://github.com/jdecked/twemoji" rel="noopener">Twemoji</a>, licencia CC BY 4.0. Pictogramas: Sergio Palao, <a href="https://arasaac.org" rel="noopener">ARASAAC</a> (Gobierno de Aragón), CC BY-NC-SA. Pinturas hechas con ayuda de inteligencia artificial. <a href="creditos.html">Fuentes y licencias</a></p>
    </div>
  </div>
</footer>
<nav class="barra-abajo" aria-label="Accesos rápidos">{barra}</nav>{"<script>TF_puerta()</script>" if puerta_js else ""}
{PANEL_ACC}
<script>window.TF_TW="{TW}";</script>
<script src="sitio.js?v={v('sitio.js')}" data-buscar-js="buscar.js?v={v('buscar.js')}" data-indice="buscar.json?v=__INDICE__" defer></script>{clase_js()}
{scripts}
</body>
</html>
"""


MOTIVOS = {"triste": "😢 Estoy triste", "molestan": "😠 Alguien me molesta o me lastima", "miedo": "😨 Tengo miedo",
           "casa": "🏠 Pasa algo en mi casa", "cuerpo": "🤒 Me siento mal del cuerpo", "hablar": "🗣️ Quiero hablar con mi maestra"}


def datos_js(con_juegos=False, con_panel=False, con_contexto=False):
    """Datos que necesitan los scripts de juegos y del panel."""
    def j(x):
        return json.dumps(x, ensure_ascii=False).replace("</", "<\\/")
    fb = SITIO.get("firebase") or {}
    partes = [f"window.TF_FIREBASE={j(fb if firebase_listo() else None)};"]
    contexto = [dict(x, id=slug(x["animal"])) for x in CONTEXTOS.get("contexto", [])]
    gustos = [dict(x, id=slug(x["animal"])) for x in CONTEXTOS.get("gustos", [])]
    if con_contexto or con_panel:
        partes.append(f"window.TF_CONTEXTO={j({k: CONTEXTO[k] for k in ('escala', 'semaforo', 'dimensiones', 'familias')})};")
    if con_juegos:
        partes.append(f"window.TF_JUEGOS={j(JUEGOS)};")
        partes.append(f"window.TF_IDENTIDAD={j(CONTEXTOS.get('identidad', []))};")
        partes.append(f"window.TF_MOTIVOS={j(MOTIVOS)};")
    if con_panel:
        partes.append(f"window.TF_CONTEXTOS={j({'contexto': contexto, 'gustos': gustos, 'identidad': CONTEXTOS.get('identidad', [])})};")
        act = {}
        for tipo, bancos in JUEGOS.items():
            for b in bancos:
                act[f"{tipo}:{b['id']}"] = {"t": b["titulo"], "n": b.get("nivel", "todos"), "k": tipo, **({"g": b["gusto"]} if b.get("gusto") else {})}
        partes.append(f"window.TF_ACTIVIDADES={j(act)};")
        for l in LEO["lecciones"]:
            act[f"leo:{l['id']}"] = {"t": l["titulo"], "n": "todos", "k": "leo", "u": f"leo-{l['id']}.html"}
        for u in LSM["unidades"]:
            act[f"lsm:{u['n']}"] = {"t": f"Señas {u['n']}: {u['titulo']}", "n": "todos", "k": "lsm", "u": f"lsm-{u['n']}.html"}
        partes.append(f"window.TF_DOCENTE={j(DOCENTE.get('nombre', ''))};")
        partes.append(f"window.TF_DOCENTE_DATOS={j({'nombre': DOCENTE.get('nombre', ''), 'titulo': DOCENTE.get('titulo', ''), 'lugar': DOCENTE.get('lugar', '')})};")
        partes.append("window.TF_LEER=" + j({
            "niveles": [{k: n[k] for k in ("id", "emoji", "titulo", "lema", "preguntas")} for n in LEER["niveles"]],
            "actividades": [{"n": x["nivel"], "e": x["emoji"], "t": x["titulo"], "q": x["que"], "aj": x["ajuste"], "j": x.get("juego", "")} for x in LEER["actividades"]],
            "juegos": [{"id": "trivia:" + t["id"], "t": t["titulo"], "n": t.get("nivel", "todos")} for t in comprension_ids()],
            "aspectos": LEER["rubrica"]["aspectos"], "escala": LEER["rubrica"]["niveles"]}) + ";")
        partes.append(f"window.TF_MOTIVOS={j(MOTIVOS)};")
        partes.append("window.TF_MI_MATERIAL=" + j([{"t": m["titulo"], "d": m.get("descripcion", ""), "u": "maestra/" + m["archivo"]} for m in MATERIAL_MAESTRA]) + ";")
        partes.append("window.TF_MATERIAL=" + j([{"k": m["archivo"].replace(".", "_"), "t": m["titulo"], "n": m.get("nivel", "todos"), "u": "material/" + m["archivo"]} for m in MATERIAL]) + ";")
    return "<script>" + "".join(partes) + "</script>"


def scripts_nube(*extra):
    s = f'<script src="nube.js?v={v("nube.js")}"></script>\n<script src="jardin.js?v={v("jardin.js")}"></script>'
    for e in extra:
        s += f'\n<script src="{e}?v={v(e)}"></script>'
    return s


def cabeza(emoji, titulo, texto, color="lavanda"):
    """Encabezado de cada página. La pintura sale del título (ver OBJETO_CABEZA); emoji y color ya no se dibujan aquí."""
    if titulo in ESCENA_ANCHA:
        n = ESCENA_ANCHA[titulo]
        return (f'<section class="escena e-{n}">{pintura(n, "escena-foto", "eager")}'
                f'<div class="contenedor"><div class="escena-txt"><h1>{esc(titulo)}</h1><p>{esc(texto)}</p></div></div></section>')
    if titulo in ESCENA_LADO:
        return f'<section class="cabeza-lado"><div><h1>{esc(titulo)}</h1><p>{esc(texto)}</p></div>{pintura(ESCENA_LADO[titulo], "lado-foto", "eager")}</section>'
    return f'<section class="cabeza-simple"><div><h1>{esc(titulo)}</h1><p>{esc(texto)}</p></div>{pintura(OBJETO_CABEZA.get(titulo) or planta_de(titulo), "pintura", "eager")}</section>'


TIPO_JUEGO = {"memorama": ("🎴", "Memorama", "rosa"), "trivia": ("❓", "Trivia", "cielo"), "sopa": ("🔤", "Sopa de letras", "amarillo"),
              "clasifica": ("🧺", "Clasifica", "menta"), "ordena": ("🔢", "Pon en orden", "lavanda"), "cuenta": ("🖐️", "Cuenta", "durazno"), "vof": ("⚖️", "Verdadero o falso", "cielo"),
              "camino": ("🧭", "El camino de Lluvi", "menta")}


def revisar_juegos():
    """Cada juego lleva su dibujo y no hay dos con el mismo nombre dentro de un tipo: en la lista se verían iguales."""
    for tipo, bancos in JUEGOS.items():
        vistos = {}
        for b in bancos:
            if not b.get("emoji"):
                raise SystemExit(f"juegos.yaml: {tipo}:{b['id']} no tiene emoji propio")
            if b["titulo"].lower() in vistos:
                raise SystemExit(f"juegos.yaml: {tipo}:{b['id']} se llama igual que {vistos[b['titulo'].lower()]}")
            vistos[b["titulo"].lower()] = b["id"]
            for p in b.get("pasos", []) if tipo == "ordena" else []:
                if p[0].startswith("dibujos/") and not (ESTATICOS / p[0]).exists():
                    raise SystemExit(f"juegos.yaml: falta estaticos/{p[0]}")


def revisar_caminos():
    """Cada mapa del camino de Lluvi debe tener una Lluvi, una flor y una solución (con el máximo de flechas, si lo tiene)."""
    from collections import deque
    for b in JUEGOS.get("camino", []):
        for n, x in enumerate(b["mapas"], 1):
            m, maxi = (x["m"], x.get("max")) if isinstance(x, dict) else (x, None)
            donde = f"camino:{b['id']} mapa {n}"
            if len({len(f) for f in m}) != 1 or set("".join(m)) - set("LFRAG."):
                raise SystemExit(f"{donde}: filas de distinto largo o letras raras")
            celdas = {(r, c): ch for r, f in enumerate(m) for c, ch in enumerate(f)}
            if sum(ch == "L" for ch in celdas.values()) != 1 or sum(ch == "F" for ch in celdas.values()) != 1:
                raise SystemExit(f"{donde}: necesita una L y una F")
            gotas = [p for p, ch in celdas.items() if ch == "G"]
            ini = next(p for p, ch in celdas.items() if ch == "L")
            todo, cola, visto, largo = (1 << len(gotas)) - 1, deque([(ini, 0, 0)]), set(), None
            while cola:
                p, mk, d = cola.popleft()
                if (p, mk) in visto:
                    continue
                visto.add((p, mk))
                if celdas[p] == "F" and mk == todo:
                    largo = d
                    break
                for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    q = (p[0] + dr, p[1] + dc)
                    if celdas.get(q, "R") in "RA":
                        continue
                    cola.append((q, mk | (1 << gotas.index(q)) if q in gotas else mk, d + 1))
            if largo is None:
                raise SystemExit(f"{donde}: no tiene solución")
            if maxi and largo > maxi:
                raise SystemExit(f"{donde}: el camino más corto usa {largo} flechas y el máximo es {maxi}")


def juego_del_dia():
    """Un juego por nivel que cambia cada día (hora de México). Lo elige el navegador."""
    listas = {}
    for n in ("preescolar", "primaria", "secundaria"):
        l = []
        for tipo, bancos in JUEGOS.items():
            if tipo not in TIPO_JUEGO:
                continue
            for b in bancos:
                if b.get("nivel", "todos") in (n, "todos"):
                    l.append([f"{tipo}:{b['id']}", b.get("emoji") or TIPO_JUEGO[tipo][0], b["titulo"], TIPO_JUEGO[tipo][1], TIPO_JUEGO[tipo][2]])
        # Mezcla fija para que no salgan seguidos los del mismo tipo.
        l.sort(key=lambda x: hashlib.md5(x[0].encode()).hexdigest())
        listas[n] = l
    datos = json.dumps(listas, ensure_ascii=False).replace("</", "<\\/")
    tarjetas = "".join(
        f'<a class="act jd" data-nivel="{n}" href="juegos.html"><span class="act-emoji" aria-hidden="true"></span><strong></strong>'
        f'<small>{NIVELES[n]}</small></a>' for n in listas)
    return (f'<section id="juego-dia" class="juego-dia"><h2>🎲 Juegos del día</h2>'
            f'<p class="suave">Cambian cada día. Elige el de tu nivel.</p><div class="rejilla-act">{tarjetas}</div></section>'
            "<script>(function(){var L=" + datos + ",d=Math.floor((Date.now()-216e5)/864e5);"
            "document.querySelectorAll('#juego-dia .jd').forEach(function(a){var l=L[a.dataset.nivel];if(!l||!l.length){a.remove();return;}"
            "var j=l[((d%l.length)+l.length)%l.length];a.href='juegos.html#jugar/'+j[0]+'/solo';a.classList.add(j[4]);"
            "a.querySelector('.act-emoji').textContent=j[1];a.querySelector('strong').textContent=j[2];"
            "a.querySelector('small').textContent=j[3]+' · '+a.querySelector('small').textContent;});})();</script>")


def portada():
    noticias = "".join(
        f'<a class="noticia" href="avisos.html"><span class="noticia-ico" aria-hidden="true">{a.get("emoji", "📣")}</span>'
        f'<span><strong>{esc(a["titulo"])}</strong><small>{esc(fecha_larga(a["fecha"]))} · {esc(a.get("grupo", "Todos"))}</small>'
        f'<span class="mas">Leer más</span></span></a>' for a in AVISOS[:2]) or '<p class="suave">Todavía no hay avisos.</p>'
    tarjetas = [("alumnos.html", "alumnos", "Soy alumno", "Juegos, cuentos, señas y mis actividades."),
                ("familias.html", "familias", "Soy familia", "Ideas, guías y herramientas para la casa."),
                ("docentes.html", "maestros", "Soy maestro", "DUA, estrategias, glosario y panel."),
                ("material.html", "material", "Material", "Fichas y cuadernillos para imprimir.")]
    tarjetas_html = "".join(
        f'<a class="camino" href="{h}"{dp(h)}><img src="visual/{g}.webp" alt="" width="960" height="640" decoding="async">'
        f'<strong>{esc(t)}</strong><span>{esc(x)}</span></a>' for h, g, t, x in tarjetas)
    porque = [("brote", "Pensado para todos", "Cada quien aprende a su ritmo"),
              ("biznaga", "Seguro y privado", "Sin nombres de alumnos en internet"),
              ("salvia", "Con señas y lectura fácil", "Letra grande, voz y alto contraste"),
              ("nopal", "Gratis", "Sin instalar nada")]
    porque_html = "".join(f'<li>{pintura(g)}<div><strong>{esc(t)}</strong><small>{esc(x)}</small></div></li>' for g, t, x in porque)
    cuerpo = f"""
<section class="heroe">
  <picture><source media="(max-width: 820px)" srcset="visual/portada-cel.webp"><img class="heroe-pintura" src="visual/portada.webp" width="1672" height="941" fetchpriority="high"
    alt="Cinco niñas y niños cuidan un jardín del semidesierto: una riega desde su silla de ruedas, uno siembra, una mira una biznaga en flor, otra carga una maceta y otro toca la hoja de un girasol"></picture>
  <div class="contenedor">
    <div class="heroe-texto">
      <h1>Aquí todos florecemos</h1>
      <p class="heroe-lema">Un lugar para aprender, crecer y brillar, cada quien a su ritmo.</p>
      <div class="heroe-botones"><a class="boton b-rosa" href="alumnos.html" data-perfil="alumno">Soy alumno</a><a class="boton b-borde" href="acerca.html">Conoce a la maestra</a></div>
    </div>
  </div>
</section>
<div class="contenedor">
  <section class="movil-hola">
    <img id="lluvi-hola-img" src="mascota/lluvi-feliz.svg" alt="" width="84" height="81">
    <div><p class="movil-hola-t" id="lluvi-hola">¡Hola! Soy Lluvi</p><p id="lluvi-hola-sub">¿Qué quieres hacer hoy?</p>
    <p class="lluvi-sena" hidden>🤟 La seña de hoy: <a id="lluvi-sena-a" href="lsm.html"></a></p></div>
  </section>
  <section class="seguir" id="seguir" data-privado hidden><a href="index.html"><span class="seguir-ico" aria-hidden="true"></span><span><small>Sigue donde te quedaste</small><strong></strong></span><span class="seguir-flecha" aria-hidden="true">→</span></a><button type="button" aria-label="Quitar «Sigue donde te quedaste»">✕</button></section>
  {atajos()}
  <h2 class="sr">¿Quién eres?</h2>
  <nav class="tarjetas-color caminos" aria-label="Elige tu camino">{tarjetas_html}</nav>
  <p class="perfil-aviso"><span class="perfil-solo">Estás viendo solo lo tuyo. </span><button type="button" class="enlace-boton" data-perfil-cambiar>¿Quién soy?</button></p>
  <section class="porque" aria-labelledby="porque-t">
    <h2 id="porque-t">¿Por qué Todos Florecemos?</h2>
    <ul>{porque_html}</ul>
  </section>
  <div class="bienvenida-rejilla">
    <section class="bienvenida">
      <h2>Bienvenidos a Todos Florecemos</h2>
      <div class="bienvenida-cuerpo">{foto()}<div><p>{esc(DOCENTE['saludo'])}</p><a class="boton b-azul" href="acerca.html">Conóceme</a></div></div>
    </section>
    <section class="noticias">
      <h2>Últimos avisos</h2>
      {noticias}
      <a class="ver-todos" href="avisos.html">Ver todos los avisos</a>
    </section>
  </div>
  {juego_del_dia()}
  {sena_del_dia()}
</div>
<section class="banda-galeria"><div class="contenedor">{pintura("dalia")}<div><h2>Cada quien a su ritmo, todos juntos</h2><a class="boton b-borde" href="galeria.html">Ver la galería</a></div></div></section>
"""
    return pagina("index.html", "", cuerpo, ancho=True)


def buzon():
    temas = [("tareas", "📝 Tareas"), ("aprendizaje", "📚 Cómo aprende"), ("conducta", "🙂 Conducta o emociones"),
             ("salud", "🩺 Salud o terapias"), ("sitio", "🛠️ Algo del sitio no funciona"), ("otro", "💬 Otra cosa")]
    cuerpo = (cabeza("📬", "Buzón de dudas", "Un espacio privado para escribirle a la maestra.", "amarillo")
              + '<section class="tarjeta cielo"><h2>Antes de escribir</h2><ul>'
              '<li><strong>Quién lo lee:</strong> la maestra y la persona que da soporte técnico al sitio. Nadie más.</li>'
              '<li><strong>Cuándo le responde:</strong> cuando pueda, en persona o por el medio que usen en la escuela. Aquí no llega la respuesta.</li>'
              '<li><strong>Qué no escribir:</strong> nombres completos, diagnósticos, direcciones ni teléfonos.</li>'
              '<li><strong>Si es urgente:</strong> no use el buzón. Llame a la escuela. En una emergencia, marque al 911.</li></ul></section>'
              + '<form id="buzon-form" class="tarjeta formulario" novalidate>'
              + '<label for="tema">¿Sobre qué es su duda?</label><select id="tema" name="tema">'
              + "".join(f'<option value="{k}">{t}</option>' for k, t in temas) + '</select>'
              + '<label for="mensaje">Su duda o comentario</label>'
              + '<textarea id="mensaje" name="mensaje" rows="5" maxlength="800" required></textarea>'
              + '<label for="contacto">¿Cómo le respondo? <span class="suave">(opcional)</span></label>'
              + '<input id="contacto" name="contacto" type="text" maxlength="80" autocomplete="off" placeholder="Ej. código del alumno o su grupo">'
              + '<small class="suave">Con el código o el grupo basta para que la maestra sepa a quién buscar.</small>'
              + '<button class="boton" type="submit">Enviar</button><p id="buzon-estado" role="status" aria-live="polite"></p></form>'
              + '<p class="suave">Puede pedir que se borre su mensaje. Más detalles en el <a href="privacidad.html">aviso de privacidad</a>.</p>')
    return pagina("buzon.html", "Buzón de dudas", cuerpo, "Buzón privado para que las familias envíen dudas a la maestra.",
                  scripts=datos_js() + scripts_nube("buzon.js"))


def galeria():
    cuerpo = (cabeza("🖼️", "Galería de trabajos", "Dibujos, maquetas y trabajos hechos por alumnos.", "lavanda")
              + '<div id="galeria" class="galeria" aria-live="polite"><p class="suave">Cargando…</p></div>'
              + '<p class="suave">Solo publicamos trabajos con permiso de la familia. No mostramos caras ni nombres.</p>')
    return pagina("galeria.html", "Galería de trabajos", cuerpo, "Trabajos de las alumnas y los alumnos.",
                  scripts=datos_js() + scripts_nube("galeria.js"))


def lsm_url(u, x):
    return x.get("u") or (u["cats"][0]["u"] if u["cats"] else "https://abcsenas.com/")


def lsm_video(x):
    """Video de la maestra Pamela (estaticos/senas/<v>.mp4), si lo hay."""
    return f'senas/{x["v"]}.mp4' if x.get("v") else ""


def video_sena(x, clase="sena-video"):
    v = x["v"]
    return (f'<div class="{clase}"><video src="senas/{v}.mp4" poster="senas/{v}.jpg" controls loop muted playsinline preload="none" width="360" height="640" '
            f'aria-label="Video de la seña {esc(x["p"])}"></video>'
            f'<button type="button" class="boton sec chico sena-lento" aria-pressed="false">🐢 Más lento</button></div>')


def sena_del_dia():
    todas = [[x["p"], lsm_url(u, x), u["n"], u["titulo"], x.get("v", "")] for u in LSM["unidades"] for x in u["senas"] if x.get("u") or x.get("v")]
    todas.sort(key=lambda x: hashlib.md5(x[0].encode()).hexdigest())
    datos = json.dumps(todas, ensure_ascii=False).replace("</", "<\\/")
    return ('<section id="sena-dia" class="tarjeta lavanda sena-dia"><div class="sena-lluvi-caja" aria-hidden="true"><p class="sena-burbuja">¡Hola! Hoy aprendemos esta seña.</p><img class="sena-lluvi" src="mascota/lluvi-feliz.svg" alt="" width="120" height="116"></div><h2>🤟 Seña del día</h2>'
            '<p class="sena-palabra"><strong></strong></p><p class="suave"></p>'
            '<div class="sena-video sena-dia-video" hidden><video controls loop muted playsinline preload="none" width="360" height="640"></video>'
            '<button type="button" class="boton sec chico sena-lento" aria-pressed="false">🐢 Más lento</button></div>'
            '<div class="botones"><a class="boton" target="_blank" rel="noopener">▶️ Ver el video</a><a class="boton sec">Ir a la unidad</a></div></section>'
            "<script>(function(){var L=" + datos + ",d=Math.floor((Date.now()-216e5)/864e5),s=L[((d%L.length)+L.length)%L.length],c=document.getElementById('sena-dia');"
            "c.querySelector('strong').textContent='«'+s[0]+'»';c.querySelector('.suave').textContent='Unidad '+s[2]+' · '+s[3];"
            "var a=c.querySelectorAll('.botones a');a[0].href=s[1];a[1].href='lsm-'+s[2]+'.html';"
            "if(s[4]){var cv=c.querySelector('.sena-dia-video'),vi=cv.querySelector('video');vi.src='senas/'+s[4]+'.mp4';vi.poster='senas/'+s[4]+'.jpg';vi.setAttribute('aria-label','Video de la seña '+s[0]);cv.hidden=false;a[0].hidden=true;}"
            "var h=new Date().getHours(),t=document.getElementById('lluvi-hola');"
            "c.querySelector('.sena-burbuja').textContent=(h>=5&&h<12?'¡Buenos días!':h>=12&&h<19?'¡Buenas tardes!':'¡Buenas noches!')+' Hoy aprendemos esta seña.';"
            "c.querySelector('.sena-lluvi').src='mascota/lluvi-'+(h>=5&&h<19?'feliz':'calma')+'.svg';"
            "if(t){"
            "var sal=h>=5&&h<12?'¡Buenos días! Soy Lluvi':h>=12&&h<19?'¡Buenas tardes! Soy Lluvi':'¡Buenas noches! Soy Lluvi';"
            "var cara=h>=5&&h<19?'feliz':'calma';t.textContent=sal;document.getElementById('lluvi-hola-img').src='mascota/lluvi-'+cara+'.svg';"
                        "if(h>=19||h<5)document.getElementById('lluvi-hola-sub').textContent='Ya casi es hora de descansar. ¿Un cuento?';"
            "var la=document.getElementById('lluvi-sena-a');la.textContent='«'+s[0]+'»';la.href='lsm-'+s[2]+'.html';la.parentNode.hidden=false;}"
            "})();</script>")


def lsm_hub():
    unidades = "".join(
        f'<a class="seccion {u["color"]}" href="lsm-{u["n"]}.html" data-lsm-u="{u["n"]}" data-lsm-tot="{len(u["senas"])}">'
        f'<span class="emoji" aria-hidden="true">{u["emoji"]}</span><strong>{u["n"]}. {esc(u["titulo"])}</strong>'
        f'<small>{len(u["senas"])} señas</small><span class="lsm-avance pastilla" hidden></span></a>' for u in LSM["unidades"])
    letras = "".join(f'<a class="lsm-letra" href="{u}" target="_blank" rel="noopener" ><span class="sr">Video de la letra </span>{esc(l)}<span class="sr"> (se abre en ABC Señas)</span></a>' for l, u in LSM["letras"])
    cultura = "".join(f'<li><span aria-hidden="true">{e}</span> <strong>{esc(t)}.</strong> {esc(x)}</li>' for e, t, x in LSM["cultura"])
    pasos = "".join(f'<li><span aria-hidden="true">{e}</span><small>{esc(t)}</small></li>' for e, t in LSM["pasos"])
    letras_js = json.dumps({l.lower(): u for l, u in LSM["letras"]}, ensure_ascii=False)
    palabras_js = json.dumps(LSM["deletreo"], ensure_ascii=False)
    cuerpo = (cabeza("🤟", "Manos que hablan", "Un primer acercamiento a la Lengua de Señas Mexicana, con videos y unidad por unidad.", "lavanda")
              + '<p class="tarjeta lavanda">🧏 <strong>Hasta dónde llega:</strong> aquí se aprende vocabulario básico para saludar y convivir. No forma intérpretes ni sustituye un curso con una persona Sorda. '
              'Las señas pueden cambiar de una región a otra. Los videos con el botón ▶️ se abren en ABC Señas, que es otra página.</p>'
              + sena_del_dia()
              + f'<h2>¿Cómo se aprende?</h2><ol class="pictos">{pasos}</ol>'
              + f'<h2>Unidades</h2><div class="rejilla">{unidades}</div>'
              + f'<h2>✋ El abecedario</h2><p>Toca una letra para ver su video. También está el <a href="{LSM["abecedario"]}" target="_blank" rel="noopener">abecedario completo</a> y los <a href="{LSM["numeros"]}" target="_blank" rel="noopener">números</a>.</p>'
              + f'<div class="letras">{letras}</div>'
              + '<section class="tarjeta amarillo" id="deletreo"><h2>🔤 Practica el deletreo</h2>'
              '<p>Deletrea esta palabra con las manos. Si no recuerdas una letra, tócala para ver su video.</p>'
              '<p class="deletreo-palabra" aria-live="polite"></p><div class="letras deletreo-letras"></div>'
              '<button type="button" class="boton sec" id="otra-palabra">🔄 Otra palabra</button></section>'
              + '<h2>🎲 Juegos de señas</h2><div class="rejilla-act">'
              '<a class="act amarillo" href="juegos-senas.html#adivina"><span class="act-emoji" aria-hidden="true">🔍</span><strong>Adivina la seña</strong><small>Con los videos de la maestra</small></a>'
              '<a class="act lavanda" href="juegos-senas.html#memorama"><span class="act-emoji" aria-hidden="true">🎴</span><strong>Memorama de señas</strong><small>Con los videos de la maestra</small></a>'
              '<a class="act cielo" href="juegos.html#jugar/vof:lsm-mitos/solo"><span class="act-emoji" aria-hidden="true">⚖️</span><strong>¿Es verdad? Lengua de señas</strong><small>Verdadero o falso</small></a>'
              '<a class="act rosa" href="juegos.html#jugar/trivia:lsm-convivir/solo"><span class="act-emoji" aria-hidden="true">❓</span><strong>Convivir en señas</strong><small>Trivia</small></a>'
              '<a class="act menta" href="juegos.html#jugar/clasifica:lsm-respeto/solo"><span class="act-emoji" aria-hidden="true">🧺</span><strong>¿Cómo se dice con respeto?</strong><small>Clasifica</small></a></div>'
              + f'<details class="tarjeta plegable"><summary>🧏 Convivir con la comunidad Sorda</summary><ul class="lista-cultura">{cultura}</ul></details>'
              + f'<p class="suave">{esc(LSM["intro"])} {esc(LSM["aviso"])}</p>'
              + f"<script>window.TF_LETRAS={letras_js};window.TF_DELETREO={palabras_js};</script>")
    return pagina("lsm.html", "Manos que hablan", cuerpo, "Aprende Lengua de Señas Mexicana: 17 unidades con videos, abecedario, deletreo y juegos.",
                  scripts=datos_js() + scripts_nube("lsm.js"))


def lsm_unidad(u):
    n = u["n"]
    senas = "".join(
        f'<li class="sena{" con-video" if x.get("v") else ""}"><strong>{esc(x["p"])}</strong>'
        + (video_sena(x) if x.get("v") else
           f'<a class="boton sec chico" href="{esc(lsm_url(u, x))}" target="_blank" rel="noopener" >▶️ {"Ver video" if x.get("u") else "Buscar en la categoría"}<span class="sr">: {esc(x["p"])} (se abre en otra pestaña)</span></a>')
        + f'<label class="check"><input type="checkbox" data-lsm="{n}:{i}"> Ya la aprendí</label></li>'
        for i, x in enumerate(u["senas"]))
    cats = "".join(f'<a class="boton sec chico" href="{esc(c["u"])}" target="_blank" rel="noopener">📂 {esc(c["n"])}</a>' for c in u["cats"])
    frases = "".join(f'<li><span class="glosa">{esc(f["g"])}</span><small>«{esc(f["e"])}»</small></li>' for f in u["frases"])
    aprendi = "".join(f'<li><label class="check"><input type="checkbox" data-lsm-meta="{n}:{i}"> {esc(t)}</label></li>' for i, t in enumerate(u["aprendi"]))
    total = len(LSM["unidades"])
    nav = ('<nav class="botones lsm-nav" aria-label="Unidades">'
           + (f'<a class="boton sec" href="lsm-{n-1}.html">← Unidad {n-1}</a>' if n > 1 else "")
           + (f'<a class="boton sec" href="lsm-{n+1}.html">Unidad {n+1} →</a>' if n < total else "") + "</nav>")
    cuerpo = (cabeza(u["emoji"], f'Unidad {n}: {u["titulo"]}', u["sub"], u["color"])
              + f'<div class="lsm-progreso tarjeta" data-u="{n}" data-tot="{len(u["senas"])}" data-titulo="{esc(u["titulo"])}"><p aria-live="polite"></p><div class="barra"><span></span></div></div>'
              + f'<h2>Señas</h2><p class="suave">Mira el video, imita la seña frente a un espejo y márcala cuando ya te salga.</p><ul class="senas">{senas}</ul>'
              + (f'<h2>Más videos</h2><p class="suave">En estas categorías hay más señas del tema.</p><div class="botones">{cats}</div>' if cats else "")
              + (f'<details class="tarjeta plegable"><summary>💬 Frases para practicar</summary><p class="suave">Cada palabra en mayúsculas es una seña.</p><ul class="frases">{frases}</ul></details>' if frases else "")
              + (f'<details class="tarjeta plegable"><summary>✅ ¿Qué aprendí?</summary><ul class="lista-check">{aprendi}</ul></details>' if aprendi else "")
              + '<section class="tarjeta amarillo lsm-certificado" hidden><h2>🏅 ¡Terminaste la unidad!</h2>'
              '<p>Ya puedes descargar tu certificado. Reconoce que terminaste la unidad, no acredita un nivel de LSM. Tu nombre solo se escribe en la hoja: no se guarda en internet.</p>'
              '<label for="cert-nombre">Tu nombre</label><input id="cert-nombre" type="text" maxlength="40" autocomplete="off">'
              '<button type="button" class="boton" id="cert-boton">🖨️ Ver e imprimir mi certificado</button></section>'
              + nav)
    return pagina(f"lsm-{n}.html", f'Señas: {u["titulo"]}', cuerpo, f'Unidad {n} de Lengua de Señas Mexicana: {u["titulo"]}. {u["sub"]}',
                  scripts=datos_js() + scripts_nube("certificado.js", "lsm.js"))


LEO_GRUPOS = [("vocal", "Las vocales"), ("consonante", "Las consonantes"), ("trabada", "Sílabas trabadas")]


def vocal_de(sil):
    v = [c for c in unicodedata.normalize("NFD", sil.lower()) if c in "aeiou"]
    return v[-1] if v else ""


def burbujas(lista):
    return "".join(f'<button type="button" class="burbuja v-{vocal_de(x)}" data-di="{esc(x)}" data-lento>{esc(x)}</button>' for x in lista)


def letra_grande(l):
    if l["tipo"] == "vocal":
        return l["id"].upper() + l["id"]
    t = l["titulo"].replace("La letra ", "").replace("Sílabas ", "")
    return {"ca": "ca co cu", "ga": "ga go gu", "ll": "Ll ll", "ch": "Ch ch", "que": "que qui", "ce": "ce ci", "ge": "ge gi",
            "gue": "gue gui", "kwx": "K W X", "enie": "Ññ"}.get(l["id"], t if l["tipo"] == "trabada" else t.upper() + t)


def leo_hub():
    lec = LEO["lecciones"]
    grupos = ""
    for tipo, nombre in LEO_GRUPOS:
        tarj = "".join(f'<a class="leo-letra v-{l["id"] if tipo == "vocal" else ""}" href="leo-{l["id"]}.html" data-leo-id="{l["id"]}" '
                       f'>{esc(letra_grande(l))}<span class="sr">: {esc(l["titulo"])}</span></a>' for l in lec if l["tipo"] == tipo)
        grupos += f'<h3>{nombre}</h3><div class="leo-letras">{tarj}</div>'
    dibujos = [d for l in lec for d in l["dibujos"] if d[0]]
    datos = json.dumps({"silabas": LEO["silabas_juego"], "rimas": LEO["rimas"], "dibujos": dibujos}, ensure_ascii=False).replace("</", "<\\/")
    cuentos = [b for b in JUEGOS.get("trivia", []) if b["id"].startswith("leo-")]
    cuentos_html = "".join(f'<a class="act {["rosa", "cielo", "amarillo", "menta", "lavanda", "durazno"][i % 6]}" href="juegos.html#jugar/trivia:{b["id"]}/solo">'
                           f'<span class="act-emoji" aria-hidden="true">{b.get("emoji", "📖")}</span><strong>{esc(b["titulo"].replace("Ya leo: ", ""))}</strong><small>Lectura con preguntas</small></a>'
                           for i, b in enumerate(cuentos))
    hojas = [m for m in MATERIAL if m["archivo"].startswith("leo-")]
    hojas_html = "".join(f'<li><a href="material/{esc(m["archivo"])}" download>📄 {esc(m["titulo"].replace("¡Leo y escribo! ", ""))}</a></li>' for m in hojas)
    cuerpo = (cabeza("📖", "¡Leo y escribo!", "Escucha, lee y escribe: una letra a la vez y a tu ritmo.", "menta")
              + '<section class="tarjeta" id="leo-juegos"><h2>🎧 Juegos para escuchar</h2>'
              '<div class="chips-filtro" id="leo-juegos-chips" role="group" aria-label="Elige un juego">'
              '<button type="button" data-juego="silabas" aria-pressed="true">👏 Sílabas</button>'
              '<button type="button" data-juego="inicio" aria-pressed="false">👂 ¿Cómo empieza?</button>'
              '<button type="button" data-juego="rimas" aria-pressed="false">🎵 Rimas</button>'
              '<button type="button" data-juego="vocales" aria-pressed="false">🎨 Vocales</button>'
              '<button type="button" data-juego="forma" aria-pressed="false">🧩 Forma sílabas</button></div>'
              '<div id="leo-juego" class="leo-juego"></div></section>'
              + f'<h2 id="letras">🔤 Las letras</h2><p class="suave">Toca una para aprenderla. Las que ya terminaste se ponen con ⭐.</p>{grupos}'
              + f'<h2>📚 Ya leo cuentos</h2><div class="rejilla-act">{cuentos_html}</div>'
              + f'<details class="tarjeta plegable"><summary>🖨️ Hojas para imprimir</summary><ul>{hojas_html}</ul></details>'
              + f'<p class="suave">{esc(LEO["intro"])}</p>'
              + f"<script>window.TF_LEO={datos};</script>")
    return pagina("leo.html", "¡Leo y escribo!", cuerpo, "Lectoescritura para niñas y niños de 4 a 7 años: vocales, consonantes, sílabas trabadas, juegos y cuentos.",
                  scripts=datos_js() + scripts_nube("leo.js"))


def leo_leccion(i, l):
    lec = LEO["lecciones"]
    grupo = [x for x in lec if x["tipo"] == l["tipo"]]
    gtit = dict(LEO_GRUPOS)[l["tipo"]]
    dib = "".join(f'<li><button type="button" class="leo-dibujo" data-di="{esc(w)}"><span aria-hidden="true">{e}</span>{esc(w)}</button></li>' for e, w in l["dibujos"])
    sils = l.get("silabas") or ([l["id"]] if l["tipo"] == "vocal" else [])
    partes = [f'<section class="tarjeta"><h2>👀 Mira, escucha y repite</h2><p class="suave">Toca cada dibujo para oír la palabra.</p><ul class="leo-dibujos">{dib}</ul></section>']
    if l.get("silabas"):
        partes.append(f'<section class="tarjeta"><h2>🫧 Las sílabas</h2><p class="suave">Tócalas y repítelas en voz alta.</p><div class="burbujas">{burbujas(l["silabas"])}</div></section>')
        partes.append('<section class="tarjeta amarillo" id="cual-dice"><h2>🎯 ¿Cuál dice…?</h2><p>Escucha y toca la sílaba que oíste.</p>'
                      '<button type="button" class="boton cual-empezar">▶️ Jugar</button>'
                      '<button type="button" class="boton sec cual-meta" hidden>🔊 Escuchar otra vez</button>'
                      '<div class="burbujas cual-opciones"></div><p class="leo-aviso" role="status" aria-live="polite"></p></section>')
    if l.get("palabras"):
        pal = "".join(f'<button type="button" class="leo-palabra" data-di="{esc(w)}">{esc(w)}</button>' for w in l["palabras"])
        partes.append(f'<section class="tarjeta"><h2>📖 Lee las palabras</h2><p class="suave">Primero léela tú. Luego tócala para revisar.</p><div class="leo-palabras">{pal}</div></section>')
    if l.get("oraciones"):
        ora = "".join(f'<li><span>{esc(o)}</span> <button type="button" class="boton sec chico" data-di="{esc(o)}" aria-label="Escuchar: {esc(o)}">🔊</button></li>' for o in l["oraciones"])
        partes.append(f'<section class="tarjeta"><h2>✏️ Lee y copia en tu cuaderno</h2><ul class="leo-oraciones">{ora}</ul></section>')
    if l.get("maestra"):
        partes.append(f'<details class="tarjeta plegable"><summary>👩‍🏫 Para la maestra o la familia</summary><p>{esc(l["maestra"])}</p></details>')
    nav = ('<nav class="botones lsm-nav" aria-label="Letras">'
           + (f'<a class="boton sec" href="leo-{lec[i-1]["id"]}.html">← {esc(letra_grande(lec[i-1]))}</a>' if i > 0 else "")
           + (f'<a class="boton sec" href="leo-{lec[i+1]["id"]}.html">{esc(letra_grande(lec[i+1]))} →</a>' if i + 1 < len(lec) else "") + "</nav>")
    ids = json.dumps([x["id"] for x in grupo])
    cuerpo = (f'<div data-leccion="{l["id"]}" data-silabas="{esc(json.dumps(sils, ensure_ascii=False))}" data-grupo-ids="{esc(ids)}" data-grupo-titulo="{esc(gtit)}">'
              + f'<section class="tarjeta menta cabeza-seccion leo-cabeza"><span class="leo-grande v-{l["id"] if l["tipo"] == "vocal" else ""}" aria-hidden="true">{esc(letra_grande(l))}</span>'
              f'<div><h1>{esc(l["titulo"])}</h1><p>{esc(l["consejo"])}</p>'
              f'<button type="button" class="boton sec chico" data-di="{esc(l["consejo"])}">🔊 Escuchar</button></div></section>'
              + "".join(partes)
              + '<div class="centro"><button type="button" class="boton" id="leo-terminar">✅ ¡Ya me la sé!</button></div>'
              + f'<section class="tarjeta amarillo lsm-certificado leo-certificado" hidden><h2>🏅 ¡Terminaste {esc(gtit.lower())}!</h2>'
              '<p>Ya puedes descargar tu certificado. Tu nombre solo se escribe en la hoja: no se guarda en internet.</p>'
              '<label for="cert-nombre">Tu nombre</label><input id="cert-nombre" type="text" maxlength="40" autocomplete="off">'
              '<button type="button" class="boton" id="cert-boton">🖨️ Ver e imprimir mi certificado</button></section>'
              + nav + "</div>")
    return pagina(f"leo-{l['id']}.html", l["titulo"], cuerpo, f'¡Leo y escribo!: {l["titulo"]}. {l["consejo"]}',
                  scripts=datos_js() + scripts_nube("certificado.js", "leo.js"))


def ahora_mismo():
    """Lo que un alumno puede necesitar ya, antes que cualquier juego."""
    return ('<nav class="ahora" aria-label="Lo que necesito ahora">'
            '<a class="ahora-a rosa" href="comunicacion.html#necesito"><span aria-hidden="true">🙋</span>Pedir ayuda</a>'
            '<a class="ahora-a menta" href="calma.html"><span aria-hidden="true">🍃</span>Hacer una pausa</a>'
            '<a class="ahora-a cielo" href="comunicacion.html#agenda"><span aria-hidden="true">🗓️</span>Mi agenda</a></nav>')


# Portada: tres caminos cortos según «¿Quién eres?». Solo salen cuando ya eligió.
ATAJOS = {"alumno": ("🧒", "Mi día", [("actividades.html", "⭐", "Ver mi tarea"), ("comunicacion.html#necesito", "🙋", "Pedir ayuda"), ("calma.html", "🍃", "Hacer una pausa")]),
          "familia": ("🏡", "Para empezar en casa", [("familias-primeros-pasos.html", "🌱", "Primeros pasos"), ("control-parental.html", "👨‍👩‍👧", "Ver cómo va"), ("buzon.html", "📬", "Escribir a la maestra")]),
          "maestra": ("👩‍🏫", "Mi clase", [("panel.html", "🔐", "Abrir el panel"), ("planear.html", "⚡", "Planear una sesión"), ("ajustes.html", "🧰", "Buscar un ajuste")])}


def atajos():
    return "".join(
        f'<nav class="atajos" data-perfil="{k}" aria-label="{esc(t)}"><h2><span aria-hidden="true">{e}</span> {esc(t)}</h2><div>'
        + "".join(f'<a href="{h}"><span aria-hidden="true">{i}</span>{esc(n)}</a>' for h, i, n in xs) + '</div></nav>'
        for k, (e, t, xs) in ATAJOS.items())


def alumnos():
    cuerpo = (cabeza("🧒", "Para alumnos", "Elige qué quieres hacer.", "rosa") + ahora_mismo() + puertas("alumnos.html") + juego_del_dia())
    return pagina("alumnos.html", "Para alumnos", cuerpo, "Juegos, cuentos, rincón de calma y actividades para alumnas y alumnos.")


def acerca():
    """Perfil profesional de la maestra (perfil: en sitio.yaml). Lo que falta sale como «pronto»."""
    P = SITIO.get("perfil") or {}
    pronto = '<p class="pronto-dato">🌱 Pronto lo agrego aquí.</p>'

    def lista_formacion(xs, a, b, c):
        filas = []
        for x in xs or []:
            extra = " · ".join(esc(str(x.get(k))) for k in (b, c) if x.get(k))
            filas.append(f'<li><strong>{esc(x.get(a, ""))}</strong>{"<br><span class=suave>" + extra + "</span>" if extra else ""}</li>')
        return f'<ul class="perfil-lista">{"".join(filas)}</ul>' if filas else pronto

    exp = "".join(f'<li><strong>{esc(x.get("puesto", ""))}</strong>{"<br><span class=suave>" + esc(x["periodo"]) + "</span>" if x.get("periodo") else ""}'
                  f'{"<br>" + esc(x["texto"]) if x.get("texto") else ""}</li>' for x in P.get("experiencia") or [])
    experiencia = f'<ul class="perfil-lista">{exp}</ul>' if exp else pronto
    contacto = P.get("contacto") or {}
    datos_c = []
    if contacto.get("correo"):
        datos_c.append(f'<li>✉️ <a href="mailto:{esc(contacto["correo"])}">{esc(contacto["correo"])}</a></li>')
    if contacto.get("telefono"):
        datos_c.append(f'<li>📞 {esc(contacto["telefono"])}</li>')
    if contacto.get("horario"):
        datos_c.append(f'<li>🕑 {esc(contacto["horario"])}</li>')
    areas = "".join(f'<div class="perfil-area"><span aria-hidden="true">{a["emoji"]}</span><h3>{esc(a["titulo"])}</h3><p>{esc(a["texto"])}</p></div>'
                    for a in P.get("areas") or [])
    trabajos = "".join(f'<li><a href="{esc(t["enlace"])}"><strong>{esc(t["titulo"])}</strong></a><br>{esc(t["texto"])}</li>'
                       for t in P.get("trabajos") or [])
    cedula = f'<p class="dato">Cédula profesional: {esc(P["cedula"])}</p>' if P.get("cedula") else ""
    frase = f'<p class="perfil-frase">«{esc(P["frase"].strip("«»"))}»</p>' if P.get("frase") else ""
    cuerpo = f"""
<section class="tarjeta acerca perfil-cabeza" style="margin-top:2rem">
  {foto(completa=True)}
  <div>
    <h1>{esc(DOCENTE['nombre'])}</h1>
    <p class="dato">{esc(DOCENTE['titulo'])} · {esc(DOCENTE['lugar'])}</p>
    {frase}
    {md(DOCENTE['presentacion'])}
    {f'<p class="suave foto-credito">Foto: {esc(DOCENTE["foto_credito"])}</p>' if DOCENTE.get("foto") and DOCENTE.get("foto_credito") else ""}
  </div>
</section>
<section class="tarjeta perfil-bloque"><h2>🎯 Especialidad</h2><p>{esc(P.get("especialidad", ""))}</p></section>
<div class="perfil-dos">
  <section class="tarjeta perfil-bloque"><h2>🎓 Formación</h2>{lista_formacion(P.get("formacion"), "titulo", "lugar", "anio")}{cedula}</section>
  <section class="tarjeta perfil-bloque"><h2>🏫 Experiencia</h2>{experiencia}</section>
</div>
<section class="perfil-bloque"><h2>🧰 Lo que trabajo</h2><div class="perfil-areas">{areas}</div></section>
<section class="tarjeta perfil-bloque"><h2>📚 Publicaciones y proyectos</h2><ul class="perfil-lista">{trabajos}</ul></section>
<section class="tarjeta perfil-bloque"><h2>📜 Cursos y constancias</h2>{lista_formacion(P.get("cursos"), "titulo", "lugar", "anio")}</section>
<section class="tarjeta perfil-bloque perfil-contacto"><h2>💬 Contacto</h2>
  {f'<ul class="perfil-lista">{"".join(datos_c)}</ul>' if datos_c else pronto}
  <p>Si tienes una duda sobre tu hija o tu hijo, también puedes escribirme en el buzón. Solo yo leo los mensajes.</p>
  <p class="botones"><a class="boton" href="buzon.html">📬 Buzón de dudas</a></p>
</section>"""
    persona = {"@context": "https://schema.org", "@type": "Person", "name": DOCENTE["nombre"], "jobTitle": DOCENTE["titulo"],
               "address": {"@type": "PostalAddress", "addressLocality": DOCENTE["lugar"].split(",")[0].strip(), "addressRegion": "Zacatecas", "addressCountry": "MX"},
               "knowsAbout": [a["titulo"] for a in P.get("areas") or []], "url": f"{SITIO['url']}/acerca.html"}
    if DOCENTE.get("foto"):
        persona["image"] = f"{SITIO['url']}/{DOCENTE['foto']}"
    cuerpo += '<script type="application/ld+json">' + json.dumps(persona, ensure_ascii=False).replace("</", "<\\/") + '</script>'
    return pagina("acerca.html", "Perfil de la maestra", cuerpo,
                  f"{DOCENTE['nombre']}, {DOCENTE['titulo'].lower()} en {DOCENTE['lugar']}: formación, especialidad, proyectos y contacto.")


def filtros(nombre, opciones):
    botones = '<button type="button" data-valor="" aria-pressed="true">Todos</button>' + "".join(
        f'<button type="button" data-valor="{esc(k)}" aria-pressed="false">{esc(t)}</button>' for k, t in opciones)
    return f'<div class="chips-filtro" role="group" aria-label="Filtrar por {esc(nombre)}" data-filtros="{esc(nombre)}">{botones}</div>'


def dibujo_cuento(p):
    """La ilustración de una página de cuento (`img` + `alt` en cuentos.yaml); si no tiene, el emoji."""
    if not p.get("img"):
        return f'<span class="cuento-picto" aria-hidden="true">{p["e"]}</span>'
    if not (ESTATICOS / "cuentos" / f'{p["img"]}.webp').exists():
        raise SystemExit(f'cuentos.yaml: falta estaticos/cuentos/{p["img"]}.webp')
    if not p.get("alt"):
        raise SystemExit(f'cuentos.yaml: la ilustración {p["img"]} no tiene descripción (alt)')
    return (f'<span class="cuento-ilus"><img src="cuentos/{p["img"]}.webp" alt="{esc(p["alt"])}" '
            'width="1080" height="720" loading="lazy" decoding="async"></span>')


def portada_cuento(c):
    """Dibujo de la tarjeta de un cuento: su primera ilustración. El título ya dice de qué trata, así que no lleva descripción."""
    img = next((p["img"] for p in c["paginas"] if p.get("img")), "")
    if not img:
        return f'<span class="emoji" aria-hidden="true">{c["emoji"]}</span>'
    return f'<img class="seccion-foto" src="cuentos/{img}.webp" alt="" width="1080" height="720" loading="lazy" decoding="async">'


def cuentos():
    colores = ["rosa", "menta", "cielo", "lavanda", "amarillo", "durazno"]
    tarjetas = "".join(
        f'<a class="seccion con-foto {colores[k % len(colores)]}" href="#cuento/{esc(c["id"])}">{portada_cuento(c)}'
        f'<strong>{esc(c["titulo"])}</strong><small>{esc(c["resumen"])}</small></a>' for k, c in enumerate(CUENTOS))
    lectores = []
    for c in CUENTOS:
        pags = "".join(
            f'<div class="cuento-pag">{dibujo_cuento(p)}<p>{esc(p["t"])}</p></div>'
            for p in c["paginas"])
        lectores.append(
            f'<article class="cuento tarjeta" id="cuento-{esc(c["id"])}" hidden>'
            f'<div class="fila cuento-cab"><a class="boton sec chico" href="#">← Cuentos</a><h1>{c["emoji"]} {esc(c["titulo"])}</h1></div>'
            f'{pags}<p class="cuento-num suave" aria-live="polite"></p>'
            '<div class="cuento-nav"><button type="button" class="boton sec c-ant">← Atrás</button>'
            '<button type="button" class="voz c-voz" aria-label="Escuchar esta página">🔊</button>'
            '<button type="button" class="boton c-sig">Siguiente →</button></div>'
            '<div class="botones cuento-extra"><button type="button" class="boton sec chico c-auto" aria-pressed="false">🗣️ Leer solo cada página</button>'
            '<button type="button" class="boton sec chico c-imprimir">🖨️ Imprimir cuento</button></div></article>')
    cuerpo = (f'<div class="solo-lista">{cabeza("📚", "Cuentos sociales", "Historias cortas para saber qué va a pasar y qué puedo hacer. Se leen juntos, una página a la vez.", "lavanda")}</div>'
              f'<div class="rejilla" id="cuentos-lista">{tarjetas}</div>{"".join(lectores)}'
              '<details class="tarjeta solo-lista"><summary><strong>Para familias y maestros: cómo usarlos</strong></summary>'
              '<ul><li>Léanlo antes de la situación (un día antes de ir al médico, la semana antes del simulacro), no en medio de una crisis.</li>'
              '<li>Léanlo varias veces. La repetición da seguridad.</li>'
              '<li>Pueden imprimirlo y cambiar los dibujos por fotos reales del lugar o de las personas.</li>'
              '<li>Si necesitan un cuento para una situación especial, pídanselo a la maestra.</li></ul></details>'
              '<p class="suave solo-lista">Las ilustraciones de los cuentos se hicieron con inteligencia artificial (ChatGPT) y se revisaron una por una.</p>')
    return pagina("cuentos.html", "Cuentos sociales", cuerpo,
                  "Cuentos sociales con pictogramas para anticipar situaciones: ir al médico, esperar turno, un simulacro, el ruido y más.",
                  scripts=f'<script src="cuentos.js?v={v("cuentos.js")}" defer></script>')


LSM_CALMA = [("😊", "Feliz"), ("😢", "Triste"), ("😠", "Enojado"), ("😨", "Miedo"), ("😬", "Nervioso"),
             ("😴", "Cansado"), ("😟", "Preocupado"), ("😌", "Tranquilo"), ("🙋", "Ayuda")]


def calma():
    ideas = ["🧸 Abrazo mi peluche", "💧 Tomo agua", "✊ Aprieto una pelota", "🔢 Cuento hasta diez", "🖍️ Dibujo",
             "🤗 Pido un abrazo", "🎧 Me tapo los oídos", "🚶 Camino despacio", "🪟 Miro por la ventana", "🗣️ Digo cómo me siento"]
    cuerpo = f"""{cabeza("🍃", "Rincón de calma", "Para cuando el cuerpo está inquieto, enojado o nervioso. Elige lo que te ayude.", "menta")}
<div id="rincon-calma">
<p class="tarjeta amarillo">🌷 <strong>Tú decides.</strong> Puedes usar una sola cosa, cambiarla o irte cuando quieras. No tienes que terminar ni explicar nada.</p>
<details class="tarjeta plegable"><summary>Para la persona adulta que acompaña</summary><p>Este rincón es un apoyo, nunca un castigo ni una condición para volver a la actividad. Ofrézcalo y acepte un «no». Si respirar o los sonidos le incomodan, prueben otra cosa o solo quédense cerca. No sustituye la atención de un profesional de salud.</p></details>
<section class="tarjeta calma-resp">
  <h2>🌬️ Respira con Lluvi</h2>
  <p class="suave">Cuando Lluvi se infla, tomas aire. Cuando se desinfla, lo sueltas despacio.</p>
  <div class="chips-filtro" role="group" aria-label="Forma de respirar">
    <button type="button" data-forma="globo" aria-pressed="true">🎈 Globo</button>
    <button type="button" data-forma="flor" aria-pressed="false">🌸 Flor y vela</button>
    <button type="button" data-forma="cuadrado" aria-pressed="false">🟪 Cuadrada</button>
  </div>
  <div class="resp-zona"><div id="resp-circulo" class="resp-circulo"><img class="resp-lluvi" src="mascota/lluvi-calma.svg" alt="" width="90" height="87"><span id="resp-cuenta"></span></div></div>
  <p id="resp-texto" class="resp-texto" aria-live="polite">Cuando quieras, toca Empezar</p>
  <p id="resp-vueltas" class="suave centro"></p>
  <div class="botones centro"><button type="button" class="boton" id="resp-boton">▶️ Empezar</button>
  <label class="en-linea"><input type="checkbox" id="resp-voz"> Que me lo diga en voz alta</label></div>
</section>
<section class="tarjeta">
  <h2>🎧 Sonidos suaves</h2>
  <p class="suave">Se hacen en el celular, no gastan datos. Usa audífonos si estás en el salón.</p>
  <div class="cestas sonidos">
    <button type="button" class="cesta" data-sonido="lluvia" aria-pressed="false"><span aria-hidden="true">🌧️</span>Lluvia</button>
    <button type="button" class="cesta" data-sonido="mar" aria-pressed="false"><span aria-hidden="true">🌊</span>Mar</button>
    <button type="button" class="cesta" data-sonido="viento" aria-pressed="false"><span aria-hidden="true">🍃</span>Viento</button>
  </div>
  <label for="vol" class="vol">🔉 Volumen</label><input type="range" id="vol" min="0" max="1" step="0.05" value="0.5">
  <button type="button" class="boton sec chico" id="sonido-parar">⏹️ Apagar sonido</button>
</section>
<section class="tarjeta">
  <h2>⏳ El temporizador de Lluvi</h2>
  <p class="suave">Para ver cuánto falta: tiempo de calma, de espera o para terminar una actividad. Lluvi se va vaciando y, cuando se acaba el agua, se acabó el tiempo.</p>
  <div class="chips-filtro" role="group" aria-label="Minutos">
    <button type="button" data-min="1" aria-pressed="false">1 min</button><button type="button" data-min="2" aria-pressed="true">2 min</button>
    <button type="button" data-min="3" aria-pressed="false">3 min</button><button type="button" data-min="5" aria-pressed="false">5 min</button>
    <button type="button" data-min="10" aria-pressed="false">10 min</button>
  </div>
  <div class="t-gota">{GOTA_TEMPORIZADOR}
  <strong id="t-resto" aria-live="off">2:00</strong></div>
  <div class="botones centro"><button type="button" class="boton" id="t-boton">▶️ Empezar</button><button type="button" class="boton sec" id="t-reinicia">↩️ Reiniciar</button></div>
</section>
<section class="tarjeta">
  <h2>💡 Otras cosas que me calman</h2>
  <ul class="pictos ideas-calma sin-numero">{"".join(f'<li><span aria-hidden="true">{i.split(" ", 1)[0]}</span><small>{esc(i.split(" ", 1)[1])}</small></li>' for i in ideas)}</ul>
  <p>¿Te ayuda saber qué tan fuerte es lo que sientes? Descarga el <a href="material/ficha-termometro-emociones.pdf">termómetro de emociones</a>.</p>
</section>
<section class="tarjeta lavanda lsm-calma">
  <h2>🤟 Dilo con señas (LSM)</h2>
  <p>Si no tienes ganas de hablar, puedes decir cómo te sientes con las manos. En las señas de emociones <strong>la cara también habla</strong>: practica frente a un espejo.</p>
  <ul class="pictos sin-numero">{"".join(f'<li><span aria-hidden="true">{e}</span><small>{esc(t)}</small></li>' for e, t in LSM_CALMA)}</ul>
  <div class="botones">
    <a class="boton" href="https://abcsenas.com/categories/emociones-y-estados" target="_blank" rel="noopener">▶️ Ver los videos de emociones</a>
    <a class="boton sec" href="https://abcsenas.com/categories/seguridad-y-emergencias" target="_blank" rel="noopener">🆘 Seña de «ayuda»</a>
  </div>
  <p class="suave">Videos de ABC Señas, del manual «Manos que hablan» de la maestra Pamela. Se abren en otra página.</p>
</section>
</div>"""
    return pagina("calma.html", "Rincón de calma", cuerpo,
                  "Rincón de calma: respiraciones guiadas, sonidos suaves y temporizador visual para niñas, niños y jóvenes.",
                  scripts=f'<script src="calma.js?v={v("calma.js")}" defer></script>')


def silencio():
    caras = [("calma", "¡Qué tranquilo está el salón!"), ("feliz", "Muy bien, así se trabaja."),
             ("alerta", "El ruido está subiendo…"), ("shh", "Shhh… bajemos la voz."), ("aturdido", "¡Demasiado ruido! Lluvi se agita como en una tormenta.")]
    datos = json.dumps(caras, ensure_ascii=False)
    cuerpo = f"""
{cabeza("🤫", "Guardar silencio", "Lluvi es la gotita que ayuda a crecer a las flores. Escucha el ruido del salón: si hablamos bajito está feliz y si hay mucho ruido se agita.", "lavanda")}
<section class="silencio" id="silencio" data-caras='{esc(datos)}' data-nivel="calma">
  <div class="sil-escena">
    <img class="sil-brote" id="sil-brote" src="mascota/lluvi-feliz.svg" alt="Lluvi contenta" width="260" height="251">
    <p class="sil-mensaje" id="sil-mensaje" aria-live="polite">Toca «Empezar» para que Lluvi escuche.</p>
    <div class="sil-medidor" aria-hidden="true"><span class="sil-barra" id="sil-barra"></span><span class="sil-limite" id="sil-limite"></span></div>
    <p class="sil-estrellas"><span id="sil-estrellas" aria-live="polite">⭐ 0</span> · <span id="sil-tiempo">0:00</span> en calma</p>
  </div>
  <div class="botones centro">
    <button type="button" class="boton" id="sil-empezar">🎤 Empezar</button>
    <button type="button" class="boton sec" id="sil-pantalla">⛶ Pantalla completa</button>
    <button type="button" class="boton sec" id="sil-reiniciar">↩️ Reiniciar estrellas</button>
  </div>
  <div class="sil-ajustes">
    <label for="sil-sensible"><strong>¿Qué tan estricta es Lluvi?</strong></label>
    <input type="range" id="sil-sensible" min="1" max="5" step="1" value="3" aria-describedby="sil-sensible-txt">
    <p id="sil-sensible-txt" class="suave">Normal: aguanta la plática en voz baja.</p>
    <label class="sil-check"><input type="checkbox" id="sil-sonido"> Sonido suave cuando hay demasiado ruido</label>
  </div>
  <p class="sil-error" id="sil-error" role="alert" hidden></p>
</section>
<section class="tarjeta">
  <h2>¿Cómo se usa?</h2>
  <ol>
    <li>Pon el celular o la computadora al frente del salón y toca <strong>Empezar</strong>. El navegador va a pedir permiso para usar el micrófono.</li>
    <li>Acuerden con el grupo la meta: cada <strong>minuto</strong> que Lluvi pasa tranquila o feliz gana una estrella.</li>
    <li>Si el salón es muy ruidoso o muy callado, mueve <strong>qué tan estricta es Lluvi</strong> hasta que la línea quede donde ustedes quieran.</li>
  </ol>
  <p class="suave">🔒 Lluvi solo mide qué tan fuerte suena. No graba, no guarda y no manda el sonido a ningún lado: todo pasa dentro de este aparato y se apaga al salir de la página.</p>
  <p class="suave">Para alumnos con hipersensibilidad auditiva, deja apagado el sonido de aviso: Lluvi avisa solo con su cara y con colores.</p>
</section>"""
    return pagina("silencio.html", "Guardar silencio", cuerpo,
                  "Guardar silencio: Lluvi, la gotita de agua mascota de Todos Florecemos, mide el ruido del salón con el micrófono y cambia de cara. No graba nada.",
                  scripts=f'<script src="silencio.js?v={v("silencio.js")}" defer></script>')


def diario():
    cuerpo = (cabeza("🌟", "Diario de logros", "Para que la familia anote los avances de cada día, por pequeños que sean, y los lleve a la escuela.", "amarillo")
              + '<p class="tarjeta lavanda">🔒 Lo que escriban aquí se guarda solo en este celular. No se sube a internet y la maestra no lo ve hasta que ustedes le enseñen la hoja.</p>'
              '<div id="diario"></div>'
              '<details class="tarjeta"><summary><strong>¿Qué cuenta como logro?</strong></summary><ul>'
              '<li>Algo que antes no hacía y hoy hizo, aunque sea con ayuda.</li><li>Algo que hizo con menos ayuda que antes.</li>'
              '<li>Un buen momento: se calmó más rápido, pidió algo con palabras, saludó a alguien.</li>'
              '<li>Escríbanlo como pasó, con sus palabras. Ejemplo: «Se puso los calcetines solo».</li></ul>'
              '<p>¿Prefieren papel? Descarguen la <a href="material/ficha-diario-logros.pdf">hoja semanal del diario</a>.</p></details>')
    return pagina("diario.html", "Diario de logros", cuerpo,
                  "Diario de logros para familias: anoten los avances de su hija o hijo y llévenlos a la escuela.",
                  scripts=f'<script src="diario.js?v={v("diario.js")}" defer></script>')


def docentes():
    pasos = "".join(f'<li><span aria-hidden="true">{p[0]}</span><small><strong>{esc(p[1])}</strong><br>{esc(p[2])}</small></li>' for p in DOCENTES.get("pasos", []))
    def lista(t, xs):
        return f'<h3>{t}</h3><ul>{"".join(f"<li>{esc(x)}</li>" for x in xs)}</ul>' if xs else ""
    nec = "".join(
        f'<details class="tarjeta necesidad" id="{esc(n["id"])}"><summary><span aria-hidden="true">{n["emoji"]}</span> {esc(n["titulo"])}</summary>'
        + lista("🏫 En el salón", n.get("aula")) + lista("📝 Al evaluar", n.get("evaluacion")) + lista("🚫 Mejor evitar", n.get("evitar"))
        + '</details>' for n in DOCENTES.get("necesidades", []))
    cuerpo = (cabeza("👩‍🏫", "Para maestros", "Herramientas y estrategias para incluir a todos en el salón.", "cielo")
              + puertas("docentes.html")
              + f'<details class="tarjeta plegable"><summary>🪜 Cinco pasos para empezar</summary><p>{esc(DOCENTES.get("intro", ""))}</p><ol class="pictos pasos-docente">{pasos}</ol></details>'
              + '<h2>Ideas según la necesidad</h2><p class="suave">Toca una para abrirla. Úsalas como menú, no como receta.</p>'
              + f'<div class="necesidades">{nec}</div>'
              + '<h2>Proyectos y guías cortas</h2>' + proyectos_docente())
    return pagina("docentes.html", "Para maestros", cuerpo,
                  "Estrategias de inclusión y ajustes razonables por tipo de necesidad para maestras y maestros de preescolar, primaria y secundaria.")


def nombre_juego(jid):
    tipo, i = jid.split(":", 1)
    for b in JUEGOS.get(tipo, []):
        if b["id"] == i:
            return b["titulo"]
    raise SystemExit(f"Juego {jid} no existe en juegos.yaml")


def boton_juego(jid, clase="boton sec chico"):
    return f'<a class="{clase}" href="juegos.html#jugar/{esc(jid)}/solo">🎮 {esc(nombre_juego(jid))}</a>'


def proyectos_docente():
    out = []
    for pr in DOCENTES.get("proyectos", []):
        secs = "".join(f'<h3>{esc(t)}</h3><ul>{"".join(f"<li>{esc(x)}</li>" for x in xs)}</ul>' for t, xs in pr["secciones"])
        juegos = pr.get("juegos") or []
        jl = f'<p class="botones">{"".join(boton_juego(j) for j in juegos)}</p>' if juegos else ""
        out.append(f'<details class="tarjeta necesidad" id="{esc(pr["id"])}"><summary><span aria-hidden="true">{pr["emoji"]}</span> {esc(pr["titulo"])}</summary>'
                   f'<p>{esc(pr["resumen"])}</p>{secs}{jl}</details>')
    return f'<div class="necesidades">{"".join(out)}</div>'


def apps_pagina():
    def enlace(a):
        u = a.get("url") or ""
        if not u:
            return ""
        ext = u.startswith("http")
        attrs = ' target="_blank" rel="noopener"' if ext else ""
        return f'<a class="boton sec chico" href="{esc(u)}"{attrs}>{"Abrir ↗" if ext else "Abrir"}</a>'
    def app(a):
        para = f'<p><strong>Para quién:</strong> {esc(a["para"])}</p>' if a.get("para") else ""
        ojo = f'<p class="app-ojo">⚠️ {esc(a["ojo"])}</p>' if a.get("ojo") else ""
        return (f'<article class="app"><h4>{esc(a["n"])}</h4><p class="etiquetas"><span class="pastilla">{esc(a["donde"])}</span>'
                f'<span class="pastilla">{esc(a["costo"])}</span></p><p>{esc(a["que"])}</p>{para}{ojo}{enlace(a)}</article>')
    nec = []
    for n in APPS["necesidades"]:
        evitar = f'<p class="tarjeta amarillo app-evitar">🚫 {esc(n["evitar"])}</p>' if n.get("evitar") else ""
        nec.append(f'<details class="tarjeta necesidad" id="{esc(n["id"])}"><summary><span aria-hidden="true">{n["emoji"]}</span> {esc(n["titulo"])}</summary>'
                   f'<p><strong>🏫 Primero, en el salón:</strong> {esc(n["idea"])}</p><p><strong>🏡 En casa:</strong> {esc(n["casa"])}</p>'
                   f'<div class="apps">{"".join(app(a) for a in n["apps"])}</div>{evitar}</details>')
    cel = APPS["celular"]
    filas = "".join(f"<tr><th scope=\"row\">{esc(f[0])}</th><td>{esc(f[1])}</td><td>{esc(f[2])}</td></tr>" for f in cel["tabla"])
    preg = "".join(f'<li><span aria-hidden="true">{p[0]}</span><div><strong>{esc(p[1])}</strong><br><small>{esc(p[2])}</small></div></li>' for p in APPS["preguntas"])
    fam = "".join(f"<li>{esc(x)}</li>" for x in APPS["familia"])
    libro = next((m for m in MATERIAL if m["archivo"] == "tecnologia-que-incluye.pdf"), None)
    bl = (f'<p class="tarjeta lavanda">📘 Todo esto sale del libro <strong>Tecnología que incluye</strong> de la maestra Pamela, con más detalle, '
          f'lo que dice la ley y las fuentes de cada dato. <a class="boton chico" href="material/{libro["archivo"]}" download>⬇️ Descargar el libro (PDF)</a></p>') if libro else ""
    indice = "".join(f'<a href="#{esc(n["id"])}" class="pastilla">{n["emoji"]} {esc(n["titulo"])}</a> ' for n in APPS["necesidades"])
    cuerpo = (cabeza("📱", "Tecnología que incluye", APPS["intro"], "menta") + bl
              + f'<section class="tarjeta"><h2>📲 Lo que ya trae tu celular</h2><p>{esc(cel["texto"])}</p>'
              f'<div class="tabla-scroll" tabindex="0" role="region" aria-label="Tabla"><table class="tabla-apps"><thead><tr><th scope="col">Para</th><th scope="col">Android</th><th scope="col">iPhone</th></tr></thead><tbody>{filas}</tbody></table></div>'
              f'<p class="suave">💡 {esc(cel["consejo"])}</p></section>'
              + f'<h2>Por necesidad</h2><p class="indice-vida">{indice}</p><div class="necesidades">{"".join(nec)}</div>'
              + f'<section class="tarjeta" id="elegir"><h2>🧐 Ocho preguntas antes de recomendar una app</h2><ol class="preguntas-app">{preg}</ol>'
              f'<p class="suave">⏳ {esc(APPS["pantalla"])}</p></section>'
              + f'<section class="tarjeta" id="familias"><h2>🤝 Cómo recomendar una app a una familia</h2><ol>{fam}</ol></section>')
    return pagina("apps.html", "Tecnología que incluye", cuerpo,
                  "Apps y funciones del celular revisadas para alumnos con discapacidad auditiva, visual, motriz, intelectual, autismo, TDAH, aptitudes sobresalientes y dificultades de lectura.")


def comprension_ids():
    """Trivias con preguntas marcadas por nivel de comprensión (nv): literal, inferencial, critico."""
    return [t for t in JUEGOS.get("trivia", []) if any(q.get("nv") for q in t.get("preguntas", []))]


def juegos_comprension():
    bancos = comprension_ids()
    if not bancos:
        return ""
    filas = "".join(
        f'<p><strong>{esc(NIVELES[n])}:</strong> {" ".join(boton_juego("trivia:" + t["id"]) for t in bancos if t.get("nivel") == n)}</p>'
        for n in NIVELES if any(t.get("nivel") == n for t in bancos))
    return ('<section class="tarjeta menta"><h2>🎮 Juegos de los tres escalones</h2>'
            '<p>Textos cortos con preguntas en orden: primero lo que dice el texto, luego lo que da a entender y al final su opinión. '
            'Las de opinión no tienen respuesta mala, y siempre se puede volver a leer el texto o escucharlo.</p>' + filas + '</section>')


def leer_pagina():
    niv = {n["id"]: n for n in LEER["niveles"]}
    escalera = "".join(
        f'<div class="seccion {esc(n["color"])} nivel-lectura"><span class="emoji" aria-hidden="true">{n["emoji"]}</span>'
        f'<strong>{esc(n["titulo"])}</strong><small><em>{esc(n["lema"])}</em></small><small>{esc(n["texto"])}</small>'
        f'<ul class="preguntas-nivel">{"".join(f"<li>{esc(q)}</li>" for q in n["preguntas"])}</ul></div>' for n in LEER["niveles"])
    bloques = []
    for nid, n in niv.items():
        acts = []
        for a in [a for a in LEER["actividades"] if a["nivel"] == nid]:
            juego = f'<p>{boton_juego(a["juego"], "boton chico")}</p>' if a.get("juego") else ""
            acts.append(f'<details class="tarjeta necesidad"><summary><span aria-hidden="true">{a["emoji"]}</span> {esc(a["titulo"])}</summary>'
                        f'<p>{esc(a["que"])}</p><ol>{"".join(f"<li>{esc(x)}</li>" for x in a["pasos"])}</ol>'
                        f'<p class="app-ojo">🧩 <strong>Para que nadie se quede fuera:</strong> {esc(a["ajuste"])}</p>{juego}</details>')
        bloques.append(f'<h3 class="titulo-nivel"><span aria-hidden="true">{n["emoji"]}</span> Nivel {esc(n["titulo"].lower())}</h3><div class="necesidades">{"".join(acts)}</div>')
    rec = "".join(f'<li><span aria-hidden="true">{r[0]}</span><div><strong>{esc(r[1])}</strong><br><small>{esc(r[2])}</small></div></li>' for r in LEER["recomendaciones"])
    rb = LEER["rubrica"]
    filas = "".join(f'<tr><th scope="row">{r[0]} · {esc(r[1])}</th><td>{esc(r[2])}</td></tr>' for r in rb["niveles"])
    cuerpo = (cabeza("🔍", "Leer para comprender", LEER["intro"], "durazno")
              + f'<p class="tarjeta lavanda">📈 {esc(LEER["resultado"])}</p>'
              + f'<h2>Los tres escalones</h2><div class="rejilla escalera-lectura">{escalera}</div>'
              + '<p class="suave">Las preguntas de cada escalón sirven con cualquier texto, cuento o video. Las familias también pueden usarlas al leer en casa.</p>'
              + '<h2>Actividades probadas</h2><p class="suave">Están pensadas para secundaria. En primaria funcionan con textos más cortos y más dibujos.</p>'
              + "".join(bloques)
              + juegos_comprension()
              + f'<section class="tarjeta"><h2>Lo que aprendió en el camino</h2><ol class="preguntas-app">{rec}</ol></section>'
              + f'<section class="tarjeta"><h2>📏 Para valorar la lectura en voz alta</h2><p>{esc(rb["texto"])}</p>'
              f'<p class="etiquetas">{"".join(f"<span class=\"pastilla\">{esc(x)}</span>" for x in rb["aspectos"])}</p>'
              f'<div class="tabla-scroll" tabindex="0" role="region" aria-label="Tabla"><table class="tabla-apps"><tbody>{filas}</tbody></table></div>'
              '<p class="suave">Compara a cada alumno con su propio punto de partida, no con el grupo.</p></section>'
              + '<p class="tarjeta lavanda">🔗 Más para leer: <a href="leo.html">¡Leo y escribo!</a> para quien empieza, '
              '<a href="cuentos.html">cuentos sociales</a> y <a href="juegos.html">trivias de comprensión</a> en los juegos.</p>')
    return pagina("leer.html", "Leer para comprender", cuerpo,
                  "Estrategias de comprensión lectora en tres niveles (literal, inferencial y crítico) con actividades inclusivas probadas en secundaria.")



def usicamm_pagina():
    U = USICAMM
    EX = U["examenes"]
    tiles = "".join(f'<li><span aria-hidden="true">{e}</span><div><strong>{esc(t)}</strong><br><small>{esc(x)}</small></div></li>' for e, t, x in U["examen"])
    guias = " · ".join(f'<a href="{esc(x["guia"])}" target="_blank" rel="noopener">Guía oficial de {esc(x["nombre"].lower())}</a>' for x in EX.values())
    todos_r = U["reactivos"] + guia.reactivos()
    de_lectura = guia.tema_de_lectura()
    cuenta = {}
    for r in todos_r:
        cuenta[r["l"]] = cuenta.get(r["l"], 0) + 1
    bloques = []
    for a, (ae, at, ax) in U["areas"].items():
        tarjetas = []
        for l in [l for l in U["lecturas"] if l["area"] == a]:
            ex = l.get("examen", {})
            marcas = list(ex) + (["complementaria"] if l.get("complementaria") or l.get("complementaria_primaria") else [])
            pastillas = "".join(f'<span class="pastilla">{EX[k]["emoji"]} {esc(EX[k]["nombre"])} · n.º {n}: {esc(q)}</span>' for k, (n, q) in ex.items())
            if l.get("complementaria"):
                pastillas += f'<span class="pastilla us-comp">➕ Complementaria</span>'
            if l.get("complementaria_primaria"):
                pastillas += f'<span class="pastilla us-comp" data-ex-solo="primaria">➕ Complementaria en primaria</span>'
            nota = f'<p class="suave">{esc(l["complementaria"])}</p>' if l.get("complementaria") else ""
            ideas = "".join(f"<li>{esc(i)}</li>" for i in l["ideas"])
            enlace = (f'<a class="boton sec chico" href="{esc(l["enlace"])}" target="_blank" rel="noopener">📄 Documento oficial</a>' if l.get("enlace")
                      else f'<span class="suave">📄 Búscalo en la bibliografía oficial de tu examen.</span>')
            tema = (f'<a class="boton chico" href="{de_lectura[l["id"]]}">📘 Estudiar el tema</a>' if l["id"] in de_lectura else "")
            practicar = (f'<button type="button" class="boton chico" data-practicar="{l["id"]}">✍️ Practicar ({cuenta[l["id"]]})</button>' if l["id"] in cuenta else "")
            tarjetas.append(
                f'<details class="tarjeta necesidad us-lectura" id="l-{l["id"]}" data-id="{l["id"]}" data-ex="{" ".join(marcas)}">'
                f'<summary><span aria-hidden="true">{l["emoji"]}</span> {esc(l["titulo"])} <span class="us-hecha" hidden>✅</span></summary>'
                f'<p class="etiquetas">{pastillas}</p>{nota}<h3>Ideas clave</h3><ul>{ideas}</ul>'
                f'<p class="app-ojo">👀 <strong>Ojo:</strong> {esc(l["ojo"])}</p>'
                f'<p class="botones">{tema}{enlace}{practicar}</p>'
                f'<p class="us-marcar"><label><input type="checkbox" data-estudie="{l["id"]}"> Ya la estudié</label></p>'
                f'<div class="us-miguia" data-miguia="{l["id"]}" data-privado></div></details>')
        bloques.append(f'<h3 class="titulo-nivel" id="area-{a}"><span aria-hidden="true">{ae}</span> Área {a}. {esc(at)}</h3>'
                       f'<p class="suave">{esc(ax)}</p><div class="necesidades">{"".join(tarjetas)}</div>')
    glos = "".join(f'<details class="tarjeta necesidad"><summary>{esc(t)}</summary><p>{esc(d)}</p></details>' for t, d in U["glosario"])
    consejos = "".join(f"<li>{esc(x)}</li>" for x in U["plan"]["consejos"])
    dia = "".join(f"<li>{esc(x)}</li>" for x in U["plan"]["dia_examen"])
    datos = {"ex": {k: {"n": x["nombre"], "e": x["emoji"]} for k, x in EX.items()},
             "areas": {str(k): v[1] for k, v in U["areas"].items()},
             "l": [{"id": l["id"], "t": l["titulo"], "e": l["emoji"], "a": l["area"], "x": list(l.get("examen", {})),
                    "c": bool(l.get("complementaria") or l.get("complementaria_primaria")),
                    "w": 3 if l["id"] == "plan" else 2 if l["id"] in ("lge", "lgdnna", "fase2", "fase3", "fase4", "fase5", "fase6", "herramientas", "lsr3") else 1}
                   for l in U["lecturas"]],
             "r": todos_r}
    cuerpo = (cabeza("🎓", "Prepárate para USICAMM", U["intro"], "durazno")
              + '<section class="tarjeta us-guia-aviso"><h2>📘 Guía de estudio completa</h2>'
              f'<p>{len(guia.TEMAS)} temas con ideas clave, esquemas, trampas del examen, un recuadro para educación especial y preguntas con su explicación. '
              'Se estudia aquí mismo o se descarga en PDF.</p><p class="botones"><a class="boton" href="usicamm-guia.html">Abrir la guía</a>'
              '<a class="boton sec" href="material/guia-usicamm.pdf" download>📄 PDF</a></p></section>'
              + f'<section class="tarjeta"><h2>¿Cómo es el examen?</h2><ul class="preguntas-app us-examen">{tiles}</ul>'
              f'<p class="suave">{esc(U["nota_examen"])}</p><p class="suave">{guias}</p></section>'
              + '<h2 id="mi-plan">🗓️ Mi plan de estudio</h2><div id="us-plan" class="tarjeta lavanda"><p class="suave">Cargando…</p></div>'
              + '<h2 id="lecturas">📚 Las lecturas</h2><p class="suave">Ábrelas para ver las ideas clave. Si ya elegiste tu examen arriba, solo ves las que te tocan.</p>'
              + '<div class="chips-filtro" role="group" aria-label="Mostrar lecturas de" id="us-filtro"></div>'
              + "".join(bloques)
              + '<h2 id="simulador">✍️ Simulador</h2><div id="us-sim" class="tarjeta"><p class="suave">Cargando…</p></div>'
              + '<section data-privado><h2 id="mi-guia">📖 Mi guía en PDF</h2><div id="us-guia" class="tarjeta"><p class="suave">Cargando…</p></div></section>'
              + f'<h2 id="glosario-us">🔎 Palabras que debes dominar</h2><div class="necesidades">{glos}</div>'
              + f'<section class="tarjeta menta"><h2>💡 Cómo estudiar</h2><ul>{consejos}</ul></section>'
              + f'<section class="tarjeta amarillo"><h2>📅 El día del examen</h2><ul>{dia}</ul></section>'
              + '<p class="suave">Resúmenes y preguntas hechos para este sitio a partir de documentos oficiales públicos. No es material oficial de la USICAMM ni sustituye leer los documentos. '
              'Tu plan y tus resultados se guardan solo en este aparato.</p>')
    return pagina("usicamm.html", "Prepárate para USICAMM", cuerpo,
                  "Guía gratuita para el examen de admisión docente USICAMM (primaria y educación especial): lecturas oficiales con ideas clave, plan de estudio a tu medida y simulador con explicaciones.",
                  scripts="<script>window.TF_USICAMM=" + json.dumps(datos, ensure_ascii=False).replace("</", "<\\/") + f';</script><script src="usicamm.js?v={v("usicamm.js")}" defer></script>')


def contexto_pagina():
    G = CONTEXTO["guia"]
    dims = "".join(
        f'<div class="seccion {c} ctx-dim-tarjeta"><span class="emoji" aria-hidden="true">{d["emoji"]}</span><strong>{esc(d["titulo"])}</strong>'
        f'<small>{esc(d["texto"])}</small><small class="suave">{esc(" · ".join(x["titulo"] for x in d["categorias"]))}</small></div>'
        for d, c in zip(CONTEXTO["dimensiones"], ("rosa", "cielo", "menta")))
    pasos = "".join(f'<li><span aria-hidden="true">{p[0]}</span><div><strong>{esc(p[1])}</strong><br><small>{esc(p[2])}</small></div></li>' for p in G["pasos"])
    consejos = "".join(f"<li>{esc(x)}</li>" for x in G["consejos"])
    crit = "".join(
        f'<details class="tarjeta necesidad"><summary><span aria-hidden="true">{d["emoji"]}</span> {esc(d["titulo"])}: {esc(c["titulo"])}</summary>'
        f'<ol>{"".join(f"<li>{esc(x[chr(116)])}</li>" for x in c["criterios"])}</ol></details>'
        for d in CONTEXTO["dimensiones"] for c in d["categorias"])
    cuerpo = (cabeza("🏫", "Análisis del contexto", G["intro"], "rosa")
              + f'<section class="tarjeta"><h2>¿Qué es?</h2><p>{esc(G["que_es"])}</p>'
              '<p class="botones"><a class="boton" href="material/analisis-contexto-2025-2026.xlsx" download>⬇️ Formato original (Excel)</a>'
              '<a class="boton sec" href="material/analisis-contexto.pdf" download>🖨️ Versión para imprimir (PDF)</a></p></section>'
              + f'<h2>Las tres dimensiones</h2><div class="rejilla ctx-dims">{dims}</div>'
              + f'<section class="tarjeta"><h2>Cómo llenarlo</h2><ol class="preguntas-app">{pasos}</ol></section>'
              + f'<section class="tarjeta lavanda"><h2>💡 Consejos</h2><ul>{consejos}</ul></section>'
              + f'<h2>Las 30 afirmaciones</h2><p class="suave">Ábrelas para leerlas antes de contestar.</p><div class="necesidades">{crit}</div>'
              + '<h2 id="contestar">📝 Contéstalo aquí</h2>'
              '<p>Puedes contestarlo en este celular o computadora. Te da el semáforo de tu escuela, las barreras más fuertes e ideas para el plan, con enlaces a lo que ya hay en este sitio. '
              '<strong>Se guarda solo en este aparato</strong>: nadie más lo ve. Al terminar, usa «Imprimir todo» para guardarlo en PDF.</p>'
              '<div id="contexto-app" class="ctx"><p class="suave">Cargando…</p></div>'
              '<p class="tarjeta amarillo" data-perfil="maestra">🔐 La maestra del sitio lo tiene en su panel: ahí se guarda en su cuenta, compara ciclos, lleva el seguimiento del plan con fotos y manda encuestas anónimas a colegas y familias.</p>')
    return pagina("contexto.html", "Análisis del contexto", cuerpo,
                  "Análisis del Contexto de la Escuela Inclusiva: cuestionario de cultura, política y práctica, semáforo, diagnóstico y plan de prioridades.",
                  scripts=datos_js(con_contexto=True) + f'<script src="contexto.js?v={v("contexto.js")}"></script>')


def encuesta_pagina():
    cuerpo = (cabeza("📋", "Encuesta sobre la escuela", "Su opinión ayuda a que la escuela sea para todos. Es anónima.", "lavanda")
              + '<div id="encuesta-app" class="ctx"><p class="suave">Cargando…</p></div>')
    return pagina("encuesta.html", "Encuesta sobre la escuela", cuerpo, "Encuesta anónima.", indexar=False,
                  scripts=datos_js(con_contexto=True) + scripts_nube("contexto.js"))


def vida_diaria():
    tarjetas = []
    for h in VIDA:
        juego = f'<a class="boton sec chico" href="juegos.html#jugar/{esc(h["juego"])}/solo">🎮 Jugar a ordenarlo</a>' if h.get("juego") else ""
        tarjetas.append(f'<section class="tarjeta vida" id="{esc(h["id"])}"><h2><span aria-hidden="true">{h["emoji"]}</span> {esc(h["titulo"])}</h2>'
                        f'{pictos(h["pasos"])}<div class="botones">{juego}<button type="button" class="boton sec chico" onclick="window.print()">🖨️ Imprimir</button></div></section>')
    indice = "".join(f'<a href="#{esc(h["id"])}" class="pastilla">{h["emoji"]} {esc(h["titulo"])}</a> ' for h in VIDA)
    cuerpo = (cabeza("🏠", "Vida diaria", "Pasos con dibujos para lo de todos los días. Se pueden ver en el celular o imprimir y pegar donde se usan.", "durazno")
              + f'<p class="indice-vida">{indice}</p>' + "".join(tarjetas)
              + '<p class="tarjeta lavanda">💡 Pegue cada secuencia donde se usa: la de las manos junto al lavabo, la de vestirse en el cuarto. '
              'Al principio hagan juntos cada paso señalando el dibujo y poco a poco dejen que lo haga solo.</p>' + CREDITO_ARASAAC)
    return pagina("vida-diaria.html", "Vida diaria", cuerpo,
                  "Secuencias con pictogramas para la vida diaria: lavarse las manos, vestirse, cruzar la calle, usar el dinero y más.")


def agenda_html():
    """Agenda visual del día: se arma tocando actividades, se palomea lo hecho y se guarda en el aparato (tf-agenda)."""
    if not AGENDA:
        return ""
    opciones = "".join(f'<button type="button" class="picto-btn" data-ag="{i}" data-palabra="{esc(a[1])}">{dibujo(a)}{esc(a[1])}</button>'
                       for i, a in enumerate(AGENDA))
    nombres = [a[1] for a in AGENDA]
    plantillas = "".join(f'<button type="button" class="boton sec chico" data-plantilla="{",".join(str(nombres.index(x)) for x in pasos)}">🗓️ {esc(t)}</button>'
                         for t, pasos in COMUNICA_YAML.get("plantillas") or [])
    datos = json.dumps([[a[0], a[1], a[2] if len(a) > 2 else ""] for a in AGENDA], ensure_ascii=False).replace("</", "<\\/")
    return ('<section class="tarjeta agenda" id="agenda"><h2>🗓️ Mi agenda del día</h2>'
            '<p>Toca las actividades en el orden en que van hoy. Cuando termines una, tócala en la agenda para palomearla.</p>'
            f'<div class="botones" role="group" aria-label="Agendas ya armadas">{plantillas}</div>'
            '<ol id="agenda-hoy" class="pictos agenda-hoy" aria-live="polite"></ol>'
            '<p id="agenda-vacia" class="suave">Todavía no hay nada en la agenda de hoy.</p>'
            '<p id="agenda-estado" class="suave" role="status"></p>'
            '<div class="botones centro"><button type="button" class="boton sec chico" id="agenda-cambiar" aria-pressed="false">✏️ Mover o quitar</button>'
            '<button type="button" class="boton sec chico" id="agenda-nueva">🧽 Empezar otra</button>'
            '<button type="button" class="boton sec chico" id="agenda-imprimir">🖨️ Imprimir</button></div>'
            f'<details class="agenda-opciones" open><summary>Actividades para agregar</summary><div class="tab-rejilla">{opciones}</div>'
            '<form id="agenda-propia" class="agenda-propia"><label for="agenda-texto">Otra actividad</label>'
            '<div><input id="agenda-texto" type="text" maxlength="30" autocomplete="off" placeholder="Ej. Natación">'
            '<button class="boton sec" type="submit">➕ Agregar</button></div></form></details>'
            f'<script>window.TF_AGENDA={datos};</script></section>')


def comunicacion():
    urgentes = "".join(f'<button type="button" class="urgente" data-frase="{esc(u[2])}">{dibujo([u[0], u[1], *u[3:]])}<span class="u-t">{esc(u[1])}</span></button>'
                       for u in COMUNICA_YAML.get("urgentes") or [])
    chips = '<button type="button" data-cat="" aria-pressed="true">Todo</button><button type="button" data-cat="mias" aria-pressed="false">⭐ Mis palabras</button>' + "".join(
        f'<button type="button" data-cat="{esc(c["id"])}" aria-pressed="false">{esc(c["titulo"])}</button>' for c in COMUNICA)
    grupos = "".join(
        f'<div class="tab-cat {esc(c["color"])}" data-id="{esc(c["id"])}"><h2>{esc(c["titulo"])}</h2><div class="tab-rejilla">'
        + "".join(f'<button type="button" class="picto-btn" data-emoji="{esc(i[0])}" data-a="{esc(i[2] if len(i) > 2 else "")}" data-palabra="{esc(i[1])}">{dibujo(i)}{esc(i[1])}</button>' for i in c["items"])
        + '</div></div>' for c in COMUNICA)
    juegos = [("memorama:acciones", "🏃", "Memorama de acciones"), ("memorama:mi-casa-cosas", "🛏️", "Cosas de mi casa"),
              ("memorama:emociones", "😀", "Memorama de emociones"), ("trivia:lectura-luna", "🌕", "Leo y entiendo")]
    jl = "".join(f'<a class="seccion menta" href="juegos.html#jugar/{j[0]}/solo"><span class="emoji" aria-hidden="true">{j[1]}</span><strong>{esc(j[2])}</strong></a>' for j in juegos)
    cuerpo = (cabeza("🗣️", "Hablo con dibujos", "Un tablero para decir lo que necesito con dibujos, y juegos para aprender palabras nuevas.", "rosa")
              + '<div class="tablero-zona" id="necesito"><div class="frase-caja tarjeta">'
              f'<div class="urgentes" role="group" aria-label="Lo que necesito ahora">{urgentes}</div>'
              '<div id="frase" class="frase" role="group" aria-label="Mi frase"></div>'
              '<div class="botones centro"><button type="button" class="boton" id="frase-decir">🔊 Decir</button>'
              '<button type="button" class="boton sec" id="frase-mostrar">👁️ Mostrar</button>'
              '<button type="button" class="boton sec" id="frase-borra">⌫ <span class="bt">Borrar</span></button><button type="button" class="boton sec" id="frase-limpia">🧽 <span class="bt">Limpiar</span></button></div>'
              '<p id="frase-estado" class="frase-estado" role="status"></p></div>'
              '<p class="suave">Lo que tocas aquí solo se oye y se ve en este aparato. No le llega un mensaje a nadie: enséñale la pantalla a quien esté contigo.</p>'
              f'<div class="chips-filtro" role="group" aria-label="Categoría">{chips}</div>'
              '<div id="tablero"><div class="tab-cat lavanda" data-id="mias" id="cat-mias" hidden><h2>⭐ Mis palabras</h2><div class="tab-rejilla"></div>'
              '<p class="suave" id="mias-vacia" hidden>Aquí salen tus favoritas y las palabras que agregues en «Cambiar mi tablero».</p></div>'
              f'{grupos}</div>'
              '<details class="tarjeta" id="tablero-ajustes"><summary><strong>⚙️ Cambiar mi tablero</strong></summary>'
              '<p>Los cambios se quedan guardados en este aparato y las palabras no se mueven solas de lugar.</p>'
              '<div class="grupo-op" role="group" aria-label="Tamaño de los dibujos"><strong>Dibujos</strong>'
              '<button type="button" data-cols="4" aria-pressed="true">Normales</button><button type="button" data-cols="3" aria-pressed="false">Grandes</button>'
              '<button type="button" data-cols="2" aria-pressed="false">Muy grandes</button></div>'
              '<div class="grupo-op" role="group" aria-label="Al tocar una palabra"><strong>Al tocar una palabra</strong>'
              '<button type="button" data-modo="" aria-pressed="true">Decirla</button><button type="button" data-modo="fav" aria-pressed="false">⭐ Ponerla en Mis palabras</button>'
              '<button type="button" data-modo="oc" aria-pressed="false">Esconderla o mostrarla</button></div>'
              '<div class="grupo-op"><button type="button" id="tab-voz" aria-pressed="true">🔊 Con voz</button>'
              '<label for="tab-volumen">Volumen <input type="range" id="tab-volumen" min="1" max="10" value="10"></label></div>'
              '<form id="tab-propia" class="agenda-propia"><label for="tab-texto">Agregar una palabra mía</label><div>'
              '<input id="tab-texto" type="text" maxlength="24" autocomplete="off" placeholder="Ej. Tableta">'
              '<label for="tab-emoji" class="sr">Dibujo</label><select id="tab-emoji">'
              + "".join(f'<option value="{e}">{e} {n}</option>' for e, n in [("⭐", "Estrella"), ("🍎", "Comida"), ("🧸", "Juguete"), ("👕", "Ropa"), ("🐶", "Animal"), ("📺", "Pantalla"), ("🎵", "Música"), ("🚌", "Salir"), ("🧑", "Persona"), ("❤️", "Me gusta")])
              + '</select><button class="boton sec" type="submit">➕ Agregar</button></div></form>'
              '<p><button type="button" class="boton sec" id="tab-original">↩️ Volver al tablero original</button></p></details>'
              '<p class="centro"><button type="button" class="boton sec" id="tablero-imprimir">🖨️ Imprimir tablero</button></p></div>'
              + '<dialog id="mostrar" class="mostrar" aria-labelledby="mostrar-t"><div id="mostrar-d" class="mostrar-d" aria-hidden="true"></div><p id="mostrar-t"></p>'
              '<button type="button" class="boton" id="mostrar-cerrar">✖️ Cerrar</button></dialog>'
              + agenda_html() +
              f'<h2>Juegos de palabras</h2><div class="rejilla">{jl}</div>'
              '<details class="tarjeta"><summary><strong>Para familias y maestros</strong></summary><ul>'
              '<li>Usar dibujos no frena el habla: le da una forma de comunicarse mientras la desarrolla.</li>'
              '<li>Modelen: ustedes también toquen los dibujos cuando le hablen («¿quieres <em>agua</em>?»).</li>'
              '<li>Respondan siempre que lo use, para que vea que funciona.</li>'
              '<li>Si su hijo usa un tablero propio, pidan a la maestra que lo adaptemos aquí.</li></ul></details>' + CREDITO_ARASAAC)
    return pagina("comunicacion.html", "Hablo con dibujos", cuerpo,
                  "Tablero de comunicación con pictogramas que habla en voz alta y juegos de vocabulario para niñas y niños.",
                  scripts=f'<script src="tablero.js?v={v("tablero.js")}" defer></script>')


def glosario():
    PARA = {"familias": "Para familias", "maestros": "Para maestros", "todos": "Para todos"}
    items = []
    for t in GLOSARIO:
        ej = f'<p class="ejemplo"><strong>Ejemplo:</strong> {esc(t["ejemplo"])}</p>' if t.get("ejemplo") else ""
        items.append(
            f'<article class="tarjeta termino" id="{slug(t["termino"])}" data-para="{esc(t.get("para", "todos"))}">'
            f'<h2>{esc(t["termino"])}</h2><p>{esc(t["definicion"])}</p>{ej}'
            f'<small class="pastilla">{PARA.get(t.get("para", "todos"), "")}</small></article>')
    datos = {"@context": "https://schema.org", "@type": "DefinedTermSet", "name": "Glosario de inclusión educativa",
             "hasDefinedTerm": [{"@type": "DefinedTerm", "name": t["termino"], "description": t["definicion"],
                                 "url": f"{SITIO['url']}/glosario.html#{slug(t['termino'])}"} for t in GLOSARIO]}
    cuerpo = (cabeza("📖", "Glosario", "Palabras que se oyen mucho en la escuela cuando se habla de inclusión, explicadas sin rodeos.", "cielo")
              + '<div class="buscador-glosario"><label for="g-busca">Buscar una palabra</label>'
              '<input type="search" id="g-busca" placeholder="Ej. TEA, ajustes, USAER" autocomplete="off"></div>'
              '<div class="chips-filtro" role="group" aria-label="Para quién" id="g-para">'
              '<button type="button" data-valor="" aria-pressed="true">Todas</button>'
              '<button type="button" data-valor="familias" aria-pressed="false">Para familias</button>'
              '<button type="button" data-valor="maestros" aria-pressed="false">Para maestros</button></div>'
              f'<p class="suave" id="g-cuenta" role="status">{len(GLOSARIO)} palabras</p>'
              f'<div id="g-lista">{"".join(items)}</div>'
              '<p id="g-nada" class="tarjeta" hidden>No encontré esa palabra. Prueba con otra o pregúntale a la maestra.</p>'
              '<script type="application/ld+json">' + json.dumps(datos, ensure_ascii=False).replace("</", "<\\/") + '</script>'
              """<script>(function(){var q=document.getElementById('g-busca'),para='',ts=[].slice.call(document.querySelectorAll('.termino'));
function n(t){return t.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();}
ts.forEach(function(t){t._t=n(t.textContent);});
function pinta(){var v=n(q.value.trim()),k=0;ts.forEach(function(t){var ok=(!v||t._t.indexOf(v)>=0)&&(!para||t.dataset.para===para||t.dataset.para==='todos');t.hidden=!ok;if(ok)k++;});
document.getElementById('g-cuenta').textContent=k+(k===1?' palabra':' palabras');document.getElementById('g-nada').hidden=k>0;}
q.addEventListener('input',pinta);
document.querySelectorAll('#g-para button').forEach(function(b){b.addEventListener('click',function(){para=b.dataset.valor;document.querySelectorAll('#g-para button').forEach(function(x){x.setAttribute('aria-pressed',String(x===b));});pinta();});});
var m=location.search.match(/[?&]q=([^&]+)/);if(m){q.value=decodeURIComponent(m[1]);pinta();}})();</script>""")
    return pagina("glosario.html", "Glosario de inclusión", cuerpo,
                  "Glosario de inclusión educativa para familias y maestros: BAP, DUA, ajustes razonables, USAER, TEA, TDAH y más, explicado sencillo.")


def peso_material(archivo):
    """Páginas y peso del PDF, para saber qué se va a descargar (contenido/material-datos.json)."""
    d = MATERIAL_DATOS.get(archivo)
    if not d:
        return ""
    mb = d["kb"] / 1024
    peso = f"{mb:.1f} MB" if mb >= 1 else f'{d["kb"]} KB'
    return f'<p class="suave">{d["p"]} {"página" if d["p"] == 1 else "páginas"} · {d["hoja"]} · {peso}</p>'


def ancla_material(m):
    return "m-" + slug(m["archivo"].rsplit(".", 1)[0])


def miniatura(m):
    """Primera hoja del PDF (herramientas/material/miniaturas.py)."""
    n = m["archivo"].rsplit(".", 1)[0] + ".webp"
    if not (ESTATICOS / "miniaturas" / n).exists():
        return '<span class="material-hoja" aria-hidden="true">📄</span>'
    return (f'<a class="material-hoja" href="material/{esc(m["archivo"])}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">'
            f'<img src="miniaturas/{esc(n)}" alt="" loading="lazy" decoding="async"></a>')


def material():
    niveles = [k for k in NIVELES if k != "todos" and any(m.get("nivel") == k for m in MATERIAL)]
    tarjetas = []
    for m in MATERIAL:
        nivel = m.get("nivel", "todos")
        tarjetas.append(
            f'<article class="tarjeta material" id="{ancla_material(m)}" data-nivel="{esc(nivel)}" data-tipo="{esc(m.get("tipo", ""))}" data-mat="{esc(m["archivo"].replace(".", "_"))}">{miniatura(m)}<div class="material-txt">'
            f'<div class="etiquetas"><span class="pastilla">{esc(NIVELES.get(nivel, nivel))}</span>'
            f'<span class="pastilla">{esc(m.get("materia", ""))}</span>'
            f'<span class="pastilla">{esc(TIPOS_MATERIAL.get(m.get("tipo"), m.get("tipo", "")))}</span></div>'
            f'<h2>{esc(m["titulo"])}</h2><p>{esc(m.get("descripcion", ""))}</p>{peso_material(m["archivo"])}'
            f'<div class="botones"><a class="boton" href="material/{esc(m["archivo"])}" download aria-label="Descargar {esc(m["titulo"])}">⬇️ Descargar</a>'
            f'<a class="boton sec" href="material/{esc(m["archivo"])}" target="_blank" rel="noopener" aria-label="Ver {esc(m["titulo"])} en otra pestaña">👁️ Ver</a>'
            f'<button type="button" class="compartir solo-icono" data-compartir="#{ancla_material(m)}" data-titulo="{esc(m["titulo"])}" aria-label="Compartir {esc(m["titulo"])}" hidden>{COMPARTIR}</button></div></div></article>')
    vacio = '<p class="tarjeta material-vacio">Muy pronto habrá material aquí.</p>' if not MATERIAL else ""
    cuerpo = (cabeza("📚", "Material", "Fichas, cuadernillos y formatos para descargar e imprimir.", "menta")
              + '<p class="tarjeta amarillo pl-aviso-material" data-perfil="maestra">⚡ <strong>¿Vas a planear una clase?</strong> '
              'En <a href="planear.html">Planeación rápida</a> eliges nivel y tema, y te sugiere qué fichas de aquí usar, con juegos y opciones DUA.</p>'
              + '<div class="busca-lista"><label class="sr" for="mat-busca">Buscar en Material</label>'
              f'<span aria-hidden="true">{LUPA}</span><input id="mat-busca" type="search" data-filtro-texto="nivel" placeholder="Busca por tema o título" autocomplete="off" enterkeyhint="search"></div>'
              + filtros("nivel", [(k, NIVELES[k]) for k in niveles])
              + filtros("tipo", [(k, t) for k, t in TIPOS_MATERIAL.items() if any(m.get("tipo") == k for m in MATERIAL)])
              + f'<p class="suave" data-filtro-cuenta role="status">{len(MATERIAL)} materiales</p>'
              + f'<div class="lista-material" data-filtrable="nivel tipo">{"".join(tarjetas)}</div>{vacio}')
    return pagina("material.html", "Material", cuerpo, "Material didáctico para descargar e imprimir, por nivel y materia.",
                  scripts=datos_js() + scripts_nube("material.js"))


def pictos(lista):
    """Tira de pictogramas: [[emoji, texto], ...]. Apoyo visual para quien aún no lee o lee con dificultad."""
    if not lista:
        return ""
    items = "".join(f'<li>{dibujo(p)}<small>{esc(p[1])}</small></li>' for p in lista)
    return f'<ol class="pictos" aria-label="Pasos con dibujos">{items}</ol>'


def avisos():
    grupos = sorted({a.get("grupo", "Todos") for a in AVISOS} - {"Todos"})
    items = []
    for a in AVISOS:
        g = a.get("grupo", "Todos")
        items.append(
            f'<article class="tarjeta aviso" data-grupo="{esc(g)}"><div class="fila">'
            f'<span class="emoji" aria-hidden="true">{a.get("emoji", "📣")}</span>'
            f'<div><h2>{esc(a["titulo"])}</h2><small class="suave">{esc(fecha_larga(a["fecha"]))} · Para: {esc(g)}</small></div></div>'
            f'{pictos(a.get("pictos"))}{md(a.get("texto", ""))}</article>')
    filtro = filtros("grupo", [(g, g) for g in grupos]) if grupos else ""
    cuerpo = (cabeza("📣", "Avisos", "Noticias y recordatorios para cada grupo.", "cielo") + filtro
              + f'<div data-filtrable="grupo">{"".join(items) or "<p>No hay avisos por ahora.</p>"}</div>')
    return pagina("avisos.html", "Avisos", cuerpo, "Avisos y recordatorios de la maestra para sus grupos.")


def dua():
    meta, cuerpo = leer_md("dua.md")
    return pagina("dua.html", meta.get("titulo", "DUA"), f'<div class="pagina-dua">{md(cuerpo)}</div>', meta.get("descripcion", ""))


def familias():
    guias = FAMILIAS.get("guias", [])
    tarjetas = "".join(
        f'<a class="seccion {esc(g["color"])}" href="familias-{esc(g["id"])}.html">{pintura(OBJETO.get(f"familias-{g['id']}.html") or planta_de(g["titulo"]))}'
        f'<strong>{esc(g["titulo"])}</strong><small>{esc(g["resumen"])}</small></a>' for g in guias)
    necesidades = "".join(
        f'<details class="tarjeta necesidad" id="n-{esc(n["id"])}"><summary><span aria-hidden="true">{n["emoji"]}</span> {esc(n["titulo"])}</summary>'
        f'<ul>{"".join(f"<li>{esc(i)}</li>" for i in n["ideas"])}</ul></details>' for n in FAMILIAS.get("necesidades", []))
    cuerpo = (cabeza("🏡", "Para familias", "Herramientas y guías para apoyar en casa.", "durazno")
              + '<section class="tarjeta empezar" id="empezar"><h2>🌱 ¿Por dónde empiezo?</h2><ol>'
              '<li><a href="familias-primeros-pasos.html"><strong>Lea «Primeros pasos»</strong></a><span>Es corta y no necesita saber nada antes.</span></li>'
              '<li><a href="diario.html"><strong>Anote algo que su hijo ya hace bien</strong></a><span>Se queda en su celular y sirve para platicar con la escuela.</span></li>'
              '<li><a href="buzon.html"><strong>Escríbale a la maestra</strong></a><span>Con una duda basta.</span></li></ol>'
              '<p class="suave">¿Ya tiene el código de su hijo? Entre a <a href="control-parental.html">Control parental</a>.</p></section>'
              + '<h2>Herramientas para la casa</h2>' + puertas("familias.html")
              + f'<h2>Guías</h2><div class="rejilla">{tarjetas}</div>'
              + '<h2>Ideas según la necesidad</h2><p class="suave">Toca una para abrirla.</p>'
              + f'<div class="necesidades">{necesidades}</div>')
    return pagina("familias.html", "Para familias", cuerpo, "Guías para mamás, papás y tutores sobre cómo apoyar en casa a niños con discapacidad.")


def guia_familia(g):
    secciones = "".join(
        f'<section class="tarjeta"><h2>{esc(s["titulo"])}</h2><ul>{"".join(f"<li>{esc(p)}</li>" for p in s["puntos"])}</ul></section>'
        for s in g["secciones"])
    cuerpo = (cabeza(g["emoji"], g["titulo"], g["entrada"], g["color"])
              + secciones
              + '<div class="botones no-imprimir"><button type="button" class="boton sec" onclick="print()">🖨️ Imprimir esta guía</button>'
              + '<a class="boton sec" href="familias.html">🏡 Ver más guías</a></div>')
    return pagina(f"familias-{g['id']}.html", g["titulo"], cuerpo, g["resumen"])


def juegos_pagina():
    cuerpo = cabeza("🎲", "Juegos", "Memorama, trivia, sopa de letras y más. Sin prisa y sin tiempo límite.", "rosa")
    return pagina("juegos.html", "Juegos", cuerpo, "Juegos educativos para celular: memorama, trivia, sopa de letras y más.",
                  scripts=datos_js(con_juegos=True) + scripts_nube("juegos.js"), pagina_id="juegos")


def actividades_pagina():
    cuerpo = cabeza("⭐", "Mis actividades", "En clase, en casa con tu familia o tú solo. ¡Haz crecer tu jardín! Si te atoras, toca a Lluvi: está en la esquina para ayudarte.", "amarillo")
    return pagina("actividades.html", "Actividades", cuerpo, "Actividades para la clase y para la casa, con estrellas e insignias.",
                  scripts=datos_js(con_juegos=True) + scripts_nube("juegos.js", "lluvi-ayuda.js"), pagina_id="actividades")


def panel_pagina():
    cuerpo = '<div id="panel" class="panel"><p class="suave">Cargando…</p></div>'
    return pagina("panel.html", "Panel de la maestra", cuerpo, "Panel privado.", indexar=False,
                  scripts=datos_js(con_panel=True) + scripts_nube("contexto.js", "examen.js", "portafolio.js", "control.js", "panel.js"))


def pagina_md(nombre, archivo, reemplazos=None):
    meta, cuerpo = leer_md(nombre)
    for k, val in (reemplazos or {}).items():
        cuerpo = cuerpo.replace("{{" + k + "}}", val)
    return pagina(archivo, meta.get("titulo", ""), f'<article class="tarjeta texto-largo">{md(cuerpo)}</article>',
                  meta.get("descripcion", ""), indexar=meta.get("indexar", True) is not False and meta.get("indexar") != "no")


def manifiesto():
    """Manifiesto de la app instalable (Android, iPhone y computadora)."""
    atajos = [("Juegos", "juegos.html", "Memorama, trivia, sopa de letras y más"),
              ("Mis actividades", "actividades.html", "Lo que dejó la maestra y mi jardín"),
              ("Rincón de calma", "calma.html", "Respira y descansa"),
              ("Panel de la maestra", "panel.html", "Alumnos, avance y metas")]
    m = {"id": "./", "name": SITIO["nombre"], "short_name": "Florecemos", "description": " ".join(SITIO["descripcion"].split()),
         "lang": "es-MX", "dir": "ltr", "start_url": "./", "scope": "./", "display": "standalone",
         "orientation": "any", "background_color": "#fbefe2", "theme_color": "#fbefe2",
         "categories": ["education", "kids"],
         "icons": [{"src": "app/icono-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
                   {"src": "app/icono-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
                   {"src": "app/icono-mascara-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}],
         "shortcuts": [{"name": n, "url": u, "description": d, "icons": [{"src": "app/icono-192.png", "sizes": "192x192"}]} for n, u, d in atajos]}
    (SALIDA / "manifest.webmanifest").write_text(json.dumps(m, ensure_ascii=False, indent=1), encoding="utf-8")


def app_pagina():
    pasos = [
        ("🤖", "Celular Android", "menta", ["Abre el sitio en <b>Chrome</b>.", "Toca el botón <b>📲 Instalar</b> de esta página o del aviso de arriba.",
                                         "Si no aparece: toca los tres puntitos <b>⋮</b> y elige <b>Instalar app</b> o <b>Agregar a la pantalla principal</b>."]),
        ("🍎", "iPhone o iPad", "cielo", ["Abre el sitio en <b>Safari</b>.", "Toca el botón <b>Compartir</b> (el cuadrito con la flecha hacia arriba ⬆️).",
                                        "Baja y elige <b>Agregar a inicio</b>. Luego toca <b>Agregar</b>."]),
        ("💻", "Computadora", "lavanda", ["Abre el sitio en <b>Chrome</b> o <b>Edge</b>.", "Haz clic en <b>📲 Instalar</b>, o en el iconito de instalar que sale a la derecha de la barra de direcciones.",
                                       "Se abre en su propia ventana, como un programa."]),
    ]
    tarjetas = "".join(f'<section class="tarjeta {c} app-pasos"><h2><span aria-hidden="true">{e}</span> {t}</h2><ol>'
                       + "".join(f"<li>{x}</li>" for x in xs) + "</ol></section>" for e, t, c, xs in pasos)
    cuerpo = (cabeza("📲", "Instalar app", f"Ten {SITIO['nombre']} en tu celular, junto a tus otras apps.", "rosa")
              + '<section class="tarjeta app-caja centro"><img class="app-icono" src="app/icono-192.png" alt="" width="96" height="96">'
              '<p class="app-lista" data-app-instalada hidden><b>✅ Ya tienes la app.</b> Búscala con el dibujo de Lluvi en tu pantalla de inicio.</p>'
              '<div data-app-instalable><button type="button" class="boton boton-instalar" data-instalar hidden>📲 Instalar la app</button>'
              '<p class="suave" data-instalar-espera>Si no ves el botón, sigue los pasos de tu aparato.</p></div></section>'
              '<h2>¿Qué tiene de bueno?</h2><ul class="app-ventajas">'
              '<li>🌷 Se abre con un toque, en pantalla completa y sin la barra del navegador.</li>'
              '<li>📡 Casi todos los juegos, los cuentos, el rincón de calma y ¡Leo y escribo! funcionan <b>sin internet</b>. Los videos de señas y los PDF sí lo necesitan.</li>'
              '<li>🔄 Se actualiza sola cada vez que la maestra agrega algo.</li>'
              '<li>🔒 No tiene anuncios y casi no ocupa espacio. No hace falta tienda de apps ni cuenta. Solo pide el micrófono si usas «Guardar silencio», para medir el ruido.</li></ul>'
              '<h2>Cómo instalarla</h2><div class="rejilla app-rejilla">' + tarjetas + "</div>"
              '<p class="suave">Para quitarla, se borra como cualquier otra app (deja presionado el ícono). Tu avance en los juegos se queda guardado en el celular.</p>')
    return pagina("app.html", "Instalar app", cuerpo, f"Instala {SITIO['nombre']} como app en tu celular o computadora. Funciona sin internet.")


def no_encontrada():
    """Página para direcciones que no existen. GitHub Pages la sirve desde cualquier ruta: por eso lleva <base>."""
    cuerpo = ('<section class="tarjeta perdida centro"><img src="mascota/lluvi-aturdido.svg" alt="" width="120" height="116">'
              '<h1>No encontramos esa página</h1><p>Puede que la dirección esté mal escrita o que la página haya cambiado de lugar.</p>'
              + buscar.caja() + '</section><h2 class="centro">¿A dónde quieres ir?</h2><div class="rejilla">'
              + "".join(tarjeta_puerta((h, HUBS[h][0], HUBS[h][1], x, HUBS[h][2])) for h, x in (
                  ("alumnos.html", "Juegos, cuentos y actividades."), ("familias.html", "Guías y apoyos para la casa."), ("docentes.html", "Planeación, ajustes y material.")))
              + "</div>")
    x = pagina("404.html", "Página no encontrada", cuerpo, "Esa página no existe.", indexar=False)
    return (x.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/">', 1)
            .replace('<a class="saltar" href="#contenido">', '<a class="saltar" href="#contenido" onclick="document.getElementById(\'contenido\').scrollIntoView();document.querySelector(\'main a, main input\').focus();return false">', 1))


def service_worker(paginas):
    """Guarda en el celular las páginas de alumnos para jugar sin internet (también la usa la app instalada)."""
    base = ["index.html", "app.html", "alumnos.html", "juegos.html", "actividades.html", "cuentos.html", "calma.html", "comunicacion.html",
            "vida-diaria.html", "leo.html", "buscar.html", "sin-internet.html"] + [n for n in paginas if n.startswith("leo-")] + aprender.PRECARGA + hogar.PRECARGA
    recursos = set()
    for n in base:
        recursos.update(re.findall(r'(?:src|href)="([a-z0-9-]+\.(?:js|css|svg)\?v=[0-9a-f]+)"', paginas[n]))
        recursos.update(re.findall(r'(?:src|srcset)="(visual/[a-z0-9-]+\.webp)"', paginas[n]))
    recursos.update(re.findall(r'data-indice="(buscar\.json\?v=[0-9a-f]+)"', paginas["index.html"]))
    lista = sorted(set(base) | recursos | {"./", "manifest.webmanifest", "app/icono-192.png", "app/apple-180.png", "favicon.png", "visual/pie.webp", "letras/grandstander.woff2", "letras/andika-400.woff2", "letras/andika-700.woff2", "letras/atkinson-400.woff2", "letras/atkinson-700.woff2"}
                  | {f"dibujos/{d.name}" for d in (ESTATICOS / "dibujos").glob("*.svg")}
                  | {f"arasaac/{a}.png" for a in sorted(ARASAAC)}
                  | {f'cuentos/{p["img"]}.webp' for c in CUENTOS for p in c["paginas"] if p.get("img")})
    version = hashlib.md5("".join(lista).encode() + b"".join(paginas[n].encode() for n in base)).hexdigest()[:10]
    sw = (ESTATICOS / "sw-plantilla.js").read_text(encoding="utf-8")
    sw = sw.replace("__VERSION__", version).replace("__PRECACHE__", json.dumps(lista))
    (SALIDA / "sw.js").write_text(sw, encoding="utf-8")


def main():
    revisar_caminos()
    revisar_juegos()
    if SALIDA.exists():
        shutil.rmtree(SALIDA)
    SALIDA.mkdir()
    for f in ESTATICOS.iterdir():
        if f.is_file() and f.name != "sw-plantilla.js":
            shutil.copy(f, SALIDA / f.name)
    if (ESTATICOS / "twemoji").exists():
        shutil.copytree(ESTATICOS / "twemoji", SALIDA / "twemoji")
    shutil.copytree(ESTATICOS / "mascota", SALIDA / "mascota")
    if (ESTATICOS / "arasaac").exists():
        shutil.copytree(ESTATICOS / "arasaac", SALIDA / "arasaac")
    shutil.copytree(ESTATICOS / "cuentos", SALIDA / "cuentos")
    shutil.copytree(ESTATICOS / "app", SALIDA / "app")
    shutil.copytree(ESTATICOS / "dibujos", SALIDA / "dibujos")
    shutil.copytree(ESTATICOS / "guia", SALIDA / "guia")
    shutil.copytree(ESTATICOS / "letras", SALIDA / "letras")
    shutil.copytree(ESTATICOS / "visual", SALIDA / "visual")
    (SALIDA / "miniaturas").mkdir()
    for m in MATERIAL:  # solo lo público: el material de la maestra no enseña ni su portada
        f = ESTATICOS / "miniaturas" / (m["archivo"].rsplit(".", 1)[0] + ".webp")
        if f.exists():
            shutil.copy(f, SALIDA / "miniaturas" / f.name)
    shutil.copytree(ESTATICOS / "senas", SALIDA / "senas")
    (SALIDA / "material").mkdir()
    privados = {m["archivo"] for m in MATERIAL_MAESTRA}
    (SALIDA / "maestra").mkdir()
    for f in [*(CONTENIDO / "material").glob("*.pdf"), *(CONTENIDO / "material").glob("*.xlsx")]:
        shutil.copy(f, SALIDA / ("maestra" if f.name in privados else "material") / f.name)
    (SALIDA / ".nojekyll").write_text("")
    contacto = SITIO.get("contacto") or "la maestra, en persona o por el medio que usen para comunicarse"
    paginas = {
        "index.html": portada(), "acerca.html": acerca(), "material.html": material(), "avisos.html": avisos(),
        "dua.html": dua(), "glosario.html": glosario(), "cuentos.html": cuentos(), "calma.html": calma(), "silencio.html": silencio(), "diario.html": diario(), "docentes.html": docentes(), "apps.html": apps_pagina(), "leer.html": leer_pagina(), "contexto.html": contexto_pagina(), "usicamm.html": usicamm_pagina(), "encuesta.html": encuesta_pagina(), "vida-diaria.html": vida_diaria(), "comunicacion.html": comunicacion(), "familias.html": familias(), "alumnos.html": alumnos(), "lsm.html": lsm_hub(), "leo.html": leo_hub(), "buzon.html": buzon(), "app.html": app_pagina(), "galeria.html": galeria(), "juegos.html": juegos_pagina(),
        "actividades.html": actividades_pagina(), "panel.html": panel_pagina(),
        "guia.html": pagina_md("guia.md", "guia.html"), "creditos.html": pagina_md("creditos.md", "creditos.html"),
        **apoyo.paginas(),  # Caja de herramientas para maestros (apoyo.py)
        "privacidad.html": pagina_md("privacidad.md", "privacidad.html", {
            "docente": DOCENTE["nombre"], "titulo": DOCENTE["titulo"].lower(),
            "lugar": DOCENTE["lugar"], "contacto": contacto}),
    }
    paginas.update(aprender.paginas())  # Aprende jugando (aprender.py)
    paginas.update(guia.paginas())  # Guía de estudio USICAMM (guia.py)
    paginas.update(planear.paginas())  # Planeación rápida (planear.py)
    paginas.update(hogar.paginas())  # Mi perfil, control parental y tiempo juntos (hogar.py)
    for g in FAMILIAS.get("guias", []):
        paginas[f"familias-{g['id']}.html"] = guia_familia(g)
    for u in LSM["unidades"]:
        paginas[f"lsm-{u['n']}.html"] = lsm_unidad(u)
    for i, l in enumerate(LEO["lecciones"]):
        paginas[f"leo-{l['id']}.html"] = leo_leccion(i, l)
    for s in SITIO["secciones"]:
        if s.get("estado") != "listo" and f"{s['id']}.html" not in paginas:
            paginas[f"{s['id']}.html"] = pagina(f"{s['id']}.html", s["titulo"], f'<p>{esc(s["texto"])}</p>')
    paginas["sin-internet.html"] = pagina("sin-internet.html", "Sin internet",
        cabeza("📡", "Sin internet", "Esta página todavía no estaba guardada en tu celular.", "amarillo")
        + '<p>Mientras vuelve la señal, puedes usar lo que ya se guardó:</p>' + puertas("alumnos.html")
        + '<p class="suave">Las páginas que abres con internet se guardan solas para la próxima vez.</p>', indexar=False)
    paginas.update(buscar.paginas())  # Buscador (buscar.py)
    paginas["404.html"] = no_encontrada()
    datos = buscar.indice(paginas)
    (SALIDA / "buscar.json").write_text(datos, encoding="utf-8")
    huella = hashlib.md5(datos.encode()).hexdigest()[:8]
    paginas = {n: x.replace("__INDICE__", huella) for n, x in paginas.items()}
    for nombre, contenido in paginas.items():
        (SALIDA / nombre).write_text(contenido, encoding="utf-8")
    service_worker(paginas)
    manifiesto()
    hoy = date.today().isoformat()
    publicas = [n for n in paginas if n not in ("panel.html", "guia.html", "encuesta.html", "sin-internet.html", "buscar.html", "404.html")]
    urls = "".join(f"<url><loc>{SITIO['url']}/{'' if n == 'index.html' else n}</loc><lastmod>{hoy}</lastmod></url>" for n in publicas)
    (SALIDA / "sitemap.xml").write_text(
        f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>')
    (SALIDA / "robots.txt").write_text(
        f"User-agent: *\nDisallow: /panel.html\nDisallow: /guia.html\nDisallow: /maestra/\nAllow: /\nSitemap: {SITIO['url']}/sitemap.xml\n")
    aviso = "" if firebase_listo() else " (Firebase sin configurar: el sitio funciona sin códigos)"
    print(f"Listo: {len(paginas)} páginas en {SALIDA}{aviso}")


import aprender  # noqa: E402  (Aprende jugando: páginas en aprender.py)
aprender.registrar(__import__(__name__))
import apoyo  # noqa: E402  (Caja de herramientas para maestros: páginas en apoyo.py)
apoyo.registrar(__import__(__name__))
import guia  # noqa: E402  (Guía de estudio USICAMM: páginas en guia.py)
guia.registrar(__import__(__name__))
import planear  # noqa: E402  (Planeación rápida: páginas en planear.py)
planear.registrar(__import__(__name__))
import buscar  # noqa: E402  (Buscador: página e índice en buscar.py)
buscar.registrar(__import__(__name__))
import hogar  # noqa: E402  (Mi perfil, control parental y tiempo juntos: páginas en hogar.py)
hogar.registrar(__import__(__name__))

if __name__ == "__main__":
    main()

"""Buscador del sitio: buscar.html y el índice buscar.json.

build.py llama a registrar(), a paginas() y, con todas las páginas ya hechas, a indice().
El índice se arma aquí con lo que ya es público (títulos, resúmenes, juegos, material, señas, palabras) y la
búsqueda ocurre en el aparato (estaticos/buscar.js): lo que se escribe no sale del celular ni se guarda.
Sinónimos y palabras de más en contenido/buscar.yaml.
"""
import html
import json
import re

B = None
D = None
TIPOS = [("pagina", "📄", "Páginas"), ("juego", "🎲", "Juegos"), ("material", "📚", "Material"), ("letra", "🔤", "Leer y escribir"),
         ("cuento", "📖", "Cuentos"), ("sena", "🤟", "Señas"), ("guia", "🧰", "Guías y apoyos"), ("palabra", "🔎", "Palabras")]
N = {t[0]: i for i, t in enumerate(TIPOS)}


def registrar(b):
    global B, D
    B = b
    D = b.cargar("buscar.yaml")
    b.PADRE["buscar.html"] = "index.html"


def caja(i="b-texto"):
    return (f'<form class="b-forma" role="search" action="buscar.html"><label class="sr" for="{i}">Buscar en el sitio</label>'
            f'<input id="{i}" type="search" placeholder="¿Qué buscas?" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">'
            '<button type="submit" class="boton">Buscar</button></form>')


def paginas():
    cuerpo = (B.cabeza("🔎", "Buscar", "Juegos, material, señas, guías y todo lo del sitio.", "cielo")
              + f'<section class="b-pagina" id="buscar-pagina">{caja()}<div class="b-salida"></div></section>'
              '<noscript><p class="tarjeta">El buscador necesita JavaScript. También puede entrar por '
              '<a href="alumnos.html">Alumnos</a>, <a href="familias.html">Familias</a> o <a href="docentes.html">Maestros</a>.</p></noscript>')
    return {"buscar.html": B.pagina("buscar.html", "Buscar", cuerpo, "Busca juegos, material, señas y guías en Todos Florecemos.",
                                    scripts=f'<script src="buscar.js?v={B.v("buscar.js")}" defer></script>')}


def _corto(t, n=110):
    t = " ".join(str(t or "").split())
    return t if len(t) <= n else t[:n].rsplit(" ", 1)[0].rstrip(",.;:") + "…"


def indice(paginas_):
    """Lista de [título, dirección, tipo, emoji, texto, palabras de más, perfil]."""
    filas, vistas = [], set()

    def pon(titulo, url, tipo, emoji, texto="", mas="", perfil=""):
        if url not in vistas:
            vistas.add(url)
            filas.append([titulo, url, N[tipo], emoji, _corto(texto), " ".join(str(mas).split()), perfil])

    emojis = {}
    for hub, (e, titulo, _, principales, mas) in B.HUBS.items():
        emojis[hub] = e
        for t in principales + mas:
            for h, pe, *_ in (t[5] if t[0] == "tema" else [t]):
                emojis.setdefault(h.split("#")[0], pe)
    for i, l in enumerate(B.LEO["lecciones"]):
        pon(l["titulo"], f"leo-{l['id']}.html", "letra", "🔤", "Lección de ¡Leo y escribo!", "letra " + " ".join(x[1] for x in l.get("dibujos", [])), "alumno")
    for u in B.LSM["unidades"]:
        pon(u["titulo"], f"lsm-{u['n']}.html", "sena", "🤟", f"Unidad {u['n']} de Manos que hablan. {u.get('sub', '')}",
            ", ".join(str(s["p"]) for s in u["senas"]))
    for c in B.CUENTOS:
        pon(c["titulo"], f"cuentos.html#cuento/{c['id']}", "cuento", c["emoji"], c["resumen"], "cuento social")
    for tipo, bancos in B.JUEGOS.items():
        e, nombre = B.TIPO_JUEGO[tipo][:2] if tipo in B.TIPO_JUEGO else ("🕵️", "Misión en familia")
        for b in bancos:
            nivel = B.NIVELES.get(b.get("nivel", "todos"), "")
            donde = f"actividades.html#jugar/{tipo}:{b['id']}/familia" if tipo == "misiones" else f"juegos.html#jugar/{tipo}:{b['id']}/solo"
            pon(b["titulo"], donde, "juego", b.get("emoji", e), f"{nombre} · {nivel}", b.get("resumen", ""), "alumno")
    for m in B.MATERIAL:
        pon(m["titulo"], f"material.html#{B.ancla_material(m)}", "material", "📚", m.get("descripcion", ""),
            f"{m.get('materia', '')} {B.TIPOS_MATERIAL.get(m.get('tipo'), '')} {B.NIVELES.get(m.get('nivel'), '')} pdf imprimir", "familia maestra")
    for n in B.FAMILIAS.get("necesidades", []):
        pon(f"{n['titulo']}: ideas para la casa", f"familias.html#n-{n['id']}", "guia", n["emoji"], n["ideas"][0], " ".join(n["ideas"]), "familia")
    for c in B.cargar("condiciones.yaml")["condiciones"]:
        pon(f"{c['titulo']}: guía para el salón", f"condiciones.html#{c['id']}", "guia", c["emoji"], c["que"], "condición discapacidad salón", "maestra")
    for b in B.cargar("ajustes.yaml")["barreras"]:
        pon(f"Ajustes: {b['titulo'].lower()}", f"ajustes.html#{b['id']}", "guia", b["emoji"], b["cuando"], "ajustes razonables barrera", "maestra")
    for n in B.APPS["necesidades"]:
        pon(f"Apps: {n['titulo'].lower()}", f"apps.html#{n['id']}", "guia", n["emoji"], n["idea"], "aplicaciones celular tecnología", "familia maestra")
    for h in B.VIDA:
        pon(h["titulo"], f"vida-diaria.html#{h['id']}", "guia", h["emoji"], "Pasos con dibujos", " ".join(p[1] for p in h["pasos"]))
    for t in B.GLOSARIO:
        pon(t["termino"], f"glosario.html#{B.slug(t['termino'])}", "palabra", "🔎", t["definicion"], "significado qué es", "familia maestra")
    fuera = B.PRIVADAS - {"diario.html", "buzon.html", "perfil.html", "control-parental.html", "tiempo-juntos.html"}
    for nombre, contenido in paginas_.items():
        if nombre in fuera or nombre in ("index.html", "buscar.html") or '<meta name="robots" content="noindex' in contenido:
            continue
        titulo = html.unescape(re.search(r"<title>(.*?)</title>", contenido, re.S).group(1)).rsplit(" · ", 1)[0]
        desc = html.unescape(re.search(r'<meta name="description" content="(.*?)">', contenido, re.S).group(1))
        padre = B.PADRE.get(nombre, "familias.html" if nombre.startswith("familias-") else "")
        perfil = {"alumnos.html": "alumno", "familias.html": "familia", "docentes.html": "maestra"}.get(nombre if nombre in B.HUBS else padre, "")
        pon(titulo, nombre, "guia" if nombre.startswith("familias-") else "pagina", emojis.get(nombre, "📄"), desc, D["paginas"].get(nombre, ""), perfil)
    for nombre in D["paginas"]:
        if nombre not in paginas_:
            raise SystemExit(f"buscar.yaml: no existe la página {nombre}")
    for grupo in D["accesos"].values():
        for a in grupo:
            if a[2] not in paginas_:
                raise SystemExit(f"buscar.yaml: no existe {a[2]}")
    for f in filas:  # un resultado que no abre es peor que no salir
        archivo, _, ancla = f[1].partition("#")
        if archivo not in paginas_:
            raise SystemExit(f"Buscador: no existe {archivo}")
        if ancla and "/" not in ancla and f'id="{ancla}"' not in paginas_[archivo]:
            raise SystemExit(f"Buscador: {archivo} no tiene «{ancla}»")
    return json.dumps({"tipos": [[e, n] for _, e, n in TIPOS], "sin": D["sinonimos"], "sug": D["sugerencias"], "acc": D["accesos"], "f": filas},
                      ensure_ascii=False, separators=(",", ":"))

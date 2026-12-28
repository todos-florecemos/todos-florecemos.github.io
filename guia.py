"""Guía de estudio USICAMM en línea (usicamm-guia.html y usicamm-NN.html).

El contenido sale de la guía propia en LaTeX (contenido/plantillas/guia-usicamm/).
Para actualizarlo: python3 herramientas/guia/tex_a_web.py --figuras && python3 build.py
Estilos en estaticos/guia.css y lógica (avance, preguntas) en estaticos/guia.js.
"""
import json

B = None
TEMAS = []
AREAS = {1: ("📜", "Aspectos normativos", "Constitución, leyes y acuerdos que dan marco a la escuela."),
         2: ("🧠", "Intervención docente", "Cómo aprenden niñas y niños y cómo se enseña con el Plan 2022."),
         3: ("🏫", "Escuela y comunidad", "Trabajo colegiado, mejora continua, convivencia y seguridad.")}
# Lecturas de usicamm.yaml que no tienen tema propio pero se estudian en otro
EXTRA = {"fase2": "11", "fase4": "11", "fase5": "11", "fase6": "11", "lsr4": "12", "lsr5": "12"}


def registrar(b):
    global B, TEMAS
    B = b
    TEMAS = json.loads((b.CONTENIDO / "guia-usicamm.json").read_text(encoding="utf-8"))
    b.PADRE["usicamm-guia.html"] = "usicamm.html"
    b.NOMBRE_PAGINA["usicamm.html"] = "Prepárate para USICAMM"
    b.NOMBRE_PAGINA["usicamm-guia.html"] = "Guía de estudio"
    for t in TEMAS:
        b.PADRE[archivo(t)] = "usicamm-guia.html"


def archivo(t):
    return f"usicamm-{t['n']}.html"


def tema_de_lectura():
    """lectura de usicamm.yaml → archivo del tema de la guía."""
    m = {t["lectura"]: archivo(t) for t in TEMAS}
    for l, n in EXTRA.items():
        m[l] = f"usicamm-{n}.html"
    return m


def reactivos():
    """Preguntas de la guía en el formato del simulador {l, p, o, r, e}."""
    out = []
    for t in TEMAS:
        for q in t["preguntas"]:
            out.append({"l": t["lectura"], "p": q["p"], "o": q["o"], "r": q["r"],
                        "e": f"{q['e']} (Guía de estudio, tema {t['n']})"})
    return out


def j(x):
    return json.dumps(x, ensure_ascii=False).replace("</", "<\\/")


def cabeza_js():
    return (f'<link rel="stylesheet" href="guia.css?v={B.v("guia.css")}">'
            f'<script src="guia.js?v={B.v("guia.js")}" defer></script>')


def fig(html):
    """Pone la huella a cada dibujo para que el celular no use una copia vieja."""
    import re
    # En el celular los esquemas se deslizan de lado: también con el teclado.
    html = html.replace('<figure class="gu-fig">', '<figure class="gu-fig" tabindex="0" role="group" aria-label="Esquema del tema, en imagen">')
    return re.sub(r'src="(guia/[^"?]+)\?v=FIGV"', lambda m: f'src="{m.group(1)}?v={B.v(m.group(1))}"', html)


def hub():
    bloques = []
    for a, (e, t, x) in AREAS.items():
        tarjetas = "".join(
            f'<a class="gu-ficha-tema" href="{archivo(tm)}" data-gu-tema="{tm["n"]}">'
            f'<span class="gu-n">{tm["n"]}</span><span class="gu-ft"><strong>{B.esc(tm["titulo"])}</strong>'
            f'<small>{B.esc(tm["sub"])}</small><span class="gu-estado" data-gu-estado="{tm["n"]}"></span></span></a>'
            for tm in TEMAS if tm["area"] == a)
        bloques.append(f'<section class="gu-area"><h2><span class="gu-area-n">Área {a}</span> {B.esc(t)}</h2>'
                       f'<p class="suave">{B.esc(x)}</p><div class="gu-lista">{tarjetas}</div></section>')
    total = len(TEMAS)
    preguntas = sum(len(t["preguntas"]) for t in TEMAS)
    cuerpo = (
        '<div class="gu">'
        '<header class="gu-portada"><p class="gu-sobre">Admisión docente · primaria y educación especial</p>'
        '<h1>Guía de <span>estudio</span></h1>'
        f'<p>{total} temas con las ideas clave de cada lectura oficial, esquemas, trampas del examen, un recuadro para educación especial '
        f'y {preguntas} preguntas para practicar. Todo está escrito para este sitio a partir de los documentos oficiales, '
        'con el artículo o la página de donde sale cada dato.</p>'
        '<p class="botones"><a class="boton" href="#" data-gu-seguir hidden>▶️ Seguir donde me quedé</a>'
        '<a class="boton sec" href="material/guia-usicamm.pdf" download>📄 Descargar en PDF (98 páginas)</a></p>'
        '<div class="gu-avance" aria-live="polite"><div class="us-barra"><span data-gu-barra style="width:0%"></span></div>'
        '<p class="suave" data-gu-resumen>Aún no marcas ningún tema.</p></div></header>'
        '<section class="tarjeta gu-como"><h2>Cómo usarla</h2><ol>'
        '<li>Elige el tema que te toca hoy (si tienes tu plan en «Prepárate para USICAMM», sigue ese orden).</li>'
        '<li>Lee «En pocas palabras» y luego el tema completo con calma. Los esquemas se pueden ampliar con los dedos.</li>'
        '<li>Contesta las 8 preguntas sin ver el texto. Cada una te dice por qué.</li>'
        '<li>Marca «Ya lo estudié». Tu avance se guarda solo en este aparato.</li></ol>'
        '<p class="suave">Revisa siempre qué lecturas pide la guía oficial de tu examen: cada tema lo dice en «Qué pide la guía oficial».</p></section>'
        + "".join(bloques) +
        '<p class="suave">Material gratuito hecho con documentos oficiales públicos. No es material oficial de la USICAMM ni de la SEP '
        'y no sustituye leer los documentos. Los recuadros «Para profundizar» citan por página otras guías de estudio; su contenido no se reproduce aquí. '
        'Letra de los títulos: Bebas Neue (SIL Open Font License).</p></div>')
    return B.pagina("usicamm-guia.html", "Guía de estudio USICAMM", cuerpo,
                    "Guía de estudio gratuita para el examen de admisión docente USICAMM (primaria y educación especial): 20 temas con ideas clave, esquemas, trampas del examen y preguntas con su explicación.",
                    scripts=cabeza_js() + f"<script>window.TF_GUIA={j([{'n': t['n'], 't': t['titulo'], 'q': len(t['preguntas'])} for t in TEMAS])};</script>")


def pagina_tema(k, t):
    ant = TEMAS[k - 1] if k > 0 else None
    sig = TEMAS[k + 1] if k + 1 < len(TEMAS) else None
    f = t["ficha"]
    ficha = (f'<details class="gu-oficial" open><summary>Qué pide la guía oficial</summary><dl>'
             f'<dt>Área</dt><dd>{f["area"]}</dd><dt>Primaria</dt><dd>{f["primaria"]}</dd>'
             f'<dt>Ed. especial</dt><dd>{f["especial"]}</dd><dt>Documento</dt><dd>{f["documento"]}</dd></dl></details>')
    preg = (f'<section class="gu-preguntas" id="preguntas"><h2>Así lo preguntan</h2>'
            '<p class="suave">Contesta sin ver el texto. Al elegir, te digo si acertaste y por qué.</p>'
            '<div data-gu-quiz><p class="suave">Cargando preguntas…</p></div></section>')
    cuerpo_html = fig(t["html"]).replace("<!--PREGUNTAS-->", preg)
    if "<!--PREGUNTAS-->" not in t["html"]:
        cuerpo_html += preg
    nav = '<nav class="gu-nav" aria-label="Otros temas">'
    nav += (f'<a href="{archivo(ant)}">← {ant["n"]}. {B.esc(ant["titulo"])}</a>' if ant else '<span></span>')
    nav += f'<a href="usicamm-guia.html" class="gu-nav-i">Índice</a>'
    nav += (f'<a href="{archivo(sig)}">{sig["n"]}. {B.esc(sig["titulo"])} →</a>' if sig else '<span></span>')
    nav += "</nav>"
    icono = f'guia/t{t["n"]}-0.svg'
    cuerpo = (
        f'<div class="gu" data-gu-pagina="{t["n"]}">'
        f'<header class="gu-heroe"><div class="gu-heroe-txt"><p class="gu-tema">Tema</p><p class="gu-numero" aria-hidden="true">{t["n"]}</p>'
        f'<h1><span class="sr">Tema {t["n"]}: </span>{B.esc(t["titulo"])}</h1><p class="gu-sub">{B.esc(t["sub"])}</p></div>'
        f'<img class="gu-icono" src="{icono}?v={B.v(icono)}" alt="" width="340" height="227"></header>'
        f'{ficha}'
        f'<div class="gu-cuerpo">{cuerpo_html}</div>'
        + (f'<aside class="gu-profundiza"><p class="gu-etq">Para profundizar</p>{t["profundiza"]}</aside>' if t["profundiza"] else "")
        + '<p class="gu-marcar"><label><input type="checkbox" data-gu-hecho> Ya lo estudié</label></p>'
        + nav + "</div>")
    datos = {"n": t["n"], "q": t["preguntas"]}
    return B.pagina(archivo(t), f"Tema {t['n']}: {t['titulo']} · Guía USICAMM", cuerpo,
                    f"Guía de estudio USICAMM, tema {t['n']}: {t['titulo']}. Ideas clave, esquemas, trampas del examen y preguntas con explicación.",
                    scripts=cabeza_js() + f"<script>window.TF_GUIA_TEMA={j(datos)};</script>")


def paginas():
    out = {"usicamm-guia.html": hub()}
    for k, t in enumerate(TEMAS):
        out[archivo(t)] = pagina_tema(k, t)
    return out

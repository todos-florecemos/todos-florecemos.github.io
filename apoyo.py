"""Caja de herramientas para maestros: material abierto para cualquier docente.

caja.html (puerta), ajustes.html (banco de ajustes razonables), formatos.html (Word y PDF),
condiciones.html (guías rápidas por condición), fechas.html (calendario de fechas inclusivas)
y rubricas.html (rúbricas DUA). El contenido está en contenido/ajustes.yaml, condiciones.yaml,
fechas.yaml y rubricas.yaml. Los PDF salen de herramientas/apoyo/hacer_tex.py y los Word de
herramientas/apoyo/hacer_docx.py. Lógica en estaticos/apoyo.js y estilos en estaticos/apoyo.css.

build.py llama a registrar(modulo) antes de generar y a paginas() dentro de main().
"""
import shutil

B = None
AJ = CO = FE = RU = None

SECCIONES = [
    ("ajustes.html", "🧰", "Banco de ajustes razonables", "Más de 60 ajustes por tipo de barrera, listos para copiar a tu plan.", "menta"),
    ("formatos.html", "📝", "Formatos editables", "Plan de intervención, registro de observación y entrevista con la familia, en Word y PDF.", "lavanda"),
    ("condiciones.html", "🧩", "Guías rápidas por condición", "TEA, TDAH, discapacidad intelectual, auditiva y visual: qué hacer en el aula.", "cielo"),
    ("fechas.html", "📅", "Calendario de fechas inclusivas", "Fechas del ciclo escolar con una actividad para cada una.", "amarillo"),
    ("rubricas.html", "📏", "Rúbricas DUA", "Revisa y adapta una evaluación sin bajar la meta.", "rosa"),
]

FORMATOS = [
    ("plan-intervencion", "🗺️", "Plan de intervención",
     "Fortalezas, barreras, ajustes razonables, metas que se pueden observar, quién hace qué y seguimiento. Para revisarlo con la familia y con USAER.", "2 hojas"),
    ("registro-observacion", "👀", "Registro de observación y de ajustes",
     "Una hoja horizontal para anotar lo que observas en clase y otra para llevar qué ajustes pruebas y si funcionaron.", "2 hojas horizontales"),
    ("entrevista-familia", "🏡", "Entrevista inicial con la familia",
     "Gustos, salud y apoyos, la vida en casa, su paso por la escuela y lo que la familia espera. Para la primera reunión del ciclo.", "2 hojas"),
]

PDF = {"ajustes": "banco-ajustes.pdf", "condiciones": "guias-condiciones.pdf",
       "fechas": "calendario-inclusivo.pdf", "rubricas": "rubricas-dua.pdf"}

MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre",
         "octubre", "noviembre", "diciembre"]
ORDINAL = {"1": "Primer", "2": "Segundo", "3": "Tercer", "4": "Cuarto", "u": "Último"}


def registrar(b):
    """Agrega la tarjeta «Caja de herramientas» a Maestros y dice de quién cuelga cada página."""
    global B, AJ, CO, FE, RU
    B = b
    AJ, CO, FE, RU = (b.cargar(n) for n in ("ajustes.yaml", "condiciones.yaml", "fechas.yaml", "rubricas.yaml"))
    hub = b.HUBS["docentes.html"]
    principales, mas = hub[3], hub[4]
    if not any(t[0] == "caja.html" for t in principales):
        principales.insert(1, ("caja.html", "🧰", "Caja de herramientas",
                               "Ajustes para copiar, formatos en Word, guías por condición, fechas y rúbricas DUA.", "menta"))
        # Para no pasar de 6 tarjetas grandes baja a «Ver más» «Tecnología que incluye» y, si hace falta,
        # «Material» (que también está en el menú de arriba).
        for h in ("apps.html", "material.html"):
            for t in list(principales):
                if t[0] == h and len(principales) > 6:
                    principales.remove(t)
                    mas.insert(0, t)
    b.PADRE["caja.html"] = "docentes.html"
    b.NOMBRE_PAGINA["caja.html"] = "Caja de herramientas"
    for s in SECCIONES:
        b.PADRE[s[0]] = "caja.html"


def cabeza_js():
    return (f'<link rel="stylesheet" href="apoyo.css?v={B.v("apoyo.css")}">'
            f'<script src="apoyo.js?v={B.v("apoyo.js")}" defer></script>')


def esc(t):
    return B.esc(t)


def descarga(clave, texto="⬇️ Descargar en PDF"):
    return f'<a class="boton chico" href="material/{PDF[clave]}" download>{texto}</a>'


def abierto():
    return ('<p class="ap-abierto suave">🌻 Material abierto: úsalo, imprímelo y compártelo con otros maestros. '
            'Si lo compartes, menciona a Todos Florecemos.</p>')


def caja():
    tarjetas = "".join(B.tarjeta_puerta(s) for s in SECCIONES)
    cuerpo = (B.cabeza("🧰", "Caja de herramientas", "Material abierto para cualquier maestra o maestro que quiera incluir a todos en su salón.", "menta")
              + f'<div class="rejilla puertas-sub">{tarjetas}</div>'
              + '<section class="tarjeta"><h2>¿Por dónde empiezo?</h2><ol>'
              '<li>Si ya sabes qué le pasa a tu alumno, lee su <a href="condiciones.html">guía rápida</a>.</li>'
              '<li>Busca la barrera en el <a href="ajustes.html">banco de ajustes</a> y copia dos o tres para probar.</li>'
              '<li>Anótalos en el <a href="formatos.html">plan de intervención</a> y lleva el registro de si funcionaron.</li>'
              '<li>Antes del próximo examen, revísalo con las <a href="rubricas.html">rúbricas DUA</a>.</li></ol></section>'
              + abierto())
    return B.pagina("caja.html", "Caja de herramientas para maestros", cuerpo,
                    "Material abierto para docentes: banco de ajustes razonables, formatos en Word, guías por condición, calendario de fechas inclusivas y rúbricas DUA.",
                    scripts=cabeza_js())


def ajustes():
    et = AJ["etiquetas"]
    chips = '<button type="button" data-aj-filtro="" aria-pressed="true">Todos</button>' + "".join(
        f'<button type="button" data-aj-filtro="{k}" aria-pressed="false">{esc(v)}</button>' for k, v in et.items() if k != "todos")
    indice = "".join(f'<a href="#{b["id"]}" class="pastilla">{b["emoji"]} {esc(b["titulo"])}</a> ' for b in AJ["barreras"])
    secciones = []
    n = 0
    for b in AJ["barreras"]:
        items = []
        for a in b["ajustes"]:
            n += 1
            tags = "".join(f'<span class="pastilla">{esc(et[p])}</span>' for p in a["p"])
            items.append(f'<li class="aj" data-p="{" ".join(a["p"])}" data-id="{b["id"]}-{n}">'
                         f'<p class="aj-t">{esc(a["t"])}</p><div class="aj-pie"><span class="aj-tags">{tags}</span>'
                         f'<span class="aj-botones"><button type="button" class="boton sec chico" data-aj-copiar>📋 Copiar</button>'
                         f'<button type="button" class="boton sec chico" data-aj-elegir aria-pressed="false">➕ A mi lista</button></span></div></li>')
        secciones.append(
            f'<section class="aj-barrera tarjeta {b["color"]}" id="{b["id"]}"><h2><span aria-hidden="true">{b["emoji"]}</span> {esc(b["titulo"])}</h2>'
            f'<p><strong>La barrera:</strong> {esc(b["cuando"])}</p><p class="suave">Por ejemplo: {esc(b["ejemplo"])}</p>'
            f'<ul class="aj-lista">{"".join(items)}</ul></section>')
    cuerpo = (B.cabeza("🧰", "Banco de ajustes razonables", AJ["intro"], "menta")
              + f'<p class="tarjeta amarillo">⚖️ {esc(AJ["ley"])}</p>'
              + '<div class="tarjeta aj-buscar"><label for="aj-q"><strong>🔎 Buscar un ajuste</strong></label>'
              '<input id="aj-q" type="search" placeholder="Por ejemplo: examen, ruido, instrucciones" autocomplete="off">'
              f'<p class="suave">Ver los que suelen servir para:</p><div class="chips-filtro" role="group" aria-label="Filtrar por condición">{chips}</div>'
              '<p class="aj-cuenta suave" aria-live="polite"></p></div>'
              + f'<p class="indice-vida">{indice}</p>'
              + "".join(secciones)
              + '<p class="aj-nada tarjeta" hidden>No encontré ajustes con esa búsqueda. Prueba con otra palabra.</p>'
              + '<div class="aj-mi-lista" hidden><div><strong>📌 Mi lista: <span data-aj-n>0</span></strong></div>'
              '<div class="botones"><button type="button" class="boton chico" data-aj-copiar-lista>📋 Copiar todo</button>'
              '<button type="button" class="boton sec chico" data-aj-ver-lista>👀 Ver e imprimir</button>'
              '<button type="button" class="boton sec chico" data-aj-borrar-lista>🗑️ Vaciar</button></div></div>'
              + f'<p class="botones">{descarga("ajustes", "⬇️ Todo el banco en PDF")} <a class="boton sec chico" href="formatos.html">📝 Pasarlos al plan de intervención</a></p>'
              + abierto())
    return B.pagina("ajustes.html", "Banco de ajustes razonables", cuerpo,
                    "Banco de ajustes razonables por tipo de barrera (físicas, comunicación, enseñanza, evaluación, actitudinales, organizativas y emocionales), listos para copiar a un plan.",
                    scripts=cabeza_js())


def formatos():
    tarjetas = "".join(
        f'<article class="tarjeta ap-formato"><h2><span aria-hidden="true">{e}</span> {esc(t)}</h2><p>{esc(x)}</p>'
        f'<p class="suave">{esc(h)} · tamaño carta</p><p class="botones">'
        f'<a class="boton chico" href="material/{i}.docx" download>📄 Word (editable)</a>'
        f'<a class="boton sec chico" href="material/{i}.pdf" download>🖨️ PDF para imprimir</a></p></article>'
        for i, e, t, x, h in FORMATOS)
    cuerpo = (B.cabeza("📝", "Formatos editables", "Tres formatos para dar seguimiento a un alumno. Descarga el Word para llenarlo en la computadora o el PDF para imprimirlo y llenarlo a mano.", "lavanda")
              + f'<div class="ap-formatos">{tarjetas}</div>'
              + '<section class="tarjeta"><h2>Consejos para llenarlos</h2><ul>'
              '<li>Empieza por las fortalezas: lo que el alumno ya hace bien es la base del plan.</li>'
              '<li>Escribe las barreras en el entorno («las instrucciones solo se dan de forma oral»), no en el niño.</li>'
              '<li>Copia ajustes del <a href="ajustes.html">banco de ajustes</a> y prueba uno a la vez, al menos dos semanas.</li>'
              '<li>Las metas deben poderse observar: «lee 20 palabras de dos sílabas en un minuto» en lugar de «mejora su lectura».</li>'
              '<li>Estos formatos llevan datos personales. Guárdalos en el expediente y no los subas a internet ni a grupos de WhatsApp.</li>'
              '</ul></section>'
              + '<p class="suave">El Word se abre también en Google Docs, LibreOffice y en el celular con la app de Word o de Documentos de Google.</p>'
              + abierto())
    return B.pagina("formatos.html", "Formatos editables para maestros", cuerpo,
                    "Plan de intervención, registro de observación y de ajustes, y entrevista inicial con la familia, en Word editable y en PDF.",
                    scripts=cabeza_js())


def lista(t, xs, clase=""):
    return f'<h3>{t}</h3><ul class="{clase}">{"".join(f"<li>{esc(x)}</li>" for x in xs)}</ul>'


def condiciones():
    indice = "".join(f'<a href="#{c["id"]}" class="pastilla">{c["emoji"]} {esc(c["titulo"].split(" (")[0])}</a> ' for c in CO["condiciones"])
    bloques = []
    for c in CO["condiciones"]:
        fuentes = "".join(f'<li><a href="{esc(u)}" target="_blank" rel="noopener">{esc(n)} ↗</a></li>' for n, u in c["fuentes"])
        bloques.append(
            f'<details class="tarjeta necesidad co-guia" id="{c["id"]}"><summary><span aria-hidden="true">{c["emoji"]}</span> {esc(c["titulo"])}</summary>'
            f'<div class="co-que tarjeta {c["color"]}"><h3>¿Qué es?</h3><p>{esc(c["que"])}</p></div>'
            f'<div class="co-dos">{lista("👀 Lo que puedes notar en el salón", c["senales"])}{lista("🏫 Qué hacer en el aula", c["aula"], "co-hacer")}</div>'
            f'<div class="co-dos">{lista("📝 Al evaluar", c["evaluar"])}{lista("🚫 Mejor evitar", c["evitar"])}</div>'
            f'<div class="co-mito"><p><strong>Mito:</strong> {esc(c["mito"])}</p><p><strong>Realidad:</strong> {esc(c["realidad"])}</p></div>'
            f'<p class="botones"><a class="boton sec chico" href="ajustes.html?c={c["id"]}">🧰 Ver ajustes para esta condición</a></p>'
            f'<h3>Para saber más</h3><ul class="co-fuentes">{fuentes}</ul></details>')
    cuerpo = (B.cabeza("🧩", "Guías rápidas por condición", CO["intro"], "cielo")
              + f'<p class="tarjeta amarillo">⚠️ {esc(CO["aviso"])}</p>'
              + f'<p class="indice-vida">{indice}</p>'
              + f'<div class="necesidades">{"".join(bloques)}</div>'
              + f'<p class="botones">{descarga("condiciones", "⬇️ Las cinco guías en PDF (una hoja cada una)")}</p>'
              + '<p class="suave">¿Buscas otra condición (motriz, dificultades de aprendizaje, lenguaje, aptitudes sobresalientes)? '
              'Están resumidas en <a href="docentes.html">Ideas según la necesidad</a>.</p>'
              + abierto())
    return B.pagina("condiciones.html", "Guías rápidas por condición", cuerpo,
                    "Guías rápidas para docentes sobre autismo (TEA), TDAH, discapacidad intelectual, discapacidad auditiva y discapacidad visual: qué es, qué notar, qué hacer en el aula y al evaluar.",
                    scripts=cabeza_js())


def texto_fecha(x):
    """Fecha en palabras para la lista y el PDF."""
    if "f" in x:
        p = str(x["f"]).split("-")
        if len(p) == 1:
            return f"Todo {MESES[int(p[0]) - 1]}"
        return f"{int(p[1])} de {MESES[int(p[0]) - 1]}"
    p = x["r"].split("-")
    if p[0] == "u":
        return f"Último día de {MESES[int(p[1]) - 1]}"
    return f"{ORDINAL[p[1]]} {p[0]} de {MESES[int(p[2]) - 1]}"


def mes_de(x):
    if "f" in x:
        return int(str(x["f"]).split("-")[0])
    p = x["r"].split("-")
    return int(p[-1])


def fechas():
    por_mes = {}
    for x in FE["fechas"]:
        por_mes.setdefault(mes_de(x), []).append(x)
    orden = [8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6, 7]
    bloques = []
    for m in orden:
        if m not in por_mes:
            continue
        items = []
        for x in por_mes[m]:
            dato = f'data-f="{esc(x["f"])}"' if "f" in x else f'data-r="{esc(x["r"])}"'
            ver = f' <a class="boton sec chico" href="{esc(x["ver"])}">Recursos en el sitio</a>' if x.get("ver") else ""
            items.append(f'<li class="fe" {dato}><div class="fe-dia"><strong>{esc(texto_fecha(x))}</strong><small class="fe-este" data-fe-este></small></div>'
                         f'<div><h3>{esc(x["nombre"])}</h3><p class="suave">{esc(x["quien"])}</p>'
                         f'<p><strong>Actividad:</strong> {esc(x["actividad"])}{ver}</p></div></li>')
        bloques.append(f'<section class="fe-mes"><h2>{MESES[m - 1].capitalize()}</h2><ul class="fe-lista">{"".join(items)}</ul></section>')
    cuerpo = (B.cabeza("📅", "Calendario de fechas inclusivas", FE["intro"], "amarillo")
              + '<section class="tarjeta menta fe-proximas" hidden><h2>⏰ Lo que viene</h2><ul data-fe-proximas></ul></section>'
              + f'<p class="tarjeta lavanda">💡 {esc(FE["consejo"])}</p>'
              + "".join(bloques)
              + f'<p class="botones">{descarga("fechas", "⬇️ Calendario en PDF")}</p>'
              + abierto())
    return B.pagina("fechas.html", "Calendario de fechas inclusivas", cuerpo,
                    "Calendario escolar de fechas inclusivas (discapacidad, lenguas de señas, autismo, síndrome de Down, braille y más) con una actividad para el salón en cada fecha.",
                    scripts=cabeza_js())


def rubricas():
    pasos = "".join(f'<li><span aria-hidden="true">{e}</span><div><strong>{esc(t)}</strong><br><small>{esc(x)}</small></div></li>' for e, t, x in RU["pasos"])
    rv = RU["revisa"]
    filas = []
    k = 0
    for pr in rv["principios"]:
        filas.append(f'<tr class="ru-principio {pr["color"]}"><th colspan="4" scope="colgroup">{esc(pr["nombre"])}</th></tr>')
        for c in pr["criterios"]:
            k += 1
            celdas = "".join(
                f'<td data-nivel="{esc(rv["niveles"][i])}"><label class="ru-op"><input type="radio" name="ru-{k}" value="{i}" data-ru-criterio="{esc(c["n"])}"><span>{esc(d)}</span></label></td>'
                for i, d in enumerate(c["d"]))
            filas.append(f'<tr><th scope="row">{esc(c["n"])}</th>{celdas}</tr>')
    cab = "".join(f'<th scope="col">{esc(n)}</th>' for n in rv["niveles"])
    revisa = (f'<section class="tarjeta" id="revisa"><h2>🔍 {esc(rv["titulo"])}</h2>'
              '<p>Toca en cada fila la casilla que describe tu examen o proyecto. Abajo verás por dónde empezar.</p>'
              f'<div class="tabla-scroll"><table class="ru-tabla ru-revisa"><thead><tr><th scope="col">Criterio</th>{cab}</tr></thead><tbody>{"".join(filas)}</tbody></table></div>'
              f'<p class="ru-resumen tarjeta amarillo" aria-live="polite" hidden></p><p class="suave">{esc(rv["uso"])}</p>'
              '<p class="botones"><button type="button" class="boton sec chico" data-ru-limpiar>↺ Empezar de nuevo</button></p></section>')
    modelos = []
    md = RU["modelos"]
    cabm = "".join(f'<th scope="col">{esc(n)}</th>' for n in md["niveles"])
    for r in md["rubricas"]:
        fl = "".join(f'<tr><th scope="row">{esc(c["n"])}</th>{"".join(f'<td data-nivel="{esc(md["niveles"][i])}">{esc(d)}</td>' for i, d in enumerate(c["d"]))}</tr>' for c in r["criterios"])
        modelos.append(f'<details class="tarjeta necesidad" id="{r["id"]}"><summary><span aria-hidden="true">{r["emoji"]}</span> {esc(r["titulo"])}</summary>'
                       f'<p class="suave">{esc(r["para"])}</p><div class="tabla-scroll"><table class="ru-tabla"><thead><tr><th scope="col">Criterio</th>{cabm}</tr></thead>'
                       f'<tbody>{fl}</tbody></table></div><p class="tarjeta menta">💡 {esc(r["nota"])}</p></details>')
    pu = RU["puntual"]
    ej = pu["ejemplo"]
    filas_p = "".join(f'<tr><td></td><td>{esc(c)}</td><td></td></tr>' for c in ej["criterios"])
    puntual = (f'<section class="tarjeta"><h2>⭐ {esc(pu["titulo"])}</h2><p>{esc(pu["texto"])}</p>'
               f'<p><strong>Meta:</strong> {esc(ej["meta"])}</p><div class="tabla-scroll"><table class="ru-tabla ru-punto"><thead><tr>'
               '<th scope="col">😊 Ya lo hace muy bien</th><th scope="col">Lo que se espera</th><th scope="col">🌱 Lo que sigue</th></tr></thead>'
               f'<tbody>{filas_p}</tbody></table></div></section>')
    cuerpo = (B.cabeza("📏", "Rúbricas DUA", RU["intro"], "rosa")
              + f'<section class="tarjeta"><h2>🪜 Seis pasos para adaptar una evaluación</h2><ol class="preguntas-app">{pasos}</ol></section>'
              + revisa
              + '<h2>Rúbricas modelo que aceptan distintos productos</h2><p class="suave">Cópialas y cambia los criterios a tu tema. Los niveles describen lo que se ve en el trabajo, no qué tan «bueno» es.</p>'
              + f'<div class="necesidades">{"".join(modelos)}</div>'
              + puntual
              + f'<p class="botones">{descarga("rubricas", "⬇️ Rúbricas en PDF para imprimir")} <a class="boton sec chico" href="dua.html">🧩 ¿Qué es el DUA?</a></p>'
              + '<p class="suave">Basado en las Pautas del Diseño Universal para el Aprendizaje 3.0 de CAST (<a href="https://udlguidelines.cast.org/" target="_blank" rel="noopener">udlguidelines.cast.org</a>).</p>'
              + abierto())
    return B.pagina("rubricas.html", "Rúbricas DUA para adaptar una evaluación", cuerpo,
                    "Rúbrica para revisar si una evaluación es accesible según el Diseño Universal para el Aprendizaje, pasos para adaptarla y rúbricas modelo para varios productos.",
                    scripts=cabeza_js())


def paginas():
    # Los Word de los formatos se copian junto a los PDF (build.py solo copia .pdf y .xlsx).
    for f in (B.CONTENIDO / "material").glob("*.docx"):
        shutil.copy(f, B.SALIDA / "material" / f.name)
    return {"caja.html": caja(), "ajustes.html": ajustes(), "formatos.html": formatos(),
            "condiciones.html": condiciones(), "fechas.html": fechas(), "rubricas.html": rubricas()}

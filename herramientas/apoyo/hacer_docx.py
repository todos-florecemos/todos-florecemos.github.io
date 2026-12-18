"""Genera los formatos editables en Word (.docx) con el mismo contenido que los PDF.

    python3 herramientas/apoyo/hacer_docx.py

Salen en contenido/material/: plan-intervencion.docx, registro-observacion.docx y entrevista-familia.docx.
Los espacios para escribir son celdas de tabla: así se llenan en Word, Google Docs o LibreOffice sin mover nada.
Si cambias un formato, cambia también su .tex en contenido/plantillas/.
"""
from pathlib import Path

from docx import Document
from docx.enum.section import WD_ORIENT
from docx.enum.table import WD_ALIGN_VERTICAL, WD_ROW_HEIGHT_RULE, WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

SALIDA = Path(__file__).resolve().parents[2] / "contenido" / "material"
TINTA = RGBColor(0x3A, 0x31, 0x50)
SUAVE = RGBColor(0x6D, 0x65, 0x85)
FUERTE = RGBColor(0x64, 0x40, 0xB0)
COLOR = {"lavanda": "E8DCFF", "menta": "D2F4E4", "cielo": "D8EEFF", "rosa": "FFD9E4", "limon": "FFF3BF", "gris": "F4F1F8"}
CAS = "☐"


def nuevo(apaisado=False):
    d = Document()
    s = d.sections[0]
    s.page_width, s.page_height = (Cm(27.94), Cm(21.59)) if apaisado else (Cm(21.59), Cm(27.94))
    if apaisado:
        s.orientation = WD_ORIENT.LANDSCAPE
    for m in ("left_margin", "right_margin"):
        setattr(s, m, Cm(1.4))
    s.top_margin, s.bottom_margin = Cm(1.2), Cm(1.4)
    st = d.styles["Normal"]
    st.font.name = "Arial"
    st.element.rPr.rFonts.set(qn("w:eastAsia"), "Arial")
    st.font.size = Pt(10)
    st.font.color.rgb = TINTA
    st.paragraph_format.space_after = Pt(2)
    pie = s.footer.paragraphs[0]
    r = pie.add_run("Todos Florecemos · todos-florecemos.github.io · Formato libre para docentes")
    r.font.size, r.font.color.rgb = Pt(8), SUAVE
    pie.alignment = 2
    return d


def ancho_util(d):
    s = d.sections[0]
    return s.page_width - s.left_margin - s.right_margin


def texto(p, t, negrita=False, tam=None, color=None, cursiva=False):
    r = p.add_run(t)
    r.bold, r.italic = negrita, cursiva
    if tam:
        r.font.size = Pt(tam)
    if color:
        r.font.color.rgb = color
    return r


def encabezado(d, titulo, sub):
    p = d.add_paragraph()
    texto(p, titulo, True, 22)
    p.paragraph_format.space_after = Pt(0)
    texto(d.add_paragraph(), sub, tam=9.5, color=SUAVE)


def titulo(d, t):
    p = d.add_paragraph()
    p.paragraph_format.space_before = Pt(9)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.keep_with_next = True
    texto(p, t, True, 12.5, FUERTE)


def nota(d, t):
    texto(d.add_paragraph(), t, tam=9, color=SUAVE)


def sombra(celda, color):
    tc = celda._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), COLOR.get(color, color))
    tc.append(shd)


def sin_bordes(tabla):
    tblPr = tabla._tbl.tblPr
    b = OxmlElement("w:tblBorders")
    for lado in ("top", "left", "bottom", "right", "insideH", "insideV"):
        e = OxmlElement(f"w:{lado}")
        e.set(qn("w:val"), "nil")
        b.append(e)
    tblPr.append(b)


def borde_abajo(celda):
    tcPr = celda._tc.get_or_add_tcPr()
    b = OxmlElement("w:tcBorders")
    e = OxmlElement("w:bottom")
    for k, v in (("val", "single"), ("sz", "4"), ("color", "8C849E")):
        e.set(qn(f"w:{k}"), v)
    b.append(e)
    tcPr.append(b)


def anchos(tabla, cms):
    """Fija los anchos para Word, Google Docs y LibreOffice (cuadrícula + ancho de celda + diseño fijo)."""
    tabla.autofit = False
    tbl = tabla._tbl
    grid = tbl.tblGrid
    for g, w in zip(grid.findall(qn("w:gridCol")), cms):
        g.set(qn("w:w"), str(int(Cm(w).twips)))
    tblPr = tbl.tblPr
    tw = OxmlElement("w:tblW")
    tw.set(qn("w:w"), str(int(Cm(sum(cms)).twips)))
    tw.set(qn("w:type"), "dxa")
    for e in tblPr.findall(qn("w:tblW")):
        tblPr.remove(e)
    tblPr.append(tw)
    for fila in tabla.rows:
        for c, w in zip(fila.cells, cms):
            c.width = Cm(w)
    ordenar(tblPr, ORDEN_TBLPR)


# Word exige este orden dentro de <w:tblPr>; si no, dice que el archivo está dañado.
ORDEN_TBLPR = ["tblStyle", "tblpPr", "tblOverlap", "bidiVisual", "tblStyleRowBandSize", "tblStyleColBandSize", "tblW", "jc",
               "tblCellSpacing", "tblInd", "tblBorders", "shd", "tblLayout", "tblCellMar", "tblLook"]
ORDEN_TCPR = ["cnfStyle", "tcW", "gridSpan", "hMerge", "vMerge", "tcBorders", "shd", "noWrap", "tcMar", "textDirection",
              "tcFitText", "vAlign", "hideMark"]


def ordenar(padre, orden):
    hijos = list(padre)
    for h in hijos:
        padre.remove(h)
    hijos.sort(key=lambda e: orden.index(e.tag.split("}")[1]) if e.tag.split("}")[1] in orden else len(orden))
    for h in hijos:
        padre.append(h)


def ordenar_celdas(doc):
    for t in doc.tables:
        for fila in t.rows:
            for c in fila.cells:
                ordenar(c._tc.get_or_add_tcPr(), ORDEN_TCPR)


def alto(fila, cm):
    fila.height = Cm(cm)
    fila.height_rule = WD_ROW_HEIGHT_RULE.AT_LEAST


def celda_txt(c, t, negrita=False, tam=None, color=None):
    c.paragraphs[0].text = ""
    lineas = t.split("\n")
    for i, l in enumerate(lineas):
        p = c.paragraphs[0] if i == 0 else c.add_paragraph()
        p.paragraph_format.space_after = Pt(0)
        texto(p, l, negrita, tam, color)


def campos(d, filas):
    """Renglones de datos: [[(etiqueta, ancho_cm), (etiqueta, ancho_cm)...], ...]. Cada etiqueta va seguida de su celda para escribir."""
    for fila in filas:
        t = d.add_table(rows=1, cols=len(fila) * 2)
        sin_bordes(t)
        cms = []
        for i, (et, w) in enumerate(fila):
            celda_txt(t.rows[0].cells[2 * i], et, tam=10)
            borde_abajo(t.rows[0].cells[2 * i + 1])
            cms += [len(et) * 0.18 + 0.45, w]
        for c in t.rows[0].cells:
            c.vertical_alignment = WD_ALIGN_VERTICAL.BOTTOM
        anchos(t, cms)
        alto(t.rows[0], 0.8)


def casillas(d, etiqueta, opciones):
    p = d.add_paragraph()
    p.paragraph_format.space_before = Pt(3)
    texto(p, etiqueta + "  ")
    texto(p, "   ".join(f"{CAS} {o}" for o in opciones))


def espacio(d, cm=1.6, color=None):
    t = d.add_table(rows=1, cols=1)
    t.style = "Table Grid"
    alto(t.rows[0], cm)
    anchos(t, [ancho_util(d) / 360000])
    if color:
        sombra(t.rows[0].cells[0], color)
    return t


def caja(d, t, color, negrita_inicio=""):
    tb = d.add_table(rows=1, cols=1)
    sin_bordes(tb)
    c = tb.rows[0].cells[0]
    sombra(c, color)
    p = c.paragraphs[0]
    if negrita_inicio:
        texto(p, negrita_inicio + " ", True, 9.5)
    texto(p, t, tam=9.5)
    anchos(tb, [ancho_util(d) / 360000])
    d.add_paragraph().paragraph_format.space_after = Pt(0)
    return tb


def tabla(d, cabeza, filas, cms, color, alto_cm=1.0, tam=9.5):
    t = d.add_table(rows=1 + len(filas), cols=len(cabeza))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for c, h in zip(t.rows[0].cells, cabeza):
        celda_txt(c, h, True, tam)
        sombra(c, color)
    for fila, datos in zip(t.rows[1:], filas):
        alto(fila, alto_cm)
        for c, x in zip(fila.cells, datos):
            celda_txt(c, x, tam=tam - 0.5 if "\n" in x else tam)
    anchos(t, cms)
    return t


# ------------------------------------------------------------------ Plan de intervención
def plan():
    d = nuevo()
    encabezado(d, "Plan de intervención", "Formato para la maestra · Para revisarlo con la familia y, si hay, con USAER")
    titulo(d, "1. Datos")
    campos(d, [[("Alumno:", 8.6), ("Grado y grupo:", 3.4)],
               [("Ciclo escolar:", 3.2), ("Fecha de elaboración:", 3.2), ("Revisión:", 3.0)]])
    casillas(d, "Participan:", ["Maestra de grupo", "Familia", "USAER", "Dirección", "Otro: ________"])
    titulo(d, "2. Fortalezas")
    nota(d, "Lo que sabe hacer bien, lo que le gusta y lo que le funciona. Aquí empieza el plan.")
    espacio(d, 2.2)
    titulo(d, "3. Barreras para el aprendizaje y la participación")
    nota(d, "Las barreras están en el entorno, no en el alumno. Marca y describe.")
    tabla(d, ["Tipo", "Cuál y dónde se presenta"],
          [[f"{CAS} {x}", ""] for x in ("Actitudinales", "Pedagógicas", "De comunicación", "Físicas o de acceso", "Organizativas")],
          [4.2, 14.5], "lavanda", 1.1)
    titulo(d, "4. Ajustes razonables")
    nota(d, "Ideas listas para copiar: todos-florecemos.github.io/ajustes.html")
    tabla(d, ["Área", "Ajuste"], [[x, ""] for x in ("Acceso (lugar, materiales)", "Cómo le enseño", "Cómo lo evalúo", "Emociones y conducta")],
          [4.2, 14.5], "menta", 1.3)
    d.add_page_break()
    titulo(d, "5. Metas")
    nota(d, "Pocas, claras y que se puedan observar: «lee 20 palabras de dos sílabas en un minuto» en lugar de «mejora su lectura».")
    tabla(d, ["Meta", "Cómo sabré que lo logró", "Fecha", "¿Se logró?"],
          [["", "", "", f"{CAS} Sí\n{CAS} En proceso\n{CAS} No"] for _ in range(3)], [7.2, 5.6, 2.2, 3.7], "cielo", 1.6)
    titulo(d, "6. Quién hace qué")
    tabla(d, ["Quién", "Compromiso"], [[x, ""] for x in ("Maestra", "Familia", "USAER u otro apoyo", "El alumno")], [4.2, 14.5], "limon", 1.2)
    titulo(d, "7. Seguimiento")
    tabla(d, ["Fecha", "Qué avanzó y qué cambiamos", "Firma"], [["", "", ""] for _ in range(3)], [2.8, 12.2, 3.7], "rosa", 1.2)
    firmas(d, ["Maestra de grupo", "Familia", "USAER u otro apoyo"])
    ordenar_celdas(d)
    d.save(SALIDA / "plan-intervencion.docx")


def firmas(d, quienes):
    d.add_paragraph().paragraph_format.space_before = Pt(10)
    t = d.add_table(rows=2, cols=len(quienes) * 2 - 1)
    sin_bordes(t)
    for i, q in enumerate(quienes):
        alto(t.rows[0], 1.0)
        borde_abajo(t.rows[0].cells[2 * i])
        celda_txt(t.rows[1].cells[2 * i], q, tam=9)
    w = ancho_util(d) / 360000
    n = len(quienes)
    anchos(t, [(w - 0.6 * (n - 1)) / n if k % 2 == 0 else 0.6 for k in range(2 * n - 1)])


# ------------------------------------------------------------------ Registro de observación
def registro():
    d = nuevo(apaisado=True)
    p = d.add_paragraph()
    texto(p, "Registro de observación", True, 20)
    texto(p, "     Formato para la maestra", tam=9.5, color=SUAVE)
    campos(d, [[("Alumno o código:", 6.4), ("Grado y grupo:", 3.0), ("Ciclo:", 3.0), ("Hoja:", 1.4)]])
    caja(d, "Anota lo que viste, no lo que crees que pasó: «tardó 10 minutos en empezar» dice más que «es flojo». Marca el tipo para encontrarlo rápido.", "lavanda")
    tipo = f"{CAS} Logro    {CAS} Familia\n{CAS} Dificultad  {CAS} Ajuste"
    tabla(d, ["Fecha", "Qué pasó (situación y actividad)", "Qué hizo el alumno", "Qué hice yo y cómo resultó", "Tipo"],
          [["", "", "", "", tipo] for _ in range(6)], [2.0, 6.4, 6.2, 5.6, 4.9], "lavanda", 1.7)
    d.add_page_break()
    p = d.add_paragraph()
    texto(p, "Registro de ajustes razonables", True, 20)
    texto(p, "     Formato para la maestra", tam=9.5, color=SUAVE)
    campos(d, [[("Alumno o código:", 6.4), ("Grado y grupo:", 3.0), ("Ciclo:", 3.0)]])
    caja(d, "Prueba un ajuste a la vez, al menos dos semanas, y anota si funcionó. Así sabes qué conservar, qué cambiar y qué pasar al reporte para la familia o al plan de intervención.", "menta")
    area = "\n".join(f"{CAS} {x}" for x in ("Acceso", "Método", "Evaluación", "Emocional"))
    fun = "\n".join(f"{CAS} {x}" for x in ("Sí", "A medias", "No"))
    tabla(d, ["Ajuste", "Área", "Desde", "Revisé", "¿Funcionó?", "Qué decido (seguir, cambiar, quitar)"],
          [["", area, "", "", fun, ""] for _ in range(5)], [6.4, 3.0, 2.2, 2.2, 2.8, 8.5], "menta", 1.9)
    nota(d, "Ejemplos: instrucciones de una en una · sentarlo cerca del pizarrón · más tiempo en exámenes · examen leído en voz alta · "
            "menos ejercicios con la misma meta · pausas para moverse · apoyo visual con pictogramas. Más ideas: todos-florecemos.github.io/ajustes.html")
    ordenar_celdas(d)
    d.save(SALIDA / "registro-observacion.docx")


# ------------------------------------------------------------------ Entrevista con la familia
def pregunta(d, t, cm=1.2):
    p = d.add_paragraph(t)
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.keep_with_next = True
    espacio(d, cm)


def entrevista():
    d = nuevo()
    encabezado(d, "Entrevista inicial con la familia", "Formato para la maestra · Se guarda en el expediente; no se sube a internet")
    caja(d, "Platiquen con calma, de preferencia en persona. No hace falta llenar todo en una sola vez. Lo que la familia cuente aquí "
            "sirve para conocer al alumno, ver sus fortalezas y elegir sus primeros ajustes.", "lavanda")
    titulo(d, "1. Datos generales")
    campos(d, [[("Alumno:", 8.6), ("Grado y grupo:", 3.4)],
               [("Edad:", 1.6), ("Fecha de la entrevista:", 3.2), ("Escuela:", 5.0)],
               [("Quién responde:", 6.6), ("Parentesco:", 4.4)],
               [("Mejor forma y horario para comunicarnos:", 9.4)]])
    titulo(d, "2. Su hijo o hija en casa")
    pregunta(d, "¿Cómo es? ¿Qué lo hace sentir orgulloso?", 1.3)
    p = d.add_paragraph("¿Qué le gusta? ")
    texto(p, "(marque hasta tres)", tam=9, color=SUAVE)
    gustos = ["Música y baile", "Platicar y cantar", "Dibujar y manualidades", "Deportes y moverse", "Ciencia y experimentos",
              "Plantas y animales", "Cuentos y fantasía", "Videojuegos", "Caricaturas y películas", "Carros y construir", "Otro: __________", ""]
    t = d.add_table(rows=4, cols=3)
    sin_bordes(t)
    for i, g in enumerate(gustos):
        if g:
            celda_txt(t.rows[i // 3].cells[i % 3], f"{CAS} {g}", tam=9.5)
    anchos(t, [6.2, 6.2, 6.2])
    pregunta(d, "¿Qué le cuesta más trabajo?", 0.9)
    pregunta(d, "¿Qué lo pone nervioso o enojado? ¿Qué le ayuda a calmarse?", 1.3)
    titulo(d, "3. Salud y apoyos")
    casillas(d, "¿Tiene algún diagnóstico o valoración?", ["No", "Sí, ¿cuál y quién lo hizo?"])
    espacio(d, 0.8)
    pregunta(d, "¿Va a terapia o recibe otro apoyo? (lenguaje, psicología, USAER, CAM…)", 0.8)
    pregunta(d, "¿Ve y oye bien? ¿Usa lentes o aparato auditivo?", 0.8)
    pregunta(d, "¿Toma algún medicamento que la escuela deba conocer?", 0.8)
    pregunta(d, "Alergias o cuidados especiales:", 0.8)
    d.add_page_break()
    titulo(d, "4. La vida en casa")
    pregunta(d, "¿Con quién vive y quién lo cuida por las tardes?", 0.8)
    casillas(d, "¿Qué lengua se habla en casa?", ["Español", "Lengua indígena", "Lengua de señas", "Otra: ________"])
    casillas(d, "Para las tareas tienen:", ["Internet", "Celular propio", "Celular compartido", "Computadora", "Impresora", "Ninguno"])
    pregunta(d, "¿Cuánto tiempo y a qué hora puede hacer tareas con un adulto?", 0.8)
    p = d.add_paragraph("¿Hay algo que esté pasando en la familia y que convenga saber? ")
    texto(p, "(mudanza, duelo, separación, trabajo, salud)", tam=9, color=SUAVE)
    espacio(d, 1.3)
    titulo(d, "5. Su paso por la escuela")
    pregunta(d, "¿Cómo le fue en grados anteriores? ¿Qué maestros o estrategias le funcionaron?", 1.3)
    pregunta(d, "¿Ha faltado mucho? ¿Por qué?", 0.8)
    titulo(d, "6. Lo que la familia espera")
    pregunta(d, "¿Qué le gustaría que su hijo lograra este ciclo?", 1.3)
    pregunta(d, "¿Cómo puede apoyar desde casa?", 1.0)
    titulo(d, "7. Acuerdos")
    espacio(d, 1.3)
    d.add_paragraph().paragraph_format.space_after = Pt(0)
    tabla(d, ["Solo para la maestra", ""], [["Fortalezas que noté", ""], ["Ajustes que voy a probar primero", ""],
                                                ["Apoyos que hay que pedir (USAER, salud, dirección)", ""], ["Próxima cita con la familia", ""]],
              [6.2, 12.5], "menta", 0.8)
    firmas(d, ["Firma de la familia", "Firma de la maestra"])
    ordenar_celdas(d)
    d.save(SALIDA / "entrevista-familia.docx")


if __name__ == "__main__":
    plan()
    registro()
    entrevista()
    print("Listo: 3 formatos en", SALIDA)

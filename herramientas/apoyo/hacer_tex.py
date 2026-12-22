"""Genera los .tex de la Caja de herramientas desde los YAML (no editar los .tex a mano).

    python3 herramientas/apoyo/hacer_tex.py
    cd contenido/plantillas && for f in banco-ajustes guias-condiciones calendario-inclusivo rubricas-dua instrumento-bap; do xelatex $f; xelatex $f; done
    mv *.pdf ../material/   (y borrar los .aux/.log/.out)

Salen: banco-ajustes.tex, guias-condiciones.tex, calendario-inclusivo.tex, rubricas-dua.tex e instrumento-bap.tex en contenido/plantillas/.
Cada .tex es autónomo (se puede subir tal cual a Overleaf y compilar con XeLaTeX).
"""
import sys
from pathlib import Path

import yaml

RAIZ = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(RAIZ))
CONT = RAIZ / "contenido"
SALIDA = CONT / "plantillas"


def cargar(n):
    return yaml.safe_load((CONT / n).read_text(encoding="utf-8"))


def tx(t):
    """Escapa texto para LaTeX."""
    t = str(t)
    for a, b in (("\\", r"\textbackslash{}"), ("&", r"\&"), ("%", r"\%"), ("$", r"\$"), ("#", r"\#"),
                 ("_", r"\_"), ("{", r"\{"), ("}", r"\}"), ("~", r"\textasciitilde{}"), ("^", r"\textasciicircum{}")):
        t = t.replace(a, b)
    return t


def preambulo(titulo, apaisado=False, tam="10pt"):
    geo = "letterpaper,landscape,margin=1.3cm,bottom=1.5cm" if apaisado else "letterpaper,margin=1.5cm,top=1.3cm,bottom=1.6cm"
    return rf"""% {titulo}. Todos Florecemos (todos-florecemos.github.io). Material abierto para docentes.
% Generado por herramientas/apoyo/hacer_tex.py desde contenido/*.yaml. Compilar con XeLaTeX (en Overleaf: Menú > Compilador > XeLaTeX).
\documentclass[{tam}]{{article}}
\usepackage[{geo}]{{geometry}}
\usepackage{{fontspec}}
\setmainfont{{texgyreheros}}[Extension=.otf,UprightFont=*-regular,BoldFont=*-bold,ItalicFont=*-italic,BoldItalicFont=*-bolditalic]
\usepackage[spanish,mexico]{{babel}}
\usepackage[table]{{xcolor}}
\usepackage{{tcolorbox}}
\tcbuselibrary{{skins,breakable}}
\usepackage{{enumitem}}
\usepackage{{multicol}}
\usepackage{{array}}
\usepackage{{longtable}}
\usepackage{{fancyhdr}}
\usepackage{{xurl}}
\usepackage[hidelinks]{{hyperref}}
\definecolor{{rosa}}{{HTML}}{{FFD9E4}}\definecolor{{rosaf}}{{HTML}}{{C2416C}}
\definecolor{{cielo}}{{HTML}}{{D8EEFF}}\definecolor{{cielof}}{{HTML}}{{2A6A9C}}
\definecolor{{menta}}{{HTML}}{{D2F4E4}}\definecolor{{mentaf}}{{HTML}}{{1F7352}}
\definecolor{{lavanda}}{{HTML}}{{E8DCFF}}\definecolor{{lavandaf}}{{HTML}}{{6440B0}}
\definecolor{{durazno}}{{HTML}}{{FFE4D1}}\definecolor{{duraznof}}{{HTML}}{{B3541F}}
\definecolor{{amarillo}}{{HTML}}{{FFF3BF}}\definecolor{{amarillof}}{{HTML}}{{8A6900}}
\definecolor{{tinta}}{{HTML}}{{3A3150}}\definecolor{{suave}}{{HTML}}{{6D6585}}
\color{{tinta}}
\setlength{{\parindent}}{{0pt}}
\setlength{{\parskip}}{{3pt}}
\setlist{{itemsep=1pt,topsep=2pt,leftmargin=1.2em}}
\pagestyle{{fancy}}\fancyhf{{}}\renewcommand{{\headrulewidth}}{{0pt}}
\fancyfoot[L]{{\footnotesize\color{{suave}}{tx(titulo)}}}
\fancyfoot[R]{{\footnotesize\color{{suave}}Todos Florecemos $\cdot$ todos-florecemos.github.io $\cdot$ \thepage}}
\newcommand{{\casilla}}{{\raisebox{{-1pt}}{{\color{{suave}}\framebox[3.2mm]{{\rule{{0pt}}{{2.6mm}}}}}}\hspace{{1.5mm}}}}
\newcommand{{\op}}{{\hangindent=4.9mm\hangafter=1\casilla}}
\newcommand{{\etiqueta}}[1]{{{{\scriptsize\color{{suave}}#1}}}}
\newcommand{{\banda}}[3]{{\begin{{tcolorbox}}[colback=#1,colframe=#1,arc=4mm,boxrule=0pt,left=4mm,right=4mm,top=2mm,bottom=2mm,before skip=6pt,after skip=4pt]
{{\large\bfseries\color{{#2}}#3}}\end{{tcolorbox}}}}
\newcommand{{\caja}}[2]{{\begin{{tcolorbox}}[colback=#1,colframe=#1,arc=3mm,boxrule=0pt,left=3mm,right=3mm,top=1.5mm,bottom=1.5mm,before skip=4pt,after skip=4pt]#2\end{{tcolorbox}}}}
"""


def encabezado(titulo, sub):
    return rf"""{{\LARGE\bfseries {tx(titulo)}}}\\[2pt]
{{\color{{suave}}{tx(sub)}}}\par\vspace{{2mm}}
"""


# ---------------------------------------------------------------- Banco de ajustes
def banco():
    aj = cargar("ajustes.yaml")
    et = aj["etiquetas"]
    out = [preambulo("Banco de ajustes razonables"), r"\begin{document}",
           encabezado("Banco de ajustes razonables", "Por tipo de barrera, para copiar al plan de intervención"),
           rf"\caja{{lavanda}}{{{tx(aj['intro'])}}}",
           rf"\caja{{amarillo}}{{\small {tx(aj['ley'])}}}",
           r"{\small\color{suave}Marca con una palomita los ajustes que vas a probar. Junto a cada uno dice a quién le suele servir.}\par"]
    for b in aj["barreras"]:
        c = b["color"]
        out.append(rf"\banda{{{c}}}{{{c}f}}{{{tx(b['titulo'])}}}")
        out.append(rf"{{\small\textbf{{La barrera:}} {tx(b['cuando'])}\\ {{\color{{suave}}Por ejemplo: {tx(b['ejemplo'])}}}}}")
        out.append(r"\begin{itemize}[label={},leftmargin=0pt,itemsep=3pt]")
        for a in b["ajustes"]:
            tags = ", ".join(et[p] for p in a["p"])
            out.append(rf"\item \op {tx(a['t'])} \etiqueta{{({tx(tags)})}}")
        out.append(r"\end{itemize}")
    out.append(r"\vspace{3mm}{\small\color{suave}Versión en línea con buscador y botón para copiar: todos-florecemos.github.io/ajustes.html}")
    out.append(r"\end{document}")
    return "\n".join(out)


# ---------------------------------------------------------------- Guías por condición
def condiciones():
    co = cargar("condiciones.yaml")
    out = [preambulo("Guías rápidas por condición", tam="11pt"), r"\begin{document}"]
    for i, c in enumerate(co["condiciones"]):
        col = c["color"]
        if i:
            out.append(r"\newpage")
        out.append(rf"{{\color{{suave}}\small Guía rápida para el aula}}\\[-1pt]{{\LARGE\bfseries {tx(c['titulo'])}}}\par\vspace{{1mm}}")
        out.append(rf"\caja{{{col}}}{{\textbf{{¿Qué es?}} {tx(c['que'])}}}")

        def lista(t, xs, color):
            items = "\n".join(rf"\item {tx(x)}" for x in xs)
            return rf"{{\bfseries\color{{{color}}}{t}}}\begin{{itemize}}{items}\end{{itemize}}"
        out.append(r"\begin{multicols}{2}")
        out.append(lista("Lo que puedes notar en el salón", c["senales"], col + "f"))
        out.append(lista("Al evaluar", c["evaluar"], col + "f"))
        out.append(lista("Mejor evitar", c["evitar"], col + "f"))
        out.append(r"\columnbreak")
        out.append(lista("Qué hacer en el aula", c["aula"], col + "f"))
        out.append(r"\end{multicols}")
        out.append(rf"\caja{{amarillo}}{{\small\textbf{{Mito:}} {tx(c['mito'])}\\ \textbf{{Realidad:}} {tx(c['realidad'])}}}")
        fu = "; ".join(rf"{tx(n)}: \url{{{u}}}" for n, u in c["fuentes"])
        out.append(rf"{{\footnotesize\color{{suave}}\textbf{{Para saber más:}} {fu}.\\ {tx(co['aviso'])}}}")
    out.append(r"\end{document}")
    return "\n".join(out)


# ---------------------------------------------------------------- Calendario
def calendario():
    import apoyo
    fe = cargar("fechas.yaml")
    por_mes = {}
    for x in fe["fechas"]:
        por_mes.setdefault(apoyo.mes_de(x), []).append(x)
    out = [preambulo("Calendario de fechas inclusivas"), r"\begin{document}",
           encabezado("Calendario de fechas inclusivas", "Una actividad para cada fecha del ciclo escolar"),
           rf"\caja{{lavanda}}{{{tx(fe['intro'])}}}",
           rf"\caja{{amarillo}}{{\small {tx(fe['consejo'])}}}",
           r"\renewcommand{\arraystretch}{1.25}",
           r"\begin{longtable}{>{\raggedright\arraybackslash}p{2.6cm}>{\raggedright\arraybackslash}p{4.6cm}>{\raggedright\arraybackslash}p{9.9cm}}",
           r"\rowcolor{lavanda}\textbf{Fecha} & \textbf{Qué se conmemora} & \textbf{Actividad para el salón}\\",
           r"\endhead"]
    colores = ["menta", "cielo", "rosa", "durazno", "amarillo", "lavanda"]
    for k, m in enumerate([8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6, 7]):
        if m not in por_mes:
            continue
        out.append(rf"\multicolumn{{3}}{{l}}{{\cellcolor{{{colores[k % 6]}}}\bfseries {apoyo.MESES[m - 1].capitalize()}}}\\")
        for x in por_mes[m]:
            out.append(rf"\small\textbf{{{tx(apoyo.texto_fecha(x))}}} & \small\textbf{{{tx(x['nombre'])}}}\newline{{\scriptsize\color{{suave}}{tx(x['quien'])}}} & \small {tx(x['actividad'])}\\[3pt]")
    out.append(r"\end{longtable}")
    out.append(r"{\small\color{suave}Las fechas marcadas como «primer jueves», «último día», etc. cambian cada año. La versión en línea calcula el día exacto: todos-florecemos.github.io/fechas.html}")
    out.append(r"\end{document}")
    return "\n".join(out)


# ---------------------------------------------------------------- Rúbricas DUA
def rubricas():
    ru = cargar("rubricas.yaml")
    out = [preambulo("Rúbricas DUA para adaptar una evaluación", apaisado=True, tam="11pt"), r"\begin{document}",
           encabezado("Rúbricas DUA para adaptar una evaluación", "Revisa tu examen o proyecto, adáptalo sin bajar la meta y califica con los mismos criterios"),
           rf"\caja{{lavanda}}{{{tx(ru['intro'])}}}",
           r"\banda{menta}{mentaf}{Seis pasos para adaptar una evaluación}",
           r"\begin{multicols}{2}\begin{enumerate}[leftmargin=1.4em,itemsep=3pt]"]
    for _, t, x in ru["pasos"]:
        out.append(rf"\item \textbf{{{tx(t)}.}} {tx(x)}")
    out.append(r"\end{enumerate}\end{multicols}")
    rv = ru["revisa"]
    out.append(r"\newpage")
    out.append(rf"\banda{{amarillo}}{{amarillof}}{{{tx(rv['titulo'])}}}")
    out.append(r"{\small Evaluación que reviso: \rule{9cm}{0.4pt}\quad Fecha: \rule{3cm}{0.4pt}\quad Marca en cada fila la casilla que la describe.}\par\smallskip")
    out.append(r"\renewcommand{\arraystretch}{1.3}")
    out.append(r"{\small\begin{longtable}{|>{\raggedright\arraybackslash}p{2.7cm}|>{\raggedright\arraybackslash}p{6.9cm}|>{\raggedright\arraybackslash}p{6.9cm}|>{\raggedright\arraybackslash}p{6.9cm}|}\hline")
    out.append(r"\rowcolor{lavanda}\textbf{Criterio} & " + " & ".join(rf"\textbf{{{tx(n)}}}" for n in rv["niveles"]) + r"\\\hline\endhead")
    for pr in rv["principios"]:
        out.append(rf"\multicolumn{{4}}{{|l|}}{{\cellcolor{{{pr['color']}}}\bfseries {tx(pr['nombre'])}}}\\\hline")
        for c in pr["criterios"]:
            out.append(rf"\textbf{{{tx(c['n'])}}} & " + " & ".join(rf"\op {tx(d)}" for d in c["d"]) + r"\\\hline")
    out.append(r"\end{longtable}}")
    out.append(rf"{{\small\color{{suave}}{tx(rv['uso'])}}}")
    md = ru["modelos"]
    for r in md["rubricas"]:
        out.append(r"\newpage")
        out.append(rf"\banda{{cielo}}{{cielof}}{{Rúbrica modelo: {tx(r['titulo'])}}}")
        out.append(rf"{{\small {tx(r['para'])}\hfill Alumno o código: \rule{{5cm}}{{0.4pt}}}}\par\smallskip")
        out.append(r"\renewcommand{\arraystretch}{1.8}")
        out.append(r"\begin{tabular}{|>{\raggedright\arraybackslash}p{3cm}|" + r">{\raggedright\arraybackslash}p{5.05cm}|" * 4 + "}\\hline")
        out.append(r"\rowcolor{lavanda}\textbf{Criterio} & " + " & ".join(rf"\textbf{{{tx(n)}}}" for n in md["niveles"]) + r"\\\hline")
        for c in r["criterios"]:
            out.append(rf"\textbf{{{tx(c['n'])}}} & " + " & ".join(rf"\op {tx(d)}" for d in c["d"]) + r"\\\hline")
        out.append(r"\end{tabular}\par\smallskip")
        out.append(rf"\caja{{menta}}{{\small {tx(r['nota'])}}}")
        out.append(r"{\small\textbf{Lo que hizo bien:} \hrulefill\par\vspace{4mm}\textbf{Siguiente paso:} \hrulefill}")
    pu = ru["puntual"]
    ej = pu["ejemplo"]
    out.append(r"\newpage")
    out.append(rf"\banda{{rosa}}{{rosaf}}{{{tx(pu['titulo'])}}}")
    out.append(rf"{{\small {tx(pu['texto'])}}}\par\smallskip")
    out.append(r"{\small Alumno o código: \rule{6cm}{0.4pt}\quad Fecha: \rule{3cm}{0.4pt}}\par\smallskip")
    out.append(r"\renewcommand{\arraystretch}{3}")
    out.append(r"\begin{tabular}{|p{7.5cm}|>{\centering\arraybackslash}p{8cm}|p{7.5cm}|}\hline")
    out.append(r"\rowcolor{menta}\textbf{Ya lo hace muy bien} & \textbf{Lo que se espera} & \textbf{Lo que sigue}\\\hline")
    out.append(rf"\multicolumn{{3}}{{|l|}}{{\cellcolor{{amarillo}}\textbf{{Meta:}} {tx(ej['meta'])} {{\small\color{{suave}}(ejemplo)}}}}\\\hline")
    for c in ej["criterios"]:
        out.append(rf" & {tx(c)} & \\\hline")
    out.append(r"\multicolumn{3}{|l|}{\cellcolor{amarillo}\textbf{Meta:}}\\\hline")
    for _ in range(3):
        out.append(r" & & \\\hline")
    out.append(r"\end{tabular}")
    out.append(r"\vfill{\footnotesize\color{suave}Basado en las Pautas del Diseño Universal para el Aprendizaje 3.0 de CAST: \url{https://udlguidelines.cast.org/}. Versión en línea con la rúbrica interactiva: todos-florecemos.github.io/rubricas.html}")
    out.append(r"\end{document}")
    return "\n".join(out)


# ---------------------------------------------------------------- Registro de barreras (BAP)
def barreras():
    ba = cargar("barreras.yaml")
    ctxs = ba["contextos"]
    out = [preambulo("Registro de barreras para el aprendizaje y la participación", apaisado=True), r"\begin{document}",
           r"\renewcommand{\casilla}{\leavevmode\textcolor{suave}{\setlength{\fboxsep}{0pt}\raisebox{-0.7mm}{\framebox[3mm]{\rule{0pt}{3mm}}}}}\raggedcolumns",
           encabezado("Barreras para el aprendizaje y la participación",
                      "Cómo clasificarlas y registro para detectarlas"),
           rf"\caja{{amarillo}}{{\small {tx(ba['que_es'])} \textbf{{{tx(ba['idea'])}}}}}",
           r"\begin{multicols}{3}\small"]
    for d in ba["dimensiones"]:
        out.append(rf"\caja{{{d['color']}}}{{\textbf{{\large {tx(d['nombre'])}}}\\[1pt]{tx(d['que'])}")
        if len(d["sub"]) > 1:
            out.append(r"\begin{itemize}[leftmargin=1em]")
            for sb in d["sub"]:
                out.append(rf"\item \textbf{{{tx(sb['nombre'])}:}} {tx(sb['que'])}")
            out.append(r"\end{itemize}")
        out.append("}")
    out.append(r"\end{multicols}")
    out.append(r"\begin{multicols}{2}\small")
    out.append(r"\textbf{¿Dónde aparecen?}\begin{itemize}")
    for c in ctxs:
        out.append(rf"\item \textbf{{{tx(c['nombre'])}.}} {tx(c['texto'])}")
    out.append(r"\end{itemize}\columnbreak")
    out.append(rf"\textbf{{Transversal:}} {tx(ba['alcance']['transversal'])}\par\smallskip")
    out.append(rf"\textbf{{Específica:}} {tx(ba['alcance']['especifica'])}\par\smallskip")
    out.append(r"\textbf{Cuatro preguntas para cada barrera:}\begin{enumerate}")
    for q in ba["preguntas"]:
        out.append(rf"\item {tx(q)}")
    out.append(r"\end{enumerate}")
    out.append(rf"{{\color{{suave}}Para encontrarlas sirven: {tx(ba['como_detectar'])}}}")
    out.append(r"\end{multicols}")
    out.append(r"\vfill{\scriptsize\color{suave}Basado en: " + tx(ba["fuente"]) + r" Las listas de barreras siguen sus tablas 8 y 9.}")
    # Registro
    out.append(r"\newpage")
    out.append(r"{\Large\bfseries Registro de barreras}\par\smallskip")
    out.append(r"\begin{tabular}{@{}l@{}}Alumno o código: \rule{8.5cm}{0.4pt}\quad Grado y grupo: \rule{3cm}{0.4pt}\quad Edad: \rule{1.5cm}{0.4pt}\quad Fecha: \rule{3cm}{0.4pt}\\[5pt]"
               r"Docente del grupo: \rule{9cm}{0.4pt}\quad {\small\color{suave}Marca en qué contexto observaste cada barrera. En dos o más contextos = transversal.}\end{tabular}\par\smallskip")
    out.append(r"\renewcommand{\arraystretch}{1.2}")
    out.append(r"\begin{longtable}{|>{\raggedright\arraybackslash}p{15cm}|" + "|".join([r">{\centering\arraybackslash}p{2cm}"] * 4) + "|}")
    cab = r"\hline\rowcolor{amarillo}\textbf{Barrera} & " + " & ".join(rf"\textbf{{{tx(c['nombre'])}}}" for c in ctxs) + r"\\\hline"
    out.append(cab + r"\endfirsthead")
    out.append(cab + r"\endhead")
    for d in ba["dimensiones"]:
        for sb in d["sub"]:
            titulo = d["nombre"] if len(d["sub"]) == 1 else f"{d['nombre']}: {sb['nombre'].lower()}"
            out.append(rf"\multicolumn{{5}}{{|l|}}{{\cellcolor{{{d['color']}}}\bfseries {tx(titulo)}}}\\\hline")
            for it in sb["items"]:
                celdas = " & ".join(r"\casilla" if c["id"] in it["en"] else r"\textcolor{suave}{--}" for c in ctxs)
                out.append(rf"\small {tx(it['t'])} & {celdas}\\\hline")
            out.append(r"\small Otra: \hrulefill & \casilla & \casilla & \casilla & \casilla\\\hline")
    out.append(r"\end{longtable}")
    # Plan
    out.append(r"\newpage{\Large\bfseries ¿Quién la genera y qué vamos a hacer?}\par\smallskip")
    out.append(r"\renewcommand{\arraystretch}{1.3}")
    out.append(r"\begin{tabular}{|>{\raggedright\arraybackslash}p{5.8cm}|p{3.4cm}|>{\centering\arraybackslash}p{2.4cm}|p{8cm}|p{3.2cm}|}\hline")
    out.append(r"\rowcolor{menta}\textbf{Barrera} & \textbf{Quién la genera} & \textbf{Transversal o específica} & \textbf{Qué vamos a hacer (y quién)} & \textbf{Cuándo revisamos}\\\hline")
    for _ in range(7):
        out.append(r"\rule{0pt}{1.25cm} & & \casilla\,T \quad \casilla\,E & & \\\hline")
    out.append(r"\end{tabular}\par\smallskip")
    out.append(r"{\small\color{suave}" + tx(ba["dos_lineas"]) + r" Banco de ajustes: todos-florecemos.github.io/ajustes.html. Versión en línea de este registro: todos-florecemos.github.io/barreras.html}")
    out.append(r"\end{document}")
    return "\n".join(out)


if __name__ == "__main__":
    for nombre, f in (("banco-ajustes", banco), ("guias-condiciones", condiciones),
                      ("calendario-inclusivo", calendario), ("rubricas-dua", rubricas),
                      ("instrumento-bap", barreras)):
        (SALIDA / f"{nombre}.tex").write_text(f() + "\n", encoding="utf-8")
        print("Escribí", f"contenido/plantillas/{nombre}.tex")

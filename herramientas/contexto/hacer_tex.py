"""Genera contenido/plantillas/analisis-contexto.tex desde contenido/contexto.yaml.
Uso: python3 herramientas/contexto/hacer_tex.py && cd contenido/plantillas && xelatex analisis-contexto.tex"""
from pathlib import Path
import yaml

RAIZ = Path(__file__).resolve().parents[2]
D = yaml.safe_load((RAIZ / "contenido/contexto.yaml").read_text(encoding="utf-8"))


def tx(s):
    for a, b in (("\\", "\\textbackslash{}"), ("&", "\\&"), ("%", "\\%"), ("$", "\\$"), ("#", "\\#"), ("_", "\\_")):
        s = s.replace(a, b)
    return s


COL = {"cultura": "rosa", "politica": "cielo", "practica": "menta"}
filas = []
for d in D["dimensiones"]:
    for c in d["categorias"]:
        filas.append(f"\\rowcolor{{{COL[d['id']]}}}\\multicolumn{{6}}{{|l|}}{{\\bfseries {tx(d['titulo'].upper())} $\\cdot$ {tx(c['titulo'])}}}\\\\\\hline")
        for i, x in enumerate(c["criterios"], 1):
            filas.append(f"{i}. {tx(x['t'])} & \\cuadro & \\cuadro & \\cuadro & \\cuadro & \\cuadro\\\\\\hline")
        filas.append("\\multicolumn{1}{|r|}{\\bfseries Suma (5 a 25)} & \\multicolumn{5}{c|}{}\\\\\\hline")
cuestionario = "\n".join(filas)

plan = []
for d in D["dimensiones"]:
    plan.append(" & & & & & & & \\\\[14mm]\\cline{2-8}")
    plan.append(f"\\raisebox{{-6mm}}{{\\smash{{\\rotatebox[origin=c]{{90}}{{\\bfseries {tx(d['titulo'].upper())}}}}}}}" + " & & & & & & & \\\\[14mm]\\cline{2-8}")
    plan.append(" & & & & & & & \\\\[14mm]\\hline")
plan = "\n".join(plan)

diag = "\n".join(
    f"\\textbf{{{t}}}\\\\[1mm]\\begin{{tcolorbox}}[colback=white,colframe=lavanda,arc=3mm,boxrule=1pt,height=4.6cm]\\end{{tcolorbox}}"
    for t in ("Principales fortalezas de la escuela regular.", "Principales barreras que enfrentan los alumnos y alumnas.",
              "Nivel y tipo de vinculación que existe entre educación especial y básica.",
              "Acciones que han implementado para eliminar o minimizar las barreras que enfrentan los educandos."))

tex = r"""% Análisis del Contexto de la Escuela Inclusiva, para imprimir. GENERADO por herramientas/contexto/hacer_tex.py
% desde contenido/contexto.yaml: no editar a mano. Compilar con xelatex.
\documentclass[10pt]{article}
\usepackage[letterpaper,margin=1.3cm,top=1.2cm,bottom=1.4cm]{geometry}
\usepackage{fontspec}
\usepackage{polyglossia}
\setdefaultlanguage[variant=mexican]{spanish}
\usepackage[table]{xcolor}
\usepackage{tcolorbox}
\usepackage{longtable,array,multirow,graphicx,pdflscape}
\usepackage{fancyhdr}
\definecolor{rosa}{HTML}{FFE6ED}
\definecolor{cielo}{HTML}{E3F2FF}
\definecolor{menta}{HTML}{DDF6EA}
\definecolor{lavanda}{HTML}{C9B6F2}
\definecolor{lavandaf}{HTML}{6B48B8}
\definecolor{tinta}{HTML}{2D2640}
\definecolor{suave}{HTML}{5E566F}
\color{tinta}
\setlength{\parindent}{0pt}
\pagestyle{fancy}\fancyhf{}\renewcommand{\headrulewidth}{0pt}
\fancyfoot[C]{\footnotesize\color{suave} Todos Florecemos $\cdot$ todos-florecemos.github.io $\cdot$ \thepage}
\newcommand{\cuadro}{{\setlength{\fboxsep}{0pt}\setlength{\fboxrule}{0.6pt}\raisebox{-0.6mm}{\framebox[3.4mm]{\rule{0pt}{3.4mm}}}}}
\renewcommand{\arraystretch}{1.25}
\begin{document}
\small
{\LARGE\bfseries\color{lavandaf} Análisis del Contexto de la Escuela Inclusiva}\\[3pt]
{\color{suave} Ciclo escolar \rule{2.5cm}{0.4pt} \hfill Escuela: \rule{7cm}{0.4pt}}

\vspace{3mm}
\textbf{1. Cuestionario.} Para cada afirmación, marca qué tan seguido pasa en tu escuela.
\textbf{1} Nunca $\cdot$ \textbf{2} Casi nunca $\cdot$ \textbf{3} A veces $\cdot$ \textbf{4} Casi siempre $\cdot$ \textbf{5} Siempre.
Al final de cada categoría suma los puntos (de 5 a 25).

\vspace{2mm}
\begin{longtable}{|p{12.6cm}|ccccc|}
\hline
\rowcolor{lavanda!40}\bfseries Criterio & \bfseries 1 & \bfseries 2 & \bfseries 3 & \bfseries 4 & \bfseries 5\\\hline
\endhead
""" + cuestionario + r"""
\end{longtable}

{\footnotesize\color{suave} Para leer la suma: 20 a 25 es una fortaleza, 15 a 19 va en proceso y menos de 15 es una barrera que conviene atender primero.
En todos-florecemos.github.io (Maestros) puedes contestarlo en línea y ver el semáforo de tu escuela.}

\newpage
{\Large\bfseries\color{lavandaf} 2. Diagnóstico al iniciar el ciclo escolar}\\[2pt]
{\color{suave} Información cualitativa y cuantitativa que dé cuenta de la situación actual de la escuela regular. Sin nombres de alumnos.}

\vspace{3mm}
""" + diag + r"""

\begin{landscape}
{\Large\bfseries\color{lavandaf} 3. Prioridades y programa}\\[2pt]
{\color{suave} Pocas prioridades, bien hechas. La meta dice cuánto y para cuándo; la evidencia, cómo se va a saber que se cumplió.}

\vspace{3mm}
\begin{tabular}{|p{6mm}|p{3.2cm}|p{3.2cm}|p{3.2cm}|p{4.0cm}|p{2.3cm}|p{2cm}|p{3.0cm}|}
\hline
\rowcolor{lavanda!40} & \bfseries Prioridad identificada & \bfseries Objetivo & \bfseries Meta & \bfseries Acciones & \bfseries Responsable & \bfseries Tiempo & \bfseries Evidencias\\\hline
""" + plan + r"""
\end{tabular}
\end{landscape}
\end{document}
"""
(RAIZ / "contenido/plantillas/analisis-contexto.tex").write_text(tex, encoding="utf-8")
print("Listo")

#!/usr/bin/env python3
"""Pasa la guía USICAMM propia (LaTeX) a la página web.

Lee contenido/plantillas/guia-usicamm/temas/*.tex y escribe:
  - contenido/guia-usicamm.json  (un objeto por tema: html, preguntas, ficha…)
  - estaticos/guia/tNN-K.svg      (cada dibujo TikZ, con --figuras; necesita xelatex y pdftocairo)

Uso, desde la raíz del repositorio:
  python3 herramientas/guia/tex_a_web.py --figuras
Después: python3 build.py
"""
import html
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
FUENTE = RAIZ / "contenido/plantillas/guia-usicamm"
SALIDA = RAIZ / "contenido/guia-usicamm.json"
FIGS = RAIZ / "estaticos/guia"

# Tema → lectura de usicamm.yaml (para enlazar y para el simulador)
LECTURA = {"01": "cpeum", "02": "lge", "03": "lgdnna", "04": "acoso", "05": "alimentos", "06": "herramientas",
           "07": "chaves", "08": "meece", "09": "naturaleza", "10": "plan", "11": "fase3", "12": "lsr3", "13": "bap",
           "14": "cte", "15": "mejora", "16": "paoli", "17": "entornos", "18": "conflictos", "19": "paz", "20": "todos"}
AREA = {**{f"{i:02d}": 1 for i in range(1, 6)}, **{f"{i:02d}": 2 for i in range(6, 14)}, **{f"{i:02d}": 3 for i in range(14, 21)}}


# ---------- utilidades de llaves ----------
def grupo(s, i):
    """s[i] == '{' → (contenido, índice después de '}')."""
    assert s[i] == "{", s[i:i + 40]
    n, j = 0, i
    while j < len(s):
        c = s[j]
        if c == "\\":
            j += 2
            continue
        if c == "{":
            n += 1
        elif c == "}":
            n -= 1
            if n == 0:
                return s[i + 1:j], j + 1
        j += 1
    raise ValueError("llave sin cerrar: " + s[i:i + 60])


def saltar_esp(s, i):
    while i < len(s) and s[i] in " \t\n":
        i += 1
    return i


def args(s, i, n):
    out = []
    for _ in range(n):
        i = saltar_esp(s, i)
        if i < len(s) and s[i] == "%":
            i = s.index("\n", i) + 1
            i = saltar_esp(s, i)
        a, i = grupo(s, i)
        out.append(a)
    return out, i


def opcional(s, i):
    i2 = saltar_esp(s, i)
    if i2 < len(s) and s[i2] == "[":
        n, j = 0, i2
        while j < len(s):
            if s[j] == "[":
                n += 1
            elif s[j] == "]":
                n -= 1
                if n == 0:
                    return s[i2 + 1:j], j + 1
            j += 1
    return None, i


def entorno(s, i, nombre):
    """s[i:] empieza con \\begin{nombre}; devuelve (cuerpo, fin)."""
    ini = "\\begin{" + nombre + "}"
    fin = "\\end{" + nombre + "}"
    j, n = i + len(ini), 1
    while n:
        a = s.find(ini, j)
        b = s.find(fin, j)
        if a != -1 and a < b:
            n += 1
            j = a + len(ini)
        else:
            n -= 1
            j = b + len(fin)
    return s[i + len(ini):j - len(fin)], j


# ---------- texto en línea ----------
QUITAR = ["\\small", "\\footnotesize", "\\scriptsize", "\\normalsize", "\\large", "\\bfseries", "\\itshape", "\\normalfont",
          "\\raggedright", "\\arraybackslash", "\\smallskip", "\\medskip", "\\par", "\\columnbreak", "\\hfill", "\\noindent"]


def inl(s):
    s = re.sub(r"(?<!\\)%.*", "", s)
    out, i = [], 0
    while i < len(s):
        c = s[i]
        if c == "\\":
            m = re.match(r"\\([A-Za-z]+)\*?", s[i:])
            if not m:
                sym = s[i + 1:i + 2]
                if sym == "\\":
                    out.append("<br>")
                    i += 2
                    _, i = opcional(s, i)
                    continue
                out.append({"%": "%", "&": "&amp;", "_": "_", "#": "#", "$": "$", ",": "\u202f", " ": " ", "-": ""}.get(sym, html.escape(sym)))
                i += 2
                continue
            cmd, j = m.group(1), i + m.end()
            if cmd in ("textbf",):
                (a,), j = args(s, j, 1)
                out.append("<strong>" + inl(a) + "</strong>")
            elif cmd in ("emph", "textit"):
                (a,), j = args(s, j, 1)
                out.append("<em>" + inl(a) + "</em>")
            elif cmd == "url":
                (a,), j = args(s, j, 1)
                out.append(f'<a href="{html.escape(a)}" target="_blank" rel="noopener">{html.escape(a.replace("https://", ""))}</a>')
            elif cmd == "textcolor":
                (_, a), j = args(s, j, 2)
                out.append(inl(a))
            elif cmd == "color":
                (_,), j = args(s, j, 1)
            elif cmd == "textsuperscript":
                (a,), j = args(s, j, 1)
                out.append("<sup>" + inl(a) + "</sup>")
            elif cmd == "fontsize":
                _, j = args(s, j, 2)
            elif cmd in ("titular", "selectfont") or "\\" + cmd in QUITAR:
                pass
            elif cmd == "ldots":
                out.append("…")
            elif cmd == "rightarrow":
                out.append("→")
            elif cmd in ("vspace", "hspace"):
                _, j = args(s, j, 1)
            else:
                raise ValueError(f"comando sin traducir: \\{cmd} en «{s[max(0, i - 30):i + 40]}»")
            i = j
            continue
        if c in "{}":
            i += 1
            continue
        if c == "$":
            j = s.index("$", i + 1)
            out.append(inl(s[i + 1:j]))
            i = j + 1
            continue
        if c == "~":
            out.append("\u00a0")
            i += 1
            continue
        if s.startswith("---", i):
            out.append("—")
            i += 3
            continue
        if s.startswith("--", i):
            out.append("-")
            i += 2
            continue
        out.append(html.escape(c, quote=False))
        i += 1
    t = "".join(out)
    return re.sub(r"\s+", " ", t).strip()


# ---------- bloques ----------
class Tema:
    def __init__(self, num):
        self.num = num
        self.figs = []      # código TikZ a dibujar
        self.preg = []
        self.resp = []
        self.profundiza = ""


def columnas(espec):
    """Devuelve, por columna, si lleva letra Bebas (clave) o negrita."""
    cols, pend, i = [], "", 0
    espec = espec.replace("@{}", "")
    while i < len(espec):
        c = espec[i]
        if c == ">":
            a, i = grupo(espec, i + 1)
            pend = a
            continue
        if c in "pLlcrX":
            if c == "p":
                _, i = grupo(espec, i + 1)
            else:
                i += 1
            cols.append("clave" if "titular" in pend else "negrita" if "bfseries" in pend else "")
            pend = ""
            continue
        i += 1
    return cols


def tabla(T, cuerpo, espec):
    cuerpo = re.sub(r"\\(toprule|midrule|bottomrule)(\[[^\]]*\])?", "", cuerpo)
    filas = [f for f in re.split(r"\\\\(?:\[[^\]]*\])?", cuerpo) if f.strip()]
    cols = columnas(espec)
    cab = None
    primera = [c.strip() for c in split_amp(filas[0])]
    if all(c == "" or c.startswith("\\textbf") for c in primera) and any(primera):
        cab = [inl(c) for c in primera]
        filas = filas[1:]
    h = '<div class="gu-tabla"><table>'
    if cab:
        h += "<thead><tr>" + "".join(f"<th>{c}</th>" for c in cab) + "</tr></thead>"
    h += "<tbody>"
    for f in filas:
        celdas = [inl(c) for c in split_amp(f)]
        h += "<tr>"
        for n, c in enumerate(celdas):
            tipo = cols[n] if n < len(cols) else ""
            etq = f' data-col="{cab[n]}"' if cab and n < len(cab) and cab[n] else ""
            if n == 0 and tipo in ("clave", "negrita"):
                h += f'<th scope="row" class="gu-{tipo}">{c}</th>'
            else:
                h += f'<td class="gu-{tipo}"{etq}>{c}</td>' if tipo else f"<td{etq}>{c}</td>"
        h += "</tr>"
    return h + "</tbody></table></div>"


def es_cabecera(fila):
    return "\\textbf" in fila or "\\midrule" in fila


def split_amp(f):
    partes, n, cur, i = [], 0, "", 0
    while i < len(f):
        c = f[i]
        if c == "\\":
            cur += f[i:i + 2]
            i += 2
            continue
        if c == "{":
            n += 1
        elif c == "}":
            n -= 1
        if c == "&" and n == 0:
            partes.append(cur)
            cur = ""
        else:
            cur += c
        i += 1
    partes.append(cur)
    return partes


def lista(cuerpo, orden=False):
    cuerpo = re.sub(r"^\s*\[[^\n]*?\]", "", cuerpo, count=1)
    items = [x for x in re.split(r"\\item\b", cuerpo)[1:]]
    tag = "ol" if orden else "ul"
    return f"<{tag}>" + "".join(f"<li>{inl(x)}</li>" for x in items) + f"</{tag}>"


def bloques(s, T):
    out, par, i = [], [], 0

    def cerrar():
        t = inl("".join(par))
        par.clear()
        if t:
            out.append(f"<p>{t}</p>")

    while i < len(s):
        if s[i] == "%":
            i = s.find("\n", i) + 1 or len(s)
            continue
        if s.startswith("\n\n", i) or s.startswith("\n \n", i):
            cerrar()
            i += 2
            continue
        if s.startswith("{\\titular", i):
            g, j = grupo(s, i)
            cerrar()
            out.append(f'<p class="gu-tit">{inl(g)}</p>')
            i = j
            continue
        m = re.match(r"\\([A-Za-z]+)\*?", s[i:])
        if m:
            cmd, j = m.group(1), i + m.end()
            if cmd == "begin":
                (env,), _ = args(s, j, 1)
                cuerpo, fin = entorno(s, i, env)
                cerrar()
                if env == "multicols":
                    _, k = args(cuerpo, 0, 1)
                    out.extend(bloques(cuerpo[k:], T))
                elif env == "minipage":
                    _, k = opcional(cuerpo, 0)
                    _, k = args(cuerpo, k, 1)
                    out.append('<div class="gu-mini">' + "".join(bloques(cuerpo[k:], T)) + "</div>")
                elif env == "center":
                    if "tikzpicture" in cuerpo:
                        out.append(figura(T, cuerpo))
                    else:
                        out.extend(bloques(cuerpo, T))
                elif env == "tikzpicture":
                    out.append(figura(T, s[i:fin]))
                elif env in ("itemize", "enumerate"):
                    out.append(lista(cuerpo, env == "enumerate"))
                elif env == "tabularx":
                    (_, espec), k = args(cuerpo, 0, 2)
                    out.append(tabla(T, cuerpo[k:], espec))
                elif env in ("pocas", "trampa", "especial", "norma"):
                    titulo = {"trampa": "Trampas del examen", "especial": "Si presentas educación especial", "pocas": "", "norma": ""}[env]
                    h = f'<div class="gu-{env}">' + (f'<p class="gu-etq">{titulo}</p>' if titulo else "") + "".join(bloques(cuerpo, T)) + "</div>"
                    out.append(h)
                elif env == "profundiza":
                    T.profundiza = "".join(bloques(cuerpo, T))
                elif env == "respuestas":
                    bloques(cuerpo, T)
                elif env == "tcolorbox":
                    _, k = opcional(cuerpo, 0)
                    color = "carbon" if "colback=carbon" in cuerpo[:k + 5] else "naranja"
                    out.append(f'<div class="gu-caja gu-{color}">' + "".join(bloques(cuerpo[k:], T)) + "</div>")
                else:
                    raise ValueError("entorno sin traducir: " + env)
                i = fin
                continue
            if cmd in ("section", "subsection"):
                (t,), j = args(s, j, 1)
                cerrar()
                tag = "h2" if cmd == "section" else "h3"
                if t.strip() == "Así lo preguntan":
                    out.append("<!--PREGUNTAS-->")
                else:
                    out.append(f"<{tag}>{inl(t)}</{tag}>")
                i = j
                continue
            if cmd == "punto":
                (n, t, x), j = args(s, j, 3)
                cerrar()
                out.append(f'<div class="gu-punto"><span class="gu-num" aria-hidden="true">{inl(n)}</span><div><h4>{inl(t)}</h4><p>{inl(x)}</p></div></div>')
                i = j
                continue
            if cmd == "cifra":
                (n, x), j = args(s, j, 2)
                cerrar()
                out.append(f'<div class="gu-cifra"><span class="gu-gran">{inl(n)}</span><p>{inl(x)}</p></div>')
                i = j
                continue
            if cmd == "anillo":
                (p, n), j = args(s, j, 2)
                cerrar()
                out.append(f'<div class="gu-cifra"><span class="gu-gran">{inl(n)}</span></div>')
                i = j
                continue
            if cmd == "preg":
                (p, a, b, c), j = args(s, j, 4)
                T.preg.append([inl(p), inl(a), inl(b), inl(c)])
                i = j
                continue
            if cmd == "respuesta":
                (n, x), j = args(s, j, 2)
                T.resp.append([inl(n), inl(x)])
                i = j
                continue
            if cmd in ("needspace", "vspace"):
                _, j = args(s, j, 1)
                i = j
                continue
            if cmd == "renewcommand":
                _, j = args(s, j, 2)
                i = j
                continue
            if cmd in ("label",):
                _, j = args(s, j, 1)
                i = j
                continue
            if cmd in ("columnbreak", "medskip", "smallskip", "bigskip", "noindent", "centering", "hfill"):
                i = j
                continue
            par.append(s[i:j])
            i = j
            continue
        if s[i] == "\\":
            par.append(s[i:i + 2])
            i += 2
            continue
        par.append(s[i])
        i += 1
    cerrar()
    # unir caracteres sueltos de párrafo
    return out


def figura(T, codigo):
    k = len(T.figs) + 1
    T.figs.append(codigo)
    return f'<figure class="gu-fig"><img src="guia/t{T.num}-{k}.svg?v=FIGV" alt="" loading="lazy"></figure>'


def cabecera(s):
    i = s.index("\\tema")
    (num, tit, sub, foto, tikz, ficha), j = args(s, i + 5, 6)
    fi = ficha.index("\\ficha")
    (area, prim, esp, doc), _ = args(ficha, fi + 6, 4)
    return num, tit, sub, tikz, {"area": inl(area), "primaria": inl(prim), "especial": inl(esp), "documento": inl(doc)}, j


def convertir(path):
    s = path.read_text(encoding="utf-8")
    num, tit, sub, tikz, ficha, j = cabecera(s)
    T = Tema(num)
    cuerpo = "".join(bloques(s[j:], T))
    T.figs.insert(0, None)  # placeholder del ícono
    if len(T.preg) != len(T.resp):
        raise ValueError(f"tema {num}: {len(T.preg)} preguntas y {len(T.resp)} respuestas")
    preguntas = []
    for (p, a, b, c), (n, x) in zip(T.preg, T.resp):
        letra = n.split(".")[-1].strip()
        preguntas.append({"p": p, "o": [a, b, c], "r": "abc".index(letra), "e": x})
    return {
        "n": num, "id": path.stem, "titulo": inl(tit), "sub": inl(sub), "area": AREA[num], "lectura": LECTURA[num],
        "ficha": ficha, "html": cuerpo, "preguntas": preguntas, "profundiza": T.profundiza,
    }, tikz, T.figs[1:]


def dibujar(figuras):
    """figuras: lista de (nombre, código LaTeX). Compila todo en un PDF y lo parte en SVG."""
    pre = (FUENTE / "guia-usicamm.tex").read_text(encoding="utf-8")
    pre = pre[:pre.index("\\begin{document}")]
    pre += "\\usepackage[active,tightpage]{preview}\\setlength\\PreviewBorder{4pt}\n"
    doc = [pre, "\\begin{document}\\pagestyle{empty}\n"]
    for _, cod in figuras:
        doc.append("\\begin{preview}\\begin{minipage}{17cm}\\centering\n" + cod + "\n\\end{minipage}\\end{preview}\n\n")
    doc.append("\\end{document}\n")
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        shutil.copytree(FUENTE / "fuentes", tmp / "fuentes")
        (tmp / "figs.tex").write_text("".join(doc), encoding="utf-8")
        r = subprocess.run(["xelatex", "-interaction=nonstopmode", "figs.tex"], cwd=tmp, capture_output=True, text=True)
        if not (tmp / "figs.pdf").exists():
            print(r.stdout[-3000:])
            sys.exit("No compiló figs.tex")
        errores = [l for l in (tmp / "figs.log").read_text(errors="ignore").splitlines() if l.startswith("!")]
        if errores:
            print("\n".join(errores))
        FIGS.mkdir(parents=True, exist_ok=True)
        for k, (nombre, _) in enumerate(figuras, 1):
            subprocess.run(["pdftocairo", "-svg", "-f", str(k), "-l", str(k), "figs.pdf", str(FIGS / f"{nombre}.svg")], cwd=tmp, check=True)


def main():
    temas, figuras = [], []
    for p in sorted((FUENTE / "temas").glob("*.tex")):
        t, icono, figs = convertir(p)
        temas.append(t)
        figuras.append((f"t{t['n']}-0", "\\foto{9cm}{6cm}{sin-foto}{" + icono + "}"))
        figuras += [(f"t{t['n']}-{k}", c) for k, c in enumerate(figs, 1)]
    SALIDA.write_text(json.dumps(temas, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(temas)} temas, {sum(len(t['preguntas']) for t in temas)} preguntas, {len(figuras)} dibujos → {SALIDA.relative_to(RAIZ)}")
    if "--figuras" in sys.argv:
        dibujar(figuras)
        print("SVG en", FIGS.relative_to(RAIZ))


if __name__ == "__main__":
    main()

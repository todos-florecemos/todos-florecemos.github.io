"""Convierte una guía de estudio USICAMM en PDF a JSON para el panel privado.

Uso: python3 herramientas/usicamm/guia_a_json.py <guia.pdf> <config.json> <salida.json>

El JSON de salida tiene el contenido de la guía: NO se guarda en el repositorio (es público).
Se carga desde el panel (#usicamm → «Agregar guía») y queda en Firebase privado/usicamm/guias.
La configuración (títulos y páginas del índice) sí vive aquí. Necesita pdftotext (poppler).
"""
import json
import re
import subprocess
import sys

VINETA = re.compile(r"^[•●▪✤▶✓➢➤◆■□\-–]\s*")
NUMERAL = re.compile(r"^(Artículo|Articulo|Art\.|[IVXL]+\.|\d{1,2}\.|[a-zA-Z]\))\s")


def pagina(pdf, n):
    return subprocess.run(["pdftotext", "-f", str(n), "-l", str(n), pdf, "-"], capture_output=True, text=True).stdout


def lineas(texto, pie):
    out = []
    for l in texto.split("\n"):
        s = re.sub(r"\s+", " ", l).strip()
        if s in pie or re.fullmatch(r"\d{1,3}", s) or re.fullmatch(r"(Miss ?Ilse ?\d*|Página \d+)", s):
            continue
        out.append(s)
    return out


def es_titulo(s):
    letras = re.sub(r"[^A-Za-zÁÉÍÓÚÑáéíóúñ]", "", s)
    return len(letras) > 3 and letras.upper() == letras and len(s) < 90


def bloques(ls):
    """Junta líneas en párrafos: [tipo, texto] con tipo h (título), li (viñeta) o p."""
    out, cur = [], None
    for s in ls:
        if not s:
            cur = None
            continue
        if es_titulo(s):
            if out and out[-1][0] == "h" and cur is None:
                out[-1][1] += " " + s
            else:
                out.append(["h", s])
            cur = None
            continue
        nuevo = VINETA.match(s) or NUMERAL.match(s)
        if cur is not None and not nuevo:
            prev = cur[1]
            if re.search(r"[.:;?!]$", prev) and s[:1].isupper():
                nuevo = True
        if cur is None or nuevo:
            tipo = "li" if VINETA.match(s) else "p"
            cur = [tipo, VINETA.sub("", s)]
            out.append(cur)
        else:
            cur[1] = cur[1][:-1] + s if cur[1].endswith("-") else cur[1] + " " + s
    return [b for b in out if b[1].strip()]


def tema(pdf, cfg, n, titulo, ini, fin, lec):
    fuente, pags = "", []
    for p in range(ini, fin + 1):
        ls = lineas(pagina(pdf, p), cfg["pie"])
        if p == ini:  # quita el número y el título de la portada del tema
            for i, s in enumerate(ls):
                if s.startswith("Fuente original"):
                    fuente = s.split(":", 1)[1].strip().replace("https:https", "https")
                    if i + 1 < len(ls) and ls[i + 1].startswith(("http", "Guia", "leLPW")):
                        fuente += ls[i + 1]
                        i += 1
                    ls = ls[i + 1:]
                    break
        b = bloques(ls)
        if b:
            pags.append([p, b])
    return {"n": n, "t": titulo, "l": lec, "f": fuente, "p": [ini, fin], "b": pags}


def glosario(pdf, cfg):
    a, b = cfg["glosario"]
    texto = []
    for p in range(a, b + 1):
        texto += lineas(pagina(pdf, p), cfg["pie"] + ["Glosario de palabras"])
    out = []
    for blq in bloques(texto):
        m = re.match(r"^([^:]{2,60}):\s*(.+)$", blq[1])
        if m:
            out.append([m.group(1).strip(), m.group(2).strip()])
        elif out:
            out[-1][1] += " " + blq[1]
    return out


def fluye(ls):
    """Une las líneas cortadas del PDF; respeta listas numeradas y viñetas (un renglón por elemento)."""
    out = []
    for s in ls:
        if not s:
            continue
        if out and not (VINETA.match(s) or NUMERAL.match(s) or (re.search(r"[.:?!]$", out[-1]) and s[:1].isupper())):
            out[-1] = out[-1][:-1] + s if out[-1].endswith("-") else out[-1] + " " + s
        else:
            out.append(s)
    return "\n".join(out)


def reactivos(pdf, cfg):
    a, b = cfg["simulador"]
    ls = []
    for p in range(a, b + 1):
        ls += [x for x in lineas(pagina(pdf, p), cfg["pie"]) if x and not x.startswith("Simuladores")]
    qs, cur = [], None
    opt = re.compile(r"^([a-cA-C])\)\s*(.*)$")
    for s in ls:
        k = len(qs) + 1
        m = re.match(r"^(\d{1,3})\.\s*(.*)$", s)
        if m and int(m.group(1)) == k and (cur is None or len(cur["o"]) >= 2):
            cur = {"n": k, "q": [m.group(2)] if m.group(2) else [], "o": [], "raw": [s]}
            qs.append(cur)
            continue
        if cur is None:
            continue
        cur["raw"].append(s)
        mo = opt.match(s)
        if mo and len(cur["o"]) < 3 and "abc"[len(cur["o"])] == mo.group(1).lower():
            cur["o"].append([mo.group(2)] if mo.group(2) else [])
            continue
        (cur["o"][-1] if cur["o"] else cur["q"]).append(s)
    a, b = cfg["respuestas"]
    al = []
    for p in range(a, b + 1):
        al += [x for x in lineas(pagina(pdf, p), cfg["pie"]) if x and not x.startswith("Respuestas")]
    resp, cur = {}, None
    for s in al:
        k = len(resp) + 1
        m = re.match(r"^(\d{1,3})\.\s*([a-cA-C])\)\s*(.*)$", s)
        if m and int(m.group(1)) == k:
            cur = resp[k] = {"r": m.group(2).lower(), "e": [m.group(3)] if m.group(3) else []}
        elif cur:
            cur["e"].append(s)
    out = []
    for q in qs:
        limpias = len(q["o"]) == 3 and all(" ".join(o).strip() for o in q["o"])
        r = resp.get(q["n"], {})
        item = {"n": q["n"], "q": fluye(q["q"]), "r": r.get("r", ""), "e": fluye(r.get("e", []))}
        if limpias:
            item["o"] = [fluye(o) for o in q["o"]]
        else:  # opciones en columnas: se muestra el bloque tal cual y se contesta con la letra
            item["q"] = "\n".join(q["raw"][0:1] and [re.sub(r"^\d{1,3}\.\s*", "", q["raw"][0])] + q["raw"][1:])
        out.append(item)
    return out


def main():
    pdf, cfg_ruta, salida = sys.argv[1:4]
    cfg = json.load(open(cfg_ruta, encoding="utf-8"))
    guia = {k: cfg[k] for k in ("id", "titulo", "autora", "ciclo", "examen")}
    guia["v"] = 1
    guia["temas"] = [tema(pdf, cfg, *t) for t in cfg["temas"]]
    guia["glosario"] = glosario(pdf, cfg)
    guia["reactivos"] = reactivos(pdf, cfg)
    json.dump(guia, open(salida, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    sin = [r["n"] for r in guia["reactivos"] if not r["r"]]
    print(f"{len(guia['temas'])} temas, {len(guia['glosario'])} términos, {len(guia['reactivos'])} reactivos"
          f"{', sin clave: ' + str(sin) if sin else ''}")


if __name__ == "__main__":
    main()

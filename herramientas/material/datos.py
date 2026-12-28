"""Apunta páginas, tamaño de hoja y peso de cada PDF de contenido/material/ en contenido/material-datos.json.
Necesita pdfinfo (paquete poppler-utils). Uso: python3 herramientas/material/datos.py"""
import json
import re
import subprocess
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]


def hoja(ancho, alto):
    corto, largo = sorted((float(ancho), float(alto)))
    if abs(corto - 612) < 8 and abs(largo - 792) < 8:
        return "tamaño carta"
    if abs(corto - 595) < 8 and abs(largo - 842) < 8:
        return "tamaño A4"
    return f"{round(corto / 28.35)} × {round(largo / 28.35)} cm"


datos = {}
for f in sorted((RAIZ / "contenido/material").glob("*.pdf")):
    info = subprocess.run(["pdfinfo", str(f)], capture_output=True, text=True, check=True).stdout
    p = int(re.search(r"Pages:\s+(\d+)", info).group(1))
    an, al = re.search(r"Page size:\s+([\d.]+) x ([\d.]+)", info).groups()
    datos[f.name] = {"p": p, "hoja": hoja(an, al), "kb": max(1, round(f.stat().st_size / 1024))}
(RAIZ / "contenido/material-datos.json").write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(len(datos), "PDF")

"""Dibuja la primera hoja de cada PDF público de Material en estaticos/miniaturas/<archivo>.webp.
Los de «solo para la maestra» (privado: true) no llevan. Necesita pyyaml, pdftoppm (poppler-utils) y magick (ImageMagick). Uso: python3 herramientas/material/miniaturas.py"""
import subprocess
import tempfile
from pathlib import Path

import yaml

RAIZ = Path(__file__).resolve().parents[2]
SALIDA = RAIZ / "estaticos/miniaturas"
SALIDA.mkdir(exist_ok=True)
materiales = yaml.safe_load((RAIZ / "contenido/material.yaml").read_text(encoding="utf-8"))["materiales"]
pdfs = sorted(RAIZ / "contenido/material" / m["archivo"] for m in materiales if not m.get("privado"))
for f in SALIDA.glob("*.webp"):
    f.unlink()
with tempfile.TemporaryDirectory() as t:
    for f in pdfs:
        base = Path(t) / f.stem
        subprocess.run(["pdftoppm", "-png", "-singlefile", "-f", "1", "-l", "1", "-scale-to", "720", str(f), str(base)], check=True)
        subprocess.run(["magick", f"{base}.png", "-resize", "240x320", "-strip", "-quality", "72", str(SALIDA / f"{f.stem}.webp")], check=True)
print(len(pdfs), "miniaturas")

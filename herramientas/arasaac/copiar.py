"""Copia a estaticos/arasaac/ los pictogramas de lista.txt, achicados a 200 px.

Uso: python3 herramientas/arasaac/copiar.py <carpeta de olpapi-arasaac>
(git clone --filter=blob:none --no-checkout https://github.com/InteraactionGroup/olpapi-arasaac
 y después `git checkout HEAD -- names.json`; el script saca solo los dibujos que necesita.)
Si no tienes la carpeta, los dibujos también se bajan uno por uno de https://arasaac.org.
"""
import json, subprocess, sys
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parents[2]
origen = Path(sys.argv[1])
nombres = json.loads((origen / "names.json").read_text())
lista = {}
for l in (Path(__file__).parent / "lista.txt").read_text().splitlines():
    if "=" in l and not l.startswith("#"):
        k, v = (x.strip() for x in l.split("=", 1))
        lista[k] = nombres.index(v)
subprocess.run(["git", "-C", str(origen), "checkout", "HEAD", "--"] + [f"pictograms/{i}" for i in lista.values()], check=True)
dest = RAIZ / "estaticos" / "arasaac"
dest.mkdir(exist_ok=True)
for k, i in lista.items():
    im = Image.open(origen / "pictograms" / str(i)).convert("RGB").resize((200, 200), Image.LANCZOS)
    im.quantize(colors=64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(dest / f"{k}.png", optimize=True)
print(len(lista), "pictogramas en", dest)

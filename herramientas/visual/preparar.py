"""Pasa las pinturas originales a los archivos del sitio (estaticos/visual/*.webp).
Las hojas (plantas, objetos-1, objetos-2) se separan solas: cada pintura suelta es un archivo.
Uso: uv run --no-project --with pillow --with numpy --with scipy python herramientas/visual/preparar.py [carpeta de originales]"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

RAIZ = Path(__file__).resolve().parents[2]
ORIG = Path(sys.argv[1]) if len(sys.argv) > 1 else Path.home() / "Asistente/todos-florecemos-originales/visual"
SAL = RAIZ / "estaticos/visual"
SAL.mkdir(exist_ok=True)
HOJAS = {
    "plantas": (4, ["nopal", "girasol", "biznaga", "cempasuchil", "dalia", "brote", "maguey", "salvia"]),
    "objetos-1": (4, ["regadera", "trompo", "libro", "telefono", "taza", "cepillo", "pintura", "lupa", "mochila", "sobre", "cuaderno", "bloques"]),
    "objetos-2": (4, ["papalote", "tabla", "caja", "llave", "retazos", "birrete", "tijeras", "celular", "casa", "campana", "audifonos", "abaco"]),
}


def guarda(im, nombre, ancho, calidad=80):
    if im.width > ancho:
        im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
    im.save(SAL / f"{nombre}.webp", quality=calidad, method=6)


for hoja, (cols, nombres) in HOJAS.items():
    f = ORIG / f"{hoja}.png"
    if not f.exists():
        print("falta", hoja)
        continue
    im = Image.open(f).convert("RGB")
    a = np.asarray(im).astype(np.float32)
    tinta = a.min(axis=2) < 232
    # Une las partes cercanas de una misma pintura (vapor, hilo, canicas) y descarta motas.
    n_total, mejor = None, None
    for junta in range(4, 60, 3):
        et, n = ndimage.label(ndimage.binary_dilation(tinta, iterations=junta))
        cajas = [(i + 1, s) for i, s in enumerate(ndimage.find_objects(et)) if tinta[s][et[s] == i + 1].sum() > 900]
        if len(cajas) == len(nombres):
            mejor = (et, cajas)
            break
        n_total = len(cajas)
        if n_total < len(nombres):
            break
    if not mejor:
        raise SystemExit(f"{hoja}: salieron {n_total} pinturas y deben ser {len(nombres)}")
    et, cajas = mejor
    cajas.sort(key=lambda c: (c[1][0].start + c[1][0].stop) / 2)
    orden = []
    for i in range(0, len(cajas), cols):
        orden += sorted(cajas[i:i + cols], key=lambda c: c[1][1].start)
    # El blanco del papel escaneado sube a blanco puro para que «multiply» lo desaparezca sobre cualquier fondo claro.
    limpio = np.clip(a * (255 / 246), 0, 255)
    for nombre, (i, s) in zip(nombres, orden):
        r = limpio[s].copy()
        r[et[s] != i] = 255
        m = tinta[s] & (et[s] == i)
        ys, xs = np.where(m)
        r = r[max(0, ys.min() - 6):ys.max() + 7, max(0, xs.min() - 6):xs.max() + 7]
        guarda(Image.fromarray(r.astype(np.uint8)), nombre, 420, 82)

for nombre, ancho in {"portada": 1672, "calma": 1440, "leer": 1440, "juegos": 1440, "alumnos": 960, "familias": 960, "maestros": 960, "material": 960}.items():
    f = ORIG / f"{nombre}.png"
    if f.exists():
        guarda(Image.open(f).convert("RGB"), nombre, ancho)
if (ORIG / "portada.png").exists():  # celular: la parte de los niños
    im = Image.open(ORIG / "portada.png").convert("RGB")
    w, h = im.size
    guarda(im.crop((int(w * .28), int(h * .02), w, h)), "portada-cel", 860, 76)
if (ORIG / "pie.png").exists():
    im = Image.open(ORIG / "pie.png").convert("RGB")
    a = np.asarray(im).astype(np.float32)
    filas = np.where((a.min(axis=2) < 225).sum(axis=1) > 12)[0]
    a = np.clip(a * (255 / 246), 0, 255)[max(0, filas.min() - 8):]
    guarda(Image.fromarray(a.astype(np.uint8)), "pie", 1672)
# Marca de la cabecera: la cabeza del cempasúchil. Después se le quita el fondo blanco con ImageMagick:
# magick marca.webp -bordercolor white -border 2 -alpha set -fuzz 9% -fill none -draw 'alpha 0,0 floodfill' -shave 2x2 -trim +repage marca.webp
if not (SAL / "marca.webp").exists():
    m = Image.open(SAL / "cempasuchil.webp").convert("RGB")
    guarda(m.crop((0, 0, int(m.width * .7), int(m.width * .52))), "marca", 160, 88)
print(len(list(SAL.glob("*.webp"))), "archivos,", sum(f.stat().st_size for f in SAL.glob("*.webp")) // 1024, "KB")

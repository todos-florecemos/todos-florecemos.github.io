"""Copia a estaticos/twemoji/ solo los SVG de Twemoji que usa el sitio.

Uso: npm pack @twemoji/svg && tar xzf twemoji-svg-*.tgz
     python3 herramientas/twemoji/copiar.py ruta/a/package
Twemoji: https://github.com/jdecked/twemoji, licencia CC BY 4.0 (Twitter, Inc. y colaboradores).
"""
import shutil
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
DESTINO = RAIZ / "estaticos" / "twemoji"


def texto_del_sitio():
    partes = []
    for patron in ("contenido/*.yaml", "contenido/*.md", "estaticos/*.js", "build.py", "aprender.py"):
        for f in RAIZ.glob(patron):
            if f.name != "firebase.js":
                partes.append(f.read_text(encoding="utf-8"))
    return "\n".join(partes)


def main():
    origen = Path(sys.argv[1])
    texto = texto_del_sitio()
    DESTINO.mkdir(parents=True, exist_ok=True)
    for viejo in DESTINO.glob("*.svg"):
        viejo.unlink()
    n = 0
    for svg in sorted(origen.glob("*.svg")):
        cps = [int(x, 16) for x in svg.stem.split("-")]
        e = "".join(chr(c) for c in cps)
        con_fe0f = e[0] + "\ufe0f" + e[1:]
        if "\u200d" in e:
            # Con ZWJ, el nombre del archivo ya trae los FE0F que lleva la secuencia.
            variantes = {e, e.replace("\ufe0f", "")}
        else:
            # Sin ZWJ, Twemoji quita los FE0F del nombre: el texto puede traerlo o no.
            variantes = {e, con_fe0f}
        if not any(v in texto for v in variantes):
            continue
        # Dígitos, #, * o © sueltos no son emoji: solo cuentan con FE0F (por ejemplo 2️⃣).
        if cps[0] < 0x2000 and con_fe0f not in texto:
            continue
        shutil.copy(svg, DESTINO / svg.name)
        n += 1
    (DESTINO / "LEEME.txt").write_text(
        "Ilustraciones de Twemoji (https://github.com/jdecked/twemoji), licencia CC BY 4.0.\n"
        "Copyright Twitter, Inc. y colaboradores. Se copian solas con herramientas/twemoji/copiar.py.\n", encoding="utf-8")
    print(f"{n} imágenes copiadas a {DESTINO}")


if __name__ == "__main__":
    main()

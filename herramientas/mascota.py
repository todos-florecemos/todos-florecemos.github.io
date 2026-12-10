"""Dibuja a Lluvi, la mascota de Todos Florecemos: una gotita de agua que ayuda a crecer a las flores (los alumnos).
Uso: python3 herramientas/mascota.py  → estaticos/mascota/lluvi-<cara>.svg
Las caras van de menos a más ruido para "Guardar silencio": calma → feliz → alerta → shh → aturdido."""
import os, glob
SALIDA = os.path.join(os.path.dirname(__file__), "..", "estaticos", "mascota")
T = "#26385c"
# (claro, oscuro) del degradado del cuerpo por cara
COLOR = {"calma": ("#d4f0ff", "#7cc6f2"), "feliz": ("#c9ecff", "#4fb0ee"), "alerta": ("#c8f3ef", "#45c1c4"),
         "shh": ("#dcdcff", "#8b9cf0"), "aturdido": ("#c4d9f5", "#5b86d6")}
CUERPO = "M100 18 C116 52 166 92 166 142 C166 184 136 206 100 206 C64 206 34 184 34 142 C34 92 84 52 100 18Z"


def brazo(x, y, ang, cara):
    return (f'<g transform="translate({x} {y}) rotate({ang})"><rect x="-9" y="-4" width="18" height="34" rx="9" '
            f'fill="url(#g-{cara})" stroke="{T}" stroke-width="5"/></g>')


def ojo(x, y, r=13, dx=2, dy=2, p=8):
    return (f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" stroke="{T}" stroke-width="4.5"/>'
            f'<circle cx="{x+dx}" cy="{y+dy}" r="{p}" fill="{T}"/><circle cx="{x+dx-3}" cy="{y+dy-3}" r="2.8" fill="#fff"/>')


def mejillas(o=".8"):
    return (f'<ellipse cx="66" cy="160" rx="11" ry="6.5" fill="#ff9db6" opacity="{o}"/>'
            f'<ellipse cx="134" cy="160" rx="11" ry="6.5" fill="#ff9db6" opacity="{o}"/>')


def linea(d, w=5.5):
    return f'<path d="{d}" stroke="{T}" stroke-width="{w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'


# Cada cara: (brazos detrás del cuerpo, cara y cosas delante)
CARAS = {
    "calma": (brazo(40, 156, 20, "calma") + brazo(160, 156, -20, "calma"),
              linea("M66 142 Q78 151 90 142") + linea("M110 142 Q122 151 134 142") + mejillas(".65") + linea("M92 166 Q100 173 108 166", 5)),
    "feliz": (brazo(42, 132, 140, "feliz") + brazo(158, 132, -140, "feliz"),
              ojo(78, 140) + ojo(122, 140) + mejillas() +
              f'<path d="M86 162 Q100 184 114 162 Z" fill="#7a2f45" stroke="{T}" stroke-width="4.5" stroke-linejoin="round"/>'
              '<path d="M93 172 Q100 179 107 172" fill="#ff8aa5"/>'),
    "alerta": (brazo(40, 152, 35, "alerta") + brazo(160, 152, -35, "alerta"),
               linea("M64 116 Q76 108 88 116", 4.5) + linea("M112 116 Q124 108 136 116", 4.5) +
               ojo(78, 138, 15, 0, 0, 5.5) + ojo(122, 138, 15, 0, 0, 5.5) + mejillas(".5") +
               f'<ellipse cx="100" cy="172" rx="7" ry="9" fill="#7a2f45" stroke="{T}" stroke-width="4.5"/>'
               f'<path d="M150 96 C145 105 145 112 150 114 C155 112 155 105 150 96Z" fill="#9fe0ff" stroke="{T}" stroke-width="3"/>'),
    "shh": (brazo(40, 156, 20, "shh"),
            ojo(78, 140, 13, -2, 2, 8) + linea("M110 141 Q122 149 134 141") + mejillas() + linea("M88 168 Q100 164 112 168", 4.5) +
            f'<g transform="translate(152 180) rotate(107)"><rect x="-9" y="-2" width="18" height="44" rx="9" fill="url(#g-shh)" stroke="{T}" stroke-width="5"/></g>'
            f'<rect x="102" y="148" width="11" height="26" rx="5.5" fill="url(#g-shh)" stroke="{T}" stroke-width="4"/>'),
    "aturdido": (brazo(58, 104, 160, "aturdido") + brazo(142, 104, -160, "aturdido"),
                 linea("M66 132 L86 142 L66 152", 5.5) + linea("M134 132 L114 142 L134 152", 5.5) + mejillas(".95") +
                 linea("M80 172 Q86 164 92 172 T104 172 T116 172 T122 170", 4.5) +
                 linea("M16 120 Q6 134 16 148 M4 112 Q-10 134 4 156", 4) + linea("M184 120 Q194 134 184 148 M196 112 Q210 134 196 156", 4) +
                 f'<path d="M30 214 Q44 204 58 214 T86 214" stroke="#4fb0ee" stroke-width="5" fill="none" stroke-linecap="round"/>'
                 f'<path d="M114 214 Q128 204 142 214 T170 214" stroke="#4fb0ee" stroke-width="5" fill="none" stroke-linecap="round"/>'
                 f'<path d="M26 182 C22 190 22 195 26 197 C30 195 30 190 26 182Z" fill="#9fe0ff" stroke="{T}" stroke-width="3"/>'
                 f'<path d="M176 176 C172 184 172 189 176 191 C180 189 180 184 176 176Z" fill="#9fe0ff" stroke="{T}" stroke-width="3"/>'),
}
TITULOS = {"feliz": "Lluvi contenta", "calma": "Lluvi tranquila", "alerta": "Lluvi atenta: hay ruido",
           "shh": "Lluvi pide silencio", "aturdido": "Lluvi aturdida: demasiado ruido"}

os.makedirs(SALIDA, exist_ok=True)
for viejo in glob.glob(os.path.join(SALIDA, "*.svg")):
    os.remove(viejo)
for cara, (atras, frente) in CARAS.items():
    a, b = COLOR[cara]
    pies = (f'<ellipse cx="80" cy="206" rx="15" ry="8" fill="url(#g-{cara})" stroke="{T}" stroke-width="5"/>'
            f'<ellipse cx="120" cy="206" rx="15" ry="8" fill="url(#g-{cara})" stroke="{T}" stroke-width="5"/>')
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 6 224 216" role="img" aria-label="{TITULOS[cara]}">'
           f'<title>{TITULOS[cara]}</title><defs><linearGradient id="g-{cara}" x1="0" y1="0" x2="0" y2="1">'
           f'<stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient></defs>'
           f'{atras}{pies}<path d="{CUERPO}" fill="url(#g-{cara})" stroke="{T}" stroke-width="6" stroke-linejoin="round"/>'
           f'<path d="M62 112 C66 92 78 72 90 58" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".75"/>'
           f'<circle cx="58" cy="128" r="4.5" fill="#fff" opacity=".75"/>'
           f'<path d="M100 32 C104 40 108 46 112 52" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".5"/>'
           f'{frente}</svg>\n')
    open(os.path.join(SALIDA, f"lluvi-{cara}.svg"), "w").write(svg)
print("Listo:", ", ".join(CARAS))

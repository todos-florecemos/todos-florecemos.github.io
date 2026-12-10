"""Dibuja a Lluvi, la mascota de Todos Florecemos: una gotita de agua que ayuda a crecer a las flores (los alumnos).
Uso: python3 herramientas/mascota.py  → estaticos/mascota/lluvi-<cara>.svg
Las caras van de menos a más ruido para "Guardar silencio": calma → feliz → alerta → shh → aturdido.
El agua de adentro se mueve más mientras más ruido hay."""
import os, glob
SALIDA = os.path.join(os.path.dirname(__file__), "..", "estaticos", "mascota")
T = "#2b2150"          # contorno
MORADO = "#a98be6"
MORADO_S = "#8a6bd1"
CUERPO = "M122 16 C120 50 174 94 174 148 C174 192 144 216 108 216 C72 216 42 192 42 148 C42 98 94 70 122 16Z"
OLAS = {"calma": "M20 132 Q60 128 100 132 T180 132 T260 132",
        "feliz": "M20 132 Q45 122 70 132 T120 132 T170 132 T220 132",
        "alerta": "M20 130 Q40 116 60 130 T100 130 T140 130 T180 130 T220 130",
        "shh": "M20 132 Q50 124 80 132 T140 132 T200 132",
        "aturdido": "M20 128 Q35 104 50 128 T80 128 T110 128 T140 128 T170 128 T200 128"}


def lin(d, w=5):
    return f'<path d="{d}" stroke="{T}" stroke-width="{w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'


def brazo(x, y, ang, escala=1, der=False):
    # bracito en forma de hojita, con base en (x, y). El derecho es el izquierdo en espejo.
    return (f'<g transform="translate({x} {y}){' scale(-1 1)' if der else ''} rotate({ang}) scale({escala})">'
            f'<path d="M0 -10 C-16 0 -24 22 -20 40 C-8 34 6 18 8 -4 Z" fill="{MORADO}" stroke="{T}" stroke-width="4.5" stroke-linejoin="round"/>'
            f'<path d="M-4 2 C-10 12 -14 22 -15 32" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".35"/></g>')


def ojo(x, y, r=19, p=11, dx=2, dy=1):
    return (f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff4a8" stroke="{T}" stroke-width="4.5"/>'
            f'<circle cx="{x+dx}" cy="{y+dy}" r="{p}" fill="{T}"/>'
            f'<circle cx="{x+dx-p*0.38}" cy="{y+dy-p*0.42}" r="{max(2.5, p*0.42)}" fill="#fff"/>'
            f'<circle cx="{x+dx+p*0.42}" cy="{y+dy+p*0.38}" r="{max(1.4, p*0.2)}" fill="#fff"/>')


def rubor(o=".95"):
    return (f'<ellipse cx="70" cy="170" rx="12" ry="6.5" fill="#ffd86b" opacity="{o}"/>'
            f'<ellipse cx="150" cy="170" rx="12" ry="6.5" fill="#ffd86b" opacity="{o}"/>')


def gotita(x, y, s=1):
    return (f'<path transform="translate({x} {y}) scale({s})" d="M0 -12 C5 -4 9 2 9 6 C9 11 5 14 0 14 C-5 14 -9 11 -9 6 C-9 2 -5 -4 0 -12Z" '
            f'fill="#bfe6ff" stroke="{T}" stroke-width="3.5"/>')


CARAS = {
    "calma": (brazo(50, 162, 10) + brazo(166, 162, 10, der=True),
              lin("M70 144 Q84 156 98 144", 5.5) + lin("M118 144 Q132 156 146 144", 5.5) + rubor(".8") + lin("M100 178 Q108 184 116 178", 4.5)),
    "feliz": (brazo(52, 146, 120) + brazo(164, 146, 120, der=True),
              ojo(84, 144) + ojo(132, 144) + rubor() +
              f'<path d="M96 172 Q108 192 120 172 Z" fill="#6e2a4a" stroke="{T}" stroke-width="4" stroke-linejoin="round"/>'
              '<path d="M101 180 Q108 186 115 180" fill="#ff8fae"/>' +
              f'<path d="M30 60 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4Z" fill="#ffe27a" stroke="{T}" stroke-width="2.5" stroke-linejoin="round"/>'
              f'<path d="M188 80 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3Z" fill="#ffe27a" stroke="{T}" stroke-width="2.5" stroke-linejoin="round"/>'),
    "alerta": (brazo(48, 156, 60) + brazo(168, 156, 60, der=True),
               lin("M66 114 Q80 104 94 112", 4.5) + lin("M122 112 Q136 104 150 114", 4.5) +
               ojo(84, 142, 21, 6, 0, 0) + ojo(132, 142, 21, 6, 0, 0) + rubor(".7") +
               f'<ellipse cx="108" cy="180" rx="7" ry="9" fill="#6e2a4a" stroke="{T}" stroke-width="4"/>' + gotita(170, 96, 1.1)),
    "shh": (brazo(50, 162, 10),
            ojo(84, 144, 19, 11, -2, 1) + lin("M118 145 Q132 156 146 145", 5.5) + rubor() + lin("M96 180 Q108 176 120 180", 4) +
            brazo(150, 200, 215, 1.05, der=True) +
            f'<rect x="103" y="160" width="11" height="28" rx="5.5" fill="{MORADO}" stroke="{T}" stroke-width="4"/>'),
    "aturdido": (brazo(64, 118, 150) + brazo(156, 112, 150, der=True),
                 lin("M70 134 L92 144 L70 154", 5.5) + lin("M146 134 L124 144 L146 154", 5.5) + rubor() +
                 lin("M88 180 Q94 172 100 180 T112 180 T124 180 T130 178", 4.5) +
                 lin("M18 126 Q8 142 18 158 M6 118 Q-8 142 6 166", 4) + lin("M198 126 Q208 142 198 158 M210 118 Q224 142 210 166", 4) +
                 gotita(24, 196, .9) + gotita(196, 188, .8) + gotita(186, 40, .7)),
}
TITULOS = {"feliz": "Lluvi contenta", "calma": "Lluvi tranquila", "alerta": "Lluvi atenta: hay ruido",
           "shh": "Lluvi pide silencio", "aturdido": "Lluvi aturdida: demasiado ruido"}

os.makedirs(SALIDA, exist_ok=True)
for viejo in glob.glob(os.path.join(SALIDA, "*.svg")):
    os.remove(viejo)
for cara, (atras, frente) in CARAS.items():
    g = f"a-{cara}"
    agua = (f'<g clip-path="url(#c-{cara})"><path d="{OLAS[cara]} V240 H20Z" fill="url(#{g})"/>'
            f'<path d="{OLAS[cara]}" stroke="#7cc4ef" stroke-width="3" fill="none"/></g>')
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 6 244 236" role="img" aria-label="{TITULOS[cara]}">'
           f'<title>{TITULOS[cara]}</title><defs>'
           f'<linearGradient id="{g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9ecff"/><stop offset="1" stop-color="#86cdf5"/></linearGradient>'
           f'<clipPath id="c-{cara}"><path d="{CUERPO}"/></clipPath></defs>'
           f'<ellipse cx="108" cy="230" rx="74" ry="8" fill="{T}" opacity=".16"/>'
           f'{atras}'
           f'<path d="M80 204 C70 222 98 230 100 212Z" fill="{MORADO}" stroke="{T}" stroke-width="4.5" stroke-linejoin="round"/>'
           f'<path d="M136 204 C146 222 118 230 116 212Z" fill="{MORADO}" stroke="{T}" stroke-width="4.5" stroke-linejoin="round"/>'
           f'<path d="{CUERPO}" fill="#fff"/>{agua}'
           f'<path d="{CUERPO}" fill="none" stroke="{T}" stroke-width="5.5" stroke-linejoin="round"/>'
           f'<path d="M66 182 Q72 198 90 204" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" opacity=".95"/>'
           f'<circle cx="62" cy="168" r="4.5" fill="#fff"/>'
           f'<path d="M104 46 C98 60 90 72 82 82" stroke="#dff2ff" stroke-width="6" fill="none" stroke-linecap="round"/>'
           f'{frente}</svg>\n')
    open(os.path.join(SALIDA, f"lluvi-{cara}.svg"), "w").write(svg)
print("Listo:", ", ".join(CARAS))

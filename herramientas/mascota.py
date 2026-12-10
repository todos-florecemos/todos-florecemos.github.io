"""Dibuja a Brote, la mascota de Todos Florecemos, en varias caras (SVG).
Uso: python3 herramientas/mascota.py  → estaticos/mascota/brote-<cara>.svg
Las caras están pensadas también para una futura app de "guardar silencio":
calma (salón tranquilo) → feliz → alerta (sube el ruido) → shh → aturdido (demasiado ruido)."""
import os
SALIDA = os.path.join(os.path.dirname(__file__), "..", "estaticos", "mascota")
T = "#2e3550"  # contorno
CUERPO = {"feliz": "#8fdcab", "calma": "#9fd8f0", "alerta": "#ffd66b", "shh": "#c9b2ff", "aturdido": "#ff9b85"}


def base(color, extra_hojas=""):
    return f'''<path d="M100 58 C100 46 100 40 101 32" stroke="{T}" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M101 36 C84 16 60 18 52 26 C64 42 86 44 101 36Z" fill="#5cbf7a" stroke="{T}" stroke-width="5" stroke-linejoin="round"/>
<path d="M101 36 C116 12 142 12 150 22 C140 40 116 44 101 36Z" fill="#7ad08f" stroke="{T}" stroke-width="5" stroke-linejoin="round"/>
{extra_hojas}
<path d="M100 56 C150 56 178 92 176 130 C174 168 142 188 100 188 C58 188 26 168 24 130 C22 92 50 56 100 56Z" fill="{color}" stroke="{T}" stroke-width="6" stroke-linejoin="round"/>
<path d="M52 92 C60 78 74 70 88 68" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".55"/>'''


def ojo(x, y, r=17, dx=3, dy=2, p=9):
    return (f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" stroke="{T}" stroke-width="5"/>'
            f'<circle cx="{x+dx}" cy="{y+dy}" r="{p}" fill="{T}"/><circle cx="{x+dx-3}" cy="{y+dy-4}" r="3" fill="#fff"/>')


def mejillas(o=".75"):
    return f'<ellipse cx="58" cy="138" rx="12" ry="7" fill="#ff8fa8" opacity="{o}"/><ellipse cx="142" cy="138" rx="12" ry="7" fill="#ff8fa8" opacity="{o}"/>'


CARAS = {
    "feliz": lambda: ojo(76, 116) + ojo(124, 116) + mejillas() +
        f'<path d="M84 142 Q100 166 116 142 Z" fill="#7a2f45" stroke="{T}" stroke-width="5" stroke-linejoin="round"/>'
        f'<path d="M92 152 Q100 160 108 152" fill="#ff7f9a"/>',
    "calma": lambda: f'<path d="M62 118 Q76 128 90 118" stroke="{T}" stroke-width="6" fill="none" stroke-linecap="round"/>'
        f'<path d="M110 118 Q124 128 138 118" stroke="{T}" stroke-width="6" fill="none" stroke-linecap="round"/>' + mejillas(".6") +
        f'<path d="M90 146 Q100 154 110 146" stroke="{T}" stroke-width="5" fill="none" stroke-linecap="round"/>',
    "alerta": lambda: f'<path d="M60 88 Q74 80 88 88" stroke="{T}" stroke-width="5" fill="none" stroke-linecap="round"/>'
        f'<path d="M112 88 Q126 80 140 88" stroke="{T}" stroke-width="5" fill="none" stroke-linecap="round"/>'
        + ojo(76, 114, 19, 0, 0, 6) + ojo(124, 114, 19, 0, 0, 6) + mejillas(".5") +
        f'<ellipse cx="100" cy="150" rx="8" ry="10" fill="#7a2f45" stroke="{T}" stroke-width="5"/>'
        f'<path d="M160 92 C154 102 154 110 160 112 C166 110 166 102 160 92Z" fill="#7cc8ff" stroke="{T}" stroke-width="3"/>',
    "shh": lambda: ojo(76, 114, 17, -2, 3, 9) + f'<path d="M110 116 Q124 124 138 116" stroke="{T}" stroke-width="6" fill="none" stroke-linecap="round"/>'
        + mejillas() + f'<path d="M86 148 Q100 144 114 148" stroke="{T}" stroke-width="5" fill="none" stroke-linecap="round"/>'
        f'<path d="M100 172 C88 160 90 128 100 118 C110 128 112 160 100 172Z" fill="#5cbf7a" stroke="{T}" stroke-width="5" stroke-linejoin="round"/>'
        f'<path d="M100 166 L100 126" stroke="{T}" stroke-width="3" stroke-linecap="round" opacity=".6"/>',
    "aturdido": lambda: f'<path d="M64 106 L86 116 L64 126" stroke="{T}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
        f'<path d="M136 106 L114 116 L136 126" stroke="{T}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
        + mejillas(".9") +
        f'<path d="M80 152 Q86 144 92 152 T104 152 T116 152 T122 150" stroke="{T}" stroke-width="5" fill="none" stroke-linecap="round"/>'
        f'<path d="M18 104 Q8 116 18 128 M8 96 Q-6 116 8 136" stroke="{T}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".6"/>'
        f'<path d="M182 104 Q192 116 182 128 M192 96 Q206 116 192 136" stroke="{T}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".6"/>',
}
TITULOS = {"feliz": "Brote contento", "calma": "Brote tranquilo", "alerta": "Brote atento: hay ruido",
           "shh": "Brote pide silencio", "aturdido": "Brote aturdido: demasiado ruido"}

os.makedirs(SALIDA, exist_ok=True)
for cara, dibujo in CARAS.items():
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 0 220 200" role="img" aria-label="{TITULOS[cara]}">'
           f'<title>{TITULOS[cara]}</title>{base(CUERPO[cara])}{dibujo()}</svg>\n')
    open(os.path.join(SALIDA, f"brote-{cara}.svg"), "w").write(svg)
print("Listo:", ", ".join(CARAS))

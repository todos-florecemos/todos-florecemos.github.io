#!/usr/bin/env bash
# Descarga fotos con licencia libre (Creative Commons) desde Openverse
# para la Guía USICAMM. Úsalo en Linux desde la carpeta donde está guia-usicamm.tex:
#
#   bash descargar-fotos.sh
#
# Crea la carpeta fotos/ con una foto por tema (los nombres están en la lista FOTOS),
# y el archivo fotos/creditos.tex con el autor y la licencia de cada foto
# (la guía lo pone sola en la página de fuentes).
# Si una foto no te gusta, bórrala y vuelve a correr el script con otro número:
#   OPCION=2 bash descargar-fotos.sh
# También puedes poner tus propias fotos con esos mismos nombres (en .jpg).
# Necesita: curl y python3 (vienen en Bazzite). Si tienes ImageMagick, las pasa a blanco y negro.

set -euo pipefail
OPCION="${OPCION:-1}"
mkdir -p fotos

# nombre|búsqueda en inglés (Openverse busca mejor en inglés)
FOTOS=(
  "portada|empty classroom desks"
  "intro|books pencils desk"
  "cpeum|mexico flag"
  "lge|law books library"
  "lgdnna|children playing park"
  "acoso|school hallway lockers"
  "alimentos|fruit vegetables school lunch"
  "herramientas|child building blocks"
  "chaves|teacher helping student"
  "meece|child development play"
  "familia|family reading together"
  "plan|teacher chalkboard"
  "sinteticos|school notebook pencils"
  "sinrecetas|students group project"
  "bap|school wheelchair ramp"
  "cte|teachers meeting table"
  "mejora|planning sticky notes"
  "paoli|parents school meeting"
  "entornos|school entrance gate"
  "conflictos|two hands handshake"
  "paz|peace dove mural"
  "todos|children holding hands circle"
)

: > fotos/creditos.tex
for linea in "${FOTOS[@]}"; do
  nombre="${linea%%|*}"
  busqueda="${linea#*|}"
  if [ -f "fotos/$nombre.jpg" ]; then
    echo "Ya existe fotos/$nombre.jpg, la dejo como está."
    continue
  fi
  echo "Buscando «$busqueda» para $nombre..."
  q=$(python3 -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1]))' "$busqueda")
  json=$(curl -sS --fail "https://api.openverse.org/v1/images/?q=$q&license_type=modification&extension=jpg&aspect_ratio=wide&mature=false&page_size=20") || { echo "  No se pudo consultar Openverse."; continue; }
  datos=$(printf '%s' "$json" | python3 -c '
import sys, json
n = int(sys.argv[1])
r = [x for x in json.load(sys.stdin).get("results", []) if x.get("url")]
if len(r) < n: sys.exit(1)
x = r[n-1]
lic = (x.get("license") or "").upper()
ver = x.get("license_version") or ""
print(x["url"]); print(x.get("title") or "Sin título"); print(x.get("creator") or "Autor desconocido")
print(("CC " + lic + " " + ver).replace("CC CC0", "CC0").replace("CC PDM", "Dominio público").strip())
print(x.get("foreign_landing_url") or x["url"])
' "$OPCION") || { echo "  Sin resultados para «$busqueda»."; continue; }
  url=$(sed -n 1p <<<"$datos"); titulo=$(sed -n 2p <<<"$datos"); autor=$(sed -n 3p <<<"$datos")
  licencia=$(sed -n 4p <<<"$datos"); pagina=$(sed -n 5p <<<"$datos")
  if curl -sSL --fail -o "fotos/$nombre.jpg" "$url"; then
    echo "  Listo: fotos/$nombre.jpg ($autor, $licencia)"
    # Escapa caracteres especiales de LaTeX en título y autor
    esc() { python3 -c 'import sys;s=sys.argv[1];[s:=s.replace(a,b) for a,b in [("\\","/"),("&","\\&"),("%","\\%"),("$","\\$"),("#","\\#"),("_","\\_"),("{","("),("}",")"),("~","-"),("^","")]];print(s)' "$1"; }
    printf '\\textbf{%s:} «%s», de %s. %s. \\url{%s}\\par\n' "$nombre" "$(esc "$titulo")" "$(esc "$autor")" "$licencia" "$pagina" >> fotos/creditos.tex
    if command -v magick >/dev/null; then magick "fotos/$nombre.jpg" -colorspace Gray -resize '2000x2000>' "fotos/$nombre.jpg"
    elif command -v convert >/dev/null; then convert "fotos/$nombre.jpg" -colorspace Gray -resize '2000x2000>' "fotos/$nombre.jpg"; fi
  else
    echo "  No se pudo bajar la imagen."; rm -f "fotos/$nombre.jpg"
  fi
done

echo
echo "Hecho. Revisa las fotos en la carpeta fotos/ y compila la guía con XeLaTeX."
echo "Si subes la guía a Overleaf, sube también la carpeta fotos/ completa (con creditos.tex)."

#!/usr/bin/env bash
# Genera una ilustración con ChatGPT: generar.sh <página> <referencia.png de una página ya hecha> <carpeta de salida> [otra referencia, para un personaje que no sale en la primera]
# Usa sprite-gen con la sesión de Codex. No repite la que ya existe.
set -euo pipefail
aqui="$(cd "$(dirname "$0")" && pwd)"; id="$1"; ref="$2"; sal="$3"; extra="${4:-}"
[ -e "$sal/$id.png" ] && { echo "ya existe $id"; exit 0; }
tmp="$(mktemp -d)"; trap 'rm -r "$tmp"' EXIT
magick -background white -density 200 "$aqui/../../estaticos/mascota/lluvi-feliz.svg" -resize x800 "$tmp/lluvi.png"
{ cat "$aqui/prompts/$id.txt"; echo "Reference images: the first is an earlier page (keep the same characters, Lluvi, line weight and palette, but draw the NEW scene described). The second is the Lluvi character sheet. Do not add sparkles."; [ -z "$extra" ] || echo "The third image only shows how the adult carer looks."; } > "$tmp/p.txt"
if ~/.claude/skills/sprite-gen/.venv/bin/sprite-gen gen --provider codex --prompt-file "$tmp/p.txt" --ref "$ref" --ref "$tmp/lluvi.png" ${extra:+--ref "$extra"} --keep-session --out "$sal/$id.png" > "$tmp/log" 2>&1; then echo "lista $id"; else echo "FALLÓ $id"; tail -4 "$tmp/log"; exit 1; fi

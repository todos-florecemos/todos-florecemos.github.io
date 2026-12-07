# Todos Florecemos

Sitio de la maestra Pamela Gaytán Macías (Licenciada en Inclusión Educativa, Guadalupe, Zacatecas) para sus alumnos, sus familias y otros maestros.

- Contenido en `contenido/` (YAML). Estilos y JS en `estaticos/`.
- `python3 build.py` genera el sitio en `docs/`. GitHub Pages publica desde `main` → `/docs`.
- Requiere `pip install markdown pyyaml`.
- Para poner la foto: guardarla en `estaticos/` y escribir su nombre en `docente.foto` de `contenido/sitio.yaml`.
- Para abrir una sección: cambiar su `estado` a `listo` en `contenido/sitio.yaml` (y crear su página).
- Privacidad: el sitio nunca guarda nombres reales. Cada alumno es un código y un emoji; los animales de `contenido/contextos.yaml` solo los ve la maestra.

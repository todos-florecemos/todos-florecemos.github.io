# Revisiones de Todos Florecemos

Registro interno de lo que se revisó, cómo y qué falta. Se actualiza cada vez que cambia algo delicado (privacidad, comunicación, señas, salud).

## Hecho con pruebas automáticas (2026-12-28)

| Qué | Cómo | Resultado |
|---|---|---|
| Reglas de Firebase: visitante, alumno o familia, otra cuenta de Google y maestra | `herramientas/firebase/probar_reglas.mjs` en el emulador | 139 casos bien |
| Código cambiado, alumno borrado y clase vencida | el mismo script y `herramientas/revisar/flujos.js` | sin rastro en la base |
| Hermanos en un aparato, aparato sin espacio, modo proyectar (13 páginas), tablero, agenda, filtros | `herramientas/revisar/flujos.js` con alumnos inventados | bien |
| Contraste AA, etiquetas y roles, 320 px con letra muy grande, alto contraste | `herramientas/revisar/accesibilidad.js` en 59 páginas | sin fallas de axe |
| Buscador, compartir, «Sigue donde te quedaste», portadas de material y página no encontrada (2026-12-30) | `herramientas/revisar/flujos.js buscar`; accesibilidad en 61 páginas: normal, alto contraste y letra muy grande a 320 px | bien |
| Los 148 bancos de juegos menos «El camino de Lluvi» (se comprueba al construir), de principio a fin; rondas de Aprende jugando y letras en los tres niveles; «Volver», menú y nombres (2026-12-30) | `herramientas/revisar/flujos.js juegos rondas menus` | bien |
| Código cambiado o de otro alumno, gustos fuera del perfil, proyectar, voz, cuentos y 404 (2026-12-30, revisión con Codex) | `herramientas/revisar/flujos.js privado codigoViejo` | bien |

Las pruebas usan datos inventados. El contenedor de Claude no llega al Firebase real.

## Falta y necesita personas

No marcar como hecho desde el código. Anotar quién revisó, su papel, la fecha y qué se cambió.

| Qué | Quién |
|---|---|
| Señas, glosas y textos de LSM | Persona Sorda usuaria de LSM y, si se puede, intérprete |
| Tablero de comunicación y agenda | Alumnos que usen comunicación aumentativa, su familia y un terapeuta de lenguaje |
| Guías para familias, «Guías rápidas por condición» y Rincón de calma | Especialista de cada tema |
| Aviso de privacidad y plazo para conservar datos | Especialista en protección de datos |
| Uso con lector de pantalla (TalkBack y VoiceOver), solo teclado y pulsador | Personas que los usan a diario |
| Prueba con 3 a 5 alumnos, familias y maestros, con permiso y sin grabar | La maestra |
| Prueba con el Firebase real (PENDIENTES.md, 1b) | Administrador del sitio |

## Falta de contenido

- Subtítulos o descripción en los videos de señas de la maestra. Los videos no tienen sonido; hoy llevan escrita la palabra.
- Descripción en texto de cada esquema de la guía del examen. Hoy el lector de pantalla solo dice que hay un esquema.

## Antes de publicar un cambio

1. `python3 build.py`
2. `python3 -m http.server 8123 -d docs` y, en otra terminal, `node herramientas/revisar/flujos.js` y `node herramientas/revisar/accesibilidad.js <axe.min.js> normal` (también `contraste` y `grande`).
3. Si cambiaron las reglas: `probar_reglas.mjs`, y pegar `reglas.json` en Firebase.
4. Si cambió qué se guarda o quién lo ve: actualizar `contenido/privacidad.md` y su fecha.

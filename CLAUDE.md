# Todos Florecemos: instrucciones para Claude

Sitio estático en GitHub Pages (todos-florecemos.github.io) de la maestra Pamela Gaytán Macías, Licenciada en Inclusión Educativa (Guadalupe, Zacatecas). Lo administra el usuario, no Pamela. Todo en español, pensado primero para el celular, colores pastel y ambiente alegre. Abarca preescolar, primaria y secundaria y cualquier discapacidad.

## Cómo funciona

- `contenido/sitio.yaml`: nombre, lema, aviso, datos de la docente y secciones de la portada (`estado: listo | pronto`).
- `contenido/contextos.yaml`: animales de contexto de vida, animales de gustos y emojis de identidad del alumno.
- `estaticos/`: CSS (`estilos.css`), JS (`sitio.js`: menú y accesibilidad), SVG propios.
- `python3 build.py` genera `docs/`. Hacer commit de fuentes y `docs/` juntos.
- Accesibilidad (botón ♿): tamaño de letra, alto contraste, letra fácil de leer, sin movimiento y lectura en voz alta; se guarda en `localStorage` `tf-ajustes` y un script en el `<head>` aplica las clases. Usar variables CSS (`var(--tarjeta)`, `var(--texto)`, etc.) para que el alto contraste funcione.
- Páginas: portada, Actividades (`actividades.html`), Juegos, Material, Avisos, Familias (+ `familias-<id>.html`), DUA, Conóceme, Aviso de privacidad, Panel (`panel.html`, noindex) y Guía de uso (`guia.html`, noindex).
- Material: `contenido/material.yaml` + PDF en `contenido/material/` (se copian a `docs/material/`). Los PDF propios se hacen en LaTeX (`contenido/plantillas/*.tex`, compilar con xelatex) y se revisan antes de subir.
- Avisos: `contenido/avisos.yaml` (el más reciente arriba; `grupo` = "Todos" o nombre de grupo). El último sale en la portada.
- DUA: `contenido/dua.md` (Markdown con HTML, `markdown="1"`). Familias: `contenido/familias.yaml` (guías y "necesidades"). Cuidado con ": " dentro de listas YAML: entrecomillar.
- Juegos: bancos en `contenido/juegos.yaml` (memorama, trivia, sopa, clasifica, ordena, cuenta, misiones). Cada banco es una actividad con id `<tipo>:<id>`; `gusto` liga con los animales de gustos para "Para ti". Lógica en `estaticos/juegos.js` (sin límite de tiempo, botón 🔊 en cada pregunta, reintentos sin castigo). Progreso local en `tf-progreso` (estrellas, jardín, insignias, racha).
- Actividades: pestañas En clase / Con mi familia / Yo solo / Mi jardín. El alumno entra con código de 6 caracteres (una vez, se guarda en `tf-alumno`) y elige emoji si la maestra no le asignó. Sin Firebase se juega sin código.
- Firebase (`estaticos/nube.js`, SDK en `estaticos/firebase.js` copiado de Raíces y Alas): config en `firebase:` de `sitio.yaml`. Rutas: `perfiles/<C>` (público con código: e, nivel, gus, ajustes {corta, voz}, tareas), `alumnos/<C>` (solo maestra: ctx, gus, nota, obs), `progreso/<C>/<id>` ({a, m, ok, tot, s, t}). Reglas en `herramientas/firebase/reglas.json`, generado por `python3 herramientas/firebase/hacer_reglas.py` (no editar el .json a mano). Dos administradores (la maestra y el administrador del sitio) en `ADMINISTRADORES`; para agregar otro, sumarlo ahí. Reglas nuevas: agrégalas en `REGLAS` dentro de su tema, con las piezas `ADMIN`, `solo_crear()`, `texto()`, `opcional()`, etc. Probar sin Firebase con `?local=1` en panel.html y actividades.html.
- Panel: alumnos, nuevo/editar (contexto por animales, gustos máx. 3, nota, ajustes sugeridos), ficha con evolución (gráfica 8 semanas), tareas, observaciones, tarjeta imprimible con el código, CSV. El nombre del alumno solo se guarda en el dispositivo de la maestra (`tf-nombres`). Calificaciones: pospuesto.
- Lo que falta del usuario está en `PENDIENTES.md`.
- Referencia de código reutilizable (juegos, Firebase, panel docente): repositorio público raices-y-alas/raices-y-alas.github.io.

## Etapas

Etapas 1 a 7 hechas (diciembre de 2026). Pendiente: conectar Firebase, foto y datos de la maestra, calificaciones.

## Reglas

- No usar apodos de la maestra en el sitio ni en el repositorio.

- Nunca guardar nombres reales de alumnos: cada alumno es un código + un emoji (los emojis de identidad no son animales).
- Los animales de contexto y gustos y la nota específica solo los ve la maestra.
- Datos de discapacidad y calificaciones son datos personales sensibles: solo en el panel privado con la cuenta de Google de la maestra.
- Sin fotos con rostros de alumnos ni nombres o logos de escuelas.

## Metas, reporte, generador y pictogramas (2026-12-08)
- Metas: `alumnos/<C>/metas/<k>` = {x, k: actividades|estrellas|tres|familia|manual|tipo:<tipo>, n, t: desde, f?: límite, h?: cumplida a mano}. Se calculan en panel.js (`avanceMeta`).
- Reporte para la familia: panel `#reporte/<C>`, abre ventana imprimible (sin contexto ni observaciones). Usa `window.TF_DOCENTE`.
- Generador: panel `#juegos`, `#juego-nuevo`, `#juego/<id>`. Guarda en `juegos/<id>` (id `m-…`, tipo trivia). Lectura pública en reglas. juegos.js los mezcla en `D.trivia` (caché `tf-juegos-maestra`).
- Pictogramas: `pictos` en misiones (lista paralela a `pasos`) y en avisos ([[emoji, texto]]).

## Tomado de Raíces y Alas (2026-12-08)
- Twemoji (CC BY 4.0): `estaticos/twemoji/` solo con los SVG que usa el sitio. Al agregar emojis nuevos: `npm pack @twemoji/svg`, descomprimir y `python3 herramientas/twemoji/copiar.py <carpeta package>`. build.py pone la lista en `window.TF_TW` y sitio.js cambia los emoji por `<img class="tw">` (también en lo que agregan los juegos, con MutationObserver). `data-sin-tw` lo evita.
- Juegos del día: `juego_del_dia()` en build.py, uno por nivel, cambia cada día (hora de México).
- Glosario de inclusión: `contenido/glosario.yaml` (termino, para: todos|familias|maestros, definicion, ejemplo) → `glosario.html` con buscador (`?q=`) y JSON-LD.
- Verdadero o falso: tipo `vof` en juegos.yaml (frases {f, v, e?, x?}), sin reloj.
- Imagen para compartir: `estaticos/compartir.png` (se rehace con `herramientas/compartir/compartir.html` en Playwright a 1200×630).

## Cuentos, calma, diario y semáforo (2026-12-09)
- Cuentos sociales: `contenido/cuentos.yaml` (paginas {e, t}) → `cuentos.html` + `estaticos/cuentos.js` (una página a la vez, `#cuento/<id>`, imprimir).
- Rincón de calma: `calma.html` + `estaticos/calma.js` (respiraciones globo/flor/cuadrada, sonidos con WebAudio sin archivos, temporizador SVG).
- Diario de logros: `diario.html` + `estaticos/diario.js`, solo en el celular (`tf-diario`), hoja imprimible y copia JSON.
- Clasifica acepta 4.º elemento en items (explicación): muestra la explicación y espera «Siguiente». Semáforos `semaforo-*`.

## Navegación (2026-12-09)
- Portada con 3 puertas: alumnos.html, familias.html, docentes.html. Menú corto (MENU en build.py).
- HUBS define las tarjetas de cada puerta; PADRE dice de qué puerta cuelga cada página (menú marcado + botón «← Volver»). Las páginas familias-* cuelgan de familias. Al crear una sección nueva, agrégala a HUBS y PADRE.

## Buzón y galería (2026-12-09)
- buzon.html + buzon.js: la familia escribe en buzon/<push> {t, tema, m, c} con sesión anónima; solo la maestra lee (panel #buzon, marcar leído/borrar).
- galeria.html + galeria.js: lectura pública de galeria/<id> {txt, nivel, t, w, h}; la imagen va aparte en galeria-img/<id> {d: dataURL jpeg < 700 KB} y se carga al hacer scroll. La maestra sube desde #galeria (se achica a 1000 px y exige dos casillas de permiso).
- El permiso (consentimiento.tex) ya incluye la casilla de galería.

## Manos que hablan (LSM, 2026-12-09)
- contenido/lsm.yaml: 17 unidades (senas con `u` = video de abcsenas.com sacado de los QR del PDF del manual; sin `u` se enlaza la categoría), letras del abecedario, palabras de deletreo y cultura.
- lsm.html (hub, deletreo, abecedario, juegos) y lsm-N.html (señas con «Ya la aprendí», frases en glosa, ¿Qué aprendí?, certificado imprimible). lsm.js guarda en localStorage `tf-lsm` {s, m, fin}; al terminar una unidad suma una flor en tf-progreso y llama TFNube.alumno.registrar({a: "lsm:N"}).
- Seña del día en portada (sena_del_dia). La maestra puede asignar unidades (k "lsm" en TF_ACTIVIDADES; tarjetaSenas en juegos.js).
- Juegos: vof lsm-mitos, trivia lsm-convivir, clasifica lsm-respeto.
- Videos de la maestra (2026-12-21): `v: <nombre>` en una seña de lsm.yaml usa `estaticos/senas/<nombre>.mp4` + `.jpg` (portada del video) en lugar del enlace a ABC Señas; se ve dentro de la tarjeta con «🐢 Más lento» (sitio.js). Unidades 1 y 2 ya tienen 33 y la 3, 13 (2026-12-22; «baño» y «lámpara» también salen en la 12). Convertir los .mov del celular: `ffmpeg -i X.mov -an -vf scale=360:640 -c:v libx264 -crf 27 -pix_fmt yuv420p -movflags +faststart <nombre>.mp4` y un cuadro a 0.3 s para el .jpg. El service worker no guarda los .mp4.
- Para volver a sacar los QR: PyMuPDF + OpenCV, recortando arriba de cada etiqueta de seña (ver historial del commit).

## ¡Leo y escribo! (2026-12-09)
- contenido/leo.yaml: 36 lecciones (vocales, consonantes, trabadas) sacadas del PDF de Pamela; dibujos con emoji, sílabas, palabras, oraciones, nota para la maestra. Juegos del hub: sílabas, ¿cómo empieza?, rimas, vocales con color, forma sílabas (leo.js, voz con speechSynthesis).
- leo.html y leo-<id>.html. Avance en localStorage `tf-leo` {hechas}; «¡Ya me la sé!» suma flor y registra "leo:<id>". Al completar un grupo sale el certificado (certificado.js, dice «Constancia» porque no acredita un nivel, compartido con LSM).
- 6 cuentos del cuaderno como trivias leo-* en juegos.yaml. Hojas del cuaderno partidas en 9 PDF (contenido/material/leo-*.pdf), sin la marca de Xodo.
- La maestra asigna letras desde el panel (k "leo").

## Sin internet y app instalable (2026-12-09, app 2026-12-13)
- build.py genera docs/sw.js desde estaticos/sw-plantilla.js. Precarga las páginas de alumnos, juegos, actividades, calma, cuentos y leo-* con sus JS/CSS versionados, más sin-internet.html. Las demás páginas se guardan al visitarlas. El panel, los PDF y Firebase siempre van en línea.
- App instalable (pedida 2026-12-13): build.py genera docs/manifest.webmanifest (`manifiesto()`, nombre corto «Florecemos», atajos a juegos, actividades, calma y panel). Iconos de Lluvi en estaticos/app/ (se rehacen con `node herramientas/app/iconos.js`). app.html explica cómo instalar en Android, iPhone y computadora. sitio.js muestra el aviso «Instala la app» (se cierra para siempre con ✕, `tf-app-aviso`; no sale en la app, en app.html, en el panel ni al proyectar) y usa beforeinstallprompt. En la app <html> lleva la clase `en-app`. sitio.js registra el SW (no en ?local=1) y muestra un aviso cuando no hay señal. Si un dibujo de Twemoji no está guardado, se usa el emoji del celular.

## Material solo para la maestra (2026-12-09)
- En material.yaml, `privado: true` saca el PDF de la página pública y lo copia a docs/maestra/ (robots.txt lo bloquea). Se ve en el panel, sección "Mi material". Ojo: quien tenga el enlace directo sí lo puede abrir, así que ahí no va nada con datos de alumnos.
- Lo que Pamela sube desde "Mi material" queda en Firebase (privado/ y privado-archivos/); eso sí es solo de ella.
- Formatos privados: entrevista-familia, registro-observacion (horizontal), plan-intervencion. Públicos nuevos: guias-familias, rutina-tareas, cuadernillo-matematicas ("Mis números"). Fuentes en contenido/plantillas/, con xelatex y el paquete twemojis (`\twemoji[height=8mm]{1f34e}`).

## Presentación (2026-12-10)
- Cabecera: logo con letras de colores (`logo()` en build.py, el lector de pantalla lee el nombre normal), botón "Buzón de dudas" y menú en tarjeta blanca con iconos (el emoji es la primera palabra de cada entrada de MENU). En celular el menú se pliega en "☰ Menú".
- Portada (`portada()`, `pagina(..., ancho=True)`): cielo con nubes y arcoíris en CSS, 4 tarjetas de colores sólidos (alumnos, familias, maestros, material), franja "¿Por qué?", bienvenida con foto + últimos 2 avisos, juego y seña del día, banda con paisaje. Sin fotos de niños: cuando llegue la foto de Pamela sale en la bienvenida.
- Pie verde con colinas en todas las páginas. Los colores sólidos de las tarjetas están oscurecidos para que el texto blanco se lea bien.

## Celular y mascota (2026-12-10)
- Hasta 820 px hay otro diseño: fondo crema, barra fija abajo (BARRA en build.py + botón "Más" que abre el mismo #menu como hoja), portada con el saludo de Lluvi y las 4 tarjetas con ojitos (`.tc-ojos`). La cabecera grande, la franja "¿Por qué?", la banda con paisaje y la bienvenida se ocultan en celular. En computadora no cambia nada.
- Mascota: Lluvi, una gotita de agua chibi (ayuda a crecer a las flores, que son los alumnos). `herramientas/mascota.py` genera estaticos/mascota/lluvi-{calma,feliz,alerta,shh,aturdido}.svg, de menos a más ruido. Antes fue "Brote" (descartado por el usuario).
- Guardar silencio (silencio.html + estaticos/silencio.js): micrófono → nivel 0–100 → cara de Lluvi (umbral según "qué tan estricto", 5 niveles). La cara usa un promedio lento para no parpadear. No graba ni envía audio: el analizador no se conecta a las bocinas. Estrellas = minutos en calma/feliz, en localStorage `tf-silencio`. Probar con un getUserMedia falso (oscilador con ganancia) en Playwright.
- Service worker: páginas y archivos sin `?v=` van primero a internet (`cache: "no-cache"`); solo lo que tiene `?v=` y twemoji/ sale de la copia. Así la mascota y las páginas se actualizan solas.
- Modo proyectar (solo desde el panel, vista #proyectar; también `?proyectar=1`, sin enlazar en lo público): clase `proyectando` en <html> desde PRE, guardada en localStorage `tf-proyectar`. Oculta `[data-privado]`, enlaces a panel/diario/buzón y las páginas de PRIVADAS (se ve una cubierta). Todo lo que muestre datos de alumnos o familias debe llevar `data-privado` o entrar en PRIVADAS.
- Lluvi en el sitio (2026-12-12): en los juegos aparece en la retroalimentación (`aviso()` en juegos.js: feliz si acierta, calma si falla); al terminar, riega la flor (`.riego`); en el jardín da un mensaje (`.lluvi-dice`). En calma respira (img dentro de #resp-circulo) y el temporizador es una gota que se vacía (GOTA_TEMPORIZADOR en build.py; calma.js mueve #t-agua). En la portada saluda según la hora del aparato y da la seña del día (script de `sena_del_dia()`).

## Documentos de la maestra (2026-12-16)
- FUNDAMENTOS.md: lo que dicen su tesis (comprensión lectora con TICCAD), su libro «Tecnología que incluye» y sus otros documentos, cómo se refleja en el sitio y la lista de revisión antes de agregar algo. Leerlo antes de crear secciones nuevas.
- apps.html (`contenido/apps.yaml`): apps por necesidad, lo que trae el celular, 8 preguntas para elegir. El libro completo en Material (`tecnologia-que-incluye.pdf`, sin la marca de Xodo).
- leer.html (`contenido/leer.yaml`): niveles literal/inferencial/crítico, 11 actividades con ajuste inclusivo, recomendaciones y rúbrica. Juego `clasifica:niveles-lectura`.
- docentes.yaml `proyectos`: Sembrando salud (huerto ApS), elogios y disciplina, diagnóstico EIA. `boton_juego()` en build.py falla si el id del juego no existe.
- No se publican la tesis, el informe de prácticas ni el catálogo original (datos de personas y escuelas; el catálogo quedó superado por el libro).

## Pictogramas, plan de lectura y reportes (2026-12-16)
- Pictogramas ARASAAC (Sergio Palao, Gobierno de Aragón, CC BY-NC-SA) en estaticos/arasaac/<nombre>.png (200 px). Tercer elemento opcional en los pictos de comunicacion.yaml y vida-diaria.yaml (`[emoji, texto, nombre]`); sin él sale el emoji. `dibujo()` en build.py falla si falta el PNG. Crédito en el pie y en cada página que los usa. arasaac.org está bloqueado en el contenedor: los dibujos salen del repositorio público InteraactionGroup/olpapi-arasaac (índice en francés); lista y script en herramientas/arasaac/ (elegidos a mano, sin letreros en otros idiomas ni euros).
- Agenda del día en comunicacion.html (`agenda:` en comunicacion.yaml, tablero.js, localStorage `tf-agenda`, imprimible).
- Trivias de comprensión `comprende-*`: preguntas con `nv` (literal|inferencial|critico). Con nv no se mezclan (van en orden), muestran la pastilla del escalón, «Volver a leer» y, si no tienen `r`, son de opinión (cualquier respuesta vale). Se listan en leer.html (`juegos_comprension()`).
- Panel, plan de lectura: alumnos/<C>/lectura = {n, h/<push>: {n, t, r?: [6 × 1-3], x?}, hechas/<i>: t}. Datos en window.TF_LEER. No requiere reglas nuevas (alumnos ya es solo de la maestra).
- Reporte: periodo «Este mes» o «El mes pasado», jardín e insignias calculados desde progreso (insigniasHasta, mismas reglas que juegos.js), escalón de lectura, texto para WhatsApp (wa.me sin número) y #reportes para todo un grupo.
## Aprende jugando (2026-12-16)
- Puerta `aprende.html` (en Alumnos y Maestros) con 8 actividades. Todo el código de páginas está en `aprender.py` (build.py solo llama a `aprender.registrar()` y `aprender.paginas()`); al agregar otra actividad, súmala a `ACTIVIDADES` ahí.
- Cada actividad tiene versión preescolar, primaria y secundaria: el reto cambia, no solo los dibujos. Nivel en `tf-nivel` (el mismo de los juegos); `estaticos/aprende.js` (window.AP) da nivel, voz, aviso con Lluvi, sonidos y `finRonda()` (suma flor en `tf-progreso` y registra `<actividad>:<algo>` en la nube). Estilos en `estaticos/aprende.css` (solo esas páginas).
- elige.html (`contenido/elige.yaml`, cuentos con caminos y preguntas literal/inferencial/crítica), trazar.html (canvas: compara el trazo con una máscara de la guía), mates.html (bloques/fichas algebraicas, regletas, tiendita), tiempo.html (reloj arrastrable, calendario con señas de unidad 5 LSM, Mi día), zacatecas.html (`contenido/zacatecas.yaml`; dibujos propios `estaticos/zac-*.svg`; fotos opcionales en `contenido/zacatecas/` con `foto` y `credito`, solo licencia libre), cuerpo.html (figura SVG con órganos para secundaria, emociones, «¿Cómo me siento hoy?» en `tf-sentir` solo local), ciencia.html (`contenido/ciencia.yaml`, registro en `tf-ciencia`, hoja imprimible), musica.html (`contenido/musica.yaml`, letras propias con {señas}; todo el sonido con WebAudio y vibración).
- Cuidado en esos YAML: entrecomillar textos con «?», «,» o «Sí/No» dentro de listas [..] y {..}.

## Sitio más simple: ¿Quién eres?, temas y «Ver más» (2026-12-16)
- HUBS ahora es (emoji, título, color, principales, ver_mas). Principales: 4 a 6 tarjetas; lo demás va plegado en «Ver más». Un tema junta páginas: ("tema", emoji, título, texto, color, [(enlace, emoji, nombre)]). No se quita ninguna página.
- «¿Quién eres?» (sitio.js, `window.TFPerfil`): diálogo con casillas alumno/familia/maestra, se pregunta una vez en la portada (no al proyectar) y se cambia con «¿Quién soy?» en el menú, en el pie y bajo las tarjetas. localStorage `tf-perfil`. Con 1 o 2 marcados, PRE esconde lo que lleva `data-perfil` y no coincide; con las tres (o ninguna) se ve todo. `PERFIL_DE` + `dp()` en build.py marcan menú, barra, pie, tarjetas de portada y botón de buzón.

## Análisis del contexto de la escuela (2026-12-16)
- Formato oficial de inicio de ciclo (Excel de SEDUZAC/SEP sin datos personales, `contenido/material/analisis-contexto-2025-2026.xlsx`, metadatos de autor borrados). Contenido en `contenido/contexto.yaml`: 3 dimensiones, 6 categorías, 30 criterios con sugerencia para el plan (`s`: p, o, m, a, e, r = recursos del sitio), versión corta de 12 frases para familias y textos de la guía.
- `estaticos/contexto.js` (`window.TFContexto`): cuestionario 1-5, semáforo por dimensión (≥4 verde, ≥3 amarillo; no es oficial), barras por categoría, un ciclo contra otro, barreras con «Al plan», diagnóstico con borrador, plan con seguimiento (hecha, nota, fotos, fecha límite y aviso a 14 días), encuestas e «Imprimir todo». Clases de color solo dentro de `.ctx`.
- Panel `#contexto`: guarda en `privado/contexto/<ciclo>` (sin reglas nuevas; «Mi material» ignora esa clave). Fotos de evidencia en `privado-archivos/e…`. Avisos de fecha en la barra y en #alertas.
- Encuestas anónimas: `encuestas-contexto/<id>` {c, p: docentes|familias, a} (lectura pública) y `resp-contexto/<id>/<k>` {r: dígitos, 0 = «No sé», t}. Página `encuesta.html?e=<id>` (noindex). Reglas nuevas en reglas.json.
- Guía pública `contexto.html` (Maestros → Planear para todos): explica, descarga Excel y PDF, y deja contestarlo guardando solo en el aparato (`tf-contexto`). El nombre de la escuela solo vive en `tf-escuela` para la hoja impresa.
- PDF para imprimir: `python3 herramientas/contexto/hacer_tex.py` genera `contenido/plantillas/analisis-contexto.tex` (no editar a mano); compilar con xelatex (ojo: si usas -output-directory, que no haya otra copia del .tex ahí).

## Prepárate para USICAMM (2026-12-16)
- `usicamm.html` (Maestros, tarjeta principal): `contenido/usicamm.yaml` (examen, lecturas de primaria y educación especial con número y páginas de la guía oficial 2025-2026, ideas clave, glosario, 63 reactivos propios {l, p, o[3], r, e}) + `estaticos/usicamm.js`.
- Plan a la medida (examen, días, fecha → calendario, reacomodar, imprimir), filtro de lecturas, simulador con explicación y repaso de falladas. Todo en localStorage `tf-usicamm`.
- «Mi guía en PDF» (data-privado): la maestra guarda su PDF en IndexedDB `tf-usicamm-guia` (nunca se sube), índice de páginas por lectura (preset de la guía de Miss Ilse: solo números de página) y hoja de respuestas con la clave que ella escribe (`tf-miguia`).
- La guía comercial de Miss Ilse PROHÍBE publicarla o copiarla: no subir el PDF, sus resúmenes, reactivos ni su clave al repositorio (es público).
- Cada año revisar la guía oficial nueva de la USICAMM (lecturas y páginas pueden cambiar).
- Panel `#examen` («🎓 Examen USICAMM», `estaticos/examen.js`, window.TFExamen): guías privadas por ciclo con temas para estudiar (marcar «Ya lo estudié», continuar donde se quedó, escuchar), glosario y simulador (simulacro completo sin retro, práctica con explicación, repaso de falladas; se puede pausar). Lista en `privado/usicamm/guias/<id>`, avance en `privado/usicamm/avance/<id>`, contenido (JSON en texto) en `privado-archivos/g-<id>` + copia local `tf-examen-g-<id>`. Sin reglas nuevas.
- Guía nueva: `python3 herramientas/usicamm/guia_a_json.py <pdf> <config.json> <salida.json>` (config = títulos y páginas del índice, como `ilse-primaria-2026-2027.json`), revisar la salida y cargarla en el panel con «Agregar guía». El JSON de salida NUNCA va al repositorio: se deja en la carpeta del proyecto (`todos-florecemos/usicamm-privado/`).

## Guía de estudio USICAMM en línea (2026-12-17)
- Fuente: la guía propia en LaTeX, `contenido/plantillas/guia-usicamm/` (guia-usicamm.tex + `temas/NN-*.tex`, fuentes Bebas Neue y Noto Sans, `descargar-fotos.sh`). Compilar con xelatex dos veces; el PDF va en `contenido/material/guia-usicamm.pdf` (Material).
- `python3 herramientas/guia/tex_a_web.py --figuras` pasa los temas a `contenido/guia-usicamm.json` y cada dibujo TikZ a `estaticos/guia/tNN-K.svg` (K=0 es el ícono de la cabecera). Si un tema usa un comando nuevo, el script falla y dice cuál: agrégalo en `inl()` o `bloques()`.
- `guia.py` hace usicamm-guia.html (índice) y usicamm-NN.html (tema con preguntas interactivas); estilos `estaticos/guia.css`, lógica `estaticos/guia.js` (localStorage `tf-guia` {hechos, puntos, ultimo}). Las 162 preguntas también entran al simulador de usicamm.html (`guia.reactivos()`), y cada lectura enlaza a su tema.
- La guía de Miss Ilse solo se cita por páginas en «Para profundizar»; nunca copiar su contenido.

## Caja de herramientas para maestros (2026-12-18)
- Material abierto para cualquier docente. Todo el código en `apoyo.py` (build.py solo llama a `apoyo.registrar()` y `apoyo.paginas()`): caja.html (puerta, tarjeta principal en Maestros; «Tecnología que incluye» bajó a «Ver más»), ajustes.html, formatos.html, condiciones.html, fechas.html, rubricas.html. JS `estaticos/apoyo.js`, CSS `estaticos/apoyo.css`.
- Contenido: `contenido/ajustes.yaml` (62 ajustes por barrera, etiquetas por condición; botón copiar y «Mi lista» en localStorage `tf-mis-ajustes`, filtro `?c=<condición>`), `condiciones.yaml` (TEA, TDAH, DI, auditiva, visual con fuentes OMS/CDC/AAIDD/LGIPD), `fechas.yaml` (fechas fijas `f` y móviles `r`, orden de ciclo escolar; el JS calcula el día y «Lo que viene»), `rubricas.yaml` (rúbrica DUA interactiva en `tf-rubrica-dua`, rúbricas modelo y de un punto).
- PDF: `python3 herramientas/apoyo/hacer_tex.py` genera banco-ajustes, guias-condiciones, calendario-inclusivo y rubricas-dua .tex en contenido/plantillas/ (no editar a mano; tamaño carta, TeX Gyre Heros, compilan en Overleaf con XeLaTeX).
- Formatos (plan de intervención, registro de observación, entrevista con la familia) ya son públicos y genéricos (sin panel ni animalitos). Sus .tex son autónomos (preámbulo de `herramientas/apoyo/pre-formatos.tex` pegado dentro). Word: `python3 herramientas/apoyo/hacer_docx.py` → contenido/material/*.docx (apoyo.paginas() los copia a docs/material/). Si cambias un formato, cambia el .tex y el script del Word.

## Planeación rápida (2026-12-18)
- `planear.html` (Maestros, tarjeta principal; también enlazada desde Material y DUA). Herramienta pública para cualquier maestro: elige nivel, tema (12), duración (30/45/60/90) y necesidades del grupo (opcional) → sesión con inicio, desarrollo y cierre (tiempos 15/65/20 %), evidencia, juegos del sitio, fichas de Material, páginas del sitio, misión para casa, DUA por tema, ajustes por necesidad (de docentes.yaml) y plan sin internet.
- Contenido en `contenido/planear.yaml` (campo formativo del Plan 2022 por tema; por nivel: proposito, inicio[2], desarrollo, cierre[2], evidencia, juegos, casa, fichas, paginas). `planear.py` valida que existan juegos, fichas públicas y páginas (el build falla si no). Lógica en `estaticos/planear.js`: «Otra idea», Editar (contenteditable), Imprimir (`body.imprime-plan`), Copiar texto y enlace `#p/<nivel>/<tema>/<min>/<nec,nec>`. Solo localStorage `tf-planear`; nada a la nube.

## Perfil, portafolio y expediente (2026-12-18)
- Perfil profesional público en `acerca.html` («Conóceme»): sale de `perfil:` en `contenido/sitio.yaml` (frase, especialidad, formación, cédula, experiencia, cursos, áreas, trabajos, contacto). Lo vacío se ve como «Pronto lo agrego aquí». Lleva JSON-LD Person. No inventar datos de la maestra: los da el usuario.
- Portafolio profesional: panel `#portafolio`, `estaticos/portafolio.js` (window.TFPortafolio). `privado/portafolio/<id>` {x, cat, f, d, r, u[], url, tipo pdf|img, tam, t} y archivo en `privado-archivos/f-<id>` {d: dataURL}. Exige casilla «sin caras ni nombres de alumnos» al subir archivo. Imprime portada + índice + evidencias. «Mi material» ignora la clave portafolio. Sin reglas nuevas.
- Semáforo de seguimiento por alumno: `alumnos/<C>/sem` {v: verde|amarillo|rojo, x?, t} + historial `alumnos/<C>/semh/<push>`. El panel sugiere un color (`semaforoSugerido`: alertas pendientes, días sin actividad, % de aciertos del mes, metas vencidas, dificultades anotadas); la maestra decide.
- Expediente: panel `#expediente/<C>`, hoja imprimible CONFIDENCIAL con contexto, ajustes razonables (y observaciones tipo «ajuste»), semáforo, metas, plan de lectura, observaciones, resumen de actividades y alertas. El nombre solo se escribe para imprimir. No va al modo proyectar ni a WhatsApp.

## Lluvi ayudante, camino y material del agua (2026-12-19)
- Ayudante en Actividades: `estaticos/lluvi-ayuda.js` (window.TFLluvi), solo en actividades.html. Botón con Lluvi abajo a la izquierda (arriba de la barra en celular). Al tocarla: pista, «Léeme», «¿Cómo se juega?», descanso con 3 respiraciones, ánimo, elegir juego. Habla sola muy poco: saludo una vez al día, ofrece pista tras 2 errores seguidos, aviso tras 50 s sin tocar nada, al terminar con menos de 3 estrellas y descanso cada 3 juegos (máx. una vez cada 45 s). Ajustes en `tf-lluvi` {sola, oculta, dia}. En preescolar lee en voz alta lo que dice cuando la tocan.
- juegos.js manda el evento `tf-juego` {e: abre|bien|mal|fin|cierra, tipo, id, s} y expone window.TFJuego (pista, hayPista, abierto, tipo, hablar). Cada juego deja su ayuda en `PISTA` (tacha opción, hace brillar pareja/letra/paso, cuenta contigo, flecha siguiente). Las pistas no quitan estrellas.
- Tipo nuevo `camino` («El camino de Lluvi»): mapas en juegos.yaml (L Lluvi, F flor, R piedra, A árbol, G gota, `max` flechas). Preescolar mueve con cada flecha; primaria y secundaria arman el programa y «¡Vamos!». `revisar_caminos()` en build.py falla si un mapa no tiene solución o el máximo no alcanza. Flechas del teclado funcionan.
- Bancos con `lluvi: true` muestran a Lluvi en la tarjeta y salen en el filtro «💧 Con Lluvi» de juegos.html.
- Material: `cuaderno-lluvi.tex` (8 hojas, preescolar y primaria) y `huella-agua-lluvi.tex` (secundaria) en contenido/plantillas/, con los dibujos en `contenido/plantillas/lluvi/*.pdf` (hechos con rsvg-convert desde estaticos/mascota; `lluvi-colorear.pdf` es la versión sin relleno).

## Control de clase en vivo (2026-12-20)
- Panel `#clase` («🧭 Control de clase», `estaticos/control.js`, window.TFControl): empezar clase por grupo con duración, ver en vivo a cada alumno (en la página indicada, en otra sección, se salió, otra ventana al frente, sin señal, cerró, no ha entrado), «Mandar a todos» o a uno (página, juego `juegos.html#jugar/<id>/clase`, señas, letras o enlace del sitio), «Mantenerlos ahí», «Pedir atención», «Dejarlos libres», +30 min y terminar.
- Firebase: `clase-ir/<C>` {on, h: hasta, u?, ti?, k?: id de orden, f?: mantener, at?: atención} (escribe la maestra, lectura pública por código) y `clase-estado/<C>` {p, ti, v: visible, f: foco, x?: "cambia", t} (escribe el alumno solo si existe clase-ir/<C>; solo la maestra lee). Reglas nuevas en reglas.json.
- Alumno: `estaticos/clase.js` va en todas las páginas (`clase_js()` en build.py, con `window.TF_FB`). Solo actúa con `tf-alumno` y una clase vigente: revisa por REST cada 20 s sin cargar Firebase; en clase carga nube.js, escucha clase-ir con onValue, late cada 20 s y avisa al cambiar visibilidad/foco. Siempre muestra la etiqueta «En clase». Órdenes ya atendidas en `tf-clase-k` y `tf-clase-at`. No corre en el panel ni al proyectar.
- `?local=1` ahora queda en sessionStorage `tf-local` (nube.js y clase.js) para probar el cambio de página; `escuchar()` en nube.js lee localStorage cada segundo en modo local.

## Mi perfil, control parental y tiempo juntos (2026-12-20)
- Código en `hogar.py` (build.py llama a `hogar.registrar()` y `hogar.paginas()`), contenido en `contenido/hogar.yaml`, lógica `estaticos/hogar.js`, estilos `estaticos/hogar.css`. Las tres páginas están en PRIVADAS (no se proyectan).
- perfil.html (Alumnos): nombre solo en el aparato (`tf-mi-nombre`), avatar `tf-avatar` {e, f: fondo, a: accesorio}; los accesorios se ganan con flores (`f` en hogar.yaml). Con código, el emoji es el de perfiles/<C> (se elige una vez). Jardín, insignias, LSM/Leo/Aprende, código y nivel.
- control-parental.html (Familias): nombre del hijo solo en el aparato (`tf-hijos` [{n, c}], varios hijos) + código del alumno. `TFNube.familia.ver(c)` lee perfiles/<C> y progreso/<C>. Regla nueva: `progreso/$c/.read` con el código (no se puede listar). Estado de las últimas 2 semanas (muy_bien, bien, apoyo, pausa, sin_datos; umbrales en `estadoDe()` de hogar.js) con consejos para padres e hijo, barras de 8 semanas, tareas, insignias y últimas actividades.
- Mensaje de la maestra para la familia: panel, ficha del alumno → `perfiles/<C>/fam` {x, t} (`N.panel.mensajeFamilia`). Lo lee quien tenga el código: sin nombres ni diagnóstico.
- tiempo-juntos.html (Familias): 16 frases Nunca/A veces/Seguido en 5 áreas, resultado por área con ideas, historial en `tf-tiempo-juntos` (solo local).

## Juegos de señas (2026-12-22)
- `juegos-senas.html` (9.ª actividad de «Aprende jugando», cuelga de lsm.html): «Adivina la seña» (`#adivina`) y memorama (`#memorama`) con los videos de la maestra. Página en `juegos_senas()` de aprender.py, lógica `estaticos/juegos-senas.js`, estilos `.js-*` en aprende.css.
- Las señas salen solas de lsm.yaml (las que tienen `v`). `contenido/juegos-senas.yaml` pone emoji `e` (preescolar), pista `s` (secundaria), grupos de `parecidas` y `chocan`, y las frases. Una seña nueva sin entrada ahí solo sale en primaria y en las preguntas de palabra de secundaria. El build falla si se nombra un video que no existe.
- Por nivel: preescolar elige entre 3 dibujos y junta señas iguales; primaria elige palabra o video entre parecidas y junta seña con palabra; secundaria suma pistas de uso y frases, y junta seña con pista. Los videos necesitan internet (el service worker no los guarda).

## Clasificar las barreras (BAP) (2026-12-20)
- `barreras.html` en la Caja de herramientas (función `barreras()` en apoyo.py, contenido en `contenido/barreras.yaml`). Basado en Covarrubias Pizarro (2019): culturales (actitudinales, ideológicas), políticas y prácticas (accesibilidad, didácticas); contextos aula, escuela, familia y comunidad; transversal (2+ contextos) o específica.
- Cada barrera lleva `en` (contextos donde se puede marcar) y cada subcategoría `aj` (secciones de ajustes.yaml; el build falla si no existen). Práctica «¿de qué tipo es?» con los casos de `practica:`. Registro solo en localStorage `tf-bap` (el nombre del alumno no se guarda); al imprimir sale el resumen.
- PDF `instrumento-bap.pdf` (en Material): lo genera `herramientas/apoyo/hacer_tex.py` (instrumento-bap.tex). No se publica el PDF del capítulo original, solo se cita.

## Cuentos ilustrados (2026-12-26)
- En `cuentos.yaml` cada página puede llevar `img` (archivo `estaticos/cuentos/<img>.webp`, 1080×720) y `alt` (obligatorio con `img`; el build falla si falta). Sin `img` sale el emoji. El service worker las guarda para usarlas sin internet.
- Las ilustraciones se generan con ChatGPT (Codex): estilo y personajes en `herramientas/cuentos/estilo.txt`, una escena por página en `herramientas/cuentos/prompts/`. Usar siempre como referencia una página ya hecha y a Lluvi (`estaticos/mascota/lluvi-feliz.svg`) para que no cambien los personajes.
- Movimiento solo con CSS (`cuento-entra`, `cuento-acerca`); «Sin movimiento» lo apaga. No usar IA para señas de LSM ni fotos realistas de personas.

## Pulido según la evaluación (2026-12-28)
- REVISIONES.md: qué se probó, qué falta que revisen personas y pasos antes de publicar. No dar por hecho desde el código lo que necesita personas.
- Pruebas: `herramientas/revisar/flujos.js` y `accesibilidad.js` (Playwright), `herramientas/firebase/probar_reglas.mjs` (emulador).
- Códigos: `N.panel.cambiarCodigo(c)` copia alumnos/progreso/alertas/perfiles a un código nuevo y borra el viejo. `N.panel.borrar(c)` borra los seis nodos del alumno; un nodo nuevo por alumno debe agregarse en los dos. En el celular, `a.viejo` = el código ya no existe.
- Varios niños en un aparato: al cambiar de código, las claves de `PERSONALES` (nube.js) se guardan en `tf-guardado-<CÓDIGO>`. Una clave nueva de avance del alumno en localStorage se agrega ahí.
- Clase en vivo: el celular borra su `clase-estado` al terminar y el panel limpia las vencidas al abrir (`limpiarClases`).
- Sin castigos: equivocarse no suena, no hay racha (se cuentan días distintos; la insignia sigue siendo `racha3`). `tf-ajustes.silencio` («Sin efectos de sonido» en ♿) apaga los efectos.
- Aviso de privacidad: fecha fija en `contenido/privacidad.md`; cambiarla solo cuando cambie el texto. Debe coincidir con las reglas.
- Tablero: `urgentes` (siempre a la vista) y `basicas` en comunicacion.yaml; ajustes y palabras propias en `tf-tablero` {cols, oc, fav, mias, voz, vol}. Agenda `tf-agenda`: [actividad | [emoji, texto], hecho, cambio]; `plantillas` usa los nombres de `agenda` (el build falla si no existen). Agregar actividades siempre al final de `agenda`: se guardan por número.
- «¿Quién eres?»: un toque entra; «Soy más de una» conserva las casillas. `ATAJOS` en build.py: tres caminos por perfil en la portada. `ahora_mismo()`: fila de Alumnos.
- Material: filtros nivel + tipo combinados (`data-filtrable="nivel tipo"`). Al cambiar un PDF: `python3 herramientas/material/datos.py`.
- Metas: además `b` (punto de partida), `ap` (apoyos) y `ev/<push>` {v: sin|apoyo|solo, x, t}.
- creditos.html (`contenido/creditos.md`): fuentes y licencias. Se reportan errores en buzon.html#sitio.

## Mejora general: buscador, material con portada y celular más despejado (2026-12-30)
- **Buscador**: `buscar.py` arma `docs/buscar.json` con lo público (páginas, juegos, material, letras, cuentos, señas, guías y glosario) y `estaticos/buscar.js` busca en el aparato: sin acentos, con sinónimos, letras cambiadas y frases («mi hijo no habla»). Sinónimos, palabras de más y sugerencias en `contenido/buscar.yaml`. No guarda ni manda lo que se escribe. La construcción se detiene si un resultado apunta a algo que no existe. Las páginas privadas y con noindex no entran (excepción: buzón, diario, perfil, control parental y tiempo juntos, que sí se ofrecen por su nombre).
- Se abre con la lupa de la cabecera o la tecla `/`; `buscar.html#q=` sirve de enlace (con # para que la palabra no se mande al servidor). `buscar.js` y el índice se bajan hasta que se usan y quedan guardados para usarse sin internet.
- **Material**: portada de cada PDF (`estaticos/miniaturas/`). Al agregar o cambiar un PDF: `python3 herramientas/material/miniaturas.py`. Los de la maestra (`privado: true`) no llevan. Cada material tiene ancla `material.html#m-…`, botón Ver y Compartir.
- **«Sigue donde te quedaste»** (`tf-ultimo`, solo en el aparato): letras, señas y cuentos. No recuerda guías de condiciones ni de familias a propósito: el celular puede ser de varios.
- **Compartir**: `[data-compartir]` en `sitio.js`. No sale en páginas privadas ni en las de alumnos.
- **Letras**: Nunito y Atkinson Hyperlegible (esta para «Letra fácil de leer») van en `estaticos/letras/` con su licencia; no se piden a otro sitio.
- En el celular, buscar y ♿ van en la cabecera; los filtros largos son una fila que se desliza (`.en-fila` o `[data-filtros]`). Las palabras solo se parten con letra enorme.
- `404.html` usa `<base href="/">` porque GitHub Pages la sirve desde cualquier dirección.

## Correcciones de la revisión con Codex (2026-12-30)
- **Código que ya no existe**: al escribir otro se pregunta «¿El jardín de este celular es tuyo?». Solo con «Sí» pasa el jardín (`alumno.entrar(codigo, true)`); si no, cada quien con el suyo.
- **Gustos**: ya no van en `perfiles/<C>`. El panel guarda ahí `rec` (hasta 6 juegos) y limpia los perfiles viejos al abrirse, siempre que los gustos estén en `alumnos/<C>`.
- **Al proyectar** también se esconden cómo se siente, tareas, «Para ti» y el registro de emociones (`data-privado`).
- «Escuchar esta página» no lee lo que está escondido. La página del cuento va en la dirección (`#cuento/medico/4`).
- **Sin internet**: si al actualizar falta una página, un programa o los estilos, el service worker nuevo no se instala y sigue el anterior completo. El buscador marca lo que necesita internet.
- En el buscador la ñ no es n, «letra a» busca la letra y las frases de `sinonimos` cuentan como una palabra. `accesos` son los botones con dibujo.

## Aspecto pintado (2026-12-30)
- **Reemplaza lo dicho en «Presentación» y «Celular y mascota»** sobre logo arcoíris, cielo con nubes, tarjetas de colores sólidos, ojitos y colinas. Idea única: plantas del semidesierto de Zacatecas, cada una a su ritmo. Fondo de papel, colores de gouache y pocas sombras.
- Estilos en `estaticos/visual.css` (se carga después de `estilos.css`; ahí se cambian los colores y las letras). Títulos en Grandstander, texto en Andika.
- Pinturas en `estaticos/visual/`, hechas con Codex: `herramientas/visual/estilo.txt` y `prompts/` (qué se pide), `generar.sh` (las hace, con una ya hecha como referencia) y `preparar.py` (las recorta y las pasa a webp). Los originales no van al repositorio.
- En `build.py`: `OBJETO` (dibujo de cada tarjeta), `OBJETO_CABEZA`, `ESCENA_ANCHA` y `ESCENA_LADO` (encabezado según el título). Una página nueva sin dibujo asignado recibe una planta. Iconos del menú: `ICONO_MENU` y `estaticos/iconos/` (Phosphor).
- Los emojis se quedan en juegos, tableros y botones de alumnos porque sirven de pictograma; los títulos (`h2`) ya no empiezan con emoji.
- No pintar manos haciendo señas con IA, ni a la maestra, ni alumnos reales. Las pinturas se declaran en `creditos.md` y en el pie.
- Con letra enorme, letra fácil o alto contraste el texto va debajo de la pintura, nunca encima.

## Menús y juegos parejos (2026-12-30)
- **`estaticos/jardin.js` (window.TFJardin)** es lo que comparten todos los juegos: progreso, insignias, estrellas, nivel (`tf-nivel`) y la tarjeta de «¡Terminaste!». Un juego nuevo usa `anotar()` y `tarjetaFin()`; no escribe `tf-progreso` por su cuenta. `scripts_nube()` lo carga solo. Las reglas de insignias siguen repetidas en panel.js y hogar.js porque ahí se calculan desde la nube: si cambia una, cambiar las tres.
- **Avance**: ningún juego sigue ni termina solo. Siempre «Siguiente →» y «Terminar 🌷» (`botonSigue()` en juegos.js, `AP.sigue(r, ultimo, fn)` en Aprende jugando). Al fallar se intenta otra vez, también en Verdadero o falso. Los tres memoramas califican igual (`totalMemorama`).
- **Una partida, una flor**: en juegos.js cada partida tiene su número (`partida`); lo que quede pendiente de otra no cuenta. Letras y unidades de señas dan su flor una sola vez (`anotarUnaVez`).
- **Nivel**: uno solo para todo el sitio. El que pone la maestra se aplica al entrar o cuando ella lo cambia (`a.nv` en `tf-alumno`); después el alumno puede elegir otro. Los bancos `todos` se juegan con la dificultad del nivel elegido (`nivelDe`).
- **juegos.yaml**: cada banco lleva `emoji` propio y un título que no se repita en su tipo (`revisar_juegos()` detiene la construcción si no). `clasifica` acepta `pregunta`. En las sopas las palabras van con acento: la lista los muestra y la cuadrícula no. Un paso puede usar un dibujo de `estaticos/dibujos/` cuando no hay emoji. `planear.py` no deja poner un juego de otro nivel.
- **Volver y menú**: una página puede estar en varias puertas (`puertas_de()`), y `TF_puerta` en build.py lleva «← Volver» y la marca del menú a la de donde se vino (sessionStorage `tf-puerta` y `tf-seccion`). Sin puerta visitada manda el perfil y luego `PADRE`. `OTRO_PADRE` es para lo que cuelga de dos secciones (Juegos de señas).
- **Un nombre por página**: el de la tarjeta, el menú y el título es el mismo (Hablo con dibujos, Cuentos sociales, Rincón de calma, Conóceme, Instalar app, Juegos de Zacatecas). La prueba `menus` lo revisa.
- Pruebas nuevas en `flujos.js`: `juegos` (todos los bancos de principio a fin), `rondas` (Aprende jugando y letras) y `menus`.

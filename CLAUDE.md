# Todos Florecemos: instrucciones para Claude

Sitio estático en GitHub Pages (todos-florecemos.github.io) de la maestra Pamela Gaytán Macías, Licenciada en Inclusión Educativa (Guadalupe, Zacatecas). Lo administra el usuario, no Pamela. Todo en español, pensado primero para el celular, colores pastel y ambiente alegre. Abarca preescolar, primaria y secundaria y cualquier discapacidad.

## Cómo funciona

- `contenido/sitio.yaml`: nombre, lema, aviso, datos de la docente y secciones de la portada (`estado: listo | pronto`).
- `contenido/contextos.yaml`: animales de contexto de vida, animales de gustos y emojis de identidad del alumno.
- `estaticos/`: CSS (`estilos.css`), JS (`sitio.js`: menú y accesibilidad), SVG propios.
- `python3 build.py` genera `docs/`. Hacer commit de fuentes y `docs/` juntos.
- Accesibilidad (botón ♿): tamaño de letra, alto contraste, letra fácil de leer, sin movimiento y lectura en voz alta; se guarda en `localStorage` `tf-ajustes` y un script en el `<head>` aplica las clases. Usar variables CSS (`var(--tarjeta)`, `var(--texto)`, etc.) para que el alto contraste funcione.
- Referencia de código reutilizable (juegos, Firebase, panel docente): repositorio público raices-y-alas/raices-y-alas.github.io.

## Etapas

1. Base (hecha). 2. Material, avisos y DUA. 3. Familias. 4. Contextos por animal. 5. Actividades gamificadas. 6. Control docente (calificaciones después). 7. Aviso de privacidad, consentimiento, pruebas y guía.

## Reglas

- No usar apodos de la maestra en el sitio ni en el repositorio.

- Nunca guardar nombres reales de alumnos: cada alumno es un código + un emoji (los emojis de identidad no son animales).
- Los animales de contexto y gustos y la nota específica solo los ve la maestra.
- Datos de discapacidad y calificaciones son datos personales sensibles: solo en el panel privado con la cuenta de Google de la maestra.
- Sin fotos con rostros de alumnos ni nombres o logos de escuelas.

# Fundamentos del sitio

Por qué Todos Florecemos está hecho como está, y qué revisar antes de agregar algo nuevo. Sale del
trabajo de la maestra Pamela Gaytán Macías: su tesis de licenciatura (2026), su libro *Tecnología que
incluye* (2026), su catálogo de herramientas digitales, su informe de prácticas y una actividad sobre
disciplina y elogios. También de la guía de la SEP para los Ejercicios Integradores del Aprendizaje.

Los documentos completos no están en este repositorio (el repositorio es público y la tesis y el informe
traen datos de personas y escuelas). Aquí va solo lo que sirve para tomar decisiones.

## Lo que encontró la tesis

*Las TICCAD como estrategia inclusiva para favorecer la comprensión lectora en alumnos de segundo grado
de secundaria* (investigación-acción, modelo de Kemmis, tres ciclos).

- La comprensión lectora se trabaja por niveles: literal → inferencial → crítico (Strang, Jenkinson,
  Smith; Solé; Cassany). El orden importa: primero dominar el dato explícito.
- Lo que más movió al grupo fue el interés: música que conocen, temas que ellos propusieron, noticias
  de las que ya hablaban y herramientas que usan a diario (Canva, Instagram, IA para hacer canciones y
  pódcasts).
- Dejar que respondan en otros formatos (audio, video, meme, dibujo) permitió participar a quienes
  tienen problemas para escribir. Es el principio de acción y expresión del DUA.
- Los juegos con competencia («lectura robada») enganchan, pero frustran a los lectores lentos si no
  hay reglas de turno. Hace falta regular la participación.
- Resultado: de 8 alumnos que dejaban la hoja en blanco al inicio, quedaron 3 en «requiere apoyo».
- Ayudar de más también es barrera: si siempre se da todo resuelto o textos muy fáciles, los alumnos
  dejan de esforzarse. Subir la dificultad poco a poco.
- Recomendaciones: plan B impreso cuando se usa internet, revisar recursos antes, bancas en
  herradura, acompañar mesa por mesa, evaluar de forma individual y en confianza, permiso firmado
  antes de publicar trabajos.

## Lo que dice el libro *Tecnología que incluye*

- Primero lo que ya trae el celular (TalkBack, VoiceOver, subtítulos, control por voz, límites de
  tiempo). Muchas veces no hace falta descargar nada.
- Ocho preguntas antes de recomendar una app: lengua, costo real, anuncios, edad, datos que pide,
  si funciona sin internet, si sigue actualizada y si lo que promete está comprobado.
- Las apps se usan acompañadas, con propósito y por poco tiempo. OMS: nada de pantalla sedentaria
  antes de los 2 años y máximo una hora de 2 a 4 años.
- Señas de otros países no sirven para enseñar LSM. Chatbots de «salud mental» y juegos de
  «entrenamiento cerebral» no se recomiendan para alumnos.
- Ninguna app sustituye a la maestra que observa, a la familia que acompaña y al equipo que trabaja junto.

## Cómo se ve eso en el sitio

| Hallazgo | Dónde está en el sitio |
|---|---|
| Niveles de lectura y actividades de la tesis | `leer.html` (`contenido/leer.yaml`), juego `clasifica:niveles-lectura`, trivias `comprende-*` con preguntas en los tres escalones, plan de lectura por alumno en el panel, ¡Leo y escribo! |
| Varias formas de responder | Juegos con voz 🔊, tablero de comunicación con pictogramas ARASAAC, agenda del día, galería con permiso, buzón |
| Sin presión ni castigo | Juegos sin reloj, reintentos sin castigo, Lluvi calma cuando fallan |
| Partir de sus gustos | Animales de gustos en el panel y «Para ti» en actividades |
| Plan B sin internet | Service worker, fichas en PDF para imprimir |
| Permiso antes de publicar | `consentimiento.tex`, galería que exige dos casillas |
| Apps revisadas y lo que trae el celular | `apps.html` (`contenido/apps.yaml`) y el libro en Material |
| Proyecto comunitario (huerto, ApS) | Maestros → «Sembrando salud», juegos `ordena:huerto`, `ordena:semilla`, `trivia:plantas` |
| Elogio concreto e inmediato | Retroalimentación de los juegos, estrellas, jardín e insignias |
| Mismo tema, reto distinto por nivel | Aprende jugando (`aprende.html`): preescolar, primaria y secundaria en cada actividad; cuentos para elegir con preguntas por nivel de lectura |
| Diagnóstico para planear, no para calificar | Maestros → «Diagnóstico EIA sin barreras», metas y evolución en el panel, análisis del contexto de la escuela (`contexto.html` y panel `#contexto`) con plan y seguimiento |

## Antes de agregar algo nuevo

1. ¿Puede usarlo un alumno que no lee, que no oye, que no ve bien o que se mueve con dificultad? Si
   no, ¿qué alternativa tiene?
2. ¿Hay al menos dos formas de responder o de participar?
3. ¿Funciona sin internet o tiene versión para imprimir?
4. ¿Sale de algo que le interesa al alumno?
5. ¿El error se trata con calma y deja intentar otra vez?
6. ¿Pide datos personales? Si sí, solo en el panel privado.
7. Si recomienda una app o una página externa, ¿pasa las ocho preguntas del libro?

## Ideas pendientes que salen de estos documentos

- Ficha imprimible con la rúbrica de lectura en voz alta (6 aspectos, escala de 1 a 3).
- Ficha imprimible para evaluar una app y recado para la familia (capítulos 3 y 14 del libro).
- Banco de juegos «¿Qué tipo de pregunta es?» por nivel (primaria con dibujos).

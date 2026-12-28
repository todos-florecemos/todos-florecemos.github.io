# Pendientes de Todos Florecemos

## 0. Reglas nuevas de Firebase (2026-12-28)

Copia otra vez **todo** `herramientas/firebase/reglas.json` en **Realtime Database → Reglas** y publica. Impiden que un celular siga avisando dónde está cuando la clase ya se acabó o cuando su código ya no existe. Estas reglas ya incluyen todas las anteriores (1a, 1a-bis, 1a-ter y 1a-quater): basta con pegarlas una vez.

## 0b. Lo que necesita personas

La lista está en `REVISIONES.md`: revisión de LSM, pruebas con alumnos y familias, y especialista en privacidad.

## 1. Conectar Firebase (para los códigos de alumno y el panel de la maestra)

Sin esto el sitio funciona, pero los alumnos juegan sin código y el panel no abre. Es gratis (plan Spark).

1. Entra a https://console.firebase.google.com con la cuenta de Google que administrará el sitio y crea un proyecto llamado `todos-florecemos`. Analytics no hace falta.
2. **Realtime Database** → Crear base de datos → ubicación `us-central1` → empezar en **modo bloqueado**.
3. **Authentication** → Comenzar → en "Método de acceso" activa **Anónimo** y **Google**.
4. **Authentication → Configuración → Dominios autorizados** → agrega `todos-florecemos.github.io`.
5. **Configuración del proyecto** (engrane) → "Tus apps" → ícono web `</>` → registra la app → copia el bloque `firebaseConfig` y pásaselo a Claude. Va en `firebase:` de `contenido/sitio.yaml`. No es secreto.
6. Cuando esté publicado, Pamela entra a `panel.html` con su Google. Le saldrá "Esta cuenta no tiene permiso" (es normal la primera vez).
7. ✅ **Authentication → Usuarios** → copia el **UID** de la cuenta de Pamela y pásaselo a Claude.
8. ✅ El UID ya está en `herramientas/firebase/reglas.json`. Hecho (2026-12-08): copiado ese archivo completo en **Realtime Database → Reglas** y publicar.

## 1a. Reglas nuevas para las encuestas del análisis del contexto (2026-12-16)

Copia otra vez **todo** `herramientas/firebase/reglas.json` en **Realtime Database → Reglas** y publica. Agrega `encuestas-contexto` y `resp-contexto`. Sin esto el cuestionario, el plan y las fotos sí funcionan, pero no se pueden crear encuestas para colegas y familias.

## 1a-bis. Reglas nuevas para el control de clase (2026-12-20)

Copia otra vez **todo** `herramientas/firebase/reglas.json` en **Realtime Database → Reglas** y publica. Agrega `clase-ir` y `clase-estado`. Sin esto el «🧭 Control de clase» del panel no abre.

## 1a-ter. Reglas nuevas para «Control parental» (2026-12-20)

Copia otra vez **todo** `herramientas/firebase/reglas.json` en **Realtime Database → Reglas** y publica. Ahora la familia puede leer el avance (`progreso/<código>`) si sabe el código del alumno. Sin esto, «Control parental» dice que no pudo traer el avance.

## 1a-quater. Reglas ordenadas (2026-12-20)

Las reglas se reordenaron por tema y ahora salen de `herramientas/firebase/hacer_reglas.py`. Permiten y niegan exactamente lo mismo que antes. Si ya pegaste las de «Control parental», pegarlas otra vez es opcional (solo cambia el orden).

## 1b. Prueba de punta a punta en el celular (10 minutos)

Ya se probó completa en modo demostración (`?local=1`). Falta hacerla con Firebase real, porque desde el servidor de Claude no se llega a Firebase. Usa dos aparatos: la computadora (maestra) y un celular (alumno).

1. Computadora: entra a `todos-florecemos.github.io/panel.html` con tu Google. Debe salir la lista de alumnos (aunque esté vacía), no «Esta cuenta no tiene permiso».
2. Toca **➕ Nuevo alumno**, ponle grupo «Prueba» y nivel primaria, y toca **Crear alumno**. Anota el código.
3. En la ficha, en **📖 Plan de lectura**, toca **Literal** y **Guardar**. En «Juegos de los tres escalones» toca **Asignar** en «el huerto de la escuela».
4. Celular (en una ventana de incógnito): entra a `todos-florecemos.github.io/actividades.html`, escribe el código y elige un emoji. Arriba debe salir la tarea del huerto.
5. Juega la tarea hasta el final.
6. Computadora: recarga el panel y abre al alumno. En **🕑 Últimas actividades** debe salir el juego con su hora, y en **📌 Tareas** la tarea con ✅.
7. Toca **📄 Reporte para la familia** → **Ver e imprimir** (debe salir su flor y la insignia «Primera flor») y prueba **📲 Mandar por WhatsApp**.
8. Si todo salió, borra al alumno de prueba (dos toques en **🗑️ Borrar alumno**).

Si algo falla, manda a Claude el número del paso y una captura.

## 1c. Cargar la guía de Miss Ilse en el panel (una sola vez, 2 minutos)

1. Descarga de la carpeta del proyecto el archivo `todos-florecemos/usicamm-privado/guia-ilse-primaria-2026-2027.json`.
2. Entra al panel con tu cuenta o la de Pamela → «🎓 Examen USICAMM» → «Elegir archivo de guía» y elige ese archivo.
3. Listo: queda en la nube privada y la ven las dos cuentas del panel. No subas ese archivo al repositorio.

## 2. Datos de la maestra (al final)

- Foto: guardarla en `estaticos/` y poner el nombre en `docente.foto` de `contenido/sitio.yaml`.
- Revisar el saludo y la presentación en `contenido/sitio.yaml`.
- Correo de contacto para el aviso de privacidad: `contacto` en `contenido/sitio.yaml`.
- Perfil profesional (página «Conóceme»): ya tiene formación, experiencia y cursos del CV. Foto puesta (la del CV). El correo no se publica (decisión del usuario). Falta saber si ya tiene título y cédula.

## 3. Fotos de Zacatecas (opcional)

- El memorama y el rompecabezas de Zacatecas usan dibujos propios. Para usar fotos: mándaselas a Claude (propias o de Wikimedia Commons con licencia libre) y van en `contenido/zacatecas/` con su crédito en `contenido/zacatecas.yaml`.

## 4. Más adelante

- Calificaciones en el panel (pospuesto).
- Más material en PDF y más bancos de juegos (`contenido/juegos.yaml`).

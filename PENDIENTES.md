# Pendientes de Todos Florecemos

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

## 2. Datos de la maestra (al final)

- Foto: guardarla en `estaticos/` y poner el nombre en `docente.foto` de `contenido/sitio.yaml`.
- Revisar el saludo y la presentación en `contenido/sitio.yaml`.
- Correo de contacto para el aviso de privacidad: `contacto` en `contenido/sitio.yaml`.

## 3. Fotos de Zacatecas (opcional)

- El memorama y el rompecabezas de Zacatecas usan dibujos propios. Para usar fotos: mándaselas a Claude (propias o de Wikimedia Commons con licencia libre) y van en `contenido/zacatecas/` con su crédito en `contenido/zacatecas.yaml`.

## 4. Más adelante

- Calificaciones en el panel (pospuesto).
- Más material en PDF y más bancos de juegos (`contenido/juegos.yaml`).

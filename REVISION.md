GPS ON REAL TIME — revisión inicial

Esta carpeta es una copia de trabajo; no modifica los archivos originales que enviaste.

Estructura:
- index.html: página principal y estilos originales de la versión modular.
- js/: config.js, state.js, views.js y main.js.
- sw.js: Service Worker con el error de activación corregido.
- firestore.rules: reglas recibidas, conservadas sin cambios.

Cambios incorporados en esta copia:
1. Se recuperaron editar empresa, inventario de empresa (imprimir/Excel), exportar todo a Excel, respaldo JSON y restauración JSON.
2. Se recuperó el cambio de contraseña de la propia cuenta.
3. Las altas y cambios de perfil de usuario se conectan con Firestore; los roles asignables se limitan a roles inferiores al del usuario actual.
4. Se añadió la opción de instalación PWA y registro del Service Worker.
5. Se corrigió el encadenamiento de waitUntil() en sw.js.

Pendientes antes de usar datos reales:
- Las reglas Firestore recibidas NO hacen cumplir scopeWh en el servidor. El filtro por almacén en la interfaz no es una barrera de seguridad. No uses esta versión con usuarios que deban estar aislados por almacén hasta definir y probar reglas por colección/documento.
- El botón “Eliminar perfil” elimina el documento users/{uid}, pero no elimina el usuario de Firebase Authentication; no equivale a revocar definitivamente su cuenta.
- El flujo de primer propietario puede tener una carrera si dos personas crean cuenta al mismo tiempo.
- No se recibió manifest.json ni iconos, aunque el index los referencia. Esta copia no inventa ni reemplaza esos recursos.
- No se ha probado la aplicación en un navegador conectado a tu proyecto Firebase. Las comprobaciones realizadas son estáticas (sintaxis JavaScript y estructura de archivos).

Para abrirla localmente hace falta servir la carpeta mediante un servidor local; abrir index.html directamente puede impedir Firebase/Service Worker.

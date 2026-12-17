# RentAdmin — frontend Angular

Requiere Node.js compatible con Angular 21 (22.12+ dentro de 22.x o 24.x recomendado), npm y el backend RentAdmin activo en `http://localhost:8080`.

1. Desde esta carpeta, `npm.cmd install` y `npm.cmd start` (Windows PowerShell).
2. Abrir `http://localhost:4200`. Usar admin y la contraseña de ADMIN_PASSWORD configurada en el backend.
3. Los datos se leen directamente de MySQL mediante el backend; no hay datos simulados. No registrar datos personales reales para la demostración.
4. Para compilar: `npm.cmd run build`.

API: POST /api/auth/login, GET /api/dashboard, GET/POST/PUT/DELETE para locales, inquilinos, contratos y pagos. Token Bearer almacenado en sessionStorage. Al cerrar sesión se elimina el token del navegador. La autorización y validación de negocio pertenecen al backend. Los contratos cerrados no se editan; los errores del servidor se muestran en pantalla.

No se incluyen contraseñas, node_modules ni artefactos compilados. El código está preparado para el contrato de API descrito; ejecutar compilación y pruebas contra el backend local antes de entregar.

## Versión 2.0 (actualización)
- Login: botón Ver/Ocultar contraseña; no modifica el mecanismo de autenticación.
- Panel: ingresos efectivamente pagados en los últimos seis meses, distribución de ocupación, porcentaje de mensualidades cobradas por cantidad, próximos pagos y contratos activos. Las métricas provienen de los endpoints existentes; meses sin registros muestran cero.
- Filtros por estado y búsqueda de registros.
- Inquilinos y contratos: botón PDF por fila y acceso directo tras guardar. Los PDF se generan localmente, sin nuevas dependencias ni nuevos endpoints. El contrato es una simulación académica sin validez como contrato firmado; no inventa los datos del arrendador.
- Para actualizar una instalación existente: detener `npm.cmd start` con Ctrl+C, copiar `src/app/app.component.ts`, `src/app/app.component.html`, `src/app/pdf.ts` y `src/styles.css` sobre las rutas equivalentes del frontend existente. Conservar `node_modules` y `package-lock.json`. Ejecutar `npm.cmd start` y comprobar login, gráficos, CRUD y PDF. No cambiar backend ni base de datos.

## Versión 3.0 — rediseño visual
- Identidad arquitectónica original: marca lineal de edificios, tipografía editorial, paleta marfil y terracota, navegación horizontal, inicio de sesión con ilustración vectorial, panel financiero reordenado, tablas y formularios renovados.
- Se conservan los endpoints, la autenticación JWT, el almacenamiento en MySQL, los cuatro CRUD, los filtros, las reglas de negocio y la descarga de PDF de la versión 2.0. Los PDF conservan su contenido y adoptan la nueva paleta.
- Actualización de una instalación V2: detener Angular con Ctrl+C y reemplazar la carpeta `src` completa con la de este proyecto. Conservar las dependencias instaladas. Si se extrae como proyecto nuevo, ejecutar `npm.cmd install` y luego `npm.cmd start`. El backend no requiere cambios.

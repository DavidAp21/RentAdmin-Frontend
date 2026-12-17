# RentAdmin — frontend Angular

Requiere Node.js compatible con Angular 21 (22.12+ dentro de 22.x o 24.x recomendado), npm y el backend RentAdmin activo en `http://localhost:8080`.

1. Desde esta carpeta, `npm.cmd install` y `npm.cmd start` (Windows PowerShell).
2. Abrir `http://localhost:4200`. Usar admin y la contraseña de ADMIN_PASSWORD configurada en el backend.
3. Los datos se leen directamente de MySQL mediante el backend; no hay datos simulados. No registrar datos personales reales para la demostración.
4. Para compilar: `npm.cmd run build`.

API: POST /api/auth/login, GET /api/dashboard, GET/POST/PUT/DELETE para locales, inquilinos, contratos y pagos. Token Bearer almacenado en sessionStorage. Al cerrar sesión se elimina el token del navegador. La autorización y validación de negocio pertenecen al backend. Los contratos cerrados no se editan; los errores del servidor se muestran en pantalla.

No se incluyen contraseñas, node_modules ni artefactos compilados. El código está preparado para el contrato de API descrito; ejecutar compilación y pruebas contra el backend local antes de entregar.


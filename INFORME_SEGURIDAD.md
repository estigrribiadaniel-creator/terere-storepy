# Informe de cambios de seguridad — TERERÉ STORE

## Cambios añadidos en el paquete
- Inicio de sesión delegado a Supabase Auth; el HTML no almacena contraseñas ni hashes propios. Supabase Auth almacena hashes bcrypt con sal aleatoria.
- Sesión de cliente guardada en `sessionStorage` y flujo PKCE; esto reduce persistencia frente a `localStorage`, pero no es cookie HttpOnly.
- Mensajes de error de login genéricos para no revelar detalles de la cuenta.
- Validación adicional en el pedido, límite de tamaño del cuerpo, origen permitido y control de pedidos repetidos.
- El servidor/SQL calcula el total desde precios almacenados en la base de datos; no confía en el precio del carrito.
- Bucket de imágenes con máximo 2 MiB, JPG/PNG/WebP, y escritura/borrado restringidos al administrador autenticado.
- RLS en las cinco tablas de negocio y políticas para Storage.
- Cabeceras CSP, HSTS, anti-iframe, MIME sniffing, referrer y permissions policy en `_headers` para alojamientos compatibles.
- SDK fijado a versión exacta y `.gitignore` reforzado.
- Pruebas SQL ampliadas.

## Comprobaciones locales realizadas
- `node --check app.js`: correcto.
- HTML parseado: correcto, sin IDs duplicados.
- Referencias a scripts: SDK exacto 2.120.1 y archivos locales.
- Escaneo de patrones de claves privadas: no se encontraron claves reales en el paquete entregado. Los textos `service_role` y `sb_secret` aparecen únicamente como instrucciones/roles o marcadores, no como valores secretos.
- No se pudo ejecutar la Edge Function contra Supabase ni probar RLS real porque todavía no hay proyecto configurado.

## Pendiente de tu configuración / límites de la arquitectura
- Desactivar altas públicas, configurar rate limit de Auth, CAPTCHA, MFA y límites de sesión en el Dashboard.
- Desplegar la migración SQL y Edge Function, y ejecutar pruebas manuales contra el proyecto real.
- GitHub Pages no aplica `_headers`; para cabeceras completas hay que usar Cloudflare Pages/Netlify o proxy compatible.
- Para cookies `HttpOnly; Secure; SameSite` hace falta un backend/BFF o app SSR. Un HTML/SPA no puede proteger sus tokens con HttpOnly.
- No se integró pasarela de pagos. Solo se registra pedido con total validado y se abre WhatsApp.
- El historial remoto de GitHub no está incluido en el ZIP; no se puede afirmar que nunca se haya filtrado un secreto en commits anteriores. Si se publicó una clave privada, revócala y genera otra.

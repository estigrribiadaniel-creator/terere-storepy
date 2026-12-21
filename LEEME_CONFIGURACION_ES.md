# TERERÉ STORE — configuración segura de Supabase

Esta carpeta es una plantilla de tienda. No está conectada hasta que completes la configuración de tu propio proyecto. No compartas contraseñas, tokens, claves secretas ni capturas que los muestren. Pide a un adulto de confianza que te acompañe al administrar las cuentas y los pedidos.

## Incluido en esta versión
- Diseño original y funciones de búsqueda, favoritos, detalles, carrito y modo oscuro.
- Supabase Auth para el acceso de administración; las contraseñas las guarda y procesa Supabase Auth, nunca el HTML.
- Sesión limitada a la pestaña del navegador (`sessionStorage`) y flujo PKCE. Esto NO equivale a una cookie HttpOnly.
- Tablas con RLS y permisos: visitantes leen solo productos activos; solo admin administra productos y consulta pedidos.
- Edge Function valida el pedido y PostgreSQL vuelve a validar cantidades, disponibilidad, stock y precios desde la base de datos.
- Límite inicial de 5 pedidos por IP anonimizada por hora en la base de datos.
- Bucket `product-images` con límite de 2 MiB y MIME JPG, PNG y WebP; escritura/borrado solo por admin autenticado, bajo su carpeta UUID.
- Validación de campos, control de origen exacto en la función, respuestas genéricas y cabeceras para alojamiento compatible.
- SDK de Supabase fijado a una versión exacta en CDN y en Edge Function.

## 1. Crear Supabase
1. Crea un proyecto en https://supabase.com/dashboard.
2. En SQL Editor, ejecuta TODO `supabase/migrations/001_secure_store.sql`.
3. Comprueba que las cinco tablas muestran `rls_enabled = true` y que existe el bucket `product-images` con límite 2 MiB.

## 2. Crear el administrador
1. En Authentication → Users, crea tu usuario administrador manualmente.
2. Copia su UUID y ejecuta en SQL Editor (sustituye solo el marcador):

```sql
insert into public.user_roles(user_id, role)
values ('UUID_DEL_USUARIO_ADMIN', 'admin');
```

3. En Authentication → Settings, desactiva los registros públicos (`Allow new users to sign up` / `Enable signups`). Confirma el correo del administrador. Activa CAPTCHA (Turnstile o hCaptcha) si lo habilitas en tu configuración de Auth.
4. En Authentication → Rate Limits, revisa el límite de sign-in/sign-up. Supabase aplica por defecto 30 solicitudes por 5 minutos por IP y permite personalizarlo; para un único administrador, puedes bajarlo a 10 por 5 minutos. Activa CAPTCHA (Turnstile/hCaptcha) si está disponible.
5. En Authentication → Sessions, configura tiempo máximo de sesión (por ejemplo, 8 horas), inactividad (por ejemplo, 30 minutos) y una sola sesión activa si tu plan lo permite. La limitación avanzada de sesiones puede requerir Pro.
6. Habilita MFA/TOTP para el administrador si tu plan lo permite. Configura longitud mínima de contraseña de 12 caracteres y protección contra contraseñas filtradas si está disponible (esta última función requiere Pro o superior).
7. Usa una contraseña única y larga; no la reutilices en otros sitios.

> La configuración de límites en `supabase/config.toml` es para el stack local. En un proyecto alojado debes ajustar los límites desde el Dashboard de Supabase.

## 3. Configurar el navegador (solo clave pública)
1. En Project Settings → API Keys, copia Project URL y la Publishable key (o la antigua anon key).
2. Edita `supabase-config.js` y reemplaza los marcadores.
3. Solo la Publishable/anon key puede ir en el navegador y GitHub. NUNCA pongas `service_role`, `sb_secret_...`, contraseña de base de datos, token personal ni `RATE_LIMIT_SALT` en HTML, JavaScript o Git.

## 4. Configurar y desplegar la función de pedidos
Desde un ordenador confiable con Supabase CLI:

```bash
supabase login
supabase link --project-ref TU_PROJECT_REF
supabase secrets set SUPABASE_URL=https://TU_PROJECT_REF.supabase.co
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=TU_CLAVE_PRIVADA_DEL_SERVIDOR
supabase secrets set RATE_LIMIT_SALT=CADENA_ALEATORIA_LARGA_Y_PRIVADA
supabase secrets set ALLOWED_ORIGIN=https://TU_USUARIO.github.io
supabase functions deploy place-order
```

- Los secretos se escriben directamente en el almacén de secretos de Supabase CLI/Dashboard; no los pegues en archivos ni en este chat.
- `ALLOWED_ORIGIN` debe ser el origen exacto (protocolo + dominio, sin ruta). Para dominio propio, usa ese dominio exacto. Nunca uses `*`.
- La función tiene `verify_jwt=false` porque el pedido de visitante no requiere cuenta; protege el endpoint con origen exacto, JSON, límites de tamaño, validación y rate limit de servidor. No acepta precios del navegador.

## 5. Publicación y cabeceras
- GitHub Pages ofrece HTTPS pero NO aplica `_headers`.
- Para que se apliquen CSP, HSTS y las demás cabeceras, publica en Cloudflare Pages o Netlify, que admiten el archivo `_headers`, o configura un proxy/CDN con esas cabeceras.
- Mantén HTTPS habilitado y activa redirección HTTP → HTTPS en el alojamiento.
- El CSP permite `https:` para imágenes porque el panel admite enlaces externos. Para máxima restricción, usa solo el bucket `product-images` y elimina enlaces externos.

## 6. Pruebas
Ejecuta `supabase/SECURITY_TESTS.sql` en SQL Editor y luego realiza las pruebas manuales que están comentadas al final. Verifica también que un usuario sin rol admin no puede escribir productos ni leer pedidos.

## Limitaciones que no se pueden resolver desde un HTML estático
1. **Cookies HttpOnly:** esta tienda estática usa la sesión del SDK en `sessionStorage` (no `localStorage`), pero JavaScript puede acceder a ella. Para cookies `HttpOnly; Secure; SameSite` se necesita una capa de servidor/BFF (por ejemplo, una app SSR) que gestione el inicio de sesión y las cookies. No afirmamos que esta plantilla ya tenga cookies HttpOnly.
2. **Límite de login:** Supabase Auth aplica sus propios límites. Debes comprobarlos y ajustarlos en el Dashboard; no se pueden fijar de forma segura desde el navegador.
3. **Pagos:** no hay pasarela de pago. El pedido se registra con el precio del servidor y luego abre WhatsApp para coordinar; no se procesa ni cobra tarjeta.
4. **Auditoría de Git:** este paquete no incluye tu repositorio ni su historial. En GitHub revisa Security → Secret scanning y el historial completo. Si una clave privada estuvo publicada alguna vez, revócala/rotála; borrar el archivo no basta.
5. **Pruebas de producción:** no se han ejecutado contra tu proyecto porque todavía no está conectado. No publiques como “auditado” hasta completar las pruebas.

## Cambios de arquitectura necesarios para cookies HttpOnly
Si se exige que ningún token de sesión sea accesible desde JavaScript, migra el frontend a un servidor/BFF con Supabase SSR. No basta con agregar atributos a una cookie desde `index.html`.

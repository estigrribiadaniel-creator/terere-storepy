# Dependencias y revisión

- Frontend: `@supabase/supabase-js` fijado a `2.120.1` en el CDN.
- Edge Function: importación fijada a `npm:@supabase/supabase-js@2.120.1`.
- No hay `package.json`, lockfile ni paquetes de npm adicionales en este proyecto estático; no hay paquetes adicionales que retirar.
- La versión 2.120.1 figura como versión publicada actual consultada el 20-12-2026. Esto fija la versión, pero no sustituye una auditoría de dependencias automatizada del proyecto desplegado.
- Revisa actualizaciones de Supabase JS y vuelve a fijar la versión exacta cuando actualices. No uses `@2` flotante.

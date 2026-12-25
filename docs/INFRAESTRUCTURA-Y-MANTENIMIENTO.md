# Infraestructura y mantenimiento

Última actualización: 13 de diciembre de 2026.

Este documento explica dónde vive cada parte de la tienda, qué está automatizado y qué hacer
si algo deja de funcionar. Léalo antes de retomar el proyecto.

## Cómo retomar el proyecto

1. Abra en Visual Studio Code la carpeta donde clonó este repositorio (`MarietaMascotas`).
2. En la terminal, traiga lo último: `git checkout develop` y `git pull`.
3. Lea este archivo y el `README.md`.
4. Para trabajar, cree una rama desde `develop` (ver `CONTRIBUTING.md`).

## Dónde vive cada parte

| Parte | Servicio | Nombre |
| --- | --- | --- |
| Código | GitHub | repositorio `damaris412/MarietaMascotas` (rama de producción: `main`) |
| Sitio web | Vercel (plan gratis) | proyecto `marietamascotas.com.ar`, se publica solo desde `main` |
| Base de datos | Supabase (plan gratis) | proyecto `marieta-mascotas`, organización "Enterprise Damaris's" |
| Aviso para que la base no se pause | Make (plan gratis) | escenario "Mantener activa la base de Marieta Mascotas (Supabase)" |

La app se conecta a la base con Prisma (`DATABASE_URL`). No usa el inicio de sesión ni los archivos
de Supabase: el inicio de sesión es NextAuth con Google y los datos de usuarios están en las tablas
`User`, `Account` y `Session`.

## Por qué la base se pausa y cómo se evita

- El plan gratis de Supabase pausa un proyecto cuando pasa unos 7 días casi sin uso. Mientras está
  pausado, no cargan productos, pedidos ni inicio de sesión.
- Ya se pausó el 1 de agosto, el 15 de noviembre y el 10 de diciembre de 2026.
- En `main` existe un Vercel Cron (`/api/cron/keep-alive`, todos los días a las 05:00 UTC) que hace
  un `SELECT 1`. Aun así la base se pausó, así que no es suficiente por sí solo.
- Desde el 13 de diciembre de 2026, un escenario de Make llama a la función `public.ping()` de la
  base a través de la API de Supabase. La guía de Supabase menciona las llamadas a la API como
  forma válida de evitar la pausa.
  - Módulo: HTTP "Make a request", método POST a `https://<proyecto>.supabase.co/rest/v1/rpc/ping`,
    con la cabecera `apikey` = clave pública (publishable) del proyecto.
  - Frecuencia: una vez por día, a las 09:00 (hora de Argentina). Si falla, Make avisa por correo.
  - Gasto: unas 30 operaciones al mes de las 1.000 gratis (3%).

## Cambios hechos en la base fuera de las migraciones de Prisma

Se aplicaron el 13 de diciembre de 2026 desde Supabase. Si algún día se crea la base de nuevo
(o se muda a otro servicio), hay que volver a correr esto:

```sql
-- Función que usa el aviso de Make
create or replace function public.ping()
returns timestamptz
language sql
stable
set search_path = ''
as $$ select now(); $$;

revoke all on function public.ping() from public;
grant execute on function public.ping() to anon;

-- Protege la tabla interna de Prisma (antes la podía leer o cambiar cualquiera con la clave pública)
alter table "public"."_prisma_migrations" enable row level security;
```

Prisma sigue funcionando igual, porque se conecta con el rol dueño de las tablas.

## Si la base se vuelve a pausar

1. Entre a https://supabase.com/dashboard con su cuenta.
2. Elija la organización "Enterprise Damaris's" y el proyecto `marieta-mascotas`.
3. Pulse **Resume project** y confirme.
4. Espere unos minutos hasta que figure como activo y abra la tienda para ver que cargan los productos.
5. Revise en Make que el escenario esté activo (interruptor en ON) y que la última ejecución sea correcta.

Importante: desde la fecha de la pausa hay 90 días para reactivarla. Después ya no se puede
reactivar; solo se pueden descargar los datos.

## Para el futuro

- Si la tienda empieza a vender de verdad, lo profesional es el plan Pro de Supabase
  (USD 25 por mes, unos ARS 53.800 con el dólar tarjeta de diciembre de 2026), que nunca pausa
  y tiene copias de seguridad.
- Alternativa gratis que no pausa por inactividad: Neon (Postgres). Como la app solo usa Postgres
  con Prisma, mudarse implica copiar los datos, cambiar `DATABASE_URL` y correr las
  migraciones y el SQL de arriba.

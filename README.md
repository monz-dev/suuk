# Liga Municipal de Básquetbol Camargo

Aplicación web para administrar la Liga Municipal de Básquetbol Camargo. Incluye un sitio
público de consulta, un panel de administración y un área independiente para árbitros.

> Proyecto self-hosted. Ya no depende del editor ni de los paquetes de Lovable: se desarrolla en
> local con Bun y se publica desde el repositorio de GitHub.

## Módulos

- **Sitio público** — inicio con partido en vivo y líderes, calendario, resultados,
  estadísticas, jugadores y equipos. Lee datos reales de Supabase con RLS de visitante.
- **Panel de administración** (`/admin`) — equipos, jugadores, árbitros, partidos y marcadores.
- **Área de árbitros** (`/arbitro`) — partidos asignados y captura en vivo, con layout propio.

Detalle de rutas, capas y modelo de datos en [`ARQUITECTURA.md`](./ARQUITECTURA.md).

## Stack

| Área | Tecnología |
| --- | --- |
| Framework | TanStack Start (SSR sobre React 19) |
| Enrutado | TanStack Router (file-based) |
| Datos | TanStack Query v5 + Supabase (Postgres + RLS + Auth) |
| UI | Tailwind CSS 4 + shadcn/ui (Radix) |
| Build | Vite 8 + Nitro |
| Tests | Vitest + Testing Library |
| Runtime | Bun |

## Requisitos

- [Bun](https://bun.sh) 1.3+

## Arranque local

```sh
bun install
bun run dev
```

## Variables de entorno

Las server functions leen la configuración de Supabase desde `process.env`. En local, crea un
`.env.local` (ignorado por git) con:

```sh
SUPABASE_URL=...
SUPABASE_PUBLISHABLE_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
```

También se aceptan las variantes `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` y
`SUPABASE_ANON_KEY`. `SUPABASE_SERVICE_ROLE_KEY` solo se usa en el servidor para crear cuentas de
árbitro y ejecutar las operaciones del panel admin; agrégala también en las variables del hosting.
El cliente de navegador (`src/integrations/supabase/client.ts`) usa una llave publicable embebida,
pública por diseño. Nunca commitees la service role key ni otros secretos.

## Acceso y roles

- **Visitante**: navega el sitio público sin iniciar sesión.
- **Árbitro**: el administrador crea su cuenta en `/admin/arbitros`; solo ve y captura sus partidos asignados.
- **Administrador**: gestiona árbitros, equipos, jugadores y partidos desde `/admin`.

Antes de usar el panel por primera vez:

1. Aplica `supabase/migrations/20261214120000_auth_roles.sql` en el SQL Editor de Supabase.
2. Promueve tu cuenta a administrador (ajusta el correo):

```sql
UPDATE public.profiles
SET role = 'admin', active = true
WHERE id = (SELECT id FROM auth.users WHERE email = 'tu-correo@ejemplo.com');
```

## Scripts

| Script | Acción |
| --- | --- |
| `bun run dev` | Servidor de desarrollo |
| `bun run build` | Build de producción (Nitro) |
| `bun run build:dev` | Build en modo desarrollo |
| `bun run preview` | Preview del build |
| `bun run lint` | ESLint |
| `bun run format` | Prettier |
| `bun run test` | Tests (Vitest) |
| `bun run test:watch` | Tests en modo watch |

## Build y despliegue

```sh
bun run build
```

Genera un build SSR de Nitro en `.output/` (carpeta ignorada por git). El preset por defecto es
`cloudflare-module`; para otro host, define `NITRO_PRESET` (por ejemplo `vercel` o `netlify`) o
ajusta el `preset` en `vite.config.ts`.

El despliegue se configura en el hosting elegido (Cloudflare, Vercel o Netlify) con auto-deploy en
cada push a `main`. Las variables de entorno se cargan en el panel del host, nunca en el repo.

## Índice en buscadores (pre-lanzamiento)

Mientras el proyecto no esté finalizado, el sitio no debe indexarse. Quedó configurado así:

- `public/robots.txt` bloquea a todos los bots (`Disallow: /`).
- El `head` raíz (`src/routes/__root.tsx`) emite `robots: noindex, nofollow, noarchive` en todas
  las páginas.

**Al lanzar**, para permitir el indexado:

1. En `public/robots.txt`, reemplazar `Disallow: /` por `Allow: /` (y agregar `Sitemap:` si aplica).
2. En `src/routes/__root.tsx`, eliminar las entradas `robots` y `googlebot` del `head`.
3. Volver a desplegar.

`/admin` y `/arbitro` mantienen su propio `noindex` y no se indexan nunca.

## Estructura

```text
src/
├── routes/        Rutas file-based (público, /admin, /arbitro)
├── components/    UI (site, admin y ui de shadcn)
├── lib/           Datos públicos, server functions y utilidades
├── integrations/  Cliente y tipos de Supabase
├── hooks/         Hooks de UI
└── test/          Setup y tests de enrutado
supabase/          Configuración y migraciones SQL
```

Árbol completo, capas y modelo de datos en [`ARQUITECTURA.md`](./ARQUITECTURA.md).

## Reglas del proyecto

- Las páginas públicas leen datos reales solo vía `src/lib/public-data.functions.ts` y
  `src/lib/public-queries.ts`.
- `src/lib/league-data.ts` (datos de muestra) se reserva a `/admin` y `/arbitro`.
- No editar archivos autogenerados (`src/routeTree.gen.ts`, `src/integrations/supabase/*`).
- El esquema se cambia solo con migraciones de Supabase (CLI o dashboard).
- No reescribir historial de Git ya publicado.

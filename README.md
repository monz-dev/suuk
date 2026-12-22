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

| Área      | Tecnología                                           |
| --------- | ---------------------------------------------------- |
| Framework | TanStack Start (SSR sobre React 19)                  |
| Enrutado  | TanStack Router (file-based)                         |
| Datos     | TanStack Query v5 + Supabase (Postgres + RLS + Auth) |
| UI        | Tailwind CSS 4 + shadcn/ui (Radix)                   |
| Build     | Vite 8 + Nitro                                       |
| Tests     | Vitest + Testing Library                             |
| Runtime   | Bun                                                  |

## Requisitos

- [Bun](https://bun.sh) 1.3+

## Arranque local

```sh
bun install
bun run dev
```

## Variables de entorno

Las server functions leen la configuración de Supabase desde `process.env`. En local, crea un
`.env.local` (ignorado por git) usando `.env.example` como plantilla, con:

```sh
SUPABASE_URL=...
SUPABASE_PUBLISHABLE_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
```

También se aceptan las variantes `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` y
`SUPABASE_ANON_KEY`. `SUPABASE_SERVICE_ROLE_KEY` solo se usa en el servidor para crear cuentas de
árbitro, ejecutar las operaciones del panel admin y guardar la captura de los partidos; agrégala
también en las variables del hosting.
El cliente de navegador (`src/integrations/supabase/client.ts`) usa una llave publicable embebida,
pública por diseño. Nunca commitees la service role key ni otros secretos.

## Acceso y roles

- **Visitante**: navega el sitio público sin iniciar sesión.
- **Árbitro**: el administrador crea su cuenta en `/admin/arbitros`; solo ve y captura sus partidos asignados.
- **Administrador**: gestiona árbitros, equipos, jugadores y partidos desde `/admin`.

### Captura de partidos

Cada punto y falta que registra el árbitro se guarda de inmediato en `match_events`; el marcador
de `matches` se recalcula con los eventos válidos y el partido pasa a `live`. Al finalizar se
registra la participación del plantel en `match_player_participation`, se guardan los marcadores
finales y el partido queda en `finished`, por lo que aparece en resultados, standings y
estadísticas públicas. Deshacer una jugada la marca como anulada (`is_void`) sin borrar historial.

La captura es offline-first: si se cae la conexión, las jugadas quedan en `localStorage` con el
prefijo `suuk:capture:<matchId>` y se reintentan automáticamente al volver internet o cada 10
segundos. Cada jugada lleva un UUID generado en el dispositivo; el servidor lo usa como `id` de
`match_events`, así que un reintento no duplica puntos ni faltas. No se puede finalizar el partido
mientras haya jugadas pendientes de sincronizar.

Antes de usar el panel por primera vez:

1. Aplica `supabase/migrations/20261214120000_auth_roles.sql` en el SQL Editor de Supabase.
2. Promueve tu cuenta a administrador (ajusta el correo):

```sql
UPDATE public.profiles
SET role = 'admin', active = true
WHERE id = (SELECT id FROM auth.users WHERE email = 'tu-correo@ejemplo.com');
```

## Scripts

| Script               | Acción                      |
| -------------------- | --------------------------- |
| `bun run dev`        | Servidor de desarrollo      |
| `bun run build`      | Build de producción (Nitro) |
| `bun run build:dev`  | Build en modo desarrollo    |
| `bun run preview`    | Preview del build           |
| `bun run lint`       | ESLint                      |
| `bun run format`     | Prettier                    |
| `bun run test`       | Tests (Vitest)              |
| `bun run test:watch` | Tests en modo watch         |

## Build y despliegue (Vercel)

El proyecto usa TanStack Start + Nitro con el preset `vercel`. El build genera la salida de
Vercel en `.vercel/output` (Build Output API) y las funciones usan Node.js 24 (`engines.node`
en `package.json`):

```sh
bun run build
```

Para desplegar desde GitHub:

1. Sube los cambios a `main` en `monz-dev/suuk`.
2. En Vercel, importa el repositorio `monz-dev/suuk`. Vercel detecta **TanStack Start** como
   framework; deja el build command automático (`bun run build`) y usa `bun install` por el
   `bun.lock`.
3. En **Settings → Environment Variables**, agrega para **Production** y **Preview**:
   `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` y `SUPABASE_SERVICE_ROLE_KEY` (esta última es
   secreta y solo la usan las server functions).
4. Despliega. Cada push a `main` actualiza producción y cada pull request genera un preview.
5. Si hay migraciones nuevas, aplícalas en Supabase con la CLI o el SQL Editor.

No subas `.env` ni secretos al repo: Vercel inyecta las variables en runtime. Para otro host,
define `NITRO_PRESET` (por ejemplo `cloudflare-module` o `netlify`) o ajusta `defaultPreset`
en `vite.config.ts`.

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

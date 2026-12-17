# Arquitectura y estructura del proyecto — Liga Municipal de Básquetbol Camargo

Aplicación web para administrar la Liga Municipal de Básquetbol Camargo: panel de
administración, captura de partidos para árbitros y sitio público de consulta
(resultados, estadísticas, equipos, jugadores, calendario).

> Este documento describe el árbol de directorios, los módulos/servicios internos,
> la capa de datos (Supabase) y las convenciones del proyecto.
> Proyecto self-hosted: build estándar con Vite + Nitro, sin dependencia de Lovable.

---

## 1. Stack tecnológico

| Área | Tecnología |
| --- | --- |
| Framework | **TanStack Start** (SSR full-stack sobre React 19) |
| Enrutado | **TanStack Router** (file-based routing) |
| Datos / estado servidor | **TanStack Query v5** (`queryOptions` + `useSuspenseQuery`) |
| Backend / base de datos | **Supabase** (Postgres + RLS + Auth) |
| Estilos | **Tailwind CSS 4** + `tw-animate-css` |
| Componentes UI | **shadcn/ui** (Radix UI + CVA), iconos **lucide-react** |
| Formularios | `react-hook-form` + `zod` |
| Gráficas | `recharts` |
| Build / dev | **Vite 8** + **Nitro** (TanStack Start) |
| Tests | **Vitest** + Testing Library (jsdom) |
| Runtime / paquete | **Bun** (`bun.lock`, `bunfig.toml`) |
| Hosting | Por definir (Cloudflare / Vercel / Netlify) |

Alias de importación: `@/* -> ./src/*` (definido en `tsconfig.json` y `vite.config.ts`).

---

## 2. Árbol de directorios

```text
suuk/
├── .atl/                         # Metadatos de Agent Skills (registro de skills)
│   ├── .gitignore
│   ├── skill-registry.md
│   └── .skill-registry.cache.json
├── public/                       # Archivos estáticos servidos tal cual
│   ├── favicon.ico
│   └── robots.txt
├── src/
│   ├── assets/                   # Recursos importados por el bundler
│   │   └── hero-basket.jpg
│   ├── components/
│   │   ├── admin/                # Componentes exclusivos del panel de administración
│   │   │   ├── AdminPageHeader.tsx
│   │   │   └── FormDialog.tsx
│   │   ├── site/                 # Componentes del sitio público / marca
│   │   │   ├── EmptyState.tsx
│   │   │   ├── FilterChip.tsx
│   │   │   ├── GameCard.tsx
│   │   │   ├── LeagueLogo.tsx
│   │   │   ├── PublicShell.tsx
│   │   │   ├── SectionHeading.tsx
│   │   │   ├── StandingsTable.tsx
│   │   │   └── TeamBadge.tsx
│   │   └── ui/                   # Componentes base shadcn/ui (Radix)
│   │       ├── accordion.tsx · alert-dialog.tsx · alert.tsx · aspect-ratio.tsx
│   │       ├── avatar.tsx · badge.tsx · breadcrumb.tsx · button.tsx
│   │       ├── calendar.tsx · card.tsx · carousel.tsx · chart.tsx
│   │       ├── checkbox.tsx · collapsible.tsx · command.tsx · context-menu.tsx
│   │       ├── dialog.tsx · drawer.tsx · dropdown-menu.tsx · form.tsx
│   │       ├── hover-card.tsx · input-otp.tsx · input.tsx · label.tsx
│   │       ├── menubar.tsx · navigation-menu.tsx · pagination.tsx · popover.tsx
│   │       ├── progress.tsx · radio-group.tsx · resizable.tsx · scroll-area.tsx
│   │       ├── select.tsx · separator.tsx · sheet.tsx · sidebar.tsx
│   │       ├── skeleton.tsx · slider.tsx · sonner.tsx · switch.tsx
│   │       ├── table.tsx · tabs.tsx · textarea.tsx · toggle-group.tsx
│   │       ├── toggle.tsx · tooltip.tsx
│   ├── hooks/
│   │   └── use-mobile.tsx        # Hook de detección de viewport móvil (<768px)
│   ├── integrations/
│   │   └── supabase/             # Capa de integración con Supabase
│   │       ├── client.ts         # Cliente de navegador (llave publicable)
│   │       ├── client.server.ts  # Cliente admin server-side (service role, bypass RLS)
│   │       ├── auth-middleware.ts# Middleware requireSupabaseAuth (valida Bearer JWT)
│   │       ├── previewAuthStorage.ts # Storage de auth para previews embebidos; usa localStorage fuera de dominios de preview
│   │       └── types.ts          # Tipos generados del esquema Supabase
│   ├── lib/                      # Lógica de dominio, datos y utilidades
│   │   ├── public-data.ts        # Tipos + funciones puras de la sección pública
│   │   ├── public-data.functions.ts # Server functions (consultas reales a Supabase)
│   │   ├── public-queries.ts     # queryOptions de TanStack Query
│   │   ├── public-data.test.ts   # Tests de las funciones puras
│   │   ├── league-data.ts        # Datos de ejemplo (solo /admin y /arbitro)
│   │   ├── pending.ts            # Notificaciones de acciones aún no conectadas (toast)
│   │   ├── error-capture.ts      # Captura el error original fuera de banda (SSR)
│   │   ├── error-page.ts         # Renderiza la página HTML de error
│   │   └── utils.ts              # `cn()` (clsx + tailwind-merge)
│   ├── routes/                   # Rutas file-based de TanStack Start
│   │   ├── __root.tsx            # Shell raíz (providers, 404, error boundary)
│   │   ├── index.tsx             # Inicio público
│   │   ├── calendario.tsx        # Calendario público
│   │   ├── resultados.tsx        # Resultados públicos
│   │   ├── estadisticas.tsx      # Estadísticas públicas
│   │   ├── jugadores.tsx         # Jugadores públicos
│   │   ├── equipos.index.tsx     # Lista de equipos
│   │   ├── equipos.$teamId.tsx   # Detalle de equipo
│   │   ├── admin.tsx             # Layout del panel admin
│   │   ├── admin.index.tsx       # Resumen / dashboard admin
│   │   ├── admin.partidos.tsx    # Gestión de partidos
│   │   ├── admin.equipos.tsx     # Gestión de equipos
│   │   ├── admin.jugadores.tsx   # Gestión de jugadores
│   │   ├── admin.arbitros.tsx    # Gestión de árbitros
│   │   ├── arbitro.tsx           # Layout del área de árbitros
│   │   ├── arbitro.index.tsx     # Partidos asignados al árbitro
│   │   ├── arbitro.partido.$gameId.tsx # Captura en vivo de un partido
│   │   └── README.md             # Convenciones del enrutado file-based
│   ├── test/
│   │   ├── app-routing.test.tsx  # Tests de enrutado
│   │   └── setup.ts              # Setup de Vitest
│   ├── routeTree.gen.ts          # Árbol de rutas AUTOGENERADO (no editar)
│   ├── router.tsx                # Fábrica del router + QueryClient por request
│   ├── server.ts                 # Entry SSR (wrapper de errores catastróficos)
│   ├── start.ts                  # createStart (middlewares de error y CSRF)
│   └── styles.css                # Tailwind + variables de tema
├── supabase/
│   ├── config.toml               # project_id del proyecto Supabase
│   └── migrations/               # Migraciones SQL (gestionadas vía Supabase CLI o dashboard)
│       ├── 20261118141342_*.sql  # Vistas de estadísticas y standings
│       ├── 20261119194232_*.sql  # Correcciones de seguridad / RLS
│       └── 20261119195119_*.sql  # Pruebas de seguridad (DO block)
├── .gitignore
├── .prettierignore · .prettierrc
├── AGENTS.md                     # Reglas del proyecto
├── README.md                     # Descripción y arranque
├── roadmap.md                    # Seguimiento de correcciones de seguridad
├── bun.lock · bunfig.toml
├── components.json               # Config de shadcn/ui
├── eslint.config.js · tsconfig.json
├── package.json
├── vite.config.ts · vitest.config.ts
└── ARQUITECTURA.md               # Este documento
```

---

## 3. Capas y módulos

### 3.1 Enrutado (TanStack Router, file-based)

`src/routeTree.gen.ts` se autogenera a partir de los archivos de `src/routes/`.
El único layout raíz es `src/routes/__root.tsx` (monta `QueryClientProvider`,
`Toaster`, 404 y error boundary). `src/router.tsx` crea un `QueryClient` **por
request** (evita fugas de caché entre requests SSR).

| Ruta (archivo) | URL | Acceso | Propósito |
| --- | --- | --- | --- |
| `index.tsx` | `/` | Público | Inicio: partido en vivo, últimos resultados, próximos, tabla y líderes |
| `calendario.tsx` | `/calendario` | Público | Fechas, horarios y sedes de partidos programados |
| `resultados.tsx` | `/resultados` | Público | Marcadores finales agrupados por jornada |
| `estadisticas.tsx` | `/estadisticas` | Público | Líderes individuales y tabla general |
| `jugadores.tsx` | `/jugadores` | Público | Jugadores activos filtrables por equipo |
| `equipos.index.tsx` | `/equipos` | Público | Lista de equipos con récord y plantilla |
| `equipos.$teamId.tsx` | `/equipos/:teamId` | Público | Detalle de equipo: plantilla, récord, partidos |
| `admin.tsx` | `/admin` | Interno (`noindex`) | Layout con navegación lateral del panel |
| `admin.index.tsx` | `/admin` | Interno | Dashboard: KPIs de la temporada |
| `admin.partidos.tsx` | `/admin/partidos` | Interno | Programar partidos, asignar árbitros, marcadores |
| `admin.equipos.tsx` | `/admin/equipos` | Interno | Registro/edición de equipos |
| `admin.jugadores.tsx` | `/admin/jugadores` | Interno | Registro de jugadores y estadísticas |
| `admin.arbitros.tsx` | `/admin/arbitros` | Interno | Registro de árbitros y asignaciones |
| `arbitro.tsx` | `/arbitro` | Interno (`noindex`) | Layout independiente del área de árbitros |
| `arbitro.index.tsx` | `/arbitro` | Interno | Partidos asignados (filtro por árbitro) |
| `arbitro.partido.$gameId.tsx` | `/arbitro/partido/:gameId` | Interno | Captura en vivo: marcador, reloj, puntos y faltas |

Convenciones: `_layout.tsx` para layouts, `$param` para segmentos dinámicos,
`$.tsx` para splat, `__root.tsx` como shell global. Ver `src/routes/README.md`.

### 3.2 Capa de datos pública (`src/lib/`)

Separación estricta entre consultas y transformación:

- **`public-data.functions.ts`** — *servicios* server-side creados con
  `createServerFn`. Usan un cliente Supabase de **solo lectura** con la llave
  publicable (aplica RLS de visitante). Expone:
  - `getPublicTeams()` → `teams`
  - `getPublicPlayers()` → `players` (+ join `teams`)
  - `getPublicMatches()` → `matches` (+ joins `home`/`away`)
  - `getPlayerStatistics()` → vista `player_statistics_by_team`
  - `getStandingsView()` → vista `team_tournament_standings`
  - `getPublicTournaments()` → `tournaments`
- **`public-queries.ts`** — `queryOptions` de TanStack Query (`teamsQuery`,
  `playersQuery`, `matchesQuery`, `playerStatsQuery`, `standingsQuery`,
  `tournamentsQuery`). `staleTime` = 30 s. Se consumen con `useSuspenseQuery`
  y se precargan en `loader`.
- **`public-data.ts`** — tipos de UI (`PublicTeam`, `PublicMatch`, `PublicPlayer`,
  `PlayerStatRow`, `StandingViewRow`, `TournamentInfo`, etc.) y funciones puras:
  normalización de estado (`mapStatus`), abreviaturas (`teamShort`), color de
  escudo (`teamHue`), récord (`teamRecord`), tabla (`standingsFor`), líderes
  (`leaders`), opciones de torneo (`tournamentOptions`) y formateo de fechas.
  Cubierto por `public-data.test.ts`.

### 3.3 Datos de ejemplo (`src/lib/league-data.ts`)

Fuente de datos en memoria (equipos, jugadores, partidos, árbitros y standings
deterministas). **Solo se usa en `/admin` y `/arbitro`** mientras se conectan esas
áreas; nunca debe importarse en rutas públicas (regla del proyecto en `AGENTS.md`).

### 3.4 Integración Supabase (`src/integrations/supabase/`)

- **`client.ts`** — cliente de navegador con llave publicable, sesión persistida.
- **`client.server.ts`** — cliente admin server-side con `SERVICE_ROLE_KEY`
  (bypass RLS); sólo en handlers de servidor.
- **`auth-middleware.ts`** — `requireSupabaseAuth`: valida `Authorization: Bearer`
  y adjunta `supabase`, `userId` y `claims` al contexto.
- **`previewAuthStorage.ts`** — storage de auth para previews embebidos; usa `localStorage` fuera de dominios de preview.
- **`types.ts`** — tipos generados del esquema (tablas, vistas, funciones).

### 3.5 Componentes de UI

- **`components/site/`** — shell público y piezas de marca: `PublicShell`,
  `LeagueLogo`, `TeamBadge`, `GameCard`, `StandingsTable`, `SectionHeading`,
  `FilterChip`, `EmptyState`.
- **`components/admin/`** — `AdminPageHeader` (+ `Panel`), `FormDialog`.
- **`components/ui/`** — biblioteca base shadcn/ui generada (Radix + CVA).

### 3.6 Utilidades y soporte (`src/lib/` y `src/hooks/`)

- `utils.ts` → `cn()` (clsx + tailwind-merge).
- `pending.ts` → `notifyPending()`: toasts para acciones aún no conectadas a BD.
- `error-capture.ts` / `error-page.ts` → manejo de errores SSR y página HTML.
- `hooks/use-mobile.tsx` → `useIsMobile()` con `matchMedia` (breakpoint 768px).

---

## 4. Backend / Supabase

Proyecto: `twjiwoyqy...` (`supabase/config.toml`, `project_id = twjiwoyqtnxxoqyfehfm`).
Migraciones en `supabase/migrations/` (gestionadas vía Supabase CLI o dashboard).

### 4.1 Tablas (`public`)

| Tabla | Descripción |
| --- | --- |
| `leagues` | Ligas (una por cuenta admin: `owner_id`, `name`, `short_name`, `slug`, `city`, `active`) |
| `profiles` | Perfiles de usuario (roles: admin, oficial/árbitro; flag `active`, `league_id`) |
| `teams` | Equipos (nombre, entrenador, logo, color de uniforme, `active`, `league_id`) |
| `players` | Jugadores (nombre, dorsal, foto, `active`, `league_id`) |
| `tournaments` | Torneos (puntaje por victoria/derrota, `league_id`) |
| `tournament_teams` | Inscripción equipo ↔ torneo |
| `matches` | Partidos (jornada, fecha, hora, cancha, estado, marcador, equipos, `league_id`) |
| `match_events` | Eventos en vivo (puntos, faltas personales/técnicas, `is_void`) |
| `match_event_corrections` | Correcciones de eventos |
| `match_player_participation` | Participación de jugadores por partido |
| `match_officials` | Árbitros asignados a un partido |
| `match_reports` | Reportes de partido (lectura: admin u oficial asignado) |
| `player_transfers` | Transferencias de jugadores entre equipos |

### 4.2 Vistas

- `player_statistics_by_team` (`security_invoker`) — estadísticas agregadas por
  jugador/equipo/torneo (puntos, triples, dobles, tiros libres, faltas).
- `team_tournament_standings` (`security_invoker`) — tabla de posiciones por
  torneo (PJ, G, P, puntos a favor/contra, diferencia, faltas técnicas, puntos
  de clasificación).

### 4.3 Funciones SQL

`is_admin()`, `is_assigned_official(match)`, `is_event_corrected(event)`,
`player_belongs_to_team_on_date(...)`, `record_match_event(...)`,
`register_player_participation(...)`, `finish_match(...)`,
`correct_match_event(...)`, `transfer_player(...)`, `rls_auto_enable()` (event
trigger que habilita RLS automáticamente en tablas nuevas).

### 4.4 Seguridad (RLS)

- RLS habilitado con `security_invoker` en vistas.
- Lectura de `match_reports` restringida a administradores activos u oficiales
  asignados.
- Funciones internas (`rls_auto_enable`, `player_belongs_to_team_on_date`) con
  `EXECUTE` revocado a `anon`/`authenticated`.
- Las migraciones de `20261119*` incluyen bloques `DO` de verificación de
  privilegios y pruebas de contexto (anon / authenticated / admin).

---

## 5. Capa servidor / SSR

- **`src/server.ts`** — entry del servidor (Nitro). Envuelve el handler para
  convertir respuestas 500 JSON que h3 "traga" en una página HTML de error.
- **`src/start.ts`** — `createStart` con `errorMiddleware` (captura errores) y
  `csrfMiddleware` (protege server functions de requests cross-site).
- La compresión se delega al edge del hosting (no comprimir en app).

---

## 6. Pruebas

| Archivo | Cobertura |
| --- | --- |
| `src/lib/public-data.test.ts` | Funciones puras: `mapStatus`, `teamRecord`, `leaders`, etc. |
| `src/test/app-routing.test.tsx` | Enrutado de la aplicación |

Comandos: `bun test` (`vitest run`) y `bun test:watch`.

---

## 7. Scripts (`package.json`)

| Script | Acción |
| --- | --- |
| `dev` | `vite dev` (servidor de desarrollo) |
| `build` | `vite build` (producción) |
| `build:dev` | `vite build --mode development` |
| `preview` | `vite preview` |
| `lint` | `eslint .` |
| `format` | `prettier --write .` |
| `test` / `test:watch` | Vitest |

---

## 8. Build, entorno y despliegue

El build es un setup estándar de TanStack Start sobre Vite y Nitro, sin dependencias del editor
Lovable (ver `vite.config.ts`).

- **`vite.config.ts`** — plugins `tailwindcss`, `vite-tsconfig-paths`, `tanstackStart` (con
  `importProtection` y `server.entry = "server"`), `viteReact` y, solo en `build`, `nitro` con
  `defaultPreset: "cloudflare-module"`.
- **Salida** — `bun run build` produce un build SSR en `.output/` (`server/`, `public/`,
  `nitro.json`, `wrangler.json`). `.output/`, `.nitro/` y `.wrangler/` están ignorados por git.
- **Cambiar de host** — define `NITRO_PRESET` (`vercel`, `netlify`, `cloudflare-module`, …) o
  ajusta el `preset` de Nitro en `vite.config.ts`. El código de la app es agnóstico al host.

### 8.1 Variables de entorno

- Las server functions (`src/lib/public-data.functions.ts`) leen `process.env`:
  `SUPABASE_URL` (o `VITE_SUPABASE_URL`) y `SUPABASE_PUBLISHABLE_KEY` (o
  `VITE_SUPABASE_PUBLISHABLE_KEY` / `SUPABASE_ANON_KEY`).
- El cliente de navegador (`src/integrations/supabase/client.ts`) usa la llave publicable
  embebida (pública por diseño).
- En local: `.env.local` (ignorado por git). En el hosting: variables del panel del host. Nunca
  versionar secretos ni la service role key.

### 8.2 Despliegue

El hosting (Cloudflare, Vercel o Netlify) compila y publica en cada push a `main`. La app es SSR,
así que el host debe ejecutar el handler de Nitro; la compresión se delega al edge (no comprimir en
la app).

### 8.3 Índice y lanzamiento

Mientras el proyecto no esté finalizado, el sitio está bloqueado para buscadores:
`public/robots.txt` usa `Disallow: /` y el `head` raíz (`src/routes/__root.tsx`) emite
`robots: noindex, nofollow, noarchive`. Al lanzar: restaurar `Allow: /` en `robots.txt` y quitar
las entradas `robots` y `googlebot` del `head` raíz. `/admin` y `/arbitro` mantienen su `noindex`
permanente, independiente del lanzamiento.

---

## 9. Convenciones y reglas del proyecto

- **Rutas públicas** leen datos reales solo vía `src/lib/public-data.functions.ts`
  (llave publicable + RLS de visitante) y `src/lib/public-queries.ts`.
- **`league-data.ts`** (datos de muestra) queda reservado a `/admin` y `/arbitro`.
- **Multi-liga**: cada admin posee una liga (`leagues.owner_id`); el panel admin
  (`requireAdminLeague` en `src/lib/auth.server.ts`) filtra y valida todo por
  `league_id`. El sitio público selecciona la liga con `?liga=<slug>` (ver
  `src/lib/public-search.ts`, `resolvePublicLeagueSlug` y el selector de
  `PublicShell`). Un admin sin liga se incorpora desde `/admin/liga` ("Mi liga").
- **`/arbitro`** tiene layout propio, separado de `/admin` y del shell público,
  para reglas de acceso futuras.
- No editar archivos autogenerados: `src/routeTree.gen.ts`,
  `src/integrations/supabase/*` (client, types, auth-middleware,
  previewAuthStorage) y las migraciones de `supabase/`.
- El esquema se cambia solo por migraciones de Supabase (CLI o dashboard).
- No reescribir historial de Git ya publicado.

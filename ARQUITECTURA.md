# Arquitectura y estructura del proyecto — Liga Municipal de Básquetbol Camargo

Aplicación web para administrar la Liga Municipal de Básquetbol Camargo: panel de
administración, captura de partidos para árbitros y sitio público de consulta
(resultados, estadísticas, equipos, jugadores, calendario).

> Este documento describe el árbol de directorios, los módulos/servicios internos,
> la capa de datos (Supabase) y las convenciones del proyecto.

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
| Build / dev | **Vite 8** + `@lovable.dev/vite-tanstack-config` (Nitro) |
| Tests | **Vitest** + Testing Library (jsdom) |
| Runtime / paquete | **Bun** (`bun.lock`, `bunfig.toml`) |
| Hosting / editor | **Lovable** (sincroniza con Git) |

Alias de importación: `@/* -> ./src/*` (definido en `tsconfig.json` y `vite.config.ts`).

---

## 2. Árbol de directorios

```text
suuk/
├── .atl/                         # Metadatos de Agent Skills (registro de skills)
│   ├── .gitignore
│   ├── skill-registry.md
│   └── .skill-registry.cache.json
├── .lovable/                     # Configuración y artefactos del editor Lovable
│   ├── project.json
│   ├── north-star/north-star.md
│   └── reviews/security-corrections-*.md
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
│   │       ├── previewAuthStorage.ts # Storage de auth para preview de Lovable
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
│   │   ├── lovable-error-reporting.ts # Reporte de errores a Lovable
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
│   └── migrations/               # Migraciones SQL (gestionadas por Lovable)
│       ├── 20261118141342_*.sql  # Vistas de estadísticas y standings
│       ├── 20261119194232_*.sql  # Correcciones de seguridad / RLS
│       └── 20261119195119_*.sql  # Pruebas de seguridad (DO block)
├── .gitignore
├── .prettierignore · .prettierrc
├── AGENTS.md                     # Reglas del proyecto y de Lovable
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
- **`previewAuthStorage.ts`** — storage de auth para el preview de Lovable.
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
- `lovable-error-reporting.ts` → `reportLovableError()` desde error boundaries.
- `hooks/use-mobile.tsx` → `useIsMobile()` con `matchMedia` (breakpoint 768px).

---

## 4. Backend / Supabase

Proyecto: `twjiwoyqy...` (`supabase/config.toml`, `project_id = twjiwoyqtnxxoqyfehfm`).
Migraciones en `supabase/migrations/` (gestionadas vía Lovable).

### 4.1 Tablas (`public`)

| Tabla | Descripción |
| --- | --- |
| `profiles` | Perfiles de usuario (roles: admin, oficial/árbitro; flag `active`) |
| `teams` | Equipos (nombre, entrenador, logo, color de uniforme, `active`) |
| `players` | Jugadores (nombre, dorsal, foto, `active`) |
| `tournaments` | Torneos (puntaje por victoria/derrota) |
| `tournament_teams` | Inscripción equipo ↔ torneo |
| `matches` | Partidos (jornada, fecha, hora, cancha, estado, marcador, equipos) |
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

## 8. Convenciones y reglas del proyecto

- **Rutas públicas** leen datos reales solo vía `src/lib/public-data.functions.ts`
  (llave publicable + RLS de visitante) y `src/lib/public-queries.ts`.
- **`league-data.ts`** (datos de muestra) queda reservado a `/admin` y `/arbitro`.
- **`/arbitro`** tiene layout propio, separado de `/admin` y del shell público,
  para reglas de acceso futuras.
- No editar archivos autogenerados: `src/routeTree.gen.ts`,
  `src/integrations/supabase/*` (client, types, auth-middleware,
  previewAuthStorage) y las migraciones de `supabase/`.
- No modificar el esquema por mano: los cambios de BD se piden a Lovable.
- Historial de Git publicado no se reescribe (sincroniza con Lovable).

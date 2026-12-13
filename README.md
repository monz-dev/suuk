# Liga Camargo Básquetbol

Crear una aplicación web para administrar la Liga Municipal de Básquetbol Camargo. Quiero comenzar con la estructura visual de la aplicación, con diseño deportivo profesional, colores azul marino, naranja y blanco, adaptable a computadoras, celulares y tablets. La aplicación tendrá panel de administrador, captura de partidos para árbitros y una sección pública para consultar resultados, estadísticas, equipos y calendario. La base de datos ya existe en un proyecto de Supabase y la conectaré posteriormente. Por ahora no crees otra base de datos.

## Development

Requires [Bun](https://bun.sh).

```sh
bun install
bun run dev
```

Create a `.env.local` with your Supabase values if you need server-side data access.

## Build

```sh
bun run build
```

Produces a Nitro server build (default target: Cloudflare). Set `NITRO_PRESET` or adjust the
Nitro `preset` in `vite.config.ts` for a different host.

## Deploy

Deployment runs on the chosen host (Cloudflare, Vercel, or Netlify) on every push to `main`.
Environment variables live in the host dashboard, never in the repository.

<!-- Self-hosted project (previously generated with Lovable) -->
> This project is self-hosted and no longer managed by Lovable. Manage the database with the
> Supabase CLI or dashboard, publish through the configured host, and keep every secret in
> environment variables (never in the repo). Do not reintroduce Lovable-specific configuration.

## Project rules
- Public pages read real Supabase data only via server functions in `src/lib/public-data.functions.ts` (publishable key, visitor RLS) through the query options in `src/lib/public-queries.ts`; `src/lib/league-data.ts` sample data remains only for `/admin` and `/arbitro` until those are connected, so never import it into public routes.
- Referee area lives under `/arbitro` with its own layout (separate from `/admin` and the public shell) so it can later get its own access rules.

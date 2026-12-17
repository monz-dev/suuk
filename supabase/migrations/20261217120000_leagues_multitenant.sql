-- Multi-tenant leagues: every admin owns one league, and all admin-managed
-- content is scoped by public.<table>.league_id.
-- Depends on the base schema plus 20261214120000_auth_roles.sql.
-- Safe to re-run: objects are created with IF NOT EXISTS / DROP ... IF EXISTS,
-- and the legacy backfill only touches rows whose league_id IS NULL.

-- 1) Leagues table.
CREATE TABLE IF NOT EXISTS public.leagues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  name text NOT NULL,
  short_name text,
  slug text NOT NULL,
  city text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT leagues_owner_id_fkey FOREIGN KEY (owner_id)
    REFERENCES public.profiles(id) ON DELETE CASCADE,
  CONSTRAINT leagues_owner_id_key UNIQUE (owner_id),
  CONSTRAINT leagues_slug_key UNIQUE (slug),
  CONSTRAINT leagues_slug_format_check CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

ALTER TABLE public.leagues ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public read leagues" ON public.leagues;
CREATE POLICY "public read leagues" ON public.leagues
  FOR SELECT
  USING (true);

-- Public pages read leagues with the publishable key (anon / authenticated).
GRANT SELECT ON public.leagues TO anon, authenticated;

-- 2) league_id columns.
-- profiles uses ON DELETE SET NULL to avoid a cascade cycle with leagues.owner_id.
-- Content tables cascade when a league is deleted.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS league_id uuid;
ALTER TABLE public.teams ADD COLUMN IF NOT EXISTS league_id uuid;
ALTER TABLE public.players ADD COLUMN IF NOT EXISTS league_id uuid;
ALTER TABLE public.tournaments ADD COLUMN IF NOT EXISTS league_id uuid;
ALTER TABLE public.matches ADD COLUMN IF NOT EXISTS league_id uuid;

DO $fks$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'profiles_league_id_fkey'
      AND conrelid = 'public.profiles'::regclass
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_league_id_fkey FOREIGN KEY (league_id)
      REFERENCES public.leagues(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'teams_league_id_fkey'
      AND conrelid = 'public.teams'::regclass
  ) THEN
    ALTER TABLE public.teams
      ADD CONSTRAINT teams_league_id_fkey FOREIGN KEY (league_id)
      REFERENCES public.leagues(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'players_league_id_fkey'
      AND conrelid = 'public.players'::regclass
  ) THEN
    ALTER TABLE public.players
      ADD CONSTRAINT players_league_id_fkey FOREIGN KEY (league_id)
      REFERENCES public.leagues(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'tournaments_league_id_fkey'
      AND conrelid = 'public.tournaments'::regclass
  ) THEN
    ALTER TABLE public.tournaments
      ADD CONSTRAINT tournaments_league_id_fkey FOREIGN KEY (league_id)
      REFERENCES public.leagues(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'matches_league_id_fkey'
      AND conrelid = 'public.matches'::regclass
  ) THEN
    ALTER TABLE public.matches
      ADD CONSTRAINT matches_league_id_fkey FOREIGN KEY (league_id)
      REFERENCES public.leagues(id) ON DELETE CASCADE;
  END IF;
END;
$fks$;

CREATE INDEX IF NOT EXISTS profiles_league_id_idx ON public.profiles (league_id);
CREATE INDEX IF NOT EXISTS teams_league_id_idx ON public.teams (league_id);
CREATE INDEX IF NOT EXISTS players_league_id_idx ON public.players (league_id);
CREATE INDEX IF NOT EXISTS tournaments_league_id_idx ON public.tournaments (league_id);
CREATE INDEX IF NOT EXISTS matches_league_id_idx ON public.matches (league_id);

-- 3) Legacy backfill: assign all pre-existing content to the oldest active
-- admin as league "camargo". Role matching mirrors normalizeRole() in auth-shared.ts.
DO $backfill$
DECLARE
  v_admin_id uuid;
  v_league_id uuid;
BEGIN
  SELECT p.id
  INTO v_admin_id
  FROM public.profiles p
  WHERE p.active = true
    AND lower(trim(coalesce(p.role, ''))) LIKE '%admin%'
    AND p.league_id IS NULL
    AND NOT EXISTS (
      SELECT 1 FROM public.leagues l WHERE l.owner_id = p.id
    )
  ORDER BY p.created_at ASC, p.id ASC
  LIMIT 1;

  IF v_admin_id IS NOT NULL THEN
    INSERT INTO public.leagues (owner_id, name, short_name, slug, city)
    VALUES (
      v_admin_id,
      'Liga Municipal de Básquetbol Camargo',
      'Liga Camargo',
      'camargo',
      'Camargo, Chihuahua'
    )
    ON CONFLICT (slug) DO NOTHING;

    SELECT l.id INTO v_league_id
    FROM public.leagues l
    WHERE l.slug = 'camargo'
    LIMIT 1;

    IF v_league_id IS NOT NULL THEN
      -- owner_id is NOT NULL, so this only covers pre-existing rows created
      -- before the constraint was enforced; it is a no-op on fresh leagues.
      UPDATE public.leagues
      SET owner_id = v_admin_id
      WHERE id = v_league_id AND owner_id IS NULL;

      UPDATE public.profiles
      SET league_id = v_league_id
      WHERE id = v_admin_id AND league_id IS NULL;

      -- Officials keep their role; only their league scope is filled.
      UPDATE public.profiles
      SET league_id = v_league_id
      WHERE league_id IS NULL
        AND (
          lower(trim(coalesce(role, ''))) LIKE '%official%'
          OR lower(trim(coalesce(role, ''))) LIKE '%referee%'
          OR lower(trim(coalesce(role, ''))) LIKE '%oficial%'
          OR lower(trim(coalesce(role, ''))) LIKE '%arbitro%'
          OR lower(trim(coalesce(role, ''))) LIKE '%árbitro%'
          OR lower(trim(coalesce(role, ''))) LIKE '%arbiter%'
        );

      UPDATE public.teams SET league_id = v_league_id WHERE league_id IS NULL;
      UPDATE public.players SET league_id = v_league_id WHERE league_id IS NULL;
      UPDATE public.tournaments SET league_id = v_league_id WHERE league_id IS NULL;
      UPDATE public.matches SET league_id = v_league_id WHERE league_id IS NULL;
    END IF;
  END IF;
END;
$backfill$;

-- 4) Views: keep every existing column in the same order and append league_id
-- as the last column (team's league for player stats, tournament's league for
-- standings). security_invoker keeps RLS of the underlying tables in effect.
CREATE OR REPLACE VIEW public.player_statistics_by_team
WITH (security_invoker = true) AS
WITH participation AS (
  SELECT p_1.player_id, p_1.team_id, m.tournament_id,
         count(DISTINCT p_1.match_id) AS games_played
  FROM public.match_player_participation p_1
  JOIN public.matches m ON m.id = p_1.match_id
  GROUP BY p_1.player_id, p_1.team_id, m.tournament_id
), event_stats AS (
  SELECT e.player_id, e.team_id, m.tournament_id,
         sum(e.points) FILTER (WHERE e.event_type = 'points'::text) AS total_points,
         count(*) FILTER (WHERE e.event_type = 'points'::text AND e.points = 3) AS three_pointers,
         count(*) FILTER (WHERE e.event_type = 'points'::text AND e.points = 2) AS two_pointers,
         count(*) FILTER (WHERE e.event_type = 'points'::text AND e.points = 1) AS free_throws,
         count(*) FILTER (WHERE e.event_type = 'personal_foul'::text) AS personal_fouls,
         count(*) FILTER (WHERE e.event_type = 'technical_foul'::text) AS technical_fouls
  FROM public.match_events e
  JOIN public.matches m ON m.id = e.match_id
  WHERE e.is_void = false
    AND e.player_id IS NOT NULL
    AND NOT public.is_event_corrected(e.id)
  GROUP BY e.player_id, e.team_id, m.tournament_id
), results AS (
  SELECT m.id AS match_id, m.tournament_id, m.home_team_id AS team_id,
         CASE WHEN m.home_score > m.away_score THEN 1 ELSE 0 END AS wins,
         CASE WHEN m.home_score < m.away_score THEN 1 ELSE 0 END AS losses
  FROM public.matches m
  WHERE m.status = 'finished'::text
  UNION ALL
  SELECT m.id, m.tournament_id, m.away_team_id,
         CASE WHEN m.away_score > m.home_score THEN 1 ELSE 0 END,
         CASE WHEN m.away_score < m.home_score THEN 1 ELSE 0 END
  FROM public.matches m
  WHERE m.status = 'finished'::text
), player_results AS (
  SELECT p_1.player_id, p_1.team_id, m.tournament_id,
         count(*) FILTER (WHERE r.wins = 1) AS games_won,
         count(*) FILTER (WHERE r.losses = 1) AS games_lost
  FROM public.match_player_participation p_1
  JOIN public.matches m ON m.id = p_1.match_id
  JOIN results r ON r.match_id = m.id AND r.team_id = p_1.team_id
  GROUP BY p_1.player_id, p_1.team_id, m.tournament_id
)
SELECT p.id AS player_id,
       p.full_name AS player_name,
       t.id AS team_id,
       t.name AS team_name,
       pt.tournament_id,
       pt.games_played,
       COALESCE(pr.games_won, 0::bigint) AS games_won,
       COALESCE(pr.games_lost, 0::bigint) AS games_lost,
       COALESCE(es.total_points, 0::bigint) AS total_points,
       COALESCE(es.three_pointers, 0::bigint) AS three_pointers,
       COALESCE(es.two_pointers, 0::bigint) AS two_pointers,
       COALESCE(es.free_throws, 0::bigint) AS free_throws,
       COALESCE(es.personal_fouls, 0::bigint) AS personal_fouls,
       COALESCE(es.technical_fouls, 0::bigint) AS technical_fouls,
       t.league_id
FROM participation pt
JOIN public.players p ON p.id = pt.player_id
JOIN public.teams t ON t.id = pt.team_id
LEFT JOIN event_stats es ON es.player_id = pt.player_id AND es.team_id = pt.team_id
  AND es.tournament_id IS NOT DISTINCT FROM pt.tournament_id
LEFT JOIN player_results pr ON pr.player_id = pt.player_id AND pr.team_id = pt.team_id
  AND pr.tournament_id IS NOT DISTINCT FROM pt.tournament_id;

CREATE OR REPLACE VIEW public.team_tournament_standings
WITH (security_invoker = true) AS
WITH results AS (
  SELECT m.tournament_id, m.home_team_id AS team_id,
         m.home_score AS points_for, m.away_score AS points_against,
         CASE WHEN m.home_score > m.away_score THEN 1 ELSE 0 END AS wins,
         CASE WHEN m.home_score < m.away_score THEN 1 ELSE 0 END AS losses
  FROM public.matches m
  WHERE m.status = 'finished'::text AND m.tournament_id IS NOT NULL
  UNION ALL
  SELECT m.tournament_id, m.away_team_id, m.away_score, m.home_score,
         CASE WHEN m.away_score > m.home_score THEN 1 ELSE 0 END,
         CASE WHEN m.away_score < m.home_score THEN 1 ELSE 0 END
  FROM public.matches m
  WHERE m.status = 'finished'::text AND m.tournament_id IS NOT NULL
), totals AS (
  SELECT results.tournament_id, results.team_id,
         count(*) AS games_played,
         sum(results.wins) AS games_won,
         sum(results.losses) AS games_lost,
         sum(results.points_for) AS points_for,
         sum(results.points_against) AS points_against,
         sum(results.points_for - results.points_against) AS point_difference
  FROM results
  GROUP BY results.tournament_id, results.team_id
), technical AS (
  SELECT m.tournament_id, e.team_id, count(*) AS technical_fouls
  FROM public.match_events e
  JOIN public.matches m ON m.id = e.match_id
  WHERE e.event_type = 'technical_foul'::text
    AND e.is_void = false
    AND m.tournament_id IS NOT NULL
    AND NOT public.is_event_corrected(e.id)
  GROUP BY m.tournament_id, e.team_id
)
SELECT tt.tournament_id,
       tr.name AS tournament_name,
       tt.team_id,
       tm.name AS team_name,
       COALESCE(t.games_played, 0::bigint) AS games_played,
       COALESCE(t.games_won, 0::bigint) AS games_won,
       COALESCE(t.games_lost, 0::bigint) AS games_lost,
       COALESCE(t.points_for, 0::bigint) AS points_for,
       COALESCE(t.points_against, 0::bigint) AS points_against,
       COALESCE(t.point_difference, 0::bigint) AS point_difference,
       COALESCE(tech.technical_fouls, 0::bigint) AS technical_fouls,
       COALESCE(t.games_won, 0::bigint) * tr.points_win
         + COALESCE(t.games_lost, 0::bigint) * tr.points_loss AS classification_points,
       tr.league_id
FROM public.tournament_teams tt
JOIN public.tournaments tr ON tr.id = tt.tournament_id
JOIN public.teams tm ON tm.id = tt.team_id
LEFT JOIN totals t ON t.tournament_id = tt.tournament_id AND t.team_id = tt.team_id
LEFT JOIN technical tech ON tech.tournament_id = tt.tournament_id AND tech.team_id = tt.team_id;

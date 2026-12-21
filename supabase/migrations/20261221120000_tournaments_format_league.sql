-- Align the tournaments.format CHECK constraint with the formats exposed by
-- the admin UI: round_robin ("Todos contra todos"), league ("Liga regular")
-- and knockout ("Eliminación directa").
--
-- The base schema was created outside this migration history and its
-- tournaments_format_check rejected 'league', so creating a "Liga regular"
-- tournament failed with:
--   new row for relation "tournaments" violates check constraint
--   "tournaments_format_check"
--
-- Existing legacy values that are not one of the canonical options are kept
-- so the new constraint can be added without failing on current rows.

DO $$
DECLARE
  legacy_formats text;
BEGIN
  SELECT string_agg(DISTINCT quote_literal(format), ', ')
  INTO legacy_formats
  FROM public.tournaments
  WHERE format NOT IN ('round_robin', 'league', 'knockout');

  EXECUTE 'ALTER TABLE public.tournaments DROP CONSTRAINT IF EXISTS tournaments_format_check';

  EXECUTE 'ALTER TABLE public.tournaments ADD CONSTRAINT tournaments_format_check ' ||
    'CHECK (format IN (''round_robin'', ''league'', ''knockout''' ||
    COALESCE(', ' || legacy_formats, '') || '))';
END $$;

-- Remove rigid legacy constraints on match scheduling that block the admin
-- form (/admin/partidos), which exposes a free date and time picker.
--
-- The base schema was created outside this migration history and enforced:
--   * matches_start_time_check: only 19:00, 20:00 and 21:00 were accepted, so
--     scheduling a match at any other time failed with
--     new row for relation "matches" violates check constraint
--     "matches_start_time_check".
--   * matches_match_date_check: only Monday-Friday dates were accepted.
--
-- start_time is a time column and match_date is a date column, so the values
-- remain structurally valid without these whitelists. The columns are also
-- validated by the server functions before insert/update.

ALTER TABLE public.matches DROP CONSTRAINT IF EXISTS matches_start_time_check;
ALTER TABLE public.matches DROP CONSTRAINT IF EXISTS matches_match_date_check;

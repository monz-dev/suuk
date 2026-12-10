-- Demo seed data: 5 teams, 5 players per team, one tournament with
-- 10 finished matches (first leg) and 10 scheduled matches (second leg).
-- Run manually in the Supabase SQL Editor. This file is intentionally NOT
-- under supabase/migrations/ so Lovable does not auto-apply it.
-- Safe to re-run: inserts are guarded by fixed IDs / NOT EXISTS checks.

BEGIN;

DO $seed$
DECLARE
  v_tournament uuid := 'c0000000-0000-4000-8000-000000000001';
  v_teams uuid[] := ARRAY[
    'a0000000-0000-4000-8000-000000000001',
    'a0000000-0000-4000-8000-000000000002',
    'a0000000-0000-4000-8000-000000000003',
    'a0000000-0000-4000-8000-000000000004',
    'a0000000-0000-4000-8000-000000000005'
  ]::uuid[];
  v_names text[] := ARRAY[
    'Diego Ramírez', 'Luis Mendoza', 'Óscar Fierro', 'Iván Carrasco', 'Héctor Palma',
    'Jorge Quezada', 'Manuel Rentería', 'Saúl Armendáriz', 'Brandon Chávez', 'Efrén Loya',
    'César Bustillos', 'Adán Terrazas', 'Ramiro Holguín', 'Julio Nevárez', 'Fabián Márquez',
    'Emilio Payán', 'Rodrigo Domínguez', 'Kevin Sotelo', 'Aldo Prieto', 'Uriel Gardea',
    'Fernando Anchondo', 'Gilberto Ochoa', 'Nathan Vázquez', 'Pablo Corral', 'Mario Bustamante'
  ];
  v_numbers int[] := ARRAY[4, 7, 9, 11, 23];
  v_def text;
  v_fmt text;
  v_status text;
  v_step int := 7;
  v_season_start date;
  rec record;
  v_side int;
  v_team_id uuid;
  v_score int;
  v_players uuid[];
  v_i int;
  v_k int;
  v_threes int;
  v_twos int;
  v_fts int;
  v_remainder int;
  v_period int;
BEGIN
  -- 1) Teams (fixed IDs so the rest of the script can reference them).
  INSERT INTO public.teams (id, name, coach_name, uniform_color, active) VALUES
    (v_teams[1], 'Titanes de Camargo',  'Everardo Núñez',   'Azul marino', true),
    (v_teams[2], 'Halcones del Norte',  'Rogelio Sáenz',    'Rojo',        true),
    (v_teams[3], 'Lobos de Delicias',   'Arturo Villalobos','Gris',        true),
    (v_teams[4], 'Águilas de Meoqui',   'Sergio Holguín',   'Amarillo',    true),
    (v_teams[5], 'Osos de Jiménez',     'Bernardo Fierro',  'Verde',       true)
  ON CONFLICT (id) DO NOTHING;

  -- 2) Five players per team.
  INSERT INTO public.players (id, team_id, full_name, jersey_number, active)
  SELECT ('b0000000-0000-4000-8000-' || lpad(((t.n - 1) * 5 + p.n)::text, 12, '0'))::uuid,
         v_teams[t.n],
         v_names[(t.n - 1) * 5 + p.n],
         v_numbers[p.n],
         true
  FROM generate_series(1, 5) AS t(n)
  CROSS JOIN generate_series(1, 5) AS p(n)
  ON CONFLICT (id) DO NOTHING;

  -- 3) Match calendar. The base schema restricts match_date to Monday-Friday
  -- and start_time to 19:00/20:00/21:00. Start five weeks ago on a weekday so
  -- the first leg is in the past and the second leg is upcoming.
  v_season_start := CURRENT_DATE - 35;
  WHILE EXTRACT(ISODOW FROM v_season_start) > 5 LOOP
    v_season_start := v_season_start - 1;
  END LOOP;

  -- 4) Tournament. Pick a format/status value allowed by the live CHECK
  -- constraints so the script does not depend on schema names we cannot see.
  SELECT pg_get_constraintdef(c.oid) INTO v_def
  FROM pg_constraint c
  WHERE c.conrelid = 'public.tournaments'::regclass
    AND c.contype = 'c'
    AND pg_get_constraintdef(c.oid) ILIKE '%format%'
  ORDER BY c.oid
  LIMIT 1;

  IF v_def IS NULL THEN
    v_fmt := 'round_robin';
  ELSIF v_def LIKE '%''round_robin''%' THEN v_fmt := 'round_robin';
  ELSIF v_def LIKE '%''league''%' THEN v_fmt := 'league';
  ELSIF v_def LIKE '%''regular''%' THEN v_fmt := 'regular';
  ELSIF v_def LIKE '%''liga''%' THEN v_fmt := 'liga';
  ELSE
    SELECT (regexp_match(v_def, '''([^'']+)'''))[1] INTO v_fmt;
    v_fmt := COALESCE(v_fmt, 'round_robin');
  END IF;

  SELECT pg_get_constraintdef(c.oid) INTO v_def
  FROM pg_constraint c
  WHERE c.conrelid = 'public.tournaments'::regclass
    AND c.contype = 'c'
    AND pg_get_constraintdef(c.oid) ILIKE '%status%'
  ORDER BY c.oid
  LIMIT 1;

  IF v_def IS NULL THEN
    v_status := 'active';
  ELSIF v_def LIKE '%''active''%' THEN v_status := 'active';
  ELSIF v_def LIKE '%''activo''%' THEN v_status := 'activo';
  ELSIF v_def LIKE '%''in_progress''%' THEN v_status := 'in_progress';
  ELSIF v_def LIKE '%''ongoing''%' THEN v_status := 'ongoing';
  ELSIF v_def LIKE '%''en_curso''%' THEN v_status := 'en_curso';
  ELSE
    SELECT (regexp_match(v_def, '''([^'']+)'''))[1] INTO v_status;
    v_status := COALESCE(v_status, 'active');
  END IF;

  INSERT INTO public.tournaments (id, name, format, status, points_win, points_loss, start_date, end_date, rules)
  VALUES (v_tournament, 'Torneo de Prueba', v_fmt, v_status, 2, 1,
          v_season_start, v_season_start + (9 * v_step),
          '{"quarters": 4, "minutesPerQuarter": 10, "overtimeMinutes": 5}'::jsonb)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.tournament_teams (tournament_id, team_id)
  SELECT v_tournament, t.team_id
  FROM unnest(v_teams) AS t(team_id)
  WHERE NOT EXISTS (
    SELECT 1 FROM public.tournament_teams tt
    WHERE tt.tournament_id = v_tournament AND tt.team_id = t.team_id
  );

  -- 5) Matches. Rounds 1-5 are finished (first leg), 6-10 are scheduled.
  INSERT INTO public.matches (
    id, tournament_id, round_number, match_date, start_time, court,
    status, home_team_id, away_team_id, home_score, away_score, finished_at
  )
  SELECT ('d0000000-0000-4000-8000-' || lpad(m.n::text, 12, '0'))::uuid,
         v_tournament,
         m.round_number,
         (v_season_start + ((m.round_number - 1) * v_step))::date,
         m.start_time,
         'Auditorio Municipal de Camargo',
         m.status,
         v_teams[m.home_idx],
         v_teams[m.away_idx],
         m.home_score,
         m.away_score,
         CASE
           WHEN m.status = 'finished'
             THEN (((v_season_start + ((m.round_number - 1) * v_step))::timestamp + m.start_time)
                   AT TIME ZONE 'America/Chihuahua') + interval '2 hours'
           ELSE NULL
         END
  FROM (VALUES
    -- First leg (finished)
    ( 1,  1, TIME '19:00', 'finished', 2, 5, 82, 76),
    ( 2,  1, TIME '20:00', 'finished', 3, 4, 68, 71),
    ( 3,  2, TIME '19:00', 'finished', 1, 5, 77, 70),
    ( 4,  2, TIME '20:00', 'finished', 2, 3, 74, 69),
    ( 5,  3, TIME '19:00', 'finished', 1, 4, 85, 79),
    ( 6,  3, TIME '20:00', 'finished', 5, 3, 66, 72),
    ( 7,  4, TIME '19:00', 'finished', 1, 3, 73, 68),
    ( 8,  4, TIME '20:00', 'finished', 4, 2, 70, 75),
    ( 9,  5, TIME '19:00', 'finished', 1, 2, 79, 74),
    (10,  5, TIME '20:00', 'finished', 4, 5, 81, 77),
    -- Second leg (scheduled)
    (11,  6, TIME '19:00', 'scheduled', 5, 2, 0, 0),
    (12,  6, TIME '20:00', 'scheduled', 4, 3, 0, 0),
    (13,  7, TIME '19:00', 'scheduled', 5, 1, 0, 0),
    (14,  7, TIME '20:00', 'scheduled', 3, 2, 0, 0),
    (15,  8, TIME '19:00', 'scheduled', 4, 1, 0, 0),
    (16,  8, TIME '20:00', 'scheduled', 3, 5, 0, 0),
    (17,  9, TIME '19:00', 'scheduled', 3, 1, 0, 0),
    (18,  9, TIME '20:00', 'scheduled', 2, 4, 0, 0),
    (19, 10, TIME '19:00', 'scheduled', 2, 1, 0, 0),
    (20, 10, TIME '20:00', 'scheduled', 5, 4, 0, 0)
  ) AS m(n, round_number, start_time, status, home_idx, away_idx, home_score, away_score)
  ON CONFLICT (id) DO NOTHING;

  -- 6) Participation and scoring events for finished matches so the public
  -- statistics and standings views have real data.
  FOR rec IN
    SELECT id, home_team_id, away_team_id, home_score, away_score
    FROM public.matches
    WHERE tournament_id = v_tournament AND status = 'finished'
    ORDER BY round_number, start_time
  LOOP
    FOR v_side IN 1..2 LOOP
      IF v_side = 1 THEN
        v_team_id := rec.home_team_id;
        v_score := rec.home_score;
      ELSE
        v_team_id := rec.away_team_id;
        v_score := rec.away_score;
      END IF;

      SELECT array_agg(id ORDER BY jersey_number) INTO v_players
      FROM public.players
      WHERE team_id = v_team_id AND active;

      IF v_players IS NULL THEN
        CONTINUE;
      END IF;

      FOR v_i IN 1..array_length(v_players, 1) LOOP
        INSERT INTO public.match_player_participation (match_id, team_id, player_id)
        SELECT rec.id, v_team_id, v_players[v_i]
        WHERE NOT EXISTS (
          SELECT 1 FROM public.match_player_participation p
          WHERE p.match_id = rec.id AND p.player_id = v_players[v_i]
        );
      END LOOP;

      -- Do not duplicate events if the seed is executed again.
      IF EXISTS (
        SELECT 1 FROM public.match_events e
        WHERE e.match_id = rec.id AND e.team_id = v_team_id
      ) THEN
        CONTINUE;
      END IF;

      -- Split the team score into 3-pointers, 2-pointers and free throws.
      v_threes := v_score / 20;
      v_fts := v_score / 6;
      v_remainder := v_score - 3 * v_threes - v_fts;
      IF v_remainder % 2 <> 0 THEN
        v_fts := v_fts + 1;
        v_remainder := v_score - 3 * v_threes - v_fts;
      END IF;
      v_twos := v_remainder / 2;
      IF v_twos < 0 THEN
        v_twos := 0;
      END IF;

      v_i := 1;

      v_k := 0;
      WHILE v_k < v_threes LOOP
        v_period := 1 + ((v_i - 1) % 4);
        INSERT INTO public.match_events (match_id, team_id, player_id, event_type, actor_type, points, period)
        VALUES (rec.id, v_team_id, v_players[1 + ((v_i - 1) % array_length(v_players, 1))],
                'points', 'player', 3, v_period);
        v_i := v_i + 1;
        v_k := v_k + 1;
      END LOOP;

      v_k := 0;
      WHILE v_k < v_twos LOOP
        v_period := 1 + ((v_i - 1) % 4);
        INSERT INTO public.match_events (match_id, team_id, player_id, event_type, actor_type, points, period)
        VALUES (rec.id, v_team_id, v_players[1 + ((v_i - 1) % array_length(v_players, 1))],
                'points', 'player', 2, v_period);
        v_i := v_i + 1;
        v_k := v_k + 1;
      END LOOP;

      v_k := 0;
      WHILE v_k < v_fts LOOP
        v_period := 1 + ((v_i - 1) % 4);
        INSERT INTO public.match_events (match_id, team_id, player_id, event_type, actor_type, points, period)
        VALUES (rec.id, v_team_id, v_players[1 + ((v_i - 1) % array_length(v_players, 1))],
                'points', 'player', 1, v_period);
        v_i := v_i + 1;
        v_k := v_k + 1;
      END LOOP;

      -- One personal foul per player.
      FOR v_i IN 1..array_length(v_players, 1) LOOP
        INSERT INTO public.match_events (match_id, team_id, player_id, event_type, actor_type, points, period)
        VALUES (rec.id, v_team_id, v_players[v_i], 'personal_foul', 'player', 0,
                1 + ((v_i - 1) % 4));
      END LOOP;
    END LOOP;
  END LOOP;
END;
$seed$;

COMMIT;

-- Verification: expected 5 teams, 25 players, 1 tournament,
-- 10 finished matches and 10 scheduled matches.
SELECT 'teams' AS item, count(*) AS total
FROM public.teams WHERE id IN (
  'a0000000-0000-4000-8000-000000000001',
  'a0000000-0000-4000-8000-000000000002',
  'a0000000-0000-4000-8000-000000000003',
  'a0000000-0000-4000-8000-000000000004',
  'a0000000-0000-4000-8000-000000000005'
)
UNION ALL
SELECT 'players', count(*) FROM public.players
WHERE team_id IN (
  'a0000000-0000-4000-8000-000000000001',
  'a0000000-0000-4000-8000-000000000002',
  'a0000000-0000-4000-8000-000000000003',
  'a0000000-0000-4000-8000-000000000004',
  'a0000000-0000-4000-8000-000000000005'
)
UNION ALL
SELECT 'tournaments', count(*) FROM public.tournaments
WHERE id = 'c0000000-0000-4000-8000-000000000001'
UNION ALL
SELECT 'match_status:' || status, count(*) FROM public.matches
WHERE tournament_id = 'c0000000-0000-4000-8000-000000000001'
GROUP BY status;

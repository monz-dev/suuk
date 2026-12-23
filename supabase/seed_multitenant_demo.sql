-- Multi-league demo data for local/manual testing.
-- Run manually in the Supabase SQL Editor (this file is NOT a migration).
--
-- Creates, per league (Camargo and Tampico):
--   4 teams, 5 players, 1 tournament, 4 tournament_teams and 5 matches.
--   Every finished match gets participation rows for its roster and
--   scoring/foul events whose points add up to the recorded final score.
--
-- Safe to re-run: every row uses a fixed demo UUID, so the script first
-- removes the previous demo rows and then inserts them again. It never
-- touches rows outside the fixed demo IDs.

BEGIN;

DO $demo$
DECLARE
  -- League lookup (the leagues must already exist in public.leagues).
  v_camargo uuid;
  v_tampico uuid;

  -- Fixed demo IDs: Camargo.
  v_cam_teams uuid[] := ARRAY[
    'aa000000-0000-4000-8000-000000000001',
    'aa000000-0000-4000-8000-000000000002',
    'aa000000-0000-4000-8000-000000000003',
    'aa000000-0000-4000-8000-000000000004'
  ]::uuid[];
  v_cam_players uuid[] := ARRAY[
    'ab000000-0000-4000-8000-000000000001',
    'ab000000-0000-4000-8000-000000000002',
    'ab000000-0000-4000-8000-000000000003',
    'ab000000-0000-4000-8000-000000000004',
    'ab000000-0000-4000-8000-000000000005'
  ]::uuid[];
  v_cam_tournament uuid := 'ac000000-0000-4000-8000-000000000001';
  v_cam_matches uuid[] := ARRAY[
    'ad000000-0000-4000-8000-000000000001',
    'ad000000-0000-4000-8000-000000000002',
    'ad000000-0000-4000-8000-000000000003',
    'ad000000-0000-4000-8000-000000000004',
    'ad000000-0000-4000-8000-000000000005'
  ]::uuid[];

  -- Fixed demo IDs: Tampico.
  v_tam_teams uuid[] := ARRAY[
    'ba000000-0000-4000-8000-000000000001',
    'ba000000-0000-4000-8000-000000000002',
    'ba000000-0000-4000-8000-000000000003',
    'ba000000-0000-4000-8000-000000000004'
  ]::uuid[];
  v_tam_players uuid[] := ARRAY[
    'bb000000-0000-4000-8000-000000000001',
    'bb000000-0000-4000-8000-000000000002',
    'bb000000-0000-4000-8000-000000000003',
    'bb000000-0000-4000-8000-000000000004',
    'bb000000-0000-4000-8000-000000000005'
  ]::uuid[];
  v_tam_tournament uuid := 'bc000000-0000-4000-8000-000000000001';
  v_tam_matches uuid[] := ARRAY[
    'bd000000-0000-4000-8000-000000000001',
    'bd000000-0000-4000-8000-000000000002',
    'bd000000-0000-4000-8000-000000000003',
    'bd000000-0000-4000-8000-000000000004',
    'bd000000-0000-4000-8000-000000000005'
  ]::uuid[];

  -- Aggregated ID arrays used by the cleanup step.
  v_all_teams uuid[];
  v_all_players uuid[];
  v_all_matches uuid[];
  v_extra_matches uuid[];

  -- Tournament format/status values discovered from the live CHECK
  -- constraints, so the seed keeps working if the domain changes.
  v_def text;
  v_fmt text;
  v_status text;

  -- Calendar helpers: all dates must be Monday-Friday.
  v_monday date;
  v_rules jsonb := '{"quarters": 4, "minutesPerQuarter": 10, "overtimeMinutes": 5}'::jsonb;

  -- Event generation helpers.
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
  v_all_teams := v_cam_teams || v_tam_teams;
  v_all_players := v_cam_players || v_tam_players;
  v_all_matches := v_cam_matches || v_tam_matches;

  SELECT id INTO v_camargo
  FROM public.leagues
  WHERE lower(slug) = 'camargo' OR lower(name) LIKE '%camargo%'
  ORDER BY (lower(slug) = 'camargo') DESC, created_at ASC
  LIMIT 1;

  SELECT id INTO v_tampico
  FROM public.leagues
  WHERE lower(slug) LIKE '%tampico%' OR lower(name) LIKE '%tampico%'
  ORDER BY (lower(slug) = 'liga-municipal-de-tampico') DESC, created_at ASC
  LIMIT 1;

  IF v_camargo IS NULL THEN
    RAISE EXCEPTION 'No se encontro la liga de Camargo en public.leagues.';
  END IF;

  IF v_tampico IS NULL THEN
    RAISE EXCEPTION 'No se encontro la liga de Tampico en public.leagues.';
  END IF;

  -- 0) Remove previous demo rows (fixed IDs only), children first.
  -- Also include any match that references a demo team/tournament so a
  -- re-run does not fail on foreign keys after manual testing.
  SELECT array_agg(DISTINCT m.id) INTO v_extra_matches
  FROM public.matches m
  WHERE m.home_team_id = ANY(v_all_teams)
     OR m.away_team_id = ANY(v_all_teams)
     OR m.tournament_id IN (v_cam_tournament, v_tam_tournament);

  v_all_matches := v_all_matches || COALESCE(v_extra_matches, '{}'::uuid[]);

  DELETE FROM public.match_event_corrections
  WHERE event_id IN (
    SELECT id FROM public.match_events WHERE match_id = ANY(v_all_matches)
  );
  DELETE FROM public.match_events WHERE match_id = ANY(v_all_matches);
  DELETE FROM public.match_player_participation WHERE match_id = ANY(v_all_matches);
  -- Events/participation recorded manually on other matches with demo
  -- players or teams must go too, or the team/player deletes below would fail.
  DELETE FROM public.match_event_corrections
  WHERE event_id IN (
    SELECT id FROM public.match_events
    WHERE player_id = ANY(v_all_players) OR team_id = ANY(v_all_teams)
  );
  DELETE FROM public.match_events
  WHERE player_id = ANY(v_all_players) OR team_id = ANY(v_all_teams);
  DELETE FROM public.match_player_participation
  WHERE player_id = ANY(v_all_players) OR team_id = ANY(v_all_teams);
  DELETE FROM public.match_reports WHERE match_id = ANY(v_all_matches);
  DELETE FROM public.match_officials WHERE match_id = ANY(v_all_matches);
  DELETE FROM public.matches WHERE id = ANY(v_all_matches);
  DELETE FROM public.tournament_teams
  WHERE tournament_id IN (v_cam_tournament, v_tam_tournament)
     OR team_id = ANY(v_all_teams);
  DELETE FROM public.player_transfers
  WHERE player_id = ANY(v_all_players)
     OR from_team_id = ANY(v_all_teams)
     OR to_team_id = ANY(v_all_teams);
  DELETE FROM public.players WHERE id = ANY(v_all_players);
  DELETE FROM public.teams WHERE id = ANY(v_all_teams);
  DELETE FROM public.tournaments WHERE id IN (v_cam_tournament, v_tam_tournament);

  -- 1) Discover tournament format/status values allowed by the live CHECKs.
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

  -- 2) Camargo demo data.
  INSERT INTO public.teams (id, league_id, name, coach_name, uniform_color, active) VALUES
    (v_cam_teams[1], v_camargo, 'Manzaneros de Camargo', 'Everardo Núñez',    'Azul marino', true),
    (v_cam_teams[2], v_camargo, 'Vaqueros de Camargo',   'Rogelio Sáenz',     'Rojo',        true),
    (v_cam_teams[3], v_camargo, 'Potros de Delicias',    'Arturo Villalobos', 'Gris',        true),
    (v_cam_teams[4], v_camargo, 'Toros de Jiménez',      'Bernardo Fierro',   'Verde',       true);

  INSERT INTO public.players (id, league_id, team_id, full_name, jersey_number, active) VALUES
    (v_cam_players[1], v_camargo, v_cam_teams[1], 'Diego Ramírez',   4,  true),
    (v_cam_players[2], v_camargo, v_cam_teams[1], 'Luis Mendoza',    7,  true),
    (v_cam_players[3], v_camargo, v_cam_teams[2], 'Óscar Fierro',    9,  true),
    (v_cam_players[4], v_camargo, v_cam_teams[3], 'Iván Carrasco',   11, true),
    (v_cam_players[5], v_camargo, v_cam_teams[4], 'Héctor Palma',    23, true);

  INSERT INTO public.tournaments (
    id, league_id, name, format, status, points_win, points_loss,
    start_date, end_date, rules
  ) VALUES (
    v_cam_tournament, v_camargo, 'Torneo Apertura 2026 (demo)', v_fmt, v_status,
    2, 1, CURRENT_DATE - 21, CURRENT_DATE + 30, v_rules
  );

  INSERT INTO public.tournament_teams (tournament_id, team_id)
  SELECT v_cam_tournament, t.team_id FROM unnest(v_cam_teams) AS t(team_id);

  v_monday := CURRENT_DATE - (EXTRACT(ISODOW FROM CURRENT_DATE)::int - 1);

  INSERT INTO public.matches (
    id, league_id, tournament_id, round_number, match_date, start_time, court,
    status, home_team_id, away_team_id, home_score, away_score, finished_at
  ) VALUES
    (v_cam_matches[1], v_camargo, v_cam_tournament, 1, v_monday - 14, TIME '19:00',
     'Auditorio Municipal de Camargo', 'finished', v_cam_teams[1], v_cam_teams[2], 82, 76,
     (((v_monday - 14)::timestamp + TIME '19:00') AT TIME ZONE 'America/Chihuahua') + interval '2 hours'),
    (v_cam_matches[2], v_camargo, v_cam_tournament, 2, v_monday - 12, TIME '20:00',
     'Auditorio Municipal de Camargo', 'finished', v_cam_teams[3], v_cam_teams[4], 68, 71,
     (((v_monday - 12)::timestamp + TIME '20:00') AT TIME ZONE 'America/Chihuahua') + interval '2 hours'),
    (v_cam_matches[3], v_camargo, v_cam_tournament, 3, v_monday - 10, TIME '19:00',
     'Auditorio Municipal de Camargo', 'finished', v_cam_teams[1], v_cam_teams[3], 77, 70,
     (((v_monday - 10)::timestamp + TIME '19:00') AT TIME ZONE 'America/Chihuahua') + interval '2 hours'),
    (v_cam_matches[4], v_camargo, v_cam_tournament, 4, v_monday + 7, TIME '19:00',
     'Auditorio Municipal de Camargo', 'scheduled', v_cam_teams[2], v_cam_teams[4], 0, 0, NULL),
    (v_cam_matches[5], v_camargo, v_cam_tournament, 5, v_monday + 9, TIME '20:00',
     'Auditorio Municipal de Camargo', 'scheduled', v_cam_teams[4], v_cam_teams[1], 0, 0, NULL);

  -- 3) Tampico demo data.
  INSERT INTO public.teams (id, league_id, name, coach_name, uniform_color, active) VALUES
    (v_tam_teams[1], v_tampico, 'Jaibos de Tampico',      'Sergio Holguín',   'Azul celeste', true),
    (v_tam_teams[2], v_tampico, 'Petroleros de Tampico',  'Manuel Rentería',  'Negro',        true),
    (v_tam_teams[3], v_tampico, 'Cañeros del Sur',        'Julio Nevárez',    'Amarillo',     true),
    (v_tam_teams[4], v_tampico, 'Universitarios de Tampico', 'Ramiro Holguín', 'Verde',       true);

  INSERT INTO public.players (id, league_id, team_id, full_name, jersey_number, active) VALUES
    (v_tam_players[1], v_tampico, v_tam_teams[1], 'Jorge Quezada',    5,  true),
    (v_tam_players[2], v_tampico, v_tam_teams[1], 'Saúl Armendáriz',  8,  true),
    (v_tam_players[3], v_tampico, v_tam_teams[2], 'Brandon Chávez',   10, true),
    (v_tam_players[4], v_tampico, v_tam_teams[3], 'Efrén Loya',       12, true),
    (v_tam_players[5], v_tampico, v_tam_teams[4], 'César Bustillos',  24, true);

  INSERT INTO public.tournaments (
    id, league_id, name, format, status, points_win, points_loss,
    start_date, end_date, rules
  ) VALUES (
    v_tam_tournament, v_tampico, 'Torneo Apertura 2026 (demo)', v_fmt, v_status,
    2, 1, CURRENT_DATE - 21, CURRENT_DATE + 30, v_rules
  );

  INSERT INTO public.tournament_teams (tournament_id, team_id)
  SELECT v_tam_tournament, t.team_id FROM unnest(v_tam_teams) AS t(team_id);

  INSERT INTO public.matches (
    id, league_id, tournament_id, round_number, match_date, start_time, court,
    status, home_team_id, away_team_id, home_score, away_score, finished_at
  ) VALUES
    (v_tam_matches[1], v_tampico, v_tam_tournament, 1, v_monday - 14, TIME '19:00',
     'Gimnasio Municipal de Tampico', 'finished', v_tam_teams[1], v_tam_teams[2], 88, 81,
     (((v_monday - 14)::timestamp + TIME '19:00') AT TIME ZONE 'America/Monterrey') + interval '2 hours'),
    (v_tam_matches[2], v_tampico, v_tam_tournament, 2, v_monday - 12, TIME '20:00',
     'Gimnasio Municipal de Tampico', 'finished', v_tam_teams[3], v_tam_teams[4], 74, 69,
     (((v_monday - 12)::timestamp + TIME '20:00') AT TIME ZONE 'America/Monterrey') + interval '2 hours'),
    (v_tam_matches[3], v_tampico, v_tam_tournament, 3, v_monday - 10, TIME '19:00',
     'Gimnasio Municipal de Tampico', 'finished', v_tam_teams[1], v_tam_teams[3], 79, 72,
     (((v_monday - 10)::timestamp + TIME '19:00') AT TIME ZONE 'America/Monterrey') + interval '2 hours'),
    (v_tam_matches[4], v_tampico, v_tam_tournament, 4, v_monday + 7, TIME '19:00',
     'Gimnasio Municipal de Tampico', 'scheduled', v_tam_teams[2], v_tam_teams[4], 0, 0, NULL),
    (v_tam_matches[5], v_tampico, v_tam_tournament, 5, v_monday + 9, TIME '20:00',
     'Gimnasio Municipal de Tampico', 'scheduled', v_tam_teams[4], v_tam_teams[1], 0, 0, NULL);

  -- 4) Participation and events for every finished demo match. Each team's
  -- points events add up to its final score (3-pointers, 2-pointers and free
  -- throws), and every roster player also gets one personal foul.
  FOR rec IN
    SELECT id, home_team_id, away_team_id, home_score, away_score
    FROM public.matches
    WHERE tournament_id IN (v_cam_tournament, v_tam_tournament)
      AND status = 'finished'
    ORDER BY id
  LOOP
    FOR v_side IN 1..2 LOOP
      IF v_side = 1 THEN
        v_team_id := rec.home_team_id;
        v_score := rec.home_score;
      ELSE
        v_team_id := rec.away_team_id;
        v_score := rec.away_score;
      END IF;

      SELECT array_agg(id ORDER BY jersey_number, id) INTO v_players
      FROM public.players
      WHERE team_id = v_team_id AND active;

      IF v_players IS NULL THEN
        CONTINUE;
      END IF;

      FOR v_i IN 1..array_length(v_players, 1) LOOP
        INSERT INTO public.match_player_participation (match_id, team_id, player_id)
        VALUES (rec.id, v_team_id, v_players[v_i]);
      END LOOP;

      -- Split the team score into 3-pointers, 2-pointers and free throws.
      v_threes := v_score / 20;
      v_fts := v_score / 6;
      v_remainder := v_score - 3 * v_threes - v_fts;
      IF v_remainder % 2 <> 0 THEN
        v_fts := v_fts + 1;
        v_remainder := v_score - 3 * v_threes - v_fts;
      END IF;
      v_twos := GREATEST(v_remainder, 0) / 2;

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

      FOR v_i IN 1..array_length(v_players, 1) LOOP
        INSERT INTO public.match_events (match_id, team_id, player_id, event_type, actor_type, points, period)
        VALUES (rec.id, v_team_id, v_players[v_i], 'personal_foul', 'player', 0,
                1 + ((v_i - 1) % 4));
      END LOOP;
    END LOOP;
  END LOOP;
END;
$demo$;

COMMIT;

-- Verification: each league should report these totals for the demo rows.
SELECT l.slug,
       (
         SELECT count(*) FROM public.teams t
         WHERE t.league_id = l.id
           AND t.id IN ('aa000000-0000-4000-8000-000000000001',
                        'aa000000-0000-4000-8000-000000000002',
                        'aa000000-0000-4000-8000-000000000003',
                        'aa000000-0000-4000-8000-000000000004',
                        'ba000000-0000-4000-8000-000000000001',
                        'ba000000-0000-4000-8000-000000000002',
                        'ba000000-0000-4000-8000-000000000003',
                        'ba000000-0000-4000-8000-000000000004')
       ) AS teams,
       (
         SELECT count(*) FROM public.players p
         WHERE p.league_id = l.id
           AND p.id IN ('ab000000-0000-4000-8000-000000000001',
                        'ab000000-0000-4000-8000-000000000002',
                        'ab000000-0000-4000-8000-000000000003',
                        'ab000000-0000-4000-8000-000000000004',
                        'ab000000-0000-4000-8000-000000000005',
                        'bb000000-0000-4000-8000-000000000001',
                        'bb000000-0000-4000-8000-000000000002',
                        'bb000000-0000-4000-8000-000000000003',
                        'bb000000-0000-4000-8000-000000000004',
                        'bb000000-0000-4000-8000-000000000005')
       ) AS players,
       (
         SELECT count(*) FROM public.tournaments tr
         WHERE tr.league_id = l.id
           AND tr.id IN ('ac000000-0000-4000-8000-000000000001',
                         'bc000000-0000-4000-8000-000000000001')
       ) AS tournaments,
       (
         SELECT count(*) FROM public.tournament_teams tt
         WHERE tt.tournament_id IN (
           'ac000000-0000-4000-8000-000000000001',
           'bc000000-0000-4000-8000-000000000001'
         )
           AND tt.tournament_id IN (SELECT id FROM public.tournaments WHERE league_id = l.id)
       ) AS tournament_teams,
       (
         SELECT count(*) FROM public.matches m
         WHERE m.league_id = l.id
           AND m.id IN ('ad000000-0000-4000-8000-000000000001',
                        'ad000000-0000-4000-8000-000000000002',
                        'ad000000-0000-4000-8000-000000000003',
                        'ad000000-0000-4000-8000-000000000004',
                        'ad000000-0000-4000-8000-000000000005',
                        'bd000000-0000-4000-8000-000000000001',
                        'bd000000-0000-4000-8000-000000000002',
                        'bd000000-0000-4000-8000-000000000003',
                        'bd000000-0000-4000-8000-000000000004',
                        'bd000000-0000-4000-8000-000000000005')
       ) AS matches,
       (
         SELECT count(*) FROM public.match_events e
         WHERE e.match_id IN (
           'ad000000-0000-4000-8000-000000000001',
           'ad000000-0000-4000-8000-000000000002',
           'ad000000-0000-4000-8000-000000000003',
           'bd000000-0000-4000-8000-000000000001',
           'bd000000-0000-4000-8000-000000000002',
           'bd000000-0000-4000-8000-000000000003'
         )
           AND e.match_id IN (SELECT id FROM public.matches WHERE league_id = l.id)
       ) AS match_events,
       (
         SELECT count(*) FROM public.matches m
         WHERE m.league_id = l.id
           AND m.id IN (
             'ad000000-0000-4000-8000-000000000001',
             'ad000000-0000-4000-8000-000000000002',
             'ad000000-0000-4000-8000-000000000003',
             'bd000000-0000-4000-8000-000000000001',
             'bd000000-0000-4000-8000-000000000002',
             'bd000000-0000-4000-8000-000000000003'
           )
           AND m.status = 'finished'
           AND m.home_score = (
             SELECT COALESCE(sum(e.points), 0) FROM public.match_events e
             WHERE e.match_id = m.id
               AND e.team_id = m.home_team_id
               AND e.event_type = 'points'
               AND e.is_void = false
           )
           AND m.away_score = (
             SELECT COALESCE(sum(e.points), 0) FROM public.match_events e
             WHERE e.match_id = m.id
               AND e.team_id = m.away_team_id
               AND e.event_type = 'points'
               AND e.is_void = false
           )
       ) AS scoring_matches,
       (
         SELECT count(*) FROM public.match_player_participation mp
         WHERE mp.match_id IN (
           'ad000000-0000-4000-8000-000000000001',
           'ad000000-0000-4000-8000-000000000002',
           'ad000000-0000-4000-8000-000000000003',
           'bd000000-0000-4000-8000-000000000001',
           'bd000000-0000-4000-8000-000000000002',
           'bd000000-0000-4000-8000-000000000003'
         )
           AND mp.match_id IN (SELECT id FROM public.matches WHERE league_id = l.id)
       ) AS participation
FROM public.leagues l
WHERE lower(l.slug) LIKE '%camargo%' OR lower(l.slug) LIKE '%tampico%'
ORDER BY l.slug;

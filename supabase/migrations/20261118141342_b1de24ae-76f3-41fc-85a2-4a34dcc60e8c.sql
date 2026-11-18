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
       COALESCE(es.technical_fouls, 0::bigint) AS technical_fouls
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
         + COALESCE(t.games_lost, 0::bigint) * tr.points_loss AS classification_points
FROM public.tournament_teams tt
JOIN public.tournaments tr ON tr.id = tt.tournament_id
JOIN public.teams tm ON tm.id = tt.team_id
LEFT JOIN totals t ON t.tournament_id = tt.tournament_id AND t.team_id = tt.team_id
LEFT JOIN technical tech ON tech.tournament_id = tt.tournament_id AND tech.team_id = tt.team_id;
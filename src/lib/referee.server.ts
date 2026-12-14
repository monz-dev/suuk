import { requireOfficial } from "./auth.server";
import type { CaptureData, CapturePlayer, RefereeMatch, RefereeTeam } from "./referee-types";

interface MatchRow {
  id: string;
  round_number: number | null;
  match_date: string;
  start_time: string;
  court: string;
  status: string;
  home_score: number;
  away_score: number;
  home: RefereeTeam | null;
  away: RefereeTeam | null;
}

function toMatch(row: MatchRow): RefereeMatch {
  return {
    id: row.id,
    round: row.round_number,
    date: row.match_date,
    time: row.start_time.slice(0, 5),
    court: row.court,
    status: row.status,
    homeScore: row.home_score,
    awayScore: row.away_score,
    home: row.home,
    away: row.away,
  };
}

const matchSelect = `
  id, round_number, match_date, start_time, court, status, home_score, away_score,
  home:teams!matches_home_team_id_fkey(id, name, uniform_color, logo_url),
  away:teams!matches_away_team_id_fkey(id, name, uniform_color, logo_url)
`;

export async function getAssignedMatchesForToken(accessToken: string): Promise<RefereeMatch[]> {
  const { user, client } = await requireOfficial(accessToken);
  const { data, error } = await client
    .from("match_officials")
    .select(`match:matches(${matchSelect})`)
    .eq("user_id", user.id);
  if (error) throw new Error(`No se pudieron consultar tus partidos: ${error.message}`);

  const seen = new Set<string>();
  const matches: RefereeMatch[] = [];
  for (const row of (data ?? []) as unknown as Array<{ match: MatchRow | null }>) {
    if (!row.match || seen.has(row.match.id)) continue;
    seen.add(row.match.id);
    matches.push(toMatch(row.match));
  }

  return matches
    .filter((match) => match.status !== "finished")
    .sort((a, b) => {
      if (a.status === "live" && b.status !== "live") return -1;
      if (b.status === "live" && a.status !== "live") return 1;
      return `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);
    });
}

export async function getMatchForCapture(
  accessToken: string,
  matchId: string,
): Promise<CaptureData> {
  const { user, client } = await requireOfficial(accessToken);

  const { data: assignment, error: assignmentError } = await client
    .from("match_officials")
    .select("id")
    .eq("match_id", matchId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (assignmentError)
    throw new Error(`No se pudo validar la asignación: ${assignmentError.message}`);
  if (!assignment) throw new Error("Este partido no está asignado a tu cuenta.");

  const { data: match, error } = await client
    .from("matches")
    .select(matchSelect)
    .eq("id", matchId)
    .maybeSingle();
  if (error) throw new Error(`No se pudo cargar el partido: ${error.message}`);
  if (!match) throw new Error("Partido no encontrado.");

  const row = match as unknown as MatchRow;
  if (!row.home || !row.away) throw new Error("El partido no tiene ambos equipos definidos.");

  const { data: players, error: playersError } = await client
    .from("players")
    .select("id, full_name, jersey_number, team_id")
    .in("team_id", [row.home.id, row.away.id])
    .eq("active", true)
    .order("jersey_number");
  if (playersError) throw new Error(`No se pudo cargar la plantilla: ${playersError.message}`);

  const roster: CapturePlayer[] = (players ?? [])
    .filter((player) => Boolean(player.team_id))
    .map((player) => ({
      id: player.id,
      name: player.full_name,
      number: player.jersey_number,
      teamId: player.team_id as string,
    }));

  return { match: toMatch(row), home: row.home, away: row.away, players: roster };
}

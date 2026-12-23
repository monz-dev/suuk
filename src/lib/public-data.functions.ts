import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import {
  aggregateMatchStats,
  mapStatus,
  toPublicTeam,
  type MatchPlayerLookup,
  type PlayerStatRow,
  type PublicLeague,
  type PublicMatch,
  type PublicMatchStats,
  type PublicPlayer,
  type PublicTeam,
  type StandingViewRow,
  type TournamentInfo,
} from "./public-data";

/** Cliente de solo lectura con la llave pública: aplica las políticas de acceso de visitante. */
function publicClient() {
  const url = process.env["SUPABASE_URL"] ?? process.env["VITE_SUPABASE_URL"];
  const key =
    process.env["SUPABASE_PUBLISHABLE_KEY"] ??
    process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ??
    process.env["SUPABASE_ANON_KEY"];
  if (!url || !key) throw new Error("Falta la configuración de conexión a Supabase en el servidor.");
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

function fail(what: string, error: { message: string; code?: string }): never {
  throw new Error(`No se pudo consultar ${what}: ${error.message}${error.code ? ` (código ${error.code})` : ""}`);
}

export interface PublicLeagueScopeInput {
  league?: string | undefined;
}

function validateLeagueInput(data?: PublicLeagueScopeInput): PublicLeagueScopeInput {
  const raw = data?.league;
  return {
    league: typeof raw === "string" && raw.trim() ? raw.trim().toLowerCase() : undefined,
  };
}

/** Resolves a public league slug to its id; null when the slug is missing or unknown. */
async function resolveLeagueId(slug: string | undefined): Promise<string | null> {
  if (!slug) return null;
  const { data, error } = await publicClient()
    .from("leagues")
    .select("id")
    .eq("slug", slug)
    .eq("active", true)
    .maybeSingle();
  if (error) fail("la liga (leagues)", error);
  return data?.id ?? null;
}

const teamCols = "id, name, logo_url, uniform_color";
const scopedTeamCols = `${teamCols}, league_id`;

export const getPublicLeagues = createServerFn({ method: "GET" }).handler(
  async (): Promise<PublicLeague[]> => {
    const { data, error } = await publicClient()
      .from("leagues")
      .select("id, slug, name, short_name, city")
      .eq("active", true)
      .order("name");
    if (error) fail("las ligas (leagues)", error);
    return data.map((league) => ({
      id: league.id,
      slug: league.slug,
      name: league.name,
      shortName: league.short_name,
      city: league.city,
    }));
  },
);

export const getPublicTeams = createServerFn({ method: "GET" })
  .inputValidator(validateLeagueInput)
  .handler(async ({ data }): Promise<PublicTeam[]> => {
    const leagueId = await resolveLeagueId(data.league);
    if (!leagueId) return [];
    const { data: teams, error } = await publicClient()
      .from("teams")
      .select("id, name, coach_name, logo_url, uniform_color")
      .eq("league_id", leagueId)
      .eq("active", true)
      .order("name");
    if (error) fail("los equipos (teams)", error);
    return teams.map(toPublicTeam);
  });

export const getPublicPlayers = createServerFn({ method: "GET" })
  .inputValidator(validateLeagueInput)
  .handler(async ({ data }): Promise<PublicPlayer[]> => {
    const leagueId = await resolveLeagueId(data.league);
    if (!leagueId) return [];
    const { data: players, error } = await publicClient()
      .from("players")
      .select(
        `id, full_name, jersey_number, photo_url, team:teams!players_team_id_fkey(${scopedTeamCols})`,
      )
      .eq("league_id", leagueId)
      .eq("active", true)
      .eq("friendly_only", false)
      .order("full_name");
    if (error) fail("los jugadores (players)", error);
    return players.map((p) => ({
      id: p.id,
      name: p.full_name,
      number: p.jersey_number,
      photoUrl: p.photo_url,
      team: p.team && p.team.league_id === leagueId ? toPublicTeam(p.team) : null,
    }));
  });

export const getPublicMatches = createServerFn({ method: "GET" })
  .inputValidator(validateLeagueInput)
  .handler(async ({ data }): Promise<PublicMatch[]> => {
    const leagueId = await resolveLeagueId(data.league);
    if (!leagueId) return [];
    const { data: matches, error } = await publicClient()
      .from("matches")
      .select(
        `id, tournament_id, round_number, match_date, start_time, court, status, home_score, away_score,
         home:teams!matches_home_team_id_fkey(${scopedTeamCols}),
         away:teams!matches_away_team_id_fkey(${scopedTeamCols})`,
      )
      .eq("league_id", leagueId)
      .eq("is_friendly", false)
      .order("match_date")
      .order("start_time");
    if (error) fail("los partidos (matches)", error);
    return matches.map((m) => ({
      id: m.id,
      tournamentId: m.tournament_id,
      round: m.round_number,
      date: m.match_date,
      time: m.start_time.slice(0, 5),
      venue: m.court,
      status: mapStatus(m.status),
      home: m.home && m.home.league_id === leagueId ? toPublicTeam(m.home) : null,
      away: m.away && m.away.league_id === leagueId ? toPublicTeam(m.away) : null,
      homeScore: m.home_score,
      awayScore: m.away_score,
    }));
  });

export const getPlayerStatistics = createServerFn({ method: "GET" })
  .inputValidator(validateLeagueInput)
  .handler(async ({ data }): Promise<PlayerStatRow[]> => {
    const leagueId = await resolveLeagueId(data.league);
    if (!leagueId) return [];
    const { data: rows, error } = await publicClient()
      .from("player_statistics_by_team")
      .select("*")
      .eq("league_id", leagueId);
    if (error) fail("las estadísticas de jugadores (player_statistics_by_team)", error);
    return rows
      .filter((r) => r.player_id)
      .map((r) => ({
        playerId: r.player_id!,
        playerName: r.player_name ?? "Jugador",
        teamId: r.team_id,
        teamName: r.team_name,
        tournamentId: r.tournament_id,
        gamesPlayed: r.games_played ?? 0,
        gamesWon: r.games_won ?? 0,
        gamesLost: r.games_lost ?? 0,
        totalPoints: r.total_points ?? 0,
        threePointers: r.three_pointers ?? 0,
        twoPointers: r.two_pointers ?? 0,
        freeThrows: r.free_throws ?? 0,
        personalFouls: r.personal_fouls ?? 0,
        technicalFouls: r.technical_fouls ?? 0,
      }));
  });

export const getStandingsView = createServerFn({ method: "GET" })
  .inputValidator(validateLeagueInput)
  .handler(async ({ data }): Promise<StandingViewRow[]> => {
    const leagueId = await resolveLeagueId(data.league);
    if (!leagueId) return [];
    const { data: rows, error } = await publicClient()
      .from("team_tournament_standings")
      .select("*")
      .eq("league_id", leagueId);
    if (error) fail("la clasificación (team_tournament_standings)", error);
    return rows
      .filter((r) => r.tournament_id && r.team_id)
      .map((r) => ({
        tournamentId: r.tournament_id!,
        tournamentName: r.tournament_name ?? "Torneo",
        teamId: r.team_id!,
        teamName: r.team_name ?? "Equipo",
        gamesPlayed: r.games_played ?? 0,
        gamesWon: r.games_won ?? 0,
        gamesLost: r.games_lost ?? 0,
        pointsFor: r.points_for ?? 0,
        pointsAgainst: r.points_against ?? 0,
        pointDifference: r.point_difference ?? 0,
        technicalFouls: r.technical_fouls ?? 0,
        classificationPoints: r.classification_points ?? 0,
      }));
  });

export const getPublicTournaments = createServerFn({ method: "GET" })
  .inputValidator(validateLeagueInput)
  .handler(async ({ data }): Promise<TournamentInfo[]> => {
    const leagueId = await resolveLeagueId(data.league);
    if (!leagueId) return [];
    const { data: tournaments, error } = await publicClient()
      .from("tournaments")
      .select("id, name, points_win, points_loss")
      .eq("league_id", leagueId)
      .order("start_date", { ascending: false, nullsFirst: false });
    if (error) fail("los torneos (tournaments)", error);
    return tournaments.map((t) => ({
      id: t.id,
      name: t.name,
      pointsWin: t.points_win,
      pointsLoss: t.points_loss,
    }));
  });

export interface PublicMatchStatsInput {
  league?: string | undefined;
  matchId: string;
}

function validateMatchStatsInput(data?: PublicMatchStatsInput): PublicMatchStatsInput {
  const league = validateLeagueInput(data).league;
  const matchId = typeof data?.matchId === "string" ? data.matchId.trim() : "";
  if (!matchId) throw new Error("Partido no válido.");
  return { league, matchId };
}

/** Estadísticas de un partido terminado: jugadas válidas y no corregidas, agrupadas por jugador y equipo. */
export const getPublicMatchStats = createServerFn({ method: "GET" })
  .inputValidator(validateMatchStatsInput)
  .handler(async ({ data }): Promise<PublicMatchStats | null> => {
    const leagueId = await resolveLeagueId(data.league);
    if (!leagueId) return null;

    const client = publicClient();
    const { data: match, error: matchError } = await client
      .from("matches")
      .select("id, home_team_id, away_team_id, status")
      .eq("id", data.matchId)
      .eq("league_id", leagueId)
      .eq("is_friendly", false)
      .maybeSingle();
    if (matchError) fail("el partido (matches)", matchError);
    if (!match || match.status !== "finished") return null;

    const { data: eventRows, error: eventsError } = await client
      .from("match_events")
      .select("id, team_id, player_id, event_type, points")
      .eq("match_id", match.id)
      .eq("is_void", false);
    if (eventsError) fail("las jugadas del partido (match_events)", eventsError);

    // Las correcciones se consultan por RPC (la tabla no es legible por visitantes).
    const rows = eventRows ?? [];
    const corrected = new Set<string>();
    for (let i = 0; i < rows.length; i += 20) {
      const chunk = rows.slice(i, i + 20);
      const results = await Promise.all(
        chunk.map((row) => client.rpc("is_event_corrected", { p_event_id: row.id })),
      );
      for (let j = 0; j < results.length; j++) {
        const result = results[j]!;
        if (result.error) {
          fail("las correcciones de jugadas (match_event_corrections)", result.error);
        }
        if (result.data) corrected.add(chunk[j]!.id);
      }
    }

    const validEvents = rows.filter((row) => !corrected.has(row.id));

    const playerIds = [
      ...new Set(
        validEvents
          .map((row) => row.player_id)
          .filter((id): id is string => Boolean(id)),
      ),
    ];
    let players: MatchPlayerLookup[] = [];
    if (playerIds.length > 0) {
      const { data: playerRows, error: playersError } = await client
        .from("players")
        .select("id, full_name, jersey_number")
        .in("id", playerIds);
      if (playersError) fail("los jugadores del partido (players)", playersError);
      players = (playerRows ?? []).map((p) => ({
        id: p.id,
        name: p.full_name,
        number: p.jersey_number,
      }));
    }

    const stats = aggregateMatchStats(
      validEvents.map((row) => ({
        teamId: row.team_id,
        playerId: row.player_id,
        eventType: row.event_type,
        points: row.points,
      })),
      players,
      match.home_team_id,
      match.away_team_id,
    );

    return { matchId: match.id, ...stats };
  });

import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import {
  mapStatus,
  toPublicTeam,
  type PlayerStatRow,
  type PublicMatch,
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

const teamCols = "id, name, logo_url, uniform_color";

export const getPublicTeams = createServerFn({ method: "GET" }).handler(async (): Promise<PublicTeam[]> => {
  const { data, error } = await publicClient()
    .from("teams")
    .select("id, name, coach_name, logo_url, uniform_color")
    .eq("active", true)
    .order("name");
  if (error) fail("los equipos (teams)", error);
  return data.map(toPublicTeam);
});

export const getPublicPlayers = createServerFn({ method: "GET" }).handler(async (): Promise<PublicPlayer[]> => {
  const { data, error } = await publicClient()
    .from("players")
    .select(`id, full_name, jersey_number, photo_url, team:teams(${teamCols})`)
    .eq("active", true)
    .order("full_name");
  if (error) fail("los jugadores (players)", error);
  return data.map((p) => ({
    id: p.id,
    name: p.full_name,
    number: p.jersey_number,
    photoUrl: p.photo_url,
    team: p.team ? toPublicTeam(p.team) : null,
  }));
});

export const getPublicMatches = createServerFn({ method: "GET" }).handler(async (): Promise<PublicMatch[]> => {
  const { data, error } = await publicClient()
    .from("matches")
    .select(
      `id, tournament_id, round_number, match_date, start_time, court, status, home_score, away_score,
       home:teams!matches_home_team_id_fkey(${teamCols}),
       away:teams!matches_away_team_id_fkey(${teamCols})`,
    )
    .order("match_date")
    .order("start_time");
  if (error) fail("los partidos (matches)", error);
  return data.map((m) => ({
    id: m.id,
    tournamentId: m.tournament_id,
    round: m.round_number,
    date: m.match_date,
    time: m.start_time.slice(0, 5),
    venue: m.court,
    status: mapStatus(m.status),
    home: m.home ? toPublicTeam(m.home) : null,
    away: m.away ? toPublicTeam(m.away) : null,
    homeScore: m.home_score,
    awayScore: m.away_score,
  }));
});

export const getPlayerStatistics = createServerFn({ method: "GET" }).handler(async (): Promise<PlayerStatRow[]> => {
  const { data, error } = await publicClient().from("player_statistics_by_team").select("*");
  if (error) fail("las estadísticas de jugadores (player_statistics_by_team)", error);
  return data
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

export const getStandingsView = createServerFn({ method: "GET" }).handler(async (): Promise<StandingViewRow[]> => {
  const { data, error } = await publicClient().from("team_tournament_standings").select("*");
  if (error) fail("la clasificación (team_tournament_standings)", error);
  return data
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

export const getPublicTournaments = createServerFn({ method: "GET" }).handler(async (): Promise<TournamentInfo[]> => {
  const { data, error } = await publicClient()
    .from("tournaments")
    .select("id, name, points_win, points_loss")
    .order("start_date", { ascending: false, nullsFirst: false });
  if (error) fail("los torneos (tournaments)", error);
  return data.map((t) => ({ id: t.id, name: t.name, pointsWin: t.points_win, pointsLoss: t.points_loss }));
});

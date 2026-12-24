import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";
import { requireAdmin, requireAdminLeague } from "./auth.server";
import { normalizeRole } from "./auth-shared";
import type {
  AdminDashboard,
  AdminFriendlyPlayerStat,
  AdminFriendlyStats,
  AdminFriendlyTeamStat,
  AdminLeague,
  AdminMatch,
  AdminMatchTeam,
  AdminPlayer,
  AdminReferee,
  AdminTeam,
  AdminTournament,
  AdminTournamentTeam,
  AssignRefereeInput,
  CreateFriendlyMatchInput,
  CreateMatchInput,
  CreatePlayerInput,
  CreateRefereeInput,
  CreateTeamInput,
  CreateTournamentInput,
  SaveLeagueInput,
  SetTournamentTeamInput,
  UpdateMatchInput,
  UpdateTeamInput,
  UpdateTournamentInput,
} from "./admin-types";

type DbClient = SupabaseClient<Database>;

interface MatchTeamRow extends AdminMatchTeam {
  league_id: string | null;
}

interface MatchRow {
  id: string;
  round_number: number | null;
  match_date: string;
  start_time: string;
  court: string;
  status: string;
  home_score: number;
  away_score: number;
  tournament_id: string | null;
  is_friendly: boolean;
  home: MatchTeamRow | null;
  away: MatchTeamRow | null;
  tournament: { name: string; league_id: string | null } | null;
  officials: Array<{ user_id: string; profile: { full_name: string } | null }> | null;
}

const matchSelect = `
  id, round_number, match_date, start_time, court, status, home_score, away_score, tournament_id, is_friendly,
  tournament:tournaments!matches_tournament_id_fkey(name, league_id),
  home:teams!matches_home_team_id_fkey(id, name, uniform_color, logo_url, league_id),
  away:teams!matches_away_team_id_fkey(id, name, uniform_color, logo_url, league_id),
  officials:match_officials(user_id, profile:profiles!match_officials_user_id_fkey(full_name))
`;

function toMatchTeam(team: MatchTeamRow | null, leagueId: string): AdminMatchTeam | null {
  if (!team || team.league_id !== leagueId) return null;
  return {
    id: team.id,
    name: team.name,
    uniformColor: team.uniformColor,
    logoUrl: team.logoUrl,
  };
}

function toMatch(row: MatchRow, leagueId: string): AdminMatch {
  const official = row.officials?.[0];
  const tournament =
    row.tournament && row.tournament.league_id === leagueId ? row.tournament : null;
  return {
    id: row.id,
    round: row.round_number,
    date: row.match_date,
    time: row.start_time.slice(0, 5),
    court: row.court,
    status: row.status,
    homeScore: row.home_score,
    awayScore: row.away_score,
    home: toMatchTeam(row.home, leagueId),
    away: toMatchTeam(row.away, leagueId),
    refereeId: official?.user_id ?? null,
    refereeName: official?.profile?.full_name ?? null,
    tournamentId: row.tournament_id,
    tournamentName: tournament?.name ?? null,
    isFriendly: row.is_friendly,
  };
}

interface LeagueRow {
  id: string;
  owner_id: string;
  name: string;
  short_name: string | null;
  slug: string;
  city: string | null;
  active: boolean;
  created_at: string;
}

const leagueSelect = "id, owner_id, name, short_name, slug, city, active, created_at";

function toLeague(row: LeagueRow): AdminLeague {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    shortName: row.short_name,
    slug: row.slug,
    city: row.city,
    active: row.active,
    createdAt: row.created_at,
  };
}

interface TournamentRow {
  id: string;
  name: string;
  format: string;
  status: string;
  points_win: number;
  points_loss: number;
  start_date: string | null;
  end_date: string | null;
  rules: Json;
}

const tournamentSelect =
  "id, name, format, status, points_win, points_loss, start_date, end_date, rules";

function toTournament(row: TournamentRow): AdminTournament {
  return {
    id: row.id,
    name: row.name,
    format: row.format,
    status: row.status,
    pointsWin: row.points_win,
    pointsLoss: row.points_loss,
    startDate: row.start_date,
    endDate: row.end_date,
    rules: row.rules,
  };
}

function normalizeTime(time: string): string {
  const trimmed = time.trim();
  if (!trimmed) throw new Error("La hora es obligatoria.");
  return trimmed.length === 5 ? `${trimmed}:00` : trimmed;
}

function requireText(value: string | undefined | null, label: string): string {
  const trimmed = (value ?? "").trim();
  if (!trimmed) throw new Error(`${label} es obligatorio.`);
  return trimmed;
}

function optionalId(value: string | null | undefined): string | null {
  const trimmed = (value ?? "").trim();
  return trimmed || null;
}

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function requireSlug(value: string | undefined | null): string {
  const slug = (value ?? "").trim();
  if (!slug) throw new Error("El identificador de la liga es obligatorio.");
  if (!SLUG_PATTERN.test(slug)) {
    throw new Error(
      "El identificador de la liga debe usar minúsculas, números y guiones simples (por ejemplo, liga-camargo).",
    );
  }
  return slug;
}

function normalizeOptionalDate(value: string | null | undefined, label: string): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const date = new Date(`${trimmed}T00:00:00Z`);
  if (
    !DATE_PATTERN.test(trimmed) ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== trimmed
  ) {
    throw new Error(`${label} no es válida.`);
  }
  return trimmed;
}

function normalizePoints(value: number, label: string): number {
  const num = Number(value);
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < 0) {
    throw new Error(`${label} debe ser un número entero mayor o igual a 0.`);
  }
  return num;
}

function normalizeRound(value: number | null | undefined): number | null {
  if (value === undefined || value === null) return null;
  const num = Number(value);
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < 1) {
    throw new Error("La jornada debe ser un número entero mayor o igual a 1.");
  }
  return num;
}

async function ensureTeamInLeague(
  client: DbClient,
  leagueId: string,
  teamId: string,
  label = "El equipo",
): Promise<void> {
  const { data, error } = await client
    .from("teams")
    .select("id")
    .eq("id", teamId)
    .eq("league_id", leagueId)
    .maybeSingle();
  if (error) throw new Error(`No se pudo validar el equipo: ${error.message}`);
  if (!data) throw new Error(`${label} no pertenece a tu liga.`);
}

async function ensureOfficialInLeague(
  client: DbClient,
  leagueId: string,
  profileId: string,
): Promise<void> {
  const { data, error } = await client
    .from("profiles")
    .select("id, role")
    .eq("id", profileId)
    .eq("league_id", leagueId)
    .maybeSingle();
  if (error) throw new Error(`No se pudo validar el árbitro: ${error.message}`);
  if (!data || normalizeRole(data.role) !== "official") {
    throw new Error("El árbitro indicado no pertenece a tu liga.");
  }
}

async function ensureMatchInLeague(
  client: DbClient,
  leagueId: string,
  matchId: string,
): Promise<void> {
  const { data, error } = await client
    .from("matches")
    .select("id")
    .eq("id", matchId)
    .eq("league_id", leagueId)
    .maybeSingle();
  if (error) throw new Error(`No se pudo validar el partido: ${error.message}`);
  if (!data) throw new Error("El partido indicado no pertenece a tu liga.");
}

async function ensurePlayerInLeague(
  client: DbClient,
  leagueId: string,
  playerId: string,
): Promise<void> {
  const { data, error } = await client
    .from("players")
    .select("id")
    .eq("id", playerId)
    .eq("league_id", leagueId)
    .maybeSingle();
  if (error) throw new Error(`No se pudo validar el jugador: ${error.message}`);
  if (!data) throw new Error("El jugador indicado no pertenece a tu liga.");
}

async function getTournamentInLeague(
  client: DbClient,
  leagueId: string,
  tournamentId: string,
): Promise<{ id: string; start_date: string | null; end_date: string | null }> {
  const { data, error } = await client
    .from("tournaments")
    .select("id, start_date, end_date")
    .eq("id", tournamentId)
    .eq("league_id", leagueId)
    .maybeSingle();
  if (error) throw new Error(`No se pudo validar el torneo: ${error.message}`);
  if (!data) throw new Error("El torneo indicado no pertenece a tu liga.");
  return data;
}

export async function getMyLeagueForAdmin(accessToken: string): Promise<AdminLeague | null> {
  const { client, profile } = await requireAdmin(accessToken);
  const { data, error } = await client
    .from("leagues")
    .select(leagueSelect)
    .eq("owner_id", profile.id)
    .maybeSingle();
  if (error) throw new Error(`No se pudo consultar tu liga: ${error.message}`);
  return data ? toLeague(data as unknown as LeagueRow) : null;
}

export async function saveLeagueForAdmin(
  accessToken: string,
  input: SaveLeagueInput,
): Promise<AdminLeague> {
  const { client, profile } = await requireAdmin(accessToken);
  const name = requireText(input.name, "El nombre de la liga");
  const slug = requireSlug(input.slug);
  const shortName = input.shortName?.trim() || null;
  const city = input.city?.trim() || null;

  const { data: existing, error: existingError } = await client
    .from("leagues")
    .select("id")
    .eq("owner_id", profile.id)
    .maybeSingle();
  if (existingError) throw new Error(`No se pudo consultar tu liga: ${existingError.message}`);

  if (!existing) {
    const { data, error } = await client
      .from("leagues")
      .insert({ owner_id: profile.id, name, short_name: shortName, slug, city })
      .select(leagueSelect)
      .single();
    if (error || !data) {
      if (error?.code === "23505") {
        throw new Error("Ya existe una liga con ese identificador.");
      }
      throw new Error(`No se pudo crear la liga: ${error?.message ?? "error desconocido"}`);
    }
    const { error: profileError } = await client
      .from("profiles")
      .update({ league_id: data.id })
      .eq("id", profile.id);
    if (profileError) {
      throw new Error(
        `La liga se creó, pero no se pudo vincular al perfil: ${profileError.message}`,
      );
    }
    return toLeague(data as unknown as LeagueRow);
  }

  const { data, error } = await client
    .from("leagues")
    .update({ name, short_name: shortName, slug, city })
    .eq("id", existing.id)
    .eq("owner_id", profile.id)
    .select(leagueSelect)
    .single();
  if (error || !data) {
    if (error?.code === "23505") {
      throw new Error("Ya existe una liga con ese identificador.");
    }
    throw new Error(`No se pudo actualizar la liga: ${error?.message ?? "error desconocido"}`);
  }
  if (profile.leagueId !== data.id) {
    const { error: profileError } = await client
      .from("profiles")
      .update({ league_id: data.id })
      .eq("id", profile.id);
    if (profileError) {
      throw new Error(
        `La liga se actualizó, pero no se pudo vincular al perfil: ${profileError.message}`,
      );
    }
  }
  return toLeague(data as unknown as LeagueRow);
}

export async function listRefereesForAdmin(accessToken: string): Promise<AdminReferee[]> {
  const { client, league } = await requireAdminLeague(accessToken);

  const { data: profiles, error } = await client
    .from("profiles")
    .select("id, full_name, role, active")
    .eq("league_id", league.id)
    .order("full_name");
  if (error) throw new Error(`No se pudieron consultar los perfiles: ${error.message}`);

  const officials = (profiles ?? []).filter(
    (profile) => normalizeRole(profile.role) === "official",
  );

  const emailById = new Map<string, string | null>();
  try {
    const { data: users } = await client.auth.admin.listUsers({ perPage: 1000 });
    for (const user of users.users) {
      emailById.set(user.id, user.email ?? null);
    }
  } catch {
    // El listado de correos es opcional; el perfil sigue siendo suficiente.
  }

  return officials.map((profile) => ({
    id: profile.id,
    fullName: profile.full_name,
    active: profile.active,
    email: emailById.get(profile.id) ?? null,
  }));
}

export async function createRefereeAccount(
  accessToken: string,
  input: CreateRefereeInput,
): Promise<AdminReferee> {
  const { client, league } = await requireAdminLeague(accessToken);
  const fullName = requireText(input.fullName, "El nombre");
  const email = requireText(input.email, "El correo").toLowerCase();
  const password = input.password ?? "";
  if (password.length < 8) throw new Error("La contraseña debe tener al menos 8 caracteres.");

  const { data, error } = await client.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, role: "official" },
  });
  if (error || !data.user) {
    if (error?.message.toLowerCase().includes("already")) {
      throw new Error("Ya existe una cuenta con ese correo.");
    }
    throw new Error(`No se pudo crear la cuenta: ${error?.message ?? "error desconocido"}`);
  }

  const { error: profileError } = await client.from("profiles").upsert({
    id: data.user.id,
    full_name: fullName,
    role: "official",
    active: true,
    league_id: league.id,
  });
  if (profileError)
    throw new Error(`La cuenta se creó, pero falló el perfil: ${profileError.message}`);

  return { id: data.user.id, fullName, email, active: true };
}

export async function setRefereeActive(
  accessToken: string,
  profileId: string,
  active: boolean,
): Promise<void> {
  const { client, league } = await requireAdminLeague(accessToken);
  const id = requireText(profileId, "El árbitro");
  await ensureOfficialInLeague(client, league.id, id);
  const { error } = await client
    .from("profiles")
    .update({ active })
    .eq("id", id)
    .eq("league_id", league.id);
  if (error) throw new Error(`No se pudo actualizar el árbitro: ${error.message}`);
}

export async function listTeamsForAdmin(accessToken: string): Promise<AdminTeam[]> {
  const { client, league } = await requireAdminLeague(accessToken);
  const [{ data: teams, error }, { data: players, error: playersError }] = await Promise.all([
    client
      .from("teams")
      .select("id, name, coach_name, uniform_color, active")
      .eq("league_id", league.id)
      .order("name"),
    client.from("players").select("team_id").eq("league_id", league.id).eq("active", true),
  ]);
  if (error) throw new Error(`No se pudieron consultar los equipos: ${error.message}`);
  if (playersError) throw new Error(`No se pudieron contar los jugadores: ${playersError.message}`);

  const counts = new Map<string, number>();
  for (const player of players ?? []) {
    if (!player.team_id) continue;
    counts.set(player.team_id, (counts.get(player.team_id) ?? 0) + 1);
  }

  return (teams ?? []).map((team) => ({
    id: team.id,
    name: team.name,
    coachName: team.coach_name,
    uniformColor: team.uniform_color,
    active: team.active,
    playerCount: counts.get(team.id) ?? 0,
  }));
}

export async function createTeam(accessToken: string, input: CreateTeamInput): Promise<AdminTeam> {
  const { client, league } = await requireAdminLeague(accessToken);
  const { data, error } = await client
    .from("teams")
    .insert({
      name: requireText(input.name, "El nombre del equipo"),
      coach_name: input.coachName?.trim() || null,
      uniform_color: input.uniformColor?.trim() || null,
      league_id: league.id,
    })
    .select("id, name, coach_name, uniform_color, active")
    .single();
  if (error || !data) {
    throw new Error(`No se pudo crear el equipo: ${error?.message ?? "error desconocido"}`);
  }
  return {
    id: data.id,
    name: data.name,
    coachName: data.coach_name,
    uniformColor: data.uniform_color,
    active: data.active,
    playerCount: 0,
  };
}

export async function updateTeam(accessToken: string, input: UpdateTeamInput): Promise<void> {
  const { client, league } = await requireAdminLeague(accessToken);
  const id = requireText(input.teamId, "El equipo");
  await ensureTeamInLeague(client, league.id, id);
  const { error } = await client
    .from("teams")
    .update({
      name: requireText(input.name, "El nombre del equipo"),
      coach_name: input.coachName?.trim() || null,
      uniform_color: input.uniformColor?.trim() || null,
    })
    .eq("id", id)
    .eq("league_id", league.id);
  if (error) throw new Error(`No se pudo actualizar el equipo: ${error.message}`);
}

export async function setTeamActive(
  accessToken: string,
  teamId: string,
  active: boolean,
): Promise<void> {
  const { client, league } = await requireAdminLeague(accessToken);
  const id = requireText(teamId, "El equipo");
  await ensureTeamInLeague(client, league.id, id);
  const { error } = await client
    .from("teams")
    .update({ active })
    .eq("id", id)
    .eq("league_id", league.id);
  if (error) throw new Error(`No se pudo actualizar el equipo: ${error.message}`);
}

export async function listPlayersForAdmin(accessToken: string): Promise<AdminPlayer[]> {
  const { client, league } = await requireAdminLeague(accessToken);
  const { data, error } = await client
    .from("players")
    .select(
      "id, full_name, jersey_number, team_id, active, friendly_only, team:teams!players_team_id_fkey(id, name, league_id)",
    )
    .eq("league_id", league.id)
    .order("full_name");
  if (error) throw new Error(`No se pudieron consultar los jugadores: ${error.message}`);

  return (data ?? []).map((player) => {
    const team = player.team as unknown as {
      id: string;
      name: string;
      league_id: string | null;
    } | null;
    const scopedTeam = team && team.league_id === league.id ? team : null;
    return {
      id: player.id,
      fullName: player.full_name,
      jerseyNumber: player.jersey_number,
      teamId: player.team_id,
      teamName: scopedTeam?.name ?? null,
      active: player.active,
      friendlyOnly: player.friendly_only,
    };
  });
}

export async function createPlayer(
  accessToken: string,
  input: CreatePlayerInput,
): Promise<AdminPlayer> {
  const { client, league } = await requireAdminLeague(accessToken);
  const jerseyNumber = Number(input.jerseyNumber);
  if (!Number.isFinite(jerseyNumber) || jerseyNumber < 0)
    throw new Error("El número debe ser válido.");
  const teamId = requireText(input.teamId, "El equipo");
  await ensureTeamInLeague(client, league.id, teamId);

  const fullName = requireText(input.fullName, "El nombre del jugador");
  const friendlyOnly = input.friendlyOnly === true;
  const { data, error } = await client
    .from("players")
    .insert({
      full_name: fullName,
      jersey_number: Math.trunc(jerseyNumber),
      team_id: teamId,
      birth_date: input.birthDate?.trim() || null,
      friendly_only: friendlyOnly,
      league_id: league.id,
    })
    .select("id, full_name, jersey_number, team_id, active")
    .single();
  if (error || !data) {
    throw new Error(`No se pudo crear el jugador: ${error?.message ?? "error desconocido"}`);
  }

  const { data: team } = await client.from("teams").select("name").eq("id", teamId).maybeSingle();

  return {
    id: data.id,
    fullName: data.full_name,
    jerseyNumber: data.jersey_number,
    teamId: data.team_id,
    teamName: team?.name ?? null,
    active: data.active,
    friendlyOnly,
  };
}

export async function setPlayerTeam(
  accessToken: string,
  playerId: string,
  teamId: string | null,
): Promise<void> {
  const { client, league } = await requireAdminLeague(accessToken);
  const id = requireText(playerId, "El jugador");
  await ensurePlayerInLeague(client, league.id, id);
  const targetTeamId = optionalId(teamId);
  if (targetTeamId) await ensureTeamInLeague(client, league.id, targetTeamId);
  const { error } = await client
    .from("players")
    .update({ team_id: targetTeamId })
    .eq("id", id)
    .eq("league_id", league.id);
  if (error) throw new Error(`No se pudo actualizar el equipo del jugador: ${error.message}`);
}

export async function setPlayerActive(
  accessToken: string,
  playerId: string,
  active: boolean,
): Promise<void> {
  const { client, league } = await requireAdminLeague(accessToken);
  const id = requireText(playerId, "El jugador");
  await ensurePlayerInLeague(client, league.id, id);
  const { error } = await client
    .from("players")
    .update({ active })
    .eq("id", id)
    .eq("league_id", league.id);
  if (error) throw new Error(`No se pudo actualizar el jugador: ${error.message}`);
}

export async function listMatchesForAdmin(accessToken: string): Promise<AdminMatch[]> {
  const { client, league } = await requireAdminLeague(accessToken);
  const { data, error } = await client
    .from("matches")
    .select(matchSelect)
    .eq("league_id", league.id)
    .order("match_date", { ascending: false })
    .order("start_time", { ascending: false });
  if (error) throw new Error(`No se pudieron consultar los partidos: ${error.message}`);
  return ((data ?? []) as unknown as MatchRow[]).map((row) => toMatch(row, league.id));
}

export async function createMatch(accessToken: string, input: CreateMatchInput): Promise<void> {
  const { client, profile, league } = await requireAdminLeague(accessToken);
  const homeTeamId = requireText(input.homeTeamId, "El equipo local");
  const awayTeamId = requireText(input.awayTeamId, "El equipo visitante");
  if (homeTeamId === awayTeamId)
    throw new Error("El equipo local y el visitante deben ser diferentes.");

  await ensureTeamInLeague(client, league.id, homeTeamId, "El equipo local");
  await ensureTeamInLeague(client, league.id, awayTeamId, "El equipo visitante");

  const tournamentId = optionalId(input.tournamentId);
  if (tournamentId) await getTournamentInLeague(client, league.id, tournamentId);

  const refereeId = optionalId(input.refereeId);
  if (refereeId) await ensureOfficialInLeague(client, league.id, refereeId);

  const { data, error } = await client
    .from("matches")
    .insert({
      home_team_id: homeTeamId,
      away_team_id: awayTeamId,
      match_date: requireText(input.date, "La fecha"),
      start_time: normalizeTime(input.time),
      court: requireText(input.court, "La sede"),
      tournament_id: tournamentId,
      round_number: input.round ?? null,
      status: "scheduled",
      is_friendly: false,
      created_by: profile.id,
      league_id: league.id,
    })
    .select("id")
    .single();
  if (error || !data)
    throw new Error(`No se pudo programar el partido: ${error?.message ?? "error desconocido"}`);

  if (refereeId) {
    const { error: officialError } = await client.from("match_officials").insert({
      match_id: data.id,
      user_id: refereeId,
      assigned_by: profile.id,
    });
    if (officialError) {
      throw new Error(
        `El partido se creó, pero no se pudo asignar el árbitro: ${officialError.message}`,
      );
    }
  }
}

export async function createFriendlyMatch(
  accessToken: string,
  input: CreateFriendlyMatchInput,
): Promise<void> {
  const { client, profile, league } = await requireAdminLeague(accessToken);
  const homeTeamId = requireText(input.homeTeamId, "El equipo local");
  const awayTeamId = requireText(input.awayTeamId, "El equipo visitante");
  if (homeTeamId === awayTeamId) {
    throw new Error("El equipo local y el visitante deben ser diferentes.");
  }
  await ensureTeamInLeague(client, league.id, homeTeamId, "El equipo local");
  await ensureTeamInLeague(client, league.id, awayTeamId, "El equipo visitante");

  const date = requireText(input.date, "La fecha");
  const time = normalizeTime(input.time);
  const court = requireText(input.court, "La sede");

  const normalizeRoster = (ids: string[]) => [
    ...new Set((ids ?? []).map((id) => id.trim()).filter(Boolean)),
  ];
  const homePlayerIds = normalizeRoster(input.homePlayerIds);
  const awayPlayerIds = normalizeRoster(input.awayPlayerIds);
  if (!homePlayerIds.length || !awayPlayerIds.length) {
    throw new Error("Selecciona al menos un jugador para cada equipo.");
  }
  const homeSet = new Set(homePlayerIds);
  if (awayPlayerIds.some((id) => homeSet.has(id))) {
    throw new Error("Un jugador no puede estar en ambos equipos.");
  }
  for (const playerId of [...homePlayerIds, ...awayPlayerIds]) {
    await ensurePlayerInLeague(client, league.id, playerId);
  }

  const { data, error } = await client
    .from("matches")
    .insert({
      home_team_id: homeTeamId,
      away_team_id: awayTeamId,
      match_date: date,
      start_time: time,
      court,
      tournament_id: null,
      round_number: null,
      status: "scheduled",
      is_friendly: true,
      created_by: profile.id,
      league_id: league.id,
    })
    .select("id")
    .single();
  if (error || !data) {
    throw new Error(
      `No se pudo programar el partido amistoso: ${error?.message ?? "error desconocido"}`,
    );
  }

  const participation = [
    ...homePlayerIds.map((playerId) => ({
      match_id: data.id,
      team_id: homeTeamId,
      player_id: playerId,
      registered_by: profile.id,
    })),
    ...awayPlayerIds.map((playerId) => ({
      match_id: data.id,
      team_id: awayTeamId,
      player_id: playerId,
      registered_by: profile.id,
    })),
  ];
  const { error: participationError } = await client
    .from("match_player_participation")
    .insert(participation);
  if (participationError) {
    throw new Error(
      `No se pudieron registrar los jugadores del amistoso: ${participationError.message}`,
    );
  }

  const { error: officialError } = await client.from("match_officials").insert({
    match_id: data.id,
    user_id: profile.id,
    assigned_by: profile.id,
  });
  if (officialError) {
    throw new Error(
      `El partido amistoso se creó, pero no se pudo habilitar tu acceso para capturarlo: ${officialError.message}`,
    );
  }
}

export async function updateMatchSchedule(
  accessToken: string,
  input: UpdateMatchInput,
): Promise<void> {
  const { client, profile, league } = await requireAdminLeague(accessToken);
  const matchId = requireText(input.matchId, "El partido");

  const { data: match, error: matchError } = await client
    .from("matches")
    .select("id, is_friendly, status")
    .eq("id", matchId)
    .eq("league_id", league.id)
    .maybeSingle();
  if (matchError) throw new Error(`No se pudo validar el partido: ${matchError.message}`);
  if (!match) throw new Error("El partido indicado no pertenece a tu liga.");

  const patch: Database["public"]["Tables"]["matches"]["Update"] = {
    match_date: requireText(input.date, "La fecha"),
    start_time: normalizeTime(input.time),
    court: requireText(input.court, "La sede"),
  };

  if (input.homeTeamId !== undefined || input.awayTeamId !== undefined) {
    if (match.is_friendly) {
      throw new Error("Los equipos de un partido amistoso no se pueden cambiar.");
    }
    if (match.status !== "scheduled") {
      throw new Error("Solo se pueden modificar los equipos de un partido programado.");
    }
    const homeTeamId = requireText(input.homeTeamId, "El equipo local");
    const awayTeamId = requireText(input.awayTeamId, "El equipo visitante");
    if (homeTeamId === awayTeamId) {
      throw new Error("El equipo local y el visitante deben ser diferentes.");
    }
    await ensureTeamInLeague(client, league.id, homeTeamId, "El equipo local");
    await ensureTeamInLeague(client, league.id, awayTeamId, "El equipo visitante");
    patch.home_team_id = homeTeamId;
    patch.away_team_id = awayTeamId;
  }

  if (input.round !== undefined) {
    if (match.is_friendly) {
      throw new Error("Un partido amistoso no tiene jornada.");
    }
    if (match.status !== "scheduled") {
      throw new Error("Solo se puede modificar la jornada de un partido programado.");
    }
    patch.round_number = normalizeRound(input.round);
  }

  if (match.is_friendly) {
    patch.tournament_id = null;
  } else if (input.tournamentId !== undefined) {
    const tournamentId = optionalId(input.tournamentId);
    if (tournamentId) await getTournamentInLeague(client, league.id, tournamentId);
    patch.tournament_id = tournamentId;
  }

  let nextRefereeId: string | null | undefined;
  if (input.refereeId !== undefined) {
    if (match.is_friendly) {
      throw new Error("No se puede cambiar el árbitro de un partido amistoso.");
    }
    if (match.status !== "scheduled") {
      throw new Error("Solo se puede modificar el árbitro de un partido programado.");
    }
    nextRefereeId = optionalId(input.refereeId);
    if (nextRefereeId) await ensureOfficialInLeague(client, league.id, nextRefereeId);
  }

  const { error } = await client
    .from("matches")
    .update(patch)
    .eq("id", matchId)
    .eq("league_id", league.id);
  if (error) throw new Error(`No se pudo actualizar el partido: ${error.message}`);

  if (nextRefereeId !== undefined) {
    const { error: deleteError } = await client
      .from("match_officials")
      .delete()
      .eq("match_id", matchId);
    if (deleteError) {
      throw new Error(`No se pudo actualizar la asignación: ${deleteError.message}`);
    }
    if (nextRefereeId) {
      const { error: insertError } = await client.from("match_officials").insert({
        match_id: matchId,
        user_id: nextRefereeId,
        assigned_by: profile.id,
      });
      if (insertError) throw new Error(`No se pudo asignar el árbitro: ${insertError.message}`);
    }
  }
}

export async function cancelMatch(accessToken: string, matchId: string): Promise<void> {
  const { client, league } = await requireAdminLeague(accessToken);
  const id = requireText(matchId, "El partido");
  await ensureMatchInLeague(client, league.id, id);
  const { error } = await client
    .from("matches")
    .update({ status: "cancelled" })
    .eq("id", id)
    .eq("league_id", league.id);
  if (error) {
    throw new Error(
      `No se pudo cancelar el partido: ${error.message}. Si la base aún no permite el estado "cancelled", aplica la migración de roles y estados.`,
    );
  }
}

export async function assignReferee(accessToken: string, input: AssignRefereeInput): Promise<void> {
  const { client, profile, league } = await requireAdminLeague(accessToken);
  const matchId = requireText(input.matchId, "El partido");
  await ensureMatchInLeague(client, league.id, matchId);
  const refereeId = optionalId(input.refereeId);
  if (refereeId) await ensureOfficialInLeague(client, league.id, refereeId);

  const { error: deleteError } = await client
    .from("match_officials")
    .delete()
    .eq("match_id", matchId);
  if (deleteError) throw new Error(`No se pudo actualizar la asignación: ${deleteError.message}`);

  if (!refereeId) return;
  const { error } = await client.from("match_officials").insert({
    match_id: matchId,
    user_id: refereeId,
    assigned_by: profile.id,
  });
  if (error) throw new Error(`No se pudo asignar el árbitro: ${error.message}`);
}

export async function getDashboard(accessToken: string): Promise<AdminDashboard> {
  const { client, league } = await requireAdminLeague(accessToken);

  const [{ count: teams }, { count: players }, { count: matches }, { data: rows, error }] =
    await Promise.all([
      client.from("teams").select("id", { count: "exact", head: true }).eq("league_id", league.id),
      client
        .from("players")
        .select("id", { count: "exact", head: true })
        .eq("league_id", league.id)
        .eq("active", true),
      client
        .from("matches")
        .select("id", { count: "exact", head: true })
        .eq("league_id", league.id),
      client
        .from("matches")
        .select(matchSelect)
        .eq("league_id", league.id)
        .order("match_date", { ascending: true })
        .order("start_time", { ascending: true }),
    ]);
  if (error) throw new Error(`No se pudo cargar el resumen: ${error.message}`);

  const all = ((rows ?? []) as unknown as MatchRow[]).map((row) => toMatch(row, league.id));
  const upcoming = all
    .filter((match) => match.status === "scheduled" || match.status === "live")
    .slice(0, 6);
  const recent = all
    .filter((match) => match.status === "finished")
    .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))
    .slice(0, 5);

  return {
    teams: teams ?? 0,
    players: players ?? 0,
    matches: matches ?? 0,
    upcoming,
    recent,
  };
}

export async function listTournamentsForAdmin(accessToken: string): Promise<AdminTournament[]> {
  const { client, league } = await requireAdminLeague(accessToken);
  const { data, error } = await client
    .from("tournaments")
    .select(tournamentSelect)
    .eq("league_id", league.id)
    .order("start_date", { ascending: false, nullsFirst: false })
    .order("name");
  if (error) throw new Error(`No se pudieron consultar los torneos: ${error.message}`);
  return ((data ?? []) as unknown as TournamentRow[]).map(toTournament);
}

export async function createTournamentForAdmin(
  accessToken: string,
  input: CreateTournamentInput,
): Promise<AdminTournament> {
  const { client, league } = await requireAdminLeague(accessToken);
  const name = requireText(input.name, "El nombre del torneo");
  const format = input.format?.trim() || "round_robin";
  const status = input.status?.trim() || "active";
  const pointsWin =
    input.pointsWin === undefined
      ? undefined
      : normalizePoints(input.pointsWin, "Los puntos por victoria");
  const pointsLoss =
    input.pointsLoss === undefined
      ? undefined
      : normalizePoints(input.pointsLoss, "Los puntos por derrota");
  const startDate = normalizeOptionalDate(input.startDate, "La fecha de inicio");
  const endDate = normalizeOptionalDate(input.endDate, "La fecha de fin");
  if (startDate && endDate && endDate < startDate) {
    throw new Error("La fecha de fin no puede ser anterior a la fecha de inicio.");
  }

  const insert: Database["public"]["Tables"]["tournaments"]["Insert"] = {
    league_id: league.id,
    name,
    format,
    status,
    start_date: startDate,
    end_date: endDate,
  };
  if (pointsWin !== undefined) insert.points_win = pointsWin;
  if (pointsLoss !== undefined) insert.points_loss = pointsLoss;
  if (input.rules !== undefined) insert.rules = input.rules === null ? {} : input.rules;

  const { data, error } = await client
    .from("tournaments")
    .insert(insert)
    .select(tournamentSelect)
    .single();
  if (error || !data) {
    throw new Error(`No se pudo crear el torneo: ${error?.message ?? "error desconocido"}`);
  }
  return toTournament(data as unknown as TournamentRow);
}

export async function updateTournamentForAdmin(
  accessToken: string,
  input: UpdateTournamentInput,
): Promise<AdminTournament> {
  const { client, league } = await requireAdminLeague(accessToken);
  const tournamentId = requireText(input.tournamentId, "El torneo");
  const existing = await getTournamentInLeague(client, league.id, tournamentId);

  const patch: Database["public"]["Tables"]["tournaments"]["Update"] = {};
  if (input.name !== undefined) patch.name = requireText(input.name, "El nombre del torneo");
  if (input.format !== undefined) patch.format = requireText(input.format, "El formato");
  if (input.status !== undefined) patch.status = requireText(input.status, "El estado");
  if (input.pointsWin !== undefined) {
    patch.points_win = normalizePoints(input.pointsWin, "Los puntos por victoria");
  }
  if (input.pointsLoss !== undefined) {
    patch.points_loss = normalizePoints(input.pointsLoss, "Los puntos por derrota");
  }

  const startDate =
    input.startDate === undefined
      ? existing.start_date
      : normalizeOptionalDate(input.startDate, "La fecha de inicio");
  const endDate =
    input.endDate === undefined
      ? existing.end_date
      : normalizeOptionalDate(input.endDate, "La fecha de fin");
  if (startDate && endDate && endDate < startDate) {
    throw new Error("La fecha de fin no puede ser anterior a la fecha de inicio.");
  }
  if (input.startDate !== undefined) patch.start_date = startDate;
  if (input.endDate !== undefined) patch.end_date = endDate;
  if (input.rules !== undefined) patch.rules = input.rules === null ? {} : input.rules;

  if (Object.keys(patch).length === 0) {
    const { data, error } = await client
      .from("tournaments")
      .select(tournamentSelect)
      .eq("id", tournamentId)
      .eq("league_id", league.id)
      .single();
    if (error || !data) {
      throw new Error(`No se pudo consultar el torneo: ${error?.message ?? "error desconocido"}`);
    }
    return toTournament(data as unknown as TournamentRow);
  }

  const { data, error } = await client
    .from("tournaments")
    .update(patch)
    .eq("id", tournamentId)
    .eq("league_id", league.id)
    .select(tournamentSelect)
    .single();
  if (error || !data) {
    throw new Error(`No se pudo actualizar el torneo: ${error?.message ?? "error desconocido"}`);
  }
  return toTournament(data as unknown as TournamentRow);
}

export async function deleteTournamentForAdmin(
  accessToken: string,
  tournamentId: string,
): Promise<void> {
  const { client, league } = await requireAdminLeague(accessToken);
  const id = requireText(tournamentId, "El torneo");
  await getTournamentInLeague(client, league.id, id);
  const { error } = await client
    .from("tournaments")
    .delete()
    .eq("id", id)
    .eq("league_id", league.id);
  if (error) throw new Error(`No se pudo eliminar el torneo: ${error.message}`);
}

export async function listTournamentTeamsForAdmin(
  accessToken: string,
  tournamentId: string,
): Promise<AdminTournamentTeam[]> {
  const { client, league } = await requireAdminLeague(accessToken);
  const id = requireText(tournamentId, "El torneo");
  await getTournamentInLeague(client, league.id, id);

  const { data, error } = await client
    .from("tournament_teams")
    .select(
      "registered_at, team:teams!tournament_teams_team_id_fkey(id, name, uniform_color, active, league_id)",
    )
    .eq("tournament_id", id);
  if (error) throw new Error(`No se pudieron consultar los equipos del torneo: ${error.message}`);

  const rows = (data ?? []) as unknown as Array<{
    registered_at: string;
    team: {
      id: string;
      name: string;
      uniform_color: string | null;
      active: boolean;
      league_id: string | null;
    } | null;
  }>;

  return rows
    .filter((row) => row.team && row.team.league_id === league.id)
    .map((row) => ({
      teamId: row.team!.id,
      name: row.team!.name,
      uniformColor: row.team!.uniform_color,
      active: row.team!.active,
      registeredAt: row.registered_at,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
}

export async function setTournamentTeamForAdmin(
  accessToken: string,
  input: SetTournamentTeamInput,
): Promise<void> {
  const { client, league } = await requireAdminLeague(accessToken);
  const tournamentId = requireText(input.tournamentId, "El torneo");
  const teamId = requireText(input.teamId, "El equipo");
  await getTournamentInLeague(client, league.id, tournamentId);
  await ensureTeamInLeague(client, league.id, teamId);

  if (input.registered) {
    const { error } = await client
      .from("tournament_teams")
      .insert({ tournament_id: tournamentId, team_id: teamId });
    if (error && error.code !== "23505") {
      throw new Error(`No se pudo inscribir el equipo: ${error.message}`);
    }
    return;
  }

  const { error } = await client
    .from("tournament_teams")
    .delete()
    .eq("tournament_id", tournamentId)
    .eq("team_id", teamId);
  if (error) throw new Error(`No se pudo dar de baja el equipo: ${error.message}`);
}

export async function getFriendlyStatsForAdmin(accessToken: string): Promise<AdminFriendlyStats> {
  const { client, league } = await requireAdminLeague(accessToken);

  const [{ data: teamRows, error: teamError }, { data: playerRows, error: playerError }] =
    await Promise.all([
      client.from("friendly_team_statistics").select("*").eq("league_id", league.id),
      client.from("friendly_player_statistics_by_team").select("*").eq("league_id", league.id),
    ]);
  if (teamError) {
    throw new Error(
      `No se pudieron consultar las estadísticas de equipos amistosos: ${teamError.message}`,
    );
  }
  if (playerError) {
    throw new Error(
      `No se pudieron consultar las estadísticas de jugadores amistosos: ${playerError.message}`,
    );
  }

  const teams: AdminFriendlyTeamStat[] = (teamRows ?? [])
    .filter((row) => Boolean(row.team_id) && Boolean(row.team_name))
    .map((row) => ({
      teamId: row.team_id as string,
      teamName: row.team_name as string,
      gamesPlayed: row.games_played ?? 0,
      gamesWon: row.games_won ?? 0,
      gamesLost: row.games_lost ?? 0,
      pointsFor: row.points_for ?? 0,
      pointsAgainst: row.points_against ?? 0,
      pointDifference: row.point_difference ?? 0,
      technicalFouls: row.technical_fouls ?? 0,
    }))
    .sort(
      (a, b) =>
        b.pointDifference - a.pointDifference ||
        b.gamesWon - a.gamesWon ||
        a.teamName.localeCompare(b.teamName, "es"),
    );

  const players: AdminFriendlyPlayerStat[] = (playerRows ?? [])
    .filter((row) => Boolean(row.player_id))
    .map((row) => ({
      playerId: row.player_id as string,
      playerName: row.player_name ?? "Jugador",
      teamId: row.team_id ?? "",
      teamName: row.team_name ?? "Sin equipo",
      gamesPlayed: row.games_played ?? 0,
      gamesWon: row.games_won ?? 0,
      gamesLost: row.games_lost ?? 0,
      totalPoints: row.total_points ?? 0,
      threePointers: row.three_pointers ?? 0,
      twoPointers: row.two_pointers ?? 0,
      freeThrows: row.free_throws ?? 0,
      personalFouls: row.personal_fouls ?? 0,
      technicalFouls: row.technical_fouls ?? 0,
    }))
    .sort(
      (a, b) => b.totalPoints - a.totalPoints || a.playerName.localeCompare(b.playerName, "es"),
    );

  return { teams, players };
}

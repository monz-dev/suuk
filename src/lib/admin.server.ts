import { requireAdmin } from "./auth.server";
import { normalizeRole } from "./auth-shared";
import type {
  AdminDashboard,
  AdminMatch,
  AdminMatchTeam,
  AdminPlayer,
  AdminReferee,
  AdminTeam,
  AssignRefereeInput,
  CreateMatchInput,
  CreatePlayerInput,
  CreateRefereeInput,
  CreateTeamInput,
  UpdateMatchInput,
} from "./admin-types";

interface MatchRow {
  id: string;
  round_number: number | null;
  match_date: string;
  start_time: string;
  court: string;
  status: string;
  home_score: number;
  away_score: number;
  home: AdminMatchTeam | null;
  away: AdminMatchTeam | null;
  officials: Array<{ user_id: string; profile: { full_name: string } | null }> | null;
}

const matchSelect = `
  id, round_number, match_date, start_time, court, status, home_score, away_score,
  home:teams!matches_home_team_id_fkey(id, name, uniform_color, logo_url),
  away:teams!matches_away_team_id_fkey(id, name, uniform_color, logo_url),
  officials:match_officials(user_id, profile:profiles!match_officials_user_id_fkey(full_name))
`;

function toMatch(row: MatchRow): AdminMatch {
  const official = row.officials?.[0];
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
    refereeId: official?.user_id ?? null,
    refereeName: official?.profile?.full_name ?? null,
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

export async function listRefereesForAdmin(accessToken: string): Promise<AdminReferee[]> {
  const { client } = await requireAdmin(accessToken);

  const { data: profiles, error } = await client
    .from("profiles")
    .select("id, full_name, role, active")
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
  const { client } = await requireAdmin(accessToken);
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
  const { client } = await requireAdmin(accessToken);
  const { error } = await client.from("profiles").update({ active }).eq("id", profileId);
  if (error) throw new Error(`No se pudo actualizar el árbitro: ${error.message}`);
}

export async function listTeamsForAdmin(accessToken: string): Promise<AdminTeam[]> {
  const { client } = await requireAdmin(accessToken);
  const [{ data: teams, error }, { data: players, error: playersError }] = await Promise.all([
    client.from("teams").select("id, name, coach_name, uniform_color, active").order("name"),
    client.from("players").select("team_id").eq("active", true),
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

export async function createTeam(accessToken: string, input: CreateTeamInput): Promise<void> {
  const { client } = await requireAdmin(accessToken);
  const { error } = await client.from("teams").insert({
    name: requireText(input.name, "El nombre del equipo"),
    coach_name: input.coachName?.trim() || null,
    uniform_color: input.uniformColor?.trim() || null,
  });
  if (error) throw new Error(`No se pudo crear el equipo: ${error.message}`);
}

export async function setTeamActive(
  accessToken: string,
  teamId: string,
  active: boolean,
): Promise<void> {
  const { client } = await requireAdmin(accessToken);
  const { error } = await client.from("teams").update({ active }).eq("id", teamId);
  if (error) throw new Error(`No se pudo actualizar el equipo: ${error.message}`);
}

export async function listPlayersForAdmin(accessToken: string): Promise<AdminPlayer[]> {
  const { client } = await requireAdmin(accessToken);
  const { data, error } = await client
    .from("players")
    .select("id, full_name, jersey_number, team_id, active, team:teams(id, name)")
    .order("full_name");
  if (error) throw new Error(`No se pudieron consultar los jugadores: ${error.message}`);

  return (data ?? []).map((player) => {
    const team = player.team as unknown as { id: string; name: string } | null;
    return {
      id: player.id,
      fullName: player.full_name,
      jerseyNumber: player.jersey_number,
      teamId: player.team_id,
      teamName: team?.name ?? null,
      active: player.active,
    };
  });
}

export async function createPlayer(accessToken: string, input: CreatePlayerInput): Promise<void> {
  const { client } = await requireAdmin(accessToken);
  const jerseyNumber = Number(input.jerseyNumber);
  if (!Number.isFinite(jerseyNumber) || jerseyNumber < 0)
    throw new Error("El número debe ser válido.");

  const { error } = await client.from("players").insert({
    full_name: requireText(input.fullName, "El nombre del jugador"),
    jersey_number: Math.trunc(jerseyNumber),
    team_id: requireText(input.teamId, "El equipo"),
    birth_date: input.birthDate?.trim() || null,
  });
  if (error) throw new Error(`No se pudo crear el jugador: ${error.message}`);
}

export async function setPlayerActive(
  accessToken: string,
  playerId: string,
  active: boolean,
): Promise<void> {
  const { client } = await requireAdmin(accessToken);
  const { error } = await client.from("players").update({ active }).eq("id", playerId);
  if (error) throw new Error(`No se pudo actualizar el jugador: ${error.message}`);
}

export async function listMatchesForAdmin(accessToken: string): Promise<AdminMatch[]> {
  const { client } = await requireAdmin(accessToken);
  const { data, error } = await client
    .from("matches")
    .select(matchSelect)
    .order("match_date", { ascending: false })
    .order("start_time", { ascending: false });
  if (error) throw new Error(`No se pudieron consultar los partidos: ${error.message}`);
  return ((data ?? []) as unknown as MatchRow[]).map(toMatch);
}

export async function createMatch(accessToken: string, input: CreateMatchInput): Promise<void> {
  const { client, profile } = await requireAdmin(accessToken);
  const homeTeamId = requireText(input.homeTeamId, "El equipo local");
  const awayTeamId = requireText(input.awayTeamId, "El equipo visitante");
  if (homeTeamId === awayTeamId)
    throw new Error("El equipo local y el visitante deben ser diferentes.");

  const { data, error } = await client
    .from("matches")
    .insert({
      home_team_id: homeTeamId,
      away_team_id: awayTeamId,
      match_date: requireText(input.date, "La fecha"),
      start_time: normalizeTime(input.time),
      court: requireText(input.court, "La sede"),
      tournament_id: input.tournamentId || null,
      round_number: input.round ?? null,
      status: "scheduled",
      created_by: profile.id,
    })
    .select("id")
    .single();
  if (error || !data)
    throw new Error(`No se pudo programar el partido: ${error?.message ?? "error desconocido"}`);

  if (input.refereeId) {
    const { error: officialError } = await client.from("match_officials").insert({
      match_id: data.id,
      user_id: input.refereeId,
      assigned_by: profile.id,
    });
    if (officialError) {
      throw new Error(
        `El partido se creó, pero no se pudo asignar el árbitro: ${officialError.message}`,
      );
    }
  }
}

export async function updateMatchSchedule(
  accessToken: string,
  input: UpdateMatchInput,
): Promise<void> {
  const { client } = await requireAdmin(accessToken);
  const { error } = await client
    .from("matches")
    .update({
      match_date: requireText(input.date, "La fecha"),
      start_time: normalizeTime(input.time),
      court: requireText(input.court, "La sede"),
    })
    .eq("id", input.matchId);
  if (error) throw new Error(`No se pudo reprogramar el partido: ${error.message}`);
}

export async function cancelMatch(accessToken: string, matchId: string): Promise<void> {
  const { client } = await requireAdmin(accessToken);
  const { error } = await client.from("matches").update({ status: "cancelled" }).eq("id", matchId);
  if (error) {
    throw new Error(
      `No se pudo cancelar el partido: ${error.message}. Si la base aún no permite el estado "cancelled", aplica la migración de roles y estados.`,
    );
  }
}

export async function assignReferee(accessToken: string, input: AssignRefereeInput): Promise<void> {
  const { client, profile } = await requireAdmin(accessToken);
  const { error: deleteError } = await client
    .from("match_officials")
    .delete()
    .eq("match_id", input.matchId);
  if (deleteError) throw new Error(`No se pudo actualizar la asignación: ${deleteError.message}`);

  if (!input.refereeId) return;
  const { error } = await client.from("match_officials").insert({
    match_id: input.matchId,
    user_id: input.refereeId,
    assigned_by: profile.id,
  });
  if (error) throw new Error(`No se pudo asignar el árbitro: ${error.message}`);
}

export async function getDashboard(accessToken: string): Promise<AdminDashboard> {
  const { client } = await requireAdmin(accessToken);

  const [{ count: teams }, { count: players }, { count: matches }, { data: rows, error }] =
    await Promise.all([
      client.from("teams").select("id", { count: "exact", head: true }),
      client.from("players").select("id", { count: "exact", head: true }).eq("active", true),
      client.from("matches").select("id", { count: "exact", head: true }),
      client
        .from("matches")
        .select(matchSelect)
        .order("match_date", { ascending: true })
        .order("start_time", { ascending: true }),
    ]);
  if (error) throw new Error(`No se pudo cargar el resumen: ${error.message}`);

  const all = ((rows ?? []) as unknown as MatchRow[]).map(toMatch);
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

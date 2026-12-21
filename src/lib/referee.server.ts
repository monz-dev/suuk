import { requireOfficial, serviceClient } from "./auth.server";
import type {
  CaptureData,
  CaptureEventView,
  CaptureKind,
  CapturePlayer,
  CaptureSaveResult,
  CaptureSide,
  RecordCaptureEventInput,
  RefereeMatch,
  RefereeTeam,
} from "./referee-types";

interface MatchRow {
  id: string;
  round_number: number | null;
  match_date: string;
  start_time: string;
  court: string;
  status: string;
  home_score: number;
  away_score: number;
  is_friendly: boolean;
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
  id, round_number, match_date, start_time, court, status, home_score, away_score, is_friendly,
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

  const homeTeamId = row.home.id;
  const awayTeamId = row.away.id;
  let roster: CapturePlayer[];

  if (row.is_friendly) {
    const { data: participation, error: participationError } = await client
      .from("match_player_participation")
      .select("team_id, player_id")
      .eq("match_id", matchId);
    if (participationError) {
      throw new Error(`No se pudo cargar la convocatoria: ${participationError.message}`);
    }
    const entries = (participation ?? []).filter(
      (entry) => entry.team_id === homeTeamId || entry.team_id === awayTeamId,
    );
    const playerIds = [...new Set(entries.map((entry) => entry.player_id))];
    if (playerIds.length === 0) {
      roster = [];
    } else {
      const { data: players, error: playersError } = await client
        .from("players")
        .select("id, full_name, jersey_number, team_id")
        .in("id", playerIds)
        .order("jersey_number");
      if (playersError) throw new Error(`No se pudo cargar la plantilla: ${playersError.message}`);
      const teamByPlayer = new Map(entries.map((entry) => [entry.player_id, entry.team_id]));
      roster = (players ?? []).map((player) => ({
        id: player.id,
        name: player.full_name,
        number: player.jersey_number,
        teamId: teamByPlayer.get(player.id) as string,
      }));
    }
  } else {
    const { data: players, error: playersError } = await client
      .from("players")
      .select("id, full_name, jersey_number, team_id")
      .in("team_id", [homeTeamId, awayTeamId])
      .eq("active", true)
      .eq("friendly_only", false)
      .order("jersey_number");
    if (playersError) throw new Error(`No se pudo cargar la plantilla: ${playersError.message}`);

    roster = (players ?? [])
      .filter((player) => Boolean(player.team_id))
      .map((player) => ({
        id: player.id,
        name: player.full_name,
        number: player.jersey_number,
        teamId: player.team_id as string,
      }));
  }

  const events = await loadCaptureEvents(client, matchId, homeTeamId, awayTeamId);

  return { match: toMatch(row), home: row.home, away: row.away, players: roster, events };
}

type DbClient = Awaited<ReturnType<typeof serviceClient>>;

interface CaptureContext {
  userId: string;
  client: DbClient;
  homeTeamId: string;
  awayTeamId: string;
  status: string;
  isFriendly: boolean;
}

interface StoredEvent {
  id: string;
  team_id: string;
  player_id: string | null;
  event_type: string;
  points: number;
  period: number | null;
}

async function loadCaptureEvents(
  client: DbClient,
  matchId: string,
  homeTeamId: string,
  awayTeamId: string,
): Promise<CaptureEventView[]> {
  const { data, error } = await client
    .from("match_events")
    .select("id, team_id, player_id, event_type, points, period")
    .eq("match_id", matchId)
    .eq("is_void", false)
    .not("player_id", "is", null)
    .order("created_at", { ascending: true });
  if (error) throw new Error(`No se pudieron cargar las jugadas: ${error.message}`);

  const rows = (data ?? []) as StoredEvent[];
  if (rows.length === 0) return [];

  const { data: corrections, error: correctionsError } = await client
    .from("match_event_corrections")
    .select("event_id")
    .in(
      "event_id",
      rows.map((row) => row.id),
    );
  if (correctionsError)
    throw new Error(`No se pudieron validar las correcciones: ${correctionsError.message}`);
  const corrected = new Set((corrections ?? []).map((row) => row.event_id));

  const events: CaptureEventView[] = [];
  for (const row of rows) {
    if (corrected.has(row.id) || !row.player_id) continue;
    const side: CaptureSide | null =
      row.team_id === homeTeamId ? "home" : row.team_id === awayTeamId ? "away" : null;
    if (!side) continue;
    const kind: CaptureKind | null =
      row.event_type === "points" ? "pts" : row.event_type === "personal_foul" ? "foul" : null;
    if (!kind) continue;
    events.push({
      id: row.id,
      side,
      playerId: row.player_id,
      kind,
      value: kind === "pts" ? row.points : 1,
      period: row.period ?? 1,
    });
  }
  return events;
}

async function captureContext(accessToken: string, matchId: string): Promise<CaptureContext> {
  const { user } = await requireOfficial(accessToken);
  const client = await serviceClient();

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
    .select("id, home_team_id, away_team_id, status, is_friendly")
    .eq("id", matchId)
    .maybeSingle();
  if (error) throw new Error(`No se pudo cargar el partido: ${error.message}`);
  if (!match) throw new Error("Partido no encontrado.");

  return {
    userId: user.id,
    client,
    homeTeamId: match.home_team_id,
    awayTeamId: match.away_team_id,
    status: match.status,
    isFriendly: match.is_friendly,
  };
}

function assertCapturable(status: string) {
  if (status === "finished") throw new Error("Este partido ya fue finalizado.");
  if (status === "cancelled") throw new Error("Este partido está cancelado.");
}

/** Recalcula el marcador desde los eventos válidos del partido. */
async function recomputeScores(
  client: DbClient,
  matchId: string,
  homeTeamId: string,
  awayTeamId: string,
): Promise<{ homeScore: number; awayScore: number }> {
  const { data, error } = await client
    .from("match_events")
    .select("id, team_id, event_type, points")
    .eq("match_id", matchId)
    .eq("is_void", false)
    .eq("event_type", "points");
  if (error) throw new Error(`No se pudo recalcular el marcador: ${error.message}`);

  const rows = (data ?? []) as Array<{
    id: string;
    team_id: string;
    event_type: string;
    points: number;
  }>;

  const corrected = new Set<string>();
  if (rows.length > 0) {
    const { data: corrections, error: correctionsError } = await client
      .from("match_event_corrections")
      .select("event_id")
      .in(
        "event_id",
        rows.map((row) => row.id),
      );
    if (correctionsError)
      throw new Error(`No se pudieron validar las correcciones: ${correctionsError.message}`);
    for (const row of corrections ?? []) corrected.add(row.event_id);
  }

  let homeScore = 0;
  let awayScore = 0;
  for (const row of rows) {
    if (corrected.has(row.id)) continue;
    if (row.team_id === homeTeamId) homeScore += row.points;
    else if (row.team_id === awayTeamId) awayScore += row.points;
  }
  return { homeScore, awayScore };
}

async function applyScores(
  client: DbClient,
  matchId: string,
  homeTeamId: string,
  awayTeamId: string,
  options: { markLive: boolean },
): Promise<{ homeScore: number; awayScore: number }> {
  const scores = await recomputeScores(client, matchId, homeTeamId, awayTeamId);
  const patch: { home_score: number; away_score: number; status?: string } = {
    home_score: scores.homeScore,
    away_score: scores.awayScore,
  };
  if (options.markLive) patch.status = "live";
  const { error } = await client.from("matches").update(patch).eq("id", matchId);
  if (error) throw new Error(`No se pudo actualizar el marcador: ${error.message}`);
  return scores;
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function recordCaptureEvent(
  accessToken: string,
  matchId: string,
  input: RecordCaptureEventInput,
): Promise<CaptureSaveResult> {
  const period = Math.max(1, Math.min(5, Math.trunc(input.period)));
  if (!UUID_PATTERN.test(input.clientEventId)) {
    throw new Error("Identificador de jugada no válido.");
  }

  const { userId, client, homeTeamId, awayTeamId, status, isFriendly } = await captureContext(
    accessToken,
    matchId,
  );
  if (status === "finished" || status === "cancelled") {
    // La jugada pudo guardarse antes de que el partido se cerrara; el reintento
    // del dispositivo debe confirmarse sin reabrir el partido.
    const { data: existing } = await client
      .from("match_events")
      .select("id, match_id")
      .eq("id", input.clientEventId)
      .maybeSingle();
    if (existing && existing.match_id === matchId) {
      const scores = await recomputeScores(client, matchId, homeTeamId, awayTeamId);
      return {
        event: {
          id: existing.id,
          side: input.side,
          playerId: input.playerId,
          kind: input.kind,
          value: input.kind === "pts" ? input.value : 1,
          period,
        },
        ...scores,
      };
    }
  }
  assertCapturable(status);
  if (input.kind === "pts" && ![1, 2, 3].includes(input.value)) {
    throw new Error("Los puntos deben ser 1, 2 o 3.");
  }
  if (input.kind === "foul" && input.value !== 1) {
    throw new Error("La falta no es válida.");
  }

  const teamId = input.side === "home" ? homeTeamId : awayTeamId;
  const { data: player, error: playerError } = await client
    .from("players")
    .select("id, team_id, friendly_only")
    .eq("id", input.playerId)
    .maybeSingle();
  if (playerError) throw new Error(`No se pudo validar el jugador: ${playerError.message}`);
  if (!player) {
    throw new Error("El jugador no pertenece al equipo indicado en este partido.");
  }
  if (isFriendly) {
    const { data: participation, error: participationError } = await client
      .from("match_player_participation")
      .select("id")
      .eq("match_id", matchId)
      .eq("team_id", teamId)
      .eq("player_id", player.id)
      .maybeSingle();
    if (participationError) {
      throw new Error(`No se pudo validar la convocatoria: ${participationError.message}`);
    }
    if (!participation) {
      throw new Error("El jugador no está inscrito en la convocatoria de este partido amistoso.");
    }
  } else {
    if (player.team_id !== teamId) {
      throw new Error("El jugador no pertenece al equipo indicado en este partido.");
    }
    if (player.friendly_only === true) {
      throw new Error("Este jugador solo es elegible para partidos amistosos.");
    }
  }

  const { data: inserted, error } = await client
    .from("match_events")
    .insert({
      id: input.clientEventId,
      match_id: matchId,
      team_id: teamId,
      player_id: player.id,
      event_type: input.kind === "pts" ? "points" : "personal_foul",
      actor_type: "player",
      points: input.kind === "pts" ? input.value : 0,
      period,
      recorded_by: userId,
    })
    .select("id")
    .single();

  let eventId = inserted?.id;
  if (error) {
    // Reintento tras una respuesta perdida: el UUID del dispositivo ya existe.
    if (error.code === "23505") {
      const { data: existing, error: existingError } = await client
        .from("match_events")
        .select("id, match_id")
        .eq("id", input.clientEventId)
        .maybeSingle();
      if (existingError || !existing || existing.match_id !== matchId) {
        throw new Error(`No se pudo confirmar la jugada: ${existingError?.message ?? ""}`);
      }
      eventId = existing.id;
    } else {
      throw new Error(`No se pudo guardar la jugada: ${error.message}`);
    }
  }
  if (!eventId) throw new Error("No se pudo guardar la jugada.");

  const scores = await applyScores(client, matchId, homeTeamId, awayTeamId, { markLive: true });

  return {
    event: {
      id: eventId,
      side: input.side,
      playerId: player.id,
      kind: input.kind,
      value: input.kind === "pts" ? input.value : 1,
      period,
    },
    ...scores,
  };
}

export async function voidCaptureEvent(
  accessToken: string,
  eventId: string,
): Promise<{ homeScore: number; awayScore: number }> {
  const admin = await serviceClient();

  const { data: event, error: eventError } = await admin
    .from("match_events")
    .select("id, match_id, is_void")
    .eq("id", eventId)
    .maybeSingle();
  if (eventError) throw new Error(`No se pudo leer la jugada: ${eventError.message}`);
  if (!event) throw new Error("Jugada no encontrada.");

  const { userId, homeTeamId, awayTeamId, status, client } = await captureContext(
    accessToken,
    event.match_id,
  );

  if (event.is_void) {
    return recomputeScores(client, event.match_id, homeTeamId, awayTeamId);
  }
  assertCapturable(status);

  const { error } = await client
    .from("match_events")
    .update({
      is_void: true,
      void_reason: "Corrección del árbitro",
      voided_at: new Date().toISOString(),
      voided_by: userId,
    })
    .eq("id", eventId);
  if (error) throw new Error(`No se pudo deshacer la jugada: ${error.message}`);

  return applyScores(client, event.match_id, homeTeamId, awayTeamId, { markLive: false });
}

export async function finishMatchCapture(
  accessToken: string,
  matchId: string,
): Promise<{ homeScore: number; awayScore: number }> {
  const { userId, client, homeTeamId, awayTeamId, status, isFriendly } = await captureContext(
    accessToken,
    matchId,
  );

  if (status === "finished") {
    return recomputeScores(client, matchId, homeTeamId, awayTeamId);
  }
  assertCapturable(status);

  const scores = await recomputeScores(client, matchId, homeTeamId, awayTeamId);

  const { data: registered, error: registeredError } = await client
    .from("match_player_participation")
    .select("player_id")
    .eq("match_id", matchId);
  if (registeredError)
    throw new Error(`No se pudo leer la participación: ${registeredError.message}`);
  const already = new Set((registered ?? []).map((row) => row.player_id));

  const participation: Array<{
    match_id: string;
    player_id: string;
    team_id: string;
    registered_by: string;
  }> = [];

  if (isFriendly) {
    // Friendly rosters are registered at creation; only add players who appeared
    // in a valid event and were not already part of the participation list.
    const { data: eventPlayers, error: eventPlayersError } = await client
      .from("match_events")
      .select("player_id, team_id")
      .eq("match_id", matchId)
      .eq("is_void", false)
      .not("player_id", "is", null);
    if (eventPlayersError)
      throw new Error(
        `No se pudo leer la participación de jugadores: ${eventPlayersError.message}`,
      );

    const seen = new Set<string>();
    for (const row of eventPlayers ?? []) {
      if (!row.player_id || seen.has(row.player_id) || already.has(row.player_id)) continue;
      if (row.team_id !== homeTeamId && row.team_id !== awayTeamId) continue;
      seen.add(row.player_id);
      participation.push({
        match_id: matchId,
        player_id: row.player_id,
        team_id: row.team_id,
        registered_by: userId,
      });
    }
  } else {
    const { data: roster, error: rosterError } = await client
      .from("players")
      .select("id, team_id")
      .in("team_id", [homeTeamId, awayTeamId])
      .eq("active", true)
      .eq("friendly_only", false);
    if (rosterError) throw new Error(`No se pudo leer la plantilla: ${rosterError.message}`);

    // Un jugador pudo participar y luego quedar inactivo; sus eventos deben contar.
    const { data: eventPlayers, error: eventPlayersError } = await client
      .from("match_events")
      .select("player_id")
      .eq("match_id", matchId)
      .eq("is_void", false)
      .not("player_id", "is", null);
    if (eventPlayersError)
      throw new Error(
        `No se pudo leer la participación de jugadores: ${eventPlayersError.message}`,
      );

    const eventPlayerIds = [
      ...new Set(
        (eventPlayers ?? []).map((row) => row.player_id).filter((id): id is string => Boolean(id)),
      ),
    ];
    const extraPlayers: Array<{ id: string; team_id: string | null }> = [];
    if (eventPlayerIds.length > 0) {
      const { data: extras, error: extrasError } = await client
        .from("players")
        .select("id, team_id")
        .in("id", eventPlayerIds);
      if (extrasError) throw new Error(`No se pudo validar la plantilla: ${extrasError.message}`);
      extraPlayers.push(...(extras ?? []));
    }

    const playerTeams = new Map<string, string>();
    for (const player of [...(roster ?? []), ...extraPlayers]) {
      if (player.team_id === homeTeamId || player.team_id === awayTeamId) {
        playerTeams.set(player.id, player.team_id);
      }
    }

    for (const [playerId, teamId] of playerTeams.entries()) {
      if (already.has(playerId)) continue;
      participation.push({
        match_id: matchId,
        player_id: playerId,
        team_id: teamId,
        registered_by: userId,
      });
    }
  }

  if (participation.length > 0) {
    const { error } = await client.from("match_player_participation").insert(participation);
    if (error) throw new Error(`No se pudo registrar la participación: ${error.message}`);
  }

  const { error: updateError } = await client
    .from("matches")
    .update({
      home_score: scores.homeScore,
      away_score: scores.awayScore,
      status: "finished",
      finished_at: new Date().toISOString(),
    })
    .eq("id", matchId);
  if (updateError) throw new Error(`No se pudo finalizar el partido: ${updateError.message}`);

  return scores;
}

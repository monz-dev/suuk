import { createServerFn } from "@tanstack/react-start";
import type {
  AdminDashboard,
  AdminFriendlyStats,
  AdminLeague,
  AdminMatch,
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

interface TokenInput {
  accessToken: string;
}

function validateToken(data: TokenInput): TokenInput {
  if (!data?.accessToken) throw new Error("Sesión no válida.");
  return data;
}

function withToken<T extends object>(data: T & TokenInput): T & TokenInput {
  validateToken(data);
  return data;
}

export const adminListReferees = createServerFn({ method: "POST" })
  .inputValidator(validateToken)
  .handler(async ({ data }): Promise<AdminReferee[]> => {
    const { listRefereesForAdmin } = await import("./admin.server");
    return listRefereesForAdmin(data.accessToken);
  });

export const adminCreateReferee = createServerFn({ method: "POST" })
  .inputValidator((data: CreateRefereeInput & TokenInput) => withToken(data))
  .handler(async ({ data }): Promise<AdminReferee> => {
    const { createRefereeAccount } = await import("./admin.server");
    return createRefereeAccount(data.accessToken, data);
  });

export const adminSetRefereeActive = createServerFn({ method: "POST" })
  .inputValidator((data: { accessToken: string; profileId: string; active: boolean }) =>
    withToken(data),
  )
  .handler(async ({ data }): Promise<void> => {
    const { setRefereeActive } = await import("./admin.server");
    return setRefereeActive(data.accessToken, data.profileId, data.active);
  });

export const adminListTeams = createServerFn({ method: "POST" })
  .inputValidator(validateToken)
  .handler(async ({ data }): Promise<AdminTeam[]> => {
    const { listTeamsForAdmin } = await import("./admin.server");
    return listTeamsForAdmin(data.accessToken);
  });

export const adminCreateTeam = createServerFn({ method: "POST" })
  .inputValidator((data: CreateTeamInput & TokenInput) => withToken(data))
  .handler(async ({ data }): Promise<AdminTeam> => {
    const { createTeam } = await import("./admin.server");
    return createTeam(data.accessToken, data);
  });

export const adminUpdateTeam = createServerFn({ method: "POST" })
  .inputValidator((data: UpdateTeamInput & TokenInput) => withToken(data))
  .handler(async ({ data }): Promise<void> => {
    const { updateTeam } = await import("./admin.server");
    return updateTeam(data.accessToken, data);
  });

export const adminSetTeamActive = createServerFn({ method: "POST" })
  .inputValidator((data: { accessToken: string; teamId: string; active: boolean }) =>
    withToken(data),
  )
  .handler(async ({ data }): Promise<void> => {
    const { setTeamActive } = await import("./admin.server");
    return setTeamActive(data.accessToken, data.teamId, data.active);
  });

export const adminListPlayers = createServerFn({ method: "POST" })
  .inputValidator(validateToken)
  .handler(async ({ data }): Promise<AdminPlayer[]> => {
    const { listPlayersForAdmin } = await import("./admin.server");
    return listPlayersForAdmin(data.accessToken);
  });

export const adminCreatePlayer = createServerFn({ method: "POST" })
  .inputValidator((data: CreatePlayerInput & TokenInput) => withToken(data))
  .handler(async ({ data }): Promise<AdminPlayer> => {
    const { createPlayer } = await import("./admin.server");
    return createPlayer(data.accessToken, data);
  });

export const adminSetPlayerTeam = createServerFn({ method: "POST" })
  .inputValidator((data: { accessToken: string; playerId: string; teamId: string | null }) =>
    withToken(data),
  )
  .handler(async ({ data }): Promise<void> => {
    const { setPlayerTeam } = await import("./admin.server");
    return setPlayerTeam(data.accessToken, data.playerId, data.teamId);
  });

export const adminSetPlayerActive = createServerFn({ method: "POST" })
  .inputValidator((data: { accessToken: string; playerId: string; active: boolean }) =>
    withToken(data),
  )
  .handler(async ({ data }): Promise<void> => {
    const { setPlayerActive } = await import("./admin.server");
    return setPlayerActive(data.accessToken, data.playerId, data.active);
  });

export const adminListMatches = createServerFn({ method: "POST" })
  .inputValidator(validateToken)
  .handler(async ({ data }): Promise<AdminMatch[]> => {
    const { listMatchesForAdmin } = await import("./admin.server");
    return listMatchesForAdmin(data.accessToken);
  });

export const adminCreateMatch = createServerFn({ method: "POST" })
  .inputValidator((data: CreateMatchInput & TokenInput) => withToken(data))
  .handler(async ({ data }): Promise<void> => {
    const { createMatch } = await import("./admin.server");
    return createMatch(data.accessToken, data);
  });

export const adminCreateFriendlyMatch = createServerFn({ method: "POST" })
  .inputValidator((data: CreateFriendlyMatchInput & TokenInput) => withToken(data))
  .handler(async ({ data }): Promise<void> => {
    const { createFriendlyMatch } = await import("./admin.server");
    return createFriendlyMatch(data.accessToken, data);
  });

export const adminGetFriendlyStats = createServerFn({ method: "POST" })
  .inputValidator(validateToken)
  .handler(async ({ data }): Promise<AdminFriendlyStats> => {
    const { getFriendlyStatsForAdmin } = await import("./admin.server");
    return getFriendlyStatsForAdmin(data.accessToken);
  });

export const adminUpdateMatchSchedule = createServerFn({ method: "POST" })
  .inputValidator((data: UpdateMatchInput & TokenInput) => withToken(data))
  .handler(async ({ data }): Promise<void> => {
    const { updateMatchSchedule } = await import("./admin.server");
    return updateMatchSchedule(data.accessToken, data);
  });

export const adminCancelMatch = createServerFn({ method: "POST" })
  .inputValidator((data: { accessToken: string; matchId: string }) => withToken(data))
  .handler(async ({ data }): Promise<void> => {
    const { cancelMatch } = await import("./admin.server");
    return cancelMatch(data.accessToken, data.matchId);
  });

export const adminAssignReferee = createServerFn({ method: "POST" })
  .inputValidator((data: AssignRefereeInput & TokenInput) => withToken(data))
  .handler(async ({ data }): Promise<void> => {
    const { assignReferee } = await import("./admin.server");
    return assignReferee(data.accessToken, data);
  });

export const adminGetDashboard = createServerFn({ method: "POST" })
  .inputValidator(validateToken)
  .handler(async ({ data }): Promise<AdminDashboard> => {
    const { getDashboard } = await import("./admin.server");
    return getDashboard(data.accessToken);
  });

export const adminGetMyLeague = createServerFn({ method: "POST" })
  .inputValidator(validateToken)
  .handler(async ({ data }): Promise<AdminLeague | null> => {
    const { getMyLeagueForAdmin } = await import("./admin.server");
    return getMyLeagueForAdmin(data.accessToken);
  });

export const adminSaveLeague = createServerFn({ method: "POST" })
  .inputValidator((data: SaveLeagueInput & TokenInput) => {
    withToken(data);
    if (!data.name?.trim()) throw new Error("El nombre de la liga es obligatorio.");
    if (!data.slug?.trim()) throw new Error("El identificador de la liga es obligatorio.");
    return data;
  })
  .handler(async ({ data }): Promise<AdminLeague> => {
    const { saveLeagueForAdmin } = await import("./admin.server");
    return saveLeagueForAdmin(data.accessToken, data);
  });

export const adminListTournaments = createServerFn({ method: "POST" })
  .inputValidator(validateToken)
  .handler(async ({ data }): Promise<AdminTournament[]> => {
    const { listTournamentsForAdmin } = await import("./admin.server");
    return listTournamentsForAdmin(data.accessToken);
  });

export const adminCreateTournament = createServerFn({ method: "POST" })
  .inputValidator((data: CreateTournamentInput & TokenInput) => {
    withToken(data);
    if (!data.name?.trim()) throw new Error("El nombre del torneo es obligatorio.");
    return data;
  })
  .handler(async ({ data }): Promise<AdminTournament> => {
    const { createTournamentForAdmin } = await import("./admin.server");
    return createTournamentForAdmin(data.accessToken, data);
  });

export const adminUpdateTournament = createServerFn({ method: "POST" })
  .inputValidator((data: UpdateTournamentInput & TokenInput) => {
    withToken(data);
    if (!data.tournamentId) throw new Error("Torneo no válido.");
    if (data.name !== undefined && !data.name.trim()) {
      throw new Error("El nombre del torneo es obligatorio.");
    }
    return data;
  })
  .handler(async ({ data }): Promise<AdminTournament> => {
    const { updateTournamentForAdmin } = await import("./admin.server");
    return updateTournamentForAdmin(data.accessToken, data);
  });

export const adminDeleteTournament = createServerFn({ method: "POST" })
  .inputValidator((data: { accessToken: string; tournamentId: string }) => {
    withToken(data);
    if (!data.tournamentId) throw new Error("Torneo no válido.");
    return data;
  })
  .handler(async ({ data }): Promise<void> => {
    const { deleteTournamentForAdmin } = await import("./admin.server");
    return deleteTournamentForAdmin(data.accessToken, data.tournamentId);
  });

export const adminListTournamentTeams = createServerFn({ method: "POST" })
  .inputValidator((data: { accessToken: string; tournamentId: string }) => {
    withToken(data);
    if (!data.tournamentId) throw new Error("Torneo no válido.");
    return data;
  })
  .handler(async ({ data }): Promise<AdminTournamentTeam[]> => {
    const { listTournamentTeamsForAdmin } = await import("./admin.server");
    return listTournamentTeamsForAdmin(data.accessToken, data.tournamentId);
  });

export const adminSetTournamentTeam = createServerFn({ method: "POST" })
  .inputValidator((data: SetTournamentTeamInput & TokenInput) => {
    withToken(data);
    if (!data.tournamentId) throw new Error("Torneo no válido.");
    if (!data.teamId) throw new Error("Equipo no válido.");
    if (typeof data.registered !== "boolean") throw new Error("Acción no válida.");
    return data;
  })
  .handler(async ({ data }): Promise<void> => {
    const { setTournamentTeamForAdmin } = await import("./admin.server");
    return setTournamentTeamForAdmin(data.accessToken, data);
  });

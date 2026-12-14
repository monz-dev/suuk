import { createServerFn } from "@tanstack/react-start";
import type {
  AdminDashboard,
  AdminMatch,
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
  .handler(async ({ data }): Promise<void> => {
    const { createTeam } = await import("./admin.server");
    return createTeam(data.accessToken, data);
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
  .handler(async ({ data }): Promise<void> => {
    const { createPlayer } = await import("./admin.server");
    return createPlayer(data.accessToken, data);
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

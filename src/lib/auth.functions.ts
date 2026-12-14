import { createServerFn } from "@tanstack/react-start";
import type { AuthProfile } from "./auth-shared";
import type { CaptureData, RefereeMatch } from "./referee-types";

interface TokenInput {
  accessToken: string;
}

function validateTokenInput(data: TokenInput): TokenInput {
  if (!data?.accessToken) throw new Error("Sesión no válida.");
  return data;
}

export const getMyProfile = createServerFn({ method: "POST" })
  .inputValidator(validateTokenInput)
  .handler(async ({ data }): Promise<AuthProfile | null> => {
    const { getProfileForToken } = await import("./auth.server");
    return getProfileForToken(data.accessToken);
  });

export const getMyAssignedMatches = createServerFn({ method: "POST" })
  .inputValidator(validateTokenInput)
  .handler(async ({ data }): Promise<RefereeMatch[]> => {
    const { getAssignedMatchesForToken } = await import("./referee.server");
    return getAssignedMatchesForToken(data.accessToken);
  });

interface CaptureInput extends TokenInput {
  matchId: string;
}

export const getMyMatchForCapture = createServerFn({ method: "POST" })
  .inputValidator((data: CaptureInput) => {
    validateTokenInput(data);
    if (!data.matchId) throw new Error("Partido no válido.");
    return data;
  })
  .handler(async ({ data }): Promise<CaptureData> => {
    const { getMatchForCapture } = await import("./referee.server");
    return getMatchForCapture(data.accessToken, data.matchId);
  });

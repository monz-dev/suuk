import { createServerFn } from "@tanstack/react-start";
import type { AuthProfile } from "./auth-shared";
import type {
  CaptureData,
  CaptureSaveResult,
  RecordCaptureEventInput,
  RefereeMatch,
} from "./referee-types";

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

interface RecordEventInput extends CaptureInput {
  event: RecordCaptureEventInput;
}

export const recordCaptureEvent = createServerFn({ method: "POST" })
  .inputValidator((data: RecordEventInput) => {
    validateTokenInput(data);
    if (!data.matchId) throw new Error("Partido no válido.");
    if (!data.event?.clientEventId) throw new Error("Jugada no válida.");
    if (!data.event.playerId) throw new Error("Jugador no válido.");
    if (data.event.side !== "home" && data.event.side !== "away")
      throw new Error("Equipo no válido.");
    if (data.event.kind !== "pts" && data.event.kind !== "foul")
      throw new Error("Jugada no válida.");
    return data;
  })
  .handler(async ({ data }): Promise<CaptureSaveResult> => {
    const { recordCaptureEvent: record } = await import("./referee.server");
    return record(data.accessToken, data.matchId, data.event);
  });

interface EventInput extends TokenInput {
  eventId: string;
}

export const voidCaptureEvent = createServerFn({ method: "POST" })
  .inputValidator((data: EventInput) => {
    validateTokenInput(data);
    if (!data.eventId) throw new Error("Jugada no válida.");
    return data;
  })
  .handler(async ({ data }): Promise<{ homeScore: number; awayScore: number }> => {
    const { voidCaptureEvent: undo } = await import("./referee.server");
    return undo(data.accessToken, data.eventId);
  });

export const finishMatchCapture = createServerFn({ method: "POST" })
  .inputValidator((data: CaptureInput) => {
    validateTokenInput(data);
    if (!data.matchId) throw new Error("Partido no válido.");
    return data;
  })
  .handler(async ({ data }): Promise<{ homeScore: number; awayScore: number }> => {
    const { finishMatchCapture: finish } = await import("./referee.server");
    return finish(data.accessToken, data.matchId);
  });

import type { CaptureEventView, CaptureKind, CaptureSide } from "./referee-types";

/** Operaciones de captura que aún no han llegado al servidor. */
export type PendingCaptureOp =
  | {
      opId: string;
      type: "record";
      eventId: string;
      side: CaptureSide;
      playerId: string;
      kind: CaptureKind;
      value: number;
      period: number;
    }
  | {
      opId: string;
      type: "void";
      eventId: string;
    };

export interface StoredCaptureOps {
  version: 1;
  ops: PendingCaptureOp[];
}

export const CAPTURE_OPS_VERSION = 1;

/** Genera un UUID v4 para que el servidor pueda deduplicar reintentos. */
export function newUuid(): string {
  const cryptoObject = globalThis.crypto;
  if (cryptoObject?.randomUUID) return cryptoObject.randomUUID();

  const bytes = new Uint8Array(16);
  if (cryptoObject?.getRandomValues) {
    cryptoObject.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * Combina lo que ya está en el servidor con las operaciones locales pendientes.
 * Los registros pendientes se agregan al final y las anulaciones pendientes ocultan
 * el evento, aunque todavía no haya llegado al servidor.
 */
export function mergeCaptureEvents(
  serverEvents: CaptureEventView[],
  ops: PendingCaptureOp[],
): CaptureEventView[] {
  const events = [...serverEvents];
  const seen = new Set(events.map((event) => event.id));

  for (const op of ops) {
    if (op.type !== "record" || seen.has(op.eventId)) continue;
    events.push({
      id: op.eventId,
      side: op.side,
      playerId: op.playerId,
      kind: op.kind,
      value: op.value,
      period: op.period,
    });
    seen.add(op.eventId);
  }

  const voided = new Set(
    ops
      .filter((op): op is Extract<PendingCaptureOp, { type: "void" }> => op.type === "void")
      .map((op) => op.eventId),
  );
  return events.filter((event) => !voided.has(event.id));
}

/** Detecta fallos de red para no descartar jugadas cuando solo falta conexión. */
export function isNetworkError(error: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  if (error instanceof TypeError) return true;
  const message = error instanceof Error ? error.message : String(error ?? "");
  return /failed to fetch|fetch failed|network ?error|load failed|networkerror|econn|timed? ?out|timeout|sin conexi[oó]n|no hay conexi[oó]n|internet/i.test(
    message,
  );
}

import { useCallback, useEffect, useRef, useState } from "react";
import { recordCaptureEvent, voidCaptureEvent } from "./auth.functions";
import {
  CAPTURE_OPS_VERSION,
  isNetworkError,
  mergeCaptureEvents,
  newUuid,
  type PendingCaptureOp,
  type StoredCaptureOps,
} from "./offline-capture";
import type { CaptureEventView, CaptureKind, CaptureSide } from "./referee-types";

const RETRY_INTERVAL_MS = 10_000;

const storageKey = (matchId: string) => `suuk:capture:${matchId}`;

function isValidOp(value: unknown): value is PendingCaptureOp {
  if (!value || typeof value !== "object") return false;
  const op = value as Record<string, unknown>;
  if (op.type === "record") {
    return (
      typeof op.opId === "string" &&
      typeof op.eventId === "string" &&
      (op.side === "home" || op.side === "away") &&
      typeof op.playerId === "string" &&
      (op.kind === "pts" || op.kind === "foul") &&
      typeof op.value === "number" &&
      typeof op.period === "number"
    );
  }
  if (op.type === "void") {
    return typeof op.opId === "string" && typeof op.eventId === "string";
  }
  return false;
}

function readOps(matchId: string): PendingCaptureOp[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(storageKey(matchId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredCaptureOps;
    if (!parsed || parsed.version !== CAPTURE_OPS_VERSION || !Array.isArray(parsed.ops)) return [];
    return parsed.ops.filter(isValidOp);
  } catch {
    return [];
  }
}

function writeOps(matchId: string, ops: PendingCaptureOp[]) {
  if (typeof window === "undefined") return;
  try {
    if (ops.length === 0) {
      window.localStorage.removeItem(storageKey(matchId));
      return;
    }
    const payload: StoredCaptureOps = { version: CAPTURE_OPS_VERSION, ops };
    window.localStorage.setItem(storageKey(matchId), JSON.stringify(payload));
  } catch {
    // Si el navegador bloquea localStorage, la captura sigue funcionando en memoria.
  }
}

interface OfflineCaptureOptions {
  matchId: string;
  accessToken: string | undefined;
  serverEvents: CaptureEventView[];
  finished: boolean;
}

export function useOfflineCapture({
  matchId,
  accessToken,
  serverEvents,
  finished,
}: OfflineCaptureOptions) {
  const [events, setEventsState] = useState<CaptureEventView[]>(serverEvents);
  const [ops, setOpsState] = useState<PendingCaptureOp[]>([]);
  const [online, setOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const opsRef = useRef<PendingCaptureOp[]>([]);
  const eventsRef = useRef<CaptureEventView[]>(serverEvents);
  const flushingRef = useRef(false);
  const mountedRef = useRef(true);

  const commitEvents = useCallback(
    (updater: (current: CaptureEventView[]) => CaptureEventView[]) => {
      setEventsState((current) => {
        const next = updater(current);
        eventsRef.current = next;
        return next;
      });
    },
    [],
  );

  const commitOps = useCallback(
    (next: PendingCaptureOp[]) => {
      opsRef.current = next;
      setOpsState(next);
      writeOps(matchId, next);
    },
    [matchId],
  );

  const flush = useCallback(async (): Promise<boolean> => {
    if (opsRef.current.length === 0) {
      if (mountedRef.current) setSyncError(null);
      return true;
    }
    if (!accessToken) return false;
    if (flushingRef.current) return false;

    flushingRef.current = true;
    if (mountedRef.current) setSyncing(true);
    if (mountedRef.current) setSyncError(null);

    try {
      while (opsRef.current.length > 0) {
        const op = opsRef.current[0];
        try {
          if (op.type === "record") {
            await recordCaptureEvent({
              data: {
                accessToken,
                matchId,
                event: {
                  clientEventId: op.eventId,
                  side: op.side,
                  playerId: op.playerId,
                  kind: op.kind,
                  value: op.value,
                  period: op.period,
                },
              },
            });
          } else {
            await voidCaptureEvent({ data: { accessToken, eventId: op.eventId } });
          }
          commitOps(opsRef.current.filter((current) => current.opId !== op.opId));
          if (mountedRef.current) setSyncError(null);
        } catch (cause) {
          if (mountedRef.current) {
            setSyncError(
              cause instanceof Error ? cause.message : "No se pudo sincronizar la jugada.",
            );
            if (isNetworkError(cause)) setOnline(false);
          }
          break;
        }
      }
    } finally {
      flushingRef.current = false;
      if (mountedRef.current) setSyncing(false);
    }

    const complete = opsRef.current.length === 0;
    if (complete && mountedRef.current) {
      setOnline(typeof navigator === "undefined" ? true : navigator.onLine);
    }
    return complete;
  }, [accessToken, matchId, commitOps]);

  const flushRef = useRef(flush);
  useEffect(() => {
    flushRef.current = flush;
  }, [flush]);

  useEffect(() => {
    if (accessToken && opsRef.current.length > 0) void flushRef.current();
  }, [accessToken]);

  useEffect(() => {
    mountedRef.current = true;
    const stored = readOps(matchId);
    opsRef.current = stored;
    setOpsState(stored);
    const merged = mergeCaptureEvents(serverEvents, stored);
    eventsRef.current = merged;
    setEventsState(merged);
    setOnline(typeof navigator === "undefined" ? true : navigator.onLine);

    if (stored.length > 0) void flushRef.current();

    const handleOnline = () => {
      setOnline(true);
      void flushRef.current();
    };
    const handleOffline = () => setOnline(false);
    const handleVisibility = () => {
      if (document.visibilityState === "visible" && opsRef.current.length > 0) {
        void flushRef.current();
      }
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    document.addEventListener("visibilitychange", handleVisibility);
    const interval = window.setInterval(() => {
      if (opsRef.current.length > 0) void flushRef.current();
    }, RETRY_INTERVAL_MS);

    return () => {
      mountedRef.current = false;
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.clearInterval(interval);
    };
    // serverEvents es el estado inicial del servidor; no debe reiniciar la captura
    // cada vez que el componente se vuelve a renderizar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchId]);

  const add = useCallback(
    (side: CaptureSide, playerId: string, kind: CaptureKind, value: number, period: number) => {
      if (finished) return;
      const eventId = newUuid();
      commitEvents((current) => [...current, { id: eventId, side, playerId, kind, value, period }]);
      commitOps([
        ...opsRef.current,
        { opId: eventId, type: "record", eventId, side, playerId, kind, value, period },
      ]);
      void flushRef.current();
    },
    [finished, commitEvents, commitOps],
  );

  const undo = useCallback(() => {
    if (finished) return;
    const last = eventsRef.current.at(-1);
    if (!last) return;

    commitEvents((current) => current.filter((event) => event.id !== last.id));
    const alreadyQueued = opsRef.current.some((op) => op.type === "void" && op.eventId === last.id);
    if (!alreadyQueued) {
      commitOps([...opsRef.current, { opId: newUuid(), type: "void", eventId: last.id }]);
    }
    void flushRef.current();
  }, [finished, commitEvents, commitOps]);

  const clear = useCallback(() => {
    opsRef.current = [];
    setOpsState([]);
    writeOps(matchId, []);
  }, [matchId]);

  return {
    events,
    pendingCount: ops.length,
    syncing,
    online,
    syncError,
    add,
    undo,
    flush,
    clear,
  };
}

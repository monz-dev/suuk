import { describe, expect, it } from "vitest";
import type { CaptureEventView } from "./referee-types";
import {
  isNetworkError,
  mergeCaptureEvents,
  newUuid,
  type PendingCaptureOp,
} from "./offline-capture";

const saved: CaptureEventView = {
  id: "11111111-1111-4111-8111-111111111111",
  side: "home",
  playerId: "player-1",
  kind: "pts",
  value: 2,
  period: 1,
};

describe("mergeCaptureEvents", () => {
  it("agrega los registros pendientes sin duplicar los que ya están en el servidor", () => {
    const ops: PendingCaptureOp[] = [
      {
        opId: "op-1",
        type: "record",
        eventId: "22222222-2222-4222-8222-222222222222",
        side: "away",
        playerId: "player-2",
        kind: "pts",
        value: 3,
        period: 2,
      },
      {
        opId: "op-2",
        type: "record",
        eventId: saved.id,
        side: "home",
        playerId: "player-1",
        kind: "pts",
        value: 2,
        period: 1,
      },
    ];

    const merged = mergeCaptureEvents([saved], ops);

    expect(merged).toHaveLength(2);
    expect(merged[1]).toMatchObject({
      id: "22222222-2222-4222-8222-222222222222",
      side: "away",
      value: 3,
      period: 2,
    });
  });

  it("oculta un evento cuando su anulación sigue pendiente", () => {
    const ops: PendingCaptureOp[] = [{ opId: "op-3", type: "void", eventId: saved.id }];

    expect(mergeCaptureEvents([saved], ops)).toEqual([]);
  });

  it("oculta un registro pendiente que fue deshecho antes de sincronizarse", () => {
    const eventId = "33333333-3333-4333-8333-333333333333";
    const ops: PendingCaptureOp[] = [
      {
        opId: "op-4",
        type: "record",
        eventId,
        side: "home",
        playerId: "player-1",
        kind: "foul",
        value: 1,
        period: 1,
      },
      { opId: "op-5", type: "void", eventId },
    ];

    expect(mergeCaptureEvents([], ops)).toEqual([]);
  });
});

describe("newUuid", () => {
  it("genera UUID v4 únicos", () => {
    const first = newUuid();
    const second = newUuid();

    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(second).not.toBe(first);
  });
});

describe("isNetworkError", () => {
  it("trata un TypeError de fetch como error de red", () => {
    expect(isNetworkError(new TypeError("Failed to fetch"))).toBe(true);
  });

  it("reconoce mensajes de red en español", () => {
    expect(isNetworkError(new Error("No se pudo guardar: sin conexión"))).toBe(true);
  });

  it("no confunde un error de validación con uno de red", () => {
    expect(isNetworkError(new Error("El jugador no pertenece al equipo indicado."))).toBe(false);
  });
});

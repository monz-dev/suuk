/** Tipos compartidos por la zona de árbitros. */

export interface RefereeTeam {
  id: string;
  name: string;
  uniformColor: string | null;
  logoUrl: string | null;
}

export interface RefereeMatch {
  id: string;
  round: number | null;
  date: string;
  time: string;
  court: string;
  status: string;
  homeScore: number;
  awayScore: number;
  home: RefereeTeam | null;
  away: RefereeTeam | null;
}

export interface CapturePlayer {
  id: string;
  name: string;
  number: number;
  teamId: string;
}

export type CaptureSide = "home" | "away";
export type CaptureKind = "pts" | "foul";

/** Evento ya guardado en `match_events`, listo para pintar en la captura. */
export interface CaptureEventView {
  id: string;
  side: CaptureSide;
  playerId: string;
  kind: CaptureKind;
  value: number;
  period: number;
}

export interface CaptureData {
  match: RefereeMatch;
  home: RefereeTeam;
  away: RefereeTeam;
  players: CapturePlayer[];
  events: CaptureEventView[];
}

export interface RecordCaptureEventInput {
  /** UUID generado en el dispositivo; permite reintentar sin duplicar. */
  clientEventId: string;
  side: CaptureSide;
  playerId: string;
  kind: CaptureKind;
  value: number;
  period: number;
}

export interface CaptureSaveResult {
  event: CaptureEventView;
  homeScore: number;
  awayScore: number;
}
